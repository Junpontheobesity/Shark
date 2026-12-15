from unittest.mock import patch

from django.test import SimpleTestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from apps.accounts.models import User
from core.views import HealthView


class HealthEndpointTests(SimpleTestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User(
            username="keeper",
            full_name="Warehouse Keeper",
            role=User.Role.STOREKEEPER,
            is_active=True,
        )

    @patch("core.views.connection")
    def test_health_reports_database_ok(self, connection):
        cursor = connection.cursor.return_value
        cursor.__enter__.return_value = cursor

        request = self.factory.get("/api/v1/health/")
        force_authenticate(request, user=self.user)
        response = HealthView.as_view()(request)

        cursor.execute.assert_called_once_with("SELECT 1 FROM DUAL")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"status": "ok", "database": "ok"})

    @patch("core.views.connection")
    def test_health_returns_500_for_database_failure(self, connection):
        connection.cursor.side_effect = RuntimeError("database unavailable")

        request = self.factory.get("/api/v1/health/")
        force_authenticate(request, user=self.user)
        response = HealthView.as_view()(request)

        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.data["code"], "unexpected_error")
