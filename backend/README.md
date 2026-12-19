# GYM Fitness Backend

AI-powered fitness and diet tracking API — Django 5 + DRF + PostgreSQL + Gemini 2.5 Flash.

---

## Quick Start with Docker

```bash
# 1. Clone / navigate to the backend directory
cd backend

# 2. Copy environment file and fill in your secrets
cp .env.example .env
# Edit .env — set SECRET_KEY and GEMINI_API_KEY at minimum

# 3. Start everything (runs migrations + seeds exercises automatically)
docker compose up --build

# API is now available at http://localhost:8000/api/
# OpenAPI docs: http://localhost:8000/api/docs/
# Django Admin: http://localhost:8000/admin/
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `SECRET_KEY` | — | **Required.** Django secret key |
| `DEBUG` | `False` | `True` for development |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1` | Comma-separated allowed hosts |
| `DB_NAME` | `gymdb` | PostgreSQL database name |
| `DB_USER` | `gymuser` | PostgreSQL username |
| `DB_PASSWORD` | `gympassword` | PostgreSQL password |
| `DB_HOST` | `localhost` | Database host |
| `DB_PORT` | `5432` | Database port |
| `GEMINI_API_KEY` | — | **Required for AI.** Google Gemini API key |
| `GEMINI_MOCK` | `false` | `true` = return fixed mock response (for frontend dev) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,...` | Vite dev server origin |
| `ACCESS_TOKEN_LIFETIME_MINUTES` | `60` | JWT access token TTL |
| `REFRESH_TOKEN_LIFETIME_DAYS` | `7` | JWT refresh token TTL |
| `STEPS_KCAL_PER_STEP` | `0.04` | Calories burned per step |

---

## Local Setup (without Docker)

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set env vars (copy and edit)
cp .env.example .env

# Apply migrations
python manage.py migrate

# Seed exercise library (~80 exercises)
python manage.py seed_exercises

# Create admin user (optional)
python manage.py createsuperuser

# Run development server
python manage.py runserver
```

---

## Migrations

```bash
# Create new migrations after model changes
python manage.py makemigrations

# Apply migrations
python manage.py migrate

# Show migration status
python manage.py showmigrations
```

---

## Seeding Exercises

The exercise library is seeded from `apps/fitness/data/exercise_library.json`.
The command is idempotent (safe to run multiple times).

```bash
python manage.py seed_exercises
```

---

## Running Tests

```bash
# All tests
pytest

# With coverage
pip install pytest-cov
pytest --cov=apps --cov-report=term-missing

# Specific test file
pytest tests/test_nutrition.py -v

# Specific test class
pytest tests/test_diary.py::TestDiary -v
```

Test categories:
- `test_nutrition.py` — Pure BMR / TDEE / macro calculations (no DB)
- `test_steps.py` — Step service sanity checks (no DB)
- `test_auth.py` — Signup / login / refresh flows
- `test_vision.py` — Vision endpoint with mocked Gemini
- `test_diary.py` — Diary CRUD + totals recalculation
- `test_workout_generator.py` — Generator: Sunday rule, day counts, levels

---

## Testing the Vision Endpoint with curl

```bash
# Make sure server is running and you have an access token
TOKEN=$(curl -s -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@gym.com","password":"yourpassword"}' | python -c "import sys,json; print(json.load(sys.stdin)['access'])")

# Analyze a food image
curl -X POST http://localhost:8000/api/food/analyze \
  -H "Authorization: Bearer $TOKEN" \
  -F "image=@/path/to/your/food.jpg"

# Mock mode (no Gemini key required)
GEMINI_MOCK=true python manage.py runserver
curl -X POST http://localhost:8000/api/food/analyze \
  -H "Authorization: Bearer $TOKEN" \
  -F "image=@/path/to/any_image.jpg"
```

---

## Project Structure

```
backend/
├── config/
│   ├── settings/
│   │   ├── base.py          # Core settings + all integrations
│   │   ├── dev.py           # Development overrides
│   │   └── prod.py          # Production security settings
│   ├── urls.py              # Root URL config
│   └── wsgi.py
├── apps/
│   ├── accounts/            # Custom User model + JWT auth
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   └── fitness/             # All fitness domain logic
│       ├── models.py        # UserProfile, DailyFitnessLog, FoodItem, etc.
│       ├── serializers.py   # All DRF serializers
│       ├── views.py         # All API views
│       ├── urls.py          # Fitness URL routes
│       ├── admin.py
│       ├── exceptions.py    # Custom error handler → { "error": {...} }
│       ├── utils.py         # Shared helpers (daily log, totals recalc)
│       ├── data/
│       │   └── exercise_library.json
│       ├── management/commands/
│       │   └── seed_exercises.py
│       └── services/
│           ├── nutrition.py        # BMR, TDEE, macros (pure functions)
│           ├── workout_generator.py # Deterministic plan generator
│           ├── gemini_vision.py    # Gemini 2.5 Flash food analysis
│           └── steps.py           # Step calorie + sanity validation
├── tests/
│   ├── test_nutrition.py
│   ├── test_steps.py
│   ├── test_auth.py
│   ├── test_vision.py
│   ├── test_diary.py
│   └── test_workout_generator.py
├── docs/
│   ├── api-contract.md
│   └── step-counter-pwa.md
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
├── .env.example
├── pytest.ini
└── manage.py
```

---

## API Overview

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | Public | Register |
| POST | `/api/auth/login` | Public | Login → JWT |
| POST | `/api/auth/refresh` | Public | Refresh access token |
| POST | `/api/onboarding` | 🔒 | Save profile + generate plan |
| GET | `/api/dashboard/summary` | 🔒 | Today's snapshot |
| GET | `/api/workouts` | 🔒 | Full week plan |
| PUT | `/api/workouts/{weekday}` | 🔒 | Edit a day's exercises |
| POST | `/api/workouts/{weekday}/complete` | 🔒 | Toggle exercise completion |
| POST | `/api/workouts/regenerate` | 🔒 | Rebuild plan from preferences |
| GET | `/api/exercises` | 🔒 | Exercise library (filterable) |
| POST | `/api/food/analyze` | 🔒 | AI food vision (Gemini) |
| GET | `/api/diary` | 🔒 | Food diary for a date |
| POST | `/api/diary` | 🔒 | Add food item |
| PATCH | `/api/diary/{id}` | 🔒 | Edit food item |
| DELETE | `/api/diary/{id}` | 🔒 | Remove food item |
| POST | `/api/hydration` | 🔒 | Log water glasses |
| POST | `/api/steps/sync` | 🔒 | Sync step count |
| GET | `/api/analytics/weekly` | 🔒 | 7-day summary |

Full contract with examples: [`docs/api-contract.md`](docs/api-contract.md)
OpenAPI / Swagger UI (live): [`http://localhost:8000/api/docs/`](http://localhost:8000/api/docs/)

---

## Security

- No hardcoded secrets — all from environment variables.
- JWT via `djangorestframework-simplejwt` with refresh rotation.
- Object-level permissions on all queries — users only see their own data.
- Vision endpoint rate-limited to **20 requests/hour** per user.
- File uploads validated: type (JPEG/PNG/WebP) and size (≤5 MB).
- `GEMINI_API_KEY` is never logged.
- Multi-step writes wrapped in `transaction.atomic`.
- `select_related` / `prefetch_related` on relational queries to prevent N+1.
