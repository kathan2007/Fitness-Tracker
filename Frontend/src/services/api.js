import { getExerciseGifPath, getFoodAssetPath } from '../assets/index.js';
import {
  calculateNutritionTargets,
  EXERCISE_LIBRARY,
  filterFoodsByDiet,
  generateWeeklySplit,
} from './calc.js';

/**
 * Isolated Service Layer — the ONLY file in the frontend that owns API calls & mock data.
 * Connected to the Django REST + PostgreSQL + Gemini 2.5 Flash backend.
 * Toggle VITE_USE_MOCK=true in .env to fall back to local mock mode.
 */

const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
const USE_MOCK = import.meta.env?.VITE_USE_MOCK === 'true';

const delay = (ms = 260) => new Promise((resolve) => setTimeout(resolve, ms));

const DB_KEYS = {
  PROFILES: 'ft_mock_profiles_v1',
  DAILY_LOGS: 'ft_mock_daily_logs_v1',
  CUSTOM_PLANS: 'ft_mock_custom_plans_v1',
  PROFILE_META_PREFIX: 'ft_profile_meta_',
};

function readStore(key, fallback = {}) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function getLocalDateStr() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

async function refreshAccessToken() {
  const refresh = localStorage.getItem('ft_refresh_token');
  if (!refresh) return null;

  const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (data.access) {
    localStorage.setItem('ft_auth_token', data.access);
    return data.access;
  }
  return null;
}

async function httpRequest(method, endpoint, body = null, isMultipart = false, retryOn401 = true) {
  const token = localStorage.getItem('ft_auth_token');
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!isMultipart) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? (isMultipart ? body : JSON.stringify(body)) : undefined,
  });

  if (res.status === 401 && retryOn401 && !endpoint.startsWith('/api/auth/')) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return httpRequest(method, endpoint, body, isMultipart, false);
    }
  }

  if (res.status === 204) return null;

  const text = await res.text().catch(() => '');
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    const errMsg =
      parsed?.error?.message ||
      parsed?.detail ||
      text ||
      `Request failed (${res.status})`;
    const err = new Error(errMsg);
    err.status = res.status;
    err.data = parsed;
    throw err;
  }

  return parsed;
}

/**
 * 24-item seed food catalog covering Vegetarian (9), Eggitarian (7), and Non-Vegetarian (8).
 */
