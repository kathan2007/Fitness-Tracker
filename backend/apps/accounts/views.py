from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from drf_spectacular.utils import extend_schema, OpenApiResponse

from .serializers import SignupSerializer, UserSerializer, CustomTokenObtainPairSerializer


@extend_schema(tags=["auth"])
class SignupView(generics.CreateAPIView):
    """POST /api/auth/signup — register a new user."""

    serializer_class = SignupSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "message": "Account created successfully.",
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "has_profile": False,
            },
            status=status.HTTP_201_CREATED,
        )


@extend_schema(tags=["auth"])
class LoginView(TokenObtainPairView):
    """POST /api/auth/login — returns access + refresh tokens plus user info."""

    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [AllowAny]


@extend_schema(tags=["auth"])
class RefreshView(TokenRefreshView):
    """POST /api/auth/refresh — rotate refresh token and get new access token."""

    permission_classes = [AllowAny]
