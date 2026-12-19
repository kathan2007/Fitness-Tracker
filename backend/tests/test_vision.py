"""
Tests for Gemini vision endpoint (mocked).
"""
import io
import pytest
from unittest.mock import patch, MagicMock
from PIL import Image as PilImage
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def auth_client(db):
    user = User.objects.create_user(email="vision@gym.com", password="pass1234")
    client = APIClient()
    resp = client.post("/api/auth/login", {"email": "vision@gym.com", "password": "pass1234"}, format="json")
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {resp.data['access']}")
    return client


def _make_image_file(fmt="JPEG"):
    img = PilImage.new("RGB", (100, 100), color=(255, 0, 0))
    buf = io.BytesIO()
    img.save(buf, format=fmt)
    buf.seek(0)
    buf.name = "test.jpg"
    return buf


@pytest.mark.django_db
class TestFoodAnalyze:
    def test_requires_auth(self, api_client):
        resp = api_client.post("/api/food/analyze")
        assert resp.status_code == 401

    @patch("apps.fitness.views.analyze_food_image")
    def test_analyze_success(self, mock_analyze, auth_client):
        mock_analyze.return_value = {
            "name": "Apple",
            "weight_g": 182,
            "calories": 95,
            "protein": 0.5,
            "carbs": 25.0,
            "fats": 0.3,
            "fiber": 4.4,
            "confidence": 0.97,
            "items": [],
        }
        img_file = _make_image_file()
        resp = auth_client.post(
            "/api/food/analyze",
            {"image": img_file},
            format="multipart",
        )
        assert resp.status_code == 200
        assert resp.data["name"] == "Apple"
        assert "confidence" in resp.data

    @patch("apps.fitness.views.analyze_food_image")
    def test_no_food_returns_422(self, mock_analyze, auth_client):
        from apps.fitness.services.gemini_vision import FoodNotDetectedError
        mock_analyze.side_effect = FoodNotDetectedError("No food detected.")

        img_file = _make_image_file()
        resp = auth_client.post(
            "/api/food/analyze",
            {"image": img_file},
            format="multipart",
        )
        assert resp.status_code == 422
        assert resp.data["error"]["code"] == "no_food_detected"

    @patch("apps.fitness.views.analyze_food_image")
    def test_service_error_returns_503(self, mock_analyze, auth_client):
        from apps.fitness.services.gemini_vision import GeminiServiceError
        mock_analyze.side_effect = GeminiServiceError("RATE_LIMIT: retry later.")

        img_file = _make_image_file()
        resp = auth_client.post(
            "/api/food/analyze",
            {"image": img_file},
            format="multipart",
        )
        assert resp.status_code == 503

    def test_missing_image_returns_400(self, auth_client):
        resp = auth_client.post("/api/food/analyze", {}, format="multipart")
        assert resp.status_code == 400

    def test_invalid_content_type_rejected(self, auth_client):
        buf = io.BytesIO(b"not an image")
        buf.name = "file.txt"
        # Patch content_type manually via InMemoryUploadedFile trick
        from django.core.files.uploadedfile import InMemoryUploadedFile
        upload = InMemoryUploadedFile(buf, "image", "file.txt", "text/plain", len(buf.getvalue()), None)
        resp = auth_client.post("/api/food/analyze", {"image": upload}, format="multipart")
        assert resp.status_code == 400
