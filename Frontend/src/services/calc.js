import { getExerciseGifPath } from '../assets/index.js';

/**
 * Pure calculation and workout/diet planning module.
 *
 * DEFAULT ASSUMPTIONS:
 * 1. Gender 'other' uses the Mifflin-St Jeor midpoint constant (-78) between +5 (male) and -161 (female).
 * 2. Weight Loss applies a safe minimum floor of 1200 kcal/day so targets never drop to unsafe levels.
 * 3. Step distance defaults to an average stride length of 0.76 meters/step; burned kcal uses ~0.04 kcal/step.
 * 4. Beginner = 2-3 sets, Intermediate = 3-4 sets, Advanced = 4-5 sets (primary vs accessory exercises).
 */

export const EXERCISE_LIBRARY = [
  // ── CHEST (Gym & Home) ─────────────────────────────────────────────────────
  { id: 'gym-bench-press', name: 'Barbell Bench Press', muscleGroup: 'Chest', level: 'Beginner', location: 'gym', isPrimary: true, gif: getExerciseGifPath('bench-press'), instructions: 'Retract shoulder blades, lower bar to mid-chest, drive evenly through feet.' },
  { id: 'gym-incline-press', name: 'Incline Machine Chest Press', muscleGroup: 'Chest', level: 'Beginner', location: 'gym', isPrimary: true, gif: getExerciseGifPath('incline-press'), instructions: 'Adjust seat so handles align with upper chest; control the eccentric.' },
  { id: 'gym-cable-fly', name: 'Cable Chest Fly', muscleGroup: 'Chest', level: 'Intermediate', location: 'gym', isPrimary: false, gif: getExerciseGifPath('chest-fly'), instructions: 'Keep a slight elbow bend and squeeze pectorals together at center.' },
  { id: 'gym-pec-deck', name: 'Pec Deck Machine Fly', muscleGroup: 'Chest', level: 'Beginner', location: 'gym', isPrimary: false, gif: getExerciseGifPath('chest-fly'), instructions: 'Keep elbows level with shoulders and avoid letting weights slam.' },
  { id: 'gym-decline-press', name: 'Decline Barbell Press', muscleGroup: 'Chest', level: 'Advanced', location: 'gym', isPrimary: true, gif: getExerciseGifPath('bench-press'), instructions: 'Lower bar smoothly to lower chest and press explosively.' },
  { id: 'home-pushup', name: 'Standard Push-Ups', muscleGroup: 'Chest', level: 'Beginner', location: 'home', isPrimary: true, gif: getExerciseGifPath('push-up'), instructions: 'Keep body in one straight plank line and lower chest to 2 cm above floor.' },
  { id: 'home-db-floor-press', name: 'Dumbbell Floor Press', muscleGroup: 'Chest', level: 'Beginner', location: 'home', isPrimary: true, gif: getExerciseGifPath('bench-press'), instructions: 'Pause lightly with triceps on the floor before pressing dumbbells up.' },
  { id: 'home-incline-pushup', name: 'Decline Feet-Elevated Push-Up', muscleGroup: 'Chest', level: 'Intermediate', location: 'home', isPrimary: true, gif: getExerciseGifPath('push-up'), instructions: 'Place feet on a sturdy chair to bias upper chest fibers.' },
  { id: 'home-db-fly', name: 'Dumbbell Floor Fly', muscleGroup: 'Chest', level: 'Intermediate', location: 'home', isPrimary: false, gif: getExerciseGifPath('chest-fly'), instructions: 'Open arms wide with soft elbows and bring dumbbells over mid-chest.' },

  // ── BACK (Gym & Home) ──────────────────────────────────────────────────────
  { id: 'gym-lat-pulldown', name: 'Wide-Grip Lat Pulldown', muscleGroup: 'Back', level: 'Beginner', location: 'gym', isPrimary: true, gif: getExerciseGifPath('lat-pulldown'), instructions: 'Pull bar to upper collarbone by driving elbows down toward ribs.' },
  { id: 'gym-seated-row', name: 'Seated Cable Row', muscleGroup: 'Back', level: 'Beginner', location: 'gym', isPrimary: true, gif: getExerciseGifPath('barbell-row'), instructions: 'Keep torso upright, pull handle to belly button, squeeze shoulder blades.' },
  { id: 'gym-barbell-row', name: 'Bent-Over Barbell Row', muscleGroup: 'Back', level: 'Intermediate', location: 'gym', isPrimary: true, gif: getExerciseGifPath('barbell-row'), instructions: 'Hinge hips 45 degrees with flat spine and row bar toward lower chest.' },
  { id: 'gym-pullup', name: 'Assisted / Weighted Pull-Up', muscleGroup: 'Back', level: 'Advanced', location: 'gym', isPrimary: true, gif: getExerciseGifPath('pull-up'), instructions: 'Initiate from depressed scapulae and pull chin clearly over the bar.' },
  { id: 'gym-tbar-row', name: 'Chest-Supported T-Bar Row', muscleGroup: 'Back', level: 'Intermediate', location: 'gym', isPrimary: false, gif: getExerciseGifPath('barbell-row'), instructions: 'Keep chest pinned to pad and drive elbows cleanly past torso.' },
  { id: 'home-pullup', name: 'Doorframe Pull-Ups', muscleGroup: 'Back', level: 'Intermediate', location: 'home', isPrimary: true, gif: getExerciseGifPath('pull-up'), instructions: 'Use full range of motion from dead hang to chin over bar.' },
  { id: 'home-db-row', name: 'One-Arm Dumbbell Row', muscleGroup: 'Back', level: 'Beginner', location: 'home', isPrimary: true, gif: getExerciseGifPath('dumbbell-row'), instructions: 'Brace one hand on a bench or chair and pull dumbbell toward hip.' },
  { id: 'home-bent-db-row', name: 'Two-Arm Bent Dumbbell Row', muscleGroup: 'Back', level: 'Beginner', location: 'home', isPrimary: true, gif: getExerciseGifPath('dumbbell-row'), instructions: 'Keep lower back neutral and pause 1 second at top contraction.' },
  { id: 'home-superman-pull', name: 'Floor Back Pull / Towel Row', muscleGroup: 'Back', level: 'Beginner', location: 'home', isPrimary: false, gif: getExerciseGifPath('pull-up'), instructions: 'Squeeze upper back tightly as you pull elbows back toward hips.' },

  // ── SHOULDERS (Gym & Home) ─────────────────────────────────────────────────
  { id: 'gym-overhead-press', name: 'Barbell Overhead Press', muscleGroup: 'Shoulders', level: 'Intermediate', location: 'gym', isPrimary: true, gif: getExerciseGifPath('overhead-press'), instructions: 'Brace glutes and abs; press bar vertically without arching lower back.' },
  { id: 'gym-machine-shoulder', name: 'Machine Shoulder Press', muscleGroup: 'Shoulders', level: 'Beginner', location: 'gym', isPrimary: true, gif: getExerciseGifPath('overhead-press'), instructions: 'Press handles overhead smoothly, stopping just shy of elbow snap.' },
  { id: 'gym-cable-lateral', name: 'Cable Lateral Raise', muscleGroup: 'Shoulders', level: 'Intermediate', location: 'gym', isPrimary: false, gif: getExerciseGifPath('lateral-raise'), instructions: 'Raise arm out to shoulder height leading gently with the elbow.' },
  { id: 'home-db-press', name: 'Seated Dumbbell Shoulder Press', muscleGroup: 'Shoulders', level: 'Beginner', location: 'home', isPrimary: true, gif: getExerciseGifPath('overhead-press'), instructions: 'Keep forearms vertical and press dumbbells smoothly overhead.' },
  { id: 'home-pike-pushup', name: 'Pike Shoulder Push-Up', muscleGroup: 'Shoulders', level: 'Intermediate', location: 'home', isPrimary: true, gif: getExerciseGifPath('pike-pushup'), instructions: 'Hinge hips high in an inverted V and lower crown toward floor.' },
  { id: 'both-db-lateral', name: 'Dumbbell Lateral Raise', muscleGroup: 'Shoulders', level: 'Beginner', location: 'both', isPrimary: false, gif: getExerciseGifPath('lateral-raise'), instructions: 'Lift dumbbells out to the sides with slight forward lean; control descent.' },

  // ── ARMS: BICEPS & TRICEPS (Gym & Home) ────────────────────────────────────
  { id: 'gym-ez-curl', name: 'EZ-Bar Bicep Curl', muscleGroup: 'Arms', level: 'Beginner', location: 'gym', isPrimary: false, gif: getExerciseGifPath('bicep-curl'), instructions: 'Keep elbows tucked to sides and avoid torso momentum.' },
  { id: 'gym-cable-pushdown', name: 'Rope Tricep Pushdown', muscleGroup: 'Arms', level: 'Beginner', location: 'gym', isPrimary: false, gif: getExerciseGifPath('tricep-extension'), instructions: 'Pin elbows to ribs and split rope handles outward at full lockout.' },
  { id: 'gym-dip', name: 'Weighted Tricep Dip', muscleGroup: 'Arms', level: 'Advanced', location: 'gym', isPrimary: true, gif: getExerciseGifPath('dip'), instructions: 'Lower until upper arms are parallel to floor and press back up.' },
  { id: 'both-db-curl', name: 'Alternating Dumbbell Curl', muscleGroup: 'Arms', level: 'Beginner', location: 'both', isPrimary: false, gif: getExerciseGifPath('bicep-curl'), instructions: 'Supinate wrists as you curl upward and lower for a full 2 seconds.' },
  { id: 'both-hammer-curl', name: 'Dumbbell Hammer Curl', muscleGroup: 'Arms', level: 'Beginner', location: 'both', isPrimary: false, gif: getExerciseGifPath('hammer-curl'), instructions: 'Neutral palms facing inward to target brachialis and forearms.' },
  { id: 'home-diamond-pushup', name: 'Diamond Tricep Push-Up', muscleGroup: 'Arms', level: 'Intermediate', location: 'home', isPrimary: false, gif: getExerciseGifPath('diamond-pushup'), instructions: 'Form a diamond under chest with hands and keep elbows tight.' },
  { id: 'home-overhead-tri', name: 'Dumbbell Overhead Tricep Extension', muscleGroup: 'Arms', level: 'Beginner', location: 'home', isPrimary: false, gif: getExerciseGifPath('tricep-extension'), instructions: 'Lower dumbbell behind head for a deep tricep stretch, then extend.' },

  // ── LEGS & GLUTES (Gym & Home) ─────────────────────────────────────────────
  { id: 'gym-back-squat', name: 'Barbell Back Squat', muscleGroup: 'Legs', level: 'Intermediate', location: 'gym', isPrimary: true, gif: getExerciseGifPath('squat'), instructions: 'Break at hips and knees together, keep chest proud, hit parallel.' },
  { id: 'gym-leg-press', name: '45° Leg Press Machine', muscleGroup: 'Legs', level: 'Beginner', location: 'gym', isPrimary: true, gif: getExerciseGifPath('leg-press'), instructions: 'Place feet shoulder-width on sled and lower until knees hit 90 degrees.' },
  { id: 'gym-romanian-dl', name: 'Barbell Romanian Deadlift', muscleGroup: 'Legs', level: 'Intermediate', location: 'gym', isPrimary: true, gif: getExerciseGifPath('romanian-deadlift'), instructions: 'Push hips straight back keeping bar along thighs until hamstrings stretch.' },
  { id: 'gym-deadlift', name: 'Conventional Barbell Deadlift', muscleGroup: 'Legs', level: 'Advanced', location: 'gym', isPrimary: true, gif: getExerciseGifPath('deadlift'), instructions: 'Pull slack out of the bar, brace lats, and drive floor away.' },
  { id: 'gym-hip-thrust', name: 'Barbell Hip Thrust', muscleGroup: 'Legs', level: 'Intermediate', location: 'gym', isPrimary: false, gif: getExerciseGifPath('hip-thrust'), instructions: 'Rest upper back on bench and drive hips up to full glute lockout.' },
  { id: 'home-goblet-squat', name: 'Dumbbell Goblet Squat', muscleGroup: 'Legs', level: 'Beginner', location: 'home', isPrimary: true, gif: getExerciseGifPath('goblet-squat'), instructions: 'Hold dumbbell at chest height and sit deep between heels.' },
  { id: 'home-split-lunge', name: 'Reverse Dumbbell Lunge', muscleGroup: 'Legs', level: 'Beginner', location: 'home', isPrimary: true, gif: getExerciseGifPath('lunge'), instructions: 'Step backward gently, tap knee close to floor, drive through front heel.' },
  { id: 'home-db-rdl', name: 'Dumbbell Romanian Deadlift', muscleGroup: 'Legs', level: 'Beginner', location: 'home', isPrimary: true, gif: getExerciseGifPath('romanian-deadlift'), instructions: 'Hinge hips back with soft knees and squeeze glutes to stand tall.' },
  { id: 'both-calf-raise', name: 'Standing Calf Raise', muscleGroup: 'Legs', level: 'Beginner', location: 'both', isPrimary: false, gif: getExerciseGifPath('calf-raise'), instructions: 'Pause 1 second at peak heel elevation and stretch fully at bottom.' },

  // ── CORE & CONDITIONING (Gym & Home) ───────────────────────────────────────
  { id: 'both-plank', name: 'Forearm RKC Plank', muscleGroup: 'Core', level: 'Beginner', location: 'both', isPrimary: false, gif: getExerciseGifPath('plank'), instructions: 'Brace abs, squeeze glutes, and hold a rigid line without hip sag.' },
  { id: 'both-mountain-climber', name: 'Mountain Climbers', muscleGroup: 'Core', level: 'Beginner', location: 'both', isPrimary: false, gif: getExerciseGifPath('mountain-climber'), instructions: 'Drive knees swiftly toward chest while keeping shoulders over wrists.' },
  { id: 'both-crunch', name: 'Weighted / Bodyweight Crunch', muscleGroup: 'Core', level: 'Beginner', location: 'both', isPrimary: false, gif: getExerciseGifPath('crunch'), instructions: 'Curl ribcage toward pelvis while exhaling forcefully at top.' },
];

