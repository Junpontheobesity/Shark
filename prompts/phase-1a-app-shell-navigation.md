goal: Implement only the approved SHARK application shell and navigation redesign.

skills_and_design_docs_read:
  - AGENTS.md
  - docs/DESIGN.md sections 6 and 13
  - Approved revised SHARK visual specification
  - incremental-implementation
  - frontend-ui-engineering

existing_code_inspected:
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/src/index.css
  - frontend/src/components/ui/xevrion-loader-set.tsx

decisions_or_assumptions:
  - This checkpoint is limited to the application shell and navigation.
  - The desktop and mobile navigation use one navy visual language.
  - The desktop sidebar is 240px wide.
  - The header is 64px tall.
  - The work area remains on the existing light background.
  - Existing route destinations, route guards, authentication, logout, role rules, and route transitions remain unchanged.
  - No feature page, shared data component, login page, backend, or API contract is redesigned.

files_likely_to_change:
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx

implementation_requirements:
  - Restyle the desktop sidebar with the approved navy `#1E3A5F` primary token.
  - Set the desktop sidebar width to `w-60` (240px).
  - Keep the header at `h-16` (64px).
  - Keep the main workspace on `bg-background` with existing page padding.
  - Preserve the exact existing navigation labels and route destinations.
  - Preserve the existing grouped navigation sections:
    - Overview
    - Inventory
    - Purchasing
    - Reports
    - Administration
  - Preserve the existing admin-only Users route and storekeeper restrictions.
  - Use a white or near-white active navigation item with navy text and a navy/primary chevron treatment.
  - Use pale navy-appropriate text and low-opacity white hover states for inactive navigation items.
  - Restyle the existing mobile drawer using the same navy sidebar palette and active state.
  - Preserve the mobile overlay, close control, focus trapping, Escape handling, focus restoration, and body overflow behavior.
  - Preserve the existing logout pending state and route transition.
  - Make shell-related visual changes only.
  - Do not add dependencies or modify feature pages or shared data components.

visual_interpretation:
  - Navy `#1E3A5F` sidebar.
  - White active item with navy text.
  - `#CBD5E1`-compatible pale text for inactive items.
  - 44px navigation rows.
  - 6px navigation radii.
  - 240px desktop sidebar.
  - 64px header.
  - Light `#F8FAFC` workspace.
  - No gradients, glassmorphism, decorative animation, or oversized panels.

business_rules_that_apply:
  - Hiding Users for storekeepers is cosmetic; backend permissions remain authoritative.
  - Authentication and route guards are unchanged.
  - Logout and JWT behavior are unchanged.

security_requirements:
  - No token or credential handling changes.
  - No route guard or role-check changes.
  - No backend or API changes.

acceptance_criteria:
  - The desktop sidebar is navy and 240px wide.
  - The header is 64px tall.
  - The main workspace remains light.
  - Navigation groups and destinations remain unchanged.
  - Admin-only Users behavior remains unchanged.
  - The mobile drawer uses the same navy visual language.
  - The drawer preserves Escape, focus trap, focus restoration, and close behavior.
  - Existing logout and route-transition behavior remain intact.
  - No feature pages or shared data components are modified.
  - AppLayout tests pass.
  - Typecheck, lint, and build pass.

checks_to_run:
  - cd frontend && npm test -- --run src/layouts/AppLayout.test.tsx
  - cd frontend && npm run typecheck
  - cd frontend && npm run lint
  - cd frontend && npm run build

manual_test_steps:
  - Start the frontend and log in as an admin.
  - Open a protected page and confirm the 240px navy desktop sidebar.
  - Confirm the header is 64px tall and the workspace remains light.
  - Confirm all existing navigation sections and routes remain visible according to role.
  - Confirm the active item is clearly highlighted.
  - Log out and log in as a storekeeper.
  - Confirm Users is absent and existing routes remain available.
  - Resize to mobile and confirm the desktop sidebar disappears.
  - Open the drawer and confirm its navy styling and the existing close control.
  - Press Escape and confirm focus returns to the Menu button.
  - Navigate to an existing route and confirm the drawer closes and the route loads.
