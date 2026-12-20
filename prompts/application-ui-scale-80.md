# Global UI scale to 80%

## Goal

Scale the SHARK frontend to approximately 80% of its current UI size by changing only the root font size. Do not use CSS `zoom`, `transform: scale`, or any viewport-wide scaling workaround.

The requested change is:

- `html` / `:root` font size: `87.5%` -> `80%`
- Keep the existing colors, fonts, component structure, behavior, and responsive breakpoints.
- Keep the desktop sidebar width constants unchanged:
  - expanded: `14rem`
  - collapsed: `5rem`
- Keep the application content `marginLeft` synchronized with those constants.

## Skills and design docs read

- `AGENTS.md`
- `frontend-ui-engineering` skill
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/DESIGN.md`, sections "Structure: by feature" and "Layouts and guards"
- `prompts/application-ui-scale.md` (the earlier 87.5% scale prompt)

## Existing code inspected

- `frontend/src/index.css`
  - `:root` currently uses `font-size: 87.5%`.
  - The current root is 14px at the browser's 16px default.
- `frontend/src/layouts/sidebarSizing.ts`
  - Expanded width is `14rem`.
  - Collapsed width is `5rem`.
- `frontend/src/layouts/DesktopSidebar.tsx`
  - Uses `DESKTOP_SIDEBAR_WIDTHS` for the desktop sidebar width.
- `frontend/src/layouts/AppLayout.tsx`
  - Uses the same constants for the content `marginLeft`.
- `frontend/src/layouts/DesktopSidebar.test.tsx`
  - Sets the test root font size to `14px`.
  - Expects the expanded sidebar at `196px` and collapsed rail at `70px`.
- `frontend/src/layouts/AppLayout.test.tsx`
  - Sets the test root font size to `14px`.
  - Expects the sidebar width and content margin to be `196px` / `70px`.
- `frontend/src/test/setup.ts`
  - Defines the test `matchMedia` behavior.
- Fixed-pixel usage was searched across `frontend/src`.
  - Current candidates include `index.css`, shared table components, auth layout visual effects, the loader component, and test expectations.

## Decisions and assumptions

- The browser's default root size is 16px, so `80%` produces a 12.8px base.
- The requested change is global root sizing, not CSS zoom or transform scaling.
- Changing the root size automatically scales rem-based widths, heights, padding, gaps, and typography.
- `14rem` and `5rem` must remain unchanged. At the new 12.8px root:
  - expanded sidebar: `179.2px`
  - collapsed sidebar: `64px`
- The existing test setup must simulate the requested root size with `12.8px`, and test expectations must use `179.2px` and `64px`.
- Fixed pixel values are not automatically converted. First determine whether they are layout/typography values that become visibly inconsistent at the new scale.
- Preserve intentionally fixed values such as viewport minimum widths, table row/header dimensions that are documented as fixed, and visual-effect values unless the audit clearly shows a layout problem.

## Files likely to change

- `frontend/src/index.css`
- `frontend/src/layouts/DesktopSidebar.test.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`

Other files may change only if the fixed-pixel audit identifies a clearly incorrect value that must be converted to `rem`.

Do not change:

- `frontend/src/layouts/sidebarSizing.ts`
- `frontend/src/layouts/DesktopSidebar.tsx`
- `frontend/src/layouts/AppLayout.tsx`

unless the audit shows a real mismatch caused by this request.

## Implementation requirements

### 1. Change the root font size

- In `frontend/src/index.css`, change `:root` from `font-size: 87.5%` to `font-size: 80%`.
- Do not add CSS zoom, transform scaling, or JavaScript scaling.
- Keep the existing font family, color tokens, rendering settings, and other root declarations unchanged.

### 2. Keep sidebar width and content offset aligned

- Do not change `DESKTOP_SIDEBAR_WIDTHS`.
- Confirm `DesktopSidebar.tsx` and `AppLayout.tsx` still consume the same constants.
- Confirm the expanded sidebar and content `marginLeft` both resolve to `179.2px` at 12.8px root.
- Confirm the collapsed sidebar and content `marginLeft` both resolve to `64px`.
- Do not change mobile drawer behavior or width.

### 3. Update focused tests

- In `DesktopSidebar.test.tsx`, set the test root font size to `12.8px`.
- In `AppLayout.test.tsx`, set the test root font size to `12.8px`.
- Update focused width/margin expectations:
  - expanded: `179.2px`
  - collapsed: `64px`
- Keep the existing behavior assertions for routes, active states, hover/focus behavior, collapse/expand, persisted preference, and mobile drawer.

### 4. Audit fixed pixel sizes

Search `frontend/src` for pixel values in `.css`, `.ts`, and `.tsx`.

For each candidate, decide whether it:

- intentionally remains fixed and is not a problem, or
- is a layout/typography value that now looks visibly out of proportion next to rem-based elements.

Only convert a pixel value to `rem` when it clearly looks off after the root change. Do not convert values merely because they contain `px`.

Pay particular attention to:

- fixed widths and heights
- icon sizes
- borders and radii
- breakpoints
- text sizes
- table header and row heights
- modal/dialog dimensions
- sidebar labels and navigation
- loader visuals

Report the exact file, current value, proposed `rem` value, and reason for every conversion.

Do not convert:

- visual-effect values where pixel units are part of the effect and no layout inconsistency is visible
- intentional 40px/48px table dimensions documented by the frontend plan
- the 320px minimum viewport width
- browser/viewport breakpoints that are already expressed in rem or are intentionally fixed

### 5. Check readability and text sizes

At the 80% root:

- Base body text is 12.8px.
- Find any text utility or arbitrary font size that resolves below 12px.
- Flag every such value with its file, class/value, and rendered pixel size.
- Do not silently change text below 12px unless the audit clearly shows it is a readability problem.
- Keep existing typography style and hierarchy.

### 6. Check layout integrity

At 320px, 768px, 1024px, and 1440px viewport widths:

- Confirm sidebar labels do not wrap or clip.
- Confirm the desktop sidebar and content offset do not overlap or leave an empty gap.
- Confirm tables do not unexpectedly wrap or clip.
- Confirm modals/dialogs remain inside the viewport.
- Confirm the mobile drawer opens/closes, fits, and keeps the close control accessible.
- Confirm no horizontal or vertical overflow appears because of the smaller root size.
- Confirm active and hover states continue to work.

## Business rules that apply

- No stock, purchasing, catalog, dashboard, or API business rules are affected.
- Navigation role filtering and backend-enforced permissions remain unchanged.

## Security requirements

- No auth tokens, credentials, routes, API calls, or permission checks change.

## Acceptance criteria

- `frontend/src/index.css` has `font-size: 80%` on `:root`.
- No CSS zoom or transform scaling is added.
- Rem-based UI is 80% of its previous root-scaled size.
- `14rem` and `5rem` sidebar constants remain unchanged.
- Desktop sidebar and content margin stay synchronized.
- At 12.8px root:
  - expanded sidebar is `179.2px`
  - collapsed sidebar is `64px`
- Focused sidebar/layout tests pass with the new root size.
- Fixed-pixel candidates are listed with a clear keep/change decision.
- Only clearly incorrect fixed-pixel values are converted.
- Text below 12px is flagged with exact file and rendered size.
- Sidebar labels, tables, and dialogs do not wrap, clip, or overlap.
- Mobile drawer behavior remains intact.
- Existing colors, fonts, and overall style remain unchanged.

## Checks to run

Run from the repository root:

```powershell
cd frontend
npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx
npm run typecheck
npm run lint
npm run build

