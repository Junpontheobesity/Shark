# SHARK Inventory Management

SHARK is a Django REST Framework and React inventory system for one warehouse or store. It uses Oracle Database as the application data source. No Docker or SQLite setup is required.

## Prerequisites

Install the following on the Windows machine:

- Windows 10 or 11 with PowerShell
- Python 3.12 or a compatible Python 3 release
- Node.js with npm
- Oracle Database and Oracle Listener
- SQL Developer
- An Oracle PDB/service name and a dedicated SHARK application schema
- Oracle privileges for Django migrations and, for the test suite, temporary test objects

Do not connect Django to `SYS`, `SYSTEM`, or `CDB$ROOT`. Use a dedicated least-privilege SHARK schema in the intended PDB.

## 1. Get the repository

```powershell
git clone <repository-url>
cd Shark
```

## 2. Create the Oracle SHARK schema

In SQL Developer:

1. Connect as an appropriately privileged PDB administrator or account that can create application users.
2. Open `backend/scripts/sql/01_create_shark_user.sql`.
3. Review it and confirm it targets the intended PDB.
4. Run it in SQL Developer.

Do not run the script in `CDB$ROOT` and do not use it with `SYS` or `SYSTEM`.

To configure Oracle Data Pump later, open `backend/scripts/sql/02_backup_directory.sql` as a DBA/PDB administrator and follow the script prompts. Data Pump setup is optional for running the application.

## 3. Create the Python environment

From the repository root:

```powershell
python -m venv .venv
Set-ExecutionPolicy -Scope Process Bypass
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r backend\requirements\dev.txt
```

The virtual environment is optional for the SQL setup but required for the Django commands below.

## 4. Configure environment variables

Create the local environment file:

```powershell
Copy-Item .env.example .env
notepad .env
```

Set at least:

- `DJANGO_SECRET_KEY`: a strong random local/deployment secret
- `DJANGO_ALLOWED_HOSTS`: explicit hosts, for example `127.0.0.1,localhost`
- `DJANGO_DEBUG`: `true` for local development
- `CORS_ALLOWED_ORIGINS`: `http://127.0.0.1:5173,http://localhost:5173`
- `BUSINESS_TIME_ZONE`: for example `UTC` or `Asia/Manila`
- `VITE_API_BASE_URL`: for example `http://localhost:8000/api/v1`
- `ORACLE_HOST`
- `ORACLE_PORT`
- `ORACLE_SERVICE_NAME`
- `ORACLE_USERNAME`
- `ORACLE_PASSWORD`

Never commit `.env` or send an Oracle password or Django secret in chat, logs, or source control.

## 5. Verify Oracle connectivity

From the repository root:

```powershell
.\.venv\Scripts\python.exe backend\manage.py check_oracle_connection
```

This is a read-only `SELECT 1 FROM DUAL` check. It does not create tables or application data.

## 6. Apply migrations

From the repository root:

```powershell
.\.venv\Scripts\python.exe backend\manage.py migrate
```

To inspect migration state or validate that models and migrations agree:

```powershell
.\.venv\Scripts\python.exe backend\manage.py showmigrations
.\.venv\Scripts\python.exe backend\manage.py makemigrations --check --dry-run
```

## 7. Create the first admin

```powershell
.\.venv\Scripts\python.exe backend\manage.py create_admin
```

Enter the username, full name, password, and password confirmation interactively. The command never creates the first admin through the API.

## 8. Seed demo data

This step is optional:

```powershell
.\.venv\Scripts\python.exe backend\manage.py seed_demo
```

The command requires an active admin. It creates demo categories, suppliers, products, purchase orders in useful statuses, and initial stock movements. It is repeat-safe: if demo purchase orders are already present, it makes no changes.

Use it only in a development database. Do not seed a database that contains real warehouse records.

## 9. Run the backend

Open a PowerShell terminal:

```powershell
cd backend
..\.venv\Scripts\python.exe manage.py runserver
```

