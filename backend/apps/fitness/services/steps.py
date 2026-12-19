"""Step counting helpers (pure functions)."""
from django.conf import settings


def compute_step_calories(steps: int, weight_kg: float | None = None) -> float:
    """
    Calories burned = steps × STEPS_KCAL_PER_STEP.
    Optionally scale by body weight (currently constant — extensible).
    """
    kcal_per_step = getattr(settings, "STEPS_KCAL_PER_STEP", 0.04)
    return round(steps * kcal_per_step, 2)


DAILY_STEP_SANITY_MAX = 100_000  # no human walks more than 100k steps/day
SYNC_JUMP_MAX = 50_000  # single sync can't add more than 50k steps


def validate_step_sync(new_steps: int, current_steps: int, mode: str) -> str | None:
    """
    Returns None if valid, or an error message string if invalid.
    mode: 'delta' or 'total'
    """
    if mode == "delta":
        if new_steps < 0:
            return "Step delta cannot be negative."
        if new_steps > SYNC_JUMP_MAX:
            return f"Step delta {new_steps} exceeds sanity limit ({SYNC_JUMP_MAX})."
        projected = current_steps + new_steps
    else:  # total
        if new_steps < current_steps:
            return f"Total steps ({new_steps}) is less than current ({current_steps})."
        projected = new_steps

    if projected > DAILY_STEP_SANITY_MAX:
        return f"Total steps {projected} exceeds daily sanity limit ({DAILY_STEP_SANITY_MAX})."
    return None
