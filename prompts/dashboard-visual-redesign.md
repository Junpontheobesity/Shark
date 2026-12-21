# Dashboard Visual Redesign — Freight Manifest

## Goal

Make `/dashboard` feel intentionally designed, easier to scan, and more visually distinct through a cohesive color palette, stronger hierarchy, and clearer operational grouping. The user clarified that the desired improvement is visual design and coloring—not a tutorial or extra explanatory copy.

Recommended visual direction: **Freight Manifest**, using the live dashboard visual exploration's assigned direction. It pairs SHARK's existing navy identity with a warm paper work surface, restrained coral urgency, and clear stock-state colors. This supersedes the unapproved Dockboard Ledger proposal for this checkpoint if approved.

## Skills and design docs read

- `AGENTS.md`
- `.agents/skills` inventory and `ui-ux-pro-max/SKILL.md`
- `docs/DESIGN.md` (dashboard meaning, roles, and approved business rules)
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` (Phase 3 dashboard data and behavior constraints)
- `docs/IMPLEMENTATION-PROGRESS.md` (Phase 3A–3C complete; Phase 3D scope is being corrected)
- `docs/api/openapi.yml` (existing dashboard API contracts)
- `docs/superpowers/specs/2026-12-20-dashboard-redesign-design.md` (Dockboard Ledger proposal; explicitly unapproved and superseded by this proposed direction if approved)
- UI-UX Pro Max design-system search for SHARK inventory operations and focused style/color searches

## Existing code and visual exploration inspected

- Shared page: “Choose the dashboard visual world”; Freight Manifest preview and palette
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx`
- `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- `frontend/src/index.css` (inspect tokens, but keep this dashboard redesign page-scoped)

## Decisions and assumptions

1. Keep the application shell and sidebar unchanged; redesign the dashboard page and dashboard-local components only.
2. Use the Freight Manifest idea as a design language—not literal paper textures, stamps, cargo props, or a faux logistics app.
3. Do not add a tutorial panel or long explanatory paragraphs. Remove the “New to this dashboard? Start here” panel and the explanatory `description` copy added by the previous Phase 3D implementation. Keep the existing page subtitle and concise labels.
4. Preserve all existing uncommitted changes in the shared worktree. In particular, do not reset or overwrite existing dashboard layout, KPI styling, overdue indication, chart, and test changes. Apply only targeted changes for this prompt.
5. Keep the current dashboard data, widget order, role behavior, routes, and API response mapping.
6. No new dependency or global theme change; keep color changes scoped to dashboard-owned components.
7. Selected base palette, subject to contrast review:
   - Deep manifest navy: `#172A46` for the main dashboard accent and strong headings/labels.
   - Warm paper canvas: `#F4F1E8` for the dashboard page surface.
   - Warm white panels: `#FFFDF8`.
   - Quiet warm border: `#D8D3C7`.
   - Coral exception: `#C43B2A` for out-of-stock and overdue states only.
   - Amber watch: `#9A5B00` for low-stock/watch states.
   - Stock green: `#16794D` for healthy/completed states.
   - Ensure text/background pairs meet WCAG AA contrast; adjust these values if needed and record the final tokens in the implementation.
8. Use the existing Inter typeface; emphasize tabular numerals for counts and values. Do not load a new font.

## Files likely to change

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx`
- `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- Dashboard-scoped styles or tokens only if needed; do not change global `index.css` tokens without a demonstrated need.
- `docs/IMPLEMENTATION-PROGRESS.md` for checkpoint status after user review/approval only.

## Visual interpretation and implementation requirements

### Overall composition

- Create a clear first viewport: page title/action, attention strip, KPI row, then Needs reorder and Open purchase orders.
- Preserve the existing operational-first widget order and desktop 2/3 + 1/3 operational layout, followed by charts, recent activity, and quick actions.
- Give the alert strip unmistakable urgency and a clear route to the affected list without letting it dominate when there are no alerts.
- Make linked KPI cards feel interactive through coherent hover/focus treatment; keep all existing links and destinations.

### Color and surface system

