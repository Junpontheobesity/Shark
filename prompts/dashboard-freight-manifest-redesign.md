# Dashboard Freight Manifest Redesign — Implementation Prompt

## Goal

Make `/dashboard` easier for first-time SHARK users to scan, less oversized, and more visually distinctive through a compact, coherent Freight Manifest-inspired visual system. Improve orientation through layout hierarchy and clear routes to existing operational screens, not a blocking tutorial or lengthy explanatory copy.

## Skills and design docs read

- `AGENTS.md`
- `.github/skills/ui-ux-pro-max/SKILL.md`
- `docs/DESIGN.md` — dashboard data and role rules
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` — dashboard contracts and responsive constraints
- `docs/IMPLEMENTATION-PROGRESS.md` — Phase 3D is active and awaiting review
- `docs/superpowers/specs/2026-12-20-dashboard-freight-manifest-design.md` — approved direction required before implementation
- `docs/api/openapi.yml` — existing dashboard API contracts
- Existing `prompts/dashboard-visual-redesign.md` — related uncommitted proposal; preserve it unchanged

## Existing code inspected

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx` and tests
- `frontend/src/features/dashboard/components/DashboardWidget.tsx` and tests
- Dashboard tables and chart components
- `frontend/src/index.css` — global tokens and 80% root font sizing; do not change for this dashboard-only work
- `frontend/src/layouts/AppLayout.tsx` — existing shell to remain unchanged

## Decisions and assumptions

1. The dashboard-only Freight Manifest direction was selected by the user from the existing visual-world chooser.
2. Keep the existing navy shell and introduce a warm, compact dashboard surface with quiet rule lines and restrained semantic status colors.
3. Address first-use confusion with information hierarchy, concise labels, and existing links; do not add a blocking tour, persistent onboarding state, or long helper paragraphs.
4. Tighten dashboard-local spacing and card padding. Do not globally shrink typography or controls; preserve readable text and usable focus/tap areas.
5. Keep Inter and the existing icon family. Use tabular numerals for quantities and values where useful; add no font or UI dependency.
6. Preserve all unrelated dirty/untracked work in the shared worktree. Do not overwrite or delete `prompts/dashboard-visual-redesign.md` or other pre-existing files.
7. Final palette shades may be adjusted to meet contrast requirements; color must not be the only status cue.

## Files likely to change

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx` and its tests
- `frontend/src/features/dashboard/components/DashboardWidget.tsx` and its tests
- Dashboard-owned table/chart components and their tests only where presentation consistency requires it
- `docs/IMPLEMENTATION-PROGRESS.md` only after review and approval

Do not change global `index.css` tokens, the application shell, backend files, API contracts, database schema, or dependency manifests.

## Implementation requirements

### Visual direction

- Keep the global navy shell intact.
- Use a warm paper dashboard surface, warm-white panels, quiet borders, and deep navy structure.
- Use coral/red for critical out-of-stock or overdue states, amber for low-stock/watch states, and green for healthy/completed states. Select final foreground and background shades after contrast verification.
- Use rule lines and a restrained route cue to connect the attention summary to KPIs, affected operational lists, and existing next-step links.
- Avoid literal paper textures, stamps, warehouse props, gradients, glass, heavy shadows, and decorative icon tiles.
- Retain semantic text labels alongside color-coded states.

### Density and composition

- Reduce excess dashboard-only padding, vertical gaps, and card whitespace without reducing body text readability or global sizing.
- Keep the title/action row, attention summary, KPI row, Needs reorder/Open purchase orders, charts, recent activity, and quick actions in their existing order.
- Preserve the desktop 2/3 + 1/3 operational layout, two-column tablet KPI layout, and single-column narrow-screen layout.
- Keep table overflow within its table region; prevent page-level horizontal overflow at 320px and wider.

### Behavior and architecture

- Presentation-only changes. Preserve existing hooks, query keys, API types, response mappings, values, links, routes, period behavior, and query states.
- Keep independent loading, error/retry, and empty states.
- Both Admin and Storekeeper retain the same dashboard data; preserve current role-aware quick actions.
- Do not add business logic, frontend-derived inventory metrics, sales/revenue/profit data, or stock-writing actions.
- Preserve keyboard navigation, visible focus, reduced-motion support, and accessible names.

## Business rules

- Dashboard values come only from existing authenticated endpoints.
- No stock-writing actions are added to the dashboard.
- Existing Admin/Storekeeper permissions remain unchanged and backend-enforced.
- Do not assume sales are recorded; do not add revenue or profit language or metrics.
- The stock ledger remains the only audit trail.

## Security requirements

- Keep all existing dashboard requests authenticated.
- Do not change auth, JWT storage, CORS, routes, API permissions, or backend authorization.
- Preserve existing role-aware action visibility, recognizing that UI visibility is not an authorization boundary.
- Do not add secrets or expose sensitive configuration.

## Acceptance criteria

- First-time users can identify the dashboard's main operational priorities and follow existing links to the relevant screens without a large tutorial panel.
- The dashboard is more compact than its current spacious presentation while maintaining readable text, usable controls, and visible focus.
- Dashboard colors, borders, and status treatments form one Freight Manifest-inspired system that complements the unchanged shell.
- Existing metrics, data, API calls, widget order, loading/error/empty states, period behavior, links, and role behavior remain unchanged.
- Status is not conveyed by color alone; text and controls meet contrast and accessibility requirements.
- No page-level horizontal overflow at 320px, 375px, tablet, or desktop widths.
- No global theme, shell, backend, API, database, dependency, or unrelated worktree changes.

## Checks to run after approval and implementation

From `frontend`:

- `npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/components/DashboardWidget.test.tsx src/features/dashboard/components/StockMovementChart.test.tsx src/features/dashboard/components/InventoryValueByCategoryChart.test.tsx src/features/dashboard/components/DashboardTables.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Also run `git diff --check`. Run backend checks only if backend files are unexpectedly changed.

## Exact manual test steps

1. Start the Django dev server and frontend dev server; watch both terminals for errors.
2. Log in as Admin and open `/dashboard` at desktop width.
3. Confirm the page is compact, priorities are easy to scan, and the Freight Manifest colors and route cue feel coherent without making the page look like a literal warehouse prop.
4. Confirm critical, warning, and healthy states have readable text labels and sufficient contrast.
5. Change the 7/30/90-day selector and verify existing period behavior remains unchanged.
6. Follow existing KPI, product, PO, and quick-action links; verify destinations remain unchanged.
7. Log in as Storekeeper; verify dashboard data is identical and Admin-only actions remain absent.
8. Review at 1440px, 1024px, 768px, 375px, and 320px; verify wrapping, contained table overflow, readable text, and no page-level horizontal overflow.
9. Use keyboard navigation to verify focus visibility and try reduced-motion mode.
10. If loading, error/retry, and empty states can be induced, verify they remain independent and understandable.
