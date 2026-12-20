# SHARK Dashboard Charts — Step 4 Implementation Prompt

## Goal

Implement the approved Step 4 dashboard chart refinements and the approved
small Needs reorder dashboard cap. Keep existing APIs and response shapes
unchanged.

## Skills and design docs read

- `AGENTS.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/DESIGN.md`
- `docs/api/openapi.yml`
- `docs/superpowers/plans/2026-12-20-dashboard-charts-step-4.md`

## Existing code inspected

- `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.test.tsx`
- `frontend/src/components/ui/chart.tsx`
- `frontend/src/features/dashboard/types.ts`
- `frontend/src/features/dashboard/formatters.ts`
- `frontend/package.json`

## Decisions and assumptions

- Recharts 3.11.3 is already installed; no dependency changes.
- Keep the existing linear scale and grouped bars. Recharts offers `sqrt`,
  `log`, and `symlog`, but the current step does not change scale.
- Use green for received and amber for issued.
- Use largest remainder for one-decimal category shares.
- Keep `DashboardWidget` and `QueryState` unchanged unless a required gap is
  proven during implementation.
- The Needs reorder API remains complete; only the dashboard view is capped.

## Files likely to change

- `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.test.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.test.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

## Implementation requirements

### Stock movement

- Fix clipped Y-axis labels with dynamic width and non-negative left margin.
- Format Y ticks compactly, for example `1.2k`.
- Use green received and amber issued colors with matching legend.
- Preserve the tooltip date, received units, and issued units.
- Keep Recharts `accessibilityLayer` and chart aria-label.
- Use consistent `Dec 1` date labels.
- Thin 30-day and 90-day ticks without dropping data.
- Keep the 7/30/90 selector and scope it only to movement.
- Detect empty movement when the array is empty or every bucket is all zero.
- Show `No stock movement in the last N days.` for empty movement.

### Inventory value by category

- Replace the donut with a full-width segmented stacked bar.
- Add a total inventory-value heading.
- Render category rows with dot, name, value, and one-decimal share.
- Use stable, distinct, non-blue-only colors based on category name.
- Keep tiny positive categories visible with a 4px minimum segment width.
- Use largest remainder so one-decimal shares sum to `100.0%`.
- Show the existing empty state for empty or zero-total values.

### Layout

- Put movement and category charts below the Needs reorder/Open POs row.
- Use a 2/3 + 1/3 split at xl and stack below xl.

### Needs reorder dashboard cap

- Keep the existing sort: out of stock first, then shortfall descending, then SKU.
- Initially render only the first 8 sorted rows.
- Add an in-place `Show all N` toggle that expands to every row.
- Use the array length for `N`.
- Do not show a toggle for 8 or fewer rows.
- Keep the existing two footer links to the filtered product lists.

## Business and security rules

- No backend changes.
- No API response-shape changes.
- No new dependencies.
- No sales, revenue, profit, stock writes, or change history.
- Dashboard reads remain authenticated and shared by both roles.
- Frontend presentation may compute shares and display cap only.

## Acceptance criteria

- Movement labels, colors, tooltip, ticks, and empty state match the request.
- Category bar, total, rows, stable colors, tiny slivers, and percentages match.
- Chart layout is 2/3 + 1/3 at xl and stacked below xl.
- Needs reorder renders 8 rows initially and expands in place.
- No toggle appears for 8 or fewer rows.
- Existing footer links remain unchanged.
- `DashboardWidget` and `QueryState` remain unchanged unless required.

## Checks

From `frontend`:

- `npm run test -- --run src/features/dashboard/components/StockMovementChart.test.tsx`
- `npm run test -- --run src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`
- `npm run test -- --run src/features/dashboard/components/DashboardTables.test.tsx`
- `npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`
- `npm run test -- --run`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

From `backend`:

- `python manage.py check`

Also:

- `git diff --check`

## Manual test steps

1. Log in as Admin and open `/dashboard`.
2. Confirm received bars/legend are green and issued bars/legend are amber.
3. Hover/touch/focus the movement chart and confirm date, received units, and issued units.
4. Confirm Y labels are not clipped and compact values are readable.
5. Switch 7/30/90 and confirm only movement changes.
6. Confirm 30/90 ticks are readable and consistently formatted.
7. Confirm category chart shows total value, full-width segmented bar, and category rows.
8. Confirm percentages sum to `100.0%` and tiny categories remain visible.
9. Confirm movement/category empty and error/retry states.
10. Confirm charts are 2/3 + 1/3 at xl and stack below xl.
11. Confirm Needs reorder shows 8 rows for 9+, `Show all N` expands in place, and no toggle at 8 or fewer.
12. Confirm both footer links remain.
13. Log in as Storekeeper and confirm the same chart data and controls.
