# SHARK

## Frontend setup

The React frontend is in `frontend/`.

```powershell
cd frontend
npm install
npm run dev
```

See [frontend/README.md](frontend/README.md) for the frontend-only commands and routes.

## Prerequisites

- Python 3
- Windows PowerShell
- Oracle Database installed locally
- Node.js is required for future frontend work

## Create the Python virtual environment

From the repository root in Windows PowerShell:

```powershell
python -m venv .venv
```

## Activate the virtual environment

```powershell
.\.venv\Scripts\Activate.ps1
```

## Install dependencies

For development:

```powershell
python -m pip install --upgrade pip
python -m pip install -r backend\requirements\dev.txt
```

For production dependencies:

```powershell
python -m pip install -r backend\requirements\prod.txt
```

## Configure the environment file

Copy `.env.example` to `.env` in the repository root:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and enter your local values for Django and Oracle. The `ORACLE_HOST`, `ORACLE_PORT`, `ORACLE_SERVICE_NAME`, and `ORACLE_USERNAME` examples match the previously supplied local configuration; verify them against your SQL Developer connection. Enter the Oracle password only in this ignored local file. Do not send it in chat or commit `.env`.

```powershell
notepad .env
```

The password previously shared in chat should be treated as exposed; rotate it and enter the replacement locally. The current `SHARK` account was reported to have broad privileges in `CDB$ROOT`. Use it only for the read-only connection check below. Do not run migrations or application writes with it; provision a least-privilege account in the intended PDB first.

Django loads the repository-root `.env` without overriding variables already set in the PowerShell environment. To check Oracle connectivity, run from the repository root:

```powershell
.\.venv\Scripts\python.exe backend\manage.py check_oracle_connection
```

The command runs `SELECT 1 FROM DUAL`. It prints a success message if the query works; otherwise it reports a sanitized error. Do not run `migrate` as part of this check. Keep `.env` private and never commit it.

## Create the first admin

After the initial migration has been approved and applied, create the first admin from the backend directory:

```powershell
.\.venv\Scripts\python.exe backend\manage.py create_admin
```

The command asks for the username, full name, and password without printing the password. It stores the password only after Django hashes it.

## Run focused tests

The project uses pytest-django with the configured Oracle database only. After migration approval and test-database privilege verification:

```powershell
.\.venv\Scripts\python.exe -m pytest backend/apps/accounts/tests/test_models.py -q
```

Django creates and drops a separate Oracle test user and test tablespaces during an ordinary test run. It does not use the SHARK application schema as the test database.

To reuse the Oracle test objects for repeated runs:

```powershell
.\.venv\Scripts\python.exe -m pytest backend/apps/accounts/tests/test_models.py -q --keepdb
```

`--keepdb` can leave stale test objects or migrations. Use it only for the separate Django Oracle test objects, never against the production application schema or application data.