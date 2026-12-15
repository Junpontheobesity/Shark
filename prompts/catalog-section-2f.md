# SHARK Section 2F: Catalog Frontend Pages

## Goal

Implement the catalog frontend pages for products, categories, and suppliers only.

Add:

- Product list and product detail pages
- Admin product create/edit form
- Category list and supplier list pages
- Admin create/edit dialogs for categories and suppliers
- Sidebar links for Products, Categories, and Suppliers
- Role-aware UI controls; both roles can read, but only admins can create or edit

Stop after Section 2F. Do not implement purchase order pages, stock pages, sales, serial-number UI, stock history, or product variants.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
- Relevant design sections:
  - Section 6: frontend structure, pages/routes, layouts and route guards, reusable components, forms, and validation
  - Section 5: catalog API paths, pagination, permissions, and error shape
  - Section 8: catalog functional requirements and storekeeper read-only rules
- Existing frontend implementation:
  - `frontend/src/app/router.tsx`
  - `frontend/src/app/routeGuards.tsx`
  - `frontend/src/layouts/AppLayout.tsx`
  - `frontend/src/features/auth/useAuth.ts`
  - `frontend/src/features/products/api.ts`
  - `frontend/src/features/products/hooks.ts`
  - `frontend/src/types/product.ts`
  - Shared `DataTable`, `FilterBar`, `FormField`, `ConfirmDialog`, `StatusBadge`, and Sonner setup
- Existing backend implementation:
  - `backend/apps/catalog/models.py`
  - `backend/apps/catalog/serializers.py`
  - `backend/apps/catalog/views.py`
  - `backend/apps/catalog/urls.py`
  - `backend/apps/purchasing/models.py`
  - `backend/apps/purchasing/serializers.py`
  - `backend/apps/purchasing/views.py`
  - `backend/apps/purchasing/urls.py`
  - `backend/config/urls.py`
- Existing frontend prompt patterns:
  - `prompts/frontend-section-1f.md`
  - `prompts/shared-ui-components-section-2e.md`
- Installed skills:
  - `using-superpowers`
  - `brainstorming`
  - `frontend-ui-engineering`

## Existing Code Inspected

- The backend already exposes category, product, and supplier list/detail/create/PATCH endpoints under `/api/v1/`.
- The frontend already has protected routing, an admin route guard, the auth role in `useAuth`, the shared app layout, axios API refresh behavior, TanStack Query providers, and Sonner.
- `AppLayout` currently exposes only Dashboard and Users.
- Products has partial shared query code only: `searchProducts()` and `useProductSearch()`.
- Categories and suppliers feature directories currently contain no implementation.
- Shared `DataTable`, `FilterBar`, form wrappers, status badge, dialog, and toast infrastructure are already present.
- The product API type currently contains the `ProductPicker` subset and must be expanded or split for the full product page and form.

## Decisions and Assumptions

- Use the existing feature-folder structure:
  - `frontend/src/features/products/api.ts`
  - `frontend/src/features/products/hooks.ts`
  - `frontend/src/features/products/schemas.ts`
  - `frontend/src/features/products/components/`
  - `frontend/src/features/products/pages/`
  - Equivalent folders for `categories/` and `suppliers/`
- Follow the existing page, feature hook, feature API, axios client flow. Components must not call `apiClient` directly.
- Use React Router search parameters for product and category/supplier list filters and pagination.
- Use TanStack Query for server reads/mutations and invalidate the relevant list/detail queries after successful writes.
- Use React Hook Form and Zod for product and dialog forms. Zod validation improves feedback; the backend remains authoritative.
- Map `ApiError.details` field names onto form fields. Unmapped errors become Sonner toasts.
- Admin-only controls are hidden in the UI with `role === "admin"`; route guards also protect admin-only routes.
- Backend permissions remain authoritative. Storekeepers must still receive `403` if they call write endpoints directly.
- Product detail shows product information only for this section. Do not add stock history or any new stock activity.
- Do not add supplier or category delete controls. Category and supplier updates use `PATCH`, and supplier deactivation is represented by editing `is_active` if it is included in the dialog.
- Product deactivation is represented in the product edit form through `is_active`.
- Do not add a deactivation confirmation unless an existing approved pattern or this prompt's explicit UI behavior requires it.
- No `quantity_on_hand` or timestamp field is editable. No stock, serial, sales, or purchase behavior is added.
- Use the existing neutral shadcn/radix-nova visual language. There is no supplied Figma reference.

