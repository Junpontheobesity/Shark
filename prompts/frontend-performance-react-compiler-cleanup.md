---
goal: Reduce the initial frontend bundle with route-based code splitting and resolve all five existing React Compiler warnings without changing application behavior.
skills_and_design_docs_read:
  - AGENTS.md
  - docs/DESIGN.md frontend architecture and responsive/usability sections
  - Phase 1 and Phase 2 review findings
  - incremental-implementation
  - code-review-and-quality
existing_code_inspected:
  - frontend/src/app/router.tsx
  - frontend/src/app/router.test.tsx
  - frontend/src/app/App.tsx
  - frontend/src/app/routeGuards.tsx
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AuthLayout.tsx
  - frontend/src/components/RouteTransition.tsx
  - frontend/src/components/QueryState.tsx
  - frontend/src/components/CatalogImageField.tsx
  - frontend/src/components/CatalogImageField.test.tsx
  - frontend/src/features/categories/components/CategoryDialog.tsx
  - frontend/src/features/suppliers/components/SupplierDialog.tsx
  - frontend/src/features/products/pages/ProductFormPage.tsx
  - frontend/src/features/products/pages/ProductFormPage.test.tsx
  - frontend/package.json
decisions_or_assumptions:
  - React.lazy and Suspense are sufficient for route splitting; no new dependency is needed.
  - Page imports will move from static router imports to lazily loaded route elements.
  - AuthLayout and AppLayout are not feature routes and may remain as static layout imports.
  - Login and root/auth routes will use the existing auth layout and a route-level loading fallback.
  - Authenticated feature pages will load inside AppLayout so route guards, redirects, and route transitions remain intact.
  - The existing LoadingState and RouteTransition components are reused rather than replaced.
  - The baseline production JavaScript chunk is 839,303 bytes and the baseline test suite has 42 files/164 tests.
  - React Hook Form useWatch will replace problematic form.watch calls in the three dialogs/forms.
  - CatalogImageField preview state will be derived or synchronized through non-rendering effects only. It will not use synchronous state updates merely to reset derived preview state.
  - Existing image upload validation, object URL cleanup, existing-image fetching, remove behavior, and form submission behavior remain unchanged.
  - The worktree contains unrelated modifications and this prompt limits changes to router, React Compiler warning files, tests needed for their behavior, and the implementation prompt.
files_likely_to_change:
  - frontend/src/app/router.tsx
  - frontend/src/app/router.test.tsx
  - frontend/src/features/categories/components/CategoryDialog.tsx
  - frontend/src/features/suppliers/components/SupplierDialog.tsx
  - frontend/src/features/products/pages/ProductFormPage.tsx
  - frontend/src/components/CatalogImageField.tsx
  - frontend/src/components/CatalogImageField.test.tsx
  - frontend/src/features/categories/components/CategoryDialog.test.tsx, if present or needed
  - frontend/src/features/suppliers/components/SupplierDialog.test.tsx, if present or needed
  - frontend/src/features/products/pages/ProductFormPage.test.tsx
implementation_requirements:
  - Replace static feature-page imports in app/router.tsx with React.lazy imports.
  - Wrap route elements with Suspense and an appropriate existing loading fallback.
  - Keep every existing path, route guard, AdminRoute redirect, RootRedirect, and ProtectedRoute unchanged.
  - Do not introduce route loading that bypasses authentication initialization or redirects.
  - Preserve AppLayout, AuthLayout, and RouteTransition behavior on each route.
  - Use one small shared lazy-route helper only if it removes repeated wrapper code; otherwise use direct lazy imports and one Suspense boundary per route or route group.
  - CategoryDialog: import useWatch and subscribe to image and clear_image fields.
  - SupplierDialog: subscribe with useWatch to image, clear_image, and is_active fields.
  - ProductFormPage: subscribe with useWatch to image, clear_image, tracks_serial, and is_active fields.
  - Use WatchController values with safe fallbacks such as null/false.
  - Do not alter Zod schemas, mutation input shapes, form reset behavior, submit logic, or API calls.
  - CatalogImageField:
    - remove cascading synchronous setState calls used only to derive or clear previews;
    - preserve existingUrl fetching and object URL revocation;
    - preserve local File object URL creation and revocation;
    - preserve clearImage precedence and local value precedence;
    - preserve unsupported type and 5 MB size validation;
    - preserve remove-image behavior;
    - add a test for preview switching or stale preview cleanup if the existing test environment supports URL.createObjectURL.
  - Add or update focused tests for lazy route rendering and route fallback only if the current test harness can exercise Suspense without weakening existing route guard tests.
visual_interpretation:
  - This change must not redesign the UI.
  - Lazy route loading uses the existing compact LoadingState or an equivalent existing loading pattern.
  - Route transitions continue to wrap the outlet and preserve the reduced-motion behavior.
  - Image previews retain the existing 128px catalog preview and existing placeholder.
business_rules_that_apply:
  - Storekeepers remain read-only on catalog and cannot enter admin-only product or PO create/edit routes.
  - Purchase order and stock adjustment permissions remain unchanged.
  - Catalog image changes are frontend form state only; backend remains authoritative.
  - No stock quantities or business rules are duplicated or changed in the frontend.
security_requirements:
  - Do not modify authentication context, token handling, or route guards.
  - Lazy route modules must not expose admin-only modules outside the existing AdminRoute boundary.
  - Keep backend enforcement authoritative.
acceptance_criteria:
  - The initial production JavaScript chunk is smaller than the baseline 839,303-byte chunk.
  - Feature routes are represented by separate lazy-loaded chunks.
  - Login and protected application routes retain existing redirects and role checks.
  - Existing route transition behavior remains unchanged.
  - No form validation or submit payload behavior changes.
  - No image preview behavior or object URL cleanup regressions occur.
  - All five React Compiler lint warnings are resolved.
  - Remaining lint warnings, if any, are reported explicitly.
  - Existing tests pass and focused tests cover changed preview/watch behavior.
  - Typecheck, lint, complete frontend tests, and production build pass.
checks_to_run:
  - cd frontend && npm run typecheck
  - cd frontend && npm run lint
  - cd frontend && npm test -- --run
  - cd frontend && npm run build
  - Inspect frontend/dist/assets for initial and lazy chunk sizes.
  - Compare the baseline and final production asset sizes.
manual_test_steps:
  - Log in as an admin and open Dashboard.
  - Navigate to Products, Categories, Suppliers, Purchase Orders, Stock History, Reports, and Users.
  - Confirm each route loads successfully and page transitions remain active.
  - Open a login-only route and confirm unauthenticated redirects still work.
  - Log in as a storekeeper and confirm Users and admin create/edit routes redirect to Dashboard.
  - Open category, supplier, and product edit/create forms.
  - Select an image and confirm it previews.
  - Remove an existing or selected image and confirm the placeholder and remove controls behave as before.
  - Toggle Active and Track serial numbers and confirm form submission still sends the same values.
  - Enable reduced motion and confirm route transitions remain disabled.