export const FOOD_DATABASE = [
  // ── Vegetarian (9) ─────────────────────────────────────────────────────────
  { id: 'food-01', name: 'Protein Oats, Chia & Mixed Berries', mealSlot: 'Breakfast', dietType: 'veg', photo: getFoodAssetPath('veg-oats'), serving: '1 bowl (280g)', calories: 380, protein: 26, carbs: 50, fat: 8, fiber: 9 },
  { id: 'food-02', name: 'Grilled Paneer & Brown Rice Bowl', mealSlot: 'Lunch', dietType: 'veg', photo: getFoodAssetPath('veg-paneer-bowl'), serving: '1 plate (340g)', calories: 530, protein: 32, carbs: 56, fat: 18, fiber: 7 },
  { id: 'food-03', name: 'Crispy Tofu & Broccoli Quinoa Stir-Fry', mealSlot: 'Dinner', dietType: 'veg', photo: getFoodAssetPath('veg-tofu-stirfry'), serving: '1 bowl (330g)', calories: 440, protein: 30, carbs: 43, fat: 15, fiber: 10 },
  { id: 'food-04', name: 'Roasted Chickpea & Avocado Power Salad', mealSlot: 'Lunch', dietType: 'veg', photo: getFoodAssetPath('veg-chickpea-salad'), serving: '1 bowl (300g)', calories: 460, protein: 20, carbs: 58, fat: 15, fiber: 13 },
  { id: 'food-05', name: 'Greek Yogurt, Almonds & Blueberries', mealSlot: 'Snack', dietType: 'veg', photo: getFoodAssetPath('veg-greek-yogurt'), serving: '1 cup (220g)', calories: 255, protein: 22, carbs: 19, fat: 10, fiber: 4 },
  { id: 'food-06', name: 'Yellow Lentil Dal & Quinoa Khichdi', mealSlot: 'Dinner', dietType: 'veg', photo: getFoodAssetPath('veg-lentil-dal'), serving: '1 bowl (320g)', calories: 420, protein: 23, carbs: 64, fat: 7, fiber: 11 },
  { id: 'food-07', name: 'Cottage Cheese & Avocado Sourdough Toast', mealSlot: 'Breakfast', dietType: 'veg', photo: getFoodAssetPath('veg-cottage-toast'), serving: '2 slices', calories: 390, protein: 21, carbs: 36, fat: 18, fiber: 8 },
  { id: 'food-08', name: 'Spiced Soya Chunks & Basmati Bowl', mealSlot: 'Lunch', dietType: 'veg', photo: getFoodAssetPath('veg-soya-chunks'), serving: '1 bowl (320g)', calories: 470, protein: 38, carbs: 58, fat: 8, fiber: 9 },
  { id: 'food-09', name: 'Peanut Butter Banana Whey Smoothie', mealSlot: 'Snack', dietType: 'veg', photo: getFoodAssetPath('veg-whey-smoothie'), serving: '350 ml shake', calories: 350, protein: 30, carbs: 34, fat: 11, fiber: 5 },

  // ── Eggitarian (7) ─────────────────────────────────────────────────────────
  { id: 'food-10', name: '3-Egg Spinach & Feta Omelette', mealSlot: 'Breakfast', dietType: 'egg', photo: getFoodAssetPath('egg-omelette'), serving: '3 whole eggs', calories: 340, protein: 26, carbs: 6, fat: 23, fiber: 3 },
  { id: 'food-11', name: 'Boiled Eggs & Whole Grain Toast', mealSlot: 'Snack', dietType: 'egg', photo: getFoodAssetPath('egg-boiled-toast'), serving: '3 eggs + 2 toast', calories: 365, protein: 25, carbs: 29, fat: 16, fiber: 5 },
  { id: 'food-12', name: 'High-Protein Masala Egg Scramble & Roti', mealSlot: 'Dinner', dietType: 'egg', photo: getFoodAssetPath('egg-bhurji'), serving: '4 whites + 2 whole', calories: 410, protein: 32, carbs: 33, fat: 15, fiber: 6 },
  { id: 'food-13', name: 'Egg White & Avocado English Muffin', mealSlot: 'Breakfast', dietType: 'egg', photo: getFoodAssetPath('egg-avocado-muffin'), serving: '1 sandwich', calories: 330, protein: 24, carbs: 28, fat: 13, fiber: 6 },
  { id: 'food-14', name: 'Sesame Egg Brown Fried Rice', mealSlot: 'Lunch', dietType: 'egg', photo: getFoodAssetPath('egg-fried-rice'), serving: '1 bowl (310g)', calories: 455, protein: 24, carbs: 56, fat: 14, fiber: 6 },
  { id: 'food-15', name: 'Tomato Shakshuka Poached Eggs', mealSlot: 'Dinner', dietType: 'egg', photo: getFoodAssetPath('egg-shakshuka'), serving: '3 eggs in sauce', calories: 375, protein: 23, carbs: 22, fat: 21, fiber: 5 },
  { id: 'food-16', name: 'Greek Yogurt Egg Salad Whole Wheat Wrap', mealSlot: 'Lunch', dietType: 'egg', photo: getFoodAssetPath('egg-salad-wrap'), serving: '1 large wrap', calories: 390, protein: 27, carbs: 36, fat: 14, fiber: 6 },

  // ── Non-Vegetarian (8) ─────────────────────────────────────────────────────
  { id: 'food-17', name: 'Herb Grilled Chicken Breast & Sweet Potato', mealSlot: 'Lunch', dietType: 'non-veg', photo: getFoodAssetPath('nonveg-grilled-chicken'), serving: '200g chicken + 180g potato', calories: 520, protein: 48, carbs: 46, fat: 12, fiber: 7 },
  { id: 'food-18', name: 'Baked Atlantic Salmon, Asparagus & Quinoa', mealSlot: 'Dinner', dietType: 'non-veg', photo: getFoodAssetPath('nonveg-salmon-quinoa'), serving: '180g salmon + 140g quinoa', calories: 560, protein: 44, carbs: 38, fat: 24, fiber: 6 },
  { id: 'food-19', name: 'Smoked Turkey & Spinach Breakfast Wrap', mealSlot: 'Breakfast', dietType: 'non-veg', photo: getFoodAssetPath('nonveg-turkey-wrap'), serving: '1 wrap (240g)', calories: 395, protein: 36, carbs: 35, fat: 10, fiber: 6 },
  { id: 'food-20', name: 'Seared Tuna & Edamame Protein Bowl', mealSlot: 'Snack', dietType: 'non-veg', photo: getFoodAssetPath('nonveg-tuna-bowl'), serving: '1 bowl (240g)', calories: 315, protein: 36, carbs: 19, fat: 9, fiber: 5 },
  { id: 'food-21', name: 'Lean Sirloin Steak & Roasted Baby Potatoes', mealSlot: 'Dinner', dietType: 'non-veg', photo: getFoodAssetPath('nonveg-steak-potato'), serving: '180g steak + 160g potato', calories: 545, protein: 46, carbs: 40, fat: 21, fiber: 5 },
  { id: 'food-22', name: 'Garlic Chili Shrimp & Whole Wheat Pasta', mealSlot: 'Lunch', dietType: 'non-veg', photo: getFoodAssetPath('nonveg-shrimp-pasta'), serving: '1 plate (320g)', calories: 470, protein: 39, carbs: 54, fat: 10, fiber: 7 },
  { id: 'food-23', name: 'Lean Chicken Curry & Steamed Jasmine Rice', mealSlot: 'Dinner', dietType: 'non-veg', photo: getFoodAssetPath('nonveg-chicken-curry'), serving: '1 bowl (350g)', calories: 510, protein: 42, carbs: 52, fat: 14, fiber: 5 },
  { id: 'food-24', name: 'Lemon Pepper Cod & Steamed Broccoli', mealSlot: 'Lunch', dietType: 'non-veg', photo: getFoodAssetPath('nonveg-cod-greens'), serving: '220g cod + greens', calories: 330, protein: 42, carbs: 14, fat: 9, fiber: 6 },
];

/**
 * Default beginner-friendly profile values for a brand-new User ID.
 */
export function buildDefaultProfile(userId) {
  return {
    userId,
    age: 25,
    gender: 'male',
    weightKg: 74,
    heightCm: 176,
    targetWeightKg: 72,
    heroId: 'goku',
    workoutLocation: 'Gym',
    dietPreference: 'Both',
    weightGoal: 'Maintain Weight',
    trainingFrequency: '4-5 days',
    experienceLevel: 'Beginner',
    onboardingComplete: false,
  };
}

