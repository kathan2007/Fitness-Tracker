"""Shared utility functions for the fitness app."""
from django.db import transaction
from django.db.models import Sum

from .models import DailyFitnessLog, FoodItem
from .services.steps import compute_step_calories


@transaction.atomic
def get_or_create_daily_log(user, date, recalculate: bool = False) -> DailyFitnessLog:
    """
    Get or create today's DailyFitnessLog for a user.
    If recalculate=True, sum all FoodItem rows for that log and update totals.
    """
    log, _ = DailyFitnessLog.objects.get_or_create(user=user, date=date)
    if recalculate:
        _recalculate_log(log)
    return log


def _recalculate_log(log: DailyFitnessLog):
    """Aggregate all FoodItem rows linked to this log and save totals."""
    totals = FoodItem.objects.filter(log=log).aggregate(
        total_calories=Sum("calories"),
        total_protein=Sum("protein_g"),
        total_carbs=Sum("carbs_g"),
        total_fats=Sum("fats_g"),
        total_fiber=Sum("fiber_g"),
    )
    log.calories_consumed = totals["total_calories"] or 0.0
    log.protein_g = totals["total_protein"] or 0.0
    log.carbs_g = totals["total_carbs"] or 0.0
    log.fats_g = totals["total_fats"] or 0.0
    log.fiber_g = totals["total_fiber"] or 0.0
    log.save(update_fields=["calories_consumed", "protein_g", "carbs_g", "fats_g", "fiber_g"])
