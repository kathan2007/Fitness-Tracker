"""
Unit tests for step service.
"""
import pytest
from apps.fitness.services.steps import (
    compute_step_calories, validate_step_sync,
    DAILY_STEP_SANITY_MAX, SYNC_JUMP_MAX,
)


class TestStepCalories:
    def test_basic(self):
        # Override setting not needed — function takes explicit rate
        result = compute_step_calories(10000)
        assert result > 0

    def test_zero(self):
        assert compute_step_calories(0) == 0.0


class TestValidateStepSync:
    def test_delta_valid(self):
        assert validate_step_sync(5000, 3000, "delta") is None

    def test_delta_negative(self):
        err = validate_step_sync(-1, 0, "delta")
        assert err is not None
        assert "negative" in err.lower()

    def test_delta_exceeds_jump(self):
        err = validate_step_sync(SYNC_JUMP_MAX + 1, 0, "delta")
        assert err is not None

    def test_total_less_than_current(self):
        err = validate_step_sync(500, 1000, "total")
        assert err is not None
        assert "less than" in err

    def test_total_exceeds_daily_limit(self):
        err = validate_step_sync(DAILY_STEP_SANITY_MAX + 1, 0, "total")
        assert err is not None

    def test_total_valid(self):
        assert validate_step_sync(8000, 5000, "total") is None
