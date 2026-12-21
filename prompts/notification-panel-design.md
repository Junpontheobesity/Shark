# Notification Panel Design Refresh

## Goal

Improve the shared inventory notification panel in the app top bar so Admin and Storekeeper users can scan active stock and overdue-purchase-order alerts quickly. Preserve existing alert data, counts, links, requests, and permissions.

## Skills and design references read

- `ui-ux-pro-max`: used focused UX searches for notification-panel keyboard navigation and responsive overflow. Verified recommendations: maintain logical keyboard order and visible focus; prevent horizontal scrolling. The first UX query was off-topic. A retry returned these relevant results. The React stack retry returned general React state/rendering guidance but no panel-specific recommendation; continue with existing React/Radix patterns.
- `docs/DESIGN.md`: dashboard alert and data responsibilities.
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`: shared shell and approved top-bar constraints, including existing notification content and data.
- `docs/IMPLEMENTATION-PROGRESS.md`: Phase 8B is active; current request is a narrowly scoped follow-up and does not change the active checkpoint's recorded status.
- `docs/superpowers/specs/2026-12-20-global-dashboard-header-design.md`: existing notification badge and popover contract.
- `frontend/src/layouts/AppLayout.tsx`, `frontend/src/layouts/AppLayout.test.tsx`, `frontend/src/components/ui/popover.tsx`, and `frontend/src/index.css`.

## Existing implementation inspected

`AppLayout` uses `useDashboardSummary(30)` and `useDashboardOpenPurchaseOrders()`. The trigger count sums out-of-stock, low-stock, and overdue-PO counts. A Radix popover currently contains a heading, three text links, and optional overdue-PO detail. Existing tests cover alert links/count and loading/error/zero badge behavior. The popover primitive portals content and accepts utility classes. SHARK uses warm-paper/navy semantic tokens and Lucide icons.

## Decisions and assumptions

- Keep the panel as a compact top-bar popover; do not make a new route or drawer.
- Presentation-only: no read/dismiss behavior, stored state, new endpoints, dependencies, or permission changes.
- Add clear alert rows with a semantic icon, visible category and count, and concise explanatory text. Keep the overdue purchase order's existing detail when available.
- Show an explicit all-clear state when all three counts are zero. Keep loading and error states clear; do not show a stale badge count or rows when the summary is loading or has errored.
- Constrain the width to available viewport space and preserve keyboard focus visibility.

## Likely files to change

- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`

## Implementation requirements

- Preserve the current count formula and accessible trigger label.
- Surface the trigger count only when the summary has loaded successfully; continue summing the same three count fields.
- Preserve `useDashboardSummary(30)`, `useDashboardOpenPurchaseOrders()`, the three existing routes, and optional overdue-PO information.
- Use existing theme tokens, Lucide icons, and Radix popover; do not change app-wide styles.
- Keep semantic links, logical tab order, visible focus, and readable labels independent of color.
- Include optional overdue-PO context in the link's accessible name as well as the visible row.
- Ensure the panel fits within a 320px viewport without horizontal overflow or clipped content.
- Add focused tests for each alert row, all-clear, loading/error presentation, route targets, and existing overdue detail where practical.

## Business rules

No stock behavior changes. Notifications remain derived from dashboard data and do not modify inventory, purchase orders, or the stock ledger.

## Security and roles

Keep all routes authenticated and use existing role-independent dashboard visibility. Do not add role-only alert actions or rely on UI visibility for authorization.

## Acceptance criteria

- All three alert categories have scannable labels and counts; active total is consistent with the existing trigger count.
- Existing destinations and data remain unchanged.
- Screen readers receive the overdue-PO detail when it is present.
- Zero, loading, and error states are explicit and accessible; loading/error states expose neither stale badge totals nor stale alert rows.
- Panel content remains usable on a 320px viewport and by keyboard.
- No new API calls, routes, dependencies, persisted notification state, or backend changes.

## Checks

- `npm test -- --run src/layouts/AppLayout.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- `python manage.py check` from `backend/`
- `git diff --check`

## Manual test steps

1. Start Django and the frontend dev server and log in as Admin.
2. Open the notification bell; confirm active counts, all three linked categories, and overdue-PO context appear.
3. Open each category and confirm it navigates to the existing Products or Purchase Orders route.
4. Repeat as Storekeeper; confirm the same read-only alerts are visible and work.
5. Test a zero-alert response, loading, and error state; confirm the panel communicates each without showing a false active count.
6. At 320px and desktop width, open the panel and confirm no clipping or horizontal page scroll; navigate its links using only the keyboard.
7. Watch both server terminals for errors.
