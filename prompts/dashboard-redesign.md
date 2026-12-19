# SHARK Dashboard Redesign — Implementation Prompt

## Goal

Redesign only the existing `/dashboard` page as a compact, responsive enterprise inventory dashboard using real data from the dashboard APIs already implemented. Preserve the existing application shell, sidebar, application header, routes, backend, and shared design system.

Do not add backend endpoints, alter database models, install dependencies, or redesign other pages unless the user explicitly approves the relevant change.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`, especially sections 5, 6, 7, 8, 9, 11, and 13
- Installed `emil-design-eng` skill
- The `brainstorming` skill was used to evaluate unresolved design choices.
- Installed `ui-research` skill; reviewed the requested chart galleries and official shadcn/ui chart documentation.
- UI/UX Pro Max is not present in `.agents/skills/`; do not invent or fetch an uninstalled skill.
- Existing dashboard prompts were reviewed as historical context, not treated as authoritative over current code.

## Existing code and contracts inspected

### Frontend

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx`
- `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- `frontend/src/features/dashboard/api.ts`
- `frontend/src/features/dashboard/hooks.ts`
- `frontend/src/features/dashboard/hooks.test.ts`
- `frontend/src/features/dashboard/types.ts`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/StatusBadge.tsx`
- `frontend/src/components/ui/table.tsx`
- `frontend/src/index.css`
- `frontend/src/app/router.tsx`
- `frontend/src/features/auth/useAuth.ts`
- `frontend/src/features/stock/api.ts`
- `frontend/package.json`
- `frontend/package-lock.json`

### Backend and API contract

- `backend/apps/reports/urls.py`
- `backend/apps/reports/views.py`
- `backend/apps/reports/serializers.py`
- `backend/apps/reports/services.py`
- `backend/apps/reports/tests/test_api.py`
- `core.permissions.IsActiveUser`
- `docs/api/openapi.yml`

Current service responses and backend test assertions confirm the fields listed below. No backend endpoint gap was found.

## Current data contracts

All six read endpoints already exist under `/api/v1/` and allow both active roles:

- `GET dashboard/summary?period=7|30|90` (period defaults to `30`): `period_days`, `stock_value.cost`, `stock_value.retail`, `low_stock_count`, `out_of_stock_count`, `open_purchase_orders.count`, `open_purchase_orders.outstanding_value`, `losses.amount`, and `alert_counts.out_of_stock` / `alert_counts.overdue_purchase_orders`.
- `GET dashboard/movement?period=7|30|90` (period defaults to `30`): `period_days`, `bucket`, and `buckets`. The 7- and 30-day buckets have `date`, `units_in`, and `units_out`; 90-day weekly buckets have `week_start`, `units_in`, and `units_out`. Adjustments are excluded.
- `GET dashboard/value-by-category`: array of `category_id`, `category_name`, and string `value`. Only active categories with positive stock value are returned.
- `GET dashboard/low-stock`: array of `product_id`, `sku`, `name`, `quantity_on_hand`, `reorder_level`, `shortfall`, and `on_order`.
- `GET dashboard/open-purchase-orders`: array of `id`, `po_number`, `status`, `supplier_name`, `expected_date` (nullable), `is_overdue`, `outstanding_quantity`, and string `outstanding_value`.
- `GET dashboard/recent-activity`: latest ten documents with `id`, `doc_number`, `doc_type`, nullable `reason_code`, `units`, `created_by`, and `created_at`.

Only summary and movement accept the 7/30/90 period. Category valuation, low-stock, open POs, and recent activity are current/latest snapshots and must not be sent a period parameter.

## Decisions and assumptions for approval

