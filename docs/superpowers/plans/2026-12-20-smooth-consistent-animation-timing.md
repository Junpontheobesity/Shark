# Smooth and Consistent Animation Timing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make sidebar layout motion, route enters, tooltips, popovers/selects, and dialogs use consistent timing and easing without changing application behavior.

**Architecture:** Keep existing React Router boundaries and `motion/react` layout animations. Add one shared Motion timing module for layout/enter/exit values, and one global CSS timing layer for CSS-driven route and overlay animations. Apply Radix state-aware animation classes only to existing wrappers.

**Tech Stack:** React 19, React Router 7, Motion, Radix UI primitives, Tailwind CSS 4, native CSS animations

**Spec:** [Smooth and consistent animation timing prompt](../../../prompts/smooth-consistent-animation-timing.md)

## Global Constraints

- Sidebar expand/collapse: `300ms`.
- Main-content repositioning: `300ms`.
- Page transitions: `300ms`.
- Dropdowns/popovers: `200ms`.
- Tooltips: `150ms`.
- Dialogs/modals: `250ms`.
- Layout movement uses ease-in-out.
- Enter animations use ease-out.
- Exit animations use ease-in.
- Preserve `prefers-reduced-motion: reduce`.
- No animation dependency, browser zoom, CSS transform scaling, route exit delay,
  interaction lock, or animation timer.
- Preserve the navy sidebar, SHARK branding, existing widths, routes, roles,
  authentication, loading behavior, mobile drawer, and all unrelated
  uncommitted work.

## Review Focus

- Sidebar width and content margin must remain synchronized through the full
  300ms movement.
- Route wrapper remounting must remain keyed only by pathname.
- Popover/select open and close states must not leave stale transforms or
  opacity after the animation.
- Dialog centering must remain stable while opacity and vertical movement
  animate.
- Reduced-motion mode must remove movement and opacity transitions across
  every changed surface.

---

### Task 1: Align Sidebar and Main-Content Layout Motion

**Files:**
- Create: `frontend/src/lib/animationTiming.ts`
- Modify: `frontend/src/layouts/AppLayout.tsx`
- Modify: `frontend/src/layouts/DesktopSidebar.tsx`
- Modify: `frontend/src/layouts/AppLayout.test.tsx`
- Modify: `frontend/src/layouts/DesktopSidebar.test.tsx`

**Interfaces:**
- Consumes: existing `useReducedMotion`, `motion.aside`, and `motion.div`.
- Produces: shared `LAYOUT_MOTION_TRANSITION`, `ENTER_MOTION_TRANSITION`,
  `EXIT_MOTION_TRANSITION`, and `REDUCED_MOTION_TRANSITION` constants.

- [ ] **Step 1: Add focused assertions for 300ms layout timing**

Update the layout/sidebar tests to assert that the existing sidebar and
workspace movement uses the shared 300ms layout transition and that reduced
motion remains immediate.

- [ ] **Step 2: Run focused tests and verify they fail**

Run:

```powershell
cd D:\Project\Shark\frontend
npm test -- --run src/layouts/AppLayout.test.tsx src/layouts/DesktopSidebar.test.tsx
```

Expected: the new timing assertions fail because the current transition is
200ms.

- [ ] **Step 3: Add shared Motion timing constants**

Create `frontend/src/lib/animationTiming.ts` with 300ms layout motion using
ease-in-out, 300ms enter motion using ease-out, 300ms exit motion using
ease-in, and a zero-duration reduced-motion transition.

- [ ] **Step 4: Apply shared timing to sidebar and workspace**

Use the shared layout transition in `AppLayout` and `DesktopSidebar`.
Use enter/exit timing for the branding label where appropriate. Preserve
existing reduced-motion behavior and all navigation/account logic.

- [ ] **Step 5: Run focused tests**

Run the same focused test command and verify the timing assertions pass.

- [ ] **Step 6: Stop for review**

Do not edit route, popover, select, dialog, or tooltip files in this task.
Report the exact test output and wait for review before the next task.

---

### Task 2: Align Page Transition Timing

**Files:**
- Modify: `frontend/src/index.css`
- Modify: `frontend/src/components/RouteTransition.test.tsx`

