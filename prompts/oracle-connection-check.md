# Section 1B: Django Oracle connection check

## Goal

Configure Django to use the existing `SHARK` Oracle account through local environment variables and add a management command that checks connectivity with `SELECT 1 FROM DUAL`. Do not create tables or run migrations.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`, especially Environment and database conventions
- `docs/superpowers/specs/2026-12-15-oracle-user-setup-design.md`
- Supporting skills used: `using-superpowers`, `brainstorming`, `ponytail`, and `incremental-implementation`
- Django 6.1.4 Oracle database documentation: https://docs.djangoproject.com/en/6.1/ref/databases/#oracle-notes

## Existing code and environment inspected

- `backend/config/settings/base.py`, `dev.py`, `prod.py`, and `backend/manage.py`
- `backend/requirements/base.txt` and `dev.txt`
- `.env.example`, `.gitignore`, `README.md`, and the existing SQL setup prompt/script
- The project virtualenv reports Django 6.1.4 and python-oracledb 26.2.0.
- No `DATABASES` setting, `.env` loader, or existing management commands were found. `.env` is ignored by Git; no local `.env` currently exists.
- The user's prior Django settings gave host `localhost`, port `1521`, service `FREE`, and username `SHARK`. These values are user-provided but have not been independently tested.
- The user reports that `SHARK` was created in `CDB$ROOT` and granted `ALL PRIVILEGES`. The account password was exposed in chat and must not be copied into source, prompts, terminal output, or documentation. Recommend rotating it and entering the replacement only in local `.env`.

## Decisions and assumptions

- Follow the user's explicit direction to use the existing `SHARK` account for the requested Django connection check. This conflicts with the approved design's dedicated least-privilege PDB schema requirement; do not conceal that deviation.
- Keep the connection test read-only and do not run migrations. Do not execute SQL from the prepared schema script or perform any database administration.
- Use the previously supplied `localhost`, `1521`, and `FREE` values in local example configuration, clearly identifying that the user must verify `FREE` is the intended service. The actual Oracle connection cannot be claimed until the user runs the check with a locally entered password.
- Load `.env` from the repository root using a small established dependency rather than requiring users to manually export each variable.
- Do not embed the exposed password or any other secret in a file or command.

## Files likely to change

- `backend/config/settings/base.py`
- `backend/requirements/base.txt`
- `.env.example`
- `README.md`
- `backend/core/management/commands/check_oracle_connection.py`
- A focused test for the management command
- `docs/DESIGN.md` only to document the user's explicitly approved local connection-check exception without changing the general least-privilege rule

## Implementation requirements

- Configure Django's Oracle backend using `ORACLE_HOST`, `ORACLE_PORT`, `ORACLE_SERVICE_NAME`, `ORACLE_USERNAME`, and `ORACLE_PASSWORD`.
- Load the repository-root `.env` without overriding environment variables already set by the shell.
- Keep `.env` ignored and replace any password-like value in `.env.example` with a safe placeholder.
- Create `python manage.py check_oracle_connection`; use Django's configured connection and execute `SELECT 1 FROM DUAL`.
- Print a clear success message. On failure, show a useful sanitized error without printing credentials.
- Keep the command outside HTTP/API routes.
- Do not create models or migrations, run `migrate`, create Oracle objects, or execute the SQL user script.
- Update README with the local `.env` setup and exact PowerShell command to run the connection check.

## Business rules that apply

- Oracle is the source of truth.
- Do not create or alter application tables, columns, models, or migrations.
- No authentication, stock, purchasing, catalog, API, or frontend behavior is part of this task.

## Security requirements

- The existing account has broad privileges and was created in `CDB$ROOT`, contrary to the approved least-privilege design. Restrict this task to a read-only connectivity check; do not run migrations or use the account for schema changes.
- The password exposed in chat must be treated as compromised. Do not repeat or reuse it; the user must rotate it and enter the replacement directly into their ignored local `.env`.
- `.env.example` contains variable names and safe placeholders only.
- Do not print the password or connection string in command output or logs.

## Acceptance criteria

- Django uses the Oracle backend configuration sourced from environment variables and a local root `.env`.
- The connection-check command runs `SELECT 1 FROM DUAL`, reports success or a sanitized failure, and exposes no secret.
- Focused tests cover the success path and sanitized failure path without requiring an Oracle server.
- `.env` remains ignored; `.env.example` contains no real password.
- README documents configuration and exact manual check steps.
- No migrations, application tables, API endpoints, or unrelated features are added.
- Report Django 6.1.4 and the official documentation URL used. Do not claim Oracle connectivity until the user's manual command succeeds.

## Checks to run

- `.\.venv\Scripts\python.exe -m django --version`
- `.\.venv\Scripts\python.exe backend\manage.py check`
- The focused management-command tests and available backend tests
- Frontend typecheck/lint if the frontend project provides those scripts
- `git check-ignore .env`
- Inspect changes to ensure no credentials are present

Do not run `migrate`, execute the SQL script, or attempt to connect to Oracle from this workspace.

## Exact manual test steps

1. Rotate the exposed Oracle password outside chat and SQL Developer.
2. Copy `.env.example` to `.env` in the repository root.
3. Keep the provided `localhost`, `1521`, `FREE`, and `SHARK` values only if they match the intended Oracle listener/service/account. Enter the rotated password directly in `.env`.
4. From the repository root, run:

   ```powershell
   .\.venv\Scripts\python.exe backend\manage.py check_oracle_connection
   ```

5. Expect a clear success message if Django can connect and execute the query. If it fails, share only the sanitized error (never the password).
6. Do not run `migrate` as part of this check. Watch the Django terminal for errors.