- Use the four requested KPI cards: inventory cost value, low-stock products, out-of-stock products, and open purchase orders. Do not add losses, sales, revenue, or profit metrics.
- The period control is labeled for stock movement and only changes the movement query. Summary remains on its default 30-day query because the redesigned KPI set does not display its period-dependent losses value.
- **Alert duplication conflict:** `docs/DESIGN.md` specifies both out-of-stock and overdue-PO counts in the alert strip, while this request also asks for a separate out-of-stock KPI and prohibits duplicate metrics. The user approved the divergence: show the out-of-stock count in its KPI (linking to the existing low-stock-filtered product list) and show only overdue-PO count in the alert strip.
- **Chart dependency:** Recharts is approved for the two charts, and `recharts` is now the only newly approved frontend dependency. Do not install any other dependencies.
- **Visual references:** use shadcn.io's [Grouped Bar Chart](https://www.shadcn.io/examples/bar-grouped) for received-versus-issued side-by-side bars and [Pie Chart with Legend](https://www.shadcn.io/examples/pie-hover-legend) for a category-value donut with a linked legend. These examples use TanStack Charts, so take only their visual composition; implement with Recharts and official shadcn/ui `ChartContainer`, `ChartTooltip`, and `ChartTooltipContent` from [the chart documentation](https://ui.shadcn.com/docs/components/chart). Do not use the examples' demo revenue/profit or sales-channel data. Omit a center total to avoid repeating the stock-value KPI.
- Keep the existing admin-only disabled “Adjust Stock” action as-is unless the user requests its removal; there is no frontend adjustment page/route to target. Do not create one in this task.
- Keep currency formatting consistent with current `$` display and project conventions; do not infer a new currency.
- Reuse existing styling tokens in `frontend/src/index.css`: navy primary, white surfaces, light slate workspace, Inter typography, restrained borders, and existing focus styles.

## Checkpoint A — Data layer

### Files to modify

- `frontend/src/features/dashboard/types.ts`
- `frontend/src/features/dashboard/api.ts`
- `frontend/src/features/dashboard/hooks.ts`
- `frontend/src/features/dashboard/hooks.test.ts`

### Existing code to reuse

- Shared `apiClient` from `frontend/src/features/auth/api.ts`
- TanStack Query conventions and `dashboardKeys` already present in dashboard hooks
- Existing 7/30/90 `DashboardPeriod` type

### New components

- None in this checkpoint.

### Data and endpoint dependencies

Add typed response interfaces and typed API functions for movement, value by category, low stock, open purchase orders, and recent activity. Preserve the existing summary API. Add a dedicated query key and hook for each independent widget. Pass a period only to movement and the existing summary call; do not add period parameters to the four snapshot endpoints.

### Tests

Extend dashboard API/query tests to assert endpoint paths, response preservation, period forwarding only where supported, and non-colliding query keys. Use exact field names and nullability from the current backend service responses.

### Risks

- Summary and movement both support periods, but the four list/value widgets do not; avoid implying that the selector filters every section.
- API endpoints return real server data; do not add local fallback values or generated chart series.

## Checkpoint B — Dashboard interface

### Files to modify

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx` only if a focused display adjustment is needed
- `frontend/src/features/dashboard/components/KpiCard.test.tsx` only if its behavior changes
- New files, if approved:
  - `frontend/src/features/dashboard/components/StockMovementChart.tsx`
  - `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
  - `frontend/src/features/dashboard/components/DashboardTables.tsx`
  - `frontend/src/features/dashboard/components/DashboardWidget.tsx`
  - `frontend/src/components/ui/chart.tsx`
- Conditional dependency files, only after explicit approval:
  - `frontend/package.json`
  - `frontend/package-lock.json`

### Existing code to reuse

- `KpiCard`
- `StatusBadge`
- `QueryState` loading/error/empty-state patterns
- shadcn table primitives from `frontend/src/components/ui/table.tsx`
- `Button` and current role-aware `useAuth()` behavior
- Existing routes for products, purchase orders, and stock issue

Do not reuse `DataTable` unchanged for short dashboard snapshots if its page controls add unnecessary dashboard clutter. Do not modify the global table, application header, layout, sidebar, or other pages.

### New components

- A stock movement chart with received and issued series using real daily/weekly buckets.
- A horizontal category-value chart using the real category values.
- Compact low-stock, open-PO, and recent-activity tables using existing table primitives.
- A small dashboard-local widget wrapper for independent loading, error/retry, and empty states, only if needed to avoid duplicating state UI.

### Data fields and endpoint dependencies

- KPI cards and alert data: `dashboard/summary`.
- Stock movement chart: `dashboard/movement?period=7|30|90`.
- Category chart: `dashboard/value-by-category`.
- Low-stock table: `dashboard/low-stock`; display product/SKU, on hand, reorder level, shortfall, and on-order quantity.
- Open-PO table: `dashboard/open-purchase-orders`; display PO number, supplier, status, expected date, overdue indication, outstanding quantity, and outstanding value.
- Recent activity: `dashboard/recent-activity`; display document number/type, reason, units, user, and date.
- Shared quick actions for both roles: Receive stock and Issue stock. Admin-only: New Purchase Order, Adjust Stock (existing disabled state), and Add Product.

### Tests