- Apply the warm canvas and warm-white panels to dashboard-owned areas only; retain the global shell/nav appearance.
- Use navy as the stable brand/structure color; coral only for critical stock/overdue states; amber for low-stock/watch states; green for healthy/cleared states.
- Apply semantic colors consistently across alert strip, KPI cards, badges, table status, chart legend, and chart marks. Never communicate status through color alone: retain text labels and/or icons.
- Reduce the current all-white-card sameness with a meaningful accent edge, header treatment, or selective tinting—without decorative icon tiles on every panel, gradients, glass, or heavy shadows.
- Keep borders and separators quiet and warm, with sufficient contrast for data tables and chart axes.

### Typography and spacing

- Retain Inter. Use a stronger page-title scale, distinct but compact section headings, readable supporting labels, and tabular numerals for counts, money, and quantities.
- Use a consistent 8px-based spacing rhythm and align panel headers, actions, tables, and chart legends.
- Keep the screen operational and moderately dense; do not inflate cards with explanatory paragraphs or excess padding.

### Responsive and interaction details

- Desktop: maintain the existing hierarchy and two-column operational/chart arrangements.
- Tablet: wrap four KPIs to two columns and stack operational panels cleanly.
- Mobile: single-column KPIs and panels, contained table overflow, no page-level horizontal scroll, no clipped labels/actions.
- Preserve visible focus indicators, keyboard navigation, reduced-motion behavior, and usable touch targets.
- Preserve independent loading, error/retry, and empty states; restyle them to fit the new palette without changing their behavior.

### Behavior and architecture

- Presentation-only change. Do not change dashboard hooks, APIs, query keys, response types, business logic, backend code, or routes.
- Keep Admin and Storekeeper data identical; preserve existing role-aware quick actions and route guards.
- No new metrics or frontend calculations. No sales, revenue, profit, or historical comparisons.
- Keep the period control's existing behavior and do not imply that periodless widgets are filtered.

## Business rules

- Dashboard values come only from existing authenticated dashboard APIs.
- Stock changes remain controlled by existing workflows; add no dashboard stock-writing action.
- Purchase order and adjustment permissions remain unchanged and backend-enforced.
- Do not infer or introduce sales recording.

## Security and role behavior

- All existing dashboard endpoints remain authenticated.
- Admin and Storekeeper continue to see the same dashboard data.
- Preserve existing role-aware actions; UI visibility is not authorization.
- No permission, route, or API changes.

## Acceptance criteria

- The dashboard has a coherent Freight Manifest-inspired palette that complements the unchanged SHARK shell.
- Urgent, warning, and healthy states are visually distinct and consistent across KPIs, alerts, tables, and charts, with readable text labels.
- The page has a clear hierarchy and no longer relies on identical white cards for every widget.
- The first viewport prioritizes current attention and operational next steps.
- The previous oversized orientation panel and helper-copy descriptions are removed.
- Existing dashboard data, query behavior, widget order, links, permissions, and loading/error/empty states are preserved.
- No global theme change, new dependency, backend/API change, or unapproved metric is introduced.
- Desktop, tablet, and 375px mobile layouts remain readable and do not create page-level horizontal overflow.
- Keyboard focus and color contrast remain accessible.

## Checks to run after approval and implementation

From `frontend`:

- `npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx src/features/dashboard/components/StockMovementChart.test.tsx src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx src/features/dashboard/components/DashboardTables.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Also run `git diff --check`. Backend checks are not needed if backend files remain untouched.

## Exact manual test steps

1. Start the Django dev server and frontend dev server; watch both terminals for errors.
2. Log in as Admin and open `/dashboard` at desktop width.
3. Confirm the warm canvas, navy structure, and restrained coral/amber/green states feel consistent and the alert/KPI/operational hierarchy is immediately scannable.
4. Verify an out-of-stock or overdue state reads as critical, low stock reads as a warning, and healthy states remain green with visible text labels.
5. Try the 7/30/90-day selector and confirm existing period behavior is unchanged.
6. Follow existing KPI, product, PO, and quick-action links; confirm destinations and Admin/Storekeeper visibility remain unchanged.
7. Log in as Storekeeper and confirm dashboard data is the same and Admin-only actions remain unavailable.
8. Review at 768px and 375px; confirm responsive wrapping, table containment, no page-level horizontal overflow, and visible keyboard focus.
9. If loading/error/empty states can be induced, confirm the new colors preserve their existing independent retry and empty-state behavior.
