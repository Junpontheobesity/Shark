# Dashboard Charts — Step 4 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refine the dashboard stock movement chart, replace the inventory-value donut with the requested kiln-style category bar, and add the approved Needs reorder 8-row cap without changing APIs or dependencies.

**Architecture:** Keep the existing dashboard query hooks, `DashboardWidget` state wrapper, Recharts 3.11.3, and current response shapes. Make presentation-only helpers and components responsible for axis formatting, tooltip rows, category shares, stable color assignment, and empty-state detection.

**Tech Stack:** React, TypeScript, Recharts 3.11.3, Tailwind CSS, Lucide React, Vitest, Testing Library.

**Spec:** Current Step 4 request, with Step 3 behavior from `prompts/dashboard-needs-reorder-step-3.md`.

## Global Constraints

- No backend, API response-shape, database, dependency, or package-lock changes.
- Reuse `DashboardWidget`; do not modify it or `QueryState` unless implementation proves a required gap.
- Preserve the 7/30/90 selector and make it affect only the movement query.
- Keep all returned movement buckets and category values visible; do not hide or truncate data.
- Keep both dashboard roles on the same chart data.
- Keep the Needs reorder table complete in the API and cap only the dashboard view at 8 rows.
- No sales, revenue, profit, or stock-write behavior.
- Preserve the existing dashboard layout: charts are below the Needs reorder/Open POs row.

## Review Focus

- Y-axis labels are not clipped and compact values such as `1.2k` remain readable.
- Received is green and issued is amber with matching legend and sufficient contrast on white.
- Tooltip shows date, received units, and issued units; keyboard/touch behavior stays supported by Recharts.
- 30- and 90-day tick thinning avoids collisions while retaining consistent `Dec 1` labels.
- The chart keeps a linear scale in this step; Recharts supports `sqrt`, `log`, and `symlog`, but `log` cannot represent zero without special handling.
- Category percentages use largest remainder so one-decimal shares sum to exactly `100.0%`.
- Category colors are stable when row order changes and remain distinct across categories.
- Empty movement detection uses all-zero buckets, not only an empty array.
- Chart layout is 2/3 + 1/3 at xl and stacked below xl.
- The Needs reorder cap uses the existing sort and expands in place without changing footer links.

---

### Task 1: Refine the stock movement chart

**Files:**
- Modify: `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- Test: `frontend/src/features/dashboard/components/StockMovementChart.test.tsx`

**Interfaces:**
- Consumes: `DashboardMovement` from `frontend/src/features/dashboard/types.ts`.
- Produces: a chart with received/issued series, formatted axes, and tooltip rows.

- [ ] **Step 1: Add focused failing tests**

Cover:
- received config is green and issued config is amber, with matching legend labels
- tooltip content includes the date, `Units received`, received value, `Units issued`, and issued value
- compact-number formatting turns `1200` into `1.2k`
- dynamic Y-axis width is sufficient for the longest formatted maximum
- 7-day ticks show all labels, 30-day ticks thin to avoid collisions, and 90-day weekly ticks thin
- all date labels use the same `Dec 1` format
- chart keeps `accessibilityLayer` and an accessible chart label

- [ ] **Step 2: Run the focused test and verify RED**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/components/StockMovementChart.test.tsx`

Expected: FAIL against the current navy/blue colors, fixed axis width, and existing tick behavior.

- [ ] **Step 3: Implement the movement chart**

Keep the existing `BarChart`, grouped bars, `ChartContainer`, and `ChartTooltip`.

- Set received to green (`#15803d`) and issued to amber (`#b45309`) in the chart config.
- Use a non-negative dynamic Y-axis width derived from the longest formatted maximum, with `margin.left` no longer negative.
- Format Y-axis ticks compactly with `Intl.NumberFormat` compact notation.
- Use explicit `en-US` `Dec 1` date formatting.
- Use 7-day interval `0`, 30-day interval `4`, and 90-day interval `1` so 30/90 ticks are thinned without dropping data.
- Keep `accessibilityLayer`, chart `role="img"`, and the existing accessible name.
- Keep the linear Y scale; do not change scale or layout in this task.

- [ ] **Step 4: Run the focused test and verify GREEN**

Run the same focused test command.

Expected: all movement-chart tests pass.

### Task 2: Add category-share and color helpers

**Files:**
- Modify: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- Test: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

**Interfaces:**
- Consumes: `readonly DashboardCategoryValue[]`.
- Produces: a total, category shares, stable color assignments, and segment widths.

- [ ] **Step 1: Add focused failing tests**

Cover:
- largest-remainder percentages for a 33.3/33.3/33.4 split sum to exactly `100.0`
- one-decimal formatting and zero-value handling
- a category under 3% retains a visible segment minimum
- color mapping is identical after category order changes
- category colors are distinct
- total inventory value and category rows render value/share text

- [ ] **Step 2: Run the focused test and verify RED**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

Expected: FAIL because the current component only creates Pie/Cell data and has no share helper or stable color map.

- [ ] **Step 3: Implement category helpers**

- Parse endpoint strings to numbers only for presentation shares and total formatting.
- Compute one-decimal percentages with largest remainder.
- Sort category names for color assignment, then assign a fixed multi-hue palette so order changes cannot alter a category's color.
- Keep the palette distinct and non-blue-only.
- Use a positive-segment minimum width of 4px for tiny shares, while preserving the real percentage in the row.
- Keep the existing `formatMoney` convention for category values unless a focused formatting test proves a clearer existing helper.

- [ ] **Step 4: Run the focused test and verify GREEN**

Run the same focused test command.

Expected: all category helper/component tests pass.

### Task 3: Replace the category donut with the kiln-style bar

**Files:**
- Modify: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- Test: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

