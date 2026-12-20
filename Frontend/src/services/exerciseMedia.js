const BASE_URL = 'https://oss.exercisedb.dev/api/v1';
const SEARCH_PARAM = 'search';
const CACHE_PREFIX = 'exdb:';
const MAX_CONCURRENT = 2;
const RETRY_DELAY_MS = 1500;

export const NAME_MAP = {
  'Barbell Bench Press': 'barbell bench press',
  'Incline Dumbbell Press': 'incline dumbbell press',
  'Incline Machine Chest Press': 'leverage chest press',
  'Decline Barbell Press': 'barbell decline bench press',
  'Cable Chest Fly': 'cable fly',
  'Dumbbell Chest Fly': 'dumbbell fly',
  'Dumbbell Floor Fly': 'dumbbell fly',
  'Dumbbell Floor Press': 'dumbbell floor press',
  'Machine Chest Press': 'chest press',
  'Pec Deck Machine': 'pec deck',
  'Pec Deck Machine Fly': 'pec deck',
  'Push-Up': 'push-up',
  'Standard Push-Ups': 'push-up',
  'Decline Feet-Elevated Push-Up': 'decline push-up',
  'Dips (Chest Focus)': 'chest dip',
  'Pull-Up': 'pull-up',
  'Assisted / Weighted Pull-Up': 'pull-up',
  'Doorframe Pull-Ups': 'pull-up',
  'Lat Pulldown': 'lat pulldown',
  'Wide-Grip Lat Pulldown': 'wide grip lat pulldown',
  'Seated Cable Row': 'seated cable row',
  'Barbell Deadlift': 'barbell deadlift',
  'Conventional Barbell Deadlift': 'barbell deadlift',
  'Bent-Over Barbell Row': 'barbell bent over row',
  'Chest-Supported T-Bar Row': 't-bar row',
  'Dumbbell Row': 'dumbbell bent over row',
  'One-Arm Dumbbell Row': 'dumbbell one arm row',
  'Two-Arm Bent Dumbbell Row': 'dumbbell bent over row',
  'T-Bar Row': 't-bar row',
  'Face Pull': 'cable face pull',
  'Straight-Arm Pulldown': 'cable straight arm pulldown',
  'Machine Row': 'seated row',
  'Hyperextension': 'hyperextension',
  'Overhead Press': 'barbell overhead press',
  'Barbell Overhead Press': 'barbell overhead press',
  'Seated Dumbbell Shoulder Press': 'dumbbell shoulder press',
  'Machine Shoulder Press': 'leverage shoulder press',
  'Pike Shoulder Push-Up': 'pike push-up',
  'Dumbbell Lateral Raise': 'dumbbell lateral raise',
  'Cable Lateral Raise': 'cable lateral raise',
  'Front Raise': 'dumbbell front raise',
  'Rear Delt Fly': 'dumbbell rear delt fly',
  'Arnold Press': 'dumbbell arnold press',
  'Upright Row': 'barbell upright row',
  'Barbell Curl': 'barbell curl',
  'EZ-Bar Bicep Curl': 'ez barbell curl',
  'Dumbbell Curl': 'dumbbell biceps curl',
  'Alternating Dumbbell Curl': 'dumbbell alternate biceps curl',
  'Hammer Curl': 'dumbbell hammer curl',
  'Dumbbell Hammer Curl': 'dumbbell hammer curl',
  'Preacher Curl': 'preacher curl',
  'Incline Dumbbell Curl': 'dumbbell incline curl',
  'Cable Curl': 'cable curl',
  'Concentration Curl': 'dumbbell concentration curl',
  'Skull Crushers': 'barbell lying triceps extension',
  'Tricep Pushdown (Cable)': 'cable pushdown',
  'Rope Tricep Pushdown': 'cable rope pushdown',
  'Overhead Tricep Extension': 'dumbbell overhead triceps extension',
  'Dumbbell Overhead Tricep Extension': 'dumbbell overhead triceps extension',
  'Dips (Tricep Focus)': 'triceps dip',
  'Weighted Tricep Dip': 'triceps dip',
  'Diamond Tricep Push-Up': 'diamond push-up',
  'Close-Grip Bench Press': 'close grip bench press',
  'Rope Pushdown': 'cable rope pushdown',
  'Single-Arm Cable Extension': 'cable one arm tricep extension',
  'Barbell Squat': 'barbell squat',
  'Barbell Back Squat': 'barbell squat',
  'Leg Press': 'sled 45 leg press',
  '45° Leg Press Machine': 'sled 45 leg press',
  'Romanian Deadlift': 'barbell romanian deadlift',
  'Barbell Romanian Deadlift': 'barbell romanian deadlift',
  'Dumbbell Romanian Deadlift': 'dumbbell romanian deadlift',
  'Leg Extension': 'lever leg extension',
  'Leg Curl': 'lever lying leg curl',
  'Walking Lunges': 'dumbbell lunge',
  'Reverse Dumbbell Lunge': 'dumbbell lunge',
  'Goblet Squat': 'dumbbell goblet squat',
  'Dumbbell Goblet Squat': 'dumbbell goblet squat',
  'Hack Squat': 'sled hack squat',
  'Sumo Squat': 'barbell sumo squat',
  'Bulgarian Split Squat': 'dumbbell split squat',
  'Box Squat': 'barbell box squat',
  'Front Squat': 'barbell front squat',
  'Hip Thrust': 'barbell hip thrust',
  'Barbell Hip Thrust': 'barbell hip thrust',
  'Cable Kickback': 'cable glute kickback',
  'Glute Bridge': 'glute bridge',
  'Donkey Kicks': 'donkey kicks',
  'Plank': 'plank',
  'Forearm RKC Plank': 'plank',
  'Crunches': 'crunch',
  'Weighted / Bodyweight Crunch': 'crunch',
  'Russian Twist': 'russian twist',
  'Hanging Leg Raise': 'hanging leg raise',
  'Ab Wheel Rollout': 'ab wheel',
  'Cable Crunch': 'cable crunch',
  'Dead Bug': 'dead bug',
  'Mountain Climbers': 'mountain climber',
  'Standing Calf Raise': 'standing calf raise',
  'Seated Calf Raise': 'seated calf raise',
  'Wrist Curl': 'dumbbell wrist curl',
  'Reverse Wrist Curl': 'dumbbell reverse wrist curl',
  'Burpees': 'burpee',
  'Kettlebell Swing': 'kettlebell swing',
  'Power Clean': 'barbell power clean',
  'Thruster': 'barbell thruster',
  'Bear Crawl': 'bear crawl',
  'Treadmill Run': 'run',
  'Stationary Bike': 'stationary bike',
  'Jump Rope': 'jump rope',
  'Rowing Machine': 'rowing',
  'Box Jump': 'box jump',
};

