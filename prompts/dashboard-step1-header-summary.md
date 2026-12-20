# SHARK Dashboard Step 1 — Header and alert summary

## Goal

Implement only the dashboard header, alert summary, period toggle placement, and admin-only new purchase order action.

## Skills and design docs read

- `AGENTS.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/api/openapi.yml`
- `brainstorming`
- `frontend-ui-engineering`

## Existing code inspected

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- `frontend/src/features/dashboard/types.ts`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.tsx`

## Decisions and assumptions

- Summary links:
  - Out of stock: `/products?out_of_stock=true`
  - Low stock: `/products?low_stock=true`
  - One overdue PO: the named PO, e.g. `PO-000007 6 days overdue`
  - Two or more overdue POs: `2 POs overdue`
- Overdue days use date-only comparison, with no time or timezone.
- No attention state: `All stocked, no overdue POs`.
- The period toggle remains local to `DashboardPage` and has `aria-label="Stock movement period"`.
- Storekeepers do not see the new purchase order button.
- Top-bar global search and notifications are added only if they have real existing behavior.

## Files likely to change

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`

## Implementation requirements

- Replace the old yellow banner and old dashboard header with the summary line.
- Keep the period toggle in the dashboard header and pass its state to the movement chart.
- Add an admin-only new purchase order button.
- Remove old banner dead code.
- In `AppLayout`, add only real top-bar controls:
  - Global search may navigate to `/products?search=...`.
  - Notifications may reuse the dashboard summary query key and show the same alerts.
- User menu shows username and role, plus logout.
- Preserve keyboard access and labels.

## Acceptance criteria

- Summary links use existing routes and filters.
- The overdue PO name and date-only overdue count are correct.
- Calm all-clear state renders when no attention is needed.
- Storekeeper cannot see the new purchase order button.
- Existing widget loading/error/empty behavior remains isolated.
- Top-bar controls have real behavior and no new API request.

## Checks

- Frontend focused dashboard tests
- Frontend focused AppLayout tests
- Frontend lint, typecheck, and tests
