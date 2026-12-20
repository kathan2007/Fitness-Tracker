"""
WorkoutX Exercise GIF API integration.
Never logs API keys; reads WORKOUTX_API_KEY from Django settings.
"""
from __future__ import annotations

import logging
from typing import Optional, Tuple
from urllib.parse import quote

import requests
from django.conf import settings

logger = logging.getLogger(__name__)

WORKOUTX_BASE_URL = "https://api.workoutxapp.com/v1"


def _headers() -> dict[str, str]:
    api_key = getattr(settings, "WORKOUTX_API_KEY", "") or ""
    return {"X-WorkoutX-Key": api_key} if api_key else {}


def fetch_exercise_gif_url(exercise_name: str) -> Optional[str]:
    """Query WorkoutX v1 exercises endpoint and return the first matching gifUrl."""
    api_key = getattr(settings, "WORKOUTX_API_KEY", "") or ""
    if not api_key or not exercise_name:
        return None

    # Try full name first, then simplified fallback (first 2 words)
    queries = [exercise_name.strip()]
    words = exercise_name.strip().split()
    if len(words) > 2:
        queries.append(" ".join(words[-2:]))

    for q in queries:
        try:
            resp = requests.get(
                f"{WORKOUTX_BASE_URL}/exercises?search={quote(q)}&limit=1",
                headers=_headers(),
                timeout=6,
            )
            if resp.status_code != 200:
                continue
            payload = resp.json()
            items = payload if isinstance(payload, list) else payload.get("data", payload.get("exercises", []))
            if items and isinstance(items, list):
                gif_url = items[0].get("gifUrl") or items[0].get("gif_url")
                if gif_url:
                    return gif_url
        except Exception as exc:
            logger.warning("WorkoutX lookup failed for %r: %s", q, type(exc).__name__)
    return None


def fetch_exercise_gif_bytes(gif_url: str) -> Optional[Tuple[bytes, str]]:
    """Download GIF bytes from WorkoutX (including X-WorkoutX-Key header)."""
    if not gif_url:
        return None
    try:
        resp = requests.get(gif_url, headers=_headers(), timeout=10)
        if resp.status_code == 200 and resp.content:
            content_type = resp.headers.get("Content-Type", "image/gif")
            return resp.content, content_type
    except Exception as exc:
        logger.warning("WorkoutX GIF fetch failed: %s", type(exc).__name__)
    return None
