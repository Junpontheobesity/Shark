from django.contrib.auth import authenticate
from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from core.permissions import IsActiveUser, IsAdmin

from .models import User
from .serializers import (
    ChangePasswordSerializer,
    CreateUserSerializer,
    LoginSerializer,
    LogoutSerializer,
    RefreshSerializer,
    UpdateUserSerializer,
    UserSerializer,
)
from .services import update_user


class LoginThrottle(AnonRateThrottle):
    scope = "login"


class LoginView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (LoginThrottle,)
    serializer_class = LoginSerializer

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        username = serializer.validated_data["username"]
        password = serializer.validated_data["password"]
        user = authenticate(request=request, username=username, password=password)
        if user is None or not user.is_active:
            return Response(
                {
                    "code": "not_authenticated",
                    "message": "Invalid username or password.",
                    "details": {},
                },
                status=401,
            )

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=200,
        )


class RefreshView(TokenRefreshView):
    permission_classes = (AllowAny,)


class LogoutView(APIView):
    permission_classes = (IsActiveUser,)
    serializer_class = LogoutSerializer

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        refresh_token = serializer.validated_data["refresh"]

        try:
            RefreshToken(refresh_token).blacklist()
        except TokenError as exc:
            return Response(
                {
                    "code": "not_authenticated",
                    "message": "The refresh token is invalid or expired.",
                    "details": {"refresh": [str(exc)]},
                },
                status=401,
            )

        return Response(
            {
                "code": "ok",
                "message": "Logged out.",
                "details": {},
            },
            status=200,
        )


class MeView(APIView):
    permission_classes = (IsActiveUser,)
    serializer_class = UserSerializer

    def get(self, request):
        return Response(UserSerializer(request.user).data, status=200)


class ChangePasswordView(APIView):
    permission_classes = (IsActiveUser,)
    serializer_class = ChangePasswordSerializer

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {
                "code": "ok",
                "message": "Password changed.",
                "details": {},
            },
            status=200,
        )


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by("id")
    permission_classes = (IsAdmin,)
    http_method_names = ("get", "post", "patch", "head", "options")

    def get_serializer_class(self):
        if self.action == "create":
            return CreateUserSerializer
        if self.action in ("update", "partial_update"):
            return UpdateUserSerializer
        return UserSerializer

    def perform_update(self, serializer):
        return update_user(
            target=self.get_object(),
            actor=self.request.user,
            validated_data=serializer.validated_data,
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated = self.perform_update(serializer)
        return Response(UserSerializer(updated).data, status=200)
