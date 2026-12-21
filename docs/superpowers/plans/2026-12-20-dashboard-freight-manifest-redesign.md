# Dashboard Freight Manifest Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` for native execution or `superpowers:subagent-driven-development` for subagent-driven execution, whichever the user selects. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make SHARK's dashboard easier for first-time users to scan, more compact, and visually distinctive with the approved Freight Manifest direction.

**Architecture:** Keep this a presentation-only redesign of the existing React dashboard. Define dashboard-local visual tokens and apply them to the page, its local components, tables, and charts; preserve the app shell, API hooks, and all business behavior.

**Tech Stack:** React, TypeScript, Tailwind CSS, existing shadcn/ui components, Vitest, React Testing Library, Vite.

**Spec:** `docs/superpowers/specs/2026-12-20-dashboard-freight-manifest-design.md`

## Global Constraints

- Keep all existing dashboard hooks, API response mappings, query keys, values, links, and widget order.
- Keep each widget's independent loading, error/retry, and empty states.
- Preserve the existing 7/30/90-day behavior; do not imply periodless widgets are filtered.
- Admin and Storekeeper continue to receive the same dashboard data. Preserve existing role-aware quick actions and backend permission enforcement.
- Make no backend, database, API, route, or authentication changes.
- Preserve user changes already present in the shared worktree. Only dashboard-owned presentation and directly related tests may be changed.
- The current Phase 3D checkpoint is awaiting review. This redesign proposal does not mark that checkpoint complete; reconcile its scope/status only after the user approves the design and the resulting work is reviewed.
- Do not change `frontend/src/index.css`, the application shell, backend files, API contracts, or dependency manifests.
- Do not commit unless the user asks.

## Review Focus

- Summary loading/error while other widgets remain usable: keep `keeps dashboard content and actions visible while summary data loads`, `marks unavailable summary values and retries the summary request on error`, and `keeps summary actions and other widgets available when one widget fails`.
- Individual widget failure: keep `isolates and retries a category-value error` and `isolates and retries a needs-reorder error`.
- Attention and clear states: keep `renders real inventory KPIs, alert links, and admin actions` and `shows a calm all-clear state when nothing needs attention`.
- Long names, narrow widths, and contained table overflow: verify at 320px and 375px in browser review; retain the table's internal horizontal overflow.
- Distinct chart categories and small shares: keep `keeps category colors stable when category order changes` and `renders one full-width segmented bar and visible tiny slivers`; do not reuse status colors as the category palette.

---

### Task 1: Create the Dashboard Theme and Compact Page Hierarchy

**Files:**
- Create: `frontend/src/features/dashboard/dashboardTheme.css`
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- Modify: `frontend/src/features/dashboard/components/KpiCard.tsx`
- Test: `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- Modify: `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- Test: `frontend/src/features/dashboard/components/DashboardWidget.test.tsx`
- Update after implementation starts: `docs/IMPLEMENTATION-PROGRESS.md`

**Interfaces:**
- The theme stylesheet is imported by `DashboardPage.tsx`; its `.dashboard-theme` scope owns all dashboard-only custom properties and presentation classes.
- Existing `KpiCard` and `DashboardWidget` props and loading/error/empty contracts remain unchanged.

- [ ] **Step 1: Update the first-time orientation test**

Rewrite the existing `orients first-time users and explains the dashboard metrics in plain language` test so it no longer requires the oversized “Start here” panel or long descriptions. Verify the attention summary remains before the KPI and operational sections, and that the existing attention links are still present. Do not assert CSS class names.

- [ ] **Step 2: Run the focused page test and verify the new expectation fails**

Run from `frontend`:

```powershell
npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx
```

Expected: the updated test fails because the current page still renders the first-visit orientation panel.

- [ ] **Step 3: Add scoped theme tokens and apply the page hierarchy**

Create `dashboardTheme.css` with a `.dashboard-theme` scope and these initial palette values:

| Token | Value | Use |
|---|---|---|
| `--dashboard-ink` | `#172A46` | Stable structure and primary labels |
| `--dashboard-canvas` | `#F4F1E8` | Dashboard work surface |
| `--dashboard-panel` | `#FFFDF8` | Widget and KPI surfaces |
| `--dashboard-rule` | `#D8D3C7` | Quiet borders and rule lines |
| `--dashboard-muted` | `#475569` | Secondary labels and chart axes |
| `--dashboard-critical` | `#C43B2A` | Out-of-stock and overdue states |
| `--dashboard-warning` | `#9A5B00` | Low-stock/watch states |
| `--dashboard-positive` | `#16794D` | Healthy/completed states |

