"""
All fitness API views.

Endpoints:
  POST   /api/onboarding
  GET    /api/dashboard/summary
  GET    /api/workouts
  PUT    /api/workouts/{weekday}
  POST   /api/workouts/{weekday}/complete
  POST   /api/workouts/regenerate
  GET    /api/exercises
  POST   /api/food/analyze
  GET    /api/diary?date=
  POST   /api/diary
  PATCH  /api/diary/{id}
  DELETE /api/diary/{id}
  POST   /api/hydration
  POST   /api/steps/sync
  GET    /api/analytics/weekly
"""
from __future__ import annotations

import io
import logging
from datetime import timedelta

from django.db import transaction
from django.http import HttpResponse
from django.utils import timezone
from PIL import Image as PilImage
from rest_framework import generics, status, permissions, serializers
from rest_framework.exceptions import ValidationError, PermissionDenied
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiResponse, inline_serializer

from .models import (
    UserProfile, DailyFitnessLog, FoodItem,
    WorkoutPlanDay, ExerciseLibrary, PlannedExercise, CompletedExercise,
)
from .serializers import (
    OnboardingSerializer, UserProfileSerializer,
    WorkoutPlanDaySerializer, WorkoutDayUpdateSerializer,
    CompletedExerciseSerializer, ExerciseLibrarySerializer,
    FoodItemSerializer, FoodItemCreateSerializer, FoodItemPatchSerializer,
    HydrationSerializer, StepSyncSerializer, DashboardSummarySerializer,
    WeeklyAnalyticsSerializer,
)
from .services.nutrition import compute_nutrition_targets
from .services.workout_generator import generate_workout_plan
from .services.steps import compute_step_calories, validate_step_sync
from .services.gemini_vision import (
    analyze_food_image, FoodNotDetectedError, GeminiServiceError
)
from .utils import get_or_create_daily_log

logger = logging.getLogger(__name__)

MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}


# ── Helpers ───────────────────────────────────────────────────────────────────

def _get_user_profile_or_404(user) -> UserProfile:
    try:
        return user.profile
    except UserProfile.DoesNotExist:
        from rest_framework.exceptions import NotFound
        raise NotFound("User profile not found. Please complete onboarding first.")


def _build_workout_plan_from_generated(user, plan_data: list):
    """Persist generated workout plan to DB (delete existing, create new)."""
    with transaction.atomic():
        WorkoutPlanDay.objects.filter(user=user).delete()
        for day in plan_data:
            plan_day = WorkoutPlanDay.objects.create(
                user=user,
                weekday=day["weekday"],
                is_rest_day=day["is_rest_day"],
                focus=day["focus"],
            )
            for ex in day["exercises"]:
                PlannedExercise.objects.create(
                    plan_day=plan_day,
                    exercise_id=ex["exercise_id"],
                    sets=ex["sets"],
                    reps=ex["reps"],
                    order=ex["order"],
                )


# -- Onboarding ----------------------------------------------------------------

