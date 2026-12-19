"""
Unit tests for nutrition (BMR / TDEE / macros / steps).
These are pure-function tests — no DB required.
"""
import pytest
from apps.fitness.services.nutrition import (
    calculate_bmr, calculate_tdee, calculate_calorie_target,
    calculate_macros, compute_nutrition_targets, step_calories,
    SAFE_CALORIE_FLOOR,
)


class TestBMR:
    def test_male_bmr(self):
        # 25yo male 80kg 180cm → 10*80 + 6.25*180 - 5*25 + 5 = 800+1125-125+5 = 1805
        bmr = calculate_bmr(80, 180, 25, "male")
        assert bmr == pytest.approx(1805.0)

    def test_female_bmr(self):
        # 30yo female 60kg 165cm → 10*60 + 6.25*165 - 5*30 - 161 = 600+1031.25-150-161 = 1320.25
        bmr = calculate_bmr(60, 165, 30, "female")
        assert bmr == pytest.approx(1320.25)

    def test_other_gender_midpoint(self):
        bmr_male = calculate_bmr(70, 175, 28, "male")
        bmr_female = calculate_bmr(70, 175, 28, "female")
        bmr_other = calculate_bmr(70, 175, 28, "other")
        # Other should be between male and female
        assert bmr_female < bmr_other < bmr_male


class TestTDEE:
    def test_sedentary_multiplier(self):
        bmr = 1800.0
        tdee = calculate_tdee(bmr, "sedentary")
        assert tdee == pytest.approx(1800 * 1.2, rel=0.001)

    def test_very_active_multiplier(self):
        bmr = 1800.0
        tdee = calculate_tdee(bmr, "very_active")
        assert tdee == pytest.approx(1800 * 1.9, rel=0.001)

    def test_unknown_level_defaults_moderate(self):
        bmr = 2000.0
        tdee = calculate_tdee(bmr, "undefined_level")
        assert tdee == pytest.approx(2000 * 1.55, rel=0.001)


class TestCalorieTarget:
    def test_fat_loss_cut(self):
        # 2500 TDEE fat_loss → 2050
        target = calculate_calorie_target(2500, "fat_loss", "male")
        assert target == pytest.approx(2050.0)

    def test_fat_loss_respects_floor_male(self):
        # 1700 TDEE, -450 = 1250 → below male floor 1500 → clamped
        target = calculate_calorie_target(1700, "fat_loss", "male")
        assert target >= SAFE_CALORIE_FLOOR["male"]

    def test_fat_loss_respects_floor_female(self):
        target = calculate_calorie_target(1500, "fat_loss", "female")
        assert target >= SAFE_CALORIE_FLOOR["female"]

    def test_muscle_gain_surplus(self):
        target = calculate_calorie_target(2500, "muscle_gain", "male")
        assert target == pytest.approx(2775.0)

    def test_general_equals_tdee(self):
        target = calculate_calorie_target(2200, "general", "male")
        assert target == pytest.approx(2200.0)


class TestMacros:
    def test_protein_fat_loss(self):
        macros = calculate_macros(2000, 80, "fat_loss", "non_veg")
        # 2.2g/kg × 80kg = 176g protein
        assert macros["protein_g"] == pytest.approx(176.0)

    def test_fat_is_25_percent(self):
        macros = calculate_macros(2000, 70, "general", "veg")
        fat_kcal = macros["fats_g"] * 9
        assert fat_kcal == pytest.approx(2000 * 0.25, rel=0.02)

    def test_keto_low_carbs(self):
        macros = calculate_macros(2000, 75, "fat_loss", "keto")
        # Keto carbs should be very low (~5% of calories = 100kcal / 4 = 25g)
        assert macros["carbs_g"] <= 30

    def test_keto_high_fat(self):
        macros = calculate_macros(2000, 75, "general", "keto")
        fat_kcal = macros["fats_g"] * 9
        # Should be ~70% of calories
        assert fat_kcal >= 1200

    def test_no_negative_carbs(self):
        macros = calculate_macros(1500, 90, "fat_loss", "non_veg")
        assert macros["carbs_g"] >= 0


class TestStepCalories:
    def test_default_rate(self):
        cal = step_calories(10000)
        assert cal == pytest.approx(10000 * 0.04)

    def test_custom_rate(self):
        cal = step_calories(5000, kcal_per_step=0.05)
        assert cal == pytest.approx(250.0)

    def test_zero_steps(self):
        assert step_calories(0) == 0.0


class TestComputeNutritionTargets:
    def test_returns_all_keys(self):
        result = compute_nutrition_targets(
            weight_kg=75, height_cm=175, age=28,
            gender="male", activity_level="moderate",
            fitness_goal="general", diet_preference="non_veg"
        )
        for key in ["bmr", "tdee", "daily_calorie_target", "protein_g", "carbs_g", "fats_g"]:
            assert key in result

    def test_values_are_positive(self):
        result = compute_nutrition_targets(
            weight_kg=65, height_cm=160, age=25,
            gender="female", activity_level="light",
            fitness_goal="fat_loss", diet_preference="veg"
        )
        assert result["daily_calorie_target"] > 0
        assert result["protein_g"] > 0