- [ ] **Step 1: Add failing rendering tests**

Cover:
- total inventory value is a heading
- one segmented stacked bar spans the component width
- each row has a color dot, category name, value, and one-decimal share
- tiny categories retain a visible sliver and readable row
- zero total renders no chart rows

- [ ] **Step 2: Run the focused test and verify RED**

Run the same test command.

Expected: FAIL because the current component renders a PieChart and legend.

- [ ] **Step 3: Replace the donut**

- Render a total inventory-value heading above the chart.
- Render one full-width segmented bar with one segment per category.
- Render a category row beneath it with dot, name, value, and share.
- Use the helpers from Task 2 for shares, colors, and tiny-segment width.
- Keep accessible names/labels for the bar and category rows.
- Do not use Recharts PieChart/Cell in this component.

- [ ] **Step 4: Run the focused test and verify GREEN**

Run the same focused test command.

Expected: all category bar tests pass.

### Task 4: Compose chart states and layout

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

- [ ] **Step 1: Add failing dashboard tests**

Cover:
- all-zero movement buckets produce the exact dynamic empty text `No stock movement in the last 7 days.` for a 7-day period
- a zero-total category response produces the existing category empty state
- movement error/retry remains isolated
- category error/retry remains isolated
- chart grid uses a 2/3 + 1/3 xl split and stacks below xl
- clicking 7/30/90 changes only the movement query; category and periodless widgets remain unchanged

- [ ] **Step 2: Run the focused dashboard test and verify RED**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: FAIL against the current all-zero movement behavior, 50/50 chart grid, and existing empty text.

- [ ] **Step 3: Compose the approved states and layout**

- Detect movement empty when `buckets.length === 0` or every bucket has zero received and issued units.
- Pass the dynamic period-specific empty message to `DashboardWidget`.
- Detect category empty when the response is empty or the sum of values is zero.
- Keep `DashboardWidget` loading/error/retry behavior unchanged.
- Change the chart grid to `xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]`.
- Keep the movement period control in the page header and scoped to `useDashboardMovement(period)`.

- [ ] **Step 4: Run the focused dashboard test and verify GREEN**

Run the same focused dashboard test command.

Expected: all dashboard page tests pass.

### Task 5: Cap the Needs reorder dashboard view

**Files:**
- Modify: `frontend/src/features/dashboard/components/DashboardTables.tsx`
- Test: `frontend/src/features/dashboard/components/DashboardTables.test.tsx`

- [ ] **Step 1: Add failing tests**

Cover:
- a 9-row array renders only the first 8 rows in existing sort order
- a `Show all 9` toggle expands to all rows in place
- the toggle label uses the array length
- 8 or fewer rows render without a toggle

- [ ] **Step 2: Run the focused test and verify RED**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/components/DashboardTables.test.tsx`

Expected: FAIL because the table currently renders every returned row and has no toggle.

- [ ] **Step 3: Implement the dashboard-only cap**

- Keep `NeedsReorderTable` responsible for the existing sort.
- Render only the first 8 sorted rows initially.
- Add an in-place `Show all N` toggle that expands to every row.
- Use the array length for `N`; do not add a backend total or pagination.
- Render no toggle for 8 or fewer rows.
- Keep both existing footer links unchanged.

- [ ] **Step 4: Run the focused test and verify GREEN**

Run the same focused test command.

Expected: all Needs reorder cap tests pass.

### Task 6: Run full frontend and backend verification

- [ ] **Step 1: Run the full frontend test suite**

Run:

`cd frontend && npm run test -- --run`

Expected: all frontend tests pass.

- [ ] **Step 2: Run typecheck and lint**

Run:

`cd frontend && npm run typecheck`

`cd frontend && npm run lint`

Expected: both exit successfully.

- [ ] **Step 3: Run build and diff check**

Run:

`cd frontend && npm run build`

`git diff --check`

Expected: build succeeds and the diff check is clean.

- [ ] **Step 4: Run the backend check**

Run:

`cd backend && python manage.py check`

Expected: Django reports no issues.

## Scale Decision

The current chart uses a linear Y scale and grouped bars. Recharts 3.11.3 supports `sqrt`, `log`, `symlog`, and `linear` Y-axis scale types. `sqrt` compresses large values while retaining zero; `log` or `symlog` can make an outlier easier to read but require a deliberate zero/negative-domain policy. A stacked layout is also available, but it would combine received and issued values and make per-series comparison harder.

For Step 4, keep the linear scale and grouped layout. This preserves exact values and avoids hiding data. If a real outlier is confirmed after the chart is reviewed, the next approved change should be a `sqrt` scale experiment, with a test for zero values and tooltip accuracy.

## Manual Check

1. Log in as Admin and open `/dashboard`.
2. Confirm the movement chart is two-thirds width and category chart one-third width at desktop xl; resize to tablet/mobile and confirm they stack.
3. Confirm received bars/legend are green and issued bars/legend are amber with strong contrast on white.
4. Hover/touch/focus the movement chart and confirm the card shows date, received units, and issued units.
5. Confirm Y-axis labels are not clipped and compact values are readable.
6. Switch 7/30/90 and confirm only the movement chart changes.
7. Confirm 30/90 x-axis labels are thin, readable, and consistently formatted `Dec 1`.
8. Confirm category chart shows total value, one full-width segmented bar, category dot/name/value/share rows, and visible tiny-category slivers.
9. Confirm percentages are one decimal and sum to 100.0%.
10. Confirm empty/error states and retry behavior remain isolated.
11. Log in as Storekeeper and confirm the same chart data and controls; no admin-only chart action appears.
12. Confirm the Needs reorder table shows 8 rows initially for 9+ rows, `Show all N` expands in place, and no toggle appears at 8 or fewer rows.
