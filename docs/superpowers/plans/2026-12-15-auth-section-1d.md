# Authentication Section 1D Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the approved JWT authentication, shared permissions and errors, database health endpoint, API documentation, CORS, and focused tests for SHARK Section 1D.

**Architecture:** Keep authentication endpoints thin in `apps/accounts/views.py`, validation in account serializers, reusable authorization in `core/permissions.py`, and all API error translation in `core/exceptions.py`. Configure JWT, throttling, health, and schema behavior through Django settings and URL modules.

**Tech Stack:** Django, Django REST Framework, djangorestframework-simplejwt, drf-spectacular, django-cors-headers, pytest-django, Oracle via Django ORM.

**Spec:** [prompts/auth-section-1d.md](../../../prompts/auth-section-1d.md)

## Global Constraints

- All routes are under `/api/v1/`, with trailing slashes.
- Access tokens last 15 minutes; refresh tokens last 1 day.
- Refresh rotation is on and used refresh tokens are blacklisted.
- Login throttling is approximately 5 attempts per minute per IP.
- Password minimum length is 10 and CommonPasswordValidator is enabled.
- Every view declares an explicit permission class.
- All error bodies use `{code, message, details}`.
- Refresh tokens remain in frontend localStorage only in future frontend work; this section has no frontend.
- CORS allows only `http://localhost:5173` in development.

## Review Focus

- Wrong-password and inactive-user login must both reject with `401` and `not_authenticated`; owned by `test_auth.py`.
- Reused or blacklisted refresh tokens must reject with `401` rather than returning new tokens; owned by `test_auth.py`.
- Inactive users must get `401` from protected endpoints even if they present a valid access token; owned by `test_auth.py`.
- Malformed, missing, or expired bearer credentials must map to `not_authenticated`; owned by `test_auth.py`.
- Passwords shorter than 10 characters or in Django's common-password list must fail with `400 validation_error`; owned by `test_auth.py`.

---

### Task 1: Configure JWT, REST, schema, CORS, and password validation

**Files:**
- Modify: `backend/config/settings/base.py`
- Modify: `backend/config/urls.py`
- Modify: `.env.example`
- Test: `backend/apps/accounts/tests/test_auth.py`

**Interfaces:**
- Produces `REST_FRAMEWORK["DEFAULT_AUTHENTICATION_CLASSES"]`, `REST_FRAMEWORK["DEFAULT_PERMISSION_CLASSES"]`, `REST_FRAMEWORK["EXCEPTION_HANDLER"]`, `SIMPLE_JWT`, `SPECTACULAR_SETTINGS`, and `CORS_ALLOWED_ORIGINS`.
- `config.urls` mounts account routes and the drf-spectacular Swagger view.

- [ ] **Step 1: Configure password validators to require 10 characters and reject common passwords**

In `base.py`, set `AUTH_PASSWORD_VALIDATORS` to only:

- `django.contrib.auth.password_validation.MinimumLengthValidator` with `{"min_length": 10}`
- `django.contrib.auth.password_validation.CommonPasswordValidator`

- [ ] **Step 2: Configure DRF authentication and permissions**

Set `REST_FRAMEWORK` in `base.py` to:

- JWT authentication first
- `IsAuthenticated` default permission
- `core.exceptions.custom_exception_handler`
- a login-only throttle class supplied by accounts code

No view may rely on a default permission: each view will declare `permission_classes` explicitly.

- [ ] **Step 3: Configure Simple JWT**

Set `SIMPLE_JWT` with:

- `ACCESS_TOKEN_LIFETIME=timedelta(minutes=15)`
- `REFRESH_TOKEN_LIFETIME=timedelta(days=1)`
- `ROTATE_REFRESH_TOKENS=True`
- `BLACKLIST_AFTER_ROTATION=True`
- `UPDATE_LAST_LOGIN=False`
- `AUTH_HEADER_TYPES=("Bearer",)`

- [ ] **Step 4: Configure drf-spectacular and CORS**

Set `SPECTACULAR_SETTINGS` with title `SHARK API`, API version `1.0.0`, bearer JWT scheme, and OpenAPI 3.1 support.

Keep `CORS_ALLOWED_ORIGINS` environment-backed and ensure `.env.example` lists `http://localhost:5173` only.

- [ ] **Step 5: Mount API and Swagger routes**

In `config/urls.py`, mount:

- `path("api/v1/", include("apps.accounts.urls"))`
- `path("api/v1/", include("core.urls"))`
- `path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"))`
- `path("api/schema/", SpectacularAPIView.as_view(), name="schema")`

- [ ] **Step 6: Run Django configuration check**

Run: `cd backend && python manage.py check`

Expected: `System check identified no issues (0 silenced).`

### Task 2: Add core permissions and exception handling

**Files:**
- Create: `backend/core/permissions.py`
- Create: `backend/core/exceptions.py`
- Test: `backend/apps/accounts/tests/test_auth.py`
- Test: `backend/core/tests/test_health.py`

**Interfaces:**
- `IsActiveUser(BasePermission).has_permission(request, view) -> bool`
- `IsAdmin(BasePermission).has_permission(request, view) -> bool`
- `custom_exception_handler(exc, context) -> Response`

- [ ] **Step 1: Write permission tests**

Test active admin is allowed by `IsAdmin`, active storekeeper is denied by `IsAdmin`, inactive and anonymous users are denied by `IsActiveUser`, and active admin/storekeeper users are allowed by `IsActiveUser`.

- [ ] **Step 2: Implement `IsActiveUser`**

Return false when `request.user` is not authenticated or `is_active` is false.

- [ ] **Step 3: Implement `IsAdmin`**

