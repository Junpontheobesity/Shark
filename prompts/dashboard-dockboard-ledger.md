# SHARK Dashboard — Dockboard Ledger Redesign Prompt

## Goal

Redesign only `/dashboard` with the approved **Dockboard Ledger** visual world. Preserve every existing dashboard data contract, route, permission, loading state, empty state, retry behavior, role rule, and quick action.

Do not change backend code, database models, migrations, API contracts, dependencies, or the application shell.

## Skills and design docs read

- `AGENTS.md`
- `PRODUCT.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/superpowers/specs/2026-12-20-dashboard-redesign-design.md`
- `docs/superpowers/plans/2026-12-20-dashboard-dockboard-ledger.md`
- `impeccable` visual-world workflow
- `brainstorming`
- `writing-plans`
- `executing-plans`
- `test-driven-development`

## Existing code inspected

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx`
- `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.test.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.test.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.test.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`
- `frontend/src/features/dashboard/types.ts`
- `frontend/src/features/dashboard/hooks.ts`
- `frontend/src/features/dashboard/api.ts`
- `frontend/src/features/dashboard/formatters.ts`
- `frontend/src/index.css`
- `frontend/package.json`

## Decisions and assumptions

- The selected visual world is **Dockboard Ledger**, based on dispatch boards and warehouse dock ledgers.
- This is a visual-world replacement for `/dashboard` only. The application shell remains unchanged.
- Exception priority is fixed: out of stock → overdue PO → low stock.
- Safety yellow `#ffbf00` is reserved for the current primary operating call.
- Critical red `#e94a3f` marks out-of-stock and overdue-PO exceptions.
- Positive green `#19a974` marks received units and healthy/completed states.
- Dark near-black `#101820` and warm paper `#f7f3e8` form the dashboard surface.
- Stencil-like numerals use the existing monospace font with tabular numbers; no new font dependency.
- The signature move is a numbered dock-call sequence, not a new navigation model.
- Existing dashboard composition remains: KPI summary, needs-reorder/open-PO row, movement/category charts, recent activity, quick actions.
- No new frontend dependency is required.

## Files likely to change

- `frontend/src/features/dashboard/dockboard.ts` — new pure primary-call helper
- `frontend/src/features/dashboard/dockboard.test.ts` — new helper tests
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx`
- `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.test.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.test.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.test.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`

No backend files or dependency manifests should change.

## Implementation requirements

### Page-level visual interpretation

- Preserve the existing application shell and sidebar.
- Replace the dashboard page header with a compact dockboard title block.
- The first dashboard content is the primary operating call.
- The call is a hard-edged, warm-paper panel with a dark rail and safety-yellow emphasis.
- When multiple exceptions exist, use out of stock first, then overdue PO, then low stock.
- The call names the next action and links to the existing relevant route.
- A calm all-clear call appears when no exception exists.
- Keep the 7/30/90 period selector, scoped to stock movement.
- Use a numbered dock-call sequence (`01`, `02`, `03`) to connect attention, affected rows, and the next action.
- Do not use a literal chalkboard, safety sign, warehouse prop, gradient, glass, or decorative icon tile.

### Typography and spacing

- Keep Inter for labels and general copy.
- Use existing monospace typography and tabular numerals for counts, quantities, PO numbers, and chart values.
- Use compact, dense spacing appropriate to a busy warehouse shift.
- Keep headings readable and hierarchy clear; no oversized decorative numerals.
- Preserve existing focus-visible styles and keyboard behavior.

### Colors and status

- Dark near-black `#101820` for rails, borders, and strong labels.
- Warm paper `#f7f3e8` for dashboard surfaces.
- Safety yellow `#ffbf00` for the current primary call.
- Critical red `#e94a3f` for out-of-stock and overdue-PO exception states.
- Positive green `#19a974` for received units and healthy/completed states.
- Keep semantic status text and icons alongside color.
- Do not rely on color alone to communicate status.

### Layout and responsiveness

