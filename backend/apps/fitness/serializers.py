"""
All DRF serializers for the fitness app.
"""
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from drf_spectacular.utils import extend_schema_field

from .models import (
    UserProfile, DailyFitnessLog, FoodItem,
    WorkoutPlanDay, ExerciseLibrary, PlannedExercise, CompletedExercise,
)


# ── UserProfile ───────────────────────────────────────────────────────────────

class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        exclude = ["user", "id"]
        read_only_fields = ["daily_calorie_target", "protein_target_g", "carbs_target_g", "fats_target_g", "created_at", "updated_at"]


class OnboardingSerializer(serializers.ModelSerializer):
    """Accepts full onboarding payload; user is injected from request."""

    class Meta:
        model = UserProfile
        fields = [
            "age", "gender", "height_cm", "weight_kg", "target_weight_kg",
            "activity_level", "character_id", "fitness_goal", "diet_preference",
            "workout_level", "workout_split", "workout_location", "days_per_week",
            "water_goal_glasses", "water_reminder_interval_minutes",
            "sound_alert_enabled", "step_goal",
        ]

    def validate_days_per_week(self, value):
        if not (3 <= value <= 6):
            raise serializers.ValidationError("days_per_week must be between 3 and 6.")
        return value


# ── Exercise Library ──────────────────────────────────────────────────────────

class ExerciseLibrarySerializer(serializers.ModelSerializer):
    form_media_url = serializers.SerializerMethodField()

    class Meta:
        model = ExerciseLibrary
        fields = "__all__"

    def get_form_media_url(self, obj) -> str:
        from django.conf import settings

        if obj.form_media_url and "workoutxapp.com" not in obj.form_media_url:
            return obj.form_media_url
        if getattr(settings, "WORKOUTX_API_KEY", ""):
            request = self.context.get("request")
            path = f"/api/exercises/{obj.id}/gif"
            return request.build_absolute_uri(path) if request else path
        return obj.form_media_url or ""


# ── Planned Exercise ──────────────────────────────────────────────────────────

class PlannedExerciseSerializer(serializers.ModelSerializer):
    exercise = ExerciseLibrarySerializer(read_only=True)
    exercise_id = serializers.PrimaryKeyRelatedField(
        queryset=ExerciseLibrary.objects.all(), write_only=True, source="exercise"
    )

    class Meta:
        model = PlannedExercise
        fields = ["id", "exercise", "exercise_id", "sets", "reps", "order"]


class PlannedExerciseWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlannedExercise
        fields = ["exercise", "sets", "reps", "order"]


# ── CompletedExercise ──────────────────────────────────────────────────────────

class CompletedExerciseSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompletedExercise
        fields = ["id", "planned_exercise", "date", "sets_completed", "reps_completed", "is_completed", "completed_at"]
        read_only_fields = ["id", "completed_at"]


# ── WorkoutPlanDay ────────────────────────────────────────────────────────────

class WorkoutPlanDaySerializer(serializers.ModelSerializer):
    planned_exercises = PlannedExerciseSerializer(many=True, read_only=True)
    completed_exercises = serializers.SerializerMethodField()

    class Meta:
        model = WorkoutPlanDay
        fields = ["id", "weekday", "is_rest_day", "focus", "planned_exercises", "completed_exercises"]

    @extend_schema_field(CompletedExerciseSerializer(many=True))
    def get_completed_exercises(self, obj):
        request = self.context.get("request")
        if not request:
            return []
        today = timezone.localdate()
        completions = CompletedExercise.objects.filter(
            user=request.user, planned_exercise__plan_day=obj, date=today
        ).select_related("planned_exercise")
        return CompletedExerciseSerializer(completions, many=True).data


class WorkoutDayUpdateSerializer(serializers.Serializer):
    """Used for PUT /workouts/{weekday} — replace exercises on a day."""
    exercises = serializers.ListField(
        child=serializers.DictField(), allow_empty=True
    )

    def validate_exercises(self, value):
        for item in value:
            if "exercise_id" not in item:
                raise serializers.ValidationError("Each exercise must have 'exercise_id'.")
            if not ExerciseLibrary.objects.filter(id=item["exercise_id"]).exists():
                raise serializers.ValidationError(f"exercise_id {item['exercise_id']} not found.")
            if "sets" not in item or "reps" not in item:
                raise serializers.ValidationError("Each exercise must have 'sets' and 'reps'.")
        return value


# ── DailyFitnessLog ───────────────────────────────────────────────────────────

class DailyFitnessLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyFitnessLog
        fields = [
            "id", "date", "calories_consumed", "protein_g", "carbs_g",
            "fats_g", "fiber_g", "water_glasses", "steps",
            "calories_burned_steps", "weight_kg",
        ]
        read_only_fields = ["id", "calories_consumed", "protein_g", "carbs_g", "fats_g", "fiber_g"]


# ── FoodItem ──────────────────────────────────────────────────────────────────

class FoodItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodItem
        fields = [
            "id", "name", "serving_description", "weight_g",
            "calories", "protein_g", "carbs_g", "fats_g", "fiber_g",
            "meal_type", "source", "ai_confidence", "consumed_at",
        ]
        read_only_fields = ["id"]


class FoodItemCreateSerializer(serializers.ModelSerializer):
    date = serializers.DateField(write_only=True, required=False)

    class Meta:
        model = FoodItem
        fields = [
            "name", "serving_description", "weight_g",
            "calories", "protein_g", "carbs_g", "fats_g", "fiber_g",
            "meal_type", "source", "ai_confidence", "consumed_at", "date",
        ]

    def create(self, validated_data):
        from apps.fitness.utils import get_or_create_daily_log
        request = self.context["request"]
        date = validated_data.pop("date", timezone.localdate())
        log = get_or_create_daily_log(request.user, date)
        item = FoodItem.objects.create(user=request.user, log=log, **validated_data)
        # Recalculate log totals
        get_or_create_daily_log(request.user, date, recalculate=True)
        return item


class FoodItemPatchSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodItem
        fields = ["name", "serving_description", "weight_g", "calories", "protein_g", "carbs_g", "fats_g", "fiber_g", "meal_type"]

    def update(self, instance, validated_data):
        instance = super().update(instance, validated_data)
        # Recalculate
        from apps.fitness.utils import get_or_create_daily_log
        if instance.log:
            get_or_create_daily_log(instance.user, instance.log.date, recalculate=True)
        return instance


# ── Hydration ─────────────────────────────────────────────────────────────────

class HydrationSerializer(serializers.Serializer):
    glasses = serializers.IntegerField(min_value=0, max_value=50)
    date = serializers.DateField(required=False)
    mode = serializers.ChoiceField(choices=["set", "increment"], default="increment")


# ── Steps ─────────────────────────────────────────────────────────────────────

class StepSyncSerializer(serializers.Serializer):
    steps = serializers.IntegerField(min_value=0)
    date = serializers.DateField(required=False)
    mode = serializers.ChoiceField(choices=["delta", "total"], default="delta")


# ── Dashboard ─────────────────────────────────────────────────────────────────

class CalorieSummarySerializer(serializers.Serializer):
    calorie_target = serializers.FloatField()
    calories_consumed = serializers.FloatField()
    calories_remaining = serializers.FloatField()
    calories_burned_steps = serializers.FloatField()
    net_calories = serializers.FloatField()


class MacroSummarySerializer(serializers.Serializer):
    protein_g = serializers.FloatField()
    carbs_g = serializers.FloatField()
    fats_g = serializers.FloatField()
    fiber_g = serializers.FloatField()
    protein_target_g = serializers.FloatField()
    carbs_target_g = serializers.FloatField()
    fats_target_g = serializers.FloatField()


class WorkoutProgressSerializer(serializers.Serializer):
    total_exercises = serializers.IntegerField()
    completed_exercises = serializers.IntegerField()
    is_rest_day = serializers.BooleanField()
    focus = serializers.CharField()


class DashboardSummarySerializer(serializers.Serializer):
    date = serializers.DateField()
    calories = CalorieSummarySerializer()
    macros = MacroSummarySerializer()
    steps = serializers.IntegerField()
    step_goal = serializers.IntegerField()
    water_glasses = serializers.IntegerField()
    water_goal_glasses = serializers.IntegerField()
    workout = WorkoutProgressSerializer()


# ── Analytics ─────────────────────────────────────────────────────────────────

class WeeklyDaySerializer(serializers.Serializer):
    date = serializers.DateField()
    weight_kg = serializers.FloatField(allow_null=True)
    calories_consumed = serializers.FloatField()
    calorie_target = serializers.FloatField()
    steps = serializers.IntegerField()


class WeeklySummarySerializer(serializers.Serializer):
    avg_calories = serializers.FloatField()
    adherence_percent = serializers.FloatField()
    weight_change = serializers.FloatField(allow_null=True)
    workout_streak = serializers.IntegerField()


class WeeklyAnalyticsSerializer(serializers.Serializer):
    days = WeeklyDaySerializer(many=True)
    summary = WeeklySummarySerializer()
