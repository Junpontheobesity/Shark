goal:
  Fix the collapsed desktop sidebar layout without changing its colors, icons,
  routes, role filtering, logout behavior, or mobile drawer behavior.

skills_and_design_docs_read:
  - AGENTS.md
  - docs/DESIGN.md sections for frontend layout and app shell
  - .agents/skills/emil-design-eng/SKILL.md
  - prompts/corrective-collapsible-desktop-sidebar.md
  - frontend/src/layouts/DesktopSidebar.tsx
  - frontend/src/layouts/DesktopSidebar.test.tsx
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx

existing_code_inspected:
  - frontend/src/layouts/DesktopSidebar.tsx
  - frontend/src/layouts/DesktopSidebar.test.tsx
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/src/layouts/navigationConfig.ts
  - frontend/src/index.css

decisions_or_assumptions:
  - The compact desktop sidebar width is 80px.
  - The expanded desktop sidebar remains 240px.
  - The desktop workspace margin changes from 64px to 80px in compact mode.
  - The existing persistent state key shark.desktop-sidebar.collapsed remains unchanged.
  - Existing route destinations, active-group detection, role filtering, tooltips,
    account menu, logout behavior, 200ms transition, reduced-motion behavior,
    and mobile drawer behavior remain unchanged.
  - No color or icon replacement is in scope.

files_likely_to_change:
  - frontend/src/layouts/DesktopSidebar.tsx
  - frontend/src/layouts/DesktopSidebar.test.tsx
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx

implementation_requirements:
  - The DesktopSidebar aside must remain fixed to the viewport with inset-y-0,
    a 80px width in collapsed mode, and a 240px width in expanded mode.
  - Use the fixed top and bottom anchors to fill the viewport; do not combine
    them with an explicit viewport height.
  - Keep overflow visible so compact navigation tooltips remain usable. Ensure
    the active indicator itself cannot paint outside its nav button.
  - Do not change the sidebar background or border colors.
  - In collapsed mode, use a vertical header layout with 12px horizontal
    padding. Keep the 28px SHARK mark and 28px expand control stacked and
    centered within the 64px header.
  - In collapsed mode, set the nav horizontal padding to 12px and use a 56px
    navigation button. The active pill fills that button, leaving 12px of
    sidebar padding on each side.
  - Keep the compact active indicator static. Do not share its Motion layout ID
    with the expanded active route indicator; the expanded indicator may retain
    its own layout animation.
  - The profile/account control must be pinned to the bottom of the aside.
  - Keep the account avatar/control horizontally and vertically centered in
    collapsed mode.
  - Preserve flex-column structure and flex-1 nav sizing so the aside always
    fills the viewport height.
  - Update the app workspace compact margin to 80px. In expanded mode keep
    the 240px margin and on mobile keep the 0px margin.
  - Update tests that assert the compact 64px width or 64px workspace margin.

visual_interpretation:
  - Compact sidebar: fixed 80px wide, full viewport height, navy primary
    background, 64px header area.
  - Header: centered SHARK mark card with 12px of visible padding and no edge
    clipping.
  - Navigation: centered white active surface filling a 56px button area with
    12px outer sidebar padding. Icons remain centered.
  - Account: fixed at the bottom of the sidebar with an existing Popover
    account menu.
  - Expanded sidebar: unchanged 240px width and existing labels/group spacing.
  - Motion: preserve restrained 200ms sidebar/workspace movement or remove it
    when reduced motion is requested.

business_rules_that_apply:
  - Navigation role filtering is unchanged.
  - Storekeepers remain read-only and do not receive the Users item.
  - Backend route permissions remain authoritative.
  - No catalog, stock, purchasing, reporting, auth, or API behavior changes.

security_requirements:
  - No token or credential handling changes.
  - No route guard or role-check changes.
  - No backend or API changes.

acceptance_criteria:
  - In collapsed desktop mode, DesktopSidebar is exactly 80px wide.
  - The app workspace margin in collapsed mode is exactly 80px.
  - The sidebar spans from top to bottom of the viewport.
  - The profile/account control is pinned to the bottom.
  - The SHARK mark card is fully visible, not clipped, and has even padding.
  - The active navigation pill is fully contained within the collapsed sidebar.
  - The compact header stacks the mark and expand control, with even horizontal
    padding.
  - Left and right sidebar padding around compact navigation items is 12px.
  - No active nav item or logo paints outside the collapsed sidebar.
  - Expanded mode remains 240px with existing labels and behavior.
  - Mobile drawer behavior and mobile header remain unchanged.
  - Existing navigation destinations, active nested-route detection, role
    filtering, tooltips, account popover, logout pending state, and persisted
    collapse preference remain unchanged.
  - Focused sidebar tests and existing AppLayout tests pass.

checks_to_run:
  - cd frontend && npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx
  - cd frontend && npm run typecheck
  - cd frontend && npm run lint
  - cd frontend && npm run build
  - cd backend && python manage.py check

manual_test_steps:
  - Start the Django and frontend dev servers.
  - Log in as an admin.
  - Open a desktop-width protected page.
  - Collapse the sidebar and verify it is about 80px wide.
  - Verify the sidebar begins at the top and ends at the bottom of the viewport.
  - Verify the SHARK mark card is fully visible and has padding around it.
  - Verify the expand control is stacked below the mark in the compact header.
  - Verify the active Dashboard/navigation pill is fully inside the sidebar,
    with even left/right padding.
  - Verify all collapsed navigation icons are centered and do not overflow.
  - Verify the profile icon is at the bottom and the account popover opens.
  - Expand the sidebar and verify it returns to 240px.
  - Reload and verify the 80px compact preference persists.
  - Log in as a storekeeper and verify Users remains hidden.
  - Resize to mobile and verify the desktop sidebar disappears and the existing
    mobile drawer opens/closes correctly.
