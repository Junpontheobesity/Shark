# SHARK Sidebar Density Refinement

## Goal

Refine the expanded desktop sidebar to match the compact visual density of the supplied reference while preserving SHARK's current design, behavior, and navigation. This is a spacing and typography refinement, not a redesign.

## Skills and design docs read

- `.agents/skills/emil-design-eng/SKILL.md`
- `AGENTS.md`
- `docs/DESIGN.md` — frontend architecture and layouts

## Existing code inspected

- `frontend/src/layouts/DesktopSidebar.tsx`
- `frontend/src/layouts/DesktopSidebar.test.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`
- `frontend/src/layouts/navigationConfig.ts`
- `frontend/src/index.css`
- Supplied sidebar reference image

## Decisions and assumptions

- Keep the desktop sidebar widths at 240px expanded and 64px compact.
- Treat the reference as a density target, not a source of exact CSS values. Its screenshot appears to show a sidebar around 189px wide, but screenshot scaling is unknown.
- Preserve SHARK's navy palette, brand header, active indicators, typography family, collapse animation, and reduced-motion behavior.
- Limit the implementation to desktop sidebar styling and focused tests. Leave `AppLayout.tsx`, its mobile drawer, the header, and the workspace unchanged.
- Existing working-tree changes are unrelated to this task and must be preserved.
- No business-rule, API, database, authentication, role, or route changes are required.

## Files likely to change

- `frontend/src/layouts/DesktopSidebar.tsx`
- `frontend/src/layouts/DesktopSidebar.test.tsx`

## Implementation requirements

- Balance label size, line height, icons, row height, and group spacing; do not uniformly scale every element.
- Use approximately 13px navigation labels with a compact but readable 18–20px line height.
- Retain 16px navigation icons; tighten the icon-to-label gap to about 8px.
- Reduce navigation item height from 44px to about 36px and item horizontal padding to about 8px.
- Reduce item separation to about 2px, section heading size to about 10px, and section spacing to about 8px on each side of separators.
- Compact the account trigger to about 48px, with a 32px avatar, 13px account name, and 11px role.
- Ensure all current navigation labels, including “Purchase orders” and “Stock history”, remain fully readable at 240px without unnecessary ellipsis.
- Preserve the 240px/64px widths, route destinations, role-filtered navigation, active states, tooltips, collapse/expand control, preference persistence, logout, animation, and reduced-motion behavior.
- Do not change the mobile drawer's dimensions, layout, or interactions.

## Business rules

This visual-only task does not change stock, purchasing, catalog, or other business behavior. Keep the existing route and role visibility configuration unchanged.

## Security and permissions

- Do not change authentication, backend permissions, route guards, or role checks.
- Hiding a navigation item remains presentation only; backend authorization remains authoritative.
- Preserve existing admin/storekeeper navigation visibility.

## Visual interpretation and responsive expectations

- The reference uses compact navigation rows, small consistent icons, restrained section gaps, and concise account information.
- Keep SHARK's current navy sidebar, active-row treatment, and identity; do not copy the reference's separate rail/panel design or colors.
- Maintain readable contrast and visible focus states.
- At desktop breakpoints, fit more navigation items without clipping or unnecessary label truncation.
- At widths below 768px, retain the current mobile drawer behavior and touch layout unchanged.
- Preserve reduced-motion handling and the existing sidebar width transition.

## Acceptance criteria

- Expanded desktop navigation has noticeably denser but readable rows and tighter group spacing.
- Current labels fit at 240px without unnecessary ellipsis.
- The sidebar remains 240px expanded and 64px compact.
- Existing active navigation, role visibility, compact tooltips, toggle behavior, logout, and saved preference continue to work.
- The mobile drawer, header, workspace, route configuration, colors, and animations are otherwise unchanged.
- Focused tests, frontend typecheck, and lint pass.

## Checks to run

From `frontend/`:

- `npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx`
- `npm run typecheck`
- `npm run lint`

## Manual test steps

1. At a desktop viewport of at least 768px, log in as an admin and inspect the expanded sidebar. Confirm the labels and group headings are readable, all current labels fit, and the list is more compact.
2. Collapse and re-expand the sidebar. Confirm widths remain 64px and 240px, the active group and compact tooltips remain visible, and the preference survives a reload.
3. Log in as a storekeeper and confirm Administration remains hidden.
4. With reduced motion enabled, confirm the sidebar and active indicator do not animate.
5. Below 768px, open and close the mobile drawer and confirm its existing layout and interactions are unchanged.
