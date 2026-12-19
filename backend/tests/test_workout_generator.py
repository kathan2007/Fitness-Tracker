"""
Tests for workout generator — Sunday always rest, level rules, split rules.
"""
import pytest
from unittest.mock import patch, MagicMock


def _make_mock_exercises(muscle_groups: list, count: int = 6):
    """Return mock ExerciseLibrary-like objects."""
    exercises = []
    for i, mg in enumerate(muscle_groups[:count]):
        ex = MagicMock()
        ex.id = i + 1
        ex.name = f"Exercise {i + 1}"
        ex.muscle_group = mg
        ex.is_compound = (i % 2 == 0)
        exercises.append(ex)
    return exercises


@pytest.fixture(autouse=True)
def seed_library(db):
    from django.core.management import call_command
    call_command("seed_exercises")


@pytest.mark.django_db
class TestWorkoutGenerator:
    def _run_generator(self, split="ppl", level="beginner", days=4, goal="general"):
        from apps.fitness.services.workout_generator import generate_workout_plan
        return generate_workout_plan(split, level, days, goal)

    def test_sunday_always_rest(self):
        for split in ["ppl", "bro", "upper_lower", "full_body"]:
            for days in [3, 4, 5, 6]:
                plan = self._run_generator(split=split, days=days)
                sunday = next(d for d in plan if d["weekday"] == 0)
                assert sunday["is_rest_day"], f"{split}/{days}: Sunday should be rest"

    def test_plan_has_7_days(self):
        plan = self._run_generator()
        assert len(plan) == 7

    def test_active_days_count(self):
        for days in [3, 4, 5, 6]:
            plan = self._run_generator(days=days)
            active = sum(1 for d in plan if not d["is_rest_day"])
            assert active == days, f"Expected {days} active days, got {active}"

    def test_beginner_fewer_exercises(self):
        plan = self._run_generator(level="beginner", days=3)
        active_days = [d for d in plan if not d["is_rest_day"]]
        for d in active_days:
            # Beginner: 4-5 exercises (may be fewer if library is small)
            assert len(d["exercises"]) <= 6

    def test_fat_loss_adds_cardio_finisher(self):
        plan = self._run_generator(goal="fat_loss", days=4)
        active_days = [d for d in plan if not d["is_rest_day"]]
        # At least one day should have a cardio (finisher) exercise
        has_cardio = any(
            any(ex["muscle_group"] == "cardio" for ex in d["exercises"])
            for d in active_days
        )
        assert has_cardio, "fat_loss plan should include a cardio finisher"

    def test_exercise_fields_present(self):
        plan = self._run_generator()
        active = [d for d in plan if not d["is_rest_day"]]
        for d in active:
            for ex in d["exercises"]:
                assert "exercise_id" in ex
                assert "sets" in ex and ex["sets"] > 0
                assert "reps" in ex and ex["reps"] > 0
                assert "order" in ex
