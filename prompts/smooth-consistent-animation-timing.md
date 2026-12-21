goal:
  Improve sidebar animation and page transition smoothness while making
  shared overlay timing consistent across the SHARK frontend.

skills_and_design_docs_read:
  - `AGENTS.md`
  - `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
  - `docs/IMPLEMENTATION-PROGRESS.md`
  - `frontend-ui-engineering` skill
  - `prompts/application-wide-page-transitions.md`
  - `prompts/collapsed-sidebar-layout-fix.md`
  - `prompts/header-sidebar-toggle.md`

existing_code_inspected:
  - `frontend/src/layouts/AppLayout.tsx`
  - `frontend/src/layouts/DesktopSidebar.tsx`
  - `frontend/src/layouts/sidebarSizing.ts`
  - `frontend/src/components/RouteTransition.tsx`
  - `frontend/src/components/RouteTransition.test.tsx`
  - `frontend/src/index.css`
  - `frontend/src/components/ui/dialog.tsx`
  - `frontend/src/components/ui/popover.tsx`
  - `frontend/src/components/ui/select.tsx`
  - `frontend/src/layouts/AppLayout.test.tsx`
  - `frontend/src/layouts/DesktopSidebar.test.tsx`
  - `frontend/src/components/ui/dialog.test.tsx`
  - `frontend/src/app/router.tsx`
  - `frontend/package.json`

current_behavior_report:
  - The desktop sidebar and main-content margin use `motion/react` with a
    200ms custom cubic-bezier transition.
  - The expanded sidebar label uses the same 200ms transition for enter and
    exit, while the active route indicator uses that transition as a layout
    animation.
  - The route content wrapper is keyed by `pathname` in `RouteTransition`.
    Query-only changes keep the wrapper mounted, and pathname changes replace
    it. This already preserves React Router navigation and loading behavior.
  - `RouteTransition` uses a CSS `route-enter` keyframe at 350ms with a
    custom ease-out curve. The route transition is currently slower than the
    requested 300ms.
  - Popover, dialog, and select wrappers have no shared enter/exit animation.
    Radix state attributes are present, but the wrappers rely on static
    classes only.
  - The collapsed-sidebar tooltip uses a 150ms Tailwind transition with no
    explicit enter/exit easing. It already uses `prefers-reduced-motion`
    handling in the sidebar's Motion transitions.
  - `index.css` only has reduced-motion handling for the route wrapper.
  - Existing route-transition tests already verify query-only changes keep
    the wrapper and pathname changes replace it.
  - The worktree already contains unrelated uncommitted changes in DataTable,
    dashboard, purchase-order receive, and Users files. They must remain
    untouched.

decisions_or_assumptions:
  - Use the existing `motion/react` dependency; do not add animation packages.
  - Keep the existing navy sidebar, SHARK branding, 14rem expanded width,
    5rem collapsed width, header, mobile drawer, routes, role filtering, and
    account behavior unchanged.
  - Keep `RouteTransition` keyed by `pathname`; do not key by search, hash,
    React Router location key, or route loading state.
  - Use 300ms for sidebar width/content movement and main-content repositioning.
  - Use 300ms for page enter animation.
  - Use 200ms for popovers, selects, and dropdowns.
  - Use 150ms for the collapsed-sidebar tooltip.
  - Use 250ms for dialog/modal enter and exit.
  - Use ease-in-out for layout movement, ease-out for enter animations, and
    ease-in for exit animations.
  - Keep any route enter movement subtle and avoid scale, zoom, blur, and
    browser zoom.
  - Prefer shared CSS custom properties for CSS-driven timing and a small
    shared TypeScript timing object for Motion-driven layout.
  - Do not modify unrelated components or existing uncommitted work.

files_likely_to_change:
  - `frontend/src/lib/animationTiming.ts` (new shared Motion timing constants)
  - `frontend/src/layouts/AppLayout.tsx`
  - `frontend/src/layouts/DesktopSidebar.tsx`
  - `frontend/src/index.css`
  - `frontend/src/components/ui/popover.tsx`
  - `frontend/src/components/ui/dialog.tsx`
  - `frontend/src/components/ui/select.tsx`
  - `frontend/src/layouts/AppLayout.test.tsx`
  - `frontend/src/layouts/DesktopSidebar.test.tsx`
  - `frontend/src/components/RouteTransition.test.tsx`
  - `frontend/src/components/ui/dialog.test.tsx`

implementation_requirements:
  1. Add shared Motion timing constants for 300ms layout movement and
     ease-in-out. Keep reduced-motion transitions at zero duration.
  2. Update `AppLayout` main-content repositioning to use the shared 300ms
     layout timing. Preserve the existing desktop/mobile margin behavior.
  3. Update `DesktopSidebar` width and label/layout movement to use the shared
     300ms layout timing. Use ease-out for label enter and ease-in for label
     exit when the collapsed/expanded state changes.
  4. Keep sidebar icons, labels, active route indicators, branding, account
     menu, and main content synchronized. Avoid remounting the shell or
     rebuilding navigation during collapse/expand.
  5. Update `RouteTransition` CSS timing to 300ms with ease-out. Keep the
     existing pathname-only remount behavior and do not animate query-only,
     hash-only, loading, or local state changes.
  6. Add shared CSS timing variables for layout, enter, exit, popover,
     tooltip, and dialog durations/easing.
  7. Add Radix state-aware enter/exit animation classes to popover and select
     content. Use 200ms, ease-out on open, and ease-in on close. Preserve
     side-aware direction without scale or browser zoom.
  8. Add state-aware dialog overlay and content animation at 250ms, ease-out
     on open, and ease-in on close. Preserve dialog centering and overlay
     behavior.
  9. Update the collapsed-sidebar tooltip to 150ms, ease-out on enter, and
     ease-in on exit. Disable the tooltip transition under reduced motion.
  10. Apply `prefers-reduced-motion: reduce` to all new CSS animations and
      Motion transitions. Reduced-motion behavior must render immediately
      without opacity or positional movement.
  11. Do not add animation dependencies, browser zoom, CSS transform scaling,
      route exit delays, interaction locks, or animation timers.
  12. Do not change application functionality, API calls, authentication,
      route guards, roles, navigation destinations, or sidebar branding.

business_rules_that_apply:
  - Navigation role filtering remains unchanged.
  - Storekeepers remain read-only and do not receive the Users item.
  - Backend route permissions remain authoritative.
  - No catalog, stock, purchasing, reporting, auth, or API behavior changes.

security_requirements:
  - No token or credential handling changes.
  - No route guard or role-check changes.
  - No backend or API changes.

acceptance_criteria:
  - Sidebar expand/collapse and main-content repositioning complete in 300ms
    with ease-in-out.
  - Sidebar width, icons, labels, active indicator, and content move together
    without flicker or visible layout jump.
  - Page content enters in 300ms with ease-out and only when `pathname`
    changes.
  - Query, hash, pagination, filter, sorting, dialog, and local form changes
    do not restart the page transition.
  - Popovers and selects enter in 200ms with ease-out and exit in 200ms with
    ease-in.
  - The collapsed-sidebar tooltip enters in 150ms with ease-out and exits in
    150ms with ease-in.
  - Dialogs/modals enter and exit in 250ms with the appropriate easing.
  - `prefers-reduced-motion: reduce` disables positional and opacity movement
    for sidebar, route, tooltip, popover, select, and dialog animations.
  - Existing React Router navigation, lazy loading, authentication redirects,
    role guards, loading states, and mobile drawer behavior remain intact.
  - No animation dependency is added.
  - Existing unrelated uncommitted work remains unchanged.

checks_to_run:
  - `cd D:\Project\Shark\frontend`
  - `npm test -- --run src/components/RouteTransition.test.tsx src/layouts/AppLayout.test.tsx src/layouts/DesktopSidebar.test.tsx src/components/ui/dialog.test.tsx`
  - `npm run typecheck`
  - `npm run lint`
  - `npm run build`
  - `cd D:\Project\Shark\backend`
  - `python manage.py check`

manual_test_steps:
  1. Start the Django and frontend development servers.
  2. Log in as an admin and open a desktop-width protected page.
  3. Collapse and expand the sidebar several times.
  4. Confirm the sidebar, header/workspace margin, icons, labels, active
     indicator, and page content move together over about 300ms.
  5. Confirm there is no flicker, clipped label, or content jump.
  6. Navigate between Dashboard, Products, Categories, Suppliers, Purchase
     Orders, Stock History, Reports, and Users.
  7. Confirm each page enters once over about 300ms without animating the
     persistent sidebar or header.
  8. Change filters, search text, pagination, sorting, and URL query parameters.
     Confirm the page content does not restart.
  9. Open account, notification, filter, and product-picker popovers.
     Confirm they enter/exit over about 200ms with no scale or zoom.
  10. Hover/focus a collapsed-sidebar navigation icon. Confirm the tooltip
      appears over about 150ms and exits smoothly.
  11. Open and close a category, supplier, confirm, or purchase-order dialog.
      Confirm the overlay/content enter/exit over about 250ms.
  12. Enable OS/browser reduced-motion mode and repeat the sidebar, route,
      tooltip, popover, select, and dialog checks.
  13. Confirm all reduced-motion states appear immediately without movement.
  14. Log in as a storekeeper and confirm the existing role navigation and
      admin-only redirects remain unchanged.
  15. Watch the Django and frontend terminals and browser console for errors.
