import logging

from django.contrib.auth import authenticate
from drf_spectacular.utils import OpenApiResponse, extend_schema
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


logger = logging.getLogger("accounts.audit")


class LoginThrottle(AnonRateThrottle):
    scope = "login"


class LoginView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (LoginThrottle,)
    serializer_class = LoginSerializer

    @extend_schema(
        summary="Log in and obtain JWT tokens",
        description="Public endpoint. Returns access and refresh tokens for an active user.",
        responses={
            200: OpenApiResponse(response=None, description="JWT access and refresh tokens."),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            429: OpenApiResponse(description="throttled."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        username = serializer.validated_data["username"]
        password = serializer.validated_data["password"]
        user = authenticate(request=request, username=username, password=password)
        if user is None or not user.is_active:
            logger.warning(
                "login_failure event=login_failure username=%s",
                username,
            )
            return Response(
                {
                    "code": "not_authenticated",
                    "message": "Invalid username or password.",
                    "details": {},
                },
                status=401,
            )

        refresh = RefreshToken.for_user(user)
        logger.info(
            "login_success event=login_success user_id=%s username=%s role=%s",
            user.id,
            user.username,
            user.role,
        )
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=200,
        )


class RefreshView(TokenRefreshView):
    permission_classes = (AllowAny,)

    @extend_schema(
        summary="Refresh an access token",
        description="Public endpoint. Submits a valid refresh token and returns a new access token.",
        responses={
            200: OpenApiResponse(description="Refreshed JWT access token."),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            429: OpenApiResponse(description="throttled."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class LogoutView(APIView):
    permission_classes = (IsActiveUser,)
    serializer_class = LogoutSerializer

    @extend_schema(
        summary="Logout and blacklist a refresh token",
        description="Permissions: authenticated active user.",
        responses={
            200: OpenApiResponse(description="Refresh token blacklisted."),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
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

    @extend_schema(
        summary="Get the current user",
        description="Permissions: authenticated active user.",
        responses={
            200: UserSerializer,
            401: OpenApiResponse(description="not_authenticated."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request):
        return Response(UserSerializer(request.user).data, status=200)


class ChangePasswordView(APIView):
    permission_classes = (IsActiveUser,)
    serializer_class = ChangePasswordSerializer

    @extend_schema(
        summary="Change the current user's password",
        description="Permissions: authenticated active user.",
        responses={
            200: OpenApiResponse(description="Password changed."),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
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

    @extend_schema(
        summary="List users",
        description="Permissions: admin only.",
        responses={
            200: OpenApiResponse(response=UserSerializer(many=True)),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @extend_schema(
        summary="Retrieve a user",
        description="Permissions: admin only.",
        responses={
            200: UserSerializer,
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

    @extend_schema(
        summary="Create a user",
        description="Permissions: admin only.",
        responses={
            201: UserSerializer,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    @extend_schema(
        summary="Update a user",
        description="Permissions: admin only. This PATCH endpoint can deactivate or change role, subject to last-admin safeguards.",
        responses={
            200: UserSerializer,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            409: OpenApiResponse(description="invalid_status_transition."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def partial_update(self, request, *args, **kwargs):
        return super().partial_update(request, *args, **kwargs)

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
