"""
Integration tests for auth endpoints (signup, login, refresh).
"""
import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def test_user(db):
    return User.objects.create_user(
        email="testuser@gym.com",
        full_name="Test User",
        password="securepass123",
    )


@pytest.mark.django_db
class TestSignup:
    def test_signup_success(self, api_client):
        resp = api_client.post("/api/auth/signup", {
            "email": "new@gym.com",
            "full_name": "New User",
            "password": "hunter2pass",
        }, format="json")
        assert resp.status_code == 201
        assert "user" in resp.data
        assert resp.data["user"]["email"] == "new@gym.com"

    def test_signup_duplicate_email(self, api_client, test_user):
        resp = api_client.post("/api/auth/signup", {
            "email": "testuser@gym.com",
            "password": "anotherpass",
        }, format="json")
        assert resp.status_code == 400
        assert "error" in resp.data

    def test_signup_missing_email(self, api_client):
        resp = api_client.post("/api/auth/signup", {"password": "pass1234"}, format="json")
        assert resp.status_code == 400


@pytest.mark.django_db
class TestLogin:
    def test_login_success(self, api_client, test_user):
        resp = api_client.post("/api/auth/login", {
            "email": "testuser@gym.com",
            "password": "securepass123",
        }, format="json")
        assert resp.status_code == 200
        assert "access" in resp.data
        assert "refresh" in resp.data
        assert "user" in resp.data

    def test_login_wrong_password(self, api_client, test_user):
        resp = api_client.post("/api/auth/login", {
            "email": "testuser@gym.com",
            "password": "wrong!",
        }, format="json")
        assert resp.status_code == 401

    def test_protected_endpoint_requires_token(self, api_client):
        resp = api_client.get("/api/dashboard/summary")
        assert resp.status_code == 401


@pytest.mark.django_db
class TestRefresh:
    def test_refresh_token(self, api_client, test_user):
        login_resp = api_client.post("/api/auth/login", {
            "email": "testuser@gym.com",
            "password": "securepass123",
        }, format="json")
        refresh_token = login_resp.data["refresh"]

        resp = api_client.post("/api/auth/refresh", {"refresh": refresh_token}, format="json")
        assert resp.status_code == 200
        assert "access" in resp.data
