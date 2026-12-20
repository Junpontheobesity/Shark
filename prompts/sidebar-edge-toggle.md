goal:
  Move the desktop sidebar collapse/expand control from the header to a small
  edge tab on the sidebar's right border.

skills_and_design_docs_read:
  - AGENTS.md
  - docs/DESIGN.md, layout and AppLayout sections
  - Existing sidebar implementation and tests
  - Existing desktop sidebar layout prompt and plan
  - No additional UI skill is needed; the requested appearance and behavior are
    fully specified.

existing_code_inspected:
  - frontend/src/layouts/DesktopSidebar.tsx
  - frontend/src/layouts/DesktopSidebar.test.tsx
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/package.json

decisions_or_assumptions:
  - Keep the existing desktop aside and its 80px collapsed / 240px expanded
    widths.
  - Keep the toggle handler and the existing localStorage-backed collapsed
    state unchanged.
  - Render the edge tab as a direct child of the desktop aside, outside the
    header and all motion layout/layoutId elements.
  - The desktop aside already uses `hidden md:flex`, so the edge tab remains
    desktop-only; the mobile drawer in AppLayout stays independent and unchanged.
  - Keep the existing logo, palette, and navigation icons; center the logo
    horizontally in the header after removing its toggle.
  - No backend, permission, route, or persisted-data behavior changes.

files_likely_to_change:
  - frontend/src/layouts/DesktopSidebar.tsx
  - frontend/src/layouts/DesktopSidebar.test.tsx

implementation_requirements:
  - Remove the old collapse/expand button from the sidebar header.
  - Center the logo/brand in the freed header space.
  - Add a round 24px button on the aside's right edge, approximately 24px from
    the top, with a white background and border. Position it absolutely with a
    horizontal 50% outward translation and a z-index above the main content.
  - Keep the aside's `overflow-visible`; do not clip the tab or compact-nav
    tooltips.
  - Use a left chevron when expanded and a right chevron when collapsed.
  - Preserve keyboard focusability, focus-visible feedback, `aria-expanded`,
    and the exact accessible labels `collapse sidebar` and `expand sidebar`.
  - Do not put the button inside a motion layout/layoutId element or change nav
    icons/colors.
  - Do not change the mobile drawer.

business_rules_that_apply:
  - No inventory business rules are affected.
  - Existing role-filtered navigation remains unchanged.

security_requirements:
  - No authentication, authorization, API, or token behavior changes.

acceptance_criteria:
  - The toggle is no longer a child of the header and is positioned on the
    desktop aside's right edge around 24px from its top.
  - The button is round and approximately 24px square, bordered, white, and
    above main content.
  - The aside keeps overflow visible.
  - The logo is centered in the header.
  - The chevron points left when expanded and right when collapsed.
  - Clicking the control uses the existing handler and persisted state.
  - Accessible labels, keyboard focus, and expanded state remain correct.
  - Existing navigation colors/icons and the 80/240px sidebar sizing remain
    unchanged.
  - No edge-tab control appears in the mobile drawer.

checks_to_run:
  - cd frontend && npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx
  - cd frontend && npm run typecheck
  - cd frontend && npm run lint
  - cd frontend && npm run build

manual_test_steps:
  - Start the frontend and log in to a protected page at desktop width.
  - Verify the small white round tab sits on the sidebar's right edge near the
    header, with the logo centered and no toggle remaining in the header.
  - Tab to the edge control and verify visible keyboard focus and the
    `collapse sidebar` accessible name.
  - Activate it; verify the sidebar collapses, the icon points right, and the
    compact preference still persists after reload.
  - Activate it again; verify the sidebar expands, the icon points left, and
    the accessible name changes to `collapse sidebar`.
  - Resize to mobile and verify the desktop tab is absent while the existing
    mobile drawer still opens and closes normally.
  - Watch the frontend terminal for errors.
