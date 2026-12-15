from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User


class UserCrudTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="owner",
            full_name="SHARK Owner",
            password="Strong-owner-password-42",
            role=User.Role.ADMIN,
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def assert_validation_error(self, response):
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["code"], "validation_error")

    def create_keeper(self, username="keeper"):
        return User.objects.create_user(
            username=username,
            full_name="Warehouse Keeper",
            password="Strong-keeper-password-42",
            role=User.Role.STOREKEEPER,
        )

    def test_admin_can_create_user_with_hashed_password(self):
        self.authenticate(self.admin)

        response = self.client.post(
            "/api/v1/users/",
            {
                "username": "  newkeeper  ",
                "full_name": "  New Keeper  ",
                "email": "keeper@example.com",
                "password": "Strong-created-password-42",
                "role": "STOREKEEPER",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        created = User.objects.get(username="newkeeper")
        self.assertEqual(created.full_name, "New Keeper")
        self.assertTrue(created.check_password("Strong-created-password-42"))
        self.assertNotIn("password", response.data)

    def test_admin_can_create_admin(self):
        self.authenticate(self.admin)

        response = self.client.post(
            "/api/v1/users/",
            {
                "username": "second-admin",
                "full_name": "Second Admin",
                "password": "Strong-second-password-42",
                "role": "ADMIN",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["role"], "ADMIN")

    def test_admin_can_list_and_retrieve_users(self):
        self.create_keeper()
        self.authenticate(self.admin)

        list_response = self.client.get("/api/v1/users/")

        self.assertEqual(list_response.status_code, 200)
        self.assertIn("results", list_response.data)

        keeper = User.objects.get(username="keeper")
        keeper_response = self.client.get(f"/api/v1/users/{keeper.id}/")
        self.assertEqual(keeper_response.status_code, 200)
        self.assertEqual(keeper_response.data["username"], "keeper")

    def test_admin_can_update_profile_fields(self):
        keeper = self.create_keeper()
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/users/{keeper.id}/",
            {"full_name": "Updated Keeper", "email": "updated@example.com"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        keeper.refresh_from_db()
        self.assertEqual(keeper.full_name, "Updated Keeper")
        self.assertEqual(keeper.email, "updated@example.com")

    def test_admin_can_assign_role(self):
        keeper = self.create_keeper()
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/users/{keeper.id}/",
            {"role": "ADMIN"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        keeper.refresh_from_db()
        self.assertEqual(keeper.role, User.Role.ADMIN)

    def test_admin_can_deactivate_another_user(self):
        keeper = self.create_keeper()
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/users/{keeper.id}/",
            {"is_active": False},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        keeper.refresh_from_db()
        self.assertFalse(keeper.is_active)

    def test_self_deactivation_is_rejected(self):
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/users/{self.admin.id}/",
            {"is_active": False},
            format="json",
        )

        self.assert_validation_error(response)

    def test_self_demotion_is_rejected(self):
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/users/{self.admin.id}/",
            {"role": "STOREKEEPER"},
            format="json",
        )

        self.assert_validation_error(response)

    def test_last_remaining_admin_cannot_be_deactivated(self):
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/users/{self.admin.id}/",
            {"is_active": False},
            format="json",
        )

        self.assert_validation_error(response)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)

    def test_last_remaining_admin_cannot_be_demoted(self):
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/users/{self.admin.id}/",
            {"role": "STOREKEEPER"},
            format="json",
        )

        self.assert_validation_error(response)
        self.admin.refresh_from_db()
        self.assertEqual(self.admin.role, User.Role.ADMIN)

    def test_last_admin_rules_allow_change_when_another_admin_exists(self):
        second_admin = User.objects.create_user(
            username="second-admin",
            full_name="Second Admin",
            password="Strong-second-password-42",
            role=User.Role.ADMIN,
        )
        self.authenticate(self.admin)

        deactivation = self.client.patch(
            f"/api/v1/users/{second_admin.id}/",
            {"is_active": False},
            format="json",
        )
        self.assertEqual(deactivation.status_code, 200)

        other_admin = User.objects.create_user(
            username="third-admin",
            full_name="Third Admin",
            password="Strong-third-password-42",
            role=User.Role.ADMIN,
        )
        demotion = self.client.patch(
            f"/api/v1/users/{other_admin.id}/",
            {"role": "STOREKEEPER"},
            format="json",
        )
        self.assertEqual(demotion.status_code, 200)

    def test_storekeeper_gets_forbidden(self):
        keeper = self.create_keeper()
        self.authenticate(keeper)

        response = self.client.get("/api/v1/users/")

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data["code"], "permission_denied")

    def test_unauthenticated_gets_not_authenticated(self):
        response = self.client.get("/api/v1/users/")

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["code"], "not_authenticated")

    def test_storekeeper_can_change_own_password(self):
        keeper = self.create_keeper()
        self.authenticate(keeper)

        response = self.client.post(
            "/api/v1/auth/change-password/",
            {
                "old_password": "Strong-keeper-password-42",
                "new_password": "Completely-new-password-73",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["code"], "ok")
        keeper.refresh_from_db()
        self.assertTrue(keeper.check_password("Completely-new-password-73"))

    def test_unknown_user_returns_not_found(self):
        self.authenticate(self.admin)

        response = self.client.get("/api/v1/users/999999/")

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data["code"], "not_found")

    def test_delete_endpoint_does_not_exist(self):
        keeper = self.create_keeper()
        self.authenticate(self.admin)

        response = self.client.delete(f"/api/v1/users/{keeper.id}/")

        self.assertEqual(response.status_code, 405)
        keeper.refresh_from_db()
        self.assertTrue(keeper.is_active)
