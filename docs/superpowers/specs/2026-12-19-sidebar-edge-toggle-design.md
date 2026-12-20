# Desktop Sidebar Edge Toggle Design

## Intent

Move the desktop sidebar collapse/expand control from the header to a compact
tab on the sidebar's right edge. The tab should be easy to reach without
crowding the centered brand.

## Goals and non-goals

- Add a round, bordered, white 24px edge button around 24px from the top of the
  desktop aside.
- Keep the control above main content, preserve overflow-visible behavior, and
  keep it outside motion layout/layoutId elements.
- Center the header logo after removing the old control.
- Preserve the toggle handler, persisted preference, navigation, colors, and
  icons.
- Do not alter the mobile drawer or introduce another state/control layer.

## Constraints

- `DesktopSidebar` is the fixed desktop aside and already has `overflow-visible`
  and `hidden md:flex`.
- `AppLayout` owns the existing collapse state and localStorage persistence.
- The mobile drawer is rendered separately in `AppLayout`.
- The existing desktop sidebar widths and navigation behavior are out of scope.

## Approaches

1. **Direct aside child (recommended):** place an absolutely positioned button
   directly under the motion aside, as a sibling of the header and navigation.
   This keeps it aligned to the changing right edge without placing it in the
   header or a motion layout/layoutId element.
2. **Header-positioned control:** position the button inside the header. This
   still couples the control to header layout and does not satisfy the
   requirement to move it outside the header.
3. **AppLayout overlay:** render and position a separate control from
   `AppLayout`. This adds unnecessary cross-component positioning and risks
   affecting mobile; the existing desktop aside already provides the correct
   positioning context.

Use approach 1. Keep the existing callback and persisted state untouched.

## Visual and interaction details

The button is approximately 24px square, circular, bordered, and white. It sits
with its right edge centered on the aside's right border, 24px from the top,
with a z-index that keeps it above the content. The expanded state shows
`ChevronLeft`; collapsed shows `ChevronRight`. The button remains keyboard
focusable with a visible focus treatment and exact lowercase accessible names.
The header brand is centered. No navigation icon or color changes are included.

## Verification

Add focused DesktopSidebar assertions for placement classes, overflow visibility,
header separation, accessible labels, and chevron direction. Retain the existing
AppLayout interaction and persistence coverage, and verify the mobile drawer is
unchanged. Run the focused tests, frontend typecheck, lint, and build.