function getDefaultDailyLog() {
  return {
    date: new Date().toISOString().slice(0, 10),
    foods: [],
    waterMl: 750,
    steps: 4280,
    completedExercisesByDay: {},
  };
}

const WEEKDAY_TO_DAY = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

const DAY_TO_WEEKDAY = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function mapGoalToBackend(weightGoal) {
  if (weightGoal === 'Weight Loss') return 'fat_loss';
  if (weightGoal === 'Weight Gain') return 'muscle_gain';
  return 'general';
}

function mapDietToBackend(dietPreference) {
  if (dietPreference === 'Vegetarian') return 'veg';
  if (dietPreference === 'Eggitarian') return 'eggetarian';
  return 'non_veg';
}

function mapActivityToBackend(trainingFrequency) {
  if (trainingFrequency === '2-3 days') return 'light';
  if (trainingFrequency === '6 days') return 'active';
  return 'moderate';
}

function mapDaysPerWeek(trainingFrequency) {
  if (trainingFrequency === '2-3 days') return 3;
  if (trainingFrequency === '6 days') return 6;
  return 4;
}

function mapSplitToBackend(trainingFrequency) {
  if (trainingFrequency === '2-3 days') return 'full_body';
  if (trainingFrequency === '6 days') return 'ppl';
  return 'upper_lower';
}

function guessExerciseGif(name = '') {
  const lower = name.toLowerCase();
  if (lower.includes('bench')) return getExerciseGifPath('bench-press');
  if (lower.includes('incline')) return getExerciseGifPath('incline-press');
  if (lower.includes('fly')) return getExerciseGifPath('chest-fly');
  if (lower.includes('push-up') || lower.includes('pushup')) return getExerciseGifPath('push-up');
  if (lower.includes('pulldown')) return getExerciseGifPath('lat-pulldown');
  if (lower.includes('pull-up') || lower.includes('pullup')) return getExerciseGifPath('pull-up');
  if (lower.includes('row')) return getExerciseGifPath('barbell-row');
  if (lower.includes('overhead') || lower.includes('shoulder press')) return getExerciseGifPath('overhead-press');
  if (lower.includes('lateral')) return getExerciseGifPath('lateral-raise');
  if (lower.includes('curl')) return getExerciseGifPath('bicep-curl');
  if (lower.includes('tricep') || lower.includes('pushdown')) return getExerciseGifPath('tricep-extension');
  if (lower.includes('squat')) return getExerciseGifPath('squat');
  if (lower.includes('leg press')) return getExerciseGifPath('leg-press');
  if (lower.includes('deadlift')) return getExerciseGifPath('romanian-deadlift');
  if (lower.includes('lunge')) return getExerciseGifPath('lunge');
  if (lower.includes('calf')) return getExerciseGifPath('calf-raise');
  if (lower.includes('plank')) return getExerciseGifPath('plank');
  return getExerciseGifPath('crunch');
}

function mapBackendPlanToWeeklySplit(backendDays = [], completedExercisesByDay = {}) {
  // Order Mon (1) .. Sat (6), Sun (0)
  const order = [1, 2, 3, 4, 5, 6, 0];
  const byWeekday = Object.fromEntries((backendDays || []).map((d) => [d.weekday, d]));

  return order.map((wd) => {
    const dayObj = byWeekday[wd] || { weekday: wd, is_rest_day: true, focus: 'Rest', planned_exercises: [], completed_exercises: [] };
    const dayName = WEEKDAY_TO_DAY[wd];
    const completedIdsFromBackend = (dayObj.completed_exercises || [])
      .filter((c) => c.is_completed)
      .map((c) => String(c.planned_exercise));
    const completedIds = Array.from(
      new Set([...(completedExercisesByDay[dayName] || []).map(String), ...completedIdsFromBackend])
    );

    return {
      day: dayName,
      weekday: wd,
      isRestDay: Boolean(dayObj.is_rest_day),
      title: dayObj.focus || (dayObj.is_rest_day ? 'Active Recovery & Mobility' : 'Training'),
      muscleGroup: dayObj.focus || (dayObj.is_rest_day ? 'Active Recovery & Mobility' : 'Training'),
      exercises: (dayObj.planned_exercises || []).map((pe) => {
        const ex = pe.exercise || {};
        const peId = String(pe.id);
        const isDone = completedIds.includes(peId);
        const setsCount = Number(pe.sets) || 3;
        return {
          id: peId,
          plannedExerciseId: pe.id,
          exerciseId: ex.id,
          name: ex.name || 'Exercise',
          muscleGroup: ex.muscle_group ? ex.muscle_group.charAt(0).toUpperCase() + ex.muscle_group.slice(1) : 'Full Body',
          level: ex.level ? ex.level.charAt(0).toUpperCase() + ex.level.slice(1) : 'Beginner',
          gif: ex.form_media_url || guessExerciseGif(ex.name),
          instructions: ex.is_compound ? 'Compound movement — brace core and control the eccentric.' : 'Isolation movement — focus on full range of motion.',
          sets: setsCount,
          reps: String(pe.reps || 10),
          restSeconds: 60,
          completedSets: Array(setsCount).fill(isDone),
        };
      }),
    };
  });
}

