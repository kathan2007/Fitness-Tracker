import { getFoodAssetPath } from '../assets/index.js';
import {
  calculateNutritionTargets,
  EXERCISE_LIBRARY,
  filterFoodsByDiet,
  generateWeeklySplit,
} from './calc.js';

/**
 * Isolated Service Layer — the ONLY file in the frontend that owns API calls & mock data.
 * To connect the Django REST + PostgreSQL + Gemini 2.5 Flash backend later:
 * 1. Set VITE_USE_MOCK=false and VITE_API_BASE_URL=https://your-backend.com in .env
 * 2. No UI component or Context file needs to change.
 */

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
const USE_MOCK = import.meta.env?.VITE_USE_MOCK !== 'false';

const delay = (ms = 260) => new Promise((resolve) => setTimeout(resolve, ms));

const DB_KEYS = {
  PROFILES: 'ft_mock_profiles_v1',
  DAILY_LOGS: 'ft_mock_daily_logs_v1',
  CUSTOM_PLANS: 'ft_mock_custom_plans_v1',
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

async function httpRequest(method, endpoint, body = null, isMultipart = false) {
  const token = localStorage.getItem('ft_auth_token');
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!isMultipart) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? (isMultipart ? body : JSON.stringify(body)) : undefined,
  });

  if (!res.ok) {
    const msg = await res.text().catch(() => 'API error');
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return res.json();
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

// 1. POST /api/auth/login/
export async function login(userId) {
  if (!USE_MOCK) return httpRequest('POST', '/api/auth/login/', { userId });

  await delay(280);
  const cleanId = String(userId || '').trim();
  if (!cleanId) throw new Error('User ID is required.');

  const profiles = readStore(DB_KEYS.PROFILES);
  const token = `mock-token-${cleanId}-${Date.now()}`;
  localStorage.setItem('ft_auth_token', token);

  return {
    token,
    profile: profiles[cleanId] || buildDefaultProfile(cleanId),
  };
}

// 2. POST /api/profile/
export async function saveProfile(profile) {
  if (!USE_MOCK) return httpRequest('POST', '/api/profile/', profile);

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
  if (!USE_MOCK) return httpRequest('GET', `/api/profile/?userId=${encodeURIComponent(userId)}`);

  await delay(180);
  const profiles = readStore(DB_KEYS.PROFILES);
  return profiles[userId] || null;
}

// 4. GET /api/plan/
export async function getPlan(profile, completedExercisesByDay = {}) {
  if (!USE_MOCK) return httpRequest('GET', `/api/plan/?userId=${encodeURIComponent(profile.userId)}`);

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

// PUT /api/plan/workout/ (used when user swaps an exercise or edits sets/reps)
export async function updateWorkoutPlan(userId, weeklySplit) {
  if (!USE_MOCK) return httpRequest('PUT', '/api/plan/workout/', { userId, weeklySplit });

  await delay(150);
  const customPlans = readStore(DB_KEYS.CUSTOM_PLANS);
  customPlans[userId] = weeklySplit;
  writeStore(DB_KEYS.CUSTOM_PLANS, customPlans);
  return weeklySplit;
}

// GET /api/exercises/
export async function getExerciseLibrary() {
  if (!USE_MOCK) return httpRequest('GET', '/api/exercises/');
  await delay(100);
  return EXERCISE_LIBRARY;
}

// 5. GET /api/foods/
export async function getFoods(dietPreference = 'Both') {
  if (!USE_MOCK) return httpRequest('GET', `/api/foods/?diet=${encodeURIComponent(dietPreference)}`);

  await delay(180);
  return filterFoodsByDiet(FOOD_DATABASE, dietPreference);
}

// 6. POST /api/food/analyze/ (Gemini 2.5 Flash food photo analysis in backend)
export async function analyzeFoodPhoto(file) {
  if (!USE_MOCK) {
    const fd = new FormData();
    fd.append('image', file);
    return httpRequest('POST', '/api/food/analyze/', fd, true);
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

// 7. POST /api/food/log/
export async function saveFoodLog(userId, foodEntry) {
  if (!USE_MOCK) return httpRequest('POST', '/api/food/log/', { userId, ...foodEntry });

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

// 8. GET /api/daily-log/
export async function getDailyLog(userId) {
  if (!USE_MOCK) return httpRequest('GET', `/api/daily-log/?userId=${encodeURIComponent(userId)}`);

  await delay(160);
  const logs = readStore(DB_KEYS.DAILY_LOGS);
  return logs[userId] || getDefaultDailyLog();
}

// 9. POST /api/water/
export async function updateWater(userId, waterMl) {
  if (!USE_MOCK) return httpRequest('POST', '/api/water/', { userId, waterMl });

  await delay(100);
  const logs = readStore(DB_KEYS.DAILY_LOGS);
  const current = logs[userId] || getDefaultDailyLog();
  logs[userId] = { ...current, waterMl: Math.max(0, waterMl) };
  writeStore(DB_KEYS.DAILY_LOGS, logs);
  return { waterMl: logs[userId].waterMl };
}

// 10. POST /api/steps/
export async function updateSteps(userId, steps) {
  if (!USE_MOCK) return httpRequest('POST', '/api/steps/', { userId, steps });

  await delay(100);
  const logs = readStore(DB_KEYS.DAILY_LOGS);
  const current = logs[userId] || getDefaultDailyLog();
  logs[userId] = { ...current, steps: Math.max(0, steps) };
  writeStore(DB_KEYS.DAILY_LOGS, logs);
  return { steps: logs[userId].steps };
}

// 11. POST /api/workouts/toggle/
export async function toggleExercise(userId, day, exerciseId, completed) {
  if (!USE_MOCK) {
    return httpRequest('POST', '/api/workouts/toggle/', { userId, day, exerciseId, completed });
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

// 12. GET /api/reports/weekly/
export async function getWeeklyReport(profile, dailyLog, weeklySplit) {
  if (!USE_MOCK) {
    return httpRequest('GET', `/api/reports/weekly/?userId=${encodeURIComponent(profile.userId)}`);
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

// 13. PUT /api/account/
export async function updateAccount(previousUserId, updatedProfile) {
  if (!USE_MOCK) {
    return httpRequest('PUT', '/api/account/', { previousUserId, profile: updatedProfile });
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
