# Implementation Prompt: Global UI Scale to 75%

## Goal

Reduce the SHARK application's overall rem-based UI size from 80% to 75% so
screens are more compact and closer to the supplied dashboard reference. Keep
the app's existing layout system, colors, typography family, business behavior,
and responsive breakpoints intact.

## Skills and approved design docs read

- `ui-ux-pro-max` — applied the focused UX guidance to preserve text contrast
  and number readability; the local search did not return a verified compact
  dashboard sizing recommendation.
- `superpowers:brainstorming` — compared dashboard-only sizing, global root
  scaling, and CSS zoom/transform; the user selected global root scaling.
- `superpowers:writing-plans` — created the approved small-change plan.
- `superpowers:executing-plans` — selected Native execution.
- `AGENTS.md`
- `docs/DESIGN.md`, sections "Structure: by feature", "Layouts and guards", and
  "Dashboard and analytics"
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/superpowers/specs/2026-12-20-global-ui-scale-75-design.md`
- `docs/superpowers/plans/2026-12-20-global-ui-scale-75.md`
- `prompts/application-ui-scale-80.md` (existing 80% scale guidance)

## Existing code inspected

- `frontend/src/index.css`: `:root` currently uses `font-size: 80%`.
- `frontend/src/layouts/sidebarSizing.ts`: shared expanded/collapsed widths are
  `14rem` and `5rem`.
- `frontend/src/layouts/DesktopSidebar.tsx` and
  `frontend/src/layouts/AppLayout.tsx`: both use the same sidebar width
  constants, including the content offset.
- `frontend/src/layouts/DesktopSidebar.test.tsx` and
  `frontend/src/layouts/AppLayout.test.tsx`: currently simulate a 12.8px root
  and expect 179.2px expanded / 64px collapsed dimensions.
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`,
  `DashboardWidget.tsx`, `KpiCard.tsx`, and `dashboardTheme.css`: dashboard
  composition and local visuals; preserve existing user changes.
- `frontend/package.json`: frontend check commands and Vitest test runner.

The worktree already contains unrelated uncommitted frontend and dashboard
changes. Preserve them; do not revert, overwrite, or fold them into this task.

## Decisions and assumptions

- The user selected app-wide scaling and approved a 75% root size.
- At the browser's 16px default, 75% means a 12px root.
- Root scaling reduces rem-based dimensions by 6.25% from the current 80%
  setting. It also scales rem-based text: `text-sm` is about 10.5px and
  `text-xs` about 9px at a 12px root.
- Keep the existing 14rem/5rem sidebar constants. At 12px they resolve to
  168px/60px; the content margin must continue to use those same constants.
- Keep fixed-pixel values unless the audit demonstrates a concrete mismatch.
  Report text below 12px; do not silently apply a global typography floor.
- Keep the application shell, dashboard composition, charts, cards, and routes
  structurally unchanged.

## Files likely to change

- `frontend/src/index.css`
- `frontend/src/layouts/DesktopSidebar.test.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`
- Other directly related files only if the fixed-pixel audit proves a necessary
  layout correction.

Do not change `frontend/src/layouts/sidebarSizing.ts`,
`frontend/src/layouts/DesktopSidebar.tsx`, or
`frontend/src/layouts/AppLayout.tsx` unless verification finds a real mismatch.

## Visual interpretation and responsive expectations

- This is a global density change, not a new dashboard design.
- Keep Inter, existing colors, borders, hierarchy, and component structure.
- Rem-based sizes should become proportionally smaller; do not use CSS `zoom`,
  `transform: scale`, or JavaScript scaling.
- The sidebar and content should remain edge-aligned when expanded and collapsed.
- At 320px and 375px, the mobile drawer and its close control must remain usable;
  no page-level horizontal overflow is acceptable.
- Check tables, dialogs, labels, and charts at 768px, 1024px, and 1440px for
  clipping, overlap, or unintentional wrapping.
- Report every text size below 12px at the new root and preserve it unless
  verification demonstrates a clear readability failure.

## Implementation requirements

1. Change only the `:root` font size from `80%` to `75%` in
   `frontend/src/index.css`; preserve all other declarations.
2. In both layout test files, simulate a 12px root.
3. Update layout assertions to 168px expanded width/content margin and 60px
   collapsed width/content margin.
4. Keep `DESKTOP_SIDEBAR_WIDTHS` unchanged and confirm both sidebar and content
   offset still consume it.
5. Audit fixed-pixel dimensions and explicit font sizes in `frontend/src`.
   Convert only a demonstrated layout/typography mismatch, report exact prior
   and new values plus rationale, and add/update a focused test if behavior
   changes.
6. Preserve role filtering, navigation, authentication, logout, drawer
   interactions, dashboard data, and all uncommitted changes outside this task.

## Business rules

- No stock, purchasing, catalog, dashboard-data, or API business rule changes.
- Dashboard data remains sourced from the API; do not add frontend calculations.
- Admin/storekeeper navigation and action visibility remain unchanged.
- Backend permission enforcement remains authoritative.

## Security requirements

- No authentication/token handling, routes, API calls, permissions, CORS, or
  secrets change.
- Do not add dependencies, environment variables, or browser data storage.

## Acceptance criteria

- `frontend/src/index.css` uses 75% for the root font size; no zoom or transform
  workaround is introduced.
- Rem-based UI scales proportionally from the existing 80% baseline.
- Sidebar widths and matching content offsets are 168px/60px at a 12px root.
- Focused layout tests pass with the new test root and expected dimensions.
- Fixed-pixel values have documented keep/change decisions.
- Every text size below 12px is identified and reported.
- No clipping, overlap, broken drawer behavior, or page-level horizontal
  overflow is introduced at 320px, 375px, 768px, 1024px, and 1440px.
- Existing uncommitted dashboard and shared-component changes are preserved.

## Checks to run

From `frontend`:

```powershell
npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx
npm run typecheck
npm run lint
npm run build
```

From `backend`:

```powershell
python manage.py check
```

## Exact manual test steps

1. Start Django with `Set-Location backend; python manage.py runserver` and the
   frontend with `Set-Location frontend; npm run dev`.
2. Watch both terminals for errors.
3. Log in as Admin and open `/dashboard`; verify the page remains compact with
   no clipped chart labels or page-level horizontal scrolling.
4. Open `/products` and `/stock/history`; verify table content and controls
   remain usable.
5. Open an existing dialog and confirm it stays within the viewport.
6. At desktop width, compare expanded and collapsed sidebar edges with the main
   content; verify 168px/60px sizing and no gap or overlap.
7. At 320px and 375px, open the mobile drawer, verify links and close control
   fit, then close it with its button and Escape.
8. Check 768px, 1024px, and 1440px for breakpoint behavior, clipping, and
   horizontal overflow.
9. Record the fixed-pixel audit and all text sizes below 12px; do not claim
   authenticated browser checks if login is unavailable.
