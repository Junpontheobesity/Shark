# Dashboard KPI Cards Step 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the dashboard summary cards with the approved four-card KPI row without backend changes.

**Architecture:** Extend the existing `KpiCard` with presentation props for icon, tone, whole-card link, and optional pill. Compose the four cards in `DashboardPage` from the existing summary query and formatters, preserving independent loading and error behavior.

**Tech Stack:** React, TypeScript, React Router, Tailwind CSS, Lucide React, Vitest, Testing Library.

**Spec:** `prompts/dashboard-kpi-cards-step-2.md`

## Global Constraints

- Use the existing `GET /api/v1/dashboard/summary` shape and existing overdue count.
- Do not add backend fields, endpoints, dependencies, revenue, profit, or sales behavior.
- Keep the existing dashboard alert strip and operational widgets unchanged.
- Use existing semantic tokens and project component patterns.
- Use exact link targets from the spec and do not invent a purchase-order status filter.
- Four desktop columns, two tablet columns, and one small-screen column.

## Review Focus

- A zero count must switch to neutral/green and show `All stocked`, not red or amber.
- The overdue pill must be absent when count is zero and present only for a positive count.
- The whole card link must remain keyboard-focusable and must not expose a link during loading/error.
- Whole-dollar formatting must use thousands separators and no decimals.
- Card order and exact routes must remain stable.

---

### Task 1: Extend `KpiCard` and prove reusable behavior

**Files:**
- Modify: `frontend/src/features/dashboard/components/KpiCard.tsx`
- Test: `frontend/src/features/dashboard/components/KpiCard.test.tsx`

**Interfaces:**
- Consumes: existing `KpiCard` props plus `icon`, `tone`, `to`, and `badge`.
- Produces: a semantic whole-card `Link` when `to` is present and data is available.

- [ ] **Step 1: Add failing tests for whole-card links, tone, icon, badge, loading, and error**

Add tests that render `KpiCard` with:
- `to="/products?out_of_stock=true"`
- `tone="destructive"`
- `icon={<span>icon</span>}`
- `badge={<span>1 overdue</span>}`
- `value="2"`
- `subValue="needs reorder"`

Assert:
- The card is a link with the exact `href`.
- The card contains the icon, label, value, subtext, and badge.
- The root link includes focus-visible and hover classes.
- Loading renders a status and no link.
- Error renders `Unavailable` and no link.

- [ ] **Step 2: Run the focused test and verify it fails**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/components/KpiCard.test.tsx`

Expected: the new behavior assertions fail because `KpiCard` does not yet accept/render the new props.

- [ ] **Step 3: Implement the minimal `KpiCard` extension**

Extend `KpiCard` with typed props for `icon`, `tone`, `to`, and `badge`. Render a `Link` root only when `to` is present and neither loading nor error is active. Preserve the existing skeleton and unavailable states. Apply existing semantic tone classes to the card and icon square.

- [ ] **Step 4: Run the focused test and verify it passes**

Run the same focused test command.

Expected: all `KpiCard` tests pass.

### Task 2: Compose and test the four dashboard KPI cards

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

**Interfaces:**
- Consumes: `summary.data` fields, `formatMoney` or a whole-dollar formatter, and the extended `KpiCard`.
- Produces: four exact-order cards with exact links and states.

- [ ] **Step 1: Add failing dashboard tests for card order, links, zero states, overdue pill, and formatting**

Update the dashboard test fixtures and assertions:
- Assert exact card order: Out of stock, Low stock, Open purchase orders, Inventory value.
- Assert exact card link targets.
- Assert positive out-of-stock and low-stock tones.
- Assert zero counts render `All stocked` and neutral/green styling.
- Assert `1 overdue` is present for positive count and absent when zero.
- Assert inventory cost and retail use whole-dollar formatting with commas and no decimals.
- Assert the responsive grid classes provide 1/2/4 columns.

- [ ] **Step 2: Run the focused dashboard test and verify it fails**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: the new card assertions fail against the current KPI markup.

- [ ] **Step 3: Replace the KPI card row in `DashboardPage`**

Render cards in the exact order with existing summary fields:
- Out of stock: red positive, success zero, `needs reorder`, exact product filter link.
- Low stock: amber positive, success zero, `at or below reorder level`, exact product filter link.
- Open POs: count, formatted outstanding value, optional overdue pill, `/purchase-orders`.
- Inventory value: whole-dollar cost and retail values, `/products`.

Use `KpiCard` and existing Lucide icons. Preserve summary loading/error behavior and the existing alert strip.

- [ ] **Step 4: Run the focused dashboard test and verify it passes**

Run the same focused dashboard test command.

Expected: all dashboard page tests pass.

### Task 3: Run full frontend verification

**Files:**
- No new production files.

- [ ] **Step 1: Run focused KPI and dashboard tests**

Run:

`cd frontend && npm run test -- --run src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: all focused tests pass.

- [ ] **Step 2: Run typecheck and lint**

Run:

`cd frontend && npm run typecheck`

`cd frontend && npm run lint`

Expected: both commands exit successfully.

- [ ] **Step 3: Run build and diff check**

Run:

`cd frontend && npm run build`

`git diff --check`

Expected: build succeeds and the diff has no whitespace errors.
