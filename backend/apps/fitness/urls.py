from django.urls import path
from .views import (
    OnboardingView, DashboardSummaryView,
    WorkoutListView, WorkoutDayUpdateView, WorkoutCompleteView, WorkoutRegenerateView,
    ExerciseLibraryListView, ExerciseGifProxyView,
    FoodAnalyzeView,
    DiaryListCreateView, DiaryItemDetailView,
    HydrationView, StepSyncView,
    WeeklyAnalyticsView,
)

urlpatterns = [
    # Onboarding
    path("onboarding", OnboardingView.as_view(), name="onboarding"),

    # Dashboard
    path("dashboard/summary", DashboardSummaryView.as_view(), name="dashboard-summary"),

    # Workouts
    path("workouts", WorkoutListView.as_view(), name="workout-list"),
    path("workouts/regenerate", WorkoutRegenerateView.as_view(), name="workout-regenerate"),
    path("workouts/<int:weekday>", WorkoutDayUpdateView.as_view(), name="workout-day-update"),
    path("workouts/<int:weekday>/complete", WorkoutCompleteView.as_view(), name="workout-complete"),

    # Exercise Library
    path("exercises", ExerciseLibraryListView.as_view(), name="exercise-list"),
    path("exercises/<int:pk>/gif", ExerciseGifProxyView.as_view(), name="exercise-gif"),

    # Food Vision
    path("food/analyze", FoodAnalyzeView.as_view(), name="food-analyze"),

    # Diary
    path("diary", DiaryListCreateView.as_view(), name="diary-list-create"),
    path("diary/<int:pk>", DiaryItemDetailView.as_view(), name="diary-detail"),

    # Hydration
    path("hydration", HydrationView.as_view(), name="hydration"),

    # Steps
    path("steps/sync", StepSyncView.as_view(), name="steps-sync"),

    # Analytics
    path("analytics/weekly", WeeklyAnalyticsView.as_view(), name="analytics-weekly"),
]
