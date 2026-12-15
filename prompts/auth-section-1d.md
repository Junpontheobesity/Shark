# SHARK Section 1D: Authentication and Core API

## Goal

Implement the approved Section 1D backend authentication and shared API infrastructure:

- JWT login, refresh, logout, current-user lookup, and password change under `/api/v1/`
- `IsAdmin` and `IsActiveUser` permission classes
- One consistent DRF exception response shape
- A database-backed health endpoint
- drf-spectacular Swagger UI at `/api/docs/`
- CORS restricted to the React development origin
- Focused authentication and health tests

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
- Relevant design sections:
  - Section 1: scope and JWT decision
  - Section 4: users table
  - Section 5: authentication, permissions, endpoint, validation, and error rules
- Existing project prompt: `prompts/project-skeleton.md`
- Superpowers skills: `using-superpowers`, `brainstorming`

## Existing Code Inspected

- Django settings in `backend/config/settings/base.py`, `dev.py`, and `prod.py`
- Root URL configuration in `backend/config/urls.py`
- Custom user model and user manager in `backend/apps/accounts/models.py` and `backend/apps/accounts/managers.py`
- Existing custom-user migration and model tests
- Base and development requirements
- Existing `.env.example`
- Existing `pytest.ini`

## Decisions and Assumptions

- There is one sensible implementation aligned with the approved design; no additional approach is needed.
- Access tokens expire after 15 minutes.
- Refresh tokens expire after 1 day, rotate on refresh, and are blacklisted after use or logout.
- Refresh tokens must be kept in `localStorage` on the frontend. This section adds no frontend code.
- Login is limited to approximately 5 attempts per minute per IP.
- Password validation for login/password change uses at minimum:
  - minimum length 10
  - common-password rejection
- The existing `UserAttributeSimilarityValidator` and `NumericPasswordValidator` are not required by the request and should not be silently added as extra password rules. Configuring Django to only the two required validators keeps behavior explicit.
- Every view declares an explicit permission class. The login and refresh views are the only public auth endpoints.
- The health endpoint is read-only, authenticated, and requires `IsActiveUser`, consistent with the design rule that every route requires authentication except login and refresh.
- Logout expects a refresh token and returns `200` after the refresh token is blacklisted.
- Login and refresh follow Simple JWT naming: `access` and `refresh`.
- The custom exception handler maps Simple JWT authentication failures to the Section 5 code names.
- A throttled request returns `429` with code `throttled`, `message`, and details. This HTTP status is necessary for DRF throttling and is the only code outside the Section 5 table.
- The React development origin is `http://localhost:5173`.

## Files Likely to Change

- `backend/config/settings/base.py`
- `backend/config/urls.py`
- `backend/apps/accounts/serializers.py`
- `backend/apps/accounts/views.py`
- `backend/apps/accounts/urls.py`
- `backend/apps/accounts/tests/test_auth.py`
- `backend/core/permissions.py`
- `backend/core/exceptions.py`
- `backend/core/views.py`
- `backend/core/urls.py`
- `backend/core/tests/test_health.py`
- `.env.example`
- `pytest.ini`, only if test settings require a change

No database schema or migration changes are expected.

## Implementation Requirements

### Django REST Framework

Configure:

- Global default permission: `rest_framework.permissions.IsAuthenticated` plus an active-user check
- The global default must not rely on Django's `IsAuthenticated` alone, because inactive users must be denied
- Custom exception handler for all API responses
- Simple JWT authentication
- DRF throttling for login only
- drf-spectacular settings and Swagger schema
- Pagination defaults only if there are already no list endpoints in this section

Every view must explicitly set `permission_classes`; do not rely only on global defaults.

### JWT Settings

Configure `djangorestframework-simplejwt` with:

- `ACCESS_TOKEN_LIFETIME=15 minutes`
- `REFRESH_TOKEN_LIFETIME=1 day`
- `ROTATE_REFRESH_TOKENS=True`
- `BLACKLIST_AFTER_ROTATION=True`
- `UPDATE_LAST_LOGIN=False`
- `AUTH_HEADER_TYPES=("Bearer",)`

Ensure refresh-token blacklist support is installed and migrations for Simple JWT blacklist tables are included in Django migration setup. No application migration changes are needed.

Do not expose refresh tokens in `auth/me` or in password-change responses.

### Authentication URLs

Implement under `/api/v1/`:

| method | path | permission | purpose |
|---|---|---|---|
| POST | `/api/v1/auth/login/` | public | login |
| POST | `/api/v1/auth/refresh/` | public | rotate refresh token |
| POST | `/api/v1/auth/logout/` | `IsActiveUser` | blacklist refresh token |
| GET | `/api/v1/auth/me/` | `IsActiveUser` | current authenticated user |
| POST | `/api/v1/auth/change-password/` | `IsActiveUser` | change current password |
| GET | `/api/v1/health/` | `IsActiveUser` | verify database connectivity |

