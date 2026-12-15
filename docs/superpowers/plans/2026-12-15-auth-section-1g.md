# Frontend Authentication Section 1G Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add SHARK frontend login, session restoration, refresh-on-401, route guards, role-based navigation, and focused auth tests.

**Architecture:** Keep token and API concerns in small `lib` and `features/auth` modules; expose auth state through one React context; keep routes and layouts thin. Forms use React Hook Form + Zod, and API errors use a typed `{ code, message, details }` shape.

**Tech Stack:** React, TypeScript, React Router, axios, React Hook Form, Zod, Tailwind CSS, Vitest, React Testing Library.

**Spec:** `prompts/auth-section-1g.md`

## Global Constraints

- Access token is memory-only; refresh token is in `localStorage`.
- Every backend-protected route requires authentication; only admins may enter admin-only routes.
- Frontend role checks are cosmetic; backend permissions remain authoritative.
- 401 refresh is attempted once, then the original request is retried once.
- Failed refresh logs out and redirects to `/login`.
- No sales, stock, purchase-order, catalog, serial, or revenue/profit implementation is in scope.
- Backend errors use `{ code, message, details }`.
- UI stays responsive at 320px, 768px, 1024px, and 1440px.

## Review Focus

- Login form validation: verify empty username/password show inline field errors.
- Backend credential failure: verify `not_authenticated` maps to a clear form-level `Invalid username or password.` message.
- Session restoration: verify a reload with a refresh token restores `/auth/me/` and a reload without one stays unauthenticated.
- Role guards: verify a storekeeper is redirected away from admin-only routes and cannot see Users navigation.
- 401 refresh: verify exactly one refresh and one original-request retry, while refresh failure clears auth and redirects once.

---

### Task 1: API Types and One-Refresh Axios Client

**Files:**
- Create: `frontend/src/types/auth.ts`
- Create: `frontend/src/lib/authTokens.ts`
- Create: `frontend/src/lib/api.ts`
- Create: `frontend/src/features/auth/api.ts`
- Test: `frontend/src/features/auth/api.test.ts`

**Interfaces:**
- Consumes: backend login, refresh, logout, and `/auth/me/` response contracts.
- Produces: `AuthUser`, `AuthLoginResponse`, `AuthRefreshResponse`, `ApiError`, `apiClient`, `setAccessToken`, `getAccessToken`, `clearAccessToken`, `getRefreshToken`, `setRefreshToken`, `clearRefreshToken`.

- [ ] **Step 1: Write failing tests for login, `/auth/me/`, refresh, and 401 behavior.**
  - Verify login sends username/password and returns typed tokens.
  - Verify `/auth/me/` sends `Authorization: Bearer <access-token>`.
  - Verify one 401 refreshes, then retries the original request once.
  - Verify refresh failure clears tokens and does not retry refresh recursively.

- [ ] **Step 2: Run the focused auth API tests and verify they fail before implementation.**
  - Run: `cd frontend && npm run test -- --run src/features/auth/api.test.ts`
  - Expected: FAIL because auth API modules do not exist.

- [ ] **Step 3: Implement centralized token helpers and typed auth API functions.**
  - Export `AuthUser` with `id`, `username`, `full_name`, `email`, `role`, and `is_active`.
  - Store only refresh tokens in localStorage; keep access tokens in a module variable.
  - Implement login, refresh, logout, and `/auth/me/` functions under `features/auth/api.ts`.
  - Preserve backend `{ code, message, details }` fields in `ApiError`.

- [ ] **Step 4: Implement the axios client with one refresh/retry and logout redirect.**
  - Attach access tokens to normal API requests.
  - Exclude login, refresh, and logout endpoints from 401 refresh.
  - Call refresh only once per original request.
  - On refresh failure, clear both token stores and dispatch the auth provider to unauthenticated state.

- [ ] **Step 5: Run focused API tests and verify they pass.**
  - Run: `cd frontend && npm run test -- --run src/features/auth/api.test.ts`
  - Expected: PASS.

### Task 2: Auth Context and Login Form

**Files:**
- Create: `frontend/src/features/auth/context.tsx`
- Create: `frontend/src/features/auth/schemas.ts`
- Modify: `frontend/src/features/auth/pages/LoginPage.tsx`
- Create: `frontend/src/features/auth/pages/LoginPage.test.tsx`
- Modify: `frontend/src/app/providers.tsx`

**Interfaces:**
- Consumes: auth API functions and token helpers from Task 1.
- Produces: `AuthProvider`, `useAuth`, `loginSchema`, `LoginFormValues`.

- [ ] **Step 1: Write failing Vitest cases for login validation and backend error display.**
  - Verify empty username/password show `Username is required.` and `Password is required.`.
  - Verify a mock `not_authenticated` error renders `Invalid username or password.` on the form.
  - Verify field-level `details.username` and `details.password` map to their inputs when present.