Require an authenticated active user whose role equals `User.Role.ADMIN`.

- [ ] **Step 4: Write exception-shape tests**

Test:

- validation error response is `400`, code `validation_error`
- unauthenticated response is `401`, code `not_authenticated`
- permission denial is `403`, code `permission_denied`
- not-found response is `404`, code `not_found`
- throttled response is `429`, code `throttled`

- [ ] **Step 5: Implement `custom_exception_handler`**

Map DRF `ValidationError`, `AuthenticationFailed`, `NotAuthenticated`, `PermissionDenied`, `NotFound`, `Throttled`, and Django `Http404` to the approved shape. Generic 500 responses must use a generic message and log the original exception.

- [ ] **Step 6: Run core-focused tests**

Run: `cd backend && python -m pytest apps/accounts/tests/test_auth.py core/tests/test_health.py -v`

Expected: core permission and exception tests pass or reveal only unrelated implementation gaps.

### Task 3: Implement login, me, refresh, logout, and change-password endpoints

**Files:**
- Create: `backend/apps/accounts/serializers.py`
- Create: `backend/apps/accounts/views.py`
- Create: `backend/apps/accounts/urls.py`
- Test: `backend/apps/accounts/tests/test_auth.py`

**Interfaces:**
- `LoginSerializer(username: str, password: str) -> dict[str, str]`
- `RefreshSerializer(refresh: str) -> dict[str, str]`
- `LogoutSerializer(refresh: str) -> None`
- `ChangePasswordSerializer(old_password: str, new_password: str) -> str`
- `LoginView.post(request) -> Response`
- `RefreshView.post(request) -> Response`
- `LogoutView.post(request) -> Response`
- `MeView.get(request) -> Response`
- `ChangePasswordView.post(request) -> Response`

- [ ] **Step 1: Write auth endpoint tests**

Test login success for admin and storekeeper, wrong password, inactive login, throttle on repeated IP requests, refresh rotation, reuse rejection, logout rejection, `me`, unauthorized `me`, password success, wrong old password, short password, common password, and permission behavior.

- [ ] **Step 2: Implement login throttling**

Create a DRF throttle class that tracks login attempts by IP and permits approximately 5 requests per minute.

- [ ] **Step 3: Implement login serializer and view**

Authenticate by normalized username and password. Reject inactive users and wrong credentials with `not_authenticated`. Return only `access` and `refresh`.

- [ ] **Step 4: Implement refresh view**

Use `TokenRefreshView` with Simple JWT refresh behavior and custom exception handling. Rotation and blacklist configuration must return a new refresh token and reject a reused token.

- [ ] **Step 5: Implement logout view**

Accept `refresh`, call `RefreshToken(refresh).blacklist()`, and return `{code:"ok", message:"Logged out.", details:{}}`.

- [ ] **Step 6: Implement `me` and change-password views**

`me` returns `id`, `username`, `full_name`, `email`, `role`, and `is_active` only.

Change-password verifies `old_password`, runs Django password validators for `new_password`, requires a different password, saves the hash, and returns the success shape.

- [ ] **Step 7: Add account URL routes**

Mount `auth/login/`, `auth/refresh/`, `auth/logout/`, `auth/me/`, and `auth/change-password/` under `apps.accounts.urls`.

- [ ] **Step 8: Run auth tests**

Run: `cd backend && python -m pytest apps/accounts/tests/test_auth.py -v`

Expected: all authentication tests pass.

### Task 4: Add the database-backed health endpoint

**Files:**
- Create: `backend/core/views.py`
- Create: `backend/core/urls.py`
- Create: `backend/core/tests/test_health.py`

**Interfaces:**
- `HealthView(APIView).get(request) -> Response`
- Success body: `{"status": "ok", "database": "ok"}`

- [ ] **Step 1: Write health tests**

Test an active user receives `200` with the success body and a database query failure returns `500` through the custom error shape.

- [ ] **Step 2: Implement health view**

Execute `SELECT 1 FROM DUAL` using `django.db.connection.cursor()`, close it normally, and return the fixed success body. The view explicitly declares `IsActiveUser`.

Log database failures and let the custom exception handler return a generic `500`.

- [ ] **Step 3: Mount health route**

Expose `health/` in `core.urls`.

- [ ] **Step 4: Run health tests**

Run: `cd backend && python -m pytest core/tests/test_health.py -v`

Expected: success and database-failure behavior pass.

### Task 5: Final integration and verification

**Files:**
- Modify: `.env.example` if CORS or JWT environment variables need canonical names
- Modify: `README.md` if Section 1D run instructions are required
- Test: `backend/apps/accounts/tests/test_auth.py`
- Test: `backend/core/tests/test_health.py`

- [ ] **Step 1: Run Django system check**

Run: `cd backend && python manage.py check`

Expected: no issues.

- [ ] **Step 2: Check migrations**

Run: `cd backend && python manage.py makemigrations --check --dry-run`

Expected: no changes detected.

- [ ] **Step 3: Run Django tests**

Run: `cd backend && python manage.py test`

Expected: Section 1D tests pass or Oracle setup is explicitly reported as a blocker.

- [ ] **Step 4: Run pytest suite**

Run: `cd backend && python -m pytest`

Expected: all tests pass or the exact Oracle-dependent blocker is reported.

- [ ] **Step 5: Verify Swagger and CORS**

Load `/api/docs/` and confirm JWT bearer security is documented. Confirm `CORS_ALLOWED_ORIGINS` contains only `http://localhost:5173`.

- [ ] **Step 6: Review repository diff**

Run: `git --no-pager diff --stat && git --no-pager diff --check`

Expected: no whitespace errors and only Section 1D files plus the approved prompt/plan are changed.
