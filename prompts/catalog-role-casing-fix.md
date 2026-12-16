# SHARK: Catalog Admin Controls Role-Casing Fix

## Goal

Fix the missing Add, Edit, and status controls on the Products page by ensuring the frontend receives a normalized role value that matches its existing `admin` / `storekeeper` checks.

## Skills and Design Docs Read

- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/superpowers/specs/2026-12-16-catalog-section-2f-fix-design.md`
- `prompts/catalog-section-2f-fix.md`
- Frontend UI engineering context
- Systematic debugging process

## Existing Code Inspected

- `frontend/src/features/auth/api.ts`
- `frontend/src/features/auth/context.tsx`
- `frontend/src/features/auth/authContext.ts`
- `frontend/src/types/auth.ts`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/app/routeGuards.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `backend/apps/accounts/models.py`
- `backend/apps/accounts/serializers.py`
- `backend/core/permissions.py`

## Diagnosis

The backend model and serializer use uppercase role values:

- `ADMIN`
- `STOREKEEPER`

The frontend auth type and every admin route/control check use lowercase values:

- `admin`
- `storekeeper`

The current `/auth/me/` API function returns the backend role unchanged, so an Admin is treated as neither an admin nor a storekeeper by lowercase UI checks. This suppresses the Add product button, row Actions column, detail Edit link, Users navigation, and admin route access. The browser's `401` console entries are separate from this role-casing defect and must be checked after the role fix to confirm authentication refresh behavior.

The product UI intentionally does not hard-delete products. It uses Deactivate/Reactivate.

## Decisions and Assumptions

- Normalize roles once in `frontend/src/features/auth/api.ts`, not across every component.
- Preserve the existing lowercase `AuthRole` type and UI comparisons.
- Keep backend role values uppercase.
- Unknown backend role values must not be silently accepted as a valid role.
- No backend code, migrations, API routes, or product behavior changes.

## Approaches

- **Normalize at the auth API boundary (selected):** Transform `ADMIN` / `STOREKEEPER` before `AuthProvider` stores the user.
- **Change each UI role comparison:** Rejected because it duplicates role conversion and risks inconsistent route/navigation behavior.
- **Change backend role values:** Rejected because it conflicts with existing Oracle data, serializers, permissions, and API tests.

## Files Likely to Change

- `frontend/src/features/auth/api.ts`
- `frontend/src/features/auth/api.test.ts`
- `frontend/src/features/auth/context.tsx` only if a boundary-level helper is better colocated there
- No product page files if normalization fixes the existing controls

## Implementation Requirements

- Add a typed role normalization helper for `ADMIN` and `STOREKEEPER`.
- Apply normalization in `getCurrentUser()`.
- Return the normalized lowercase role in `AuthUser`.
- Preserve all other `/auth/me/` fields.
- Add a unit test that mocks an uppercase `ADMIN` backend response and expects `role: 'admin'`.
- Add a unit test for uppercase `STOREKEEPER` if the test suite makes role normalization independently testable.
- Do not add fallback mapping that converts unknown roles to Admin or Storekeeper.
- Existing UI controls should remain protected by backend permissions.

## Business Rules

- Storekeepers remain read-only on categories, products, and suppliers.
- Purchase orders and stock adjustments remain admin-only.
- Product changes use PATCH and deactivation rather than hard deletion.
- No stock quantities or timestamps are editable through catalog UI.

## Security and Roles

- Frontend role normalization is cosmetic only.
- Backend permission classes remain authoritative.
- Admin can create/edit/reactivate/deactivate products.
- Storekeeper can read products and details but sees no mutation controls.

## Acceptance Criteria

- Admin `/auth/me/` response with `role: "ADMIN"` becomes `role: "admin"` in the frontend.
- Storekeeper `/auth/me/` response with `role: "STOREKEEPER"` becomes `role: "storekeeper"` in the frontend.
- Admin sees Add product on `/products`.
- Admin sees Edit and Deactivate/Reactivate actions for product rows.
- Admin can access `/users` and admin-only product routes.
- Storekeeper sees no product mutation controls and receives the existing 403 from backend mutations.
- No backend role values or database data are changed.
- Existing auth and product tests continue to pass.

## Checks to Run

From `frontend/`:

- `npm run typecheck`
- `npm run lint`
- `npm run test -- --run src/features/auth/api.test.ts src/features/products/pages/ProductsListPage.test.tsx src/app/routeGuards.test.tsx`
- `npm run test -- --run`
- `npm run build`

From `backend/`:

- `python manage.py check`

The backend check is for regression verification only; no backend changes are expected.

## Exact Manual Test Steps

1. Start the Django and frontend dev servers.
2. Log in as Admin.
3. Open `/products`.
4. Confirm Add product is visible.
5. Add a product and confirm it appears in the table.
6. Confirm each row has Edit and Deactivate/Reactivate.
7. Open `/users` and confirm the Users navigation/page is available.
8. Log in as Storekeeper.
9. Open `/products`.
10. Confirm Add product, Edit, Deactivate, and Reactivate are absent.
11. Attempt direct access to `/products/new`; confirm it redirects away.
12. Watch both terminals for unexpected errors.