**Interfaces:**
- Consumes: existing `.route-transition` wrapper keyed by pathname.
- Produces: a 300ms ease-out route enter with reduced-motion override.

- [ ] **Step 1: Add focused route timing assertions**

Keep the existing pathname/query behavior tests. Add a static CSS assertion
or focused test that pins the route enter duration to 300ms and easing to
ease-out if the existing test stack supports it.

- [ ] **Step 2: Run focused tests and verify they fail**

Run:

```powershell
cd D:\Project\Shark\frontend
npm test -- --run src/components/RouteTransition.test.tsx src/layouts/AppLayout.test.tsx
```

Expected: the new route timing assertion fails because the current CSS
duration is 350ms.

- [ ] **Step 3: Update route CSS timing**

Change `.route-transition` to 300ms with ease-out. Keep the existing
`route-enter` keyframe, pathname-only remount behavior, and reduced-motion
block.

- [ ] **Step 4: Run focused tests**

Run the same focused test command and verify all route tests pass.

- [ ] **Step 5: Stop for review**

Report the exact test output and wait for review before the next task.

---

### Task 3: Align Popover, Select, and Dialog Timing

**Files:**
- Modify: `frontend/src/index.css`
- Modify: `frontend/src/components/ui/popover.tsx`
- Modify: `frontend/src/components/ui/select.tsx`
- Modify: `frontend/src/components/ui/dialog.tsx`
- Modify: `frontend/src/components/ui/dialog.test.tsx`

**Interfaces:**
- Consumes: existing Radix `data-state` and `data-side` attributes.
- Produces: state-aware 200ms popover/select and 250ms dialog CSS animations
  with appropriate enter/exit easing.

- [ ] **Step 1: Add focused dialog state assertions**

Update `dialog.test.tsx` to assert that the overlay and content receive
state-aware animation classes and preserve dialog rendering.

- [ ] **Step 2: Run focused tests and verify they fail**

Run:

```powershell
cd D:\Project\Shark\frontend
npm test -- --run src/components/ui/dialog.test.tsx
```

Expected: the new animation-class assertions fail before implementation.

- [ ] **Step 3: Add CSS timing variables and keyframes**

Add shared CSS custom properties and enter/exit keyframes for popovers,
selects, and dialogs. Use opacity plus positional movement only.

- [ ] **Step 4: Apply state-aware classes**

Add stable animation hook classes to `PopoverContent`, `SelectContent`,
`DialogPrimitive.Overlay`, and `DialogPrimitive.Content`. Preserve existing
class merging and positioning.

- [ ] **Step 5: Run focused tests**

Run the dialog test command and verify it passes.

- [ ] **Step 6: Stop for review**

Report the exact test output and wait for review before the next task.

---

### Task 4: Align Collapsed-Sidebar Tooltip Timing

**Files:**
- Modify: `frontend/src/layouts/DesktopSidebar.tsx`
- Modify: `frontend/src/layouts/DesktopSidebar.test.tsx`

**Interfaces:**
- Consumes: existing compact navigation button and tooltip.
- Produces: 150ms enter/exit tooltip motion with ease-out/ease-in and
  reduced-motion support.

- [ ] **Step 1: Add focused tooltip timing assertions**

Update `DesktopSidebar.test.tsx` to assert the tooltip has 150ms
state-aware easing classes and reduced-motion handling.

- [ ] **Step 2: Run focused tests and verify they fail**

Run:

```powershell
cd D:\Project\Shark\frontend
npm test -- --run src/layouts/DesktopSidebar.test.tsx
```

Expected: the new tooltip timing assertions fail before implementation.

- [ ] **Step 3: Update tooltip transition classes**

Use 150ms with ease-out on hover/focus enter and ease-in at rest. Add
`motion-reduce:transition-none`.

- [ ] **Step 4: Run focused tests**

Run the same focused test command and verify it passes.

- [ ] **Step 5: Run final frontend checks**

Run:

```powershell
cd D:\Project\Shark\frontend
npm run typecheck
npm run lint
npm run build
npm test -- --run
```

Expected: typecheck, lint, build, and full test suite exit successfully.

- [ ] **Step 6: Stop for review**

Report the exact command output and wait for review.
