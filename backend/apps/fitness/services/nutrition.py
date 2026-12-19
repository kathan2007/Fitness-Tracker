"""
Nutrition calculation service (pure functions — no Django ORM).

Implements:
- Mifflin-St Jeor BMR
- TDEE with activity multipliers
- Goal-based calorie adjustment with safety floors
- Macro distribution by goal and diet preference
- Step calorie estimation
"""
from typing import Literal

# ── Constants ─────────────────────────────────────────────────────────────────

ACTIVITY_MULTIPLIERS = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "very_active": 1.9,
}

SAFE_CALORIE_FLOOR = {
    "female": 1200.0,
    "male": 1500.0,
    "other": 1350.0,
}

DEFAULT_KCAL_PER_STEP = 0.04


# ── Core calculations ─────────────────────────────────────────────────────────

def calculate_bmr(weight_kg: float, height_cm: float, age: int, gender: str) -> float:
    """Mifflin-St Jeor BMR formula."""
    base = 10 * weight_kg + 6.25 * height_cm - 5 * age
    if gender == "male":
        return base + 5
    elif gender == "female":
        return base - 161
    else:
        # Average for 'other'
        return base - 78  # midpoint of +5 and -161


def calculate_tdee(bmr: float, activity_level: str) -> float:
    """Total Daily Energy Expenditure."""
    multiplier = ACTIVITY_MULTIPLIERS.get(activity_level, 1.55)
    return round(bmr * multiplier, 1)


def calculate_calorie_target(
    tdee: float,
    fitness_goal: str,
    gender: str,
) -> float:
    """
    Adjust calories by goal.
    fat_loss: -400 to -500 kcal, never below safe floor.
    muscle_gain: +250 to +300 kcal.
    Others: TDEE.
    """
    floor = SAFE_CALORIE_FLOOR.get(gender, 1350.0)

    if fitness_goal == "fat_loss":
        target = tdee - 450
        return round(max(target, floor), 1)
    elif fitness_goal == "muscle_gain":
        return round(tdee + 275, 1)
    else:
        return round(tdee, 1)


def calculate_macros(
    calorie_target: float,
    weight_kg: float,
    fitness_goal: str,
    diet_preference: str,
) -> dict:
    """
    Returns protein_g, carbs_g, fats_g as a dict.

    Protein:
      - fat_loss: 2.2 g/kg
      - muscle_gain: 2.0 g/kg
      - other: 1.8 g/kg

    Fat: ~25% of calories (keto: 70-75%)
    Carbs: remainder (keto: very low)
    """
    # Protein
    protein_grams_per_kg = {
        "fat_loss": 2.2,
        "muscle_gain": 2.0,
        "strength": 2.0,
        "endurance": 1.8,
        "general": 1.8,
    }.get(fitness_goal, 1.8)

    protein_g = round(protein_grams_per_kg * weight_kg, 1)
    protein_kcal = protein_g * 4

    if diet_preference == "keto":
        # Keto: fat ~70% of calories, carbs minimal (~5%)
        fat_kcal = calorie_target * 0.70
        carb_kcal = calorie_target * 0.05
        fats_g = round(fat_kcal / 9, 1)
        carbs_g = round(carb_kcal / 4, 1)
        # Re-derive protein from remaining
        remaining_kcal = calorie_target - fat_kcal - carb_kcal
        protein_g = round(max(remaining_kcal / 4, protein_g), 1)
    else:
        fat_kcal = calorie_target * 0.25
        fats_g = round(fat_kcal / 9, 1)
        remaining_kcal = calorie_target - protein_kcal - fat_kcal
        carbs_g = round(max(remaining_kcal / 4, 0), 1)

    return {
        "protein_g": protein_g,
        "carbs_g": carbs_g,
        "fats_g": fats_g,
    }


def compute_nutrition_targets(
    weight_kg: float,
    height_cm: float,
    age: int,
    gender: str,
    activity_level: str,
    fitness_goal: str,
    diet_preference: str,
) -> dict:
    """
    Convenience wrapper that runs the full pipeline and returns all targets.
    """
    bmr = calculate_bmr(weight_kg, height_cm, age, gender)
    tdee = calculate_tdee(bmr, activity_level)
    calorie_target = calculate_calorie_target(tdee, fitness_goal, gender)
    macros = calculate_macros(calorie_target, weight_kg, fitness_goal, diet_preference)
    return {
        "bmr": round(bmr, 1),
        "tdee": round(tdee, 1),
        "daily_calorie_target": calorie_target,
        **macros,
    }


def step_calories(steps: int, kcal_per_step: float = DEFAULT_KCAL_PER_STEP) -> float:
    """Estimate calories burned from step count."""
    return round(steps * kcal_per_step, 2)
