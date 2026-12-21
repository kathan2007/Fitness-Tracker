"""
All fitness-domain models:
  UserProfile, DailyFitnessLog, FoodItem, WorkoutPlanDay,
  ExerciseLibrary, PlannedExercise, CompletedExercise
"""
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models
from django.utils import timezone


# ── Choices ───────────────────────────────────────────────────────────────────

class ActivityLevel(models.TextChoices):
    SEDENTARY = "sedentary", "Sedentary"
    LIGHT = "light", "Light"
    MODERATE = "moderate", "Moderate"
    ACTIVE = "active", "Active"
    VERY_ACTIVE = "very_active", "Very Active"


class FitnessGoal(models.TextChoices):
    FAT_LOSS = "fat_loss", "Fat Loss"
    MUSCLE_GAIN = "muscle_gain", "Muscle Gain"
    STRENGTH = "strength", "Strength"
    ENDURANCE = "endurance", "Endurance"
    GENERAL = "general", "General Fitness"


class DietPreference(models.TextChoices):
    VEG = "veg", "Vegetarian"
    NON_VEG = "non_veg", "Non-Vegetarian"
    VEGAN = "vegan", "Vegan"
    EGGETARIAN = "eggetarian", "Eggetarian"
    KETO = "keto", "Keto"


class WorkoutLevel(models.TextChoices):
    BEGINNER = "beginner", "Beginner"
    INTERMEDIATE = "intermediate", "Intermediate"
    ADVANCED = "advanced", "Advanced"


class WorkoutSplit(models.TextChoices):
    PPL = "ppl", "Push / Pull / Legs"
    BRO = "bro", "Bro Split"
    UPPER_LOWER = "upper_lower", "Upper / Lower"
    FULL_BODY = "full_body", "Full Body"


class WorkoutLocation(models.TextChoices):
    GYM = "gym", "Gym"
    HOME = "home", "Home"


class MealType(models.TextChoices):
    BREAKFAST = "breakfast", "Breakfast"
    LUNCH = "lunch", "Lunch"
    DINNER = "dinner", "Dinner"
    SNACK = "snack", "Snack"


class FoodSource(models.TextChoices):
    MANUAL = "manual", "Manual"
    AI_VISION = "ai_vision", "AI Vision"
    LIBRARY = "library", "Library"


class Gender(models.TextChoices):
    MALE = "male", "Male"
    FEMALE = "female", "Female"
    OTHER = "other", "Other"


class MuscleGroup(models.TextChoices):
    CHEST = "chest", "Chest"
    BACK = "back", "Back"
    SHOULDERS = "shoulders", "Shoulders"
    BICEPS = "biceps", "Biceps"
    TRICEPS = "triceps", "Triceps"
    LEGS = "legs", "Legs"
    GLUTES = "glutes", "Glutes"
    CORE = "core", "Core"
    FULL_BODY = "full_body", "Full Body"
    CARDIO = "cardio", "Cardio"
    FOREARMS = "forearms", "Forearms"
    CALVES = "calves", "Calves"


# ── UserProfile ───────────────────────────────────────────────────────────────

class UserProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile"
    )
    age = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(13), MaxValueValidator(100)]
    )
    gender = models.CharField(max_length=10, choices=Gender.choices)
    height_cm = models.FloatField(validators=[MinValueValidator(50), MaxValueValidator(300)])
    weight_kg = models.FloatField(validators=[MinValueValidator(20), MaxValueValidator(500)])
    target_weight_kg = models.FloatField(
        validators=[MinValueValidator(20), MaxValueValidator(500)], null=True, blank=True
    )
    activity_level = models.CharField(
        max_length=20, choices=ActivityLevel.choices, default=ActivityLevel.MODERATE
    )
    character_id = models.CharField(max_length=50, blank=True, default="default")
    fitness_goal = models.CharField(
        max_length=20, choices=FitnessGoal.choices, default=FitnessGoal.GENERAL
    )
    diet_preference = models.CharField(
        max_length=20, choices=DietPreference.choices, default=DietPreference.NON_VEG
    )
    workout_level = models.CharField(
        max_length=20, choices=WorkoutLevel.choices, default=WorkoutLevel.BEGINNER
    )
    workout_split = models.CharField(
        max_length=20, choices=WorkoutSplit.choices, default=WorkoutSplit.FULL_BODY
    )
    workout_location = models.CharField(
        max_length=10, choices=WorkoutLocation.choices, default=WorkoutLocation.GYM
    )
    days_per_week = models.PositiveSmallIntegerField(
        default=3, validators=[MinValueValidator(3), MaxValueValidator(6)]
    )
    water_goal_glasses = models.PositiveSmallIntegerField(default=8)
    water_reminder_interval_minutes = models.PositiveSmallIntegerField(default=60)
    sound_alert_enabled = models.BooleanField(default=True)
    # Computed targets (stored for fast dashboard reads)
    daily_calorie_target = models.FloatField(null=True, blank=True)
    protein_target_g = models.FloatField(null=True, blank=True)
    carbs_target_g = models.FloatField(null=True, blank=True)
    fats_target_g = models.FloatField(null=True, blank=True)
    step_goal = models.PositiveIntegerField(default=10000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "fitness_userprofile"

    def __str__(self):
        return f"Profile({self.user.email})"


# ── DailyFitnessLog ───────────────────────────────────────────────────────────

class DailyFitnessLog(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="daily_logs"
    )
    date = models.DateField()
    calories_consumed = models.FloatField(default=0)
    protein_g = models.FloatField(default=0)
    carbs_g = models.FloatField(default=0)
    fats_g = models.FloatField(default=0)
    fiber_g = models.FloatField(default=0)
    water_glasses = models.PositiveSmallIntegerField(default=0)
    steps = models.PositiveIntegerField(default=0)
    calories_burned_steps = models.FloatField(default=0)
    weight_kg = models.FloatField(
        null=True, blank=True,
        validators=[MinValueValidator(20), MaxValueValidator(500)]
    )

    class Meta:
        db_table = "fitness_dailyfitnesslog"
        unique_together = [("user", "date")]
        indexes = [models.Index(fields=["user", "date"])]

    def __str__(self):
        return f"Log({self.user.email} | {self.date})"


# ── FoodItem ──────────────────────────────────────────────────────────────────

class FoodItem(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="food_items",
        null=True, blank=True,
    )
    name = models.CharField(max_length=255)
    serving_description = models.CharField(max_length=255, blank=True)
    weight_g = models.FloatField(validators=[MinValueValidator(0)])
    calories = models.FloatField(validators=[MinValueValidator(0)])
    protein_g = models.FloatField(validators=[MinValueValidator(0)], default=0)
    carbs_g = models.FloatField(validators=[MinValueValidator(0)], default=0)
    fats_g = models.FloatField(validators=[MinValueValidator(0)], default=0)
    fiber_g = models.FloatField(validators=[MinValueValidator(0)], default=0)
    meal_type = models.CharField(
        max_length=20, choices=MealType.choices, default=MealType.SNACK
    )
    log = models.ForeignKey(
        DailyFitnessLog, on_delete=models.CASCADE, related_name="food_items",
        null=True, blank=True,
    )
    source = models.CharField(
        max_length=20, choices=FoodSource.choices, default=FoodSource.MANUAL
    )
    ai_confidence = models.FloatField(null=True, blank=True)
    image = models.ImageField(upload_to="food_images/", null=True, blank=True)
    consumed_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "fitness_fooditem"
        indexes = [models.Index(fields=["user", "consumed_at"])]

    def __str__(self):
        return f"{self.name} ({self.calories} kcal)"


# ── WorkoutPlanDay ────────────────────────────────────────────────────────────

class WorkoutPlanDay(models.Model):
    """
    weekday: 0=Sunday … 6=Saturday  (matches JavaScript Date.getDay())
    Sunday (0) is always a rest day.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workout_plan"
    )
    weekday = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(0), MaxValueValidator(6)]
    )
    is_rest_day = models.BooleanField(default=False)
    focus = models.CharField(max_length=50, blank=True)  # e.g. Push, Pull, Legs

    class Meta:
        db_table = "fitness_workoutplanday"
        unique_together = [("user", "weekday")]
        indexes = [models.Index(fields=["user", "weekday"])]
        ordering = ["weekday"]

    def __str__(self):
        return f"Day{self.weekday}({'Rest' if self.is_rest_day else self.focus})"


# ── ExerciseLibrary ───────────────────────────────────────────────────────────

class ExerciseLibrary(models.Model):
    name = models.CharField(max_length=255, unique=True)
    muscle_group = models.CharField(max_length=20, choices=MuscleGroup.choices)
    equipment = models.CharField(max_length=100, blank=True)
    level = models.CharField(
        max_length=20, choices=WorkoutLevel.choices, default=WorkoutLevel.BEGINNER
    )
    form_media_url = models.URLField(blank=True)
    is_compound = models.BooleanField(default=False)

    class Meta:
        db_table = "fitness_exerciselibrary"
        indexes = [
            models.Index(fields=["muscle_group"]),
            models.Index(fields=["level"]),
        ]

    def __str__(self):
        return self.name


# ── PlannedExercise ───────────────────────────────────────────────────────────

class PlannedExercise(models.Model):
    plan_day = models.ForeignKey(
        WorkoutPlanDay, on_delete=models.CASCADE, related_name="planned_exercises"
    )
    exercise = models.ForeignKey(ExerciseLibrary, on_delete=models.CASCADE)
    sets = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    reps = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = "fitness_plannedexercise"
        ordering = ["order"]

    def __str__(self):
        return f"{self.exercise.name} — {self.sets}×{self.reps}"


# ── CompletedExercise ─────────────────────────────────────────────────────────

class CompletedExercise(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="completed_exercises"
    )
    planned_exercise = models.ForeignKey(
        PlannedExercise, on_delete=models.CASCADE, related_name="completions"
    )
    date = models.DateField()
    sets_completed = models.PositiveSmallIntegerField(default=0)
    reps_completed = models.PositiveSmallIntegerField(default=0)
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "fitness_completedexercise"
        unique_together = [("user", "planned_exercise", "date")]
        indexes = [models.Index(fields=["user", "date"])]

    def __str__(self):
        status = "✓" if self.is_completed else "✗"
        return f"{status} {self.planned_exercise.exercise.name} on {self.date}"
