# App-wide Freight Manifest Theme

## Goal

Apply the approved SHARK Freight Manifest color direction consistently across the frontend: deep navy identity, warm-paper workspace, light warm panels, and distinct semantic stock states. Keep this a visual-only change.

## Skills and design documents read

- `ui-ux-pro-max` — inventory dashboard palette search and contrast calculations.
- `AGENTS.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`

Phase 3D was reviewed and explicitly approved by the user on 2026-12-20. This theme work is proposed as the next focused frontend checkpoint before Phase 4A; do not mark it active until this prompt is approved.

## Existing code inspected

- `frontend/src/index.css` — shared Tailwind theme tokens.
- `frontend/src/features/dashboard/dashboardTheme.css` — current Freight Manifest dashboard palette.
- `frontend/src/layouts/AppLayout.tsx` and `frontend/src/layouts/DesktopSidebar.tsx` — shell, navigation, and surface token usage.
- Frontend search results for shared surface classes and theme token references; hard-coded white surfaces occur across multiple feature and shared-component files.
- `frontend/package.json` — available typecheck, lint, build, and test commands.

## Decisions and assumptions

- Scope is the app-wide visual theme, not only the dashboard, based on the user's approval to use the selected palette.
- Apply these base colors:
  - Primary / ink: `#172A46`
  - Primary hover: `#101F35`
  - Workspace canvas: `#F4F1E8`
  - Main surface: `#FFFDF8`
  - Muted text: `#475569`
  - Subtle divider: `#D8D3C7`
  - Strong control boundary: `#8F897C`
- Keep green, amber, and red reserved for positive, warning, and critical inventory states; do not use green as a competing brand/action color.
- Keep Inter, existing typography scale, radius, spacing, layout, and motion unchanged.
- Preserve white logo marks and inverse-content treatments where white is intentional. Replace hard-coded white only when it represents a content surface that should follow the shared surface token.
- Use semantic shared tokens rather than adding another screen-specific palette. Keep the dashboard's appearance consistent by mapping its palette to those tokens.
- The palette's calculated text contrast is 12.77:1 for primary text on canvas and 14.42:1 for white text on primary actions. The selected critical, warning, and positive text colors measure at least 4.5:1 on the warm canvas. Use the darker strong boundary for controls; retain the lighter rule for non-interactive separators.

## Files likely to change

- `frontend/src/index.css`
- `frontend/src/features/dashboard/dashboardTheme.css`
- Shared shell, UI, and feature files only where hard-coded colors represent app surfaces or conflict with semantic theme tokens; preserve intentional white/inverse treatments.
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` and `docs/IMPLEMENTATION-PROGRESS.md` to record the approved theme checkpoint and its review status.

Do not edit unrelated files or reformat unrelated code.

## Implementation requirements

- Change the shared light-theme tokens to the approved navy/warm-paper palette.
- Keep all text, borders, focus rings, and button labels legible against their surfaces; preserve visible keyboard focus.
- Use the warm panel token for cards, dialogs, popovers, inputs, and other content surfaces where white is currently a surface color.
- Ensure input and other meaningful control boundaries meet at least 3:1 contrast against adjacent surfaces; use `#8F897C` for strong boundaries as needed. Subtle separators may use `#D8D3C7`.
- Keep success, warning, and critical meanings and behavior intact; verify their text contrast on both canvas and panel.
- Align the dashboard theme with the shared tokens without changing its chart-first layout or dashboard behavior.
- Do not change business logic, API calls, roles, routes, authentication, browser storage, or dependencies.
- Update the frontend implementation plan/progress tracker only after the prompt is approved; mark the checkpoint active at start and complete only after review and user approval.

## Business rules

No inventory or purchasing business rules are changed. This is presentation-only work. The frontend remains a display layer; do not add or alter stock calculations, role decisions, or API behavior.

## Security and permissions

- No backend, API, authentication, authorization, or role behavior changes.
- Preserve existing admin/storekeeper route and action behavior exactly.

## Acceptance criteria

- The application shell, dashboard, content surfaces, forms, tables, dialogs, and popovers read as one warm-paper/navy theme.
- Status colors remain reserved for their existing semantic roles.
- All normal text remains at least 4.5:1 against its actual surfaces; meaningful control boundaries and focus indicators remain clearly visible.
- Layout, typography, spacing, motion, responsive behavior, and application behavior are unchanged.
- Existing white branding and intentional inverse controls remain white.
- No new dependencies are added.

## Checks to run

- `npm run typecheck` from `frontend/`
- `npm run lint` from `frontend/`
- Focused frontend tests for any changed components, followed by `npm test -- --run` if the change affects shared visual components broadly.
- `npm run build` from `frontend/`
- `python manage.py check` from `backend/` (no backend changes expected).

## Manual test steps

1. Start the Django and frontend development servers and watch both terminals for errors.
2. Log in as Admin; inspect the dashboard, a catalog list, a form/dialog, and the navigation shell. Confirm warm canvas, light panels, navy actions, and clear stock-status colors.
3. Log in as Storekeeper; inspect the same common shell and read-only pages. Confirm role visibility and behavior are unchanged.
4. Repeat at 320px, 375px, 768px, 1024px, and 1440px widths. Check that responsive layouts do not change and no surface becomes clipped or unreadable.
5. Use keyboard navigation through the shell, inputs, dialogs, and action buttons. Confirm visible focus and legible hover, disabled, warning, success, and critical states.
