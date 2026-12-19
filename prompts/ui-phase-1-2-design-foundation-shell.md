---
goal: Implement the SHARK Phase 1 design foundation and Phase 2 application shell
skills_and_design_docs_read:
  - AGENTS.md
  - docs/DESIGN.md sections 1, 7, 11
  - Completed UI/UX Pro Max audit and approved Phase 1/Phase 2 recommendations
  - ui-ux-pro-max
  - frontend-ui-engineering
  - incremental-implementation
existing_code_inspected:
  - frontend/package.json
  - frontend/vite.config.ts
  - frontend/src/index.css
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/src/components/ui/button.tsx
  - frontend/src/components/ui/input.tsx
  - frontend/src/components/ui/badge.tsx
  - frontend/src/components/ui/table.tsx
  - frontend/src/components/StatusBadge.tsx
  - frontend/src/components/DataTable.tsx
decisions_or_assumptions:
  - Tailwind CSS 4 is used through the Tailwind Vite plugin. Semantic tokens will be declared in src/index.css using Tailwind 4 @theme variables and root CSS custom properties.
  - The existing shadcn-style primitives and route structure remain unchanged.
  - Inter is loaded through the Google Fonts stylesheet with local/system sans-serif fallbacks. No new package dependency is required.
  - Navigation route labels and role filtering remain unchanged. The desktop sidebar and mobile drawer gain visual grouping and icons only.
  - Feature pages are not redesigned in this phase.
  - No backend, API, route, authentication, or permission logic changes are allowed.
  - The worktree already contains unrelated frontend modifications. Only files directly needed for Phase 1 and Phase 2 should be changed.
files_likely_to_change:
  - frontend/src/index.css
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/src/components/ui/button.tsx
  - frontend/src/components/ui/input.tsx
  - frontend/src/components/ui/badge.tsx
implementation_requirements:
  - Add semantic CSS design tokens for primary, primary hover, background, surface, border, primary text, secondary text, success, warning, destructive, information, and focus ring.
  - Add Inter as the application font with a suitable sans-serif fallback.
  - Preserve the Tailwind 4 4px-based spacing scale.
  - Standardize radius and focus styles. Use a 6px control radius and a visible 2px focus ring with 2px offset.
  - Update shared button, input, and badge primitives to use semantic navy and status tokens where practical without changing component APIs.
  - Ensure existing slate utilities in feature pages continue to render while new shell and foundation styles are introduced.
  - Improve AppLayout desktop sidebar appearance with the SHARK brand, a structured 240px shell, grouped navigation sections, icons aligned beside labels, and a clear navy active state.
  - Group navigation as Overview, Inventory, Purchasing, Reports, and Administration.
  - Keep every existing route and role check unchanged.
  - Improve the header layout with consistent height, spacing, readable role/user text, and existing logout behavior.
  - Improve the mobile drawer with a consistent close control, grouped navigation, focus trap, Escape handling, focus restoration, and backdrop behavior.
  - Preserve the existing 350ms route transition and prefers-reduced-motion support.
  - Use no gradients, glassmorphism, oversized cards, or decorative animation.
visual_interpretation:
  - Style: compact, minimal, data-dense enterprise UI.
  - Palette: navy primary #1E3A5F and hover #172E4B, background #F8FAFC, surface #FFFFFF, border #E2E8F0, primary text #0F172A, secondary text #475569.
  - Typography: Inter; 24px semibold page titles, 14px body text, 12–13px supporting text.
  - Spacing: 4px base scale with 16px mobile page padding and 24px desktop page padding.
  - Radius: 6px for controls and panels.
  - Navigation: icon plus label, 44px targets, compact 8px vertical spacing, navy active background or text treatment with a visible active indicator.
  - Header: 64px tall; white surface; bottom border.
  - Mobile: 272px drawer or max 85vw, grouped links, visible close control, backdrop scrim.
  - Pixel-perfect expectation: preserve existing content density and no layout shift in route transitions.
business_rules_that_apply:
  - Purchase order and stock adjustment UI permissions remain unchanged.
  - Storekeepers remain read-only on categories, products, and suppliers.
  - Storekeepers can see receive stock, issue stock, history, and reports according to existing routes.
  - The frontend only hides Users/other cosmetic actions; the backend remains the authority.
  - No backend functionality or API contract is touched.
security_requirements:
  - Preserve existing JWT and auth context behavior.
  - Do not log out, expose tokens, or alter route guards.
  - Preserve role checks for Users and admin-only controls.
acceptance_criteria:
  - Semantic tokens are present and reusable in CSS/Tailwind.
  - Primary controls and active navigation use navy rather than near-black.
  - Shared button, input, and badge primitives visibly use the new foundation without breaking existing tests or APIs.
  - Desktop navigation is grouped and remains role aware.
  - Mobile drawer opens, closes, traps focus, closes on Escape, restores focus, and supports reduced motion.
  - Routes and existing navigation behavior are unchanged.
  - No backend files, API contracts, routes, or feature pages are changed.
  - Existing AppLayout tests pass and focused tests cover the new shell structure where practical.
  - Typecheck, lint, relevant frontend tests, and build complete successfully.
checks_to_run:
  - cd frontend && npm run typecheck
  - cd frontend && npm run lint
  - cd frontend && npm test -- --run src/layouts/AppLayout.test.tsx
  - cd frontend && npm run build
  - cd frontend && npm test -- --run
manual_test_steps:
  - Start the frontend and log in as an admin.
  - Open the dashboard and confirm a white header, navy active navigation, grouped sidebar sections, and consistent 64px header height.
  - Verify Overview, Inventory, Purchasing, Reports, and Administration groups appear correctly.
  - Open a non-administration route and confirm the active item is clearly highlighted.
  - Confirm Users appears only for the admin role.
  - Log out and log in as a storekeeper.
  - Confirm Users is absent and existing catalog, purchasing, issue, history, and report routes remain available.
  - Resize to 375px and confirm the mobile Menu control appears and the desktop sidebar disappears.
  - Open the mobile drawer, tab through controls, press Escape, and confirm focus returns to Menu.
  - Click a navigation item and confirm the drawer closes and the route loads.
  - Enable reduced motion in the browser and confirm route and shell motion is disabled or non-disruptive.
