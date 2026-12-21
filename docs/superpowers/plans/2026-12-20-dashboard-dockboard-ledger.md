# Dashboard Dockboard Ledger Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace only `/dashboard` with the approved Dockboard Ledger visual world while preserving every existing dashboard data contract, route, permission, loading state, and role behavior.

**Architecture:** Keep all dashboard API hooks and response mapping unchanged. Add one pure call-priority helper for the first-viewport operating call, then apply the selected visual world through dashboard-local page/component classes. Preserve existing component responsibilities and test seams.

**Tech Stack:** React, TypeScript, React Router, TanStack Query, Tailwind CSS, shadcn/ui, Recharts, Vitest, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-20-dashboard-redesign-design.md`

## Global Constraints

- Preserve existing dashboard APIs and response shapes; no backend, database, migration, endpoint, or dependency changes.
- Preserve the existing application shell, sidebar, header, routes, and role rules.
- Preserve the existing dashboard composition and independent widget loading/error/retry/empty behavior.
- Use the selected Dockboard Ledger world only on `/dashboard`: dark near-black `#101820`, warm paper `#f7f3e8`, safety yellow `#ffbf00`, critical red `#e94a3f`, and positive green `#19a974`.
- Use safety yellow only for the current primary operating call; never use color alone to communicate status.
- Exception priority is fixed: out of stock → overdue PO → low stock.
- Keep dashboard data identical for Admin and Storekeeper; only quick actions differ.
- Do not add sales, revenue, profit, fabricated values, or historical comparisons.
- Keep all existing test behavior unless the visual-world replacement intentionally changes presentation.

## Review Focus

- **Multiple exceptions:** The primary call must follow out of stock → overdue PO → low stock, regardless of count. Pin this in the helper test.
- **No exception:** The callout must render a calm all-clear state and must not link to an action.
- **Missing summary:** The summary error/loading state must remain isolated and must not show a fake zero.
- **Long names:** Product, supplier, category, and document labels must not overflow the page or hide values.
- **Responsive widths:** The page must not overflow at 320px, tablet, or desktop widths; tables remain confined to their own horizontal scroll region.

---

### Task 1: Add the Dockboard primary-call helper

**Files:**
- Create: `frontend/src/features/dashboard/dockboard.ts`
- Test: `frontend/src/features/dashboard/dockboard.test.ts`
- Consume: `frontend/src/features/dashboard/pages/DashboardPage.tsx`

**Interfaces:**
- Consumes: `DashboardSummary` and `DashboardOpenPurchaseOrder` types from `frontend/src/features/dashboard/types.ts`.
- Produces:
  - `export type DockboardCall = { kind: 'out-of-stock' | 'overdue-po' | 'low-stock' | 'clear'; label: string; detail: string; to?: string }`
  - `export function getDockboardCall(summary: DashboardSummary, openPurchaseOrders: readonly DashboardOpenPurchaseOrder[]): DockboardCall`

- [ ] **Step 1: Write the failing helper test**

Add tests that assert:

```ts
expect(getDockboardCall(summaryWithAllExceptions, openOrders)).toEqual({
  kind: 'out-of-stock',
  label: '2 out of stock',
  detail: 'Next: review zero-stock products',
  to: '/products?out_of_stock=true',
})
```

Also assert:
- overdue PO wins when out-of-stock count is zero:
  `kind: 'overdue-po'`, `label: '1 overdue PO'`, `detail: 'Next: review PO-000008'`, `to: '/purchase-orders/8'`.
- low stock wins when out-of-stock and overdue counts are zero:
  `kind: 'low-stock'`, `label: '4 low stock'`, `detail: 'Next: review low-stock products'`, `to: '/products?low_stock=true'`.
- all clear:
  `kind: 'clear'`, `label: 'All stocked, no overdue POs'`, `detail: 'No immediate stock action'`, and no `to`.

- [ ] **Step 2: Run the helper test and verify it fails**

Run: `cd frontend && npm run test -- --run src/features/dashboard/dockboard.test.ts`

Expected: FAIL because `dockboard.ts` and `getDockboardCall` do not exist.

- [ ] **Step 3: Implement `getDockboardCall`**

