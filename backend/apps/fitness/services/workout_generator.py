"""
Workout generation engine.

Rules:
- weekday 0 (Sunday) is ALWAYS a rest day.
- Produces a 7-day plan (0=Sun … 6=Sat). Only active days get exercises.
- Splits: ppl, bro, upper_lower, full_body
- Level-specific set/rep ranges and exercise counts.
- Goal modifiers for rep ranges.
- Deterministic output (sorted queries).
"""
from __future__ import annotations
import random
from typing import List, Dict, Any

from apps.fitness.models import ExerciseLibrary, WorkoutLevel, MuscleGroup

# ── Weekday mapping (JS-compatible: 0=Sun, 1=Mon … 6=Sat) ────────────────────

WEEKDAY_NAMES = {0: "Sun", 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat"}

# ── Split definitions ─────────────────────────────────────────────────────────

SPLIT_TEMPLATES: Dict[str, Dict[int, List[Dict]]] = {
    "ppl": {
        3: [
            {"focus": "Push", "muscle_groups": ["chest", "shoulders", "triceps"]},
            {"focus": "Pull", "muscle_groups": ["back", "biceps"]},
            {"focus": "Legs", "muscle_groups": ["legs", "glutes", "calves"]},
        ],
        4: [
            {"focus": "Push", "muscle_groups": ["chest", "shoulders", "triceps"]},
            {"focus": "Pull", "muscle_groups": ["back", "biceps"]},
            {"focus": "Legs", "muscle_groups": ["legs", "glutes", "calves"]},
            {"focus": "Push (Intensity)", "muscle_groups": ["chest", "shoulders", "triceps"]},
        ],
        5: [
            {"focus": "Push", "muscle_groups": ["chest", "shoulders", "triceps"]},
            {"focus": "Pull", "muscle_groups": ["back", "biceps"]},
            {"focus": "Legs", "muscle_groups": ["legs", "glutes", "calves"]},
            {"focus": "Push (Volume)", "muscle_groups": ["chest", "shoulders", "triceps"]},
            {"focus": "Pull (Volume)", "muscle_groups": ["back", "biceps", "forearms"]},
        ],
        6: [
            {"focus": "Push", "muscle_groups": ["chest", "shoulders", "triceps"]},
            {"focus": "Pull", "muscle_groups": ["back", "biceps"]},
            {"focus": "Legs", "muscle_groups": ["legs", "glutes", "calves"]},
            {"focus": "Push (Volume)", "muscle_groups": ["chest", "shoulders", "triceps"]},
            {"focus": "Pull (Volume)", "muscle_groups": ["back", "biceps", "forearms"]},
            {"focus": "Legs (Volume)", "muscle_groups": ["legs", "glutes", "core"]},
        ],
    },
    "bro": {
        3: [
            {"focus": "Chest + Triceps", "muscle_groups": ["chest", "triceps"]},
            {"focus": "Back + Biceps", "muscle_groups": ["back", "biceps"]},
            {"focus": "Legs + Shoulders", "muscle_groups": ["legs", "shoulders"]},
        ],
        4: [
            {"focus": "Chest", "muscle_groups": ["chest", "triceps"]},
            {"focus": "Back", "muscle_groups": ["back", "biceps"]},
            {"focus": "Shoulders + Arms", "muscle_groups": ["shoulders", "biceps", "triceps"]},
            {"focus": "Legs", "muscle_groups": ["legs", "glutes"]},
        ],
        5: [
            {"focus": "Chest", "muscle_groups": ["chest", "triceps"]},
            {"focus": "Back", "muscle_groups": ["back", "biceps"]},
            {"focus": "Shoulders", "muscle_groups": ["shoulders"]},
            {"focus": "Arms", "muscle_groups": ["biceps", "triceps", "forearms"]},
            {"focus": "Legs", "muscle_groups": ["legs", "glutes", "calves"]},
        ],
        6: [
            {"focus": "Chest", "muscle_groups": ["chest"]},
            {"focus": "Back", "muscle_groups": ["back"]},
            {"focus": "Shoulders", "muscle_groups": ["shoulders"]},
            {"focus": "Arms", "muscle_groups": ["biceps", "triceps"]},
            {"focus": "Legs", "muscle_groups": ["legs", "glutes"]},
            {"focus": "Core + Cardio", "muscle_groups": ["core", "cardio"]},
        ],
    },
    "upper_lower": {
        # Upper/Lower works best with 4 days; we extend for 5-6
        3: [
            {"focus": "Upper A", "muscle_groups": ["chest", "back", "shoulders"]},
            {"focus": "Lower", "muscle_groups": ["legs", "glutes", "calves"]},
            {"focus": "Upper B", "muscle_groups": ["chest", "back", "biceps", "triceps"]},
        ],
        4: [
            {"focus": "Upper A", "muscle_groups": ["chest", "back", "shoulders"]},
            {"focus": "Lower A", "muscle_groups": ["legs", "glutes"]},
            {"focus": "Upper B", "muscle_groups": ["chest", "back", "biceps", "triceps"]},
            {"focus": "Lower B", "muscle_groups": ["legs", "calves", "core"]},
        ],
        5: [
            {"focus": "Upper A", "muscle_groups": ["chest", "back", "shoulders"]},
            {"focus": "Lower A", "muscle_groups": ["legs", "glutes"]},
            {"focus": "Upper B", "muscle_groups": ["chest", "back", "biceps", "triceps"]},
            {"focus": "Lower B", "muscle_groups": ["legs", "calves"]},
            {"focus": "Full Body", "muscle_groups": ["chest", "legs", "core"]},
        ],
        6: [
            {"focus": "Upper A", "muscle_groups": ["chest", "back", "shoulders"]},
            {"focus": "Lower A", "muscle_groups": ["legs", "glutes"]},
            {"focus": "Upper B", "muscle_groups": ["chest", "back", "biceps", "triceps"]},
            {"focus": "Lower B", "muscle_groups": ["legs", "calves", "core"]},
            {"focus": "Upper C", "muscle_groups": ["shoulders", "back", "biceps"]},
            {"focus": "Lower C + Core", "muscle_groups": ["legs", "glutes", "core"]},
        ],
    },
    "full_body": {
        3: [
            {"focus": "Full Body A", "muscle_groups": ["chest", "back", "legs", "shoulders"]},
            {"focus": "Full Body B", "muscle_groups": ["legs", "back", "chest", "core"]},
            {"focus": "Full Body C", "muscle_groups": ["chest", "shoulders", "legs", "biceps", "triceps"]},
        ],
        4: [
            {"focus": "Full Body A", "muscle_groups": ["chest", "back", "legs", "shoulders"]},
            {"focus": "Full Body B", "muscle_groups": ["legs", "back", "chest", "core"]},
            {"focus": "Full Body C", "muscle_groups": ["shoulders", "back", "legs", "biceps"]},
            {"focus": "Full Body D", "muscle_groups": ["chest", "legs", "core", "triceps"]},
        ],
        5: [
            {"focus": "Full Body A", "muscle_groups": ["chest", "back", "legs"]},
            {"focus": "Full Body B", "muscle_groups": ["shoulders", "legs", "core"]},
            {"focus": "Full Body C", "muscle_groups": ["chest", "back", "biceps", "triceps"]},
            {"focus": "Full Body D", "muscle_groups": ["legs", "glutes", "core"]},
            {"focus": "Full Body E", "muscle_groups": ["chest", "shoulders", "back"]},
        ],
        6: [
            {"focus": "Full Body A", "muscle_groups": ["chest", "back", "legs"]},
            {"focus": "Full Body B", "muscle_groups": ["shoulders", "legs", "core"]},
            {"focus": "Full Body C", "muscle_groups": ["chest", "back", "biceps", "triceps"]},
            {"focus": "Full Body D", "muscle_groups": ["legs", "glutes", "calves"]},
            {"focus": "Full Body E", "muscle_groups": ["chest", "shoulders", "back", "core"]},
            {"focus": "Full Body F", "muscle_groups": ["legs", "back", "biceps"]},
        ],
    },
}

# ── Level parameters ──────────────────────────────────────────────────────────

LEVEL_PARAMS = {
    "beginner": {"exercises": (4, 5), "sets": (3, 3), "reps": (10, 12)},
    "intermediate": {"exercises": (5, 6), "sets": (3, 4), "reps": (8, 12)},
    "advanced": {"exercises": (6, 7), "sets": (4, 5), "reps": (6, 12)},
}

GOAL_REP_MODIFIER = {
    "fat_loss": {"reps_delta": 3},    # higher reps
    "muscle_gain": {"reps_delta": 0},
    "strength": {"reps_delta": -4},   # lower reps (4-6 range)
    "endurance": {"reps_delta": 4},
    "general": {"reps_delta": 0},
}


# ── Active weekday assignment ─────────────────────────────────────────────────

def _assign_active_weekdays(days_per_week: int) -> List[int]:
    """
    Distribute `days_per_week` training days Mon-Sat (1-6).
    Sunday (0) is always rest.
    Spread days to avoid consecutive heavy sessions when possible.
    """
    if days_per_week == 3:
        return [1, 3, 5]  # Mon, Wed, Fri
    elif days_per_week == 4:
        return [1, 2, 4, 5]  # Mon, Tue, Thu, Fri
    elif days_per_week == 5:
        return [1, 2, 3, 4, 5]  # Mon-Fri
    else:  # 6
        return [1, 2, 3, 4, 5, 6]  # Mon-Sat


# ── Exercise fetching ─────────────────────────────────────────────────────────

HOME_EQUIPMENT = ("Bodyweight", "Dumbbell", "Kettlebell", "Equipment")


def _get_exercises_for_groups(
    muscle_groups: List[str],
    level: str,
    count: int,
    compound_first: bool = True,
    workout_location: str = "gym",
) -> List[ExerciseLibrary]:
    """
    Fetch exercises from ExerciseLibrary evenly across the given muscle groups.
    Filters out machines/cables/barbells when workout_location == 'home'.
    Prefer compounds first within each group. Deterministic sort.
    """
    level_priority = {
        "beginner": ["beginner"],
        "intermediate": ["intermediate", "beginner"],
        "advanced": ["advanced", "intermediate", "beginner"],
    }
    allowed_levels = level_priority.get(level, ["beginner"])

    qs = ExerciseLibrary.objects.filter(
        muscle_group__in=muscle_groups, level__in=allowed_levels
    )
    if workout_location == "home":
        qs = qs.filter(equipment__in=HOME_EQUIPMENT)

    exercises = list(qs.order_by("-is_compound", "muscle_group", "name"))

    # For beginner — filter to exclude complex equipment
    if level == "beginner":
        machine_or_basic = [e for e in exercises if e.equipment in ("Machine", "Dumbbell", "Bodyweight", "Cable")]
        if len(machine_or_basic) >= count:
            exercises = machine_or_basic

    if len(exercises) <= count:
        return exercises

    # Bucket by muscle_group preserving order, then pick round-robin so every
    # muscle group in the split (e.g. chest + shoulders + triceps) is included.
    buckets: Dict[str, List[ExerciseLibrary]] = {mg: [] for mg in muscle_groups}
    for ex in exercises:
        if ex.muscle_group in buckets:
            buckets[ex.muscle_group].append(ex)

    selected: List[ExerciseLibrary] = []
    seen_ids = set()
    while len(selected) < count:
        added_any = False
        for mg in muscle_groups:
            if len(selected) >= count:
                break
            while buckets[mg]:
                candidate = buckets[mg].pop(0)
                if candidate.id not in seen_ids:
                    selected.append(candidate)
                    seen_ids.add(candidate.id)
                    added_any = True
                    break
        if not added_any:
            break

    if compound_first:
        selected.sort(key=lambda e: (not e.is_compound, muscle_groups.index(e.muscle_group) if e.muscle_group in muscle_groups else 99, e.name))

    return selected


# ── Set/rep derivation ────────────────────────────────────────────────────────

def _derive_set_reps(level: str, goal: str, is_compound: bool) -> tuple[int, int]:
    params = LEVEL_PARAMS[level]
    sets = params["sets"][0] if goal == "endurance" else params["sets"][1]
    reps_base = (params["reps"][0] + params["reps"][1]) // 2

    modifier = GOAL_REP_MODIFIER.get(goal, {}).get("reps_delta", 0)
    reps = max(4, min(25, reps_base + modifier))

    # Strength goal with compounds → lower reps, higher sets
    if goal == "strength" and is_compound:
        reps = 5
        sets = params["sets"][1]  # max sets
    elif goal == "fat_loss":
        sets = params["sets"][1]  # higher volume

    return sets, reps


# ── Core generator ────────────────────────────────────────────────────────────

def generate_workout_plan(
    workout_split: str,
    workout_level: str,
    days_per_week: int,
    fitness_goal: str,
    workout_location: str = "gym",
) -> List[Dict[str, Any]]:
    """
    Returns a list of 7 day dicts (indexed 0=Sun … 6=Sat).

    Each dict:
      {
        "weekday": int,          # 0-6
        "is_rest_day": bool,
        "focus": str,            # e.g. "Push"
        "exercises": [
          {
            "exercise_id": int,
            "exercise_name": str,
            "muscle_group": str,
            "sets": int,
            "reps": int,
            "order": int,
          },
          ...
        ]
      }
    """
    split_key = workout_split if workout_split in SPLIT_TEMPLATES else "full_body"
    days_key = max(3, min(6, days_per_week))

    day_templates = SPLIT_TEMPLATES[split_key].get(
        days_key, SPLIT_TEMPLATES[split_key][3]
    )
    active_weekdays = _assign_active_weekdays(days_per_week)

    params = LEVEL_PARAMS.get(workout_level, LEVEL_PARAMS["beginner"])
    exercises_per_day = params["exercises"][1]  # use upper bound

    # Build plan indexed by weekday
    plan: List[Dict[str, Any]] = []

    template_idx = 0
    for weekday in range(7):
        if weekday == 0 or weekday not in active_weekdays:
            # Rest day
            plan.append({
                "weekday": weekday,
                "is_rest_day": True,
                "focus": "Rest",
                "exercises": [],
            })
        else:
            tmpl = day_templates[template_idx % len(day_templates)]
            template_idx += 1
            muscle_groups = tmpl["muscle_groups"]

            db_exercises = _get_exercises_for_groups(
                muscle_groups,
                workout_level,
                exercises_per_day,
                compound_first=True,
                workout_location=workout_location,
            )

            exercise_list = []
            for order, ex in enumerate(db_exercises, start=1):
                sets, reps = _derive_set_reps(workout_level, fitness_goal, ex.is_compound)
                exercise_list.append({
                    "exercise_id": ex.id,
                    "exercise_name": ex.name,
                    "muscle_group": ex.muscle_group,
                    "sets": sets,
                    "reps": reps,
                    "order": order,
                })

            # Fat loss finisher
            if fitness_goal == "fat_loss":
                cardio_qs = ExerciseLibrary.objects.filter(muscle_group="cardio")
                if workout_location == "home":
                    cardio_qs = cardio_qs.filter(equipment__in=HOME_EQUIPMENT)
                cardio = cardio_qs.first()
                if cardio:
                    exercise_list.append({
                        "exercise_id": cardio.id,
                        "exercise_name": cardio.name,
                        "muscle_group": "cardio",
                        "sets": 1,
                        "reps": 20,
                        "order": len(exercise_list) + 1,
                    })

            plan.append({
                "weekday": weekday,
                "is_rest_day": False,
                "focus": tmpl["focus"],
                "exercises": exercise_list,
            })

    return plan
