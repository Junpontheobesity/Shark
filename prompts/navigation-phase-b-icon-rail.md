---
goal: Add a reusable 64px animated desktop icon rail for SHARK using Motion for React.

skills_and_design_docs_read:
  - AGENTS.md
  - docs/DESIGN.md frontend layouts and reusable components
  - completed navigationConfig.ts and navigationConfig.test.ts
  - incremental-implementation
  - animate

existing_code_inspected:
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/src/layouts/navigationConfig.ts
  - frontend/src/layouts/navigationConfig.test.ts
  - frontend/package.json
  - frontend/package-lock.json

decisions_or_assumptions:
  - Phase B adds only the desktop icon rail.
  - The existing 240px desktop navigation remains mounted for now so no existing route is lost.
  - The rail and existing sidebar coexist temporarily until Phase C replaces the sidebar with the 224px navigation panel.
  - The rail reserve 64px of desktop width; AppLayout offsets the workspace for 304px temporarily.
  - Phase B does not modify the mobile drawer or RouteTransition.
  - Profile trigger is visual and opens no new profile functionality.

files_likely_to_change:
  - frontend/src/layouts/NavigationRail.tsx
  - frontend/src/layouts/NavigationRail.test.tsx
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/package.json
  - frontend/package-lock.json

implementation_requirements:
  - Install the motion package in frontend dependencies.
  - Import components from motion/react.
  - NavigationRail is fixed, 64px wide, with navy background #1E3A5F.
  - It contains the SHARK identity mark.
  - It renders role-filtered navigation groups from navigationConfig.
  - Active group is derived from useLocation and getNavigationGroupForPath.
  - NavigationRail uses layoutId for an active indicator.
  - Active indicator duration is 180ms with a restrained ease-out curve.
  - Tooltips appear on hover and keyboard focus.
  - Tooltips use 150ms opacity and slight 2–4px movement.
  - Profile trigger is fixed at the bottom and exposes name, role, and a logout action.
  - Profile trigger must preserve existing logout behavior.
  - Use CSS transitions for hover, border, and focus states.
  - Respect prefers-reduced-motion through useReducedMotion.
  - Do not animate table rows or feature-page content.
  - Do not modify RouteTransition.

acceptance_criteria:
  - Desktop rail is exactly 64px wide.
  - Rail has navy background.
  - Active rail icon matches direct and nested routes.
  - Administration is absent for storekeepers.
  - Tooltips are visible on hover and keyboard focus.
  - Active indicator layoutId animates at 180ms.
  - Reduced-motion mode disables movement and keeps immediate state feedback.
  - Existing navigation links remain usable.
  - Existing mobile drawer remains unchanged.
  - Existing logout behavior remains intact.
  - No backend or API changes.
