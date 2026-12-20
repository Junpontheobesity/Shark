# SHARK Dashboard Needs Reorder — Step 3 Prompt

## Goal

Refine the existing dashboard `Needs reorder` table without rebuilding it.

Do not change the backend, API response shape, dependencies, or Step 4 scope.

## Skills and design docs read

- `AGENTS.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/DESIGN.md`
- `docs/api/openapi.yml`
- `brainstorming`
- `frontend-ui-engineering`
- `test-driven-development`
- `planning-and-task-breakdown`

## Existing code inspected

- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.test.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/QueryState.test.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.tsx`
- `backend/apps/reports/services.py`
- `backend/apps/reports/views.py`

## Current behavior

- The existing table is already a unified out-of-stock + low-stock table.
- Columns are SKU, Product, On hand, Reorder level, Shortfall, On order, Status, Action.
- The frontend sorts out-of-stock first, then shortfall descending, then SKU.
- The backend returns every active product needing reorder with no pagination or top-N limit.
- The response is a bare array with no total count.
- Status is derived from `quantity_on_hand === 0`.
- Existing on-order-zero styling is bold/red text only.
- Admin currently gets a generic Create PO link; Storekeeper gets View.
- The PO create page does not accept product or supplier route/query params.

## Decisions and assumptions

1. Keep `GET /api/v1/dashboard/low-stock` and its response shape unchanged.
2. Keep the existing frontend sort. The backend sort is shortfall-descending/SKU; no backend sort change is needed.
3. The table is complete, not a top-N slice, so footer links are:
   - `View all out of stock` -> `/products?out_of_stock=true`
   - `View all low stock` -> `/products?low_stock=true`
4. Admin gets a plain View action to `/products/:id`, matching Storekeeper. Do not pre-fill PO creation.
5. Reuse `NeedsReorderTable`, `DashboardWidget`, existing table primitives, and existing semantic tokens.
6. The Needs reorder/Open POs pair moves directly below the KPI row.

## Files likely to change

- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.test.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/QueryState.test.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.test.tsx` (new)

## Implementation requirements

### Table refinement

- Preserve the existing `NeedsReorderTable`.
- Combine SKU under the product name in a mono font.
- Remove the separate SKU column.
- Keep columns: Product, On hand, Reorder level, Shortfall, On order, Status, Action.
- Preserve sort: out of stock first, shortfall descending, SKU tie-break.
- Status badge exact text:
  - `out of stock` for quantity on hand 0
  - `low` otherwise
- Add a decorative icon to each status badge; text remains the status source.
- When on_order is 0, show a small `not ordered` tag in the On order cell.
- When on_order is positive, show the number normally.
- The row action is a plain `View` link to `/products/:id` for Admin and Storekeeper.
- Hide all Create PO actions.

### Footer

- Add footer links to the Needs reorder widget:
  - `View all out of stock` -> `/products?out_of_stock=true`
  - `View all low stock` -> `/products?low_stock=true`
- Do not show a bulk restock button.

### Empty/error/loading

- Reuse `DashboardWidget`.
- Empty text must be exactly `Nothing needs reordering`.
- Empty state must include a green check icon.
- Keep existing loading skeleton behavior.
- Keep existing error/retry behavior and isolated widget failures.

### Layout

- Move the Needs reorder/Open POs pair directly below the KPI row.
- On xl and above, use a wide Needs reorder column and narrower Open POs column.
- On tablet and below, stack the widgets.
- Keep horizontal table overflow on small screens.

### Visual

- Light header row, mono SKU, pill badges, subtle row dividers.
- Tabular-nums for numeric columns.
- Existing semantic destructive, warning, success, and neutral tokens.
- No new dependencies.

## Business and security rules

- No backend changes.
- No response-shape changes.
- No API field additions.
- No sales, revenue, profit, stock writes, or change history.
- Dashboard reads remain authenticated.
- Admin-only actions are hidden for Storekeepers; no disabled admin action.

## Acceptance criteria

- Existing table component is refined rather than replaced.
- Every needing-reorder product remains visible.
- Sort order remains out-of-stock first, shortfall descending, SKU tie-break.
- Product cell shows name and mono SKU below.
- Status badges show exact `out of stock` / `low` text and icons.
- On-order-zero rows show `not ordered`; positive rows show the number normally.
- Admin and Storekeeper both get only plain View actions.
- Footer has the two existing product-filter links.
- Empty state uses exact text and green check.
- Loading/error/retry behavior remains isolated.
- Wide/narrow layout is correct on xl and stacks below xl.
- No backend or response-shape changes.

## Tests

- Sort order
- Badge text and icon per status
- On-order-zero tag
- Admin vs Storekeeper View action
- Footer links
- Empty and error states
- Responsive layout classes

## Checks

From `frontend`:

- `npm run test -- --run src/features/dashboard/components/DashboardTables.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx src/features/dashboard/pages/DashboardPage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Also:

- `git diff --check`

## Manual test steps

1. Start the frontend dev server and watch its terminal.
2. Log in as Admin and open `/dashboard`.
3. Confirm Needs reorder appears directly below the KPI row.
4. Confirm the table has Product, On hand, Reorder level, Shortfall, On order, Status, Action.
5. Confirm out-of-stock rows come first, then shortfall descending.
6. Confirm the SKU appears below the product name in mono text.
7. Confirm status badges show `out of stock` or `low` with icons.
8. Confirm on-order-zero rows show `not ordered`.
9. Confirm Admin gets a plain View link to the product detail.
10. Confirm footer links target the existing out-of-stock and low-stock product filters.
11. Log in as Storekeeper and confirm the same View action; no Create PO action.
12. Confirm empty/error/retry behavior.
13. Resize to desktop/tablet/mobile and confirm wide/narrow xl layout, stacked below xl, and horizontal scrolling on small screens.