export const ACTIVITY_FACTORS = {
  '2-3 days': 1.375,
  '4-5 days': 1.55,
  '6 days': 1.725,
};

/**
 * Mifflin-St Jeor BMR equation.
 */
export function calculateBMR({ weightKg, heightCm, age, gender }) {
  const w = Math.max(30, Number(weightKg) || 70);
  const h = Math.max(100, Number(heightCm) || 170);
  const a = Math.max(13, Number(age) || 25);

  if (gender === 'male') {
    return Math.round(10 * w + 6.25 * h - 5 * a + 5);
  }
  if (gender === 'female') {
    return Math.round(10 * w + 6.25 * h - 5 * a - 161);
  }
  // Midpoint constant (-78) for 'other'
  return Math.round(10 * w + 6.25 * h - 5 * a - 78);
}

/**
 * Calculates TDEE, Calorie Target, Protein/Carbs/Fat/Fiber, and Daily Water Target.
 */
export function calculateNutritionTargets(profile) {
  const weightKg = Math.max(30, Number(profile.weightKg) || 70);
  const bmr = calculateBMR(profile);
  const activityFactor = ACTIVITY_FACTORS[profile.trainingFrequency] || 1.55;
  const tdee = Math.round(bmr * activityFactor);

  let calorieTarget = tdee;
  if (profile.weightGoal === 'Weight Loss') {
    calorieTarget = Math.max(1200, tdee - 500);
  } else if (profile.weightGoal === 'Weight Gain') {
    calorieTarget = tdee + 400;
  }

  // Protein multiplier: Loss 2.0 g/kg, Maintain 1.6 g/kg, Gain 1.8 g/kg
  const proteinMultiplier =
    profile.weightGoal === 'Weight Loss'
      ? 2.0
      : profile.weightGoal === 'Weight Gain'
      ? 1.8
      : 1.6;
  const proteinG = Math.round(weightKg * proteinMultiplier);

  // Fat: 25% of total calories (9 kcal per g)
  const fatG = Math.round((calorieTarget * 0.25) / 9);

  // Carbs: remaining calories (4 kcal per g)
  const remainingCalories = Math.max(160, calorieTarget - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingCalories / 4);

  // Fiber: 14 g per 1000 kcal
  const fiberG = Math.max(18, Math.round((calorieTarget / 1000) * 14));

  // Water: 35 ml/kg + 500 ml on Gym or 6-day plans
  const extraWater =
    profile.workoutLocation === 'Gym' || profile.trainingFrequency === '6 days' ? 500 : 0;
  const waterTargetMl = Math.round((weightKg * 35 + extraWater) / 50) * 50;

  return {
    bmr,
    tdee,
    activityFactor,
    calorieTarget,
    proteinG,
    carbsG,
    fatG,
    fiberG,
    waterTargetMl,
  };
}

