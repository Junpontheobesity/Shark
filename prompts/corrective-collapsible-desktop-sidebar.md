goal: Replace the permanent desktop rail and panel with one collapsible SHARK desktop sidebar.

skills_and_design_docs_read:
  - AGENTS.md
  - docs/DESIGN.md frontend architecture and layouts
  - navigationConfig.ts
  - NavigationRail.tsx
  - NavigationPanel.tsx
  - animate
  - incremental-implementation

existing_code_inspected:
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/src/layouts/NavigationRail.tsx
  - frontend/src/layouts/NavigationRail.test.tsx
  - frontend/src/layouts/NavigationPanel.tsx
  - frontend/src/layouts/NavigationPanel.test.tsx
  - frontend/src/layouts/navigationConfig.ts

decisions_or_assumptions:
  - One desktop aside is the source of both expanded and compact states.
  - Desktop widths are 240px expanded and 64px compact.
  - Workspace offset is 240px or 64px respectively on desktop.
  - The mobile drawer remains separate and unchanged.
  - Desktop preference is UI-only and persists in localStorage.
  - Navigation configuration remains the route and role source of truth.
  - Motion animates sidebar width and workspace margin.
  - No backend, route guard, authentication, or feature page behavior changes.

implementation_requirements:
  - Add one fixed desktop aside.
  - Expanded mode shows SHARK identity, grouped labels, active route, collapse control, and account information.
  - Compact mode shows the SHARK mark, group icons, active indicator, tooltips, account avatar, and expand control.
  - Use navigationConfig for route destinations, group mapping, and role filtering.
  - Derive the active route and active group from useLocation.
  - Persist collapsed state under shark.desktop-sidebar.collapsed.
  - Default expanded when storage is missing or invalid.
  - Collapse and expand at approximately 200ms with restrained easing.
  - Use useReducedMotion to remove movement.
  - Animate sidebar width and workspace margin together.
  - Preserve account logout and role visibility.
  - Preserve mobile drawer, header, Escape handling, focus trap, and RouteTransition.

acceptance_criteria:
  - Desktop uses one aside, never two simultaneous desktop asides.
  - Expanded width is 240px and compact width is 64px.
  - Workspace offset matches the sidebar width.
  - Collapse/expand preference survives reload.
  - Active nested routes remain correct.
  - Admin and storekeeper navigation remain correct.
  - Mobile drawer remains separate.
  - Reduced motion removes movement.
  - Focused tests, full frontend tests, typecheck, lint, and build pass.
