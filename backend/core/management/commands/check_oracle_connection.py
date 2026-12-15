import os

from django.core.management.base import BaseCommand, CommandError
from django.db import DatabaseError, connection


class Command(BaseCommand):
    help = "Check the configured Oracle database connection."

    def handle(self, *args, **options):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1 FROM DUAL")
        except DatabaseError as exc:
            detail = str(exc)
            password = os.environ.get("ORACLE_PASSWORD", "")
            if password:
                detail = detail.replace(password, "[REDACTED]")
            raise CommandError(
                "Oracle connection failed. Check ORACLE_HOST, ORACLE_PORT, "
                "ORACLE_SERVICE_NAME, ORACLE_USERNAME, and ORACLE_PASSWORD. "
                f"Details: {detail}"
            ) from exc

        self.stdout.write(self.style.SUCCESS("Oracle connection successful."))
