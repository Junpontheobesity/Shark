# SHARK Documentation and API Exports - Section 6E

## Goal

Complete the approved Section 6E documentation and API handoff:

- Make every implemented API endpoint visible in the OpenAPI document with an operation summary, explicit permissions, and documented error codes.
- Export the generated schema and a Postman collection into `docs/api/`.
- Finish `README.md` so a developer can run the complete project from zero on a Windows machine with Oracle already installed.
- Update `docs/DESIGN.md` to record legitimate implementation divergences and list every divergence explicitly.

Stop after this section. Do not start another phase or add application features.

## Skills and design docs read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - Section 5: backend architecture, endpoint list, permissions, and error codes
  - Section 7: dashboard endpoints
  - Section 8: security and data integrity
  - Section 10: portability and traceability
  - Section 11: hardening/demo, OpenAPI cleanup, Postman export, and definition of done
- Existing prompt conventions:
  - `prompts/backup-recovery-section-6d.md`
  - `prompts/security-section-6b.md`
  - `prompts/frontend-section-6c-usability.md`
- Repository Postman instruction files in `.github/instructions/` apply when creating or editing collection scripts.
- No repository-local `.agents/skills/` directory is present.

## Existing code inspected

- `backend/schema.yml`
- `backend/config/urls.py`
- `backend/apps/*/urls.py`
- `backend/apps/accounts/views.py`
- `backend/apps/catalog/views.py`
- `backend/apps/purchasing/views.py`
- `backend/apps/inventory/views.py`
- `backend/apps/reports/views.py`
- `backend/core/views.py`
- `backend/core/exceptions.py`
- `backend/core/permissions.py`
- `backend/apps/accounts/management/commands/create_admin.py`
- `backend/scripts/sql/01_create_shark_user.sql`
- `backend/scripts/sql/02_backup_directory.sql`
- `.env.example`
- `README.md`
- `frontend/README.md`
- `frontend/package.json`
- `docs/DESIGN.md`

## Decisions and assumptions

- OpenAPI remains generated from Django REST Framework with drf-spectacular.
- The exported machine-readable schema will live at `docs/api/openapi.yml`.
- The exported Postman collection will live at `docs/api/postman_collection.json`.
- OpenAPI and Postman exports must be reproducible from repository commands; do not hand-edit generated files outside the source annotations.
- Use existing route names and response shapes. Do not rename endpoints or change stock behavior for documentation purposes.
- `docs/DESIGN.md` is the source of truth. Add a dedicated implementation divergences subsection near the end rather than silently changing existing rules.
- A new seed management command is legitimate documentation infrastructure if it is required to complete zero-to-running setup. It must create only repeatable demo data and must not replace or weaken migrations.
- SQLite is not allowed; setup, migrations, and tests remain Oracle-only.
- The README may describe an existing migration approval step, but must include an actual Windows command to migrate the application schema.
- Secret values must never be committed. The README must use placeholders and instruct users to enter Oracle/Django values only in `.env`.
- If generated descriptions already contain some endpoint documentation, complete only missing summaries, permissions, and error codes rather than rewriting the API.

## Files likely to change

- `backend/apps/accounts/views.py`
- `backend/apps/catalog/views.py`
- `backend/apps/purchasing/views.py`
- `backend/apps/inventory/views.py`
- `backend/apps/reports/views.py`
- `backend/core/views.py`
- `backend/config/settings/base.py` or URL configuration only if schema metadata requires it
- `backend/schema.yml`
- `docs/api/openapi.yml`
- `docs/api/postman_collection.json`
- `docs/api/README.md`
- `README.md`
- `docs/DESIGN.md`
- Possibly `backend/apps/*/management/commands/seed_demo.py`
- Possibly a small export script or package script for reproducible collection generation

No stock, PO, catalog, role, or database-table behavior should change.

## Implementation requirements

### 1. OpenAPI coverage

Add or complete drf-spectacular annotations for every implemented route under `/api/v1/`, plus `/api/health/` or the actual implemented health route if it is included in the schema.

Each operation must include:

- A concise `summary`.
- An operation description when the behavior needs role or lifecycle context.
- Explicit permission text, for example `Permissions: authenticated active user` or `Permissions: admin only`.
- Documented success responses and relevant error status codes.

Use the project error contract:

- `400` validation errors: `validation_error`
- `401` missing or invalid authentication: `not_authenticated`
- `403` wrong authenticated role: `permission_denied`
- `404` missing resource: `not_found`
- `409` stock/PO conflicts: `insufficient_stock`, `over_receipt`, or `invalid_status_transition`
- `500` unexpected server error

Every route must also state authentication requirements. Public endpoints must be explicitly marked public (`login`, `refresh`, and the health endpoint only if public). Inherited viewset actions must not remain undocumented.