Django starts at `http://127.0.0.1:8000`.

Useful URLs:

- API health: `http://127.0.0.1:8000/api/v1/health/`
- Swagger UI: `http://127.0.0.1:8000/api/docs/`
- Generated schema: `http://127.0.0.1:8000/api/schema/`

The health endpoint requires a valid active-user JWT.

## 10. Run the frontend

Open a second PowerShell terminal:

```powershell
cd frontend
npm install
npm run dev
```

Vite normally starts at `http://127.0.0.1:5173`.

Log in with the admin created in step 7, or create/use a Storekeeper account as an Admin.

## 11. Postman

Import `docs/api/postman_collection.json` in Postman.

Set collection variables in a local Postman environment:

- `baseUrl`: `http://127.0.0.1:8000`
- `accessToken`: leave empty until Login succeeds
- `refreshToken`: leave empty until Login succeeds
- `username` and `password`: use only local credentials
- Resource IDs: optional values discovered from API responses

The Login request stores `accessToken` and `refreshToken` in collection variables. Protected requests use `Authorization: Bearer {{accessToken}}`.

The machine-readable OpenAPI export is `docs/api/openapi.yml`.

## 12. Run backend checks

From the repository root:

```powershell
.\.venv\Scripts\python.exe backend\manage.py check
.\.venv\Scripts\python.exe backend\manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe backend\manage.py test
```

Or run focused tests from `backend/`:

```powershell
cd backend
..\.venv\Scripts\python.exe manage.py test core.tests.test_api_contract apps.accounts.tests.test_permission_matrix
```

Django tests use Oracle test objects. Django creates and removes a separate test user and tablespaces for a full Oracle test run. It does not use SQLite. The configured SHARK application account needs the Oracle privileges documented in `backend/scripts/sql/01_create_shark_user.sql`.

Do not run tests against application data unless you intentionally configure Django to do so. Repeated full test runs may require cleanup of stale test objects; a DBA should review database objects before cleanup.

## 13. Run frontend checks

From `frontend/`:

```powershell
npm run typecheck
npm run lint
npm test -- --run
npm run build
```

Run both Django and Vite terminals while testing. Check both terminals for request, CORS, migration, and frontend build errors.

## Troubleshooting

### Oracle service name or listener

Confirm the PDB/service name in SQL Developer. Set `ORACLE_HOST`, `ORACLE_PORT`, and `ORACLE_SERVICE_NAME` in `.env`. Do not put the password in a command line or source file.

### Virtualenv activation is blocked

Run PowerShell with the current-process execution-policy bypass shown above, or activate by calling `.venv\Scripts\python.exe` directly without activation.

### Migration or test privilege errors

Confirm the SHARK schema is in the intended PDB and has the grants in `01_create_shark_user.sql`. Django test runners require extra privileges for creating test objects and tablespaces.

### CORS errors

Set `CORS_ALLOWED_ORIGINS` to the exact Vite origin(s), including scheme and port. Do not use a wildcard.

### Missing Python packages

Activate the virtualenv and reinstall the development requirements:

```powershell
python -m pip install -r backend\requirements\dev.txt
```

### Missing Node dependencies

Run `npm install` from `frontend/` and confirm Node.js is on `PATH`.

### Port already in use

Stop the existing process or choose another development port:

```powershell
cd backend
..\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8001
```

For Vite:

```powershell
cd frontend
npm run dev -- --port 5174
```

When changing backend or frontend ports, update `CORS_ALLOWED_ORIGINS` and `VITE_API_BASE_URL` or the frontend API configuration consistently.

## Integrity verification

After seeding or stock operations:

```powershell
cd backend
..\.venv\Scripts\python.exe manage.py verify_stock
```

Use `--repair` only when an intentional cache mismatch must be rebuilt from the immutable ledger:

```powershell
..\.venv\Scripts\python.exe manage.py verify_stock --repair
```