Implement the exact `DockboardCall` interface and fixed priority in `frontend/src/features/dashboard/dockboard.ts`. When one overdue PO exists, use that PO's `id` and `po_number`; when multiple overdue POs exist, use `/purchase-orders` and label `N overdue POs`.

- [ ] **Step 4: Run the helper test and verify it passes**

Run: `cd frontend && npm run test -- --run src/features/dashboard/dockboard.test.ts`

Expected: PASS.

### Task 2: Apply the Dockboard world to KPI and widget surfaces

**Files:**
- Modify: `frontend/src/features/dashboard/components/KpiCard.tsx`
- Test: `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- Modify: `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- Test: `frontend/src/features/dashboard/components/DashboardWidget.test.tsx`

**Interfaces:**
- Consumes: existing `KpiCardProps` and `DashboardWidgetProps`.
- Produces: existing component APIs unchanged, with updated dashboard-local presentation.

- [ ] **Step 1: Add presentation tests**

In `KpiCard.test.tsx`, assert that a linked KPI card:
- has a hard-edged `border-2` panel,
- uses a dark top rail,
- uses `font-mono tabular-nums` for the value,
- keeps its accessible link name and focus styles.

In `DashboardWidget.test.tsx`, assert that a widget:
- uses a warm-paper surface,
- uses a hard-edged header rule,
- keeps loading/error/empty behavior unchanged.

- [ ] **Step 2: Run the component tests and verify they fail**

Run: `cd frontend && npm run test -- --run src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx`

Expected: FAIL because the current rounded/slate presentation does not carry the Dockboard classes.

- [ ] **Step 3: Update `KpiCard`**

Keep the existing props and behavior. Replace the current soft rounded card styling with:
- `border-2 border-[#101820] bg-[#f7f3e8]`,
- a dark top rail,
- mono tabular numerals,
- semantic tone borders for destructive/warning/success,
- existing focus and link behavior.

Do not place a literal dockboard icon or decorative warehouse prop in the card.

- [ ] **Step 4: Update `DashboardWidget`**

Keep the existing props and behavior. Replace the current rounded white panel with:
- a warm-paper `bg-[#f7f3e8]`,
- `border-2 border-[#101820]`,
- a hard header rule,
- compact heading and action placement.

Keep loading, error, retry, empty, and `aria-labelledby` behavior unchanged.

- [ ] **Step 5: Run component tests and verify they pass**

Run: `cd frontend && npm run test -- --run src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx`

Expected: PASS.

### Task 3: Apply the Dockboard world to tables and charts

**Files:**
- Modify: `frontend/src/features/dashboard/components/DashboardTables.tsx`
- Test: `frontend/src/features/dashboard/components/DashboardTables.test.tsx`
- Modify: `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- Test: `frontend/src/features/dashboard/components/StockMovementChart.test.tsx`
- Modify: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- Test: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

**Interfaces:**
- Consumes: existing dashboard table row types and chart data types.
- Produces: existing component APIs and data behavior unchanged.

- [ ] **Step 1: Add presentation tests**

In `DashboardTables.test.tsx`, assert:
- table frames use hard-edged dockboard borders,
- quantity/status values use `font-mono tabular-nums`,
- existing sort, cap, link, and action behavior remains unchanged.

In `StockMovementChart.test.tsx`, assert the chart config uses `#19a974` for received and `#e94a3f` for issued, and the chart shell carries the Dockboard border.

In `InventoryValueByCategoryChart.test.tsx`, assert category rows use the Dockboard surface, the category palette uses the Dockboard roles, and existing share calculations remain unchanged.

- [ ] **Step 2: Run the component tests and verify they fail**

Run: `cd frontend && npm run test -- --run src/features/dashboard/components/DashboardTables.test.tsx src/features/dashboard/components/StockMovementChart.test.tsx src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

Expected: FAIL because current presentation is not Dockboard-styled.

- [ ] **Step 3: Update tables**

Keep existing sorting, capping, links, status labels, and role behavior. Change only presentation:
- hard-edged table frame,
- dark header band,
- warm-paper rows,
- mono tabular numerals,
- no soft rounded corners.

- [ ] **Step 4: Update charts**

Keep existing data mapping and chart behavior. Update only presentation:
- received series: `#19a974`,
- issued series: `#e94a3f`,
- chart shell: warm paper and dark hard-edged border,
- keep the existing accessible chart label, tooltip, and tick behavior.

