# Chart-Led Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the dashboard's current table-first composition with a SaaS-style analytics workspace featuring four charts and full operational detail below them.

**Architecture:** Keep the existing dashboard API hooks, query keys, role handling, and business rules. Refresh the two existing chart components, add low-stock and open-PO chart components that consume the current typed response data, then recompose the page so charts precede the detail tables.

**Tech Stack:** React, TypeScript, Tailwind CSS, existing shadcn/ui components, Recharts, Vitest, React Testing Library, Vite.

**Spec:** `docs/superpowers/specs/2026-12-20-dashboard-chart-led-analytics-design.md`

## Global Constraints

- Keep the dashboard-only scope; leave the application shell, global theme, and other routes unchanged.
- Use only fields from the existing dashboard endpoints. Add no endpoint, response field, database change, migration, or dependency.
- Do not add revenue, profit, sales, top movers, slow stock, integrity-check, or unsupported metrics.
- Preserve existing query keys, period support, link destinations, role-aware actions, and backend permissions.
- Keep each API resource's loading, error/retry, and empty behavior isolated from unrelated widgets.
- Preserve complete low-stock and open-PO tables for record-level review and actions.
- Do not present the period loss total as a trend; the API does not provide loss buckets.
- Keep visible labels and keyboard focus; do not encode chart meaning through color alone.

## Review Focus

- **Movement period buckets:** 7/30-day daily and 90-day weekly values retain correct date labels and received/issued series. Pin this in Task 1 chart tests.
- **Large operational lists:** charts use only the first six API-ordered records while detail tables retain every row. Pin ordering and truncation in Task 2 tests.
- **Missing dates and zero values:** null PO dates remain understandable and zero-valued bars are valid. Pin this in Task 2 tests.
- **Independent resource failure:** a low-stock or PO chart failure must not blank movement, category, or other data. Preserve and extend Task 3 page tests.
- **Narrow widths and long labels:** charts must remain legible and tables must scroll inside their own region without page-level overflow. Verify at 320px and 375px in browser review.

---

### Task 1: Refresh the Existing Analytics Charts

