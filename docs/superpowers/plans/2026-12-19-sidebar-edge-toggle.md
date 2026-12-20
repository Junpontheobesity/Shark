# Desktop Sidebar Edge Toggle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the desktop sidebar toggle from the header to a centered edge tab on the aside's right border.

**Architecture:** Keep `AppLayout` as the owner of the persisted collapsed state and callback. Place the control as a direct child of the existing desktop `motion.aside`, outside the header and its motion elements; the mobile drawer remains a separate `AppLayout` element.

**Tech Stack:** React, TypeScript, Motion, Tailwind CSS, Vitest, Testing Library

**Spec:** `docs/superpowers/specs/2026-12-19-sidebar-edge-toggle-design.md`

## Global Constraints

- The edge button is approximately 24px, round, bordered, white, absolutely positioned at `right: 0` / `top: 24px`, and translated outward by 50%.
- Keep the desktop aside `overflow-visible` and the tab above main content.
- Keep the button outside motion layout/layoutId elements.
- Preserve the toggle callback, persistence, logo/nav colors, nav icons, desktop sizing, and mobile drawer.
- Use exact accessible labels `collapse sidebar` and `expand sidebar`.

## Review Focus

- A right-edge control may be clipped: assert `overflow-visible` remains on the aside.
- A collapsed-state icon can face the wrong direction: assert the icon switches left/right with state.
- The control can accidentally stay in the header or become a layout animation participant: assert it is not inside the header and has no motion layout/layoutId behavior.
- The desktop control can alter the mobile drawer: run the existing AppLayout mobile drawer test and ensure the drawer does not contain the edge button.
- Keyboard activation can be lost when repositioned: assert the button remains focusable and invokes the supplied callback.

---

### Task 1: Move the toggle to the desktop aside edge

**Files:**
- Modify: `frontend/src/layouts/DesktopSidebar.tsx`
- Test: `frontend/src/layouts/DesktopSidebar.test.tsx`
- Test: `frontend/src/layouts/AppLayout.test.tsx` (reuse existing mobile drawer coverage; add only a focused exclusion assertion if needed)

**Interfaces:**
- Consumes: `collapsed: boolean`, `onToggle: () => void` from `DesktopSidebarProps`.
- Produces: a desktop-only 24px edge button that invokes the same `onToggle` callback and retains the current persisted-state flow through `AppLayout`.

- [x] **Step 1: Add failing DesktopSidebar regression assertions**

Add a test for expanded mode that asserts:
- The toggle button is a direct child of the aside and not a descendant of the header.
- The button has absolute positioning at the right edge/top 24px, outward translation, a 24px size, rounded border, white background, and a z-index above the main content.
- The aside retains `overflow-visible`.
- The expanded icon is `ChevronLeft`, its accessible name is exactly `collapse sidebar`, and `aria-expanded` is `true`.
- The header branding is centered.

Add a collapsed-mode assertion that the icon is `ChevronRight`, the accessible name is exactly `expand sidebar`, and `aria-expanded` is `false`.

Keep the existing callback test and make its label expectations match the exact lowercase accessible names.

- [x] **Step 2: Run the focused test and verify it fails**

Run: `cd frontend; npm test -- --run src/layouts/DesktopSidebar.test.tsx`

Expected: FAIL because the toggle is still in the header and uses the old labels/icon.

- [x] **Step 3: Move and style the control**

In `frontend/src/layouts/DesktopSidebar.tsx`, remove the header button and center the branding. Add a direct aside child with the specified absolute positioning, white/bordered round styling, visible keyboard focus, state-specific lowercase accessible label and `aria-expanded`. Use `ChevronLeft` when expanded and `ChevronRight` when collapsed. Keep the existing `onToggle` callback, `hidden md:flex` desktop visibility, and `overflow-visible`; do not add `layout` or `layoutId`.

- [x] **Step 4: Run focused sidebar and AppLayout tests**

Run: `cd frontend; npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx`

Expected: PASS, including existing persistence and mobile drawer cases.

- [x] **Step 5: Run frontend typecheck, lint, and build**

Run: `cd frontend; npm run typecheck`

Expected: PASS.

Run: `cd frontend; npm run lint`

Expected: PASS.

Run: `cd frontend; npm run build`

Expected: PASS.