export function warmupBackend() {
  if (USE_MOCK) return;
  fetch(`${API_BASE_URL}/api/schema/`, { method: 'GET' }).catch(() => {});
}

// 1. POST /api/auth/login (auto-signup on first login for seamless User ID flow)
export async function login(userId) {
  const cleanId = String(userId || '').trim();
  if (!cleanId) throw new Error('User ID is required.');

  if (!USE_MOCK) {
    const email = `${cleanId.toLowerCase()}@fitanime.local`;
    const password = `ft-${cleanId}-auth-key`;

    let authData;
    try {
      authData = await httpRequest('POST', '/api/auth/login', { email, password }, false, false);
    } catch (err) {
      if (err.status === 401) {
        authData = await httpRequest('POST', '/api/auth/signup', { email, full_name: cleanId, password }, false, false);
      } else {
        throw err;
      }
    }

    localStorage.setItem('ft_auth_token', authData.access);
    if (authData.refresh) localStorage.setItem('ft_refresh_token', authData.refresh);

    const cachedMeta = readStore(`${DB_KEYS.PROFILE_META_PREFIX}${cleanId}`, null);
    let onboardingComplete = Boolean(authData.has_profile);
    if (authData.has_profile === undefined) {
      try {
        await httpRequest('GET', '/api/dashboard/summary');
        onboardingComplete = true;
      } catch (err) {
        if (err.status !== 404) throw err;
      }
    }

    const profile = cachedMeta
      ? { ...cachedMeta, userId: cleanId, onboardingComplete }
      : { ...buildDefaultProfile(cleanId), onboardingComplete };

    return { token: authData.access, profile };
  }

  await delay(280);
  const profiles = readStore(DB_KEYS.PROFILES);
  const token = `mock-token-${cleanId}-${Date.now()}`;
  localStorage.setItem('ft_auth_token', token);

  return {
    token,
    profile: profiles[cleanId] || buildDefaultProfile(cleanId),
  };
}

// 2. POST /api/onboarding
export async function saveProfile(profile) {
  if (!USE_MOCK) {
    const localTargets = calculateNutritionTargets(profile);
    const payload = {
      age: Number(profile.age) || 25,
      gender: ['male', 'female', 'other'].includes(profile.gender) ? profile.gender : 'male',
      height_cm: Number(profile.heightCm) || 175,
      weight_kg: Number(profile.weightKg) || 72,
      target_weight_kg: Number(profile.targetWeightKg) || Number(profile.weightKg) || 70,
      activity_level: mapActivityToBackend(profile.trainingFrequency),
      character_id: profile.heroId || 'goku',
      fitness_goal: mapGoalToBackend(profile.weightGoal),
      diet_preference: mapDietToBackend(profile.dietPreference),
      workout_level: (profile.experienceLevel || 'Beginner').toLowerCase(),
      workout_split: mapSplitToBackend(profile.trainingFrequency),
      workout_location: (profile.workoutLocation || 'Gym').toLowerCase(),
      days_per_week: mapDaysPerWeek(profile.trainingFrequency),
      water_goal_glasses: Math.max(4, Math.round((localTargets.waterTargetMl || 2500) / 250)),
      water_reminder_interval_minutes: 60,
      sound_alert_enabled: true,
      step_goal: 10000,
    };

    await httpRequest('POST', '/api/onboarding', payload);
    const completedProfile = { ...profile, onboardingComplete: true };
    writeStore(`${DB_KEYS.PROFILE_META_PREFIX}${completedProfile.userId}`, completedProfile);
    return completedProfile;
  }

  await delay(500);
  const completedProfile = { ...profile, onboardingComplete: true };
  const profiles = readStore(DB_KEYS.PROFILES);
  profiles[completedProfile.userId] = completedProfile;
  writeStore(DB_KEYS.PROFILES, profiles);

  // Clear custom plan overrides on fresh onboarding so newly computed plan applies
  const customPlans = readStore(DB_KEYS.CUSTOM_PLANS);
  delete customPlans[completedProfile.userId];
  writeStore(DB_KEYS.CUSTOM_PLANS, customPlans);

  return completedProfile;
}

// 3. GET /api/profile/
export async function getProfile(userId) {
  if (!USE_MOCK) {
    return readStore(`${DB_KEYS.PROFILE_META_PREFIX}${userId}`, null);
  }

  await delay(180);
  const profiles = readStore(DB_KEYS.PROFILES);
  return profiles[userId] || null;
}