All paths must use the trailing slash.

### Login

- Accept `username` and `password`.
- Validate required fields using serializers.
- Reject wrong credentials with `401` and code `not_authenticated`.
- Reject inactive users with `401` and code `not_authenticated`.
- Throttle repeated login requests to about 5 attempts per minute per IP.
- Return `200` on success:

```json
{
  "access": "<access token>",
  "refresh": "<refresh token>"
}
```

Do not return a password or password hash.

### Refresh

- Accept `refresh`.
- Return a new `access` and, when rotation is enabled, a new `refresh`.
- Reject missing, malformed, expired, or already-used refresh tokens through the standard error shape.
- Used refresh tokens must be blacklisted by rotation.

### Logout

- Accept `refresh`.
- Validate and blacklist the refresh token.
- Return `200` with a stable success body, for example:

```json
{
  "code": "ok",
  "message": "Logged out.",
  "details": {}
}
```

Use only the exact success shape if an existing project convention does not already establish another one.

### Current User

`GET /api/v1/auth/me/` returns:

```json
{
  "id": 1,
  "username": "keeper",
  "full_name": "Warehouse Keeper",
  "email": null,
  "role": "STOREKEEPER",
  "is_active": true
}
```

No password or password hash may be exposed.

### Change Password

Accept:

```json
{
  "old_password": "old-secret",
  "new_password": "new-secret"
}
```

Requirements:

- `old_password` must be correct.
- `new_password` must pass the configured minimum-length and common-password validators.
- The new password must differ from the old password.
- On success, update the password hash and return `200` with:

```json
{
  "code": "ok",
  "message": "Password changed.",
  "details": {}
}
```

Wrong old passwords and validation failures return `400` with code `validation_error`.

### Permission Classes

Create `core.permissions.IsActiveUser`:

- Deny unauthenticated requests.
- Deny inactive users.
- Allow both `ADMIN` and `STOREKEEPER` users.

Create `core.permissions.IsAdmin`:

- Require an authenticated, active user.
- Allow only `User.Role.ADMIN`.

Keep permission checks centralized and reusable.

Every view in this section must declare one of these classes explicitly.

### Custom Exception Handler

Every error response must use:

```json
{
  "code": "code_name",
  "message": "Human-readable message.",
  "details": {}
}
```

Map Section 5 codes:

| code | HTTP |
|---|---|
| `validation_error` | 400 |
| `not_authenticated` | 401 |
| `permission_denied` | 403 |
| `not_found` | 404 |
| `insufficient_stock` | 409 |
| `over_receipt` | 409 |
| `invalid_status_transition` | 409 |
| `throttled` | 429 |
| unexpected error | 500 with a generic message; details go to the log only |

Do not expose exception internals or stack traces in HTTP responses.

Map DRF validation errors to `validation_error`.
Map missing/invalid/expired bearer credentials to `not_authenticated`.
Map wrong roles to `permission_denied`.
Map throttled requests to `throttled`.

### Health Endpoint

- Execute `SELECT 1 FROM DUAL` through Django's database connection.
- Return `200` with a stable JSON body:

```json
{
  "status": "ok",
  "database": "ok"
}
```

Do not hide database failures. If the database query fails, return `500` with the custom exception shape and a generic message; log the underlying error.

### CORS

- Read allowed origins from `CORS_ALLOWED_ORIGINS`.
- Development default is `http://localhost:5173`.
- No wildcard origin.
- Keep credentials behavior off unless a future requirement explicitly needs it.

### drf-spectacular

- Configure the OpenAPI schema and Swagger UI.
- Mount Swagger UI at `/api/docs/`.
- Add schema metadata only for this API section.
- Authentication security scheme must be JWT bearer.

## Business Rules That Apply

- No sales module or sales assumptions.
- No serial tracking implementation.
- No purchase, inventory, or stock workflow changes.
- Deactivated users cannot log in or call protected routes.
- Purchase orders and adjustments remain outside this section.
- Storekeepers may use account-only endpoints in this section.
- Admin-only endpoint behavior is provided by `IsAdmin`, but no admin-only route is introduced by this section.

## Security Requirements

- JWT bearer authentication.
- Access tokens held in memory by future frontend code; refresh tokens remain in `localStorage` for v1.
- Refresh rotation and blacklist after rotation.
- Logout invalidates the submitted refresh token.
- Passwords use Django's standard password hasher.
- Password minimum length 10 and common-password validation.
- No secrets in source control.
- `.env` remains ignored.
- `.env.example` remains variable names without real credentials.
- CORS allow-list is limited to the React origin.
- Invalid credentials return `401`, wrong role returns `403`, validation fails return `400`.
- No password fields or refresh-token details are exposed in `auth/me`.

