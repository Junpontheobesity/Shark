# SHARK Section 1A: Project Skeleton

## Goal

Create the initial Django and React repository skeleton for SHARK without any database configuration, models, migrations, authentication, API endpoints, or frontend implementation.

## Skills and Design Docs Read

- SHARK repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
- Relevant design sections verified from the actual document headings:
  - 1. Overview and scope
  - 5. Backend architecture (Django REST Framework)
  - 6. Frontend architecture (React + TypeScript)
  - 8. Security and data integrity
- Superpowers skills: `using-superpowers`, `brainstorming`

## Existing Code Inspected

- Repository currently contains `AGENTS.md`, `docs/DESIGN.md`, and a pre-existing `README.md`
- `backend/` and `frontend/` exist as workspace folders
- `prompts/` exists for implementation prompts
- Initial Git status shows only `AGENTS.md`, `docs/`, and the pre-existing README context are untracked or otherwise outside the scaffold
- This revision changes the implementation plan only; no code is to be written or revised until approval

## Decisions and Assumptions

- Use Django's standard project layout under `backend/`.
- Settings package: `backend/config/settings/base.py`, `dev.py`, and `prod.py`.
- Oracle configuration remains database-independent in Section 1A. Only `.env.example` placeholders are added; no Django `DATABASES` configuration, Oracle driver initialization, database connection, or client mode selection is part of this section.
- The implementation stops after Section 1A and does not prepare later features.
- Oracle version and exact connection values remain unresolved; do not guess them.
- The project is not yet ready for migrations or models.

## Files Likely to Change

- `backend/manage.py`
- `backend/config/**`
- `backend/core/**`
- `backend/apps/accounts/**`
- `backend/apps/catalog/**`
- `backend/apps/purchasing/**`
- `backend/apps/inventory/**`
- `backend/apps/reports/**`
- `backend/requirements/base.txt`
- `backend/requirements/dev.txt`
- `backend/requirements/prod.txt`
- `frontend/.gitkeep`
- `.env.example`
- `.gitignore`
- `README.md`

## Implementation Requirements

### Repository Structure

Create the following structure:

```text
SHARK/
├── backend/
│   ├── config/
│   │   └── settings/
│   │       ├── __init__.py
│   │       ├── base.py
│   │       ├── dev.py
│   │       └── prod.py
│   ├── core/
│   ├── apps/
│   │   ├── accounts/
│   │   ├── catalog/
│   │   ├── purchasing/
│   │   ├── inventory/
│   │   └── reports/
│   ├── requirements/
│   │   ├── base.txt
│   │   ├── dev.txt
│   │   └── prod.txt
│   └── manage.py
├── frontend/
│   └── .gitkeep
├── docs/
│   └── DESIGN.md
├── .env.example
├── .gitignore
└── README.md
```

Use Django's standard conventions where appropriate.

### Dependencies

Base dependencies:

- Django
- Django REST Framework
- Simple JWT
- django-filter
- drf-spectacular
- django-cors-headers
- python-oracledb

Development dependencies:

- pytest
- pytest-django

Separate base, development, and production requirements without unnecessary duplication:

- `base.txt` contains runtime dependencies.
- `dev.txt` includes `base.txt` and development-only dependencies.
- `prod.txt` includes `base.txt` and production-only dependencies only if any are required. Do not duplicate every base package.

Use pinned or compatible versions appropriate to the environment. Do not add unrelated packages.

`dev.txt` must contain only `-r base.txt` followed by development-only packages:

```text
-r base.txt
pytest
pytest-django
```

`prod.txt` must contain only `-r base.txt`. It must not repeat base packages.

### Django Applications

Create and register:

- `core`
- `apps.accounts`
- `apps.catalog`
- `apps.purchasing`
- `apps.inventory`
- `apps.reports`

Every package must be valid Python:

- `core/__init__.py` and `core/apps.py`
- `apps/__init__.py`
- `apps/accounts/__init__.py` and `apps/accounts/apps.py`
- `apps/catalog/__init__.py` and `apps/catalog/apps.py`
- `apps/purchasing/__init__.py` and `apps/purchasing/apps.py`
- `apps/inventory/__init__.py` and `apps/inventory/apps.py`
- `apps/reports/__init__.py` and `apps/reports/apps.py`

