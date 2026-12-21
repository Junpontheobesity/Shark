# Sign-in component integration

## Goal

Integrate the supplied clean-minimal sign-in concept as a reusable component at `frontend/src/components/ui/clean-minimal-sign-in.tsx` and use it in SHARK's existing `/login` flow. Preserve real username/password JWT authentication and the Phase 8A-approved SHARK visual identity.

## Skills and design documents read

- `using-superpowers`, `brainstorming`, `impeccable`, and `frontend-ui-engineering`
- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/superpowers/specs/2026-12-21-clean-minimal-sign-in-design.md`
- `prompts/phase-8a-login-refinement.md`
- `docs/api/openapi.yml`

## Existing code inspected

- `frontend/components.json`, `frontend/package.json`, `frontend/tsconfig.app.json`, and `frontend/vite.config.ts`
- `frontend/src/index.css`
- `frontend/src/layouts/AuthLayout.tsx` and `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/features/auth/pages/LoginPage.tsx` and its tests
- Existing auth schema, API/context, router, and login route
- Existing `/login` browser rendering

## Decisions and assumptions

- The project already supports shadcn-style structure, Tailwind, TypeScript, and `@/components/ui`; no setup or CLI work is needed.
- Component default path: `frontend/src/components/ui`. Styles are configured at `frontend/src/index.css`.
- `lucide-react` is already a dependency; do not reinstall it or add packages.
- Use the component's structure and Lucide icon treatment, adapted to SHARK's existing dark, GIF-backed login. Do not copy the demo's `alert()` or placeholder copy.
- The public login API accepts `username` and `password`; email validation and OAuth/social login are not supported.
- Omit the unsupported forgot-password and social-provider buttons rather than presenting nonfunctional actions.
- Preserve unrelated dirty worktree changes.

## Files likely to change

- `frontend/src/components/ui/clean-minimal-sign-in.tsx` — new presentational component
- `frontend/src/features/auth/pages/LoginPage.tsx` — use the component with existing form/auth state
- `frontend/src/features/auth/pages/LoginPage.test.tsx` — focused rendering and interaction coverage
- `docs/IMPLEMENTATION-PROGRESS.md` — record this separately approved follow-up after implementation starts and after review

Avoid changing `AuthLayout`, API/auth context, backend, routes, dependencies, or the database unless implementation evidence shows a necessary, approved reason.

## Implementation requirements

- Keep business/authentication logic in the existing auth feature; keep the shared component presentational and typed.
- Use current form validation, username trimming, API field/form errors, pending state, password visibility, and successful navigation to `/dashboard`.
- Use semantic labels and buttons, visible keyboard focus, accessible error associations, and reduced-motion-safe transitions.
- Keep the existing SHARK mark, login wording, animated GIF, dark translucent card, and theme palette.
- Keep controls at least 44px high and ensure the card/form remains usable from 320px through desktop widths.
- Do not fetch logo/image assets or use remote image URLs. No photos or OAuth logos are needed.

## Business rules

No inventory business rules are involved. Do not introduce any stock, catalog, or sales behavior.

## Security and role access

- `/login` remains the unauthenticated entry point; no new roles or protected routes.
- Send only the existing `username` and `password` fields to the public login endpoint.
- Preserve access/refresh token handling and storage exactly as currently implemented.
- Never display tokens or secrets. Do not add client-side role enforcement or social authentication.
- Admin and storekeeper accounts continue through the same login form; permissions remain enforced by existing route guards and the backend.

## Visual interpretation

Treat the supplied component as a structural reference, not as SHARK's new visual direction. The result remains a compact, centered SHARK login card over the existing full-bleed pixel-art GIF. Retain the current navy/white palette, Inter typography, restrained radius and shadow, and existing spacing hierarchy. Integrate the simple icon-led field treatment without introducing a white full-screen surface, unsupported gradient styling, new imagery, or changed copy.

Responsive behavior must preserve the existing 320px minimum width, allow vertical scrolling on short viewports, prevent horizontal overflow, and keep fields, errors, and submit action visible/reachable. Preserve existing layout at wider breakpoints rather than forcing pixel-perfect duplication of the supplied sample.

## Acceptance criteria

- The new component is located at `frontend/src/components/ui/clean-minimal-sign-in.tsx` and is used by the real `/login` page.
- Successful login still uses SHARK's existing username/password JWT flow and navigates to `/dashboard`.
- Required-field, backend field/form, throttling, and unexpected errors remain visible.
- Password reveal, submit pending state, keyboard order, focus indication, and reduced-motion behavior remain intact.
- No fake `alert()`, unsupported forgot-password action, social-login controls, remote logos, new routes, APIs, dependencies, or backend changes.
- The existing GIF-backed SHARK login appearance remains consistent with the accepted Phase 8A direction.
- No unrelated worktree changes are lost or overwritten.

## Checks

- Focused `LoginPage` and `AuthLayout` Vitest tests
- Frontend typecheck: `npm run typecheck`
- Frontend lint: `npm run lint`
- Frontend build: `npm run build`
- Django system check: `python manage.py check`
- `git diff --check`
- Browser inspection at 320px, 375px, 768px, 1024px, and 1440px

## Exact manual test steps

1. Start the Django and frontend dev servers and open `http://localhost:5173/login`.
2. At 320px, 375px, 768px, 1024px, and 1440px, confirm the SHARK card, GIF, fields, errors, and submit action remain usable without horizontal overflow.
3. Submit an empty form and confirm username/password validation appears and is associated with each field.
4. Enter an invalid password and confirm the API error is visible; toggle password visibility and confirm it can be hidden again.
5. Sign in with an Admin account and a Storekeeper account; confirm both use the same login flow and reach their expected guarded experience.
6. Confirm pending feedback appears while login is in flight, then inspect both dev-server terminals for errors.
