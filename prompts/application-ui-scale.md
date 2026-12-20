goal:
  Scale SHARK's UI to feel approximately like 85% browser zoom by changing the
  root font size to 87.5%, while correcting desktop sidebar dimensions and
  ensuring the mobile drawer remains usable.

skills_and_design_docs_read:
  - AGENTS.md
  - docs/DESIGN.md, "Structure: by feature" and "Layouts and guards"
  - .agents/skills/mobile-native/SKILL.md
  - impeccable layout guidance
  - docs/superpowers/specs/2026-12-19-sidebar-edge-toggle-design.md
  - frontend/src/index.css
  - frontend/src/layouts/DesktopSidebar.tsx and DesktopSidebar.test.tsx
  - frontend/src/layouts/AppLayout.tsx and AppLayout.test.tsx
  - frontend/src/test/setup.ts
  - frontend/src/components/ui/popover.tsx

existing_code_inspected:
  - The root has no explicit font size; most Tailwind spacing and sizing classes
    are rem-based and will respond to a root-size change.
  - The sidebar uses 240px/80px Motion width values, and AppLayout uses matching
    numeric workspace margins.
  - Collapsed nav icons are size-5, expanded nav icons are size-4, and collapsed
    buttons use h-14 w-full within a nav using px-3.
  - Sidebar/AppLayout contain hardcoded pixel text sizes, a tooltip gap, and
    768px matchMedia breakpoints. The account Popover uses Radix's numeric
    pixel-only sideOffset.
  - Tailwind 4 is used; AppLayout renders the mobile drawer independently from
    the desktop sidebar.
  - There are pre-existing uncommitted changes in DesktopSidebar.tsx,
    AppLayout.tsx, and their tests. Preserve and build on them.

decisions_or_assumptions:
  - Use the user's exact global root size of 87.5%; no CSS zoom or transform.
  - Use 15rem expanded and 5rem collapsed desktop widths and matching workspace
    offsets. At a 14px root these are 210px and 70px.
  - Use one shared size-4.5 nav-icon class for both states.
  - Use h-13 w-full collapsed nav buttons: 45.5px high at the new root size.
  - Keep the existing px-3 horizontal padding and account for the 1px rail
    border; don't add any fixed-width nav button.
  - Convert shell pixel font/tooltip/breakpoint values to rem-based values.
    Radix's sideOffset accepts only a number in CSS pixels, so change 8 to 7
    for the requested 87.5% scale.
  - Leave the mobile drawer structure, colors, interaction, and 85vw maximum
    width unchanged; its rem-based dimensions inherit the global scaling.

files_likely_to_change:
  - frontend/src/index.css
  - frontend/src/layouts/DesktopSidebar.tsx
  - frontend/src/layouts/DesktopSidebar.test.tsx
  - frontend/src/layouts/AppLayout.tsx
  - frontend/src/layouts/AppLayout.test.tsx
  - frontend/src/layouts/sidebarSizing.ts
  - frontend/src/test/setup.ts

implementation_requirements:
  - Set `font-size: 87.5%` on `:root` in index.css.
  - Share rem-based desktop width constants in `frontend/src/layouts/sidebarSizing.ts`
    between DesktopSidebar and AppLayout so the rail and workspace offset cannot drift.
  - Use the shared nav icon class in both collapsed and expanded modes.
  - Set collapsed buttons to w-full and h-13. Preserve px-3 nav padding,
    `min-w-0`, active indicator containment, and the rail's border.
  - Convert the sidebar's arbitrary `px` typography and tooltip spacing to rem
    or Tailwind scale classes; express the existing 768px viewport breakpoint
    as `48rem` to match Tailwind's `md` and update its test stub accordingly.
  - Keep the logo card, avatar, and edge toggle proportional through existing
    rem-based utilities.
  - Do not change colors, icon choice, route behavior, role filtering, logout,
    transitions, or layout structure.
  - Do not alter the mobile drawer markup or its layout classes beyond any
    necessary test adjustments.

business_rules_that_apply:
  - No stock, purchasing, catalog, or API business rules are affected.
  - Existing navigation role filtering and backend-enforced permissions stay
    unchanged.

security_requirements:
  - No auth tokens, credentials, routes, or permissions change.

acceptance_criteria:
  - Root font size is 87.5%; rem-based UI measures 87.5% of its former size.
  - Expanded sidebar and workspace offsets agree at 15rem; collapsed values
    agree at 5rem.
  - At the new root size, the collapsed rail is 70px and nav buttons are about
    45.5px high.
  - Collapsed buttons fill only the inner content area; the border and two
    side paddings do not cause horizontal overflow.
  - Both desktop nav states use the same icon-size class.
  - No colors, icon choices, or layout structure change.
  - Mobile drawer opens/closes and stays within the viewport after root scaling.
  - Focused tests, frontend typecheck/lint/build, and backend check pass.

checks_to_run:
  - `cd frontend; npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx`
  - `cd frontend; npm run typecheck`
  - `cd frontend; npm run lint`
  - `cd frontend; npm run build`
  - `cd backend; python manage.py check`

manual_test_steps:
  - Start the Django and frontend dev servers and watch both terminals for errors.
  - Log in as admin and open a desktop-width protected page.
  - Compare expanded and collapsed rail/workspace edges; verify the collapsed
    rail is about 70px, buttons are about 46px, and no 1px overflow appears.
  - Verify both sidebar modes use equal-sized nav icons and the edge toggle,
    logo card, and avatar remain proportionate.
  - Expand/collapse repeatedly and confirm content alignment stays matched.
  - At mobile width, open the drawer, verify all links and the close control fit,
    then close it with the button and Escape.
  - Check the drawer at 320px and 375px viewport widths and at the 768px
    desktop breakpoint.
