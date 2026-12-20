goal:
  Move the desktop sidebar collapse/expand control from the sidebar edge into
  the main-content header, while preserving the existing desktop widths,
  mobile drawer behavior, colors, role rules, and keyboard access.

skills_and_design_docs_read:
  - AGENTS.md
  - docs/FRONTEND-IMPLEMENTATION-PLAN.md
  - docs/IMPLEMENTATION-PROGRESS.md
  - frontend-ui-engineering skill
  - frontend/src/layouts/DesktopSidebar.tsx
  - frontend/src/layouts/DesktopSidebar.test.tsx
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/src/layouts/sidebarSizing.ts

existing_code_inspected:
  - frontend/src/layouts/DesktopSidebar.tsx
  - frontend/src/layouts/DesktopSidebar.test.tsx
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/src/layouts/sidebarSizing.ts
  - frontend/src/layouts/navigationConfig.ts

decisions_or_assumptions:
  - The desktop sidebar remains fixed and 14rem wide when expanded and 5rem
    wide when collapsed.
  - The app workspace margin remains 14rem or 5rem on desktop and 0 on mobile.
  - The toggle keeps the existing persisted collapse preference and existing
    desktop collapse/expand behavior.
  - On mobile, the same header toggle opens the existing navigation drawer.
  - The toggle uses a Lucide PanelLeft icon in a ghost icon button, with an
    aria-label of "toggle sidebar".
  - The existing mobile Menu button and text are replaced by the new compact
    panel icon toggle.
  - The existing header height, surface, border, spacing scale, and focus
    tokens remain unchanged.

files_likely_to_change:
  - frontend/src/layouts/DesktopSidebar.tsx
  - frontend/src/layouts/DesktopSidebar.test.tsx
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx

implementation_requirements:
  - Remove the sidebar-edge toggle button from DesktopSidebar.
  - Remove the old absolute positioning classes, translate-x offset, negative
    right offset, and round floating-button treatment from the sidebar.
  - Remove unused ChevronLeft/ChevronRight imports from DesktopSidebar only
    where they are no longer needed by the component.
  - Keep DesktopSidebar's fixed inset-y-0 positioning, 14rem/5rem width,
    overflow behavior, and all navigation/account behavior unchanged.
  - Add one header toggle in AppLayout, left-aligned inside the main-content
    header.
  - Put the toggle immediately after the sidebar edge with normal header
    padding of about px-3. The existing header's px-4 may be adjusted to px-3
    only if needed to preserve the intended immediate-edge spacing.
  - Render a Lucide PanelLeft icon inside a ghost icon button around 32px
    square, using existing hover and focus styles.
  - Give the toggle an aria-label such as "toggle sidebar".
  - Keep keyboard access and visible focus styles. Prefer a native button with
    focus-visible:outline-2 and focus-visible:outline-offset-2.
  - Keep a thin vertical divider between the sidebar and the header toggle if
    it fits the current header style. Do not add a decorative separator that
    conflicts with existing styles.
  - Desktop behavior: clicking the header toggle collapses or expands the
    sidebar and updates the existing workspace margin.
  - Mobile behavior: clicking the same header toggle opens the existing drawer.
  - Keep the existing drawer focus trap, Escape handling, focus restoration,
    body overflow lock, and close overlay behavior.
  - Keep the header content aligned to the workspace margin. The existing
    motion.div marginLeft must continue to animate to 14rem expanded, 5rem
    collapsed, and 0 on mobile.
  - Do not change sidebar width constants or introduce replacement width
    values.
  - Do not change the sidebar colors, fonts, navigation, roles, routes,
    account menu, logout behavior, or API behavior.

visual_interpretation:
  - The reference uses a small panel icon button in the top header bar, directly
    to the right of the sidebar edge.
  - The control is not a round floating pill and does not straddle the border.
  - Desktop: the toggle sits in the header at the workspace's left edge,
    with normal px-3 padding and a 32px square target.
  - Collapsed desktop: the header toggle remains glued to the 5rem sidebar
    edge because the workspace margin changes to 5rem.
  - Expanded desktop: the header toggle remains glued to the 14rem sidebar
    edge because the workspace margin changes to 14rem.
  - Mobile: the header uses the same panel icon control to open the drawer,
    with no desktop sidebar margin.
  - Preserve the existing header height, surface, border, typography, and
    semantic colors.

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
  - DesktopSidebar no longer contains a toggle button or absolute/translate
    positioning that straddles the sidebar edge.
  - AppLayout header contains a 32px-ish ghost PanelLeft icon button, left
    aligned, with an aria-label of "toggle sidebar".
  - The header toggle is immediately after the sidebar edge with normal
    padding and no overlap or gap.
  - Expanded desktop workspace margin is 14rem and collapsed desktop margin is
    5rem.
  - Desktop clicking the toggle changes the sidebar width and workspace margin
    in both directions.
  - Mobile clicking the toggle opens the existing drawer and keeps existing
    Escape, focus, and close behavior.
  - The toggle retains visible keyboard focus and can be activated with a
    keyboard.
  - Existing navigation, role filtering, account menu, logout, persisted
    collapse preference, and mobile header behavior remain intact.
  - Focused sidebar/layout tests and existing AppLayout tests pass.

checks_to_run:
  - cd frontend && npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx
  - cd frontend && npm run typecheck
  - cd frontend && npm run lint
  - cd frontend && npm run build

manual_test_steps:
  - Start the Django and frontend dev servers.
  - Log in as an admin.
  - Open a desktop-width protected page.
  - Verify the sidebar-edge round toggle is gone.
  - Verify a small PanelLeft ghost icon button appears in the main header,
    immediately to the right of the sidebar edge with px-3 spacing.
  - Verify the button is around 32px square and has a visible hover/focus state.
  - Click the header toggle and verify the sidebar collapses to 5rem and the
    header/workspace margin shifts to 5rem.
  - Click the header toggle again and verify the sidebar expands to 14rem and
    the workspace margin shifts to 14rem.
  - Reload and verify the persisted collapse preference still applies.
  - Tab to the toggle and activate it with Enter or Space.
  - Resize to mobile and verify the desktop sidebar disappears.
  - Tap the header panel toggle and verify the existing navigation drawer
    opens, closes, traps focus, and restores focus to the toggle.
  - Watch both the Django and frontend terminals for errors.
