# GYM Fitness API — Contract

Base URL: `http://localhost:8000/api`
All protected endpoints require: `Authorization: Bearer <access_token>`

---

## Authentication

### POST `/auth/signup`
Register a new user.

**Request:**
```json
{ "email": "user@gym.com", "full_name": "Kira Yamato", "password": "securepass123" }
```
**Response 201:**
```json
{
  "message": "Account created successfully.",
  "user": { "id": 1, "email": "user@gym.com", "full_name": "Kira Yamato", "date_joined": "2025-01-01T00:00:00Z" }
}
```

### POST `/auth/login`
**Request:** `{ "email": "...", "password": "..." }`
**Response 200:**
```json
{ "access": "...", "refresh": "...", "user": { "id": 1, "email": "...", "full_name": "..." } }
```

### POST `/auth/refresh`
**Request:** `{ "refresh": "..." }`
**Response 200:** `{ "access": "..." }`

---

## Onboarding

### POST `/onboarding` 🔒

**Request:**
```json
{
  "age": 25, "gender": "male", "height_cm": 175, "weight_kg": 75,
  "target_weight_kg": 70, "activity_level": "moderate",
  "character_id": "naruto", "fitness_goal": "fat_loss",
  "diet_preference": "non_veg", "workout_level": "intermediate",
  "workout_split": "ppl", "days_per_week": 4,
  "water_goal_glasses": 10, "water_reminder_interval_minutes": 90,
  "sound_alert_enabled": true, "step_goal": 12000
}
```
**Response 200:**
```json
{
  "profile": { "age": 25, "gender": "male", "height_cm": 175, ... },
  "targets": {
    "daily_calorie_target": 1950.0, "protein_target_g": 165.0,
    "carbs_target_g": 180.0, "fats_target_g": 55.0,
    "bmr": 1798.75, "tdee": 2787.1
  }
}
```

---

## Dashboard

### GET `/dashboard/summary` 🔒

**Response 200:**
```json
{
  "date": "2025-01-15",
  "calories": {
    "calorie_target": 1950, "calories_consumed": 820,
    "calories_remaining": 1130, "calories_burned_steps": 320,
    "net_calories": 500
  },
  "macros": {
    "protein_g": 68.0, "carbs_g": 95.0, "fats_g": 28.0, "fiber_g": 12.0,
    "protein_target_g": 165.0, "carbs_target_g": 180.0, "fats_target_g": 55.0
  },
  "steps": 8000, "step_goal": 12000,
  "water_glasses": 5, "water_goal_glasses": 10,
  "workout": {
    "total_exercises": 6, "completed_exercises": 3,
    "is_rest_day": false, "focus": "Push"
  }
}
```

---

## Workouts

### GET `/workouts` 🔒
Returns all 7 plan days including exercises and today's completion status.

**Response:** Array of `WorkoutPlanDay`:
```json
[
  {
    "id": 1, "weekday": 0, "is_rest_day": true, "focus": "Rest",
    "planned_exercises": [], "completed_exercises": []
  },
  {
    "id": 2, "weekday": 1, "is_rest_day": false, "focus": "Push",
    "planned_exercises": [
      {
        "id": 10, "sets": 4, "reps": 10, "order": 1,
        "exercise": {
          "id": 1, "name": "Barbell Bench Press",
          "muscle_group": "chest", "equipment": "Barbell",
          "level": "intermediate", "is_compound": true, "form_media_url": ""
        }
      }
    ],
    "completed_exercises": []
  }
]
```

### PUT `/workouts/{weekday}` 🔒
Replace exercises for a given day (0=Sun…6=Sat).

**Request:**
```json
{
  "exercises": [
    { "exercise_id": 1, "sets": 4, "reps": 8, "order": 1 },
    { "exercise_id": 5, "sets": 3, "reps": 12, "order": 2 }
  ]
}
```
**Response 200:** Updated `WorkoutPlanDay`

### POST `/workouts/{weekday}/complete` 🔒
Toggle completion of one exercise for today.

**Request:**
```json
{ "planned_exercise_id": 10, "sets_completed": 4, "reps_completed": 10 }
```
**Response 200:** `CompletedExercise` object

### POST `/workouts/regenerate` 🔒
Regenerate the full plan from current profile preferences.
**Response 200:** Full 7-day plan (same as GET `/workouts`)

---

## Exercise Library