## Acceptance Criteria

- Login succeeds for active admin and storekeeper users.
- Login rejects wrong passwords and deactivated users.
- Login is throttled at approximately 5 attempts per minute per IP.
- Refresh returns a rotated refresh token and blacklists the used token.
- Logout blacklists a valid refresh token.
- Logout does not accept a missing or invalid refresh token.
- `auth/me` returns the current user for active users and denies inactive users.
- `auth/change-password/` validates the old password, minimum length, common-password list, and password difference.
- `IsAdmin` permits only active admins.
- `IsActiveUser` permits active admins and storekeepers and rejects inactive or anonymous users.
- Every view in this section declares a permission class.
- All covered errors use `{code, message, details}`.
- Health endpoint executes `SELECT 1 FROM DUAL` and reports database status.
- Swagger UI is available at `/api/docs/`.
- CORS allows `http://localhost:5173` and rejects or does not allow unrelated origins.
- No application migrations or schema changes are introduced.

## Tests

Add focused pytest-django tests for:

- Successful login for active admin and storekeeper users
- Wrong password login
- Deactivated user login
- Login throttling
- Successful refresh and refresh rotation
- Reuse of a blacklisted refresh token
- Successful logout and subsequent refresh rejection
- `auth/me` for active admin and storekeeper users
- Unauthorized `auth/me`
- Change-password success
- Wrong old password
- Password shorter than 10 characters
- Common password rejection
- Health database success
- Health database failure handling
- `IsAdmin` and `IsActiveUser` permission behavior

Tests may use the Django test database for user and blacklist rows. Oracle-specific test behavior will require the developer to run the Django test setup with the required Oracle privileges.

## Checks to Run

After implementation:

1. `python manage.py check`
2. `python manage.py makemigrations --check --dry-run`
3. `python manage.py test`
4. `python -m pytest`
5. Verify Swagger loading at `/api/docs/`
6. Verify no secret values were added to tracked files

## Exact Manual Test Steps

### 1. Login

Postman:

- Method: `POST`
- URL: `http://localhost:8000/api/v1/auth/login/`
- Headers: `Content-Type: application/json`
- Body:

```json
{
  "username": "owner",
  "password": "<valid owner password>"
}
```

- Expected: `200`, `access` and `refresh` fields

Wrong password:

- Repeat with the wrong password
- Expected: `401`, code `not_authenticated`

Inactive user:

- Deactivate a test user through the database or an existing shell
- Repeat login
- Expected: `401`, code `not_authenticated`

### 2. Refresh and Logout

Refresh:

- Method: `POST`
- URL: `http://localhost:8000/api/v1/auth/refresh/`
- Body: `{"refresh":"<refresh token>"}`
- Expected: `200`, new `access` and `refresh`

Reuse the original refresh token:

- Expected: `401`, code `not_authenticated`

Logout:

- Method: `POST`
- URL: `http://localhost:8000/api/v1/auth/logout/`
- Headers:
  - `Authorization: Bearer <access token>`
  - `Content-Type: application/json`
- Body: `{"refresh":"<refresh token>"}`
- Expected: `200`, stable success JSON

Then refresh the logged-out token:

- Expected: `401`, code `not_authenticated`

### 3. Current User

- Method: `GET`
- URL: `http://localhost:8000/api/v1/auth/me/`
- Headers: `Authorization: Bearer <access token>`
- Expected: `200`, current user fields

Call without `Authorization`:

- Expected: `401`, code `not_authenticated`

### 4. Change Password

- Method: `POST`
- URL: `http://localhost:8000/api/v1/auth/change-password/`
- Headers:
  - `Authorization: Bearer <access token>`
  - `Content-Type: application/json`
- Body:

```json
{
  "old_password": "<old password>",
  "new_password": "<new password>"
}
```

- Expected: `200`, code `ok`
- Then log out or refresh as appropriate and login with the new password.

### 5. Health

- Method: `GET`
- URL: `http://localhost:8000/api/v1/health/`
- Headers: `Authorization: Bearer <active access token>`
- Expected: `200`, `{"status":"ok","database":"ok"}`

### 6. Throttling

Send 6 login requests rapidly from the same IP with an invalid password.

- Expected: the first 5 may be processed normally; the 6th returns `429` with code `throttled`.

### 7. Role Permissions

Test `IsAdmin` using a protected test route or a direct class test:

- Active admin: allowed
- Active storekeeper: `403`, code `permission_denied`
- Inactive user: `401`, code `not_authenticated`
- Anonymous user: `401`, code `not_authenticated`
