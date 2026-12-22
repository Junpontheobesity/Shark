from io import StringIO
from unittest.mock import patch

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import IntegrityError, transaction
from django.test import SimpleTestCase, TestCase

from apps.accounts.models import User


class UserPasswordTests(SimpleTestCase):
    def test_password_is_hashed(self):
        user = User(username="admin", full_name="SHARK Admin", role=User.Role.ADMIN)

        user.set_password("strong-admin-password")

        self.assertNotEqual(user.password, "strong-admin-password")
        self.assertTrue(user.check_password("strong-admin-password"))


class UserDatabaseTests(TestCase):
    def test_create_superuser_assigns_admin_role(self):
        user = User.objects.create_superuser(
            username="owner",
            full_name="SHARK Owner",
            password="strong-password",
        )

        self.assertEqual(user.role, User.Role.ADMIN)
        self.assertTrue(user.is_active)

    def test_create_valid_admin(self):
        user = User.objects.create_user(
            username="admin",
            full_name="SHARK Admin",
            password="strong-password",
            role=User.Role.ADMIN,
        )

        self.assertEqual(user.role, User.Role.ADMIN)
        self.assertTrue(user.is_active)

    def test_create_valid_storekeeper(self):
        user = User.objects.create_user(
            username="keeper",
            full_name="Warehouse Keeper",
            password="strong-password",
            role=User.Role.STOREKEEPER,
        )

        self.assertEqual(user.role, User.Role.STOREKEEPER)
        self.assertTrue(user.is_active)

    def test_optional_email_is_stored_as_null(self):
        user = User.objects.create_user(
            username="no-email",
            full_name="No Email",
            password="strong-password",
            role=User.Role.STOREKEEPER,
        )

        self.assertIsNone(user.email)

    def test_database_rejects_invalid_role(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                User.objects.create(
                    username="invalid-role",
                    full_name="Invalid Role",
                    password="strong-password",
                    role="INVALID_ROLE",
                )

    def test_user_populates_created_and_updated_timestamps(self):
        user = User.objects.create_user(
            username="timestamp-user",
            full_name="Timestamp User",
            password="strong-password",
            role=User.Role.STOREKEEPER,
        )

        self.assertIsNotNone(user.created_at)
        self.assertIsNotNone(user.updated_at)

    def test_create_admin_command_validates_password_strength(self):
        for bad_password in ("short", "password123"):
            with self.subTest(password=bad_password):
                with (
                    patch(
                        "builtins.input",
                        side_effect=["cli-admin", "CLI Admin"],
                    ),
                    patch(
                        "getpass.getpass",
                        side_effect=[bad_password, bad_password],
                    ),
                ):
                    with self.assertRaises(CommandError):
                        call_command("create_admin", stdout=StringIO())
                self.assertFalse(
                    User.objects.filter(username="cli-admin").exists()
                )

        output = StringIO()
        strong_pw = "Strong-cli-admin-99!"
        with (
            patch("builtins.input", side_effect=["cli-admin", "CLI Admin"]),
            patch("getpass.getpass", side_effect=[strong_pw, strong_pw]),
        ):
            call_command("create_admin", stdout=output)

        created = User.objects.get(username="cli-admin")
        self.assertEqual(created.role, User.Role.ADMIN)
        self.assertTrue(created.is_active)
        self.assertTrue(created.check_password(strong_pw))