// 4. GET /api/workouts & /api/dashboard/summary
export async function getPlan(profile, completedExercisesByDay = {}) {
  if (!USE_MOCK) {
    let [workouts, summary] = await Promise.all([
      httpRequest('GET', '/api/workouts'),
      httpRequest('GET', '/api/dashboard/summary'),
    ]);

    if (!Array.isArray(workouts) || workouts.length === 0) {
      workouts = await httpRequest('POST', '/api/workouts/regenerate');
    }

    const localTargets = calculateNutritionTargets(profile);
    const targets = {
      ...localTargets,
      calorieTarget: Math.round(summary?.calories?.calorie_target || localTargets.calorieTarget),
      proteinG: Math.round(summary?.macros?.protein_target_g || localTargets.proteinG),
      carbsG: Math.round(summary?.macros?.carbs_target_g || localTargets.carbsG),
      fatG: Math.round(summary?.macros?.fats_target_g || localTargets.fatG),
      waterTargetMl: (summary?.water_goal_glasses || 8) * 250,
    };

    const weeklySplit = mapBackendPlanToWeeklySplit(workouts, completedExercisesByDay);
    return { targets, weeklySplit };
  }

  await delay(200);
  const targets = calculateNutritionTargets(profile);
  const customPlans = readStore(DB_KEYS.CUSTOM_PLANS);
  const savedOverride = customPlans[profile.userId];

  const weeklySplit = savedOverride
    ? savedOverride.map((day) => ({
        ...day,
        exercises: day.exercises.map((ex) => ({
          ...ex,
          completedSets: (completedExercisesByDay[day.day] || []).includes(ex.id)
            ? Array(ex.sets).fill(true)
            : ex.completedSets || Array(ex.sets).fill(false),
        })),
      }))
    : generateWeeklySplit(profile, completedExercisesByDay);

  return { targets, weeklySplit };
}

// Combined hydration helper so AppContext makes 3 parallel requests instead of 5
export async function getInitialAppData(profile) {
  if (USE_MOCK) {
    const dailyLog = await getDailyLog(profile.userId);
    const [planRes, foods] = await Promise.all([
      getPlan(profile, dailyLog.completedExercisesByDay || {}),
      getFoods(profile.dietPreference),
    ]);
    return { ...planRes, foods, dailyLog };
  }

  const today = getLocalDateStr();
  let [diary, summary, workouts] = await Promise.all([
    httpRequest('GET', `/api/diary?date=${today}`),
    httpRequest('GET', '/api/dashboard/summary'),
    httpRequest('GET', '/api/workouts'),
  ]);

  if (!Array.isArray(workouts) || workouts.length === 0) {
    workouts = await httpRequest('POST', '/api/workouts/regenerate');
  }

  const completedExercisesByDay = {};
  for (const dayObj of workouts || []) {
    const dayName = WEEKDAY_TO_DAY[dayObj.weekday];
    completedExercisesByDay[dayName] = (dayObj.completed_exercises || [])
      .filter((c) => c.is_completed)
      .map((c) => String(c.planned_exercise));
  }

  const foodsLog = (diary?.items || []).map((item) => ({
    id: item.id,
    name: item.name,
    serving: item.serving_description || `${item.weight_g}g`,
    mealSlot: item.meal_type ? item.meal_type.charAt(0).toUpperCase() + item.meal_type.slice(1) : 'Snack',
    calories: Math.round(item.calories || 0),
    protein: Math.round(item.protein_g || 0),
    carbs: Math.round(item.carbs_g || 0),
    fat: Math.round(item.fats_g || 0),
    fiber: Math.round(item.fiber_g || 0),
    loggedAt: item.consumed_at,
  }));

  const dailyLog = {
    date: diary?.date || today,
    foods: foodsLog,
    waterMl: (summary?.water_glasses || 0) * 250,
    steps: summary?.steps || 0,
    completedExercisesByDay,
  };

  const localTargets = calculateNutritionTargets(profile);
  const targets = {
    ...localTargets,
    calorieTarget: Math.round(summary?.calories?.calorie_target || localTargets.calorieTarget),
    proteinG: Math.round(summary?.macros?.protein_target_g || localTargets.proteinG),
    carbsG: Math.round(summary?.macros?.carbs_target_g || localTargets.carbsG),
    fatG: Math.round(summary?.macros?.fats_target_g || localTargets.fatG),
    waterTargetMl: (summary?.water_goal_glasses || 8) * 250,
  };

  const weeklySplit = mapBackendPlanToWeeklySplit(workouts, completedExercisesByDay);
  const foods = filterFoodsByDiet(FOOD_DATABASE, profile.dietPreference);

  return { targets, weeklySplit, foods, dailyLog };
}

// PUT /api/workouts/{weekday}
export async function updateWorkoutPlan(userId, weeklySplit) {
  if (!USE_MOCK) {
    const activeDays = (weeklySplit || []).filter((d) => !d.isRestDay);
    await Promise.all(
      activeDays.map((dayObj) => {
        const weekday = dayObj.weekday ?? DAY_TO_WEEKDAY[dayObj.day];
        if (weekday === undefined) return Promise.resolve();
        const exercises = (dayObj.exercises || [])
          .filter((ex) => ex.exerciseId || Number.isInteger(Number(ex.id)))
          .map((ex, idx) => ({
            exercise_id: Number(ex.exerciseId || ex.id),
            sets: Number(ex.sets) || 3,
            reps: parseInt(String(ex.reps || '10'), 10) || 10,
            order: idx + 1,
          }));
        return httpRequest('PUT', `/api/workouts/${weekday}`, { exercises });
      })
    );
    return weeklySplit;
  }

  await delay(150);
  const customPlans = readStore(DB_KEYS.CUSTOM_PLANS);
  customPlans[userId] = weeklySplit;
  writeStore(DB_KEYS.CUSTOM_PLANS, customPlans);
  return weeklySplit;
}

