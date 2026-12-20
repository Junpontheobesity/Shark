# Authentication Session Persistence Regression

## Goal

Restore an existing authenticated session after a browser reload without allowing React StrictMode effect replay to issue competing refresh requests and log the user out.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`
- `systematic-debugging`
- `brainstorming`
- `test-driven-development`
- `incremental-implementation`

## Existing code inspected

- `frontend/src/features/auth/context.tsx` (`AuthProvider` startup restoration)
- `frontend/src/features/auth/api.ts` (`refreshSession`, `/auth/me/`, response interceptor)
- `frontend/src/lib/authTokens.ts` (in-memory access token and localStorage refresh token)
- `frontend/src/app/routeGuards.tsx` (`ProtectedRoute`)
- `frontend/src/main.tsx` (`StrictMode`)
- `backend/config/settings/base.py` and `backend/apps/accounts/tests/test_auth.py` (refresh rotation and blacklist behavior)
- Existing frontend auth and router tests

## Decisions and assumptions

- Use the already approved provider-level single-flight session restoration: share one restore promise across StrictMode effect replays.
- Keep access-token memory storage and refresh-token localStorage behavior unchanged.
- Only the active effect may update auth state or clear tokens after a failed restore. The shared restore performs token rotation and `/auth/me/` once.
- No backend, schema, role, or route-guard changes are needed.

## Files likely to change

- `frontend/src/features/auth/context.tsx`
- `frontend/src/features/auth/context.test.tsx` (new regression test)
- This prompt file

## Implementation requirements

- Add a test that renders `AuthProvider` under `StrictMode` with an existing refresh token and a mock refresh endpoint that rejects reuse of that token.
- Assert the protected dashboard remains accessible, only one restore/refresh and `/auth/me/` occur, and the rotated refresh token remains stored.
- Cache the startup restore promise across the development-only effect setup/cleanup/setup sequence.
- Prevent a cancelled effect's failure handler from clearing tokens or changing auth state owned by the active effect.
- Preserve existing logout, refresh-failure, provider initialization, and route protection behavior.
- Do not disable StrictMode, change token storage, weaken authentication, log token values, or add temporary workarounds.

## Business rules

- JWT access tokens remain in memory; the rotating refresh token remains in localStorage.
- Authenticated user state is restored only after the backend validates the session through `/auth/me/`.
- Existing authorization and role behavior remains unchanged.

## Security requirements

- Do not expose, log, or persist access tokens beyond current behavior.
- Do not bypass the backend `/auth/me/` validation or alter protected routes.
- Continue clearing tokens when the active restore genuinely fails.

## Acceptance criteria

- The StrictMode regression test fails against the current implementation and passes after the fix.
- A reload with a valid refresh token resolves to the authenticated user without redirecting to `/login`.
- Refresh failure still clears tokens and leaves protected routes inaccessible.
- Existing authentication and routing tests, frontend typecheck, lint, and build pass.
- No unrelated worktree changes are modified.

## Checks

- `npm run test -- --run src/features/auth/context.test.tsx src/features/auth/api.test.ts src/app/router.test.tsx`
- `npm run test -- --run`
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- `python manage.py check` from `backend/`

## Manual test steps

1. Start the Django server and frontend dev server; watch both terminals for errors.
2. Open the frontend on one consistent host (`localhost` or `127.0.0.1`), sign in, and open the dashboard.
3. Reload the browser while remaining on the same host.
4. Confirm the application briefly shows its session-restoration state, then returns to the dashboard without showing the login page.
5. In browser Network tools, confirm one successful `POST /api/v1/auth/refresh/` followed by one successful `GET /api/v1/auth/me/`. Do not copy or disclose token values.
6. Confirm a genuinely invalid/expired refresh token still results in the login page and does not expose protected content.