Keep category share calculations unchanged. Replace the current many-color palette with a deterministic Dockboard palette that uses dark `#101820`, safety yellow `#ffbf00`, critical red `#e94a3f`, positive green `#19a974`, and neutral slate values. The palette must remain stable when category order changes.

- [ ] **Step 5: Run component tests and verify they pass**

Run: `cd frontend && npm run test -- --run src/features/dashboard/components/DashboardTables.test.tsx src/features/dashboard/components/StockMovementChart.test.tsx src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

Expected: PASS.

### Task 4: Compose the Dockboard dashboard page

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

**Interfaces:**
- Consumes: `getDockboardCall` from `dockboard.ts`, existing dashboard hooks, existing dashboard components.
- Produces: the `/dashboard` page with the approved first-viewport call, dockboard KPI row, and existing widget composition.

- [ ] **Step 1: Add page tests for the primary call and visual structure**

In `DashboardPage.test.tsx`, add/extend tests to assert:
- the primary call is `2 out of stock` and links to `/products?out_of_stock=true` when all exceptions exist,
- the call detail is `Next: review zero-stock products`,
- the dashboard root carries the warm-paper Dockboard surface,
- the KPI row is a hard-edged sequence,
- the existing 7/30/90 selector still updates only movement,
- storekeeper and admin quick actions remain unchanged.

Also add a test where out-of-stock is zero and one overdue PO exists; assert the call is `1 overdue PO`, detail is `Next: review PO-000008`, and link is `/purchase-orders/8`.

- [ ] **Step 2: Run the page test and verify it fails**

Run: `cd frontend && npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: FAIL because the current page does not render the Dockboard primary call or classes.

- [ ] **Step 3: Update `DashboardPage`**

Use `getDockboardCall(summary.data, openPurchaseOrders.data ?? [])` only when summary data exists.

Render the primary call as the first dashboard content:
- safety-yellow `bg-[#ffbf00]` for the current primary call,
- critical red `border-[#e94a3f]` for out-of-stock and overdue-PO counts,
- warm-paper/neutral treatment for the all-clear state,
- all-clear state for no exceptions.

Keep the existing summary error state. Keep the existing period selector in the header, but scope its label to stock movement. Keep existing KPI, needs-reorder, open-PO, chart, recent activity, and quick-action composition.

Use the Dockboard signature move: a numbered call sequence (`01`, `02`, `03`) connecting the primary call to the affected rows and next action. Do not introduce a new navigation model.

- [ ] **Step 4: Run the page test and verify it passes**

Run: `cd frontend && npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: PASS.

### Task 5: Full dashboard verification

**Files:**
- Modify only if a failing test exposes a directly related issue.
- No backend files or dependency manifests.

- [ ] **Step 1: Run focused dashboard tests**

Run: `cd frontend && npm run test -- --run src/features/dashboard`

Expected: all dashboard tests pass.

- [ ] **Step 2: Run frontend typecheck**

Run: `cd frontend && npm run typecheck`

Expected: TypeScript build succeeds.

- [ ] **Step 3: Run frontend lint**

Run: `cd frontend && npm run lint`

Expected: lint succeeds or only the existing chart-helper Fast Refresh warnings remain.

- [ ] **Step 4: Run full frontend tests**

Run: `cd frontend && npm run test -- --run`

Expected: full frontend suite passes.

- [ ] **Step 5: Run frontend build**

Run: `cd frontend && npm run build`

Expected: production build succeeds. Existing bundle-size warnings are acceptable if unchanged.

- [ ] **Step 6: Run backend check**

Run: `cd backend && python manage.py check`

Expected: Django check succeeds. This is required by the repository workflow even though no backend files are changed.

- [ ] **Step 7: Review the diff**

Run: `git diff --check`

Expected: no whitespace errors.

- [ ] **Step 8: Manual visual verification**

At desktop, tablet, and mobile widths:
- verify the primary call is first,
- verify exception priority,
- verify hard-edged Dockboard panels and no page-level overflow,
- verify table horizontal scroll stays confined,
- verify loading/error/retry/empty states,
- verify keyboard focus and role-aware actions.
