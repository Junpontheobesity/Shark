from datetime import timedelta
import importlib
import os
from unittest.mock import patch

from django.conf import settings
from django.test import SimpleTestCase
from django.test import override_settings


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

    @override_settings(
        SECURE_SSL_REDIRECT=True,
        SECURE_HSTS_SECONDS=31536000,
        SECURE_HSTS_INCLUDE_SUBDOMAINS=True,
        SECURE_HSTS_PRELOAD=True,
        SECURE_CONTENT_TYPE_NOSNIFF=True,
        SECURE_REFERRER_POLICY="same-origin",
        SESSION_COOKIE_SECURE=True,
        CSRF_COOKIE_SECURE=True,
        X_FRAME_OPTIONS="DENY",
    )
    def test_production_security_headers_are_explicit(self):
        self.assertTrue(settings.SECURE_SSL_REDIRECT)
        self.assertEqual(settings.SECURE_HSTS_SECONDS, 31536000)
        self.assertTrue(settings.SECURE_HSTS_INCLUDE_SUBDOMAINS)
        self.assertTrue(settings.SECURE_HSTS_PRELOAD)
        self.assertTrue(settings.SECURE_CONTENT_TYPE_NOSNIFF)
        self.assertEqual(settings.SECURE_REFERRER_POLICY, "same-origin")
        self.assertTrue(settings.SESSION_COOKIE_SECURE)
        self.assertTrue(settings.CSRF_COOKIE_SECURE)
        self.assertEqual(settings.X_FRAME_OPTIONS, "DENY")

    def test_production_settings_use_explicit_environment_allow_lists(self):
        with patch.dict(
            os.environ,
            {
                "DJANGO_SECRET_KEY": "temporary-test-secret",
                "DJANGO_ALLOWED_HOSTS": "shark.example.com",
                "CORS_ALLOWED_ORIGINS": "https://shark.example.com",
            },
        ):
            prod = importlib.reload(importlib.import_module("config.settings.prod"))

        self.assertFalse(prod.DEBUG)
        self.assertEqual(prod.ALLOWED_HOSTS, ["shark.example.com"])
        self.assertEqual(prod.CORS_ALLOWED_ORIGINS, ["https://shark.example.com"])
        self.assertFalse(prod.CORS_ALLOW_ALL_ORIGINS)
        self.assertTrue(prod.SECURE_HSTS_INCLUDE_SUBDOMAINS)
        self.assertFalse(hasattr(prod, "SECURE_HSTS_INCLUDE_SUBDOMINS"))
        self.assertEqual(prod.STATIC_ROOT, prod.BASE_DIR / "staticfiles")

    def test_wsgi_and_asgi_default_to_prod_settings(self):
        for module_name, getter_path in (
            ("config.wsgi", "django.core.wsgi.get_wsgi_application"),
            ("config.asgi", "django.core.asgi.get_asgi_application"),
        ):
            with self.subTest(module=module_name):
                clean_env = dict(os.environ)
                clean_env.pop("DJANGO_SETTINGS_MODULE", None)
                with (
                    patch.dict(os.environ, clean_env, clear=True),
                    patch(getter_path, return_value=object()),
                ):
                    module = importlib.import_module(module_name)
                    importlib.reload(module)
                    self.assertEqual(
                        os.environ["DJANGO_SETTINGS_MODULE"],
                        "config.settings.prod",
                    )
