# Phase 3C Remaining Dashboard Work Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish Phase 3C by aligning the dashboard layout with the approved Phase 3C plans without changing APIs or backend behavior.

**Architecture:** Preserve the existing dashboard hooks, widgets, table components, chart components, and query-state wrappers. Change only the dashboard composition order and the test that pins that order.

**Tech Stack:** React, TypeScript, React Router, Tailwind CSS, Vitest, Testing Library.

**Spec:** `docs/superpowers/plans/2026-12-20-dashboard-needs-reorder-table.md` and `docs/superpowers/plans/2026-12-20-dashboard-charts-step-4.md`

## Current Status

- Current branch: `compact-density`.
- The worktree is dirty with unrelated compact-density edits plus Phase 3C dashboard edits.
- The existing Phase 3C behavior is largely implemented:
  - `NeedsReorderTable` combines product name and mono SKU.
  - Exact `out of stock` / `low` badges include decorative icons.
  - Zero on-order rows show `not ordered`.
  - Admin and Storekeeper receive plain View links.
  - Needs reorder footer links are present.
  - Empty icon support is present in `QueryState` and `DashboardWidget`.
  - The dashboard-only 8-row cap and `Show all N` expansion are present.
  - Stock movement and category chart refinements are present.
- Focused dashboard tests currently pass: 6 files, 47 tests.
- Frontend typecheck currently passes.
- Frontend lint currently exits successfully with 10 existing `react(only-export-components)` warnings from chart helper exports.
- `git diff --check` currently passes.

## Remaining Gap

The existing Step 3 plan requires the Needs reorder/Open POs pair directly below the KPI row. The existing Step 4 plan requires the chart row below the Needs reorder/Open POs pair. The current `DashboardPage` and its test instead place the chart row directly below the KPI row and the Needs reorder/Open POs pair below the charts.

The only remaining Phase 3C code change is to make the dashboard composition order:

1. KPI row
2. Needs reorder/Open POs pair
3. Stock movement/category charts
4. Recent inventory activity
5. Quick Actions

No API, backend, dependency, or widget behavior change is required.

## Global Constraints

- No backend, API shape, database, dependency, package-lock, sales, revenue, profit, or stock-write changes.
- Preserve existing dashboard hooks and response mappings.
- Preserve existing widget loading, error, retry, and empty behavior.
- Preserve the 7/30/90 period control and scope it only to movement.
- Preserve the Needs reorder existing sort and all returned rows behind the dashboard-only cap.
- Preserve the existing two Needs reorder footer links.
- Preserve the existing chart layout: 2/3 movement + 1/3 category at xl, stacked below xl.
- Keep the current worktree changes intact; do not revert unrelated compact-density edits.

## Review Focus

- Dashboard order is KPI -> Needs reorder/Open POs -> charts -> recent activity -> quick actions.
- The Needs reorder/Open POs pair remains a 3-column xl grid with the Needs reorder widget spanning 2 columns.
- The chart row remains a 2/3 + 1/3 xl grid and stacks below xl.
- Existing chart, table, empty, error, and retry behavior remains unchanged.
- The test pinning dashboard order is updated without weakening existing widget assertions.
- No backend or API contract change is introduced.

---

### Task 1: Pin the approved Phase 3C dashboard order

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

**Interfaces:**
- Consumes: the current `DashboardPage` render and existing test fixtures.
- Produces: a failing test that requires KPI -> Needs reorder/Open POs -> charts.

- [ ] **Step 1: Update the dashboard order assertions**

In the existing `renders chart series, unified reorder details, and recent activity from API data` test:

- Keep all existing chart, table, footer, and widget assertions.
- Change `kpiGroup.nextElementSibling` to equal `layout`.
- Change `layout.nextElementSibling` to equal `chartLayout`.
- Keep `chartLayout` assertions for the 2/3 + 1/3 xl split and stacked below xl.
- Keep `layout` assertions for the xl 3-column grid and 2-column Needs reorder span.
- Keep the assertion that `chartLayout.nextElementSibling` is the recent activity section.

- [ ] **Step 2: Run the focused dashboard test and verify RED**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: FAIL because the current `DashboardPage` renders charts directly below the KPI row.

### Task 2: Move the operational widgets below the KPI row

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`

**Interfaces:**
- Consumes: the existing `lowStock`, `openPurchaseOrders`, `movement`, and `valueByCategory` query data.
- Produces: the approved dashboard composition order with no changed widget props or data flow.

- [ ] **Step 1: Reorder the existing dashboard blocks**

Move the existing `data-testid="needs-reorder-layout"` block from after the chart grid to immediately after the KPI row.

Keep the block unchanged except for its position:

- Needs reorder remains `xl:col-span-2`.
- Open purchase orders remains `xl:col-span-1`.
- Existing footer links, empty icon/text, loading/error/retry props, and table data remain unchanged.

Move the existing chart grid to immediately after the Needs reorder/Open POs pair.

- [ ] **Step 2: Run the focused dashboard test and verify GREEN**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: PASS with KPI -> Needs reorder/Open POs -> charts -> recent activity.

### Task 3: Verify the completed Phase 3C implementation

**Files:**
- No production file changes expected.

- [ ] **Step 1: Run focused Phase 3C tests**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/components/DashboardTables.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx src/features/dashboard/pages/DashboardPage.test.tsx src/components/QueryState.test.tsx src/features/dashboard/components/StockMovementChart.test.tsx src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

Expected: 6 test files and 47 tests pass.

- [ ] **Step 2: Run the full frontend test suite**

Run:

`cd frontend && npm run test -- --run`

Expected: all frontend tests pass.

- [ ] **Step 3: Run frontend static checks**

Run:

`cd frontend && npm run typecheck`

`cd frontend && npm run lint`

Expected: typecheck exits successfully; lint exits successfully, with only the existing chart-helper Fast Refresh warnings if they remain.

- [ ] **Step 4: Run build, backend check, and diff check**

Run:

`cd frontend && npm run build`

`cd backend && python manage.py check`

`git diff --check`

Expected: build succeeds, Django reports no issues, and the diff check is clean.

### Task 4: Record Phase 3C completion only after approval

**Files:**
- Modify: `docs/IMPLEMENTATION-PROGRESS.md`

- [ ] **Step 1: Update the checkpoint tracker**

After implementation, review, and explicit user approval:

- Mark Phase 3C — Operational widgets as `COMPLETED`.
- Record the review outcome and reviewer/date when known.
- Keep the Phase 4A checkpoint pending.
- Record that the dashboard composition order is KPI -> Needs reorder/Open POs -> charts -> recent activity.

- [ ] **Step 2: Confirm the tracker change is limited to Phase 3C**

Run:

`git diff -- docs/IMPLEMENTATION-PROGRESS.md`

Expected: only the Phase 3C status, review record, and approved layout decision are changed.
