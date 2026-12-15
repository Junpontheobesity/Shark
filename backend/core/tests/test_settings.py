from datetime import timedelta

from django.conf import settings
from django.test import SimpleTestCase


class AuthenticationSettingsTests(SimpleTestCase):
    def test_simple_jwt_lifetime_and_rotation(self):
        simple_jwt = settings.SIMPLE_JWT

        self.assertEqual(simple_jwt["ACCESS_TOKEN_LIFETIME"], timedelta(minutes=15))
        self.assertEqual(simple_jwt["REFRESH_TOKEN_LIFETIME"], timedelta(days=1))
        self.assertTrue(simple_jwt["ROTATE_REFRESH_TOKENS"])
        self.assertTrue(simple_jwt["BLACKLIST_AFTER_ROTATION"])

    def test_password_validators_are_explicit(self):
        validator_names = [
            validator["NAME"] for validator in settings.AUTH_PASSWORD_VALIDATORS
        ]

        self.assertEqual(
            validator_names,
            [
                "django.contrib.auth.password_validation.MinimumLengthValidator",
                "django.contrib.auth.password_validation.CommonPasswordValidator",
            ],
        )
        self.assertEqual(
            settings.AUTH_PASSWORD_VALIDATORS[0]["OPTIONS"]["min_length"],
            10,
        )

    def test_api_permissions_authentication_and_handler(self):
        framework = settings.REST_FRAMEWORK

        self.assertIn(
            "rest_framework_simplejwt.authentication.JWTAuthentication",
            framework["DEFAULT_AUTHENTICATION_CLASSES"],
        )
        self.assertEqual(
            framework["DEFAULT_SCHEMA_CLASS"],
            "drf_spectacular.openapi.AutoSchema",
        )
        self.assertEqual(
            framework["EXCEPTION_HANDLER"],
            "core.exceptions.custom_exception_handler",
        )

    def test_cors_is_restricted_to_react_origin(self):
        self.assertEqual(
            settings.CORS_ALLOWED_ORIGINS,
            ["http://localhost:5173"],
        )
