# SHARK Section 6B: Production Security and Audit Logging

## Goal

Complete the production security settings and audit logging required by the approved design, without changing application behavior or adding unrelated infrastructure.

When implementation is approved, produce:

- Production-only Django settings with `DEBUG=False`, required allowed hosts, HTTPS enforcement, and security headers.
- A strict CORS origin allow-list from environment configuration.
- Environment-only secrets and database credentials.
- Login success/failure, permission-denial, and stock-error logging that never records passwords or tokens.
- A short completed checklist at `docs/SECURITY_CHECKLIST.md`.

## Skills and design docs read

- Repository instructions: `AGENTS.md`
- Approved design:
  - `docs/DESIGN.md` section 8: Security and data integrity
- Existing project patterns:
  - `backend/config/settings/base.py`
  - `backend/config/settings/dev.py`
  - `backend/config/settings/prod.py`
  - `backend/core/exceptions.py`
  - `backend/apps/accounts/views.py`
  - `backend/apps/inventory/views.py`
  - `backend/core/tests/test_settings.py`

No repository-local `.agents/skills/` directory is currently present.

## Existing code inspected

- `backend/config/settings/base.py`
- `backend/config/settings/dev.py`
- `backend/config/settings/prod.py`
- `backend/core/exceptions.py`
- `backend/core/permissions.py`
- `backend/apps/accounts/views.py`
- `backend/apps/accounts/urls.py`
- `backend/apps/inventory/views.py`
- `backend/apps/inventory/services.py`
- `backend/core/tests/test_settings.py`
- `.env.example`
- `.gitignore`

## Decisions and assumptions

- Production settings must live in `backend/config/settings/prod.py` and require explicit environment variables.
- Development settings may remain developer-friendly, but production must fail closed.
- `DJANGO_ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` remain comma-separated environment variables.
- Existing refresh-token behavior in `localStorage` remains unchanged.
- Login audit logs must identify the username or user ID only when that is safe and useful. Do not log password values, refresh tokens, access tokens, authorization headers, or request data wholesale.
- Permission logging must include the requested route/action and, when available, user ID and role. It must not include request headers or secrets.
- Stock error logging must include the stock operation and a safe identifier such as PO ID, document ID, product ID, or request key. It must not include credentials or tokens.
- Oracle credentials and Django secrets are read from the environment only. No real value is to be written to source or documentation.
- The implementation may use Django's standard logging configuration. It should not add third-party logging services or log forwarding.

## Files likely to change

- `backend/config/settings/base.py`
- `backend/config/settings/prod.py`
- `backend/apps/accounts/views.py`
- `backend/core/exceptions.py`
- `backend/core/permissions.py`
- `backend/core/tests/test_settings.py`
- `backend/apps/accounts/tests/test_api.py` or a focused new security test module
- `core/tests/test_api_contract.py` may be extended for permission-denial logging
- `.env.example`
- `docs/SECURITY_CHECKLIST.md`

Stock services may need focused logging calls only if the exception boundary does not safely preserve operation context.

No database migration or schema change is expected.

## Implementation requirements

### 1. Production settings

Configure `backend/config/settings/prod.py` so that:

- `DEBUG = False` without an environment override.
- `SECRET_KEY` is taken only from `DJANGO_SECRET_KEY` and deployment fails or Django reports an invalid configuration when it is empty.
- `ALLOWED_HOSTS` is sourced from `DJANGO_ALLOWED_HOSTS`; it is not empty or permissive in production.
- `CORS_ALLOWED_ORIGINS` is sourced from environment configuration and contains only explicit origins.
- `CORS_ALLOW_ALL_ORIGINS` remains false.
- HTTPS is required by `SECURE_SSL_REDIRECT = True`.
- Security redirects and cookies are hardened, including:
  - `SECURE_PROXY_SSL_HEADER` only if a trusted proxy deployment is explicitly documented
  - `SESSION_COOKIE_SECURE = True`
  - `CSRF_COOKIE_SECURE = True`
  - `SECURE_HSTS_SECONDS` set to a nonzero value
  - `SECURE_HSTS_INCLUDE_SUBDOMINS = True`
  - `SECURE_HSTS_PRELOAD = True`
  - `SECURE_CONTENT_TYPE_NOSNIFF = True`
  - `X_FRAME_OPTIONS = "DENY"`
  - `SECURE_REFERRER_POLICY = "same-origin"`
- Production settings must not weaken security when `DJANGO_DEBUG=true`.
- Any new environment variable must be listed in `.env.example` with an empty or safe non-secret placeholder.

### 2. CORS

- Preserve the explicit React origin allow-list behavior.
- Do not use `CORS_ALLOW_ALL_ORIGINS=True`.
- Do not derive CORS origins from wildcard strings.
- Keep development CORS configuration separate from production.
- Add settings tests for allow-list and debug behavior.

### 3. Secrets

- `.env` is gitignored and must not be tracked.
- `.env.example` must contain every secret/config variable consumed by production, with no real values.
- Confirm no secret or Oracle password is committed in tracked files or source history currently changed for this task.
- Never place the Django secret key, JWT signing key material, or Oracle password in frontend code or public settings.
- Existing public environment values, such as frontend API base URL, may remain frontend-safe.

### 4. Login audit logging

In the login view:

- Log successful authentication without a password or token.
- Log failed authentication without a password or token.
- Include the submitted username only, if useful, without the password or request body.
- Use an appropriate log level: success `info`, failure `warning`.
- Do not log refresh or access token values.
- Throttled login attempts must be safely handled as authentication failures or throttling events without credential data.

