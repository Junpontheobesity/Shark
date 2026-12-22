from django.contrib.auth.models import AnonymousUser
from django.test import SimpleTestCase
from django.test import RequestFactory
from rest_framework.exceptions import (
    AuthenticationFailed,
    MethodNotAllowed,
    NotAcceptable,
    NotAuthenticated,
    NotFound,
    PermissionDenied,
    Throttled,
    UnsupportedMediaType,
    ValidationError,
)
from rest_framework.request import Request
from rest_framework.test import APIRequestFactory

from apps.accounts.models import User
from core.exceptions import (
    DuplicateSerial,
    IdempotencyConflict,
    InsufficientStock,
    InvalidStatusTransition,
    OverReceipt,
    custom_exception_handler,
)
from core.permissions import IsActiveUser, IsAdmin


class PermissionTests(SimpleTestCase):
    def setUp(self):
        self.factory = APIRequestFactory()

    def request_for(self, user):
        django_request = self.factory.get("/api/v1/test/")
        request = Request(django_request)
        request.user = user
        return request

    def test_active_admin_is_allowed_by_is_admin(self):
        user = User(username="admin", full_name="Admin", role=User.Role.ADMIN, is_active=True)

        self.assertTrue(IsAdmin().has_permission(self.request_for(user), None))

    def test_active_storekeeper_is_denied_by_is_admin(self):
        user = User(
            username="keeper",
            full_name="Keeper",
            role=User.Role.STOREKEEPER,
            is_active=True,
        )

        self.assertFalse(IsAdmin().has_permission(self.request_for(user), None))

    def test_inactive_user_is_denied_by_is_active_user(self):
        user = User(username="inactive", full_name="Inactive", role=User.Role.ADMIN, is_active=False)

        self.assertFalse(IsActiveUser().has_permission(self.request_for(user), None))

    def test_anonymous_user_is_denied_by_is_active_user(self):
        self.assertFalse(
            IsActiveUser().has_permission(self.request_for(AnonymousUser()), None)
        )

    def test_active_admin_and_storekeeper_are_allowed_by_is_active_user(self):
        for role in (User.Role.ADMIN, User.Role.STOREKEEPER):
            user = User(username=f"user-{role}", full_name="User", role=role, is_active=True)
            self.assertTrue(IsActiveUser().has_permission(self.request_for(user), None))


class ExceptionHandlerTests(SimpleTestCase):
    def assert_error(self, exception, status_code, code):
        response = custom_exception_handler(exception, {})

        self.assertEqual(response.status_code, status_code)
        self.assertEqual(response.data["code"], code)
        self.assertIn("message", response.data)
        self.assertIn("details", response.data)

    def test_validation_error(self):
        self.assert_error(ValidationError({"password": ["Required"]}), 400, "validation_error")

    def test_not_authenticated(self):
        self.assert_error(NotAuthenticated(), 401, "not_authenticated")

    def test_authentication_failed(self):
        self.assert_error(AuthenticationFailed(), 401, "not_authenticated")

    def test_permission_denied(self):
        self.assert_error(PermissionDenied(), 403, "permission_denied")

    def test_not_found(self):
        self.assert_error(NotFound(), 404, "not_found")

    def test_throttled(self):
        self.assert_error(Throttled(), 429, "throttled")

    def test_throttled_preserves_retry_after_header(self):
        response = custom_exception_handler(Throttled(wait=42.2), {})

        self.assertEqual(response.status_code, 429)
        self.assertEqual(response.data["code"], "throttled")
        self.assertEqual(response["Retry-After"], "43")

    def test_method_not_allowed_not_acceptable_and_unsupported_media_type(self):
        with self.assertNoLogs("core.exceptions", level="ERROR"):
            self.assert_error(
                MethodNotAllowed("DELETE"),
                405,
                "method_not_allowed",
            )
            self.assert_error(
                NotAcceptable(),
                406,
                "not_acceptable",
            )
            self.assert_error(
                UnsupportedMediaType("text/plain"),
                415,
                "unsupported_media_type",
            )

    def test_invalid_status_transition(self):
        self.assert_error(
            InvalidStatusTransition(
                current_status="ORDERED",
                requested_action="mark-ordered",
            ),
            409,
            "invalid_status_transition",
        )

    def test_insufficient_stock(self):
        self.assert_error(InsufficientStock(), 409, "insufficient_stock")

    def test_over_receipt(self):
        self.assert_error(OverReceipt(), 409, "over_receipt")

    def test_duplicate_serial(self):
        self.assert_error(DuplicateSerial(), 409, "duplicate_serial")

    def test_idempotency_conflict(self):
        self.assert_error(IdempotencyConflict(), 409, "idempotency_conflict")

    def test_permission_denial_is_logged_without_headers_or_tokens(self):
        user = User(
            id=42,
            username="keeper",
            full_name="Keeper",
            role=User.Role.STOREKEEPER,
            is_active=True,
        )
        request = RequestFactory().get(
            "/api/v1/users/",
            HTTP_AUTHORIZATION="Bearer secret-access-token",
        )
        request.user = user

        with self.assertLogs("core.audit", level="WARNING") as captured:
            custom_exception_handler(PermissionDenied(), {"request": request})

        output = "\n".join(captured.output)
        self.assertIn("permission_denied", output)
        self.assertIn("STOREKEEPER", output)
        self.assertNotIn("secret-access-token", output)
        self.assertNotIn("Bearer", output)

    def test_stock_error_is_logged_with_only_safe_identifier_details(self):
        exception = InsufficientStock(
            detail={
                "product_id": 17,
                "available": 1,
                "requested": 3,
            }
        )

        with self.assertLogs("core.audit", level="WARNING") as captured:
            custom_exception_handler(
                exception,
                {"view": type("StockIssueView", (), {})()},
            )

        output = "\n".join(captured.output)
        self.assertIn("stock_error", output)
        self.assertIn("product_id", output)
        self.assertNotIn("password", output)
        self.assertNotIn("token", output)
