# Custom SHARK User Model Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- ]`) syntax for tracking.

**Goal:** Add the first SHARK custom user model, admin command, Oracle test setup, and initial migration without applying database changes before review.

**Architecture:** Use `AbstractBaseUser` plus a `BaseUserManager`, with role choices and an Oracle `CheckConstraint`. Keep the implementation isolated to `apps.accounts`, settings, pytest configuration, and a secure management command.

**Tech Stack:** Django 6.1.4, Django REST Framework, pytest-django, Oracle via python-oracledb

**Spec:** `prompts/custom-user-oracle-tests.md`

## Global Constraints

- Use only `SHARK` for the Oracle application account; never create or change Oracle accounts.
- The verified database context is `CDB$ROOT`, not a PDB.
- Do not apply migrations or create test database objects before migration review and explicit approval.
- No extra Django auth fields, relationships, API endpoints, JWT endpoints, or frontend code.
- The password must remain in `.env`, be hashed by Django, and never be printed.

## Review Focus

- Invalid role insertion must fail from the actual database constraint.
- Optional email must remain `NULL` when omitted.
- Password hashing must remain separate from plaintext input.
- `--keepdb` must target only Django test objects, never the SHARK application schema.
- The migration must contain only the custom user table and its role constraint.

---

### Task 1: Add failing account tests and pytest configuration

**Files:**
- Create: `backend/apps/accounts/tests/__init__.py`
- Create: `backend/apps/accounts/tests/test_models.py`
- Create: `pytest.ini`

**Interfaces:**
- Tests import `User` from `apps.accounts.models`.
- Tests use `objects.create_user(username, full_name, password, email=None, role=...)`.

- [ ] Write Oracle-backed `TestCase` tests for ADMIN creation, STOREKEEPER creation, password hashing, optional email, and invalid database role rejection.
- [ ] Configure pytest-django with `DJANGO_SETTINGS_MODULE=config.settings.dev`.
- [ ] Run a no-database password test before implementation and confirm it fails because the custom model is absent.

### Task 2: Implement the custom user model and manager

**Files:**
- Create: `backend/apps/accounts/managers.py`
- Create: `backend/apps/accounts/models.py`
- Modify: `backend/config/settings/base.py`

**Interfaces:**
- `UserManager.create_user(username: str, full_name: str, password: str | None = None, email: str | None = None, role: str = "STOREKEEPER") -> User`
- `UserManager.create_superuser(username: str, full_name: str, password: str, email: str | None = None) -> User`

- [ ] Implement `UserManager` with normalized username/email and Django password hashing.
- [ ] Implement `User(AbstractBaseUser)` with only approved fields, username authentication, and a named role CheckConstraint.
- [ ] Set `AUTH_USER_MODEL = "accounts.User"`.
- [ ] Run focused model tests after migration approval.

### Task 3: Add the secure first-admin command

**Files:**
- Create: `backend/apps/accounts/management/__init__.py`
- Create: `backend/apps/accounts/management/commands/__init__.py`
- Create: `backend/apps/accounts/management/commands/create_admin.py`

**Interfaces:**
- Command name: `create_admin`
- Prompts: username, full name, password, password confirmation
- Output: never contains the password

- [ ] Implement secure prompts and duplicate-username rejection.
- [ ] Create an active `ADMIN` user through `UserManager.create_superuser()`.

### Task 4: Generate and review the first migration

**Files:**
- Create: `backend/apps/accounts/migrations/__init__.py`
- Create: `backend/apps/accounts/migrations/0001_initial.py`
- Modify: `.env.example`
- Modify: `README.md` if Oracle test workflow documentation is missing

- [ ] Generate the migration with `makemigrations accounts`.
- [ ] Inspect all migration operations and generated SQL.
- [ ] Confirm only the custom user table and role constraint are created.
- [ ] Report migration scope and Oracle context, then stop without applying it.