**Files:**
- Modify: `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- Test: `frontend/src/features/dashboard/components/StockMovementChart.test.tsx`
- Modify: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- Test: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

**Interfaces:**
- Consumes: `DashboardMovement` and `DashboardCategoryValue` from `../types`.
- Produces:
  - Existing `StockMovementChart` and `InventoryValueByCategoryChart` exports with unchanged props.
  - `getCategoryChartRows(categories: readonly DashboardCategoryValue[]): DashboardCategoryValue[]`, sorted by numeric value descending, then category name ascending for ties.

- [ ] **Step 1: Write failing tests for the revised chart forms**

Add/update tests with these names and assertions:

- `renders received and issued as labeled time-series lines`: config retains `Units received` / `Units issued`; rendered chart has an accessible name and both labels.
- `formats daily and weekly bucket labels`: 7/30 daily and 90 weekly buckets retain the expected date labels.
- `sorts category chart rows by value with a stable tie break`: `getCategoryChartRows` returns larger values first and category name ascending for equal values.
- `renders category bars in descending value order with exact values`: the larger category precedes the smaller category, with exact money values visible in the text list.
- Keep `keeps category colors stable when category order changes` and the zero-total state test.

- [ ] **Step 2: Run the focused chart tests and verify the new expectations fail**

Run from `frontend`:

```powershell
npm run test -- --run src/features/dashboard/components/StockMovementChart.test.tsx src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx
```

Expected: failures identify the old grouped-bar movement chart and segmented category display; unrelated formatting and color-stability tests continue to pass.

- [ ] **Step 3: Implement the chart-led visualizations**

Render stock movement as a time-series line chart with distinguishable received/issued series, date and unit labels, and the existing summary/legend. Render category values as descending horizontal bars using the existing stable category-color mapping and exact formatted list values. Preserve the existing component props, query data, and no-data contract; remove only segment-specific helpers/tests that are no longer used.

- [ ] **Step 4: Run the focused chart tests**

Run the command from Step 2.

Expected: both test files pass, including the 90-day weekly data case, stable category colors, accessible descriptions, and zero/empty handling.

---

### Task 2: Add Low-Stock and Open-PO Comparison Charts

**Files:**
- Create: `frontend/src/features/dashboard/components/LowStockGapChart.tsx`
- Test: `frontend/src/features/dashboard/components/LowStockGapChart.test.tsx`
- Create: `frontend/src/features/dashboard/components/OpenPurchaseOrderCommitmentChart.tsx`
- Test: `frontend/src/features/dashboard/components/OpenPurchaseOrderCommitmentChart.test.tsx`

**Interfaces:**
- Consumes: `readonly DashboardLowStockProduct[]` and `readonly DashboardOpenPurchaseOrder[]` from `../types`.
- Produces:
  - `LowStockGapChart({ rows }: { rows: readonly DashboardLowStockProduct[] })`
  - `OpenPurchaseOrderCommitmentChart({ purchaseOrders }: { purchaseOrders: readonly DashboardOpenPurchaseOrder[] })`
  - `getLowStockChartRows(rows: readonly DashboardLowStockProduct[]): readonly DashboardLowStockProduct[]`
  - `buildOpenPurchaseOrderChartRows(purchaseOrders: readonly DashboardOpenPurchaseOrder[]): OpenPurchaseOrderChartRow[]`
  - `OpenPurchaseOrderChartRow`: `{ po_number: string; supplier_name: string; expected_date: string | null; is_overdue: boolean; outstanding_value: number }`
- Both components display at most the first six input records in the API's existing order. The complete rows remain available to Task 3 detail tables.

- [ ] **Step 1: Write failing tests for low-stock and PO chart data**

Add tests named `limits the reorder comparison to the first six API rows` and `builds PO commitment chart rows without changing order`. Assert the low-stock chart uses returned on-hand and reorder values; the PO mapper retains source identity/date/overdue fields and converts the decimal-string outstanding value to a number. Add component tests asserting visible series labels and accessible names `On-hand quantity and reorder level for products needing reorder` and `Outstanding purchase value by open purchase order`. Cover a null due date rendered as `Not set` via `formatDashboardDate`, an overdue text label, more than six rows, and zero quantities/values.

- [ ] **Step 2: Run the new chart tests and verify they fail**

Run from `frontend`:

```powershell
npm run test -- --run src/features/dashboard/components/LowStockGapChart.test.tsx src/features/dashboard/components/OpenPurchaseOrderCommitmentChart.test.tsx
```

Expected: the tests fail because the chart components do not yet exist.

- [ ] **Step 3: Implement both chart components**

Use the existing Recharts and `ChartContainer` patterns. Keep transformations presentation-only: preserve endpoint order, use the existing `shortfall`, `quantity_on_hand`, and `reorder_level` fields, convert the PO's existing decimal-string `outstanding_value` for chart plotting, and label overdue/null-date records in text. Use `formatDashboardDate` for date labels so null dates read `Not set`. Do not recalculate stock or PO business rules.

- [ ] **Step 4: Run the new chart tests**

Run the command from Step 2.

Expected: both tests pass, including the six-record cap, unchanged source order, missing-date label, zero-value behavior, and accessible text.

---

### Task 3: Recompose the Dashboard Around the Charts

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

**Interfaces:**
- Consumes: existing dashboard hooks and chart components from Tasks 1 and 2.
- Produces: the same route and data behavior, with the order header/actions → attention strip → four KPIs → four chart panels → complete low-stock/PO tables → recent activity.

- [ ] **Step 1: Write failing page tests for the new hierarchy**

Add a test named `places all four chart panels before complete low-stock and open-PO tables`; assert chart panels precede their detail tables, tables retain all API rows, and chart helpers show no more than six. Verify the period selector remains attached only to movement. Keep existing Admin/Storekeeper action, navigation, loading/error/retry, empty-state, and alert-link assertions.

- [ ] **Step 2: Run the focused page tests and verify the hierarchy expectation fails**

Run from `frontend`:

```powershell
npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx
```

Expected: the current page fails the new chart-first hierarchy assertion while existing behavior tests remain meaningful.

- [ ] **Step 3: Recompose the page without changing data behavior**

Move the existing actions into the header action group without duplicating destinations. Keep the attention strip and four KPIs below the header. Place the stock movement/category charts in the first chart row, then the low-stock/PO comparison charts. Place complete low-stock and PO tables after the charts, followed by recent activity. Render low-stock and PO chart loading/error/empty states from their existing resource hooks; use the same resolved data for their detail tables without duplicate requests or duplicate error cards. Preserve all existing action visibility, links, and period semantics.

- [ ] **Step 4: Run all dashboard tests**

Run from `frontend`:

```powershell
npm run test -- --run src/features/dashboard
```

Expected: all dashboard tests pass, including independent resource failures, role-aware actions, existing links, all chart mappings, and chart-before-table order.

- [ ] **Step 5: Perform the responsive and accessibility review**

Review Admin and Storekeeper dashboard states at 1440px, 1024px, 768px, 375px, and 320px. Verify no page-level horizontal overflow, contained table scrolling, readable chart labels, visible focus, non-color status cues, and the 7/30/90 movement behavior. Check all changed text/background pairs meet 4.5:1 contrast.

- [ ] **Step 6: Run final checks**

From `frontend`, run:

```powershell
npm run test -- --run
npm run typecheck
npm run lint
npm run build
```

From `backend`, run:

```powershell
python manage.py check
```

From the repository root, run:

```powershell
git diff --check
```

Expected: all commands exit successfully; report any existing lint or bundle-size warnings without suppressing them. Keep Phase 3D active until the user completes the review gate.
