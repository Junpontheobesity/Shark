# SHARK custom user, Oracle test setup, and initial migration

## Goal

Add the SHARK custom user model, first database migration, first-admin management command, pytest-django Oracle configuration, and focused Oracle-backed tests. Stop after creating and reviewing the implementation prompt. Do not implement until the user approves this prompt.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`, especially Section 1 Environment, BR-12, and Section 4 users table
- Django 6.1.4 Oracle database documentation
- Django 6.1.4 installed Oracle test database creation implementation
- Relevant existing prompts and prior Oracle setup records

## Existing code inspected

- `backend/config/settings/base.py`
- `backend/config/settings/dev.py`
- `backend/config/settings/prod.py`
- `backend/apps/accounts/apps.py`
- `backend/manage.py`
- `backend/core/management/commands/check_oracle_connection.py`
- `backend/core/tests/test_check_oracle_connection.py`
- `backend/requirements/base.txt`
- `backend/requirements/dev.txt`
- `.gitignore`
- `README.md`
- No existing accounts model or migration files
- Django migration state currently has no SHARK application migrations; built-in auth, contenttypes, and sessions migrations are unapplied
- Django 6.1.4 is installed in the project virtualenv
- Django configuration check passes
- The existing local `.env` is present; `.env.example` is currently missing
- Read-only Oracle connection check succeeds
- Verified context: service `free`, container `CDB$ROOT`, session/schema `SHARK`, database role `PRIMARY`
- The existing SHARK account is in `CDB$ROOT`; this is not a PDB context

## Decisions and assumptions

- Use `AbstractBaseUser` as the custom user base class. It supplies Django password hashing/checking and authentication helper methods without inheriting the default Django user's extra fields or relationships.
- Set `AbstractBaseUser.last_login = None` to avoid adding an unapproved `last_login` database column. Do not use `AbstractUser` or `PermissionsMixin`.
- The custom model provides only `id`, `username`, `password`, `full_name`, `email`, `role`, `is_active`, and Django-required model timestamps if Django's custom model convention requires them. The approved design requires `created_at` and `updated_at` conventions for owned tables, but the accounts table design currently lists no timestamp columns. Do not add timestamps unless the approved design explicitly approves them.
- The Django auth app remains in `INSTALLED_APPS` where required for Django authentication infrastructure, but `AUTH_USER_MODEL = "accounts.User"` makes Django's default auth user a swapped model and prevents it from silently becoming SHARK's custom table.
- Use `BaseUserManager` for the appropriate username-based custom manager.
- Oracle is the only database for development and tests. Never add SQLite fallback configuration.
- The existing SHARK account is used as explicitly approved. Its CDB$ROOT and broad-privilege risk must remain visible in documentation.

## Files likely to change

- `backend/apps/accounts/models.py`
- `backend/apps/accounts/managers.py`
- `backend/apps/accounts/migrations/0001_initial.py`
- `backend/apps/accounts/tests/test_models.py`
- `backend/apps/accounts/management/commands/create_admin.py`
- `backend/apps/accounts/apps.py` if label or configuration needs correction
- `backend/config/settings/base.py`
- `.env.example`
- `pytest.ini` or `pyproject.toml`
- `README.md`
- `docs/DESIGN.md` if Oracle test/connection verification must be recorded

No API views, JWT settings, frontend files, catalog models, purchasing models, inventory models, or unrelated migrations.

## Implementation requirements

### Custom user model

- Create a custom `User` model in `apps.accounts`.
- Extend `AbstractBaseUser`; do not extend `AbstractUser` or `PermissionsMixin`.
- Set `AUTH_USER_MODEL = "accounts.User"`.
- Set `USERNAME_FIELD = "username"` and `REQUIRED_FIELDS = ["full_name"]`.
- Fields:
  - `username`: `CharField(max_length=150, unique=True)`
  - inherited `password`: `CharField(max_length=128)`
  - `full_name`: `CharField(max_length=150)`
  - `email`: `EmailField(max_length=254, blank=True, null=True)`
  - `role`: `CharField(max_length=20, choices=[("ADMIN", "Admin"), ("STOREKEEPER", "Storekeeper")])`
  - `is_active`: `BooleanField(default=True)`
- Override/remove `last_login` from `AbstractBaseUser` so it is not created as an extra database column.
- Add model validation for roles through `choices` and `full_clean()`-compatible validation.
- Add a named `CheckConstraint` that requires `role__in=("ADMIN", "STOREKEEPER")`.
- Define `Meta.constraints`, index names, and Oracle-safe constraint names as needed.
- Add an appropriate `BaseUserManager` subclass with `create_user()` and `create_superuser()` methods. `create_superuser()` must create an active `ADMIN` user and call password hashing. It must not create staff/superuser fields that do not exist.
- Use `normalize_username()` as appropriate for manager username handling and `normalize_email()` for email.
- Use username-based authentication through `USERNAME_FIELD`; do not configure email login.
- Do not add extra fields or relationships for groups, permissions, staff status, superuser status, or timestamps unless already approved.

### Migration

- Generate the first migration only after model creation.
- `accounts.0001_initial` must be the first SHARK application migration.
- Inspect migration dependencies; account for `django.contrib.contenttypes` and the custom auth user swap dependency. Do not include unrelated app migrations.
- Review generated operations and Oracle SQL before applying anything.
- Stop and report migration scope and SQL before `migrate`.
- Run `migrate` only after explicit migration approval in a later turn.
- In this approved implementation turn, do not apply the migration. Migration application is a separate approval gate.
- Never migrate with Django's default auth user as SHARK's data model.
- Do not execute DDL, create tables, or run migrations during prompt creation or implementation without the later explicit approval.

### Oracle configuration

- Preserve `localhost`, `1521`, `FREE`, and `SHARK` only as existing environment configuration values.
- Keep `ORACLE_PASSWORD` in the ignored root `.env`.
- Add `.env.example` with variable names and safe empty values/placeholders only.
- Do not expose or hardcode the password.
- Do not create another Oracle account.
- Do not change Oracle users or privileges.
- Do not run DBA-level SQL.
- Do not claim that `FREE` targets a PDB; verification found `CDB$ROOT`.
- Keep the account risk explicit: this existing account was reported as broad and is actually verified to connect in `CDB$ROOT`.

### Admin management command

- Add `python manage.py create_admin`.
- Prompt securely for username, full name, and password.
- Use Django's `getpass`-style password prompt; ask for confirmation if appropriate.
- Never print the password or include it in command output.
- Create the user through the custom manager and assign `ADMIN`.
- Set `is_active=True`.
- Reject duplicate usernames with a clear `CommandError` or a success-free duplicate message.
- Hash the password with Django's password setters/manager before saving.
- Do not create an API endpoint or frontend login screen.

### pytest-django

- Configure pytest-django with `DJANGO_SETTINGS_MODULE=config.settings.dev` and Oracle as the only test database.
- Do not add SQLite settings or a SQLite test fallback.
- Use the existing SHARK account to run Django's test runner; Django will not reuse the SHARK application tables as the test schema.
- Under Django 6.1.4, Oracle creates a separate test user, test tablespaces, and test data files from the existing SHARK account. The test user is derived from the configured test settings and normally defaults to `test_<SHARK username>`; the test tablespaces and temporary tablespaces are separate.
- Django also drops the test user and test tablespaces after an ordinary test run.
- `--keepdb` reuses the existing test user/tablespaces instead of dropping/recreating them. This is faster, but stale migrations or objects remain possible; it must be used only against Oracle test objects, never against the production application schema or existing SHARK application tables.
- If the SHARK account lacks Oracle privileges required by Django's test runner, stop and report the exact exception and missing privilege. Do not change privileges or create another account.
- Do not run test setup until migration approval and a database privilege assessment allow it.

## Tests

Use Oracle database-dependent tests. Focused tests:

1. Create a valid `ADMIN` user.
2. Create a valid `STOREKEEPER` user.
3. Verify the password is hashed and `check_password()` succeeds.
4. Verify email may be omitted and is stored as `NULL`.
5. Execute an ORM insert containing `"INVALID_ROLE"` and assert it raises `IntegrityError`/`DatabaseError` from the actual Oracle CheckConstraint, not only from `full_clean()`.

Test setup may call `objects.create_user()`. The invalid-role test must bypass model `choices` or call raw SQL/`QuerySet.create(role="INVALID_ROLE")`, then assert the database rejects it.

## Business rules that apply

- BR-12: users are deactivated, never deleted.
- There is no change history for users.
- No stock, purchase, catalog, sales, JWT, or frontend behavior is part of this task.

## Security requirements

- Passwords are always hashed with Django's password mechanism.
- Terminal output must never contain passwords.
- `.env` remains ignored and `.env.example` contains no real secret.
- Authentication is role-limited at the model level, but no API roles are implemented in this turn.
- Do not change CORS or authentication settings beyond `AUTH_USER_MODEL`.

## Acceptance criteria

- The custom model matches the approved users table without extra database fields or relationships.
- Role values are enforced by model validation and a database CheckConstraint.
- `AUTH_USER_MODEL` points to the custom model.
- A custom username-based manager and user model authenticate correctly.
- The initial SHARK migration is generated and reviewed; it is not applied during prompt creation.
- The admin command securely hashes and creates an active admin.
- pytest-django uses Oracle and rejects SQLite fallback.
- Focused tests cover both roles, password hashing, optional email, and the real Oracle role constraint.
- No API endpoint, JWT endpoint, frontend page, extra model, privilege change, or unrelated migration is introduced.
- The completion report identifies the actual service/schema context and does not conceal CDB$ROOT.

## Checks to run after approval and implementation

- `.\.venv\Scripts\python.exe backend\manage.py check`
- `.\.venv\Scripts\python.exe backend\manage.py makemigrations --check --dry-run`
- `pytest -q` or the project-approved pytest command
- `git diff --check`
- `.venv\Scripts\python.exe backend\manage.py check_oracle_connection`

Do not run migrations or database tests until the migration and test setup have passed their explicit review gates.

## Exact manual test steps expected after implementation

1. Log in to SQL Developer and verify the session is the intended context. Current verified context is `CDB$ROOT` with `SHARK`; do not use this account for migration changes unless the owner has explicitly approved the exception.
2. Run the Django check command and confirm no issues.
3. Review migration SQL in output or with SQL Developer only after migration approval.
4. Run `python manage.py create_admin` in the Django virtualenv.
5. Enter a unique username, full name, and password at the secure prompts; verify the password is not printed.
6. In SQL Developer, query only the custom users table and confirm one `ADMIN`, `is_active=1`, and a hashed password that does not equal the entered password.
7. Run pytest with Oracle and confirm valid ADMIN/STOREKEEPER tests pass and the invalid-role test raises `IntegrityError` or the Oracle database error caused by the CheckConstraint.
8. To reuse the Oracle test database for repeated runs, use `pytest --keepdb -q`.
9. Verify `--keepdb` reuses test objects; do not use it to test or inspect the SHARK production application schema.
10. Stop and report exact errors if Django cannot create/drop test users or tablespaces. Do not grant or change privileges.