## Files Likely to Change

- `frontend/src/app/router.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/features/products/api.ts`
- `frontend/src/features/products/hooks.ts`
- `frontend/src/features/products/schemas.ts`
- `frontend/src/features/products/components/`
- `frontend/src/features/products/pages/`
- `frontend/src/features/categories/api.ts`
- `frontend/src/features/categories/hooks.ts`
- `frontend/src/features/categories/schemas.ts`
- `frontend/src/features/categories/components/`
- `frontend/src/features/categories/pages/`
- `frontend/src/features/suppliers/api.ts`
- `frontend/src/features/suppliers/hooks.ts`
- `frontend/src/features/suppliers/schemas.ts`
- `frontend/src/features/suppliers/components/`
- `frontend/src/features/suppliers/pages/`
- `frontend/src/types/product.ts`
- `frontend/src/types/category.ts` if needed
- `frontend/src/types/supplier.ts` if needed
- Relevant frontend route/layout/component tests

No backend files are expected to change.

## Routes

Add these protected routes:

| Page | Route | Access |
|---|---|---|
| Products list | `/products` | Admin and storekeeper |
| Product detail | `/products/:id` | Admin and storekeeper |
| Product create | `/products/new` | Admin |
| Product edit | `/products/:id/edit` | Admin |
| Categories list | `/categories` | Admin and storekeeper |
| Suppliers list | `/suppliers` | Admin and storekeeper |

Use `ProtectedRoute` for authenticated read routes. Use `AdminRoute` for product create and edit routes.

Do not add purchase order or stock routes in this section.

## Implementation Requirements

### Sidebar

- Add `Products`, `Categories`, and `Suppliers` to the primary navigation.
- Keep them visible to both roles because these pages are shared reads.
- Keep `Users` admin-only.
- Preserve the existing desktop sidebar and small-screen drawer behavior.
- Clicking a catalog link on small screens should close the navigation drawer.
- Current route highlighting must work for list/detail/edit pages.

### Products Feature

Create typed API calls for:

- `GET /api/v1/products/`
- `GET /api/v1/products/{id}/`
- `POST /api/v1/products/`
- `PATCH /api/v1/products/{id}/`

Product list requirements:

- Use `DataTable` for server-side pagination and sorting.
- Use `FilterBar` or equivalent URL-backed controls for `search`, `category`, `low_stock`, `is_active`, and `page`.
- Preserve unrelated query parameters.
- Support the backend `search`, `category`, `low_stock`, `is_active`, `page`, and `page_size` parameters.
- Display SKU, name, category, unit cost, selling price, reorder level, quantity on hand, and active state.
- Include a link to the product detail page.
- Show an admin "Add product" button linking to `/products/new`.
- Storekeepers must not see create/edit controls.
- Handle loading, empty, and API error states without blank pages.
- Use a `StatusBadge` for active/inactive status.

Product detail requirements:

- Show product information only.
- Display SKU, name, category, description, unit cost, selling price, reorder level, serial-tracking setting, quantity on hand, active state, and timestamps if useful.
- Do not show or fabricate stock history.
- Provide an Edit button only for admins linking to `/products/:id/edit`.
- Handle loading, not-found, and API error states.

Product form requirements:

- Create and edit use the same form component.
- Fields:
  - `sku`
  - `name`
  - `category`
  - `description`
  - `unit_cost`
  - `selling_price`
  - `reorder_level`
  - `is_active`
- Do not render `quantity_on_hand`, `created_at`, or `updated_at` as editable fields.
- Category options are loaded from `GET /api/v1/categories/`.
- Zod mirrors the backend's simple constraints:
  - required SKU and name
  - SKU may be trimmed and sent in its entered form
  - required category
  - unit cost and selling price are non-negative numbers
  - reorder level is a non-negative integer
  - description is optional
- Convert decimal form values to strings for the API where required.
- On create, navigate to the created product detail route after success.
- On edit, navigate back to the product detail route after success.
- Disable submit while create or patch is in flight.
- Reuse the same Zod-backed form pattern for create and edit.

