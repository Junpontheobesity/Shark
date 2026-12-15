# Oracle Connection Check Implementation Plan

> **For agentic workers:** Implement this plan task-by-task in this session. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Configure Django to read Oracle connection values from the repository-root `.env` and add a read-only connectivity management command.

**Architecture:** Load `.env` with `python-dotenv` before settings read environment variables. Configure Django's existing Oracle backend using the user-provided `localhost:1521/FREE` service and `SHARK` username as editable local defaults; the command executes `SELECT 1 FROM DUAL` through Django's configured connection and reports sanitized errors.

**Tech Stack:** Django 6.1.4, python-oracledb 26.2.0, python-dotenv, Django management commands and tests.

**Spec:** `prompts/oracle-connection-check.md`; approved project constraints in `docs/DESIGN.md`.

## Global Constraints

- Never place a database password in source, `.env.example`, command output, or documentation.
- `.env` remains ignored; the user enters a rotated password locally.
- The existing account is reported to be in `CDB$ROOT` with broad privileges; do not run migrations, execute DDL, or create database objects.
- Do not add models, migrations, API endpoints, or unrelated features.
- Do not claim Oracle connectivity until the user's manual command succeeds.

## Review Focus

- Database exceptions must not leak the configured password: test a mocked `DatabaseError` containing the password and assert it is absent from output.
- An unset local password must not break Django's non-database system checks; the connection command should surface an actionable failure.
- Existing shell environment values must take precedence over `.env`; verify `load_dotenv` uses its non-overriding default.
- Invalid host/service details must produce a useful, sanitized command failure without attempting migrations.
- `.env.example` must not contain the previously exposed password; verify by inspecting the final diff and `git check-ignore .env`.

---

### Task 1: Configure and test the Oracle connection check

**Files:**
- Modify: `backend/config/settings/base.py`
- Modify: `backend/requirements/base.txt`
- Modify: `.env.example`
- Modify: `README.md`
- Create: `backend/core/management/commands/check_oracle_connection.py`
- Create: `backend/core/tests/test_check_oracle_connection.py`
- Modify: `docs/DESIGN.md` with a narrowly scoped note that this existing account is only for the local read-only connection check, not migrations or application writes

**Interfaces:**
- Consumes: `ORACLE_HOST`, `ORACLE_PORT`, `ORACLE_SERVICE_NAME`, `ORACLE_USERNAME`, and `ORACLE_PASSWORD` from environment variables, with root `.env` loaded before settings initialization.
- Produces: `python manage.py check_oracle_connection`; success output confirms the query executed, and failure output is actionable and contains no configured password.

- [x] **Step 1: Add focused command tests** for `test_connection_command_executes_dual_query_and_reports_success` and `test_connection_command_reports_sanitized_database_error`. Mock Django's configured connection; do not require a live Oracle server.
- [x] **Step 2: Run the focused tests** with `.\.venv\Scripts\python.exe backend\manage.py test core.tests.test_check_oracle_connection`. Confirm they fail because the command does not exist.
- [x] **Step 3: Implement environment-backed Oracle settings and the command.** Add `python-dotenv` to base requirements; load the repository-root `.env` without overriding shell variables; set Django's Oracle `ENGINE`, `NAME` as `host:port/service`, `USER`, and `PASSWORD`. The command executes `SELECT 1 FROM DUAL`, catches Django `DatabaseError`, and redacts the configured password from any displayed details.
- [x] **Step 4: Replace the password-like `.env.example` value with a safe placeholder and update README** with copy/edit instructions and the exact PowerShell command to run the check.
- [x] **Step 5: Document the exception in `docs/DESIGN.md`** without weakening the general least-privilege rule: the reported root-container account is for the read-only local check only; provision a least-privilege PDB user before migrations or application data operations.
- [x] **Step 6: Run focused tests and backend checks.** Run the focused test command, `.\.venv\Scripts\python.exe backend\manage.py check`, and available frontend typecheck/lint scripts. Confirm `.env` is ignored and inspect the diff for secrets. Do not run `migrate` or connect to Oracle.

---

## Manual verification after implementation

1. Rotate the password that was exposed in chat.
2. Copy `.env.example` to `.env` and locally enter the replacement password.
3. Verify `localhost`, port `1521`, service `FREE`, and username `SHARK` match the intended Oracle service/account.
4. Run `.\.venv\Scripts\python.exe backend\manage.py check_oracle_connection` from the repository root.
5. Expect a success message only if the query works; otherwise share only the sanitized error. Do not run migrations.