### GET `/exercises?search=bench&muscle_group=chest&level=intermediate` 🔒
**Response:** Array of `ExerciseLibrary` objects.

---

## Food

### POST `/food/analyze` 🔒
Multipart form with `image` field (JPEG/PNG/WebP, ≤5 MB).

**Response 200:**
```json
{
  "name": "Grilled Chicken with Rice",
  "weight_g": 350, "calories": 520,
  "protein": 42.0, "carbs": 48.0, "fats": 12.0, "fiber": 3.0,
  "confidence": 0.92,
  "items": [
    { "name": "Grilled Chicken", "weight_g": 180, "calories": 297, "protein": 35.0, "carbs": 0.0, "fats": 6.5, "fiber": 0.0 }
  ]
}
```

**Error 422** (no food detected):
```json
{ "error": { "code": "no_food_detected", "message": "No food was detected in the image.", "fields": {} } }
```

**Error 503** (rate limit / timeout):
```json
{ "error": { "code": "service_unavailable", "message": "RATE_LIMIT: retry later.", "fields": {} } }
```

---

## Diary

### GET `/diary?date=2025-01-15` 🔒
```json
{
  "date": "2025-01-15",
  "log": { "calories_consumed": 820.0, "protein_g": 68.0, "carbs_g": 95.0, "fats_g": 28.0, "fiber_g": 12.0 },
  "items": [
    { "id": 1, "name": "Banana", "weight_g": 120, "calories": 107, "meal_type": "snack", "source": "manual", "consumed_at": "2025-01-15T08:00:00Z", ... }
  ]
}
```

### POST `/diary` 🔒
```json
{
  "name": "Banana", "weight_g": 120, "calories": 107,
  "protein_g": 1.3, "carbs_g": 27.0, "fats_g": 0.4, "fiber_g": 3.1,
  "meal_type": "snack", "source": "manual", "date": "2025-01-15"
}
```
**Response 201:** `FoodItem`

### PATCH `/diary/{id}` 🔒
Partial update (manual macro correction). Any nutrition field can be updated.
**Response 200:** Updated `FoodItem`

### DELETE `/diary/{id}` 🔒
**Response 204:** No content. Log totals are recalculated atomically.

---

## Hydration

### POST `/hydration` 🔒
```json
{ "glasses": 1, "mode": "increment", "date": "2025-01-15" }
```
`mode`: `"set"` (overwrite) or `"increment"` (default, add to current).

**Response 200:**
```json
{ "date": "2025-01-15", "water_glasses": 6, "water_goal_glasses": 10 }
```

---

## Steps

### POST `/steps/sync` 🔒
```json
{ "steps": 250, "mode": "delta", "date": "2025-01-15" }
```
`mode`: `"delta"` (add) or `"total"` (overwrite). Sanity-validated: max 100,000 steps/day, single delta max 50,000.

**Response 200:**
```json
{
  "date": "2025-01-15", "steps": 8250, "step_goal": 12000, "calories_burned_steps": 330.0,
  "calorie_summary": { "calorie_target": 1950, "calories_consumed": 820, "calories_burned_steps": 330.0, "net_calories": 490.0 }
}
```

---

## Analytics

### GET `/analytics/weekly` 🔒
**Response 200:**
```json
{
  "days": [
    { "date": "2025-01-09", "weight_kg": 75.2, "calories_consumed": 1850, "calorie_target": 1950, "steps": 9200 },
    { "date": "2025-01-10", "weight_kg": null, "calories_consumed": 0, "calorie_target": 1950, "steps": 0 },
    ...
  ],
  "summary": {
    "avg_calories": 1750.0, "adherence_percent": 71.4,
    "weight_change": -0.3, "workout_streak": 5
  }
}
```

---

## Error Format

All errors follow:
```json
{
  "error": {
    "code": "validation_error",
    "message": "Validation failed.",
    "fields": {
      "email": ["Enter a valid email address."],
      "password": ["This field is required."]
    }
  }
}
```

| HTTP | `code` | Meaning |
|---|---|---|
| 400 | `validation_error` | Request data invalid |
| 401 | `authentication_failed` | Invalid/missing JWT |
| 403 | `permission_denied` | Own resource only |
| 404 | `not_found` | Resource does not exist |
| 422 | `no_food_detected` | Vision: no food in image |
| 503 | `service_unavailable` | Gemini timeout/rate-limit |