- [ ] **Step 2: Run focused login tests and verify they fail before implementation.**
  - Run: `cd frontend && npm run test -- --run src/features/auth/pages/LoginPage.test.tsx`
  - Expected: FAIL because LoginPage and auth context behavior are not implemented.

- [ ] **Step 3: Implement Zod login schema and React Hook Form submission.**
  - Trim username and require a non-empty username.
  - Require a non-empty password.
  - Associate field errors with inputs using `aria-describedby`.
  - Disable submission and show a loading label while login is pending.

- [ ] **Step 4: Implement auth context startup restoration, login, and logout.**
  - If refresh token is absent, set unauthenticated state without calling refresh.
  - If refresh token exists, refresh access, then call `/auth/me/`.
  - Clear all auth state if startup refresh or `/auth/me/` fails.
  - Store refresh token and access token only at their respective boundaries.
  - Call logout API when available and always clear frontend auth state.

- [ ] **Step 5: Map backend details onto login form field or root errors.**
  - Map `details.username` and `details.password` to field errors.
  - Map generic details and `not_authenticated` to a form-level message.
  - Keep `message` as the primary visible text.

- [ ] **Step 6: Run focused login tests and verify they pass.**
  - Run: `cd frontend && npm run test -- --run src/features/auth/pages/LoginPage.test.tsx`
  - Expected: PASS.

### Task 3: Guards, Router, and Role-Based Sidebar

**Files:**
- Create: `frontend/src/app/routeGuards.tsx`
- Modify: `frontend/src/app/router.tsx`
- Modify: `frontend/src/app/App.tsx`
- Modify: `frontend/src/layouts/AppLayout.tsx`
- Modify: `frontend/src/layouts/AppLayout.test.tsx`
- Modify: `frontend/src/app/router.test.tsx`

**Interfaces:**
- Consumes: `useAuth` from Task 2.
- Produces: `ProtectedRoute`, `AdminRoute`.

- [ ] **Step 1: Update route tests for protected redirect and admin-role behavior.**
  - Verify unauthenticated `/dashboard` redirects to `/login`.
  - Verify authenticated storekeeper cannot enter `AdminRoute` and redirects to `/dashboard`.
  - Verify authenticated admin can enter `AdminRoute`.

- [ ] **Step 2: Run route tests and verify they fail before guard implementation.**
  - Run: `cd frontend && npm run test -- --run src/app/router.test.tsx src/layouts/AppLayout.test.tsx`
  - Expected: FAIL because auth-aware guards and sidebar behavior do not exist.

- [ ] **Step 3: Implement `ProtectedRoute` and `AdminRoute`.**
  - Wait for `isInitializing` before making redirect decisions.
  - Redirect unauthenticated users to `/login`.
  - Redirect non-admin users to `/dashboard`.

- [ ] **Step 4: Update router and providers with auth restoration.**
  - Wrap `/dashboard` with `ProtectedRoute`.
  - Keep `/login` public.
  - Redirect `/` based on auth state.
  - Wrap the app provider tree with `AuthProvider`.

- [ ] **Step 5: Update sidebar and top bar.**
  - Show Overview to both roles.
  - Omit nonexistent Users navigation.
  - Show current user name and role.
  - Add working logout.
  - Preserve the existing desktop sidebar and accessible mobile drawer.

- [ ] **Step 6: Run route and layout tests and verify they pass.**
  - Run: `cd frontend && npm run test -- --run src/app/router.test.tsx src/layouts/AppLayout.test.tsx`
  - Expected: PASS.

### Task 4: Full Frontend Verification and Manual Smoke

**Files:**
- Modify only as required for test/type/build regressions.

- [ ] **Step 1: Run frontend typecheck and lint.**
  - Run: `cd frontend && npm run typecheck && npm run lint`
  - Expected: both commands exit successfully.

- [ ] **Step 2: Run the full frontend test suite.**
  - Run: `cd frontend && npm run test -- --run`
  - Expected: all Vitest tests pass.

- [ ] **Step 3: Build the frontend.**
  - Run: `cd frontend && npm run build`
  - Expected: production build completes successfully.

- [ ] **Step 4: Run backend checks relevant to authentication.**
  - Run: `cd backend && python manage.py check`
  - Expected: Django system check reports no issues.
  - Run: `cd backend && python manage.py test apps.accounts.tests.test_auth`
  - Expected: existing auth tests pass against the configured Oracle environment.

- [ ] **Step 5: Start both runtime servers and report exact manual steps.**
  - Start: `cd backend && python manage.py runserver`
  - Start: `cd frontend && npm run dev`
  - Verify admin and storekeeper login, wrong-password feedback, role-specific sidebar, reload restoration, logout, and one-refresh behavior against Oracle.