/**
 * Derives sets, reps, rest seconds, and volume strategy from Weight Goal & Experience Level.
 * Weight Loss = higher reps (12-20), shorter rest, higher total exercise count/supersets.
 * Weight Gain = lower reps (6-10), heavier load focus, longer rest.
 * Maintain = 10-12 reps.
 * Sets: Beginner 2-3 sets, Intermediate 3-4 sets, Advanced 4-5 sets.
 */
export function getWorkoutPrescription(weightGoal, experienceLevel) {
  const setRanges = {
    Beginner: { primarySets: 3, accessorySets: 2 },
    Intermediate: { primarySets: 4, accessorySets: 3 },
    Advanced: { primarySets: 5, accessorySets: 4 },
  };
  const sets = setRanges[experienceLevel] || setRanges.Beginner;

  if (weightGoal === 'Weight Loss') {
    const repsByLevel = {
      Beginner: '12-15',
      Intermediate: '14-18',
      Advanced: '15-20',
    };
    return {
      ...sets,
      reps: repsByLevel[experienceLevel] || '12-15',
      coreReps: experienceLevel === 'Advanced' ? '60s' : '45s',
      restSeconds: experienceLevel === 'Beginner' ? 45 : experienceLevel === 'Intermediate' ? 35 : 30,
      exercisesPerDay: experienceLevel === 'Beginner' ? 4 : 5,
      styleTag: 'Metabolic High-Rep Circuit / Supersets',
    };
  }

  if (weightGoal === 'Weight Gain') {
    const repsByLevel = {
      Beginner: '8-10',
      Intermediate: '6-10',
      Advanced: '6-8',
    };
    return {
      ...sets,
      reps: repsByLevel[experienceLevel] || '6-10',
      coreReps: '30s weighted',
      restSeconds: experienceLevel === 'Beginner' ? 90 : experienceLevel === 'Intermediate' ? 105 : 120,
      exercisesPerDay: experienceLevel === 'Beginner' ? 3 : 4,
      styleTag: 'Heavy Progressive Overload',
    };
  }

  // Maintain Weight
  return {
    ...sets,
    reps: '10-12',
    coreReps: '40s',
    restSeconds: 60,
    exercisesPerDay: experienceLevel === 'Beginner' ? 3 : 4,
    styleTag: 'Balanced Hypertrophy & Conditioning',
  };
}

