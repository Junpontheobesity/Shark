# Dashboard First-Time User Clarity — Implementation Prompt

## Goal

Make the existing SHARK dashboard understandable and useful to a first-time Admin or Storekeeper who has never used it before. Explain what the dashboard is for, how to read its key signals, what the 7/30/90-day selector changes, and where to go next—without inventing metrics or changing dashboard APIs.

This is a focused dashboard usability checkpoint. Keep the existing application shell, data, widget order, role behavior, and visual system. Do not implement the separate unapproved Dockboard Ledger visual-world proposal.

## Skills and design docs read

- `AGENTS.md`
- `.agents/skills` inventory; read `ui-ux-pro-max/SKILL.md`
- `docs/DESIGN.md` (dashboard and role rules)
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` (Dashboard API verification and Phase 3 dashboard constraints)
- `docs/IMPLEMENTATION-PROGRESS.md` (Phase 3A–3C complete; next planned checkpoint is Phase 4A)
- `docs/superpowers/specs/2026-12-20-dashboard-redesign-design.md` (Dockboard visual direction is explicitly not approved; do not apply it)
- `docs/api/openapi.yml` (existing dashboard endpoint contracts)

## Existing code inspected

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/types.ts`
- `frontend/src/features/dashboard/formatters.ts`
- `frontend/src/features/dashboard/hooks.ts`
- `frontend/src/features/dashboard/api.ts`

## Decisions and assumptions

1. Audience is a first-time warehouse operator; use plain-language explanations rather than requiring inventory/reporting knowledge.
2. The dashboard is an operational overview, not a tutorial or analytics course. A short “Start here” explanation should orient and then get out of the way; if dismissible, dismissal must not persist app data in local storage or other browser storage.
3. Clarify existing meanings inline: out of stock, low stock/reorder level, quantity on order, open/overdue purchase orders, stock movement, inventory value, and recent activity.
4. Explain exactly that the 7/30/90-day selector changes the period-dependent summary/movement data only; periodless widgets (Needs reorder, open POs, category value, recent activity) remain current snapshots.
5. Use direct links already supported by the page to help users take the next step. Admin and Storekeeper data remain identical; preserve existing role-aware actions.
6. Preserve all independent widget loading, error/retry, empty, and responsive behavior.
7. No new backend behavior, endpoints, API fields, business rules, dependencies, persistent onboarding state, or metrics.
8. Do not present sales/revenue/profit, imply that stock value is selling revenue, or infer numbers from frontend data.
9. Keep existing visual identity and components. Any new help affordance must be accessible and usable by keyboard/touch; avoid tooltip-only explanations.

## Files likely to change

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- Dashboard-local components/tests only if a small reusable explanatory element is justified.

Do not change backend files, routes, hooks, API types, global shell, or unrelated pages in this checkpoint. Record Phase 3D as active after approval; mark it complete only after review and user approval.

## Implementation requirements

- Add a concise first-visit orientation near the page title, with a clear sequence such as:
  1. Check stock alerts and items that need reorder.
  2. Check open/overdue POs to see what is expected or needs follow-up.
  3. Use links/actions to open the relevant product or PO workflow.
- Keep the orientation visually secondary to urgent exceptions and avoid a large blocking onboarding modal.
- Add short, plain-language descriptions to unfamiliar dashboard concepts. Prefer visible helper copy or an accessible expandable “What am I seeing?” section over hover-only help.
- Label the period selector with its scope and explain that it affects period-based stock movement/loss figures, not every widget.
- Where inventory value is shown, identify the existing cost-value meaning and avoid suggesting profit or realized sales.
- Keep existing action links, destinations, role guards, sorting, and data formatting unchanged.
- Ensure mobile layouts wrap without horizontal page overflow; keep labels and explanations readable at 320–375px.
- Preserve semantic headings, accessible names, visible focus, and adequate contrast.

## Business rules

- Do not duplicate backend stock calculations or derive new KPI values in the frontend.
- Purchase orders and adjustments remain Admin-only; storekeepers remain read-only on catalog and POs except approved receiving flow.
- Do not add stock-writing actions to the dashboard.
- Do not assume sales are recorded. No sales, revenue, or profit language/metrics.
- Existing one-widget-per-endpoint behavior and isolated query state remain intact.

## Security and role behavior

- All existing dashboard requests remain authenticated.
- Both Admin and Storekeeper can read the same dashboard data.
- Preserve existing role-aware quick actions and route guards; backend permissions remain authoritative.
- Do not add permissions or expose a new action based only on frontend role display.

## Acceptance criteria

- A first-time user can identify what to review first and how to follow a dashboard link to the next operational screen.
- Each unfamiliar KPI/widget concept has a concise, accurate plain-language explanation.
- The 7/30/90-day selector clearly states its scope and does not imply periodless widgets are filtered.
- Existing metrics, values, queries, widget order, links, and role behavior remain unchanged.
- Loading, error/retry, and empty states remain independent and understandable.
- Keyboard navigation and narrow viewport layouts remain usable.
- No new API, database change, dependency, persistent browser storage, or unapproved Dockboard styling is introduced.

## Checks to run after approval and implementation

From `frontend`:

- `npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx`
- `npm run typecheck` (or `npx tsc --noEmit` if absent)
- `npm run lint`
- `npm run build`

Also run `git diff --check`. Backend checks are not needed if backend files remain untouched.

## Exact manual test steps

1. Start the Django dev server and frontend dev server; watch both terminals for errors.
2. Log in as Admin and open `/dashboard`.
3. Verify the orientation explains where to start and how to follow an action/link.
4. Read each KPI/widget label and confirm its meaning is understandable without prior inventory knowledge.
5. Change the period to 7, 30, and 90 days; verify the explanation identifies which period-based content changes and that snapshot widgets are not described as filtered.
6. Open the Needs reorder product, an open PO, and a dashboard quick action; verify their existing destinations remain correct.
7. Log in as Storekeeper; confirm the same dashboard data and explanations appear, Admin-only PO creation remains hidden, and storekeeper actions remain read-only/approved.
8. Check dashboard at 375px and desktop width; confirm no page-level horizontal overflow and keyboard focus remains visible.
9. If a query error/empty dataset is available, verify explanations do not hide or replace its existing retry/empty state.
