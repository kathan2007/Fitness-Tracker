from django.contrib import admin
from .models import (
    UserProfile, DailyFitnessLog, FoodItem,
    WorkoutPlanDay, ExerciseLibrary, PlannedExercise, CompletedExercise
)


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ["user", "age", "gender", "fitness_goal", "workout_level", "updated_at"]
    search_fields = ["user__email"]
    list_filter = ["fitness_goal", "workout_level", "workout_split", "activity_level"]


@admin.register(DailyFitnessLog)
class DailyFitnessLogAdmin(admin.ModelAdmin):
    list_display = ["user", "date", "calories_consumed", "steps", "water_glasses"]
    list_filter = ["date"]
    search_fields = ["user__email"]


@admin.register(FoodItem)
class FoodItemAdmin(admin.ModelAdmin):
    list_display = ["name", "calories", "meal_type", "source", "consumed_at"]
    list_filter = ["meal_type", "source"]
    search_fields = ["name"]


@admin.register(WorkoutPlanDay)
class WorkoutPlanDayAdmin(admin.ModelAdmin):
    list_display = ["user", "weekday", "focus", "is_rest_day"]
    list_filter = ["is_rest_day"]


@admin.register(ExerciseLibrary)
class ExerciseLibraryAdmin(admin.ModelAdmin):
    list_display = ["name", "muscle_group", "level", "equipment", "is_compound"]
    list_filter = ["muscle_group", "level", "is_compound"]
    search_fields = ["name"]


@admin.register(PlannedExercise)
class PlannedExerciseAdmin(admin.ModelAdmin):
    list_display = ["plan_day", "exercise", "sets", "reps", "order"]


@admin.register(CompletedExercise)
class CompletedExerciseAdmin(admin.ModelAdmin):
    list_display = ["user", "planned_exercise", "date", "is_completed"]
    list_filter = ["is_completed", "date"]
    search_fields = ["user__email"]