// GET /api/exercises
export async function getExerciseLibrary() {
  if (!USE_MOCK) {
    const items = await httpRequest('GET', '/api/exercises');
    return (items || []).map((ex) => {
      const eq = String(ex.equipment || '').toLowerCase();
      const isHomeSafe = ['bodyweight', 'dumbbell', 'kettlebell', 'equipment'].includes(eq);
      return {
        id: ex.id,
        exerciseId: ex.id,
        name: ex.name,
        muscleGroup: ex.muscle_group ? ex.muscle_group.charAt(0).toUpperCase() + ex.muscle_group.slice(1) : 'Full Body',
        level: ex.level ? ex.level.charAt(0).toUpperCase() + ex.level.slice(1) : 'Beginner',
        location: isHomeSafe ? 'both' : 'gym',
        isPrimary: Boolean(ex.is_compound),
        gif: ex.form_media_url || guessExerciseGif(ex.name),
        instructions: ex.equipment ? `Equipment: ${ex.equipment}` : 'Control the movement with steady tempo.',
      };
    });
  }
  await delay(100);
  return EXERCISE_LIBRARY;
}

// 5. Food catalog filtered by diet preference
export async function getFoods(dietPreference = 'Both') {
  if (!USE_MOCK) {
    return filterFoodsByDiet(FOOD_DATABASE, dietPreference);
  }

  await delay(180);
  return filterFoodsByDiet(FOOD_DATABASE, dietPreference);
}

// 6. POST /api/food/analyze (Gemini 2.5 Flash food photo analysis in backend)
export async function analyzeFoodPhoto(file) {
  if (!USE_MOCK) {
    const fd = new FormData();
    fd.append('image', file);
    const data = await httpRequest('POST', '/api/food/analyze', fd, true);
    return {
      name: data.name,
      weight_g: data.weight_g,
      calories: Math.round(data.calories || 0),
      protein: Math.round(data.protein || 0),
      carbs: Math.round(data.carbs || 0),
      fat: Math.round(data.fats ?? data.fat ?? 0),
      fiber: Math.round(data.fiber || 0),
      confidence: data.confidence ?? 0.9,
      items: data.items || [],
    };
  }

  await delay(1100);
  const nameLower = (file?.name || '').toLowerCase();
  const presets = [
    { name: 'Grilled Chicken Breast, Rice & Broccoli', calories: 515, protein: 46, carbs: 52, fat: 11, fiber: 6, confidence: 0.94 },
    { name: 'Paneer Tikka Bowl with Mint Chutney', calories: 480, protein: 28, carbs: 46, fat: 20, fiber: 7, confidence: 0.91 },
    { name: '3-Egg Avocado Toast & Berry Cup', calories: 425, protein: 23, carbs: 35, fat: 21, fiber: 8, confidence: 0.92 },
    { name: 'Protein Oatmeal with Banana & Almonds', calories: 395, protein: 26, carbs: 49, fat: 11, fiber: 8, confidence: 0.89 },
    { name: 'Baked Salmon & Roasted Asparagus', calories: 540, protein: 43, carbs: 34, fat: 24, fiber: 6, confidence: 0.95 },
  ];

  if (nameLower.includes('chicken') || nameLower.includes('meat')) return presets[0];
  if (nameLower.includes('paneer') || nameLower.includes('veg')) return presets[1];
  if (nameLower.includes('egg') || nameLower.includes('toast')) return presets[2];
  if (nameLower.includes('oat') || nameLower.includes('smoothie')) return presets[3];
  if (nameLower.includes('fish') || nameLower.includes('salmon')) return presets[4];

  const idx = ((file?.size || 7) + nameLower.length) % presets.length;
  return presets[idx];
}

// 7. POST /api/diary
export async function saveFoodLog(userId, foodEntry) {
  if (!USE_MOCK) {
    const mealMap = {
      breakfast: 'breakfast',
      lunch: 'lunch',
      dinner: 'dinner',
      snack: 'snack',
    };
    const mealType = mealMap[(foodEntry.mealSlot || 'snack').toLowerCase()] || 'snack';
    const created = await httpRequest('POST', '/api/diary', {
      name: foodEntry.name,
      serving_description: foodEntry.serving || '',
      weight_g: Number(foodEntry.weight_g) || 200,
      calories: Number(foodEntry.calories) || 0,
      protein_g: Number(foodEntry.protein) || 0,
      carbs_g: Number(foodEntry.carbs) || 0,
      fats_g: Number(foodEntry.fat ?? foodEntry.fats) || 0,
      fiber_g: Number(foodEntry.fiber) || 0,
      meal_type: mealType,
      source: foodEntry.source === 'ai_vision' ? 'ai_vision' : 'manual',
      date: getLocalDateStr(),
    });
    return {
      ...foodEntry,
      id: created.id,
      loggedAt: created.consumed_at || new Date().toISOString(),
    };
  }

  await delay(160);
  const logs = readStore(DB_KEYS.DAILY_LOGS);
  const current = logs[userId] || getDefaultDailyLog();
  const savedItem = {
    ...foodEntry,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    loggedAt: new Date().toISOString(),
  };
  const updated = {
    ...current,
    foods: [savedItem, ...(current.foods || [])],
  };
  logs[userId] = updated;
  writeStore(DB_KEYS.DAILY_LOGS, logs);
  return savedItem;
}

export async function deleteFoodLog(id) {
  if (!USE_MOCK && id) {
    return httpRequest('DELETE', `/api/diary/${id}`);
  }
  return null;
}

