# SHARK Section 2F Catalog UI Fix

## Goal

Finish only the requested admin catalog UI controls:

- Keep the existing admin-only Add product action linking to `/products/new`.
- Keep the existing product create/edit page, built with React Hook Form and Zod, containing SKU, name, category, description, unit cost, selling price, reorder level, and active toggle, with backend field errors shown beside fields.
- Add Edit and Deactivate/Reactivate actions to every product row.
- Require a `ConfirmDialog` before changing a product's active state.
- On Categories and Suppliers, show an admin-only “New” button that opens the existing create dialog; retain per-row Edit actions.
- Hide all create/edit/status mutation controls from Storekeepers.

## Skills and Design Docs Read

- `AGENTS.md`.
- `docs/DESIGN.md`, especially Section 6 route/form conventions, Sections 3 and 8 catalog deactivation and Storekeeper read-only rules.
- Existing Section 2F scope prompt: `prompts/catalog-section-2f.md`.
- Relevant installed skill context: brainstorming, frontend UI engineering, and test-driven development. The repository-local `.agents/skills/` directory is absent.

## Existing Code Inspected

- Product list/form and tests:
  - `frontend/src/features/products/pages/ProductsListPage.tsx`
  - `frontend/src/features/products/pages/ProductsListPage.test.tsx`
  - `frontend/src/features/products/pages/ProductFormPage.tsx`
  - `frontend/src/features/products/pages/ProductFormPage.test.tsx`
  - `frontend/src/features/products/schemas.ts`
  - `frontend/src/features/products/hooks.ts`
  - `frontend/src/features/products/api.ts`
- Category/supplier pages and tests:
  - `frontend/src/features/categories/pages/CategoriesPage.tsx`
  - `frontend/src/features/categories/pages/CategoriesPage.test.tsx`
  - `frontend/src/features/suppliers/pages/SuppliersPage.tsx`
  - `frontend/src/features/suppliers/pages/SuppliersPage.test.tsx`
  - Existing category and supplier dialog components.
- Shared confirmation component: `frontend/src/components/ConfirmDialog.tsx`.
- Existing routes: `frontend/src/app/router.tsx`.

The Add product link, product form route/form, backend field-error mapping, category/supplier create dialogs, and category/supplier Edit actions already exist. The product list lacks per-row Edit/status controls; category/supplier create buttons currently say “Add category” / “Add supplier” rather than “New”.

## Decisions and Assumptions

- Keep the existing product form and form schema; make no changes to product field behavior except adding test coverage for server field errors.
- Product Edit is a link to `/products/:id/edit`.
- Deactivate/Reactivate uses the existing `useUpdateProduct(id)` PATCH mutation with only `{ is_active: boolean }`; it is not deletion.
- Confirm each status toggle in `ConfirmDialog`, using destructive styling for deactivation and a clear corresponding confirmation for reactivation.
- Name category and supplier create actions exactly “New”, since their page headings identify which resource is being created.
- Existing admin route guards and backend role enforcement remain unchanged.

## Files Likely to Change

- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- `frontend/src/features/products/pages/ProductFormPage.test.tsx`
- `frontend/src/features/categories/pages/CategoriesPage.tsx`
- `frontend/src/features/categories/pages/CategoriesPage.test.tsx`
- `frontend/src/features/suppliers/pages/SuppliersPage.tsx`
- `frontend/src/features/suppliers/pages/SuppliersPage.test.tsx`

No backend files, API endpoints, model fields, migrations, route definitions, or unrelated pages should change.

## Implementation Requirements

### Products

- Preserve the current admin-only Add product link to `/products/new`.
- Add an admin-only Actions column for every product row:
  - Edit link to `/products/:id/edit`.
  - Deactivate for active products; Reactivate for inactive products.
- Each status action opens `ConfirmDialog` before submission.
- Submit `useUpdateProduct(product.id).mutateAsync({ is_active: !product.is_active })`.
- Disable confirm while the mutation is pending.
- Preserve `useUpdateProduct` query invalidation.
- Use accessible action names that include the product name.
- Storekeepers see no Add, Edit, Deactivate, or Reactivate control.
- Preserve existing create/edit form fields, Zod validation, navigation, and backend error mapping.

### Categories and Suppliers

- Rename existing admin-only create actions to “New”.
- The “New” action opens the existing create dialog.
- Preserve existing per-row Edit actions and dialog behavior.
- Storekeepers see neither New nor Edit.

### Visual and Accessibility

- Follow the existing slate/shadcn styles and compact page layout.
- Avoid unrelated redesigns and arbitrary visual changes.
- Keep action labels keyboard accessible and distinguish inactive/active state through text.
- Reuse existing `ConfirmDialog`; do not introduce a new dialog pattern.

## Business Rules

- Storekeepers are read-only on products, categories, and suppliers.
- Product, supplier, and user deactivation is preferred over deletion; do not add delete behavior.
- Product stock quantity is server-managed and must not be changed by catalog actions.
- No stock, purchasing, serial, or sales behavior is in scope.

## Security and Roles

- Hide all catalog writes from Storekeepers in the UI.
- Existing backend permissions remain the security boundary; do not change backend authorization.
- All mutations continue through the authenticated existing API client and hooks.

## Acceptance Criteria

- Admin sees Add product and can open `/products/new`.
- Product create/edit form retains every requested field and shows backend field errors inline.
- Every product row exposes admin-only Edit and Deactivate/Reactivate actions.
- Status PATCH is not sent until confirmed and uses the inverse `is_active` value.
- Storekeepers see no product mutation controls.
- Category and supplier pages show admin-only New controls that open their create dialogs.
- Category and supplier per-row Edit remains admin-only.
- Existing catalog behavior remains unchanged outside these controls.

## Tests

- Product list: admin Add product link, per-row Edit link, confirmation flow, Deactivate payload, Reactivate payload, and Storekeeper hides all mutation controls.
- Product form: backend field errors appear beside the matching field.
- Category and supplier pages: New opens create dialog, Edit remains available for admins, and Storekeepers see neither.
- Run existing targeted tests and the full frontend suite.

## Checks to Run

From `frontend/`:

- `npm run typecheck`
- `npm run lint`
- `npm run test -- --run`
- `npm run build` because list interactions and tests are updated.

No backend checks are required because no backend files are expected to change.

## Exact Manual Test Steps

### Admin

1. Open `/products`; confirm Add product is visible.
2. Click Add product; confirm the existing form contains SKU, name, category, description, unit cost, selling price, reorder level, and active toggle.
3. Submit an invalid/duplicate SKU and confirm the server field error is shown at the SKU field.
4. Return to `/products`; use a row's Edit action and confirm it opens that product's edit form.
5. Deactivate a product, cancel once to confirm no change, then confirm and verify its status changes to inactive.
6. Reactivate it and verify its status returns to active.
7. Open Categories and Suppliers; confirm New opens the corresponding create dialog and Edit opens the selected row's dialog.

### Storekeeper

1. Log in as Storekeeper and open Products, Categories, and Suppliers.
2. Confirm Add/New, Edit, Deactivate, and Reactivate actions are absent.
3. Confirm product read/detail navigation still works.

Watch the Django and frontend terminals for errors.