function selectExercisesForGroups(groups, location, prescription, completedIds = []) {
  const eligible = EXERCISE_LIBRARY.filter(
    (ex) => ex.location === location.toLowerCase() || ex.location === 'both'
  );

  const picked = [];
  for (const group of groups) {
    const matches = eligible.filter((ex) => ex.muscleGroup === group);
    for (const m of matches) {
      if (!picked.some((p) => p.id === m.id)) {
        picked.push(m);
      }
      if (picked.length >= prescription.exercisesPerDay) break;
    }
    if (picked.length >= prescription.exercisesPerDay) break;
  }

  // Ensure every active day finishes with at least one Core movement when Weight Loss or room allows
  if (picked.length < prescription.exercisesPerDay) {
    const core = eligible.find((ex) => ex.muscleGroup === 'Core' && !picked.some((p) => p.id === ex.id));
    if (core) picked.push(core);
  }

  return picked.map((ex, idx) => {
    const sets = ex.isPrimary ? prescription.primarySets : prescription.accessorySets;
    return {
      id: ex.id,
      name: ex.name,
      muscleGroup: ex.muscleGroup,
      level: ex.level,
      location: ex.location,
      gif: ex.gif,
      instructions: ex.instructions,
      sets,
      reps: ex.muscleGroup === 'Core' ? prescription.coreReps : prescription.reps,
      restSeconds: prescription.restSeconds,
      supersetLabel:
        prescription.styleTag.includes('Superset') && idx % 2 === 1 ? 'Superset w/ prev' : null,
      completedSets: completedIds.includes(ex.id) ? Array(sets).fill(true) : Array(sets).fill(false),
    };
  });
}

