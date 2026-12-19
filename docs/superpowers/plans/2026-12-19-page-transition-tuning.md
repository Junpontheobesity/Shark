# Page Transition Tuning Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Relax the existing SHARK page enter transition by changing only its CSS timing and vertical movement.

**Architecture:** Keep the existing `RouteTransition` component and `AppLayout` outlet boundary unchanged. Modify the existing `route-enter` keyframe and `.route-transition` animation declaration in global CSS only.

**Tech Stack:** React, React Router, Vite, Tailwind CSS, native CSS animations

**Spec:** [Page Transition Tuning prompt](../../../prompts/page-transition-tuning.md)

## Global Constraints

- Route enter duration must be `350ms`.
- Start transform must be `translateY(6px)`.
- Opacity must transition from `0` to `1`.
- Easing must remain `cubic-bezier(0.23, 1, 0.32, 1)`.
- Preserve `prefers-reduced-motion: reduce`.
- No dependency, routing, component structure, exit, timer, or delay changes.

## Review Focus

- Normal-motion navigation must use the exact 350ms and 6px values: inspect CSS and computed animation.
- Reduced-motion navigation must remain static: verify the media-query override disables animation.
- Query/hash/local-state changes must not restart the wrapper: existing component tests cover pathname-only remounting.
- Direct navigation and back/forward behavior must remain intact: existing routing tests and browser verification cover redirects and routes.

---

### Task 1: Tune Route Enter CSS

**Files:**
- Modify: `frontend/src/index.css`

**Interfaces:**
- Consumes: existing `.route-transition` wrapper and `route-enter` keyframe.
- Produces: 350ms opacity/translate enter animation with no structural changes.

- [ ] **Step 1: Update the keyframe and wrapper animation**

Change the keyframe start transform from `translateY(8px)` to `translateY(6px)`.

Change `.route-transition` animation duration from `200ms` to `350ms`.

Keep the easing and reduced-motion block unchanged.

- [ ] **Step 2: Run focused CSS and route checks**

Run:

```powershell
cd D:\Project\Shark\frontend
npm run test -- src/components/RouteTransition.test.tsx src/layouts/AppLayout.test.tsx src/app/router.test.tsx
```

Expected: all focused tests pass.

- [ ] **Step 3: Run frontend verification**

Run:

```powershell
cd D:\Project\Shark\frontend
npm run typecheck
npm run lint
npm run build
npm run test
```

Expected: typecheck, lint, build, and full test suite exit successfully.

- [ ] **Step 4: Verify live browser behavior**

Confirm:
- the live CSS contains 350ms and 6px;
- normal-motion navigation completes the route enter;
- reduced-motion mode disables the route animation;
- direct unauthenticated navigation still redirects to `/login`.
