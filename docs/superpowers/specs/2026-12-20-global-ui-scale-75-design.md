# Global UI Scale — 75%

## Intent

Reduce the overall SHARK interface size to better match the supplied dashboard
reference. This is an app-wide density adjustment, not a dashboard-only redesign.

## Goals

- Change the global root font size from 80% to 75%.
- Let existing rem-based typography, spacing, and sizing scale proportionally.
- Keep shared sidebar-width constants and layout offsets synchronized.
- Preserve existing colors, typography family, component behavior, breakpoints,
  dashboard composition, and responsive interactions.
- Audit fixed-pixel values and identify text that renders below 12px.

## Non-goals and anti-goals

- Do not redesign individual screens or alter dashboard composition.
- Do not use CSS `zoom`, `transform: scale`, or JavaScript scaling.
- Do not blanket-convert fixed-pixel values or silently change typography to
  compensate for the selected global scale.
- Do not change API, authentication, permissions, business rules, or dependencies.
- Do not overwrite or revert unrelated uncommitted work.

## Approaches considered

1. **Dashboard-only compacting:** adjust dashboard cards, charts, and spacing
   while leaving the global scale at 80%. This limits side effects but does not
   satisfy the user's selected whole-app scope.
2. **Global root scale at 75% (selected):** reduce rem-based UI consistently
   across routes using the existing root-size mechanism. This matches the
   requested scope; it also scales text and rem-based shell dimensions.
3. **CSS zoom or transform:** rejected because it scales rendering outside the
   app's sizing system and can break layout, focus, and responsive behavior.

## Constraints and implementation decisions

- `frontend/src/index.css` currently sets `:root` to 80%; change it to 75%.
- Keep `DESKTOP_SIDEBAR_WIDTHS` (`14rem` expanded, `5rem` collapsed) unchanged.
  At a 16px browser default, their expected values become 168px and 60px.
- `AppLayout` must continue to derive its content offset from the same constants.
- Update focused sidebar/layout test setup and expected dimensions to match the
  12px root used for 75%.
- Inspect fixed-pixel sizes for inconsistencies caused by the new scale. Convert
  only values that are clearly layout or typography mismatches; document each
  conversion and rationale.
- Report all text utilities or explicit values that render below 12px. Preserve
  the proportional scale unless review identifies a clear readability failure.
- Existing dirty changes in dashboard, shell, shared components, and progress
  tracking are user work: inspect and preserve them when touching related files.

## Files likely to change

- `frontend/src/index.css`
- `frontend/src/layouts/DesktopSidebar.test.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`
- Additional directly related files only if the fixed-pixel/layout audit proves
  a necessary correction.

## Acceptance criteria

- The root is 75%; no zoom or transform-based page scaling is introduced.
- Rem-based UI scales from the existing 80% baseline; global colors, font family,
  behavior, and breakpoints remain unchanged.
- Expanded/collapsed sidebar widths and matching content offsets resolve to
  168px/60px at a 12px root.
- Focused layout tests assert the new root and dimensions.
- Fixed-pixel values are either preserved with a reason or changed with a
  documented value and reason.
- Every text size below 12px is reported; no broad typography conversion occurs.
- No page-level overflow, overlap, clipping, or broken mobile drawer behavior is
  introduced at 320px, 375px, 768px, 1024px, and 1440px.
- Existing uncommitted work unrelated to this scale adjustment remains intact.

## Checks and manual review

- Focused `DesktopSidebar` and `AppLayout` tests.
- Frontend typecheck, lint, and build.
- Backend `python manage.py check`.
- Review sidebar/content alignment, tables, dialogs, mobile drawer, and text
  legibility at 320px, 375px, 768px, 1024px, and 1440px.
- Watch both the Django and frontend terminals for errors.
