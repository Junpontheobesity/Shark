# Reports Section 5G: Reports Page

## Goal

Implement the SHARK `/reports` frontend page for both roles:

- Stock on hand table
- Low stock table
- Category filter
- Sidebar navigation entry

This is frontend-only Section 5G. Do not add dashboard widgets, backend endpoints, models, migrations, CSV export, stock valuation, movement reports, or purchase-order reports.

## Skills and design docs read

- User-provided workflow: `AGENTS.md`
- Skill: `frontend-ui-engineering`
- Approved design: `docs/DESIGN.md`
  - Section 5: frontend architecture and API/data-hook patterns
  - Section 5: `DataTable`, `FilterBar`, route guard, and responsive layout
  - Section 7: dashboard and reports scope
  - Section 8: reports are available to Admin and Storekeeper

## Existing code inspected

- `frontend/src/app/router.tsx`
- `frontend/src/app/router.test.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`
- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/FilterBar.tsx`
- `frontend/src/features/categories/api.ts`
- `frontend/src/features/categories/hooks.ts`
- `frontend/src/features/dashboard/api.ts`
- `frontend/src/features/dashboard/hooks.ts`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/stock/pages/StockHistoryPage.tsx`
- `backend/apps/reports/views.py`
- `backend/apps/reports/services.py`
- `backend/apps/reports/urls.py`
- `prompts/reports-section-5d.md`

## Decisions and assumptions

- Use the existing typed TanStack Query and Axios patterns.
- Keep report API calls, response types, and query keys in `frontend/src/features/reports/`.
- Use `/api/v1/reports/stock-on-hand` and `/api/v1/reports/low-stock`.
- Use the existing standard paginated response shape: `count`, `next`, `previous`, `results`.
- Reuse `DataTable` for both report tables.
- Use one category filter shared by both tables. Put its state in the URL query string as `category=<category-id>`.
- Keep independent pagination state for the two tables. Page state may use the URL keys `stock_page` and `low_stock_page`; if URL state is not needed, use local component state. The implementation should keep the UI small and consistent.
- Use `page_size=20` for both tables.
- Category options come from `useCategories({ page_size: 100 })`.
- `Product` names and IDs in report rows come directly from the API; do not derive stock quantities or business totals in the frontend.
- Money values are API strings and should display as returned. Add a `$` prefix only if the project consistently treats money as currency in existing UI; the existing dashboard currently prefixes `$`, while report rows should avoid a double-prefix format from the backend.
- No sales or valuation report is added.

## Files likely to change

- `frontend/src/features/reports/api.ts`
- `frontend/src/features/reports/hooks.ts`
- `frontend/src/features/reports/types.ts`
- `frontend/src/features/reports/pages/ReportsPage.tsx`
- `frontend/src/features/reports/pages/ReportsPage.test.tsx`
- `frontend/src/app/router.tsx`
- `frontend/src/app/router.test.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`

No backend files or database migrations should change.

## Implementation requirements

### Route and navigation

- Register `/reports` in the protected application route area.
- Do not wrap `/reports` in `AdminRoute`; Admin and Storekeeper may access it.
- Add a `Reports` link to the sidebar for both roles in desktop and mobile navigation.
- Use active-link styling consistent with existing `NavLink` behavior.
- The route guard test must verify Storekeeper can open `/reports`.

### Reports page

- Render one page with `<h1>Reports</h1>`.
- Add a category filter with an `All categories` option.
- Use native or existing shadcn-style select controls consistent with `FilterBar`.
- Filtering resets both report tables to page 1.
- The category filter remains shared across both tables.
- Preserve valid category values in the URL and ignore invalid values safely.
- Render a visible category filter loading state or disabled state while categories load.
- Render category load errors without breaking the report tables.

### Stock on hand table

Use these columns:

| Column | API field |
|---|---|
| SKU | `sku` |
| Product | `name` |
| Category | `category_name` |
| On hand | `quantity_on_hand` |
| Unit cost | `unit_cost` |
| Stock value | `stock_value` |
| Reorder level | `reorder_level` |

Requirements:

- Use `DataTable`.
- The report route is `/api/v1/reports/stock-on-hand`.
- Pass `category` only when selected.
- Pass `page` and `page_size=20`.
- Handle loading, error, empty, and paginated states.
- Row key: `product_id`.
- Keep sorting server-controlled; do not mark local columns as sortable.
- Empty message: `No stock-on-hand rows found.`
- Error message: `Stock-on-hand report could not be loaded.`

### Low stock table

Use these columns:

| Column | API field |
|---|---|
| SKU | `sku` |
| Product | `name` |
| Category | `category_name` |
| On hand | `quantity_on_hand` |
| Reorder level | `reorder_level` |
| Shortfall | `shortfall` |
| On order | `on_order` |

Requirements:

