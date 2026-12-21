# SHARK Phase 8B — Final Cross-Screen Review

## Goal

Verify the completed SHARK frontend across responsive widths, keyboard interactions, reduced motion, UI states, and Admin/Storekeeper flows. Fix only concrete defects reproduced in browser or automated tests.

## Skills and design docs read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
- Frontend implementation plan: `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- Implementation progress: `docs/IMPLEMENTATION-PROGRESS.md`
- Browser testing workflow

## Existing implementation inspected

- Application shell and role navigation
- Route guards and route configuration
- Login and auth context
- Shared DataTable and QueryState components
- Feature pages and existing focused test suites
- Phase 6B Receive Stock implementation and tests

## Decisions and assumptions

- Browser verification precedes source changes.
- No implementation change is made without a concrete reproduced defect.
- Existing APIs, routes, permissions, JWT behavior, database configuration, and dependencies remain unchanged.
- Phase 6B remains ACTIVE and is not completed or changed by this checkpoint.
- Phase 8B is stopped for review after each checkpoint slice.

## Checkpoints

1. Auth shell and application shell.
2. Dashboard and reports.
3. Catalog and suppliers.
4. Purchase orders and stock workflows.
5. User management and role matrix.
6. Demonstrated-defect fixes.
7. Final verification.

## Manual test matrix

Widths:

- 320px
- 375px
- 768px
- 1024px
- 1440px
- One short-height viewport

Interaction matrix:

- Keyboard-only navigation
- Focus order and focus restoration
- Drawer open, close, Escape, and tab containment
- Reduced-motion setting
- Loading, empty, error, success, and confirmation states
- Admin and Storekeeper flows
- Login, logout, session restoration, and role guards

## Acceptance criteria

- No horizontal page overflow or clipped controls.
- Essential fields remain visible.
- Dialogs and popovers fit the viewport.
- Keyboard focus is logical and trapped/restored where required.
- Reduced-motion disables unnecessary movement.
- Loading, empty, error, success, and confirmation states remain usable.
- Admin and Storekeeper navigation matches backend permissions.
- No API, backend, route, dependency, or database changes.

## Reuse existing tests

- `frontend/src/app/router.test.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/features/auth/pages/LoginPage.test.tsx`
- `frontend/src/features/auth/context.test.tsx`
- Feature page test suites for every routed screen

## Verification commands

```text
cd frontend
npm test -- --run
npm run typecheck
npm run lint
npm run build
```

```text
cd backend
python manage.py check
python manage.py test apps.accounts.tests.test_auth --keepdb
```

```text
git diff --check
```