const RECOVERY_TIPS = [
  'Spend 10 minutes on thoracic spine rotations, hip flexor stretches, and hamstring mobility.',
  'Walk 7,000+ easy steps outdoors to clear soreness and elevate recovery.',
  'Hit your full protein and daily water goal — muscles rebuild outside the gym.',
  'Prioritize 7.5 to 9 hours of uninterrupted sleep tonight.',
];

/**
 * Generates the Monday-Sunday split schedule based on training frequency, location, goal, and level.
 * Sunday is ALWAYS a Rest/Recovery day on 6-day plans.
 */
export function generateWeeklySplit(profile, completedExercisesByDay = {}) {
  const location = profile.workoutLocation === 'Home' ? 'home' : 'gym';
  const prescription = getWorkoutPrescription(profile.weightGoal, profile.experienceLevel);

  const makeRestDay = (day, shortDay) => ({
    day,
    shortDay,
    muscleGroup: 'Rest & Recovery',
    isRestDay: true,
    recoveryTips: RECOVERY_TIPS,
    exercises: [],
  });

  const makeWorkoutDay = (day, shortDay, muscleGroup, groups) => ({
    day,
    shortDay,
    muscleGroup,
    isRestDay: false,
    styleTag: prescription.styleTag,
    exercises: selectExercisesForGroups(
      groups,
      location,
      prescription,
      completedExercisesByDay[day] || []
    ),
  });

  // 2-3 Days: Full Body split (Mon, Wed, Fri)
  if (profile.trainingFrequency === '2-3 days') {
    return [
      makeWorkoutDay('Monday', 'Mon', 'Full Body A (Chest, Back, Legs)', ['Chest', 'Back', 'Legs', 'Core']),
      makeRestDay('Tuesday', 'Tue'),
      makeWorkoutDay('Wednesday', 'Wed', 'Full Body B (Shoulders, Legs, Arms)', ['Shoulders', 'Legs', 'Arms', 'Core']),
      makeRestDay('Thursday', 'Thu'),
      makeWorkoutDay('Friday', 'Fri', 'Full Body C (Back, Chest, Legs)', ['Back', 'Chest', 'Legs', 'Arms']),
      makeRestDay('Saturday', 'Sat'),
      makeRestDay('Sunday', 'Sun'),
    ];
  }

  // 4-5 Days: Push / Pull / Legs + Upper / Lower variant (Thu & Sun Rest)
  if (profile.trainingFrequency === '4-5 days') {
    return [
      makeWorkoutDay('Monday', 'Mon', 'Push (Chest, Shoulders, Triceps)', ['Chest', 'Shoulders', 'Arms', 'Core']),
      makeWorkoutDay('Tuesday', 'Tue', 'Pull (Back & Biceps)', ['Back', 'Arms', 'Core']),
      makeWorkoutDay('Wednesday', 'Wed', 'Legs & Core', ['Legs', 'Core']),
      makeRestDay('Thursday', 'Thu'),
      makeWorkoutDay('Friday', 'Fri', 'Upper Body (Chest, Back, Shoulders)', ['Chest', 'Back', 'Shoulders', 'Arms']),
      makeWorkoutDay('Saturday', 'Sat', 'Lower Body & Conditioning', ['Legs', 'Core']),
      makeRestDay('Sunday', 'Sun'),
    ];
  }

  // 6 Days: Push / Pull / Legs x 2 + explicit Sunday Rest/Recovery
  return [
    makeWorkoutDay('Monday', 'Mon', 'Push A (Chest & Shoulders)', ['Chest', 'Shoulders', 'Arms']),
    makeWorkoutDay('Tuesday', 'Tue', 'Pull A (Back & Biceps)', ['Back', 'Arms', 'Core']),
    makeWorkoutDay('Wednesday', 'Wed', 'Legs A (Quads, Hamstrings, Calves)', ['Legs', 'Core']),
    makeWorkoutDay('Thursday', 'Thu', 'Push B (Strength & Triceps)', ['Chest', 'Shoulders', 'Arms']),
    makeWorkoutDay('Friday', 'Fri', 'Pull B (Lats & Rear Chain)', ['Back', 'Arms', 'Core']),
    makeWorkoutDay('Saturday', 'Sat', 'Legs B & Core Finisher', ['Legs', 'Core']),
    makeRestDay('Sunday', 'Sun'),
  ];
}

/**
 * STRICT diet filtering:
 * - Vegetarian: ONLY 'veg'
 * - Non-Vegetarian: ONLY 'non-veg'
 * - Eggitarian: 'veg' + 'egg'
 * - Both: all items
 */
export function filterFoodsByDiet(foods, dietPreference) {
  switch (dietPreference) {
    case 'Vegetarian':
      return foods.filter((f) => f.dietType === 'veg');
    case 'Non-Vegetarian':
      return foods.filter((f) => f.dietType === 'non-veg');
    case 'Eggitarian':
      return foods.filter((f) => f.dietType === 'veg' || f.dietType === 'egg');
    case 'Both':
    default:
      return [...foods];
  }
}

/**
 * Step metrics conversion using average stride (0.76 m) and 0.04 kcal/step.
 */
export function calculateStepStats(steps) {
  const safeSteps = Math.max(0, Number(steps) || 0);
  const distanceKm = Number(((safeSteps * 0.76) / 1000).toFixed(2));
  const caloriesBurned = Math.round(safeSteps * 0.04);
  return { steps: safeSteps, distanceKm, caloriesBurned };
}
