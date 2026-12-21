# Implementation Prompt: Global Top Bar and Dashboard Header

## Goal

Refactor the global app top bar and Dashboard page header to improve visual hierarchy, spacing, state clarity, and responsive wrapping. Preserve all business behavior and existing data fetching.

## Skills and design guidance read

- `ui-ux-pro-max`: focused UX and React stack searches. The UX results support shrinking/wrapping flexible content and preventing horizontal overflow; the React result supports explicit focus management. No search result was treated as authority to change product behavior.
- `emil-design-eng`: component clarity, interaction feedback, keyboard/reduced-motion awareness.
- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/superpowers/specs/2026-12-20-global-dashboard-header-design.md`

## Existing code inspected

- `frontend/src/layouts/AppLayout.tsx` and `AppLayout.test.tsx`
- `frontend/src/layouts/navigationConfig.ts` and `navigationConfig.test.ts`
- `frontend/src/features/dashboard/pages/DashboardPage.tsx` and `DashboardPage.test.tsx`
- Existing dashboard hooks and current dashboard summary/PO response usage
- Product search behavior and API docs: product search supports name/SKU; PO listing has no search parameter
- Existing theme tokens and shared popover/button patterns

Before editing, inspect current worktree diffs in all target files. Preserve and integrate existing uncommitted work; do not revert unrelated changes.

## Decisions and assumptions

- Use the selected split hierarchy: one solid `New purchase order` CTA, an outlined `Add product` button, and a `Stock actions` popover for receive/issue/adjust.
- The period selector occupies its own row.
- Search remains products-by-name/SKU and submits to the existing `/products?search=...` route. Use accurate placeholder text, `Search products or SKUs...`; do not advertise PO search.
- The keyboard shortcut focuses the existing search input only when it is available; preserve the current mobile visibility behavior unless a responsive change is necessary to avoid inaccessible or overlapping controls.
- The notification count is the sum of the existing out-of-stock, low-stock, and overdue-PO category counts, with no duplicate counting. Keep the existing alert popover and its links.
- `Adjust stock` remains disabled and admin-only, with an explicit reason; no stock workflow is added.
- Keep the components separate. Do not add a generic `PageHeader` or dependencies.
- Add this as proposed checkpoint 3F before Phase 4A only after execution approval; update the plan/progress tracker at that point.

## Files likely to change

- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`
- `frontend/src/layouts/navigationConfig.ts` and its test only if needed for existing-route context
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/dashboardTheme.css`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`

No backend files, APIs, schemas, database tables, or permissions should change.

## Implementation requirements

### Global top bar

- Keep the existing sidebar toggle, 64px header height, surface, border, and established theme tokens.
- Add a compact breadcrumb/context label derived from the existing navigation config. On Dashboard show `Overview / Dashboard`; for nested pages use their existing parent navigation item. Ensure it does not collide with controls.
- Reposition and flexibly size the desktop search input between context and right-side controls. Update placeholder to `Search products or SKUs...` and include a subtle Ctrl+K / Cmd+K hint.
- Add a document-level Ctrl+K / Cmd+K handler that focuses the search input, ignores editable targets and composition, and cleans up on unmount. Do not change form submission or its current route/query.
- Add a notification badge from the existing summary's out-of-stock, low-stock, and overdue-PO counts. Avoid double-counting; expose the count accessibly and do not show a stale/success-shaped count before data is available. Preserve existing loading/error behavior and popover content.
- Add a compact initials chip and chevron to the profile trigger. Preserve account details and logout behavior.
- Keep keyboard focus visible, labels descriptive, and popover triggers' expanded state correct.

### Dashboard page header and toolbar

- Preserve the title and exact subtitle: `Dashboard` and `Inventory health and warehouse activity at a glance.`
- Use one solid admin CTA: `New purchase order`, with a leading existing Lucide icon.
- Keep `Add product` as a single outlined, admin-only secondary action.
- Group `Receive stock`, `Issue stock`, and the existing disabled admin-only `Adjust stock` in a `Stock actions` popover. Preserve each current route/handler and role visibility. Explain why adjustment is disabled with visible helper text or a native title; do not activate it.
- Use sentence case for labels.
- Place the 7/30/90-day control on its own row, visually separate from transactional actions. Use a light neutral track and light active segment rather than the primary dark fill. Preserve the selected period, `aria-pressed`, and dashboard data hooks.
- Use existing theme tokens, subtle borders, crisp spacing, and flat surfaces. No heavy shadows or generic SaaS styling.
- Keep flex/grid children shrinkable and wrap cleanly; do not clip labels or create horizontal overflow at 1280px, 1366px, or 1440px.

## Business rules

- Purchase orders and stock adjustments remain admin-only.
- Storekeepers retain their existing ability to see the shared receive/issue actions; no new permissions are introduced.
- Stock workflows and business rules are unchanged. Do not add adjustment functionality or sales behavior.
- Existing backend permission enforcement remains authoritative.

## Security requirements

- No authentication/token changes, API changes, route-guard changes, or permission changes.
- Keep all current protected routes and role restrictions intact.
- Do not add PO search or make frontend claims that exceed the current products-by-name/SKU API contract.

## Acceptance criteria

- Global top bar has a left context, centered flexible product search, and right-side notifications/profile controls with no overlap.
- Dashboard breadcrumb reads `Overview / Dashboard`.
- Ctrl+K and Cmd+K focus global search without changing existing submit behavior.
- Search copy describes products/SKUs only.
- Notification badge reflects the current alert categories and existing popover still shows the current alert links and states.
- Profile trigger shows initials and a chevron; account menu and logout remain functional.
- Dashboard has one solid CTA, an outlined `Add product`, and one stock-actions popover; no competing solid buttons remain.
- `Adjust stock` remains admin-only, disabled, and clearly explained.
- The period selector is visually independent, retains 7/30/90 behavior, and uses a light selected state.
- Admin and storekeeper action visibility is unchanged.
- No collision or clipping at 1280x800, 1366x768, and 1440x900; layouts also degrade without horizontal overflow on narrower screens.
- No API calls, data fetching, routes, or business logic are added or changed.

## Checks to run

- `cd frontend; npm test -- --run src/layouts/AppLayout.test.tsx src/layouts/navigationConfig.test.ts src/features/dashboard/pages/DashboardPage.test.tsx`
- `cd frontend; npm run typecheck`
- `cd frontend; npm run lint`
- `cd frontend; npm run build`
- `cd backend; python manage.py check`
- `git diff --check`

## Manual test steps

1. Start Django and frontend dev servers; watch both terminals for errors.
2. At 1280x800, 1366x768, and 1440x900, log in as Admin and open Dashboard. Confirm header controls wrap/align without overlap or clipping.
3. Confirm context reads `Overview / Dashboard`; Ctrl+K and Cmd+K focus search; submit a product name and a SKU and confirm each still navigates to `/products?search=...`.
4. Confirm the notification count matches out-of-stock + low-stock + overdue PO categories and the existing popover links still work. Check loading/error states.
5. Open the profile menu, verify initials/chevron, user/role details, and logout.
6. Open Stock actions using mouse and keyboard. Confirm Receive stock and Issue stock keep their existing routes; Adjust stock remains disabled with an explanation.
7. Confirm New purchase order is the only solid CTA and Add product is outlined. Verify both admin-only actions are absent for Storekeeper.
8. Select 7, 30, and 90 days; confirm the selected state updates and the dashboard movement data follows the existing hook.
9. Repeat the action and responsive checks as Storekeeper; confirm receive/issue visibility is unchanged and no admin-only actions appear.
