"""
Gemini 2.5 Flash food-vision service.

- Accepts a PIL Image (already validated / resized by the view).
- Returns a structured nutrition dict.
- Mock mode for frontend development.
- Error handling: non-food → 422, malformed JSON → one retry → graceful 503,
  timeout/rate-limit → 503 with retry hint.
- Never logs the API key.
"""
from __future__ import annotations

import json
import logging
from io import BytesIO
from typing import Any

from django.conf import settings
from PIL import Image

logger = logging.getLogger(__name__)

# ── Mock response ─────────────────────────────────────────────────────────────

MOCK_RESPONSE = {
    "name": "Grilled Chicken with Rice",
    "weight_g": 350,
    "calories": 520,
    "protein": 42.0,
    "carbs": 48.0,
    "fats": 12.0,
    "fiber": 3.0,
    "confidence": 0.95,
    "items": [
        {
            "name": "Grilled Chicken Breast",
            "weight_g": 180,
            "calories": 297,
            "protein": 35.0,
            "carbs": 0.0,
            "fats": 6.5,
            "fiber": 0.0,
        },
        {
            "name": "Steamed White Rice",
            "weight_g": 170,
            "calories": 223,
            "protein": 7.0,
            "carbs": 48.0,
            "fats": 0.5,
            "fiber": 0.5,
        },
    ],
}

# ── Response schema for structured output ──────────────────────────────────────

FOOD_ITEM_SCHEMA = {
    "type": "object",
    "properties": {
        "name": {"type": "string"},
        "weight_g": {"type": "number"},
        "calories": {"type": "number"},
        "protein": {"type": "number"},
        "carbs": {"type": "number"},
        "fats": {"type": "number"},
        "fiber": {"type": "number"},
    },
    "required": ["name", "weight_g", "calories", "protein", "carbs", "fats", "fiber"],
}

RESPONSE_SCHEMA = {
    "type": "object",
    "properties": {
        "name": {"type": "string"},
        "weight_g": {"type": "number"},
        "calories": {"type": "number"},
        "protein": {"type": "number"},
        "carbs": {"type": "number"},
        "fats": {"type": "number"},
        "fiber": {"type": "number"},
        "confidence": {"type": "number"},
        "items": {"type": "array", "items": FOOD_ITEM_SCHEMA},
    },
    "required": ["name", "weight_g", "calories", "protein", "carbs", "fats", "fiber", "confidence", "items"],
}

SYSTEM_PROMPT = """You are a professional nutritionist and food recognition AI.
Analyze the food in the provided image and respond with ONLY a JSON object.

Rules:
1. Identify all visible food items.
2. Estimate total weight in grams (g).
3. Provide per-100g or realistic portion nutritional data.
4. If NO food is visible, set "confidence" to 0.0 and "name" to "NO_FOOD_DETECTED".
5. Clamp values: calories 0-5000, protein/carbs/fats 0-500, fiber 0-100, weight_g 1-5000.
6. Confidence: 0.0-1.0 reflecting how clearly food is identifiable.

Return ONLY valid JSON matching the schema. No markdown, no explanation."""

# ── Value clamping ────────────────────────────────────────────────────────────

def _clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))


def _clamp_result(data: dict) -> dict:
    data["weight_g"] = _clamp(data.get("weight_g", 0), 1, 5000)
    data["calories"] = _clamp(data.get("calories", 0), 0, 5000)
    data["protein"] = _clamp(data.get("protein", 0), 0, 500)
    data["carbs"] = _clamp(data.get("carbs", 0), 0, 500)
    data["fats"] = _clamp(data.get("fats", 0), 0, 500)
    data["fiber"] = _clamp(data.get("fiber", 0), 0, 100)
    data["confidence"] = _clamp(data.get("confidence", 0.5), 0.0, 1.0)

    for item in data.get("items", []):
        item["weight_g"] = _clamp(item.get("weight_g", 0), 0, 5000)
        item["calories"] = _clamp(item.get("calories", 0), 0, 5000)
        item["protein"] = _clamp(item.get("protein", 0), 0, 500)
        item["carbs"] = _clamp(item.get("carbs", 0), 0, 500)
        item["fats"] = _clamp(item.get("fats", 0), 0, 500)
        item["fiber"] = _clamp(item.get("fiber", 0), 0, 100)
    return data


# ── Gemini call ───────────────────────────────────────────────────────────────

def _call_gemini(image: Image.Image) -> dict[str, Any]:
    """Low-level Gemini API call. Returns parsed dict or raises."""
    try:
        from google import genai
        from google.genai import types
    except ImportError as exc:
        raise RuntimeError("google-genai package is not installed.") from exc

    api_key = settings.GEMINI_API_KEY
    if not api_key:
        raise ValueError("GEMINI_API_KEY is not configured.")

    client = genai.Client(api_key=api_key)

    # Convert PIL image to bytes
    buf = BytesIO()
    image.save(buf, format="JPEG", quality=85)
    image_bytes = buf.getvalue()

    def attempt() -> dict:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"),
                types.Part.from_text(text=SYSTEM_PROMPT),
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=RESPONSE_SCHEMA,
                temperature=0.1,
            ),
        )
        raw = response.text
        return json.loads(raw)

    try:
        return attempt()
    except json.JSONDecodeError:
        logger.warning("Gemini returned malformed JSON; retrying once.")
        try:
            return attempt()
        except json.JSONDecodeError as exc:
            raise RuntimeError("Gemini returned invalid JSON after retry.") from exc
    except Exception as exc:
        err_str = str(exc)
        # Don't log the API key
        if "RESOURCE_EXHAUSTED" in err_str or "429" in err_str:
            raise RuntimeError("RATE_LIMIT: Gemini API rate limit reached. Please retry later.")
        if "DEADLINE_EXCEEDED" in err_str or "timeout" in err_str.lower():
            raise RuntimeError("TIMEOUT: Gemini API timed out. Please retry later.")
        raise RuntimeError(f"Gemini API error: {type(exc).__name__}") from exc


# ── Public entry point ────────────────────────────────────────────────────────

class FoodNotDetectedError(Exception):
    """Raised when Gemini cannot identify food in the image."""


class GeminiServiceError(Exception):
    """Raised for transient API errors (timeout, rate-limit)."""


def analyze_food_image(image: Image.Image) -> dict[str, Any]:
    """
    Analyze a PIL Image and return structured nutrition data.
    Raises FoodNotDetectedError, GeminiServiceError, or RuntimeError.
    """
    if settings.GEMINI_MOCK:
        logger.debug("GEMINI_MOCK=true — returning mock food response.")
        return MOCK_RESPONSE

    try:
        result = _call_gemini(image)
    except RuntimeError as exc:
        msg = str(exc)
        if "RATE_LIMIT" in msg or "TIMEOUT" in msg:
            raise GeminiServiceError(msg) from exc
        raise

    if result.get("name") == "NO_FOOD_DETECTED" or result.get("confidence", 1.0) == 0.0:
        raise FoodNotDetectedError("No food was detected in the provided image.")

    return _clamp_result(result)
