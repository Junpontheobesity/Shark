# Authentication Login Error & Session Race Fix

## Goal

Fix the login failure and misleading error reporting on `/login` so users can sign in reliably against the SHARK backend, receive a clear error message when the backend API is unreachable or blocked by CORS, honor `VITE_API_BASE_URL` from the repository-root `.env`, and prevent an in-flight startup session restoration from overwriting or blocking an interactive login.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md` (Phase 8B — Final cross-screen review is currently active)
- `docs/api/openapi.yml`
- `.agents/skills/` inspected (no animation or Swift skills required for this authentication defect fix)

## Existing code inspected

- `frontend/src/features/auth/pages/LoginPage.tsx` and `frontend/src/features/auth/pages/LoginPage.test.tsx`
- `frontend/src/features/auth/api.ts` and `frontend/src/features/auth/api.test.ts`
- `frontend/src/features/auth/context.tsx` and `frontend/src/features/auth/context.test.tsx`
- `frontend/src/lib/authTokens.ts` and `frontend/src/types/auth.ts`
- `frontend/src/app/routeGuards.tsx`, `frontend/src/app/router.tsx`, and `frontend/src/app/router.test.tsx`
- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/vite.config.ts`
- `.env.example` and local `.env` (non-secret keys and origins)
- `backend/apps/accounts/views.py`, `backend/apps/accounts/serializers.py`, `backend/core/exceptions.py`, and `backend/config/settings/base.py`
- Live local process/port state and Oracle connectivity (`manage.py check`, `manage.py check_oracle_connection`, `manage.py showmigrations`)

## Root causes identified

1. **SHARK Django backend is not running on port `8000`:**
   - Vite (`frontend`) is running on `localhost:5173` and Oracle is healthy on `localhost:1521/freepdb1` (active admin accounts in Oracle: `admin1`, `meow`).
   - Nothing is listening on `localhost:8000` (port `8001` is running an unrelated Django project outside SHARK), so `POST http://localhost:8000/api/v1/auth/login/` fails with `ERR_CONNECTION_REFUSED`.
2. **Unreachable API / CORS network failures are masked as `"An unexpected error occurred."`:**
   - In `frontend/src/features/auth/api.ts`, `toApiError()` treats Axios errors without an HTTP response (`!error.response`) the same as HTTP `500`, returning `code: 'unexpected_error'` and `message: 'An unexpected error occurred.'`, which `LoginPage` displays verbatim instead of telling the user the SHARK backend could not be reached.
3. **Vite does not load `VITE_API_BASE_URL` from the repository-root `.env`:**
   - `.env.example` and `.env` live at the repository root (`BASE_DIR.parent / ".env"`), while `frontend/vite.config.ts` omits `envDir: '..'`, causing Vite to ignore `VITE_API_BASE_URL` in the root `.env`.
4. **Localhost vs `127.0.0.1` CORS origin mismatch in local dev:**
   - `DJANGO_ALLOWED_HOSTS` permits both `localhost` and `127.0.0.1`, while local `CORS_ALLOWED_ORIGINS` only lists `http://localhost:5173`, causing browser CORS network failures if `/login` is opened via `http://127.0.0.1:5173`.
5. **Startup session-restore race against interactive login in `AuthProvider`:**
   - `/login` renders without waiting for `isInitializing`. If `localStorage` holds a stale `shark.refreshToken` and `restoreSession()` settles after the user submits `login()`, `login()` neither clears `isInitializing` nor invalidates the stale restore handler, allowing the failed restore callback to call `clearTokens()` and `setUser(null)` and kick the freshly authenticated user back to `/login`.

## Decisions and assumptions

- Keep all backend auth endpoints, JWT rotation/blacklisting, `localStorage` refresh-token storage, and Oracle schema unchanged.
- Set `envDir: '..'` in `frontend/vite.config.ts` while keeping Vite's default `VITE_` prefix filter so backend secrets (`DJANGO_*`, `ORACLE_*`) never enter the frontend bundle.
- In `toApiError()`, detect Axios errors without `error.response` and return `code: 'network_error'` with a clear, non-sensitive message: `'Cannot reach the SHARK server. Make sure the backend API is running.'`.
- In `AuthProvider`, track an auth operation sequence counter so any interactive `login()` or `logout()` invalidates an in-flight startup `restoreSession()` result and marks `isInitializing` as `false` once `login()` or `logout()` completes.
- Update `.env.example` comment/example for `CORS_ALLOWED_ORIGINS` (`http://localhost:5173,http://127.0.0.1:5173` in `.env` locally without touching secrets; keep `.env.example` secret-free per Section 10) and start the SHARK Django backend on `127.0.0.1:8000` during verification.
- Preserve all existing dirty worktree files.

## Files likely to change

- `frontend/src/features/auth/api.ts` — distinguish network/unreachable-backend errors (`!error.response`) in `toApiError()`
- `frontend/src/features/auth/api.test.ts` — add unit test covering network/no-response Axios errors
- `frontend/src/features/auth/context.tsx` — guard startup `restoreSession()` completion against a concurrent `login()` / `logout()` and clear `isInitializing` when `login()` / `logout()` establishes state
- `frontend/src/features/auth/context.test.tsx` — add regression test where an in-flight startup refresh fails after `login()` succeeds, verifying tokens, user state, and `/dashboard` access are preserved
- `frontend/src/features/auth/pages/LoginPage.test.tsx` — add test verifying unreachable-backend `network_error` renders clearly in the login alert
- `frontend/vite.config.ts` — add `envDir: '..'` so root `.env` `VITE_API_BASE_URL` is respected
- `local .env` (gitignored, non-secret `CORS_ALLOWED_ORIGINS` line only) — include `http://127.0.0.1:5173` alongside `http://localhost:5173`