- Use `DataTable`.
- The report route is `/api/v1/reports/low-stock`.
- Pass `category` only when selected.
- Pass `page` and `page_size=20`.
- Handle loading, error, empty, and paginated states.
- Row key: `product_id`.
- Keep sorting server-controlled; do not mark local columns as sortable.
- Empty message: `No low-stock rows found.`
- Error message: `Low-stock report could not be loaded.`

### Pagination

- Each table uses its own independent page state.
- Previous and next use `DataTable` controls.
- Table error and loading states preserve the existing `DataTable` behavior.
- Category changes reset both pages to 1.

### Data hook/API rules

- API calls live in `features/reports/api.ts`.
- Hooks live in `features/reports/hooks.ts`.
- Page components call hooks; components never call Axios directly.
- Types are explicit and no `any` is allowed.
- Use typed paginated responses for both endpoints.
- Query keys include page and category.
- No frontend business calculations for quantities, shortfall, on-order, or stock value.
- API errors are returned through TanStack Query and surfaced with retry-free `DataTable` error text.

## Business rules

- Reports are read-only.
- Stock on hand includes active products, including zero quantity, based on API output.
- Low stock excludes out-of-stock and inactive products based on API output.
- No frontend rule should recalculate or infer stock state.
- Admin and Storekeeper have equal report access.

## Security requirements

- `/reports` requires authentication through `ProtectedRoute`.
- Neither report table exposes an admin-only action.
- The API client attaches the JWT.
- The UI must not assume authorization; backend `IsActiveUser` remains the authority.
- Missing or invalid credentials follow the existing Axios logout/refresh behavior.

## Visual interpretation

- Follow the existing SHARK layout: slate-neutral borders and text, restrained white surfaces, small page title, compact spacing.
- Page title: `text-2xl font-semibold`.
- Use section spacing consistent with existing pages: `space-y-5`.
- Use a clear page intro: `Inventory reports and current stock levels`.
- Group the filter and tables without card-grid decoration.
- Display the stock on hand section above the low stock section.
- Section headings: `text-lg font-semibold`.
- Keep both report tables horizontally scrollable on narrow screens.
- Mobile: category filter stacks; tables remain scrollable with no action columns.
- Desktop: filter and page layout stay within the existing application content width.
- Use semantic tokens/classes already used in the project; do not add arbitrary pixel spacing or new gradients.
- Loading: leave table headers visible and use `DataTable` loading rows.
- Empty/error states: use the existing `DataTable` states and concise copy.
- Do not use raw hex colors, stock card grids, or oversized padding.

## Acceptance criteria

- `/reports` renders for authenticated Admin and Storekeeper users.
- Sidebar contains `Reports` for both roles in desktop and mobile navigation.
- The page shows one shared category filter and two separate `DataTable` tables.
- Stock-on-hand results use the approved API response shape and columns.
- Low-stock results use the approved API response shape and columns.
- Category filtering changes both report datasets and resets both pages.
- Invalid or missing category URL values do not send an invalid category query.
- Pagination works independently for the two tables.
- Loading, empty, and error states are visible and readable.
- No report row exposes edit/delete actions.
- No backend or migration changes are made.
- Existing Admin-only routes remain protected.

## Checks to run

Frontend:

1. `cd frontend`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run build`
5. `npm run test -- --run`

If a full test suite has unrelated failures, report the exact failing test and do not claim all tests passed.

Backend:

- No backend changes are required, so no backend commands are required for implementation verification.

## Tests to add

- `ReportsPage.test.tsx`
  - renders both table headings
  - renders stock-on-hand and low-stock mocked rows
  - sends selected category to both hooks
  - resets both pages after category change
  - renders loading states
  - renders empty states
  - renders error states
- `router.test.tsx`
  - `/reports` renders for an authenticated Storekeeper
  - `/reports` renders for an authenticated Admin
- `AppLayout.test.tsx`
  - `Reports` appears for Admin
  - `Reports` appears for Storekeeper

## Exact manual test steps expected after implementation

UI:

1. Start the Django server from `backend/`: `python manage.py runserver`.
2. Start the frontend server from `frontend/`: `npm run dev`.
3. Log in as Admin.
4. Open `/reports`.
5. Confirm the sidebar displays `Reports` and the page heading is `Reports`.
6. Confirm `Stock on hand` and `Low stock` sections are visible.
7. Confirm each table shows loading, then rows or its empty state.
8. Select a category. Confirm both tables refresh and show only that category.
9. Clear the category filter. Confirm both tables return to all categories.
10. If the result count exceeds 20, move to page 2 in each table and confirm independent pagination.
11. Resize the browser to 320px and 768px. Confirm the filter stacks and tables scroll horizontally without page overflow.
12. Log out and log in as Storekeeper.
13. Open `/reports` and repeat category filtering and pagination.
14. Confirm no edit/delete actions are present on either table.

Role/API spot-check:

15. Send `GET http://localhost:8000/api/v1/reports/stock-on-hand?page=1&page_size=20` with Storekeeper and Admin tokens; confirm `200`.
16. Send the low-stock endpoint with both roles; confirm `200`.
17. Send both endpoints with no Authorization; confirm `401`.
