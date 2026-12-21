# SHARK Phase 8A — Login Refinement

## Goal

Refine the existing login experience while preserving the current authentication behavior and animated GIF direction.

## Skills and design docs read

- Frontend UI engineering
- Test-driven development
- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`

## Existing code inspected

- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/features/auth/pages/LoginPage.test.tsx`
- `frontend/src/features/auth/context.test.tsx`
- `frontend/src/features/auth/schemas.ts`
- `frontend/src/features/auth/authContext.ts`
- `frontend/src/features/auth/context.tsx`
- `frontend/src/features/auth/api.ts`
- `frontend/src/app/router.tsx`
- `frontend/public/bg_login.gif`

## Decisions and assumptions

- Preserve the existing dark navy/GIF direction.
- Keep SHARK identity compact and functional.
- Use an opaque card fallback only for `backdrop-filter` compatibility.
- Do not add overlays, routes, dependencies, backend behavior, or auth state changes.
- Keep 44px form controls.

## Files likely to change

- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/features/auth/pages/LoginPage.test.tsx`
- `frontend/src/features/auth/context.test.tsx`
- `docs/IMPLEMENTATION-PROGRESS.md`

## Implementation requirements

- Add a compact SHARK wordmark and optional `INVENTORY MANAGEMENT` subtitle above the Login heading.
- Keep Login as the primary heading.
- Improve card opacity and add a stronger visible border.
- Preserve `bg_login.gif`, card centering, and desktop maximum width.
- Add a reliable opaque fallback without a full-screen dark overlay.
- Improve input border, label, placeholder, text, and focus contrast.
- Preserve the 44px control height and password visibility button.
- Preserve the white submit button and navy text.
- Keep the submit button and errors reachable on short/narrow viewports.
- Add `motion-reduce` handling for transitions and remove submit active translation in reduced-motion mode.

## Authentication behavior

- Preserve the login API contract and inline Zod validation.
- Preserve username trimming and the 150-character limit.
- Preserve password required validation.
- Preserve access token module-memory storage and refresh token localStorage behavior.
- Preserve refresh rotation and one-time 401 retry behavior.
- Preserve role normalization, `/auth/me/`, protected routes, `/login`, and navigation to `/dashboard`.
- Preserve password visibility and API/field error mapping.

## Acceptance criteria

- GIF remains visible and is hidden under `prefers-reduced-motion`.
- Login card remains readable and uses a backdrop-filter fallback.
- No full-screen overlay or horizontal overflow at 320px.
- SHARK identity is compact and visible.
- Controls preserve keyboard and accessibility behavior.
- Existing login and authentication behavior passes focused tests.
- No backend, API, route, dependency, or database behavior changes.

## Checks to run

- Focused Vitest authentication tests
- Full frontend Vitest suite
- Frontend typecheck
- Frontend lint
- Frontend production build
- Relevant Django account authentication tests
- Django system check
- `git diff --check`

## Manual test steps

1. Start backend and frontend dev servers.
2. Open `/login` at 320px, 375px, 768px, 1024px, and 1440px.
3. Confirm no overflow and that card, fields, errors, and submit remain reachable.
4. Test valid admin and storekeeper credentials.
5. Test invalid credentials, validation errors, throttling, password visibility, and Enter submission.
6. Enable reduced-motion and confirm the GIF and unnecessary transitions are suppressed while controls remain functional.
