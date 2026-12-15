# SHARK Section 1G: Frontend Authentication

## Goal

Add frontend authentication to the existing Vite React application:

- axios API client with in-memory access-token handling and refresh-token persistence
- one-attempt refresh behavior followed by logout on failed refresh
- auth context containing the current user, role, login, and logout
- React Hook Form + Zod login form
- protected and admin-only route guards
- role-based sidebar navigation
- Vitest coverage for login validation and backend error display

Stop after this section. Do not implement other features, pages, users management, stock, catalog, or purchase-order behavior.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`, Section 6:
  - API layer
  - Pages and routes
  - Layouts and guards
- Existing auth contract:
  - `POST /api/v1/auth/login/`
  - `POST /api/v1/auth/refresh/`
  - `POST /api/v1/auth/logout/`
  - `GET /api/v1/auth/me/`
- Skill: `using-superpowers`
- Skill: `brainstorming`
- Skill: `frontend-ui-engineering`

## Existing Code Inspected

- Frontend skeleton and routes: `frontend/src/app/router.tsx`
- Provider shell: `frontend/src/app/providers.tsx`
- Application entry: `frontend/src/app/App.tsx`
- Login placeholder: `frontend/src/features/auth/pages/LoginPage.tsx`
- Application layout: `frontend/src/layouts/AppLayout.tsx`
- Auth layout: `frontend/src/layouts/AuthLayout.tsx`
- Existing frontend tests: `frontend/src/app/router.test.tsx`, `frontend/src/layouts/AppLayout.test.tsx`, `frontend/src/layouts/AuthLayout.test.tsx`
- Backend login, refresh, logout, and current-user endpoints in `backend/apps/accounts/views.py`
- Backend login and user response types in `backend/apps/accounts/serializers.py`
- Backend consistent error shape in `backend/core/exceptions.py`

## Decisions and Assumptions

- Access token is stored only in memory in the axios/auth module. It must not use localStorage or sessionStorage.
- Refresh token is stored in `localStorage` under an explicit, centralized key.
- On application startup, restore the session by using the stored refresh token to obtain a new access token, then call `/auth/me/`.
- If no refresh token exists, the app is unauthenticated.
- If refresh or `/auth/me/` fails, clear the auth session and route login to `/login`.
- Login calls `/auth/login/`, stores the returned refresh token, sets the returned access token, and obtains the user from `/auth/me/`.
- On logout, attempt `POST /auth/logout/` only if the refresh token exists; always clear frontend auth state and tokens, even if the backend logout call fails.
- A backend 401 may trigger at most one refresh and retry of the original request. A 401 from login or refresh must not recursively refresh.
- A 401 caused by an expired or invalid refresh token logs out and redirects to `/login`.
- The frontend does not duplicate backend role permissions. It only hides unavailable sidebar items and guards routes for a better UX.
- The initial route behavior is:
  - `/` redirects to `/dashboard` when authenticated, otherwise `/login`
  - unauthenticated access to `/dashboard` redirects to `/login`
  - an authenticated storekeeper visiting `/users` or another admin route redirects or receives the existing 403-safe not-authorized result; 1G may use redirect to `/dashboard`
- Existing unimplemented pages may be omitted from the sidebar.

## Files Likely to Change

- `frontend/src/lib/api.ts`
- `frontend/src/lib/authTokens.ts`
- `frontend/src/types/auth.ts`
- `frontend/src/features/auth/api.ts`
- `frontend/src/features/auth/schemas.ts`
- `frontend/src/features/auth/context.tsx`
- `frontend/src/features/auth/hooks.ts`
- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/features/auth/pages/LoginPage.test.tsx`
- `frontend/src/app/providers.tsx`
- `frontend/src/app/router.tsx`
- `frontend/src/app/App.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- existing app and layout tests that assume unauthenticated placeholder behavior

Only create additional small auth modules when that improves separation; do not add unrelated features.

## Implementation Requirements

### Typed API Client

Create one axios client in `frontend/src/lib/` that:

- uses `VITE_API_BASE_URL` or, without a value, defaults to `http://localhost:8000/api/v1`
- sends `Authorization: Bearer <access-token>` when an access token is present
- sends JSON requests/responses consistently
- intercepts 401 responses
- tries refresh exactly once for an eligible request
- retries the original request once after a successful refresh
- logs out and redirects to `/login` when refresh fails
- avoids refreshing requests to `/auth/login/`, `/auth/refresh/`, and `/auth/logout/`
- exports typed `ApiError` handling from the `{ code, message, details }` response shape
- does not expose or return a refresh token in API types except where login/refresh response types require it

Use a separate plain refresh call or a refresh request without interceptors to prevent recursion.

### Auth Context

Create an auth context/provider that exposes at minimum:

```ts
type AuthContextValue = {
  user: AuthUser | null
  role: 'admin' | 'storekeeper' | null
  isAuthenticated: boolean
  isInitializing: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
}
```

The provider must:

- call `/auth/me/` after a successful startup refresh or login
- start unauthenticated when no refresh token exists
- remain in an initializing state until startup session restoration finishes
- store the access token in memory only
- clear the refresh token and access token on logout or failed session restoration
- prevent stale login responses or logout actions from updating state after unmount

