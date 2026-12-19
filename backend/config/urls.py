"""
Root URL configuration.
All API paths are prefixed with /api/.
OpenAPI schema served at /api/docs/.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)

urlpatterns = [
    path("admin/", admin.site.urls),
    # OpenAPI schema + UI
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    # App routers
    path("api/", include("apps.accounts.urls")),
    path("api/", include("apps.fitness.urls")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