Do not invent an endpoint or response code that the implementation does not return. Remove stale schema entries or record them as implementation divergences if they refer to deferred or unimplemented routes.

### 2. Schema export

Export a current schema to:

```text
docs/api/openapi.yml
```

The export command must be based on Django/drf-spectacular:

```powershell
cd backend
python manage.py spectacular --file ..\docs\api\openapi.yml
```

Keep `backend/schema.yml` synchronized only if it remains part of the approved repository workflow. If the implementation uses only `docs/api/openapi.yml`, say why and record the location divergence if it differs from the design.

### 3. Postman collection

Create a Postman collection at:

```text
docs/api/postman_collection.json
```

The collection must:

- Group requests by the API feature areas: auth, users, categories, suppliers, products, purchase orders, stock, history, dashboard, reports, and health.
- Include `baseUrl` as a collection variable defaulting to `http://127.0.0.1:8000`.
- Include JWT bearer setup for protected requests.
- Include placeholder variables for `accessToken`, `refreshToken`, and representative resource IDs.
- Include login and refresh requests.
- Cover all implemented `/api/v1/` operations, not only the smoke-test path.
- Include no real username, password, Oracle credential, JWT secret, or access token.
- Include concise request descriptions and expected status/error codes.
- Use collection/Postman variables rather than hard-coded instance URLs.
- Include login test scripts that store `accessToken` and `refreshToken` when a real successful response is returned.

If Postman scripts are added or modified, follow the repository instruction files for collection-level pre-request and post-response scripts.

### 4. README

Replace or finish `README.md` as an operator/developer setup guide for Windows PowerShell. It must contain an exact zero-to-running sequence:

1. Prerequisites:
   - Windows PowerShell
   - Python 3 with `python -m venv`
   - Node.js and npm
   - Oracle Database installed locally
   - SQL Developer
   - Oracle PDB/service name and a dedicated least-privilege SHARK schema
2. Clone/open repository.
3. Create schema using the repository SQL script:
   - connect as an appropriately privileged PDB account in SQL Developer
   - review and run `backend/scripts/sql/01_create_shark_user.sql`
   - run `02_backup_directory.sql` only if Data Pump setup is in scope