### Login Page

Implement `LoginPage` with React Hook Form and Zod.

Validation:

- `username`: trimmed and required
- `password`: required
- field validation errors are shown inline and associated with each input using `aria-describedby`
- submit button shows a concise loading state and is disabled while submitting

Backend errors:

- map `details.username` and `details.password` to field errors
- map `details.detail`, `details.refresh`, and generic errors to a form-level message
- wrong credentials return the backend `message`, e.g. `Invalid username or password.`
- validation errors show backend field details instead of silently using only generic Zod text
- throttled responses show a clear request-limit message from `message` or a fallback
- preserve the backend `code`, `message`, and `details` internally for typed error handling

After successful login, navigate to `/dashboard`.

### Route Guards

Add two route guards:

- `ProtectedRoute`: waits through auth initialization, then redirects unauthenticated users to `/login`
- `AdminRoute`: allows `admin` only, otherwise redirects to `/dashboard`

Wrap `/dashboard` and future app routes with `ProtectedRoute`.

Add an `/users` route only if a real placeholder page exists; do not implement users management in this section. If no real users page is added, omit `/users` but keep `AdminRoute` available for future use.

### Sidebar and Layout

Update `AppLayout`:

- show the user name and role in the top bar or account area
- provide logout from the top bar/user menu
- keep the existing desktop sidebar and mobile drawer behavior
- sidebar items:
  - both roles: Overview (`/dashboard`)
  - admin only: Users (`/users`) only if a real users page is included
- omit nonexistent pages instead of adding dead navigation
- drawer stays keyboard accessible and closes through its existing close control or overlay

Storekeeper must not see admin-only links.

### Visual Requirements

- Preserve the existing neutral dashboard shell and no purple/indigo theme
- Use Tailwind and the existing component conventions
- Keep the login card centered through `AuthLayout`
- Use a restrained login card, clear title, labels, inputs, submit action, and inline/form-level errors
- Use semantic tokens or existing Tailwind slate/white patterns; avoid arbitrary pixel values
- Mobile-first and responsive at 320px, 768px, 1024px, and 1440px
- Prevent horizontal overflow
- Maintain visible keyboard focus
- No oversized cards, stock card-grid treatment, gradients, or stock page implementations

## Business Rules That Apply

- A wrong password is not a stock or ledger event
- Login is public
- `/auth/me/` and `/auth/logout/` require an active authenticated user
- Admin-only UI and route behavior must not be treated as backend security
- No sales, profit/revenue, stock, serial, or purchase-order behavior

## Security Requirements

- Access token remains memory-only
- Refresh token remains in localStorage
- Never log or render token values
- Never commit credentials or secrets
- Add only `VITE_API_BASE_URL` as public frontend configuration if needed
- The backend remains the role authority
- Backend `401`/`403` response handling must remain typed and consistent
- Clear auth state on invalid refresh or logout

## Acceptance Criteria

- Admin and storekeeper can log in against the running Django/Oracle backend
- The same account can refresh the session after a reload
- Wrong password displays a clear error on the login form
- Login field validation works in the browser and Vitest
- Backend `{code, message, details}` errors are mapped onto field or form-level login errors
- Protected routes redirect unauthenticated users to `/login`
- Storekeepers cannot reach admin-only routes
- Admin and storekeeper receive visibly different sidebars
- Admin can see Users only if the section includes a real `/users` route; otherwise no nonexistent Users link is shown
- Logout removes frontend tokens and returns to `/login`
- Access token is absent from localStorage
- A 401 refreshes once and retries the original request
- Failed refresh logs out and redirects to `/login`
- Vitest passes for login form validation and backend error display

## Checks to Run

After approval:

1. `cd frontend`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run test -- --run`
5. `npm run build`
6. `git --no-pager status --short --branch`
7. Backend minimum: `cd backend` and `python manage.py check`
8. Backend auth tests if available: `python manage.py test apps.accounts.tests.test_auth`
9. Runtime smoke:
   - `cd backend; python manage.py runserver`
   - `cd frontend; npm run dev`

Do not claim success without running these checks and reporting exact output.

## Exact Manual Test Steps

1. Start the Django server and the Vite server.
2. Open `http://localhost:5173/login`.
3. Submit empty fields.
4. Confirm required inline field errors appear.
5. Log in as the admin account.
6. Confirm navigation lands on `/dashboard`.
7. Confirm the sidebar includes Overview and, only if implemented, Users.
8. Reload the page.
9. Confirm the session is restored and `/dashboard` remains visible.
10. Log out and confirm `/login` is shown and protected routes redirect back to login.
11. Log in as the storekeeper account.
12. Confirm Overview is visible and no admin-only Users link is visible.
13. Log out and submit an incorrect password.
14. Confirm `Invalid username or password.` appears clearly on the form.
15. Test a 401 refresh by waiting for or forcing an expired access token; confirm one refresh and retry occurs.
16. Test failed refresh by removing or corrupting the refresh token; confirm logout and redirect to `/login`.
17. Resize to 320px, 768px, 1024px, and 1440px.
18. Confirm no horizontal overflow, the mobile drawer works, and the login page remains usable.
19. Watch both Django and Vite terminal output for errors.
