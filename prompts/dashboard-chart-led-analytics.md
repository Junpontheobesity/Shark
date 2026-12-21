# Implementation Prompt: Chart-Led Dashboard Analytics

## Goal

Replace the current `/dashboard` composition with the approved SaaS-style chart-led analytics layout. Make the structural change obvious: put four analytical chart panels before the complete low-stock and open-purchase-order detail tables. Preserve the existing application shell, APIs, roles, actions, and business behavior.

## Skills and approved design docs read

- `ui-ux-pro-max` — selected the relevant Data-Dense Dashboard direction; rejected the unrelated Enterprise Gateway pattern.
- `brainstorming` — gathered the user's intent, compared layout approaches, and recorded the chosen chart-led approach.
- `writing-plans` — created the approved task breakdown.
- Approved requirements and design:
  - `AGENTS.md`
  - `docs/DESIGN.md`, especially dashboard and analytics rules
  - `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
  - `docs/IMPLEMENTATION-PROGRESS.md`
  - `docs/api/openapi.yml`
  - `docs/superpowers/specs/2026-12-20-dashboard-chart-led-analytics-design.md`
  - `docs/superpowers/plans/2026-12-20-dashboard-chart-led-analytics.md`
- Relevant code inspected:
  - `frontend/src/features/dashboard/pages/DashboardPage.tsx` and its test
  - `frontend/src/features/dashboard/types.ts`, `api.ts`, and `hooks.ts`
  - `StockMovementChart.tsx` and tests
  - `InventoryValueByCategoryChart.tsx` and tests
  - `DashboardTables.tsx` and tests
  - `DashboardWidget.tsx`, `KpiCard.tsx`, and `dashboardTheme.css`
  - `backend/apps/reports/services.py` for existing response fields and API ordering
  - `frontend/src/components/ui/chart.tsx` for current Recharts wrapper and tooltip patterns

## Decisions and assumptions

- The user selected **Chart-led analytics** over Operations control tower and SaaS bento.
- “Full redesign” means the `/dashboard` page composition, not the global shell or other routes.
- “More charts” means four chart panels using existing response data: stock movement, category inventory value, low-stock gaps, and outstanding PO value.
- Low-stock and PO charts use only the first six items in the API's existing order; their complete detail tables remain below.
- The new charts are presentation-only. Do not recalculate stock, reorder, PO, or overdue business rules.
- Use the existing dashboard-local palette as support, not as the redesign itself. The primary change is layout hierarchy and chart form.
- Keep current Inter typography, React/Tailwind/shadcn patterns, and the existing Recharts dependency.
- The existing period loss amount is one period total, not a series; do not make a loss trend chart or add a new KPI in this change.
- Work in the existing dirty checkout and preserve unrelated user changes. Do not commit unless explicitly asked.

## Files likely to change

- Modify:
  - `frontend/src/features/dashboard/pages/DashboardPage.tsx`
  - `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
  - `frontend/src/features/dashboard/components/StockMovementChart.tsx`
  - `frontend/src/features/dashboard/components/StockMovementChart.test.tsx`
  - `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
  - `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`
- Create:
  - `frontend/src/features/dashboard/components/LowStockGapChart.tsx`
  - `frontend/src/features/dashboard/components/LowStockGapChart.test.tsx`
  - `frontend/src/features/dashboard/components/OpenPurchaseOrderCommitmentChart.tsx`
  - `frontend/src/features/dashboard/components/OpenPurchaseOrderCommitmentChart.test.tsx`
- Do not modify backend, API schemas, database models, migrations, `frontend/src/index.css`, or dependencies.

## Visual interpretation and layout

Use a light SaaS analytics workspace inside the existing navy shell. Do not merely recolor the current page. The reading order is:

```text
Dashboard title + period selector + existing actions
Attention strip
Compact four-KPI strip
[Stock movement trend — wide] [Category inventory value — ranked bars]
[Low-stock vs reorder — ranked bars] [Open PO commitment — ranked bars]
[Complete Needs reorder table] [Complete Open purchase orders table]
[Recent activity]
```

- On wide desktop, use a 12-column chart grid: movement receives the widest panel, category value a narrower panel, and low-stock / PO comparisons share the next row.
- At tablet widths, use two columns only where chart labels remain readable; otherwise stack chart panels.
- At 375px and 320px, stack panels in reading order. Keep horizontal overflow inside tables; never allow page-level horizontal scrolling.
- Keep the dashboard-local warm-neutral and navy palette where it remains useful. Use positive green for received stock, neutral navy for issued stock, and preserve warning/critical colors for actual warning/critical states.
- Keep exact chart values, units, dates, legends, accessible names, and keyboard focus visible. Color must not be the only way to distinguish series or overdue state.

## Implementation requirements

### Existing charts

1. Change stock movement to a time-series line chart for the existing daily 7/30 and weekly 90-day buckets. Keep the existing props and helpers. Preserve “Units received” and “Units issued” labels, period totals, accessible description, and date formatting.
2. Replace the segmented inventory-by-category bar with descending horizontal bars using the existing `value` data. Keep exact formatted amounts available in a text/list fallback and preserve stable category colors, including when input order changes.

### New charts

3. Add `LowStockGapChart({ rows }: { rows: readonly DashboardLowStockProduct[] })`. Compare returned `quantity_on_hand` and `reorder_level` for at most the first six API-ordered rows. Preserve the existing full low-stock table for all records.
   - Accessible name: `On-hand quantity and reorder level for products needing reorder`.
4. Add `OpenPurchaseOrderCommitmentChart({ purchaseOrders }: { purchaseOrders: readonly DashboardOpenPurchaseOrder[] })`. Plot at most the first six API-ordered POs using their existing `outstanding_value`; retain PO number, supplier, `expected_date`, and `is_overdue` as text.
   - Accessible name: `Outstanding purchase value by open purchase order`.
   - Use `formatDashboardDate`; a null date must read `Not set`.
   - Label overdue state in text, not color alone. The plotted amount is outstanding purchase cost, never revenue/profit.

### Page composition and behavior

5. Recompose `DashboardPage` in the approved order: header/actions, attention strip, four existing KPIs, the four chart panels, full low-stock and PO tables, then recent activity.
6. Preserve current action destinations and role visibility. Keep the period selector accessible and ensure it changes only the movement chart.
7. Reuse existing query hooks and data. For low-stock and PO data, the chart panel owns that resource's loading/error/empty state; render the corresponding full detail table only when the same query data is available. Do not duplicate requests or duplicate error cards.
8. Preserve independent behavior for other dashboard resources, including retry actions, empty states, summary alerts, all-clear state, links, and role-aware actions.
9. Keep the existing `DashboardWidget` and `ChartContainer` patterns. Do not add a visualization library or broad shared-component refactor.

## Business rules

- The dashboard is identical for Admin and Storekeeper except for already-approved quick actions.
- The backend remains authoritative for all roles and permissions; hiding an action is not authorization.
- Purchase orders and adjustments remain admin-only; do not add or expose new stock operations.
- No stock business rules, API routes, response fields, or data calculations may move into the frontend.
- The stock ledger remains the only audit trail. Do not add product/user change history.
- Do not assume sales are recorded. No sales, revenue, or profit chart.
- No top-movers, slow-stock, integrity-check, or multiple-warehouse content.

## Security requirements

- Keep all existing dashboard requests authenticated and available to the roles already approved by the backend.
- Do not change authentication, token handling, CORS, or role checks.
- Do not expose credentials or secrets; do not introduce new environment variables.
- Do not change API permissions or backend routes.

## Acceptance criteria

- The page is unmistakably chart-led and structurally different from the current tables-before-charts layout.
- Four chart panels render from the existing endpoint data with accurate units, dates, amounts, and labels.
- Low-stock and open-PO detail tables retain every API row and existing links/actions.
- Low-stock/PO charts preserve API order and cap at six displayed records.
- Admin and Storekeeper continue to see the same data with only existing action differences.
- Period selection changes only period-aware movement data.
- Loading, error/retry, empty, alert, and all-clear behavior remains isolated and usable.
- No page-level horizontal overflow at 320px, 375px, 768px, 1024px, or 1440px.
- Text contrast is at least 4.5:1 for normal text; focus is visible; chart meaning is not conveyed by color alone.
- No backend, API, database, global theme, dependency, or unrelated worktree change is introduced.

## Checks to run

From `frontend`:

```powershell
npm run test -- --run src/features/dashboard
npm run test -- --run
npm run typecheck
npm run lint
npm run build
```

From `backend`:

```powershell
python manage.py check
```

From the repository root:

```powershell
git diff --check
```

Report exact outcomes and retain existing lint or bundle-size warnings without suppressing them.

## Manual test steps

1. Start Django with `Set-Location backend; python manage.py runserver` and the frontend with `Set-Location frontend; npm run dev`. Watch both terminals for errors.
2. Sign in as Admin and open `/dashboard`.
3. Confirm the new order: title/actions, attention strip, KPIs, four charts, complete detail tables, recent activity. Check that the category chart ranks values descending and the low-stock and PO charts show no more than six records while their tables retain all records.
4. Select 7, 30, and 90 days. Confirm only the stock movement chart changes and 90 days uses weekly labels.
5. Confirm low-stock and PO chart labels agree with the table; overdue POs say “overdue”; POs without an expected date say “Not set”.
6. Sign in as Storekeeper. Confirm the same dashboard data is visible and existing admin-only actions are absent; retain the existing Receive stock and Issue stock actions.
7. At 1440px, 1024px, 768px, 375px, and 320px, confirm charts stack/read well, long labels remain understandable, tables scroll internally, and the page has no horizontal overflow.
8. Tab through controls and links to verify visible focus and that chart context is available without relying on color alone.
