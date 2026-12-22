import os
from io import StringIO
from unittest import TestCase
from unittest.mock import patch

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import DatabaseError


class CheckOracleConnectionCommandTests(TestCase):
    @patch("core.management.commands.check_oracle_connection.connection.cursor")
    def test_connection_command_executes_dual_query_and_reports_success(self, cursor):
        output = StringIO()

        call_command("check_oracle_connection", stdout=output)

        cursor.return_value.__enter__.return_value.execute.assert_called_once_with(
            "SELECT 1 FROM DUAL"
        )
        self.assertIn("Oracle connection successful", output.getvalue())

    @patch("core.management.commands.check_oracle_connection.connection.cursor")
    def test_connection_command_reports_sanitized_database_error(self, cursor):
        secret = "local-test-secret"
        cursor.return_value.__enter__.return_value.execute.side_effect = DatabaseError(
            f"Connection rejected for password {secret}"
        )
        output = StringIO()

        with patch.dict(os.environ, {"ORACLE_PASSWORD": secret}):
            with self.assertRaises(CommandError) as raised:
                call_command("check_oracle_connection", stdout=output)

        self.assertIn("Oracle connection failed", str(raised.exception))
        self.assertNotIn(secret, str(raised.exception))

    def test_restore_script_uses_source_schema_when_remapping(self):
        from pathlib import Path

        repo_root = Path(__file__).resolve().parents[3]
        script_text = (repo_root / "scripts" / "restore_shark.cmd").read_text(
            encoding="utf-8"
        )
        _, else_branch = script_text.split(") else (", 1)
        remap_block, _ = else_branch.split(")", 1)
        self.assertIn("SCHEMAS=%SOURCE_SCHEMA%", remap_block)
        self.assertIn("REMAP_SCHEMA=%SOURCE_SCHEMA%:%SCHEMA%", remap_block)
        self.assertNotIn("SCHEMAS=%SCHEMA%", remap_block)