Do not implement models or business functionality.

### Settings

- Use `base.py` for shared Django, REST framework, CORS, and application configuration.
- Use `dev.py` for development-specific settings.
- Use `prod.py` for production-specific settings.
- Set the Django settings module to `config.settings.dev` for local development, with an explicit ability to override it for production.
- Use environment variables for secrets and environment-specific values.
- Use UTC and a configurable business timezone for future display logic.
- Do not add a Django `DATABASES` setting in Section 1A.
- Do not initialize `python-oracledb`, use its API, or add any connection mode configuration.

Include these placeholders in `.env.example` without real values:

- `DJANGO_SECRET_KEY`
- `DJANGO_DEBUG`
- `DJANGO_ALLOWED_HOSTS`
- `CORS_ALLOWED_ORIGINS`
- `ORACLE_HOST`
- `ORACLE_PORT`
- `ORACLE_SERVICE_NAME`
- `ORACLE_USERNAME`
- `ORACLE_PASSWORD`

No credentials may be committed.

### Oracle Configuration

Do not add any Oracle settings to Django. Only add the environment variable placeholders listed below. Do not connect, choose Thin or Thick mode, initialize the Oracle driver, install additional Oracle client requirements, or create database schema.

Before Oracle mode decisions or additional Oracle client requirements, obtain the installed Oracle Database version from the user.

### Git and Environment

- Create a Django and React-friendly `.gitignore`.
- Ignore virtual environments, `.env` files, Python caches, Node modules, build output, and local development artifacts.
- Keep `.env.example` tracked.
- Replace README content with only setup prerequisites, virtual environment creation, Windows activation, dependency installation, and environment configuration.
- Document PowerShell commands for Windows.

## Business Rules That Apply

Section 1A does not implement business behavior. It must preserve these constraints:

- No sales functionality.
- No serial tracking implementation.
- No stock, ledger, or purchase-order functionality.
- No database or migration setup.
- No authentication or API endpoints.
- Oracle remains the future data source and must be configured without a connection attempt.
- No Docker.

## Security Requirements

- No secrets in source files or tracked files.
- `.env` must be ignored.
- `.env.example` must contain variable names only.
- CORS must be environment-backed and restricted to the frontend origin.
- Every future route remains outside this section.
- No role permissions or authentication setup are to be implemented.

## Acceptance Criteria

- Exact requested directory structure exists.
- Django project can be created and imported with development settings.
- Required Django dependencies are present in requirements files.
- Required Django apps exist and are registered.
- Settings split is complete.
- Environment placeholders are present.
- No Django models or migrations exist.
- No migration directories or migration files are created.
- No database tables or schema initialization are attempted.
- No Django `DATABASES` setting or Oracle connection configuration is present.
- No authentication, API routes, or frontend code are added.
- `.gitignore` ignores virtual environments, `.env`, caches, Node modules, build output, and local artifacts.
- `README.md` contains only the allowed setup topics.

## Checks to Run

After implementation:

1. `python manage.py check`
2. `python -m pip install -r requirements/dev.txt`, or report that installation used an existing environment
3. Set `DJANGO_SETTINGS_MODULE=config.settings.dev` and initialize Django with `django.setup()`; do not use `settings.SETTINGS_MODULE`
4. Confirm no `models.py` model classes, migration directories, or migration files were created
5. `git --no-pager status --short --branch`
6. Search tracked files for secret values or unintended credentials

No migrations may be generated or applied.

## Exact Manual Test Steps

### Development Settings Import

1. Open PowerShell at the repository root.
2. Activate the Python virtual environment.
3. Run:

   ```powershell
   cd backend
   python manage.py check
   python -c "import django; print(django.get_version())"
   $env:DJANGO_SETTINGS_MODULE="config.settings.dev"; python -c "import django, os; django.setup(); print(os.environ['DJANGO_SETTINGS_MODULE'])"
   ```

4. Confirm Django check succeeds and Django initializes with `DJANGO_SETTINGS_MODULE=config.settings.dev`.

### Repository Verification

1. Run `git status --short --branch`.
2. Confirm no virtual environment or `.env` file is included.
3. Confirm no migration files or model files with model classes were added.
4. Confirm no database connection or frontend runtime setup was performed.
