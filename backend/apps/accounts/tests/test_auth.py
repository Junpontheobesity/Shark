from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User


class AuthenticationTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="admin",
            full_name="SHARK Admin",
            password="Strong-owner-password-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="keeper",
            full_name="Warehouse Keeper",
            password="Strong-keeper-password-42",
            role=User.Role.STOREKEEPER,
        )

    def login(self, username="admin", password="Strong-owner-password-42"):
        return self.client.post(
            "/api/v1/auth/login/",
            {"username": username, "password": password},
            format="json",
        )

    def access_token(self, user):
        refresh = RefreshToken.for_user(user)
        return str(refresh.access_token)

    def test_login_succeeds_for_admin_and_storekeeper(self):
        with self.assertLogs("accounts.audit", level="INFO") as captured:
            admin_response = self.login()
            keeper_response = self.login("keeper", "Strong-keeper-password-42")

        self.assertEqual(admin_response.status_code, 200)
        self.assertIn("access", admin_response.data)
        self.assertIn("refresh", admin_response.data)
        self.assertEqual(keeper_response.status_code, 200)
        output = "\n".join(captured.output)
        self.assertIn("login_success", output)
        self.assertNotIn("Strong-owner-password-42", output)
        self.assertNotIn("Strong-keeper-password-42", output)
        self.assertNotIn(admin_response.data["access"], output)
        self.assertNotIn(admin_response.data["refresh"], output)

    def test_wrong_password_returns_not_authenticated(self):
        with self.assertLogs("accounts.audit", level="WARNING") as captured:
            response = self.login(password="Wrong-password-42")

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["code"], "not_authenticated")
        output = "\n".join(captured.output)
        self.assertIn("login_failure", output)
        self.assertNotIn("Wrong-password-42", output)

    def test_deactivated_user_cannot_login(self):
        self.admin.is_active = False
        self.admin.save(update_fields=["is_active"])

        response = self.login()

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["code"], "not_authenticated")

    def test_login_is_throttled_at_five_attempts_per_minute(self):
        for _ in range(5):
            response = self.login(password="Wrong-password-42")
            self.assertEqual(response.status_code, 401)

        response = self.login(password="Wrong-password-42")

        self.assertEqual(response.status_code, 429)
        self.assertEqual(response.data["code"], "throttled")

    def test_refresh_rotates_and_rejects_reused_token(self):
        login = self.login()
        refresh_token = login.data["refresh"]

        refresh = self.client.post(
            "/api/v1/auth/refresh/",
            {"refresh": refresh_token},
            format="json",
        )

        self.assertEqual(refresh.status_code, 200)
        self.assertIn("access", refresh.data)
        self.assertIn("refresh", refresh.data)

        reused = self.client.post(
            "/api/v1/auth/refresh/",
            {"refresh": refresh_token},
            format="json",
        )
        self.assertEqual(reused.status_code, 401)
        self.assertEqual(reused.data["code"], "not_authenticated")

    def test_logout_blacklists_refresh_token(self):
        login = self.login()
        refresh_token = login.data["refresh"]
        access_token = login.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        logout = self.client.post(
            "/api/v1/auth/logout/",
            {"refresh": refresh_token},
            format="json",
        )

        self.assertEqual(logout.status_code, 200)
        self.assertEqual(logout.data["code"], "ok")

        refresh = self.client.post(
            "/api/v1/auth/refresh/",
            {"refresh": refresh_token},
            format="json",
        )
        self.assertEqual(refresh.status_code, 401)

    def test_me_returns_current_active_user(self):
        access_token = self.access_token(self.admin)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        response = self.client.get("/api/v1/auth/me/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "admin")
        self.assertEqual(response.data["role"], User.Role.ADMIN)
        self.assertNotIn("password", response.data)

    def test_me_requires_authentication(self):
        response = self.client.get("/api/v1/auth/me/")

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["code"], "not_authenticated")

    def test_inactive_user_cannot_call_me(self):
        self.admin.is_active = False
        self.admin.save(update_fields=["is_active"])
        access_token = self.access_token(self.admin)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        response = self.client.get("/api/v1/auth/me/")

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["code"], "not_authenticated")

    def test_logout_rejects_missing_refresh_token(self):
        access_token = self.access_token(self.admin)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        response = self.client.post("/api/v1/auth/logout/", {}, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["code"], "validation_error")

    def test_change_password_success(self):
        access_token = self.access_token(self.admin)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        response = self.client.post(
            "/api/v1/auth/change-password/",
            {
                "old_password": "Strong-owner-password-42",
                "new_password": "Completely-new-password-73",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["code"], "ok")
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.check_password("Completely-new-password-73"))

    def test_change_password_rejects_wrong_old_password(self):
        access_token = self.access_token(self.admin)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        response = self.client.post(
            "/api/v1/auth/change-password/",
            {
                "old_password": "Wrong-password-42",
                "new_password": "Completely-new-password-73",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["code"], "validation_error")

    def test_change_password_rejects_password_under_ten_characters(self):
        access_token = self.access_token(self.admin)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        response = self.client.post(
            "/api/v1/auth/change-password/",
            {
                "old_password": "Strong-owner-password-42",
                "new_password": "short1",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["code"], "validation_error")

    def test_change_password_rejects_common_password(self):
        access_token = self.access_token(self.admin)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        response = self.client.post(
            "/api/v1/auth/change-password/",
            {
                "old_password": "Strong-owner-password-42",
                "new_password": "password123",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["code"], "validation_error")
