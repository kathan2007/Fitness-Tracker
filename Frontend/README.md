# Fitness Tracker — AI-Powered Fitness PWA

Frontend implementation of **Fitness Tracker**, an AI-powered fitness and nutrition Progressive Web App featuring 6 selectable hero themes (**Goku, Thor, Toji, Hulk, Iron Man, Saitama**), 3D CSS tilt cards, animated trackers, and a cleanly isolated API service layer ready for Django REST + PostgreSQL + Gemini 2.5 Flash integration.

---

## Run Instructions

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (e.g. `http://localhost:5173` or `http://localhost:5174`).

Other scripts:
- `npm run build` — TypeScript check + production PWA bundle (`dist/`)
- `npm run preview` — Preview the production PWA bundle locally

---

## Architecture

- **`src/services/api.js`** — The **only** file containing data and API calls (`login`, `saveProfile`, `getProfile`, `getPlan`, `getFoods`, `analyzeFoodPhoto`, `saveFoodLog`, `getDailyLog`, `updateWater`, `updateSteps`, `toggleExercise`, `getWeeklyReport`, `updateAccount`, `updateWorkoutPlan`, `getExerciseLibrary`). Each function documents the target Django REST endpoint and returns realistic mock data.
  - Set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL=https://your-backend.example.com` in `.env` to swap to live endpoints without changing UI code.
- **`src/services/calc.js`** — Pure calculation functions (Mifflin-St Jeor BMR, TDEE from frequency, calorie/macro/water targets, reps/sets/rest prescription, Monday–Sunday splits, strict diet filtering, step distance/calories, plus a 43-exercise Home/Gym library).
- **`src/context/AppContext.jsx`** — React Context + `useReducer` persisted to `localStorage` (`fitness_tracker_app_state_v1`), dynamically applying the selected hero's theme CSS variables (`--hero-accent`, `--hero-secondary`, `--hero-glow`).
- **`src/context/WaterReminderContext.jsx`** — Persistent interval timer, `Notification` permission management, Web Audio API chime alarm with mute toggle, and clean timer cleanup.
- **`src/hooks/useTilt.js` & `src/hooks/useCountUp.js`** — Pure CSS 3D cursor/touch tilt hook with glare highlight and smooth stat count-up hook (both respecting `prefers-reduced-motion`).
- **`src/assets/index.js` & `public/assets/`** — Hero emblems, 24 food photos, and 27 animated exercise form GIFs.

---

## Implemented Screens & Flows

1. **8-Step Onboarding Flow (Strict Sequential Order):**
   - Step 1: User ID Login (`/login`)
   - Step 2: Body Metrics (age, gender, weight kg, height cm, target weight kg)
   - Step 3: Motivation Avatar (6 3D tilt cards: Goku, Thor, Toji, Hulk, Iron Man, Saitama)
   - Step 4: Workout Location (Home / Gym)
   - Step 5: Diet Preference (Vegetarian / Non-Vegetarian / Eggitarian / Both)
   - Step 6: Weight Goal (Weight Gain / Maintain Weight / Weight Loss)
   - Step 7: Training Frequency (2-3 days / 4-5 days / 6 days)
   - Step 8: Experience Level (Beginner / Intermediate / Advanced) → Animated *"Building your plan..."* screen → Dashboard
2. **Dashboard (`/dashboard`):** Animated calorie ring, macro progress bars, animated wave water glass, step summary, today's workout summary, hero banner, and strictly filtered diet plan (24 seeded meals with `"Log this"`).
3. **Workout (`/workout`):** Mon–Sun calendar strip, exercise cards with animated form GIF beside each movement, sets × reps, rest timer info, per-set checklist with 3D flip/check & confetti burst on day completion, explicit Recovery Day tips, and Edit/Swap modal.
4. **Food Scan (AI) (`/food-scan`):** Camera/file upload, scanning animation, editable nutrition fields, one-tap `"Save to Diary"`, and today's food diary list.
5. **Step Counter (`/steps`):** `DeviceMotionEvent` pedometer with low-pass filter, magnitude threshold, and ~320 ms anti-shake debounce + desktop walk simulation & manual entry.
6. **Water Reminder (`/water-reminder`):** Minutes/hours interval selector, `Notification` permission prompt, browser notification + Web Audio beep alarm with mute toggle, Start/Stop controls, and countdown timer.
7. **Weekly Report (`/weekly-report`):** Recharts 7-day charts (calories vs target, weight trend, water intake, steps) + English summary + hero encouragement line.
8. **Account (`/account`):** Edit User ID, metrics, goals, diet, location, frequency, experience, and hero theme with immediate recalculation and logout.