### 5. Permission-denial logging

At the exception boundary or permission class:

- Log permission-denied responses for authenticated wrong-role calls.
- Include method and route name/path, user ID, role, and permission-denied code.
- Do not log authorization headers or token values.
- Missing authentication is not a permission denial and should remain a login/credential audit event or `401` only.

### 6. Stock-error logging

Add safe logging for stock workflow failures:

- Receipt, issue, and adjustment errors.
- Over-receipt, insufficient stock, invalid status, negative-stock attempts, validation failures, and unexpected stock exceptions.
- Include operation type and safe identifiers such as PO ID, product ID, document ID, or request key.
- Never log request bodies, quantities together with credentials, passwords, or JWT values.
- Preserve existing error responses and status codes.

If stock service exceptions are too low-level for route context, keep logs in thin API views and pass only safe validated fields. Do not move HTTP concerns into services.

### 7. Logging configuration

Add or update Django `LOGGING` configuration:

- Use one application logger namespace.
- Provide console logging in both development and production.
- Do not enable sensitive request/SQL logging.
- Avoid `logger.exception` for ordinary validation, permission, or stock business errors.
- Unexpected exceptions may use traceback logging.
- Logging must not expose passwords or tokens.

## Business rules

No stock, PO, catalog, or role behavior is to change. These rules remain authoritative:

- PO receiving remains stock-in and is role-limited by the approved permissions.
- Adjustments are admin-only.
- Stock changes remain atomic and use the existing ledger.
- Wrong stock entries remain adjustments only.
- Negative stock remains blocked.
- The stock ledger remains the only audit trail.

## Security and role requirements

- Every endpoint remains explicitly authenticated except login and refresh.
- `IsAdmin` remains the authority for admin-only operations.
- `IsActiveUser` remains the authority for active user access.
- Login remains `AllowAny`.
- Login remains throttled.
- `401` is used for missing/invalid credentials.
- `403` is used for authenticated wrong-role calls.
- `400` is used for validation errors.
- Logging must not alter the existing response contract.

## Acceptance criteria

- [ ] Production settings have `DEBUG=False` and no environment override.
- [ ] Production secrets come from `DJANGO_SECRET_KEY` and required environment variables.
- [ ] `ALLOWED_HOSTS` is explicit and cannot be a wildcard in production.
- [ ] CORS is explicit and `CORS_ALLOW_ALL_ORIGINS=False`.
- [ ] HTTPS, secure cookies, HSTS, nosniff, frame denial, and referrer policy are configured.
- [ ] `.env.example` lists every required environment variable with no real secret value.
- [ ] `.env` is ignored and no secret-like value is tracked in the repository.
- [ ] Successful and failed logins are logged safely.
- [ ] Permission denials are logged safely.
- [ ] Receipt, issue, adjustment, and stock validation errors are logged safely.
- [ ] No log line contains passwords, access tokens, refresh tokens, or authorization headers.
- [ ] Existing API status and response shapes remain unchanged.
- [ ] Focused tests cover production settings and audit log events.
- [ ] No migration or frontend behavior change is introduced.

## Checks to run after approval

Backend:

```powershell
cd backend
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test core.tests.test_settings core.tests.test_api_contract apps.accounts.tests
```

Also run the smallest broader relevant test command if available:

```powershell
python manage.py test
```

Frontend:

No frontend change is expected. If no frontend files change, frontend checks are not required.

Git/environment checks:

```powershell
git --no-pager diff --stat
git --no-pager diff -- backend/config/settings/prod.py backend/config/settings/base.py .env.example
git --no-pager ls-files .env
git --no-pager grep -n -E '(DJANGO_SECRET_KEY=.{1,}|ORACLE_PASSWORD=.{1,}|CORS_ALLOW_ALL_ORIGINS[[:space:]]*=?[[:space:]]*True)' -- ':!*.example'
```

The last grep must return no tracked real secret values or wildcard CORS configuration.

## Exact manual test steps expected after implementation

1. Start from `backend`.
2. Set only non-secret development environment values and run:

   ```powershell
   python manage.py check
   ```

3. Confirm no configuration error about missing hosts or secret key is emitted in the intended environment.
4. Start Django using production settings with a temporary test secret and explicit allowed host/CORS origin:

   ```powershell
   $env:DJANGO_SETTINGS_MODULE='config.settings.prod'
   $env:DJANGO_SECRET_KEY='temporary-local-test-key'
   $env:DJANGO_ALLOWED_HOSTS='localhost,127.0.0.1'
   $env:CORS_ALLOWED_ORIGINS='http://localhost:5173'
   python manage.py check
   ```

5. With production settings and HTTPS redirect enabled, send a plain HTTP health request; confirm it redirects to HTTPS or is handled by the deployment proxy as configured.
6. Send a login success request with a valid account and confirm one safe `info` log line is emitted.
7. Send a failed login request and confirm one safe `warning` log line is emitted.
8. Confirm neither success nor failure log output contains passwords or token values.
9. Send an admin-only endpoint as Storekeeper:

   ```text
   POST /api/v1/users/
   Authorization: Bearer <storekeeper access token>
   ```

   Confirm `403` and confirm a safe permission-denial log line names the route and Storekeeper role without tokens.
10. Trigger one stock validation error, such as insufficient issue quantity or over-receipt, and confirm the API status remains unchanged and the log contains only safe operation identifiers.
11. Confirm no access token, refresh token, password, or authorization header appears in captured logs.
12. In SQL Developer, confirm no data changed; this section does not require migration or stock-row changes.