Extend page tests for API-bound values, each table/chart section, period control, links, and role-aware actions. Add focused component tests for chart data/labels and table field mapping where those behaviors are not adequately covered by page tests.

### Risks

- A chart package is absent despite being named in the design doc; adding it requires prior approval.
- Category/list endpoints are unpaginated; test and design for long names and wide tables without truncating business values.
- Keep the period selector clearly scoped to movement (and not misleadingly applied to snapshot widgets).

## Checkpoint C — Quality

### Files to modify

- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- Tests for newly added dashboard components under `frontend/src/features/dashboard/components/`
- Update `frontend/src/features/dashboard/hooks.test.ts` as needed
- No backend files, global layout files, or other-page files are in scope.

### Existing code to reuse

- `QueryState` loading/error/empty patterns
- existing accessible `KpiCard` loading behavior
- established focus-visible styles and `prefers-reduced-motion` global behavior
- backend report tests as existing endpoint/role contract evidence

### New components

- No additional components beyond those checkpoint B needs.

### Data and role behavior

Every widget must own an independent query state so one failure does not blank the page or suppress unrelated data. Both admin and storekeeper can read all dashboard widgets. Quick actions remain role-aware; backend permissions remain authoritative.

### Tests and verification

- Test each widget's loading, error/retry, and empty state, including partial failure isolation.
- Test period changes update only movement's period and preserve all page controls.
- Test admin and storekeeper action visibility.
- Run frontend typecheck, lint, focused dashboard tests, the full frontend test suite, and build.
- No backend changes are planned; run backend checks only if implementation unexpectedly changes backend code, after reporting the reason and obtaining approval.
- Manual review at desktop, tablet, and mobile widths; keyboard navigation and visible focus; long product/supplier/document names; empty datasets; and independent endpoint failures.

### Risks

- Responsive tables may need horizontal overflow on narrow screens; keep headings and values understandable without changing the app shell.
- Loading and error states must not show zero as a placeholder for unavailable data.
- Verify actual displayed dates from API ISO timestamps and preserve the backend's business-timezone bucketing.

## Business and security requirements

- Use backend-provided stock values and quantities only; do not calculate stock or PO business rules in the frontend.
- Do not add sales, revenue, profit, or fabricated data.
- Do not add tables, columns, models, migrations, or backend endpoints.
- All dashboard reads require authentication; both admin and storekeeper may call them.
- Shared role actions follow current frontend routes. Admin-only shortcuts remain hidden from storekeepers. Backend permissions are still required and are not replaced by UI hiding.
- Do not add write actions for posted stock documents or transactions.
- Preserve the stock ledger as the only audit trail.

## Acceptance criteria

- Dashboard is compact, responsive, and uses the existing navy/blue and light-surface design tokens.
- The page header has a title and short contextual description without changing the global header/layout.
- Four KPI cards use real summary response fields and no unapproved metrics.
- Movement chart offers 7/30/90 days and uses returned buckets only.
- Category value chart uses the actual category endpoint, not computed or placeholder data.
- Low-stock, open-PO, and recent-activity tables display the actual fields specified above.
- Each widget loads, retries, errors, and renders empty data independently.
- Alert/KPI treatment avoids duplicate metrics as approved by the user; resolve the documented conflict before implementing.
- Both roles see only the appropriate shortcuts; no adjustment route or backend behavior is added.
- No charts use fake values; no revenue/profit metrics appear.
- No sidebar, global header/layout, unrelated pages, or backend code changes.

## Manual test steps expected after implementation

1. Start the Django API and frontend dev servers; watch both terminals for errors.
2. Log in as Admin and open `/dashboard`; compare every KPI, chart, and row against the API responses for the same account.
3. Change the movement range to 7, 30, and 90 days; confirm only the movement request receives the selected period and the chart labels switch from dates to weeks for 90 days.
4. Confirm the out-of-stock KPI links to the existing low-stock-filtered products list and overdue POs link to `/purchase-orders`.
5. Confirm low-stock rows show on-hand, reorder level, shortfall, and on-order values; open POs show supplier, status, expected date, overdue state, and outstanding quantity/value.
6. Confirm recent activity shows document number/type, reason where applicable, units, user, and date.
7. Verify independent loading/error/retry/empty behavior by observing or simulating each endpoint separately; ensure one failed widget does not blank others.
8. Log in as Storekeeper; verify the same read-only dashboard data is available and admin-only quick actions are absent.
9. Check keyboard navigation/focus and responsive layouts at desktop, tablet, and mobile widths, including long names and no-data responses.