Add `.dashboard-theme` to the page root and define dashboard-scoped classes for panels, the route cue, and semantic states in the new stylesheet. Use the existing navy shell unchanged. Keep the title/action row, then a compact attention summary, KPIs, Needs reorder/Open purchase orders, charts, recent activity, and quick actions. Replace the first-visit panel with a restrained route cue; do not add onboarding copy or persistent state. Reduce dashboard-local padding and vertical gaps only. Keep Inter, readable text sizes, visible focus, and existing control targets.

Update the current Phase 3D tracker entry only after implementation is approved to start. Record the approved Freight Manifest scope as active; do not mark it complete.

- [ ] **Step 4: Run page, KPI, and widget tests**

```powershell
npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx
```

Expected: all selected tests pass, including the page's loading/error/retry, role, period, link, and empty-state coverage.

---

### Task 2: Apply the Theme to Operational Tables and Charts

**Files:**
- Modify: `frontend/src/features/dashboard/components/DashboardTables.tsx`
- Test: `frontend/src/features/dashboard/components/DashboardTables.test.tsx`
- Modify: `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- Test: `frontend/src/features/dashboard/components/StockMovementChart.test.tsx`
- Modify: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- Test: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

**Interfaces:**
- Dashboard tables and charts consume the existing typed API data and the `.dashboard-theme` custom properties from Task 1.
- Keep exported component props and chart helper signatures unchanged.

- [ ] **Step 1: Update chart color expectations for the selected semantics**

Revise `uses green received and amber issued series with matching labels` to expect received units in `--dashboard-positive` and issued units in `--dashboard-ink`. Keep the visible “Units received” and “Units issued” labels. Critical coral remains reserved for out-of-stock/overdue states, and amber remains reserved for low-stock/watch states.

- [ ] **Step 2: Run chart and table tests to verify the changed chart expectation fails**

```powershell
npm run test -- --run src/features/dashboard/components/StockMovementChart.test.tsx src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx src/features/dashboard/components/DashboardTables.test.tsx
```

Expected: the movement-color assertion fails against the old green/amber chart configuration; unrelated table and category behavior tests pass.

- [ ] **Step 3: Apply dashboard-scoped visual tokens to tables and charts**

Restyle dashboard table headers, borders, text, status treatments, chart axes, grid, tooltip, and legend using the scoped Freight Manifest theme. Use green for received movement and navy for issued movement. Keep category colors distinct from status colors and stable when category ordering changes. Preserve visible labels and accessible chart descriptions.

Do not change table sorting, row limits, links/actions, date or quantity formatting, chart calculations, series data, or empty/loading/error behavior.

- [ ] **Step 4: Run all focused dashboard tests**

```powershell
npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx src/features/dashboard/components/DashboardTables.test.tsx src/features/dashboard/components/StockMovementChart.test.tsx src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx
```

Expected: all selected tests pass; existing role, routing, query-state, category-color-stability, and chart-label assertions remain intact.

- [ ] **Step 5: Complete responsive and accessibility review**

Run the Admin and Storekeeper manual steps in `prompts/dashboard-freight-manifest-redesign.md` at 1440px, 1024px, 768px, 375px, and 320px. Verify contrast for every rendered text/surface pair (minimum 4.5:1 for normal text), visible focus, reduced-motion behavior, no page-level horizontal overflow, and table-contained overflow. Baseline status-text ratios are 4.64:1 (critical), 4.80:1 (warning), and 4.80:1 (positive) on the canvas; 5.16:1, 5.34:1, and 5.33:1 respectively on panels. Recheck badge tints and any changed foreground/background pair, and adjust only dashboard-scoped shades or spacing if a criterion fails.

- [ ] **Step 6: Run final frontend checks**

From `frontend`, run:

```powershell
npm run typecheck
npm run lint
npm run build
```

From the repository root, run:

```powershell
git diff --check
```

Expected: all commands exit successfully. No backend checks are needed because the scope excludes backend files. Report the exact results and leave Phase 3D active until the user completes the review gate.