## Implementation requirements

- In `toApiError(error)`:
  - When `axios.isAxiosError(error)` and `!error.response`, return:
    ```ts
    new ApiError({
      code: 'network_error',
      message: 'Cannot reach the SHARK server. Make sure the backend API is running.',
      details: {},
    })
    ```
  - Preserve existing mapping for `401` and all structured `{ code, message, details }` backend error responses.
- In `AuthProvider`:
  - Increment an `authEpoch` ref on `login()`, `logout()`, and `shark:auth-logout`.
  - In startup `getRestorePromise().then(...)`, ignore both resolve and reject callbacks if `cancelled` is true or `authEpoch.current !== restoreEpoch`.
  - When `login()` succeeds (or `logout()` finishes), ensure `setIsInitializing(false)` is also set on mounted state so `ProtectedRoute` never blocks on `"Restoring session..."`.
- In `frontend/vite.config.ts`:
  - Add `envDir: '..'` to `defineConfig({ ... })`. Do not widen `envPrefix`.
- Update `CORS_ALLOWED_ORIGINS` in local `.env` to `http://localhost:5173,http://127.0.0.1:5173` without reading, printing, or modifying any secret variables.

## Visual interpretation

- No layout, typography, spacing, color, or responsiveness changes to `AuthLayout` or `LoginPage`.
- The existing `role="alert"` banner on `LoginPage` (`border-out-of-stock-border bg-out-of-stock-bg px-3 py-2.5 text-sm text-out-of-stock break-words`) continues to render form-level authentication and network errors cleanly from `320px` through desktop viewports.

## Business rules that apply

- No stock, catalog, purchase-order, or ledger business rules are altered.
- No sales features, schema changes, or new endpoints are introduced.

## Security requirements

- Public endpoints remain `/api/v1/auth/login/` and `/api/v1/auth/refresh/` only; `/api/v1/auth/me/` and `/api/v1/auth/logout/` continue to require an active authenticated user (`IsActiveUser`).
- Both `ADMIN` and `STOREKEEPER` roles authenticate through the same login flow; backend role enforcement remains authoritative.
- Access tokens remain in memory only; refresh tokens remain in `localStorage` (`shark.refreshToken`) per approved v1 rules.
- Only `VITE_`-prefixed public configuration may reach the frontend bundle; never expose or commit `DJANGO_SECRET_KEY`, `ORACLE_PASSWORD`, or tokens.
- CORS remains restricted strictly to local frontend dev origins (`http://localhost:5173` and `http://127.0.0.1:5173`).

## Acceptance criteria

- When the backend API is unreachable, submitting `/login` displays `"Cannot reach the SHARK server. Make sure the backend API is running."` instead of `"An unexpected error occurred."`.
- When the SHARK backend is running on port `8000`, active users can sign in from both `http://localhost:5173/login` and `http://127.0.0.1:5173/login` and reach `/dashboard`.
- A slow or failing startup refresh from a stale `shark.refreshToken` cannot clear tokens or log out a user who completes an interactive login while that restore request was in flight.
- `VITE_API_BASE_URL` in the repository-root `.env` is loaded by Vite without exposing non-`VITE_` variables.
- All existing auth, router, typecheck, lint, build, and Django checks pass, and unrelated dirty worktree changes remain untouched.

## Checks to run

Frontend (`frontend/`):
- `npm run test -- --run src/features/auth/api.test.ts src/features/auth/context.test.tsx src/features/auth/pages/LoginPage.test.tsx src/app/router.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Backend (`backend/`):
- `.\venv\Scripts\python.exe manage.py check`
- `.\venv\Scripts\python.exe manage.py test apps.accounts.tests.test_auth --keepdb`

Git:
- `git diff --check`

## Exact manual test steps expected after implementation

1. **Start both SHARK servers** (note: port `8000` must run SHARK's backend, not another project on `8001`):
   - Terminal 1 (`backend/`): `.\venv\Scripts\python.exe manage.py runserver 8000`
   - Terminal 2 (`frontend/`): `npm run dev`
   - Watch both terminals for errors.
2. **Verify unreachable-server message:**
   - Stop Terminal 1 (`Ctrl+C`), open `http://localhost:5173/login`, enter a username and password, and click **Sign in**.
   - Confirm the alert banner displays: `Cannot reach the SHARK server. Make sure the backend API is running.`
3. **Verify invalid credentials (`401`):**
   - Restart Terminal 1 (`.\venv\Scripts\python.exe manage.py runserver 8000`).
   - On `http://localhost:5173/login`, enter `admin1` and an incorrect password, then click **Sign in**.
   - Confirm the alert banner displays: `Invalid username or password.`
4. **Verify Admin login & session persistence:**
   - Sign in on `http://localhost:5173/login` with an active admin account (local Oracle currently has `admin1` and `meow`) and its password.
   - Confirm navigation to `/dashboard` and Admin sidebar items (including **Users** and **New purchase order**) appear.
   - Reload the browser and confirm the session stays on `/dashboard` without redirecting to `/login`.
5. **Verify Storekeeper login & role restrictions:**
   - As Admin on `/users`, create or confirm an active `STOREKEEPER` user, then sign out.
   - Sign in as the `STOREKEEPER` user on `/login`; confirm navigation to `/dashboard`, confirm `/users` redirects to `/dashboard`, and confirm admin-only POST/PATCH endpoints return `403`.
6. **Postman / curl API sanity check:**
   - `POST http://localhost:8000/api/v1/auth/login/` with header `Content-Type: application/json` and body `{"username": "admin1", "password": "<your-password>"}` → expect `200 OK` with `{"access": "...", "refresh": "..."}`.