// 8. GET /api/diary + /api/dashboard/summary + /api/workouts
export async function getDailyLog(userId) {
  if (!USE_MOCK) {
    const today = getLocalDateStr();
    const [diary, summary, workouts] = await Promise.all([
      httpRequest('GET', `/api/diary?date=${today}`),
      httpRequest('GET', '/api/dashboard/summary'),
      httpRequest('GET', '/api/workouts'),
    ]);

    const completedExercisesByDay = {};
    for (const dayObj of workouts || []) {
      const dayName = WEEKDAY_TO_DAY[dayObj.weekday];
      completedExercisesByDay[dayName] = (dayObj.completed_exercises || [])
        .filter((c) => c.is_completed)
        .map((c) => String(c.planned_exercise));
    }

    const foods = (diary?.items || []).map((item) => ({
      id: item.id,
      name: item.name,
      serving: item.serving_description || `${item.weight_g}g`,
      mealSlot: item.meal_type ? item.meal_type.charAt(0).toUpperCase() + item.meal_type.slice(1) : 'Snack',
      calories: Math.round(item.calories || 0),
      protein: Math.round(item.protein_g || 0),
      carbs: Math.round(item.carbs_g || 0),
      fat: Math.round(item.fats_g || 0),
      fiber: Math.round(item.fiber_g || 0),
      loggedAt: item.consumed_at,
    }));

    return {
      date: diary?.date || today,
      foods,
      waterMl: (summary?.water_glasses || 0) * 250,
      steps: summary?.steps || 0,
      completedExercisesByDay,
    };
  }

  await delay(160);
  const logs = readStore(DB_KEYS.DAILY_LOGS);
  return logs[userId] || getDefaultDailyLog();
}

// 9. POST /api/hydration
export async function updateWater(userId, waterMl) {
  if (!USE_MOCK) {
    const glasses = Math.max(0, Math.round(Number(waterMl || 0) / 250));
    const res = await httpRequest('POST', '/api/hydration', {
      glasses,
      mode: 'set',
      date: getLocalDateStr(),
    });
    return { waterMl: (res?.water_glasses ?? glasses) * 250 };
  }

  await delay(100);
  const logs = readStore(DB_KEYS.DAILY_LOGS);
  const current = logs[userId] || getDefaultDailyLog();
  logs[userId] = { ...current, waterMl: Math.max(0, waterMl) };
  writeStore(DB_KEYS.DAILY_LOGS, logs);
  return { waterMl: logs[userId].waterMl };
}

// 10. POST /api/steps/sync
export async function updateSteps(userId, steps) {
  if (!USE_MOCK) {
    const res = await httpRequest('POST', '/api/steps/sync', {
      steps: Math.max(0, Math.round(Number(steps || 0))),
      mode: 'total',
      date: getLocalDateStr(),
    });
    return { steps: res?.steps ?? steps };
  }

  await delay(100);
  const logs = readStore(DB_KEYS.DAILY_LOGS);
  const current = logs[userId] || getDefaultDailyLog();
  logs[userId] = { ...current, steps: Math.max(0, steps) };
  writeStore(DB_KEYS.DAILY_LOGS, logs);
  return { steps: logs[userId].steps };
}

// 11. POST /api/workouts/{weekday}/complete
export async function toggleExercise(userId, day, exerciseId, completed) {
  if (!USE_MOCK) {
    const weekday = DAY_TO_WEEKDAY[day] ?? new Date().getDay();
    return httpRequest('POST', `/api/workouts/${weekday}/complete`, {
      planned_exercise_id: Number(exerciseId),
    });
  }

  await delay(120);
  const logs = readStore(DB_KEYS.DAILY_LOGS);
  const current = logs[userId] || getDefaultDailyLog();
  const prevMap = current.completedExercisesByDay || {};
  const dayList = prevMap[day] || [];

  const nextDayList = completed
    ? Array.from(new Set([...dayList, exerciseId]))
    : dayList.filter((id) => id !== exerciseId);

  logs[userId] = {
    ...current,
    completedExercisesByDay: { ...prevMap, [day]: nextDayList },
  };
  writeStore(DB_KEYS.DAILY_LOGS, logs);
  return { day, exerciseId, completed };
}