cd ../backend
python manage.py check
```

If the focused tests fail because of unrelated existing behavior, report the exact failure rather than changing unrelated code.

## Exact manual test steps

1. Start the Django dev server and frontend dev server.
2. Watch both terminals for errors.
3. Log in as an admin.
4. Open `/dashboard` at desktop width.
5. Confirm the expanded sidebar width is about `179px` and the main content starts immediately at the sidebar edge.
6. Collapse the sidebar and confirm the rail is about `64px`, with no gap or overlap at the content edge.
7. Expand/collapse repeatedly and confirm labels, icons, active state, toggle, logo, account menu, and logout remain usable.
8. Open `/products` and verify the table does not wrap or clip unexpectedly.
9. Open a dialog/modal and verify it fits in the viewport.
10. Reduce the viewport to 320px and 375px:
    - open the mobile navigation drawer
    - verify labels and close control fit
    - close it with the button and Escape
11. At 768px, verify the desktop/mobile breakpoint behavior is correct.
12. Check the page at 1024px and 1440px for overlap or empty gaps.
13. Confirm body text remains readable at 12.8px and report any text that resolves below 12px.

## Final report required

At completion, report:

- Exact files and values changed.
- The fixed-pixel audit results.
- Which fixed-pixel values were converted and why.
- Which fixed-pixel values were intentionally left unchanged and why.
- Every text size that resolves below 12px.
- Sidebar width and content margin verification.
- Exact command output for tests, typecheck, lint, build, and Django check.
- Manual test results, including viewport sizes and any remaining issue.
