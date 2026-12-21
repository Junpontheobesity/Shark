# SHARK Phase 3C Remaining Dashboard Work

## Goal

Finish Phase 3C by aligning the dashboard composition order with the approved
Phase 3C plans. Preserve all existing Phase 3C behavior and change no APIs,
backend behavior, dependencies, or widget data flow.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/superpowers/plans/2026-12-20-dashboard-needs-reorder-table.md`
- `docs/superpowers/plans/2026-12-20-dashboard-charts-step-4.md`
- `docs/superpowers/plans/2026-12-20-phase-3c-remaining.md`

## Existing code inspected

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.test.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.test.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/QueryState.test.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.test.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

## Current state

The current branch is `compact-density`. The worktree is dirty with unrelated
compact-density edits plus Phase 3C dashboard edits. Do not revert or
overwrite unrelated changes.

Most Phase 3C behavior is already implemented:

- Needs reorder combines product name and mono SKU.
- Exact `out of stock` / `low` badges include icons.
- Zero on-order rows show `not ordered`.
- Admin and Storekeeper receive plain View links.
- Needs reorder footer links are present.
- Empty icon support exists in `QueryState` and `DashboardWidget`.
- The dashboard-only 8-row cap and `Show all N` expansion exist.
- Stock movement and category chart refinements exist.

Focused dashboard tests currently pass: 6 files, 47 tests. Frontend typecheck
passes. Frontend lint exits successfully with 10 existing
`react(only-export-components)` warnings from chart helper exports.
`git diff --check` passes.

## Remaining gap

The current `DashboardPage` and test place the chart row directly below the
KPI row and the Needs reorder/Open POs pair below the charts.

The approved Phase 3C plans require:

1. KPI row
2. Needs reorder/Open POs pair
3. Stock movement/category charts
4. Recent inventory activity
5. Quick Actions

The only remaining code change is to reorder the existing dashboard blocks.

## Decisions and assumptions

- The existing dashboard hooks and response mappings stay unchanged.
- The existing widget props and data flow stay unchanged.
- The existing chart layout stays a 2/3 + 1/3 xl split and stacks below xl.
- The existing Needs reorder/Open POs layout stays a 3-column xl grid with
  Needs reorder spanning 2 columns.
- The existing 7/30/90 period control stays scoped to movement.
- The existing Needs reorder sort, dashboard-only cap, footer links, and
  empty/error/loading behavior stay unchanged.
- No backend or API contract change is needed.

## Files likely to change

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

The implementation plan also includes `docs/IMPLEMENTATION-PROGRESS.md`
only after implementation, review, and explicit approval.

## Implementation requirements

### Test-first layout contract

In the existing `renders chart series, unified reorder details, and recent
activity from API data` test:

- Keep all existing chart, table, footer, and widget assertions.
- Require `kpiGroup.nextElementSibling` to equal the Needs reorder/Open POs
  layout.
- Require the Needs reorder/Open POs layout's next sibling to equal the chart
  layout.
- Keep the chart layout assertions for the 2/3 + 1/3 xl split and stacked
  below xl.
- Keep the Needs reorder/Open POs assertions for the xl 3-column grid,
  2-column Needs reorder span, and 1-column Open POs span.
- Keep the assertion that the chart layout's next sibling is recent activity.

Run the focused dashboard test and confirm it fails before the code change.

### Dashboard composition

Move the existing `data-testid="needs-reorder-layout"` block from after the
chart grid to immediately after the KPI row.

Keep the block unchanged except for its position:

- Needs reorder remains `xl:col-span-2`.
- Open purchase orders remains `xl:col-span-1`.
- Existing footer links, empty icon/text, loading/error/retry props, and table
  data remain unchanged.

Move the existing chart grid to immediately after the Needs reorder/Open POs
pair.

Run the focused dashboard test and confirm it passes.

## Business and security rules

- No backend changes.
- No API response-shape changes.
- No database changes.
- No new dependencies.
- No sales, revenue, profit, stock writes, or change history.
- Dashboard reads remain authenticated and shared by both roles.
- Keep backend role enforcement authoritative.
- Do not add admin-only dashboard actions for Storekeepers.

## Acceptance criteria

- Dashboard order is KPI -> Needs reorder/Open POs -> charts -> recent activity
  -> Quick Actions.
- Needs reorder and Open POs remain directly below the KPI row.
- The chart row remains below the Needs reorder/Open POs pair.
- Needs reorder remains 2 columns at xl and Open POs remains 1 column.
- The chart row remains 2/3 movement + 1/3 category at xl and stacks below xl.
- Existing chart, table, empty, error, and retry behavior remains unchanged.
- Existing footer links remain unchanged.
- Existing 7/30/90 movement period behavior remains unchanged.
- No backend or API contract change is introduced.

## Checks

From `frontend`:

- `npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`
- `npm run test -- --run src/features/dashboard/components/DashboardTables.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx src/features/dashboard/pages/DashboardPage.test.tsx src/components/QueryState.test.tsx src/features/dashboard/components/StockMovementChart.test.tsx src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`
- `npm run test -- --run`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

From `backend`:

- `python manage.py check`

Also:

- `git diff --check`

## Manual test steps

1. Start the frontend dev server and watch its terminal.
2. Log in as Admin and open `/dashboard`.
3. Confirm the KPI row appears first.
4. Confirm Needs reorder and Open POs appear directly below the KPI row.
5. Confirm the stock movement and category charts appear below the
   Needs reorder/Open POs pair.
6. Confirm recent inventory activity appears below the charts.
7. Resize to desktop xl and confirm:
   - Needs reorder spans 2 columns and Open POs spans 1 column.
   - Movement spans 2/3 and category spans 1/3.
8. Resize to tablet/mobile and confirm both grids stack.
9. Confirm existing table, chart, empty, error, retry, and footer behavior is
   unchanged.
10. Log in as Storekeeper and confirm the same dashboard order and data.