// 12. GET /api/analytics/weekly
export async function getWeeklyReport(profile, dailyLog, weeklySplit) {
  if (!USE_MOCK) {
    const data = await httpRequest('GET', '/api/analytics/weekly');
    const targets = calculateNutritionTargets(profile);
    const scheduledDays = (weeklySplit || []).filter((d) => !d.isRestDay);
    const days = data?.days || [];
    const summary = data?.summary || {};

    const history = days.map((d) => {
      const dt = new Date(`${d.date}T00:00:00`);
      const dayLabel = dt.toLocaleDateString('en-US', { weekday: 'short' });
      return {
        day: dayLabel,
        caloriesConsumed: Math.round(d.calories_consumed || 0),
        calorieTarget: Math.round(d.calorie_target || targets.calorieTarget),
        waterMl: Number(dailyLog?.waterMl) || 0,
        waterTargetMl: targets.waterTargetMl,
        steps: d.steps || 0,
        workoutDone: false,
        workoutCount: 0,
        weightKg: d.weight_kg ?? profile.weightKg,
      };
    });

    const avgSteps = history.length
      ? Math.round(history.reduce((s, d) => s + d.steps, 0) / history.length)
      : 0;

    return {
      workoutsCompleted: summary.workout_streak || 0,
      workoutsScheduled: scheduledDays.length,
      dietAdherencePct: Math.round(summary.adherence_percent || 0),
      avgCalories: Math.round(summary.avg_calories || 0),
      calorieTarget: Math.round(days[0]?.calorie_target || targets.calorieTarget),
      avgWaterMl: Number(dailyLog?.waterMl) || 0,
      waterTargetMl: targets.waterTargetMl,
      avgSteps,
      startWeightKg: Number(profile.weightKg),
      currentWeightKg: Number(profile.weightKg),
      weightChangeKg: summary.weight_change ?? 0,
      history,
    };
  }

  await delay(260);
  const targets = calculateNutritionTargets(profile);
  const scheduledDays = weeklySplit.filter((d) => !d.isRestDay);
  const workoutsScheduled = scheduledDays.length;

  const todayCalories = (dailyLog?.foods || []).reduce((sum, f) => sum + (Number(f.calories) || 0), 0);
  const todayWater = Number(dailyLog?.waterMl) || 0;
  const todaySteps = Number(dailyLog?.steps) || 0;

  // Deterministic 7-day history seed anchored to user's profile goals & today's live log
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const calFactors = [0.95, 1.03, 0.92, 0.99, 1.05, 0.96, 1.0];
  const waterFactors = [0.9, 1.0, 0.85, 0.95, 1.04, 0.92, 1.0];
  const stepSeed = [6840, 8120, 7450, 9100, 6230, 10420, todaySteps || 7600];

  const weeklyTrendDelta =
    profile.weightGoal === 'Weight Loss'
      ? -0.6
      : profile.weightGoal === 'Weight Gain'
      ? 0.4
      : 0.0;

  const startWeightKg = Number((profile.weightKg - weeklyTrendDelta).toFixed(1));
  const currentWeightKg = Number(profile.weightKg.toFixed(1));
  const weightChangeKg = Number((currentWeightKg - startWeightKg).toFixed(1));

  let workoutsCompleted = 0;

  const history = dayLabels.map((label, idx) => {
    const splitDay = weeklySplit[idx];
    const isRest = splitDay?.isRestDay;
    const userCheckedExercises =
      (dailyLog?.completedExercisesByDay?.[splitDay?.day] || []).length > 0;

    // Seed prior active days as completed when user hasn't unchecked them, plus live toggle status
    const workoutDone = isRest ? false : userCheckedExercises || idx < 5;
    if (workoutDone) workoutsCompleted += 1;

    const isLastDay = idx === 6;
    const caloriesConsumed =
      isLastDay && todayCalories > 0
        ? todayCalories
        : Math.round(targets.calorieTarget * calFactors[idx]);

    const waterMl =
      isLastDay && todayWater > 0
        ? todayWater
        : Math.round((targets.waterTargetMl * waterFactors[idx]) / 50) * 50;

    const weightKg = Number(
      (startWeightKg + weeklyTrendDelta * (idx / 6)).toFixed(1)
    );

    return {
      day: label,
      caloriesConsumed,
      calorieTarget: targets.calorieTarget,
      waterMl,
      waterTargetMl: targets.waterTargetMl,
      steps: stepSeed[idx],
      workoutDone,
      workoutCount: workoutDone ? 1 : 0,
      weightKg,
    };
  });

  const avgCalories = Math.round(
    history.reduce((s, d) => s + d.caloriesConsumed, 0) / history.length
  );
  const onTargetDays = history.filter(
    (d) => Math.abs(d.caloriesConsumed - d.calorieTarget) <= d.calorieTarget * 0.12
  ).length;
  const dietAdherencePct = Math.round((onTargetDays / history.length) * 100);
  const avgWaterMl = Math.round(
    history.reduce((s, d) => s + d.waterMl, 0) / history.length
  );
  const avgSteps = Math.round(
    history.reduce((s, d) => s + d.steps, 0) / history.length
  );

  return {
    workoutsCompleted: Math.min(workoutsCompleted, workoutsScheduled),
    workoutsScheduled,
    dietAdherencePct,
    avgCalories,
    calorieTarget: targets.calorieTarget,
    avgWaterMl,
    waterTargetMl: targets.waterTargetMl,
    avgSteps,
    startWeightKg,
    currentWeightKg,
    weightChangeKg,
    history,
  };
}

// 13. PUT /api/account/ -> re-runs onboarding with updated profile
export async function updateAccount(previousUserId, updatedProfile) {
  if (!USE_MOCK) {
    return saveProfile(updatedProfile);
  }

  await delay(300);
  const cleanId = String(updatedProfile.userId || '').trim();
  const saved = { ...updatedProfile, userId: cleanId, onboardingComplete: true };

  // Migrate mock profile, daily log, and clear old cached custom plan so everything recalculates cleanly
  const profiles = readStore(DB_KEYS.PROFILES);
  if (previousUserId !== cleanId) {
    delete profiles[previousUserId];
  }
  profiles[cleanId] = saved;
  writeStore(DB_KEYS.PROFILES, profiles);

  const logs = readStore(DB_KEYS.DAILY_LOGS);
  if (previousUserId !== cleanId && logs[previousUserId]) {
    logs[cleanId] = logs[previousUserId];
    delete logs[previousUserId];
    writeStore(DB_KEYS.DAILY_LOGS, logs);
  }

  const customPlans = readStore(DB_KEYS.CUSTOM_PLANS);
  delete customPlans[previousUserId];
  delete customPlans[cleanId];
  writeStore(DB_KEYS.CUSTOM_PLANS, customPlans);

  return saved;
}