### Categories Feature

Create typed API calls for:

- `GET /api/v1/categories/`
- `GET /api/v1/categories/{id}/`
- `POST /api/v1/categories/`
- `PATCH /api/v1/categories/{id}/`

Category list:

- Use `DataTable` or an equally controlled list layout with server pagination if the backend returns a standard paginated response.
- Show name and description.
- Show an admin "Add category" button.
- Storekeepers see the list only and no create/edit controls.
- Handle loading, empty, and API error states.

Category create/edit dialog:

- Dialog for create and edit, not an extra page.
- Fields: `name` and optional `description`.
- Trim name on submit.
- Disable submit while mutation is in flight.
- On success, close the dialog and invalidate/refetch the category list and category options.
- Map backend field errors to form fields and use a toast for unmapped errors.

### Suppliers Feature

Create typed API calls for:

- `GET /api/v1/suppliers/`
- `GET /api/v1/suppliers/{id}/`
- `POST /api/v1/suppliers/`
- `PATCH /api/v1/suppliers/{id}/`

Supplier list:

- Show name, contact person, phone, email, address, and active state.
- Use `StatusBadge` for active/inactive status.
- Optionally support `is_active` from the URL query.
- Show an admin "Add supplier" button.
- Storekeepers see the list only and no create/edit controls.
- Handle loading, empty, and API error states.

Supplier create/edit dialog:

- Dialog for create and edit, not an extra page.
- Fields: `name`, `contact_person`, `phone`, `email`, `address`, `is_active`.
- Trim name on submit.
- Validate email using Zod and allow optional blank values.
- Disable submit while mutation is in flight.
- On success, close the dialog and invalidate/refetch supplier queries.
- Map backend field errors to form fields and use a toast for unmapped errors.

### Shared UI Behavior

- Use existing shadcn primitives and Tailwind classes.
- Use semantic headings and landmarks, labels, visible focus states, accessible dialogs, and keyboard navigation.
- Use loading, empty, error, and success feedback consistently.
- Keep table layouts horizontally scrollable on small screens.
- Keep dialogs responsive and usable at 320px.
- Avoid arbitrary colors or spacing values. Use existing slate semantic classes and the configured Tailwind scale.
- Do not introduce a new theme, gradients, stock-card grids, or oversized decorative elements.

## Visual Interpretation

- The UI should match the existing neutral app shell: white surfaces, slate borders/text, compact controls, and restrained shadcn rounding/shadows.
- List pages: one-page heading, primary admin action at the top-right on desktop, FilterBar below or above the table as the existing component allows, then the table and pagination.
- Product detail: one page title, optional edit action for admins, then a compact information layout; do not style it as a dashboard or history page.
- Create/edit form: one clear page title, two-column desktop layout where practical, one-column at 320-767px, submit and cancel actions aligned at the bottom.
- Dialogs: compact title, labeled fields, inline validation, cancel/submit footer.
- Responsive behavior:
  - 320px: stack controls and fields; table scrolls horizontally; drawer navigation; dialogs fit viewport
  - 768px: standard tablet layout with sidebar or drawer behavior matching existing AppLayout
  - 1024px: desktop sidebar and readable two-column forms
  - 1440px: keep content reasonably bounded; do not stretch controls unnecessarily
- Pixel-perfect expectation: alignment, spacing, radius, and typography should match existing shadcn components and the surrounding app, not an invented separate visual system.

## Security and Permissions

- Every route uses authentication except login and token refresh.
- Product list/detail and category/supplier list/detail reads are available to active admins and storekeepers.
- Product create/edit routes are admin-only in the frontend and backend.
- Category and supplier create/PATCH calls are admin-only.
- Hide cosmetic controls for storekeepers; never treat hidden controls as authorization.
- All mutations use the existing authenticated axios `apiClient`.
- Do not store catalog data in browser storage; TanStack Query cache is in memory only.
- Do not expose secrets or private configuration in the frontend.
- Preserve the backend `{code, message, details}` error shape and existing 401/403 handling.

## Business Rules