const inFlight = new Map();
let activeCount = 0;
const waitQueue = [];

function enqueue(fn) {
  return new Promise((resolve, reject) => {
    const run = async () => {
      activeCount += 1;
      try {
        resolve(await fn());
      } catch (err) {
        reject(err);
      } finally {
        activeCount -= 1;
        if (waitQueue.length > 0) {
          const next = waitQueue.shift();
          next();
        }
      }
    };

    if (activeCount < MAX_CONCURRENT) {
      run();
    } else {
      waitQueue.push(run);
    }
  });
}

function readCache(name) {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${name}`);
    if (!raw) return undefined;
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function writeCache(name, value) {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${name}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function pickBestMatch(items, term) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const normalized = term.toLowerCase().trim();
  const exact = items.find((item) => String(item.name || '').toLowerCase().trim() === normalized);
  if (exact) return exact;
  const partial = items.find((item) => String(item.name || '').toLowerCase().includes(normalized));
  return partial || items[0];
}

async function fetchWithRetry(url) {
  const res = await fetch(url);
  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
    return fetch(url);
  }
  return res;
}

export async function getExerciseGif(name) {
  const cleanName = String(name || '').trim();
  if (!cleanName) return null;

  const cached = readCache(cleanName);
  if (cached !== undefined) {
    return cached?.gifUrl || null;
  }

  if (inFlight.has(cleanName)) {
    return inFlight.get(cleanName);
  }

  const term = NAME_MAP[cleanName] || cleanName.toLowerCase();
  const url = `${BASE_URL}/exercises/search?${SEARCH_PARAM}=${encodeURIComponent(term)}`;

  const promise = enqueue(async () => {
    try {
      const res = await fetchWithRetry(url);
      if (!res.ok) return null;

      const json = await res.json();
      const items = Array.isArray(json?.data) ? json.data : [];
      const match = pickBestMatch(items, term);

      if (match?.gifUrl) {
        writeCache(cleanName, {
          exerciseId: match.exerciseId || null,
          gifUrl: match.gifUrl,
        });
        return match.gifUrl;
      }

      writeCache(cleanName, { exerciseId: null, gifUrl: null });
      return null;
    } catch (err) {
      if (err instanceof TypeError) {
        console.error('ExerciseDB blocked by CORS');
      }
      return null;
    } finally {
      inFlight.delete(cleanName);
    }
  });

  inFlight.set(cleanName, promise);
  return promise;
}