4. Create the virtual environment:

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install --upgrade pip
   python -m pip install -r backend\requirements\dev.txt
   ```

5. Copy `.env.example` to `.env`, fill public and secret values locally, and never commit `.env`.
6. Verify Oracle:

   ```powershell
   .\.venv\Scripts\python.exe backend\manage.py check_oracle_connection
   ```

7. Apply migrations:

   ```powershell
   .\.venv\Scripts\python.exe backend\manage.py migrate
   ```

8. Create the first admin:

   ```powershell
   .\.venv\Scripts\python.exe backend\manage.py create_admin
   ```

9. Seed demo data if a seed command is implemented:

   ```powershell
   .\.venv\Scripts\python.exe backend\manage.py seed_demo
   ```

   State that seed is optional, repeatable or its exact repeat behavior, and safe for a development database.
10. Run backend:

    ```powershell
    cd backend
    ..\.venv\Scripts\python.exe manage.py runserver
    ```

11. In a second terminal, run frontend:

    ```powershell
    cd frontend
    npm install
    npm run dev
    ```

12. Open the frontend URL, Swagger UI, and health URL.

The README must include all test commands:

- `python manage.py check`
- `python manage.py makemigrations --check --dry-run`
- `python manage.py test`
- frontend `npm run typecheck`
- frontend `npm run lint`
- frontend `npm test -- --run` or the repository's actual test script
- frontend `npm run build`

The README must call out that Django tests use Oracle test objects, not SQLite, and must warn against running tests against application data unless explicitly intended.

Use only verified commands from the repository. Add troubleshooting for Oracle service name, virtualenv activation policy, missing Python packages, Node dependencies, migration errors, CORS, and port conflicts.

### 5. Seed command

If demo data is absent, add a Django management command named `seed_demo` that:

- Creates only development/demo records.
- Is repeatable or clearly refuses to run twice.
- Seeds realistic categories, suppliers, products, POs in useful statuses, and stock movements enough to show dashboard/report data.
- Does not reset existing production/application data.
- Does not require or create real credentials.
- Does not create the first admin; `create_admin` remains the auth bootstrap.

Document exact repeat behavior in README and DESIGN.

### 6. DESIGN divergences

Review the implementation against `docs/DESIGN.md` and update the specification only where the code legitimately diverged. Do not rewrite the approved business rules to make a wrong implementation look compliant.

At minimum, audit:

- Frontend route spelling and route grouping.
- Product serial behavior; it may remain deferred.
- Deferred dashboard widgets and integrity UI.
- Purchase-order receiving role; the implementation must match the approved permissions.
- Dashboard range parameters and endpoint names.
- Report endpoint names and pagination shape.
- Login/refresh/logout/me/change-password route names and response shapes.
- Category, supplier, product, purchase-order, stock, history, and report implementations.
- Oracle setup and test setup.
- Schema export location and Postman export location.
- Seed command behavior.
- Any implementation not present in the design.

Add a `Design implementation divergences` subsection that lists each divergence as:

- `Area`
- `Approved design`
- `Implemented behavior`
- `Reason`
- `Status`

Use `intentionally deferred`, `approved implementation choice`, or `follow-up required` as status labels. Do not hide a mismatch. If no divergence exists, state that explicitly.

## Business rules

- Oracle remains the source of truth.
- No sales, customers, invoices, revenue/profit reporting, serials, or extra warehouses.
- The ledger, stock caches, PO lifecycle, receive overage block, no-negative-stock rule, and adjustment rules remain unchanged.
- Receiving and issue permissions remain as implemented and approved.
- Purchase orders and adjustments remain admin-only.
- Storekeepers remain read-only on categories, products, and suppliers.
- The dashboard remains shared between roles with no revenue/profit data.

## Security requirements

- Exported OpenAPI and Postman files contain no passwords, secrets, Oracle credentials, JWT signing keys, or real tokens.
- `.env` stays gitignored.
- README placeholders must not include a real password or secret.
- Postman collection variables must start empty or use safe demo placeholders.
- Protected endpoints in OpenAPI and Postman must require JWT bearer auth.
- Login and refresh must be public.
- The collection must not relax or bypass backend permissions.
- Document `401`, `403`, `400`, `409`, and `404` behavior as applicable.

## Acceptance criteria

- [ ] Every implemented endpoint has an OpenAPI summary.
- [ ] Every endpoint documents its permission and authentication requirement.
- [ ] Relevant `400`, `401`, `403`, `404`, `409`, and `500` responses are documented with the project error codes.
- [ ] `docs/api/openapi.yml` exists and validates or generates successfully.
- [ ] `docs/api/postman_collection.json` exists and imports in Postman as a collection.
- [ ] Postman collection variables and JWT setup are present and contain no real secrets.
- [ ] The collection covers the implemented endpoint surface.
- [ ] `README.md` covers zero-to-running setup on a Windows machine with Oracle installed.
- [ ] README includes schema SQL, `.env`, virtualenv, dependency install, migration, admin creation, optional seed, backend, frontend, and test commands.
- [ ] README test commands match the actual scripts and installed test runners.
- [ ] Seed behavior is implemented or an existing seed command is documented accurately.
- [ ] `docs/DESIGN.md` contains an explicit implementation-divergence section.
- [ ] Every real approved-versus-implemented divergence is listed.
- [ ] No code behavior or database design unrelated to documentation/export/setup changes.
- [ ] No secret or credential is committed.

## Checks

Backend, from `backend/`:

```powershell
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py spectacular --file ..\docs\api\openapi.yml
python manage.py test
```

Run the smallest focused tests first if the full Oracle suite is unavailable:

```powershell
python manage.py test core.tests.test_api_contract apps.accounts.tests.test_permission_matrix
```

Frontend:

```powershell
cd frontend
npm run typecheck
npm run lint
npm test -- --run
npm run build
```

Documentation/export checks:

- Import `docs/api/postman_collection.json` in Postman.
- Open `docs/api/openapi.yml` or the Swagger UI and verify operation summaries and permissions.
- Search the repository diff for passwords or Oracle credentials.
- Verify no new migration is generated unless the seed command changed models.

## Exact manual test steps expected after implementation

1. Start from a clean repository checkout and Windows PowerShell.
2. Confirm Oracle is installed and the intended PDB/schema details are available.
3. In SQL Developer, review and run the user/schema SQL, then verify the SHARK schema connection.
4. Copy `.env.example` to `.env`, fill local values, and run `check_oracle_connection`.
5. Create the virtualenv and install backend dependencies.
6. Run `migrate`, create the first admin, and optionally run `seed_demo`.
7. Start Django and open `/api/docs/`.
8. In Swagger, select an endpoint and verify the summary, permission text, authentication, and error responses.
9. Start the frontend and verify login and navigation from the README setup.
10. Import `docs/api/postman_collection.json` into Postman.
11. Set `baseUrl`, `accessToken`, and a safe demo username/password only in the local Postman environment.
12. Run Login, then one read-only admin/storekeeper endpoint, and one admin-only endpoint as each role.
13. Confirm Storekeeper receives `403` on the admin-only action.
14. Verify backend and frontend terminals show no startup or request errors.
