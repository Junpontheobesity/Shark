# Application UI Scale Design

## Intent

Make the application feel close to 85% browser zoom while keeping the existing
SHARK layout, colors, icons, and behavior. The root font size will be 87.5% so
rem-based Tailwind sizing scales consistently without CSS zoom or transforms.

## Goals and non-goals

- Scale the whole rem-based UI down globally.
- Make desktop sidebar and workspace widths use the same rem-based values.
- Use one shared icon size in both collapsed and expanded desktop navigation.
- Keep collapsed navigation buttons within the rail's content width and preserve
  the 1px border / horizontal-padding box math.
- Keep the mobile drawer's structure and interactions unchanged, then verify its
  resulting size and fit.
- Do not change colors, icon choices, routes, role filtering, or layout structure.
- Do not rewrite unrelated components or migrate hardcoded pixel values outside
  the sidebar and app shell.

## Approaches

1. **Root rem scaling with focused shell conversions (selected):** set
   `:root` font-size to `87.5%`, convert sidebar/shell fixed dimensions to
   rem-based Tailwind utilities or rem values, and retain the current UI
   structure. This matches the requested 85%-zoom feel while preserving Motion
   layout behavior.
2. **CSS `zoom` or transform scaling (rejected):** can scale a viewport but is
   explicitly disallowed and risks inconsistent Firefox behavior and broken
   Motion layout animations.
3. **Per-component resizing across the entire frontend (rejected):** duplicates
   the global scale and expands scope; rem-based Tailwind utilities already
   scale throughout the UI.

## Existing state and constraints

- `frontend/src/index.css` has no root font-size override.
- Tailwind sizing utilities are rem-based; the sidebar also contains arbitrary
  pixel text/offset values and Motion widths expressed as numeric CSS pixels.
- The desktop sidebar is currently 240px expanded and 80px collapsed, and the
  app workspace uses matching numeric margins.
- The desktop nav's collapsed icon is `size-5` while the expanded icon is
  `size-4`. Collapsed buttons use `h-14` and `w-full` with `px-3` nav padding.
- `docs/DESIGN.md` specifies a responsive app shell with a sidebar that becomes
  a mobile drawer on small screens. Its colors and structure remain unchanged.
- Existing worktree edits to the sidebar and its tests are present and must be
  preserved while integrating this change.

## Design and implementation calls

- Set root font-size to `87.5%` (14px when the browser default is 16px).
- Use `15rem` expanded and `5rem` collapsed desktop widths, shared with the
  matching `AppLayout` workspace offsets. At the new root size these resolve to
  210px and 70px.
- Use one `size-4.5` class constant for collapsed and expanded nav icons. It is
  18px at a 16px root and scales to about 15.75px with the global setting.
- Use `h-13` and `w-full` for collapsed nav buttons. The height resolves to
  about 45.5px at the new root size. Keep `px-3`; with the rail border, this
  leaves the button within the rail's content width without a fixed-width
  overflow.
- Convert shell arbitrary pixel text sizes and tooltip gap to rem-based values.
  Express the 768px responsive breakpoint as `48rem` to match Tailwind `md`;
  this preserves the viewport threshold because media-query rems use the
  initial font size. Radix Popover's numeric `sideOffset` API is pixel-only;
  adjust its value from 8 to 7 to match the root scale.
- Keep the drawer and mobile header markup and styles intact. Their Tailwind
  rem dimensions scale globally; retain the `85vw` drawer cap.
- Add focused tests for matching sidebar/workspace sizing, shared nav icon
  sizing, collapsed button width/height classes, and the unchanged mobile drawer.

## Verification

- Run focused `DesktopSidebar` and `AppLayout` tests.
- Run frontend typecheck, lint, and build.
- Run backend `python manage.py check` as the repository workflow requires.
- Inspect the desktop expanded/collapsed states and mobile drawer in the browser,
  checking fit and the collapsed rail's inner box math.
- Report the exact changed files/lines and show the final diff.