@extend_schema(
    tags=["onboarding"],
    request=OnboardingSerializer,
    responses={200: OpenApiResponse(description="Profile saved and workout plan generated.")},
)
class OnboardingView(APIView):
    """POST /api/onboarding - save profile, compute targets, generate workout plan."""

    serializer_class = OnboardingSerializer

    def post(self, request):
        user = request.user
        # Check if profile already exists -> update
        try:
            profile = user.profile
            serializer = OnboardingSerializer(profile, data=request.data, partial=False)
        except UserProfile.DoesNotExist:
            serializer = OnboardingSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            profile = serializer.save(user=user)

            # Compute nutrition targets
            targets = compute_nutrition_targets(
                weight_kg=profile.weight_kg,
                height_cm=profile.height_cm,
                age=profile.age,
                gender=profile.gender,
                activity_level=profile.activity_level,
                fitness_goal=profile.fitness_goal,
                diet_preference=profile.diet_preference,
            )
            profile.daily_calorie_target = targets["daily_calorie_target"]
            profile.protein_target_g = targets["protein_g"]
            profile.carbs_target_g = targets["carbs_g"]
            profile.fats_target_g = targets["fats_g"]
            profile.save(update_fields=[
                "daily_calorie_target", "protein_target_g", "carbs_target_g", "fats_target_g"
            ])

            # Generate workout plan
            plan_data = generate_workout_plan(
                workout_split=profile.workout_split,
                workout_level=profile.workout_level,
                days_per_week=profile.days_per_week,
                fitness_goal=profile.fitness_goal,
                workout_location=profile.workout_location,
            )
            _build_workout_plan_from_generated(user, plan_data)

        return Response(
            {
                "profile": UserProfileSerializer(profile).data,
                "targets": {
                    "daily_calorie_target": profile.daily_calorie_target,
                    "protein_target_g": profile.protein_target_g,
                    "carbs_target_g": profile.carbs_target_g,
                    "fats_target_g": profile.fats_target_g,
                    "bmr": targets["bmr"],
                    "tdee": targets["tdee"],
                },
            },
            status=status.HTTP_200_OK,
        )


# -- Dashboard -----------------------------------------------------------------

@extend_schema(tags=["dashboard"], responses={200: DashboardSummarySerializer})
class DashboardSummaryView(APIView):
    """GET /api/dashboard/summary - today snapshot."""

    serializer_class = DashboardSummarySerializer

    def get(self, request):
        user = request.user
        profile = _get_user_profile_or_404(user)

        today = timezone.localdate()
        log = get_or_create_daily_log(user, today)

        # Workout progress for today's weekday
        js_weekday = today.isoweekday() % 7  # Mon=1...Sun=0 -> convert
        try:
            plan_day = WorkoutPlanDay.objects.prefetch_related("planned_exercises").get(
                user=user, weekday=js_weekday
            )
            total_ex = plan_day.planned_exercises.count()
            done_ex = CompletedExercise.objects.filter(
                user=user, planned_exercise__plan_day=plan_day, date=today, is_completed=True
            ).count()
            is_rest = plan_day.is_rest_day
            focus = plan_day.focus
        except WorkoutPlanDay.DoesNotExist:
            total_ex = done_ex = 0
            is_rest = True
            focus = "Rest"

        calorie_target = profile.daily_calorie_target or 0
        calories_consumed = log.calories_consumed
        calories_burned = log.calories_burned_steps
        calories_remaining = max(0, calorie_target - calories_consumed)
        net_calories = calories_consumed - calories_burned

        data = {
            "date": today,
            "calories": {
                "calorie_target": calorie_target,
                "calories_consumed": calories_consumed,
                "calories_remaining": calories_remaining,
                "calories_burned_steps": calories_burned,
                "net_calories": net_calories,
            },
            "macros": {
                "protein_g": log.protein_g,
                "carbs_g": log.carbs_g,
                "fats_g": log.fats_g,
                "fiber_g": log.fiber_g,
                "protein_target_g": profile.protein_target_g or 0,
                "carbs_target_g": profile.carbs_target_g or 0,
                "fats_target_g": profile.fats_target_g or 0,
            },
            "steps": log.steps,
            "step_goal": profile.step_goal,
            "water_glasses": log.water_glasses,
            "water_goal_glasses": profile.water_goal_glasses,
            "workout": {
                "total_exercises": total_ex,
                "completed_exercises": done_ex,
                "is_rest_day": is_rest,
                "focus": focus,
            },
        }
        return Response(data)


# -- Workouts ------------------------------------------------------------------

@extend_schema(tags=["workouts"], responses={200: WorkoutPlanDaySerializer(many=True)})
class WorkoutListView(APIView):
    """GET /api/workouts - full week plan."""

    serializer_class = WorkoutPlanDaySerializer

    def get(self, request):
        days = (
            WorkoutPlanDay.objects
            .filter(user=request.user)
            .prefetch_related("planned_exercises__exercise")
            .order_by("weekday")
        )
        serializer = WorkoutPlanDaySerializer(days, many=True, context={"request": request})
        return Response(serializer.data)