- Desktop: KPI units form a hard-edged dockboard row; needs-reorder/open-PO uses the existing 2/3 + 1/3 structure.
- Tablet: KPI units wrap to two columns; operational panels stack.
- Mobile: primary call remains first, KPI units become a one-column sequence, and table overflow stays inside the table region.
- No page-level horizontal overflow at 320px or wider.
- Preserve existing chart and table responsive behavior.

### Data and behavior

- Use the existing dashboard hooks and response mapping.
- Do not calculate stock, PO, or chart business values in the frontend beyond existing display formatting and chart share calculations.
- Preserve independent loading, error/retry, and empty states.
- Preserve period behavior: only movement and existing summary behavior receive the selected period.
- Preserve Admin and Storekeeper dashboard data; only quick actions differ.
- Preserve all existing links and route targets.

## Business rules that apply

- Dashboard reads are authenticated and shared by both roles.
- The frontend displays server-provided stock quantities and values only.
- No stock-writing actions.
- No sales, revenue, profit, or fabricated historical comparison.
- Preserve the stock ledger as the only audit trail.
- No backend or database changes.

## Security requirements

- No changes to authentication, authorization, CORS, JWT storage, or API permissions.
- No secrets or credentials in the frontend.
- Preserve backend role enforcement; UI hiding is not an authorization boundary.
- Do not expose dashboard design metadata or internal contract text in rendered DOM or browser-delivered artifacts.

## Acceptance criteria

- `/dashboard` uses the Dockboard Ledger world only.
- The primary call is first and follows out of stock → overdue PO → low stock priority.
- The primary call uses existing links and exact existing dashboard data.
- KPI, widget, table, and chart surfaces use hard-edged Dockboard presentation.
- The existing dashboard composition and independent widget states remain intact.
- 7/30/90 movement behavior remains unchanged.
- Admin and Storekeeper data remain identical; quick actions remain role-aware.
- No backend, API, dependency, database, or shell changes.
- No page-level overflow; table overflow remains contained.
- Keyboard focus, status text, and accessibility labels remain usable.
- Focused dashboard tests, full frontend tests, typecheck, lint, build, and Django check pass.

## Checks to run

From `frontend`:

- `npm run test -- --run src/features/dashboard/dockboard.test.ts`
- `npm run test -- --run src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx`
- `npm run test -- --run src/features/dashboard/components/DashboardTables.test.tsx src/features/dashboard/components/StockMovementChart.test.tsx src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx`
- `npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`
- `npm run test -- --run src/features/dashboard`
- `npm run test -- --run`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

From `backend`:

- `python manage.py check`

Also:

- `git diff --check`

## Exact manual test steps expected after implementation

1. Start the Django API and frontend dev servers; watch both terminals for errors.
2. Log in as Admin and open `/dashboard`.
3. Confirm the primary call is the first dashboard content and follows the exception priority.
4. With out-of-stock, overdue PO, and low-stock exceptions all present, confirm the call says `N out of stock`, links to `/products?out_of_stock=true`, and names the next action.
5. Remove out-of-stock from the test data, then confirm an overdue PO becomes the primary call and links to the single PO or purchase-order list.
6. Remove out-of-stock and overdue POs, then confirm low stock becomes the primary call and links to `/products?low_stock=true`.
7. Confirm no exception renders the calm all-clear state.
8. Change movement period to 7, 30, and 90 days; confirm only movement changes.
9. Confirm all KPI, table, chart, and recent activity values match the API responses.
10. Confirm the Dockboard world is hard-edged, dense, warm-paper surfaced, and uses safety yellow only for the primary call.
11. Check desktop, tablet, and mobile widths; confirm no page-level overflow and table overflow stays contained.
12. Check keyboard focus and status text; confirm color is never the only status cue.
13. Simulate one widget loading/error/retry/empty state; confirm unrelated widgets remain usable.
14. Log in as Storekeeper and confirm the same dashboard data and shared actions; Admin-only quick actions remain absent.
