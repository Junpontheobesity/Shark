# Application UI Scale Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scale SHARK's rem-based UI to 87.5% and align the collapsed desktop sidebar with its workspace offset while preserving the mobile drawer.

**Architecture:** Set the root font size once in `index.css`; share rem-based desktop rail widths between `DesktopSidebar` and `AppLayout`; keep sidebar behavior and structure in place. Focused layout tests cover the sizing contract and existing drawer/toggle behavior.

**Tech Stack:** React, TypeScript, Tailwind CSS 4, Motion, Vitest, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-19-application-ui-scale-design.md`

## Global Constraints

- Set root font-size to `87.5%` (14px when the browser default is 16px).
- Use `15rem` expanded and `5rem` collapsed desktop widths, shared with the matching `AppLayout` workspace offsets.
- Use one shared `size-4.5` class constant for collapsed and expanded nav icons.
- Use `h-13` and `w-full` for collapsed nav buttons.
- Keep the drawer and mobile header markup and styles intact.
- Do not change colors, icon choices, routes, role filtering, logout behavior, or layout structure.
- Do not use CSS zoom or transform scaling.

## Review Focus

- **Root font-size support:** rem sizing should resolve proportionally while viewport-based drawer limits remain intact. Pin the mobile drawer classes in its existing open/close test; inspect computed sizes in a browser.
- **Sidebar/workspace drift:** collapsed and expanded rail widths must match their workspace offsets. Pin both states in the AppLayout sizing test.
- **Collapsed rail overflow:** the 1px border and both `px-3` gutters must contain the full-width button. Pin `w-full`, `h-13`, and `min-w-0` in the compact-sidebar test.
- **Icon mismatch:** collapsed and expanded nav icons must have the same size class. Pin the class in the focused sidebar tests.
- **Breakpoint and motion regressions:** the desktop breakpoint must remain aligned to `md`, and reduced-motion behavior must remain. Keep the existing reduced-motion and mobile-drawer tests passing.

---

### Task 1: Scale the application shell and sidebar

**Files:**
- Modify: `frontend/src/index.css`
- Modify: `frontend/src/layouts/DesktopSidebar.tsx`
- Modify: `frontend/src/layouts/AppLayout.tsx`
- Create: `frontend/src/layouts/sidebarSizing.ts`
- Modify: `frontend/src/test/setup.ts`
- Test: `frontend/src/layouts/DesktopSidebar.test.tsx`
- Test: `frontend/src/layouts/AppLayout.test.tsx`

**Interfaces:**
- Produces from `sidebarSizing.ts`: exported string constants for expanded and collapsed desktop widths (`'15rem'` and `'5rem'`) consumed by both layout components.
- Keeps the nav icon-size constant local to `DesktopSidebar.tsx`, with value `'size-4.5'`.
- Uses `5rem`/`15rem` Motion values for rail width and matching workspace `marginLeft`.

- [ ] **Step 1: Update focused tests to pin the sizing contract**

Update the existing DesktopSidebar and AppLayout tests to set the root font size to 14px and assert the resulting 210px expanded / 70px collapsed rail and workspace dimensions. Assert the collapsed button classes `w-full`, `h-13`, and `min-w-0`, verify the nav icon class is `size-4.5` in both modes, and update the test `matchMedia` stub to the component's `48rem` query. Retain the existing drawer, persistence, toggle, and role tests.

- [ ] **Step 2: Run focused tests and verify the new assertions fail**

Run from `frontend`: `npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx`

Expected: FAIL on the new sizing assertions before implementation.

- [ ] **Step 3: Implement the global root scale and shared shell sizing**

Set `:root` font-size to `87.5%` in `frontend/src/index.css`. Add `frontend/src/layouts/sidebarSizing.ts` to hold shared rem width constants and import them in both layout components. In `DesktopSidebar.tsx`, share one `size-4.5` icon class across compact and expanded navigation, use a full-width `h-13` compact button, and convert shell pixel typography/tooltip spacing to rem values. Change the Radix `sideOffset` from 8 to 7 because its API accepts CSS pixels. In `AppLayout.tsx`, use the shared width constants for the workspace margin and express the existing 768px viewport breakpoint as `48rem`; update `frontend/src/test/setup.ts` to mock that query.

- [ ] **Step 4: Run focused tests to verify behavior**

Run from `frontend`: `npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx`

Expected: PASS, including compact geometry, matched workspace offset, mobile drawer open/close, persisted preference, role filtering, and reduced-motion coverage.

- [ ] **Step 5: Run frontend and backend checks**

Run from `frontend`: `npm run typecheck`, `npm run lint`, and `npm run build`.

Run from `backend`: `python manage.py check`.

Expected: each command exits successfully.

- [ ] **Step 6: Verify rendered desktop and mobile sizing**

Start the existing development servers. At desktop width, compare expanded and collapsed rail/workspace edges and verify the 70px rail, roughly 46px buttons, equal nav icon sizes, and no horizontal spill. At 320px and 375px widths, open the mobile drawer, confirm links and close control fit, then close using the button and Escape. Check the 768px breakpoint.

Expected: desktop widths stay aligned; the drawer retains its structure, stays in the viewport, and all controls remain usable.
