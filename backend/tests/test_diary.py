"""
Integration tests for diary endpoints — CRUD and totals recalculation.
"""
import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from django.utils import timezone

User = get_user_model()

PROFILE_DATA = {
    "age": 28,
    "gender": "male",
    "height_cm": 178,
    "weight_kg": 78,
    "activity_level": "moderate",
    "fitness_goal": "general",
    "diet_preference": "non_veg",
    "workout_level": "intermediate",
    "workout_split": "ppl",
    "days_per_week": 4,
}


@pytest.fixture
def auth_client(db):
    user = User.objects.create_user(email="diary@gym.com", password="pass1234")
    client = APIClient()
    resp = client.post("/api/auth/login", {"email": "diary@gym.com", "password": "pass1234"}, format="json")
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {resp.data['access']}")
    # Onboard to create profile
    client.post("/api/onboarding", PROFILE_DATA, format="json")
    return client, user


@pytest.mark.django_db
class TestDiary:
    def test_get_empty_diary(self, auth_client):
        client, _ = auth_client
        resp = client.get("/api/diary")
        assert resp.status_code == 200
        assert resp.data["items"] == []

    def test_add_food_item(self, auth_client):
        client, _ = auth_client
        resp = client.post("/api/diary", {
            "name": "Banana",
            "weight_g": 120,
            "calories": 107,
            "protein_g": 1.3,
            "carbs_g": 27.0,
            "fats_g": 0.4,
            "fiber_g": 3.1,
            "meal_type": "snack",
            "source": "manual",
        }, format="json")
        assert resp.status_code == 201
        assert resp.data["name"] == "Banana"

    def test_diary_totals_recalculated(self, auth_client):
        client, _ = auth_client
        client.post("/api/diary", {
            "name": "Egg",
            "weight_g": 50,
            "calories": 70,
            "protein_g": 6.0,
            "carbs_g": 0.5,
            "fats_g": 5.0,
            "fiber_g": 0.0,
            "meal_type": "breakfast",
            "source": "manual",
        }, format="json")
        diary_resp = client.get("/api/diary")
        assert diary_resp.data["log"]["calories_consumed"] == pytest.approx(70.0)

    def test_delete_food_item(self, auth_client):
        client, _ = auth_client
        add_resp = client.post("/api/diary", {
            "name": "Apple",
            "weight_g": 182,
            "calories": 95,
            "protein_g": 0.5,
            "carbs_g": 25.0,
            "fats_g": 0.3,
            "fiber_g": 4.4,
            "meal_type": "snack",
            "source": "manual",
        }, format="json")
        item_id = add_resp.data["id"]

        del_resp = client.delete(f"/api/diary/{item_id}")
        assert del_resp.status_code == 204

        diary_resp = client.get("/api/diary")
        assert diary_resp.data["log"]["calories_consumed"] == pytest.approx(0.0)

    def test_patch_food_item(self, auth_client):
        client, _ = auth_client
        add_resp = client.post("/api/diary", {
            "name": "Rice",
            "weight_g": 200,
            "calories": 260,
            "protein_g": 5.0,
            "carbs_g": 55.0,
            "fats_g": 1.0,
            "fiber_g": 1.0,
            "meal_type": "lunch",
            "source": "manual",
        }, format="json")
        item_id = add_resp.data["id"]

        patch_resp = client.patch(f"/api/diary/{item_id}", {"calories": 300}, format="json")
        assert patch_resp.status_code == 200
        assert patch_resp.data["calories"] == 300
