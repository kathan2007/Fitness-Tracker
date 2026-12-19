# FitAnime — API Contract & Endpoint Specification

This document details the exact REST API contracts required by the FitAnime frontend. The frontend is currently running with a mock adapter toggle (`VITE_USE_MOCK=true` in `.env`). When teammates finish implementing backend endpoints, change `VITE_USE_MOCK=false` and set `VITE_API_BASE_URL` to point to the backend server.

---

## Global Headers & Authentication

For all authenticated requests, pass the JWT Bearer token:
```http
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

---

## 1. Authentication & Onboarding

### `POST /api/auth/login`
Authenticate an existing user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "Password123!"
}
```

**Success Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1Ni...",
  "user": {
    "id": "usr_101",
    "email": "user@example.com",
    "name": "Son Goku",
    "onboardingComplete": true
  }
}
```

---

### `POST /api/auth/signup`
Register a new user. Newly registered users have `onboardingComplete: false` and are redirected to `/onboarding`.

**Request Body:**
```json
{
  "name": "Son Goku",
  "email": "goku@dbz.com",
  "password": "Password123!"
}
```

**Success Response (201 Created):**
```json
{
  "token": "eyJhbGciOiJIUzI1Ni...",
  "user": {
    "id": "usr_102",
    "email": "goku@dbz.com",
    "name": "Son Goku",
    "onboardingComplete": false
  }
}
```

---

### `POST /api/onboarding`
Saves user profile setup from the 7-step onboarding wizard.

**Request Body:**
```json
{
  "age": 25,
  "gender": "male",
  "weight": 78,
  "weightUnit": "kg",
  "height": 180,
  "heightUnit": "cm",
  "targetWeight": 74,
  "characterId": "goku",
  "goals": ["Muscle Gain", "Endurance"],
  "dietPreference": "High Protein",
  "workoutLevel": "Intermediate",
  "workoutSplit": "PPL"
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Onboarding completed successfully"
}
```

---

## 2. Dashboard

### `GET /api/dashboard/summary`
Retrieves daily totals, macro goals, live step status, hydration, and hero greeting.

**Success Response (200 OK):**
```json
{
  "targetCalories": 2200,
  "consumedCalories": 1450,
  "burnedCalories": 320,
  "protein": { "consumed": 112, "target": 160 },
  "carbs": { "consumed": 180, "target": 250 },
  "fats": { "consumed": 45, "target": 65 },
  "steps": 7842,
  "stepGoal": 10000,
  "hydration": 5,
  "hydrationGoal": 8,
  "character": {
    "id": "goku",
    "name": "Son Goku",
    "avatar": "https://i.imgur.com/8pRfEWT.png",
    "quote": "I am the hope of the universe!"
  },
  "greeting": "Keep pushing beyond your limits!"
}
```

---

### `POST /api/steps/sync`
Syncs hardware / pedometer steps to calculate burned calories and update the calorie ring.

**Request Body:**
```json
{
  "steps": 8500
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "steps": 8500,
  "caloriesBurned": 340
}
```

---

### `POST /api/hydration`
Syncs water intake glasses (1-8).

**Request Body:**
```json
{
  "glasses": 6
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "glasses": 6
}
```

---

## 3. Workouts

### `GET /api/workouts?day=:day`
Get exercises scheduled for a specific day of the week (`Monday` to `Sunday`).

**Success Response (200 OK):**
```json
{
  "day": "Monday",
  "type": "Push",
  "exercises": [
    {
      "id": "bench-press",
      "name": "Bench Press",
      "sets": 4,
      "reps": "8-10",
      "muscleGroup": "Chest",
      "gifUrl": "https://media.giphy.com/media/l0HlBO7eyXzSZkJri/giphy.gif",
      "completed": false
    }
  ]
}
```

---

### `PUT /api/workouts/:day`
Update exercise list, sets, or reps for a given day.

**Request Body:**
```json
[
  {
    "id": "bench-press",
    "name": "Bench Press",
    "sets": 4,
    "reps": "8-10",
    "muscleGroup": "Chest",
    "gifUrl": "https://media.giphy.com/media/l0HlBO7eyXzSZkJri/giphy.gif",
    "completed": true
  }
]
```

**Success Response (200 OK):**
```json
{
  "success": true
}
```

---

### `POST /api/workouts/:day/complete`
Toggles exercise completion status.

**Request Body:**
```json
{
  "exerciseId": "bench-press"
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "exerciseId": "bench-press",
  "completed": true
}
```

---

## 4. Food Vision & Diary

### `POST /api/food/analyze`
Accepts `multipart/form-data` with an image file and returns AI-identified macros with confidence.

**Request:** `multipart/form-data`
- `image`: binary file (JPEG/PNG)

**Success Response (200 OK):**
```json
{
  "name": "Grilled Chicken & Brown Rice",
  "calories": 520,
  "protein": 42,
  "carbs": 58,
  "fats": 12,
  "fiber": 4,
  "confidence": 0.94
}
```

---

### `GET /api/diary?date=:YYYY-MM-DD`
Retrieve meal log entries for a specific date.

**Success Response (200 OK):**
```json
[
  {
    "id": "entry-1",
    "meal": "Breakfast",
    "name": "Oatmeal with Whey & Banana",
    "serving": "1 bowl (300g)",
    "calories": 420,
    "protein": 32,
    "carbs": 58,
    "fats": 8,
    "fiber": 6,
    "timestamp": "2026-10-31T08:30:00Z"
  }
]
```

---

### `POST /api/diary`
Add a food entry to the daily diary.

**Request Body:**
```json
{
  "meal": "Lunch",
  "name": "Grilled Salmon & Quinoa",
  "serving": "1 plate",
  "calories": 550,
  "protein": 45,
  "carbs": 40,
  "fats": 18,
  "fiber": 5,
  "timestamp": "2026-10-31T13:00:00Z"
}
```

**Success Response (201 Created):**
```json
{
  "id": "entry-2",
  "meal": "Lunch",
  "name": "Grilled Salmon & Quinoa",
  "serving": "1 plate",
  "calories": 550,
  "protein": 45,
  "carbs": 40,
  "fats": 18,
  "fiber": 5,
  "timestamp": "2026-10-31T13:00:00Z"
}
```

---

### `PATCH /api/diary/:id`
Modify macros or details of a logged meal entry.

**Request Body:**
```json
{
  "calories": 580,
  "protein": 48
}
```

**Success Response (200 OK):**
```json
{
  "id": "entry-2",
  "calories": 580,
  "protein": 48
}
```

---

### `DELETE /api/diary/:id`
Delete an entry from the diary.

**Success Response (200 OK):**
```json
{
  "success": true,
  "id": "entry-2"
}
```

---

## 5. Weekly Analytics

### `GET /api/analytics/weekly`
Returns 7-day weight and calorie metrics.

**Success Response (200 OK):**
```json
{
  "days": [
    {
      "date": "2026-10-25",
      "label": "Mon",
      "consumed": 2180,
      "target": 2200,
      "onTarget": true,
      "weight": 75.4
    },
    {
      "date": "2026-10-31",
      "label": "Sun",
      "consumed": 2240,
      "target": 2200,
      "onTarget": true,
      "weight": 74.8
    }
  ],
  "targetWeight": 72.0,
  "averageCalories": 2190,
  "adherencePct": 86,
  "weightChange": -0.6,
  "workoutStreak": 5
}
```

