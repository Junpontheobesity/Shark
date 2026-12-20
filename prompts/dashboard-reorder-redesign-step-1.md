# SHARK Dashboard Reorder Redesign — Step 1 Prompt

## Goal

Implement the first approved step only: make the existing dashboard low-stock data include zero-stock products and replace the dashboard low-stock table with a unified `Needs reorder` table.

Do not implement alert banners, KPI reorder, chart changes, category bars, recent activity changes, or top-bar/sidebar changes in this step.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/api/openapi.yml`
- `docs/superpowers/plans/2026-12-20-dashboard-reorder-redesign.md`
- `brainstorming`
- `writing-plans`

## Existing code inspected

### Frontend

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/api.ts`
- `frontend/src/features/dashboard/hooks.ts`
- `frontend/src/features/dashboard/types.ts`
- `frontend/src/features/dashboard/formatters.ts`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/app/router.tsx`
- `frontend/src/app/routeGuards.tsx`

### Backend

- `backend/apps/reports/services.py`
- `backend/apps/reports/views.py`
- `backend/apps/reports/tests/test_api.py`
- `backend/apps/catalog/views.py`
- `backend/apps/purchasing/views.py`

## Decisions and assumptions

1. Keep the existing `GET /api/v1/dashboard/low-stock` endpoint and response shape.
2. The smallest approved backend change is to remove `quantity_on_hand__gt=0` from `get_dashboard_low_stock()`. The existing `quantity_on_hand__lte=F("reorder_level")` condition will then include active zero-stock products and positive low-stock products.
3. The frontend can distinguish status from `quantity_on_hand === 0`. It must not add a status field or change the API response shape.
4. The table is named `Needs reorder`.
5. Sort out-of-stock rows first, then shortfall descending, then SKU for deterministic ties.
6. Admin “Create PO” uses `/purchase-orders/new`.
7. Storekeeper “View” uses `/products/:id`.
8. Do not add a new dashboard endpoint.
9. Do not change product or purchase-order filtering in this step.

## Files likely to change

- `backend/apps/reports/services.py`
- `backend/apps/reports/tests/test_api.py`
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`

No API type, hook, or query-key changes are needed because the response shape is unchanged.

## Implementation requirements

### Backend

- Keep `get_dashboard_low_stock()` active-product-only.
- Change its stock filter from positive low stock to low/out-of-stock:
  - Keep `quantity_on_hand__lte=F("reorder_level")`.
  - Remove `quantity_on_hand__gt=0`.
- Keep the existing response fields and ordering contract.
- Keep `on_order` calculation unchanged.
- Add a focused test proving:
  - active zero-stock product is included;
  - active positive low-stock product is included;
  - inactive zero-stock product is excluded;
  - the response shape remains unchanged.

### Frontend

- Replace the `Low-stock products` dashboard widget with `Needs reorder`.
- Reuse the existing `useDashboardLowStock()` hook and existing response type.
- Convert rows to the unified table:
  - SKU
  - Product
  - On hand
  - Reorder level
  - Shortfall
  - On order
  - Status
  - Action
- Use `quantity_on_hand === 0` to mark `Out of stock`; otherwise mark `Low stock`.
- Use red for out of stock and amber for low stock.
- Sort out-of-stock rows first, then shortfall highest first, then SKU.
- Make `On order = 0` visually obvious.
- Keep the product name linked to `/products/:id`.
- Admin:
  - show `Create PO`;
  - link to `/purchase-orders/new`.
- Storekeeper:
  - show `View`;
  - link to `/products/:id`.
- Preserve independent loading, error/retry, and empty behavior.
- Preserve existing dashboard page layout and the existing independent widget query.

## Business rules

- Active products only.
- Out of stock: `quantity_on_hand = 0`.
- Low stock: `0 < quantity_on_hand <= reorder_level`.
- Frontend must display server data and only infer presentation status.
- No stock writes, adjustments, reversals, or sales behavior.
- No revenue or profit.
- Do not add change history.

## Security and role behavior

- Dashboard reads remain authenticated and readable by Admin and Storekeeper.
- `/purchase-orders/new` remains AdminRoute.
- Storekeeper remains read-only for purchase-order creation.
- Storekeeper product detail remains read-only.
- UI role differences are cosmetic; backend role enforcement remains authoritative.

## Acceptance criteria

- `GET /api/v1/dashboard/low-stock` includes active zero-stock products and still excludes inactive products.
- The response fields are unchanged.
- The dashboard table is named `Needs reorder`.
- Out-of-stock rows appear before low-stock rows.
- Shortfall controls ordering within low-stock rows.
- Zero-stock status is red and low-stock status is amber.
- `On order = 0` is visibly emphasized.
- Admin sees `Create PO` linking to `/purchase-orders/new`.
- Storekeeper sees `View` linking to `/products/:id`.
- Loading, error/retry, and empty states remain isolated.
- No new endpoint, response field, dependency, or unrelated dashboard change is introduced.

## Checks to run

From `backend`:

- `python manage.py test apps.reports.tests.test_api`
- `python manage.py check`

From `frontend`:

- `npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Also run:

- `git diff --check`

## Exact manual test steps

1. Start the Django API and frontend dev servers; watch both terminals.
2. Log in as Admin and open `/dashboard`.
3. Confirm the table heading is `Needs reorder`.
4. Confirm any zero-stock products appear before positive low-stock products.
5. Confirm out-of-stock rows have a red status badge and low-stock rows have an amber badge.
6. Confirm a row with `On order = 0` is visually emphasized.
7. Confirm Admin sees `Create PO` and it navigates to `/purchase-orders/new`.
8. Log out and log in as Storekeeper.
9. Open `/dashboard`.
10. Confirm the same reorder rows are visible.
11. Confirm Storekeeper sees `View` and it navigates to the relevant `/products/:id`.
12. Confirm Storekeeper cannot create a purchase order.
13. In SQL Developer, verify that only active products with `quantity_on_hand <= reorder_level` appear and inactive products do not.
