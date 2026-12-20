# SHARK Dashboard Operations Redesign — Implementation Prompt

## Goal

Make `/dashboard` a useful inventory-operations overview for Admin and Storekeeper users. Improve priority, context, chart comparison, and responsive density while preserving SHARK's navy design direction and the existing application shell.

This prompt is based on the audit. It follows the approved `docs/DESIGN.md` where the older `prompts/dashboard-redesign.md` conflicts. Do not start implementation until this prompt is approved.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`, especially dashboard, roles, architecture, and API sections
- `docs/api/openapi.yml`
- `prompts/dashboard-redesign.md` (existing implementation prompt; contains stale KPI direction)
- `brainstorming` and `impeccable` (used for the audit and redesign direction)

## Existing code inspected

### Frontend

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx`
- `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.test.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- `frontend/src/features/dashboard/api.ts`
- `frontend/src/features/dashboard/hooks.ts`
- `frontend/src/features/dashboard/hooks.test.ts`
- `frontend/src/features/dashboard/types.ts`
- `frontend/src/features/dashboard/formatters.ts`
- `frontend/src/components/StatusBadge.tsx`
- `frontend/src/components/ui/chart.tsx`
- `frontend/src/index.css`
- `frontend/src/app/router.tsx`
- `frontend/package.json`

### Backend and API

- `backend/apps/reports/urls.py`
- `backend/apps/reports/views.py`
- `backend/apps/reports/serializers.py`
- `backend/apps/reports/services.py`
- `backend/apps/reports/tests/test_api.py`
- `backend/apps/catalog/views.py` (verified `low_stock=true` excludes zero-stock products)
- `docs/api/openapi.yml`

## Decisions and assumptions

1. `docs/DESIGN.md` is the approved source of truth. Use these four KPI groups:
   - Inventory cost value, with current listed retail value as secondary context.
   - Stock health, showing low-stock and out-of-stock counts together.
   - Open purchase orders, showing count and outstanding value.
   - Losses for the selected period.
2. The 7/30/90 selector applies to stock movement and the losses KPI. Label its scope clearly. Other dashboard lists and values remain current snapshots.
3. Preserve the recorded alert-strip decision in `prompts/dashboard-redesign.md`: show overdue purchase orders there, and do not repeat the out-of-stock count already present in the stock-health KPI.
4. Fix the out-of-stock drilldown without redesigning the products page: add an authenticated `GET /api/v1/dashboard/out-of-stock` widget endpoint and a compact dashboard table. Its rows must include only active products with zero on-hand quantity and must include `on_order`.
5. The out-of-stock endpoint response will contain `product_id`, `sku`, `name`, `quantity_on_hand`, `reorder_level`, and `on_order`. These are existing product/PO facts; do not add database columns or invent reorder quantities.
6. Losses means the existing API calculation: damaged/lost issue value plus negative-adjustment value for the selected period. Label it as recorded losses and do not imply revenue, profit, or a previous-period comparison.
7. Replace the category donut with sorted horizontal bars using the existing category-value endpoint. Use restrained navy/slate styling; do not assign a different saturated color to every category.
8. Remove the disabled “Adjust Stock” dashboard button because there is no corresponding frontend route. Do not create an adjustment page or change adjustment behavior.
9. Keep the current `$` convention and improve readability with digit grouping only; do not infer a different currency.
10. Recharts is already a dependency. Do not install packages.

## Implementation requirements

### Data/API layer

- Add a typed API function, query key, hook, and response type for out-of-stock products.
- Add `GET dashboard/out-of-stock` in `apps.reports`, using the existing active-user permission pattern. Admin and Storekeeper may read it; unauthenticated access returns 401.
- Keep business query logic in the report service. Reuse the open-PO outstanding-quantity aggregation pattern rather than duplicating inconsistent `on_order` logic.
- Return only active products with `quantity_on_hand = 0`, sorted consistently by SKU. Return an empty array when none exist.
- Do not add a period parameter to the out-of-stock endpoint.
- Keep summary and movement on their approved 7/30/90 period contract. Snapshot endpoints remain period-independent.
- Update the dashboard endpoint list in `docs/DESIGN.md` and the response schema/documentation in `docs/api/openapi.yml`.
- Update `prompts/dashboard-redesign.md` where it conflicts with the approved KPI set or this implementation.

### Dashboard information and layout

- Keep the dashboard data identical for both roles; only quick actions differ.
- Put functional quick actions near the top of the page, after the title/attention context. Keep Admin and Storekeeper actions explicit and role-aware.
- Keep the overdue-PO alert linked to purchase orders. Do not display a duplicate out-of-stock alert count.
- Render four KPI groups as specified above. The stock-health group must make both counts distinct. The period selector must update summary and movement queries.
- Make the out-of-stock count link to the out-of-stock table section, not `products?low_stock=true`.
- Keep independent widget loading, error/retry, and empty states so a failed endpoint does not blank unrelated dashboard content.
- Preserve current useful PO data and overdue-first ordering. Keep low-stock on-order and shortfall context.
- Render the out-of-stock details with product link, SKU, on-hand quantity, reorder level, and on-order quantity.
- Change recent activity’s “Units” label to “Units affected”; do not describe adjustment activity as a signed net change.
- Ensure currency and date labels are readable and do not suggest financial metrics the API does not provide.
- Do not show fabricated historical comparisons, stock-turnover rates, percentages, sales, revenue, or profit.

### Visual and responsive direction

- Retain Inter, navy primary, slate text, light workspace background, white surfaces, and restrained borders from `frontend/src/index.css`.
- Use semantic colors sparingly: green for healthy/completed, amber for warning, red for critical/overdue, and blue/navy for neutral information. Never rely on color alone to convey status.
- Establish hierarchy through grouping, heading scale, and selective severity emphasis—not decorative chart colors, oversized numerals, or extra shadows.
- Use a sorted horizontal category-value chart with readable labels and exact values.
- Keep movement as received-versus-issued units by day/week. The chart must remain legible for 30 daily points and 90-day weekly buckets.
- Keep tables usable at desktop, tablet, and narrow mobile widths. Avoid making the dashboard page overflow; if a table needs horizontal scrolling, confine it to the table region and preserve clear column labels.
- Do not modify the global header, AppLayout, sidebar, routes outside the directly required dashboard API, or unrelated pages.

## Business and security requirements

- Dashboard read endpoints require authentication. The report permission is the active-user permission; both Admin and Storekeeper may read.
- No stock-writing actions or changes to PO/stock workflows.
- No sales recording, revenue, profit, or assumed sales analytics.
- Preserve the stock ledger as the only audit trail.
- Use existing model fields and ORM queries. No database schema changes, migrations, new tables, or new columns.
- Backend remains authoritative; frontend only formats and displays API data.

## Acceptance criteria

- The dashboard follows the KPI definitions and selected-period behavior in `docs/DESIGN.md`.
- The out-of-stock count leads to a dashboard section that lists actual zero-stock products; it never links to the positive-only low-stock filter.
- The new endpoint is authenticated, readable by both roles, returns the documented shape, and has an empty-list case.
- Each widget has isolated loading, error/retry, and empty behavior.
- The category chart is a readable sorted bar comparison; the movement chart shows only returned API buckets.
- Overdue POs remain easy to identify; stock health and losses are clearly labeled.
- The disabled Adjust Stock action is absent; no adjustment route or backend write behavior is added.
- No fabricated values or period comparisons appear.
- The dashboard remains responsive and keyboard accessible without changes to the global shell.

## Tests and checks

- Backend: `python manage.py check`.
- Backend: `python manage.py test apps.reports`.
- If any model change unexpectedly becomes necessary, stop and request approval; do not create migrations under this prompt.
- Frontend: `npm run typecheck`.
- Frontend: `npm run lint`.
- Frontend focused tests: `npm run test -- --run src/features/dashboard`.
- Frontend build: `npm run build`.
- Add focused tests for the out-of-stock response, authentication/role access, empty data, table fields, count-to-section link, period propagation to summary and movement, losses context, and partial widget failures.
- Verify chart data/labels, empty states, long product/category/supplier names, keyboard focus, and color-independent status meaning.

## Manual test steps

1. Start the Django API and frontend dev servers; watch both terminals for errors.
2. In Postman, request `GET {{baseUrl}}/api/v1/dashboard/out-of-stock` with `Authorization: Bearer <admin access token>`. Expect `200` and an array of objects containing `product_id`, `sku`, `name`, `quantity_on_hand`, `reorder_level`, and `on_order`; every returned row must have `quantity_on_hand: 0`.
3. Repeat the request with a Storekeeper access token; expect the same allowed read behavior. Repeat without a token; expect `401` with the standard error shape.
4. Log in as Admin and open `/dashboard`. Compare the KPI values, stock movement buckets, category values, low-stock rows, out-of-stock rows, open POs, and recent activity with their API responses.
5. Select 7, 30, and 90 days. Confirm the summary/losses and movement use the selected period, daily buckets appear for 7/30, weekly buckets for 90, and snapshot widgets remain unchanged.
6. Activate the out-of-stock KPI link. Confirm it moves to the out-of-stock detail section and the listed products have zero on hand; confirm low-stock rows remain positive on-hand products.
7. Confirm overdue POs are visually prominent and the dashboard action links work. Confirm no disabled Adjust Stock action is shown.
8. Log in as Storekeeper. Confirm the same dashboard data is available and Admin-only quick actions are absent.
9. Check desktop, tablet, and mobile layouts; keyboard navigation and visible focus; empty responses; and one failed widget while other widgets remain usable.