@extend_schema(
    tags=["workouts"],
    request=WorkoutDayUpdateSerializer,
    responses={200: WorkoutPlanDaySerializer},
)
class WorkoutDayUpdateView(APIView):
    """PUT /api/workouts/{weekday} - replace exercises for a specific day."""

    serializer_class = WorkoutDayUpdateSerializer

    def put(self, request, weekday: int):
        try:
            plan_day = WorkoutPlanDay.objects.get(user=request.user, weekday=weekday)
        except WorkoutPlanDay.DoesNotExist:
            from rest_framework.exceptions import NotFound
            raise NotFound(f"No workout plan day found for weekday={weekday}.")

        serializer = WorkoutDayUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            plan_day.planned_exercises.all().delete()
            for i, ex_data in enumerate(serializer.validated_data["exercises"], start=1):
                PlannedExercise.objects.create(
                    plan_day=plan_day,
                    exercise_id=ex_data["exercise_id"],
                    sets=ex_data.get("sets", 3),
                    reps=ex_data.get("reps", 10),
                    order=ex_data.get("order", i),
                )

        plan_day.refresh_from_db()
        return Response(
            WorkoutPlanDaySerializer(plan_day, context={"request": request}).data
        )


@extend_schema(
    tags=["workouts"],
    responses={200: CompletedExerciseSerializer},
)
class WorkoutCompleteView(APIView):
    """POST /api/workouts/{weekday}/complete - toggle exercise completion for today."""

    serializer_class = CompletedExerciseSerializer

    def post(self, request, weekday: int):
        planned_exercise_id = request.data.get("planned_exercise_id")
        sets_completed = request.data.get("sets_completed", 0)
        reps_completed = request.data.get("reps_completed", 0)

        if not planned_exercise_id:
            raise ValidationError({"planned_exercise_id": "This field is required."})

        try:
            planned_ex = PlannedExercise.objects.select_related("plan_day").get(
                id=planned_exercise_id, plan_day__user=request.user, plan_day__weekday=weekday
            )
        except PlannedExercise.DoesNotExist:
            from rest_framework.exceptions import NotFound
            raise NotFound("Planned exercise not found.")

        today = timezone.localdate()
        completion, created = CompletedExercise.objects.get_or_create(
            user=request.user, planned_exercise=planned_ex, date=today,
            defaults={
                "sets_completed": sets_completed,
                "reps_completed": reps_completed,
                "is_completed": True,
                "completed_at": timezone.now(),
            }
        )
        if not created:
            # Toggle
            completion.is_completed = not completion.is_completed
            completion.sets_completed = sets_completed or completion.sets_completed
            completion.reps_completed = reps_completed or completion.reps_completed
            if completion.is_completed:
                completion.completed_at = timezone.now()
            else:
                completion.completed_at = None
            completion.save()

        return Response(CompletedExerciseSerializer(completion).data)


@extend_schema(tags=["workouts"], responses={200: WorkoutPlanDaySerializer(many=True)})
class WorkoutRegenerateView(APIView):
    """POST /api/workouts/regenerate - rebuild the workout plan from preferences."""

    serializer_class = WorkoutPlanDaySerializer

    def post(self, request):
        profile = _get_user_profile_or_404(request.user)
        plan_data = generate_workout_plan(
            workout_split=profile.workout_split,
            workout_level=profile.workout_level,
            days_per_week=profile.days_per_week,
            fitness_goal=profile.fitness_goal,
            workout_location=profile.workout_location,
        )
        _build_workout_plan_from_generated(request.user, plan_data)

        days = (
            WorkoutPlanDay.objects
            .filter(user=request.user)
            .prefetch_related("planned_exercises__exercise")
            .order_by("weekday")
        )
        return Response(WorkoutPlanDaySerializer(days, many=True, context={"request": request}).data)