- Storekeepers are read-only on categories, products, and suppliers.
- Products are not deleted from the UI.
- Supplier and product may be inactive rather than deleted.
- Category/supplier write calls must not introduce stock or purchasing behavior.
- Product stock quantities are server-managed; the frontend never calculates or changes `quantity_on_hand`.
- No sales recording, purchase orders, stock issue/receive/adjust, stock history, or serial tracking is introduced.
- Product has no variants.

## Acceptance Criteria

- Sidebar contains Products, Categories, and Suppliers for both roles.
- Both roles can open product list/detail and category/supplier lists.
- Storekeepers cannot see Add/Edit controls or open admin-only product form routes.
- Admin can create and edit products.
- Product create/edit form excludes stock quantity and timestamps.
- Product detail shows information only and has no history UI.
- Admin can create/edit categories and suppliers through dialogs.
- Storekeeper can open category/supplier pages but sees no create/edit controls.
- Direct admin route access is blocked for storekeepers by `AdminRoute`.
- Product/category/supplier list loading, empty, error, and success states render.
- Product filters and pagination are represented in URL query parameters where applicable.
- Successful mutations invalidate and refresh related TanStack Query data.
- Field validation errors are shown near fields and unmapped API errors use toast feedback.
- UI is responsive and keyboard usable at 320, 768, 1024, and 1440px.
- No PO or stock routes/components are added.

## Tests

Add focused tests for:

- App route definitions for product and catalog routes
- Storekeeper/admin sidebar behavior
- Storekeeper redirect away from `/products/new` and `/products/:id/edit`
- Products list loading, results, empty, error, filters, and admin-only Add/Edit controls
- Product detail information-only rendering
- Product create/edit form validation and mutation payload
- Category dialog create/edit behavior and role visibility
- Supplier dialog create/edit behavior and role visibility
- Loading, empty, and error states for categories and suppliers
- Existing full frontend tests remain passing

Use the existing Vitest, Testing Library, mock TanStack Query/API patterns. Do not add broad snapshots or test implementation-only styling.

## Checks to Run

From `frontend/`:

1. `npm run typecheck`
2. `npm run lint`
3. `npm test -- --run`
4. `npm run build`

No backend model or migration change is expected. If implementation reveals a backend mismatch, stop and report it rather than silently changing backend contracts.

## Exact Manual Test Steps

### Admin

1. Start the frontend from `frontend/` with `npm run dev`.
2. Start Django from `backend/` with `python manage.py runserver`.
3. Log in as an admin.
4. Confirm the sidebar shows Products, Categories, Suppliers, and Users.
5. Open `/products`, confirm the table loads and search/filter/pagination work.
6. Click "Add product", create a product, and confirm navigation to `/products/:id`.
7. Open the product, confirm information is shown and no history section appears.
8. Edit the product, change a field, submit, and confirm the detail and list reflect the change.
9. Open `/categories`, create a category in the dialog, and confirm it appears in the list.
10. Edit the category and confirm it appears with the updated values.
11. Open `/suppliers`, create a supplier in the dialog, and confirm it appears in the list.
12. Edit the supplier and confirm the updated values and active state.

### Storekeeper

1. Log in as a storekeeper.
2. Confirm Users is hidden.
3. Open Products, Categories, and Suppliers.
4. Confirm no Add/Edit controls are visible.
5. Open `/products/new` and `/products/:id/edit` directly and confirm the admin guard redirects to Dashboard.
6. Confirm product detail and list reads work.

### API Negative Check

Using the existing login endpoint, repeat a category, supplier, or product write with a storekeeper access token.

Expected:

- `403`
- Error shape: `code=permission_denied`

### SQL Developer

For a product created or edited in the UI:

```sql
SELECT id, sku, name, category_id, unit_cost, selling_price,
       reorder_level, quantity_on_hand, is_active
FROM catalog_product
WHERE sku = '<TEST-SKU>';
```

For a category:

```sql
SELECT id, name, description
FROM catalog_category
WHERE name = '<TEST-CATEGORY>';
```

For a supplier:

```sql
SELECT id, name, contact_person, phone, email, address, is_active
FROM purch_supplier
WHERE name = '<TEST-SUPPLIER>';
```

Confirm the UI-created/updated rows match the submitted values and quantity remains unchanged for product edits.
