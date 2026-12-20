# Dashboard Needs Reorder Table — Step 3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refine the existing dashboard Needs reorder table and place it beside Open POs below the KPI row.

**Architecture:** Keep the existing `NeedsReorderTable` and `DashboardWidget`. Extend the shared widget only for a green empty icon and footer content. Compose the table, footer links, and layout in `DashboardPage`.

**Tech Stack:** React, TypeScript, React Router, Tailwind CSS, Lucide React, Vitest, Testing Library.

**Spec:** `prompts/dashboard-needs-reorder-step-3.md`

## Global Constraints

- No backend, API shape, dependency, sales, revenue, profit, or stock-write changes.
- Keep the existing frontend sort and every returned row.
- Admin and Storekeeper actions are plain View links; no Create PO action.
- Reuse `DashboardWidget` loading, error, retry, and empty behavior.

## Review Focus

- Exact badge text and icon behavior.
- On-order-zero tag and positive on-order number.
- Admin/Storekeeper action parity.
- Footer links and no bulk action.
- Empty state exact text and green check.
- Wide/narrow layout and horizontal overflow.

---

### Task 1: Refine `NeedsReorderTable`

**Files:**
- Modify: `frontend/src/features/dashboard/components/DashboardTables.tsx`
- Test: `frontend/src/features/dashboard/components/DashboardTables.test.tsx`

- [ ] **Step 1: Add failing tests**

Cover:
- out-of-stock first, shortfall descending, SKU tie-break
- product name and mono SKU under it
- exact `out of stock` / `low` badge text and icon
- `not ordered` tag for zero on order
- Admin and Storekeeper View actions

- [ ] **Step 2: Run focused test and verify RED**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/components/DashboardTables.test.tsx`

Expected: FAIL because current table has separate SKU column, old badge text, no not-ordered tag, and Create PO action.

- [ ] **Step 3: Implement minimal table refinement**

Keep the existing component and sort. Merge SKU into Product. Update badges and on-order-zero tag. Make both roles View.

- [ ] **Step 4: Run focused test and verify GREEN**

Run the same focused test command.

Expected: all table tests pass.

### Task 2: Extend `DashboardWidget` empty state

**Files:**
- Modify: `frontend/src/components/QueryState.tsx`
- Modify: `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- Test: `frontend/src/components/QueryState.test.tsx`
- Test: `frontend/src/features/dashboard/components/DashboardWidget.test.tsx`

- [ ] **Step 1: Add failing tests**

Verify `EmptyState` can render a supplied icon and `DashboardWidget` forwards `emptyIcon`.

- [ ] **Step 2: Run focused tests and verify RED**

Run:

`cd frontend && npm run test -- --run src/components/QueryState.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx`

Expected: FAIL because empty icon props do not exist.

- [ ] **Step 3: Implement minimal empty icon support**

Add an optional `icon` prop to `EmptyState` and optional `emptyIcon` prop to `DashboardWidget`.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run the same focused test command.

Expected: all empty-state tests pass.

### Task 3: Compose dashboard layout, footer, and states

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

- [ ] **Step 1: Add failing dashboard tests**

Cover:
- Needs reorder pair is directly below KPI row
- wide/narrow xl layout and stacked classes
- footer links
- exact empty text and green check
- low-stock error/retry

- [ ] **Step 2: Run focused dashboard test and verify RED**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: FAIL against the current layout and widget behavior.

- [ ] **Step 3: Compose the approved dashboard state**

Move the pair below KPIs. Use wide/narrow xl columns. Add footer links. Pass a green check empty icon and exact empty text.

- [ ] **Step 4: Run focused dashboard test and verify GREEN**

Run the same focused dashboard test command.

Expected: all dashboard page tests pass.

### Task 4: Run full frontend verification

- [ ] **Step 1: Run all focused tests**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/components/DashboardTables.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx src/features/dashboard/pages/DashboardPage.test.tsx src/components/QueryState.test.tsx`

Expected: all focused tests pass.

- [ ] **Step 2: Run typecheck and lint**

Run:

`cd frontend && npm run typecheck`

`cd frontend && npm run lint`

Expected: both exit successfully.

- [ ] **Step 3: Run build and diff check**

Run:

`cd frontend && npm run build`

`git diff --check`

Expected: build succeeds and diff check is clean.
