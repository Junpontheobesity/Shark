---
goal: Centralize SHARK navigation configuration and route-to-group mapping for the two-panel navigation redesign.

skills_and_design_docs_read:
  - AGENTS.md
  - docs/DESIGN.md frontend architecture and layouts
  - phase A navigation clarification
  - incremental-implementation

existing_code_inspected:
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/src/app/router.tsx
  - frontend/src/features/auth/context.tsx
  - frontend/src/types/auth.ts

decisions_or_assumptions:
  - Phase A adds configuration and focused tests only.
  - AppLayout continues using its existing single-sidebar presentation.
  - Phase B will add the icon rail and expanded 224px panel.
  - No CSS shell animation or RouteTransition change is included.
  - The desktop rail and panel widths remain a future Phase B decision.

files_likely_to_change:
  - frontend/src/layouts/navigationConfig.ts
  - frontend/src/layouts/navigationConfig.test.ts
  - frontend/src/layouts/AppLayout.tsx

implementation_requirements:
  - Centralize navigation groups and route destinations.
  - Preserve existing labels and destinations.
  - Map nested routes to their parent navigation group.
  - Preserve admin-only Users filtering.
  - Preserve storekeeper access to existing shared routes.
  - AppLayout consumes the centralized configuration without changing authentication or logout behavior.
  - Do not change route guards or backend/API code.
  - Do not add dependencies or animation logic.

route_mappings:
  - /dashboard: overview
  - /products and /products/*: inventory
  - /categories: inventory
  - /suppliers: inventory
  - /stock/history and /stock/documents/*: inventory
  - /purchase-orders and /purchase-orders/*: purchasing
  - /stock/issue: purchasing
  - /reports: reports
  - /users: administration

acceptance_criteria:
  - Every existing route resolves to the correct group.
  - Direct and nested routes resolve consistently.
  - Users is excluded for storekeepers and included for admins.
  - Existing navigation labels and destinations remain unchanged.
  - Existing AppLayout tests pass.
  - No feature page, backend, route guard, or RouteTransition behavior is changed.

checks_to_run:
  - cd frontend && npm test -- --run src/layouts/navigationConfig.test.ts src/layouts/AppLayout.test.tsx
  - cd frontend && npm run typecheck
  - cd frontend && npm run lint
  - cd frontend && npm run build