# -- Exercise Library ----------------------------------------------------------

@extend_schema(tags=["exercises"])
class ExerciseLibraryListView(generics.ListAPIView):
    """GET /api/exercises?search=&muscle_group="""

    serializer_class = ExerciseLibrarySerializer

    def get_queryset(self):
        qs = ExerciseLibrary.objects.all().order_by("muscle_group", "name")
        search = self.request.query_params.get("search")
        muscle_group = self.request.query_params.get("muscle_group")
        level = self.request.query_params.get("level")

        if search:
            qs = qs.filter(name__icontains=search)
        if muscle_group:
            qs = qs.filter(muscle_group=muscle_group)
        if level:
            qs = qs.filter(level=level)
        return qs


@extend_schema(tags=["exercises"], responses={200: OpenApiResponse(description="Exercise demonstration GIF.")})
class ExerciseGifProxyView(APIView):
    """GET /api/exercises/{id}/gif - proxy WorkoutX exercise demonstration GIF."""

    permission_classes = [permissions.AllowAny]
    serializer_class = ExerciseLibrarySerializer

    def get(self, request, pk: int):
        from .services.workoutx import fetch_exercise_gif_bytes, fetch_exercise_gif_url

        try:
            ex = ExerciseLibrary.objects.get(pk=pk)
        except ExerciseLibrary.DoesNotExist:
            from rest_framework.exceptions import NotFound
            raise NotFound("Exercise not found.")

        gif_url = ex.form_media_url
        if not gif_url:
            gif_url = fetch_exercise_gif_url(ex.name) or ""
            if gif_url:
                ex.form_media_url = gif_url
                ex.save(update_fields=["form_media_url"])

        if not gif_url:
            return Response(
                {"error": {"code": "not_found", "message": "Exercise GIF not available.", "fields": {}}},
                status=status.HTTP_404_NOT_FOUND,
            )

        fetched = fetch_exercise_gif_bytes(gif_url)
        if not fetched:
            return Response(
                {"error": {"code": "service_unavailable", "message": "Unable to fetch exercise GIF.", "fields": {}}},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        content, content_type = fetched
        resp = HttpResponse(content, content_type=content_type)
        resp["Cache-Control"] = "public, max-age=86400"
        return resp


# -- Food Vision ---------------------------------------------------------------

class VisionThrottle(UserRateThrottle):
    scope = "vision"


class FoodAnalyzeImageSerializer(serializers.Serializer):
    image = serializers.ImageField(help_text="Food photo (JPEG, PNG, WebP up to 5 MB)")


@extend_schema(
    tags=["food"],
    request=FoodAnalyzeImageSerializer,
    responses={200: OpenApiResponse(description="Nutrition breakdown from image.")},
)
class FoodAnalyzeView(APIView):
    """POST /api/food/analyze - multipart image with food analysis."""

    parser_classes = [MultiPartParser, FormParser]
    throttle_classes = [VisionThrottle]
    serializer_class = FoodAnalyzeImageSerializer

    def post(self, request):
        image_file = request.FILES.get("image")
        if not image_file:
            raise ValidationError({"image": "An image file is required."})

        # Validate content type
        if image_file.content_type not in ALLOWED_CONTENT_TYPES:
            raise ValidationError(
                {"image": f"Unsupported file type. Allowed: {', '.join(ALLOWED_CONTENT_TYPES)}"}
            )

        # Validate file size
        if image_file.size > MAX_IMAGE_SIZE_BYTES:
            raise ValidationError({"image": "Image exceeds 5 MB limit."})

        # Read and resize with Pillow
        try:
            pil_img = PilImage.open(io.BytesIO(image_file.read()))
            pil_img = pil_img.convert("RGB")
            # Resize to max 1024px on longest side while preserving aspect ratio
            max_dim = 1024
            if max(pil_img.size) > max_dim:
                pil_img.thumbnail((max_dim, max_dim), PilImage.LANCZOS)
        except Exception:
            raise ValidationError({"image": "Could not read image file. Please upload a valid image."})

        try:
            result = analyze_food_image(pil_img)
        except FoodNotDetectedError as exc:
            return Response(
                {"error": {"code": "no_food_detected", "message": str(exc), "fields": {}}},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except GeminiServiceError as exc:
            return Response(
                {"error": {"code": "service_unavailable", "message": str(exc), "fields": {}}},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(result)


# -- Diary ---------------------------------------------------------------------

@extend_schema(tags=["diary"])
class DiaryListCreateView(APIView):
    """GET /api/diary?date=  |  POST /api/diary"""

    serializer_class = FoodItemCreateSerializer

    @extend_schema(
        responses={200: OpenApiResponse(description="Diary items and day log totals.")}
    )
    def get(self, request):
        date_str = request.query_params.get("date")
        if date_str:
            try:
                from datetime import date as date_cls
                target_date = date_cls.fromisoformat(date_str)
            except ValueError:
                raise ValidationError({"date": "Invalid date format. Use YYYY-MM-DD."})
        else:
            target_date = timezone.localdate()

        log = get_or_create_daily_log(request.user, target_date)
        items = FoodItem.objects.filter(log=log).order_by("consumed_at")
        return Response({
            "date": target_date,
            "log": {
                "calories_consumed": log.calories_consumed,
                "protein_g": log.protein_g,
                "carbs_g": log.carbs_g,
                "fats_g": log.fats_g,
                "fiber_g": log.fiber_g,
            },
            "items": FoodItemSerializer(items, many=True).data,
        })

    @extend_schema(
        request=FoodItemCreateSerializer,
        responses={201: FoodItemSerializer},
    )
    def post(self, request):
        serializer = FoodItemCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        item = serializer.save()
        return Response(FoodItemSerializer(item).data, status=status.HTTP_201_CREATED)


@extend_schema(tags=["diary"])
class DiaryItemDetailView(APIView):
    """PATCH /api/diary/{id}  |  DELETE /api/diary/{id}"""

    serializer_class = FoodItemPatchSerializer

    def _get_item(self, request, pk):
        try:
            item = FoodItem.objects.select_related("log").get(pk=pk)
        except FoodItem.DoesNotExist:
            from rest_framework.exceptions import NotFound
            raise NotFound("Food item not found.")
        if item.user != request.user:
            raise PermissionDenied("You do not have permission to modify this item.")
        return item

    @extend_schema(
        request=FoodItemPatchSerializer,
        responses={200: FoodItemSerializer},
    )
    def patch(self, request, pk):
        item = self._get_item(request, pk)
        serializer = FoodItemPatchSerializer(item, data=request.data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(FoodItemSerializer(updated).data)

    @extend_schema(responses={204: None})
    def delete(self, request, pk):
        item = self._get_item(request, pk)
        log = item.log
        item.delete()
        if log:
            get_or_create_daily_log(request.user, log.date, recalculate=True)
        return Response(status=status.HTTP_204_NO_CONTENT)


# -- Hydration -----------------------------------------------------------------

@extend_schema(
    tags=["hydration"],
    request=HydrationSerializer,
    responses={200: OpenApiResponse(description="Water intake updated.")},
)
class HydrationView(APIView):
    """POST /api/hydration - set or increment water glasses for today."""

    serializer_class = HydrationSerializer

    def post(self, request):
        serializer = HydrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        date = data.get("date", timezone.localdate())
        log = get_or_create_daily_log(request.user, date)

        if data["mode"] == "set":
            log.water_glasses = data["glasses"]
        else:
            log.water_glasses = min(50, log.water_glasses + data["glasses"])

        log.save(update_fields=["water_glasses"])

        profile = _get_user_profile_or_404(request.user)
        return Response({
            "date": date,
            "water_glasses": log.water_glasses,
            "water_goal_glasses": profile.water_goal_glasses,
        })


# -- Steps ---------------------------------------------------------------------

@extend_schema(
    tags=["steps"],
    request=StepSyncSerializer,
    responses={200: OpenApiResponse(description="Step count and calorie summary.")},
)
class StepSyncView(APIView):
    """POST /api/steps/sync - sync step count for a date."""

    serializer_class = StepSyncSerializer

    def post(self, request):
        serializer = StepSyncSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        date = data.get("date", timezone.localdate())
        mode = data["mode"]
        new_steps = data["steps"]

        log = get_or_create_daily_log(request.user, date)
        error = validate_step_sync(new_steps, log.steps, mode)
        if error:
            raise ValidationError({"steps": error})

        if mode == "delta":
            log.steps = log.steps + new_steps
        else:
            log.steps = new_steps

        # Get user weight for step calorie calc
        try:
            weight = request.user.profile.weight_kg
        except UserProfile.DoesNotExist:
            weight = None

        log.calories_burned_steps = compute_step_calories(log.steps, weight)
        log.save(update_fields=["steps", "calories_burned_steps"])

        profile = _get_user_profile_or_404(request.user)
        return Response({
            "date": date,
            "steps": log.steps,
            "step_goal": profile.step_goal,
            "calories_burned_steps": log.calories_burned_steps,
            "calorie_summary": {
                "calorie_target": profile.daily_calorie_target or 0,
                "calories_consumed": log.calories_consumed,
                "calories_burned_steps": log.calories_burned_steps,
                "net_calories": log.calories_consumed - log.calories_burned_steps,
            },
        })


# -- Weekly Analytics ----------------------------------------------------------

@extend_schema(tags=["analytics"], responses={200: WeeklyAnalyticsSerializer})
class WeeklyAnalyticsView(APIView):
    """GET /api/analytics/weekly - last 7 days summary."""

    serializer_class = WeeklyAnalyticsSerializer

    def get(self, request):
        profile = _get_user_profile_or_404(request.user)
        today = timezone.localdate()

        days_data = []
        workout_streak = 0
        calorie_target = profile.daily_calorie_target or 0

        for i in range(6, -1, -1):
            d = today - timedelta(days=i)
            try:
                log = DailyFitnessLog.objects.get(user=request.user, date=d)
            except DailyFitnessLog.DoesNotExist:
                log = None

            days_data.append({
                "date": d,
                "weight_kg": log.weight_kg if log else None,
                "calories_consumed": log.calories_consumed if log else 0,
                "calorie_target": calorie_target,
                "steps": log.steps if log else 0,
            })

        # Adherence: days where consumed >= 80% of target and <= 110%
        adherent_days = sum(
            1 for d in days_data
            if calorie_target > 0 and
               (0.8 * calorie_target) <= d["calories_consumed"] <= (1.1 * calorie_target)
        )
        adherence_percent = round((adherent_days / 7) * 100, 1) if days_data else 0

        avg_calories = round(
            sum(d["calories_consumed"] for d in days_data) / len(days_data), 1
        ) if days_data else 0

        # Weight change (first vs last recorded weight)
        weights = [d["weight_kg"] for d in days_data if d["weight_kg"] is not None]
        weight_change = round(weights[-1] - weights[0], 2) if len(weights) >= 2 else None

        # Workout streak - consecutive days with at least 1 completed exercise
        streak = 0
        for i in range(len(days_data) - 1, -1, -1):
            d = days_data[i]["date"]
            js_weekday = d.isoweekday() % 7
            completed = CompletedExercise.objects.filter(
                user=request.user, date=d, is_completed=True
            ).exists()
            try:
                plan_day = WorkoutPlanDay.objects.get(user=request.user, weekday=js_weekday)
                if plan_day.is_rest_day or completed:
                    streak += 1
                else:
                    break
            except WorkoutPlanDay.DoesNotExist:
                break

        return Response({
            "days": days_data,
            "summary": {
                "avg_calories": avg_calories,
                "adherence_percent": adherence_percent,
                "weight_change": weight_change,
                "workout_streak": streak,
            },
        })
