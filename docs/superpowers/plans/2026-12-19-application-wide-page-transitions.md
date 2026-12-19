# Application-Wide Page Transitions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a dependency-free, route-level Fade + Slide Up transition to SHARK page content without moving persistent shell elements or restarting for local URL state changes.

**Architecture:** Add one reusable React Router transition wrapper keyed by `location.pathname`, place it around the existing `Outlet` inside `AppLayout`, optionally reuse it inside `AuthLayout`, and implement the visual enter animation with a small CSS keyframe plus reduced-motion override.

**Tech Stack:** React 19, TypeScript, React Router, Tailwind CSS, native CSS

**Spec:** [Application-Wide Page Transitions prompt](../../../prompts/application-wide-page-transitions.md)

## Global Constraints

- New page content starts at opacity `0.0`, moves from `translateY(8px)`, then reaches opacity `1` and `translateY(0)`.
- Route enter duration is approximately `200ms` with a smooth ease-out curve.
- No bounce, scaling, excessive movement, exit delay, or route-interaction delay.
- Use no new animation dependency.
- Animate only main page content; never animate sidebar, top navigation, mobile drawer, authentication shell, or Xevrion loaders.
- Trigger only on `location.pathname` changes, never on search params, hash changes, or React Router location keys.
- Preserve authentication guards, role guards, loading behavior, and direct URL navigation.
- Respect `prefers-reduced-motion: reduce`.

## Review Focus

- Query-string-only updates must not remount page content: the wrapper keys only on `pathname`, owned by Task 1 and pinned by Task 2.
- Nested routes must share one route boundary: `AppLayout` owns the one `<Outlet>` wrapper, pinned by Task 3.
- Authentication redirects must remain outside the transition boundary: guards remain above `AppLayout`/`AuthLayout`, pinned by Task 3.
- Back/forward and direct URL navigation must produce one enter state: pathname key/remount behavior is pinned by Task 1 and tested in Task 2.
- Reduced-motion users must get immediate content: CSS override is pinned by Task 3.

---

### Task 1: Create RouteTransition Component

**Files:**
- Create: `frontend/src/components/RouteTransition.tsx`
- Create: `frontend/src/components/RouteTransition.test.tsx`

**Interfaces:**
- Consumes: React `ReactNode`, React Router `useLocation`.
- Produces: `export function RouteTransition({ children }: { children: ReactNode }): React.JSX.Element`.
- Contract: The wrapper has `key={location.pathname}` and class `route-transition`.

- [ ] **Step 1: Write failing tests**

Create `RouteTransition.test.tsx` with Vitest and `MemoryRouter` using a small harness that exposes two links:

- `/dashboard`
- `/dashboard?low_stock=true`

Assert:

- the route transition wrapper is present for `"/dashboard"`;
- navigating to `/dashboard?low_stock=true` keeps the same wrapper DOM node;
- navigating to `/products` replaces the wrapper DOM node.

Use an accessible heading or data attribute only as test content; do not add test-only behavior to the component.

- [ ] **Step 2: Run the test and verify it fails**

Run:

```powershell
cd D:\Project\Shark\frontend
npm run test -- src/components/RouteTransition.test.tsx
```

Expected: FAIL because `RouteTransition` does not exist.

- [ ] **Step 3: Implement the component**

Create `RouteTransition.tsx` with:

```tsx
export function RouteTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <div key={pathname} className="route-transition">
      {children}
    </div>
  )
}
```

No timers, exit animation, or interaction delay may be added.

- [ ] **Step 4: Run the test and verify it passes**

Run:

```powershell
cd D:\Project\Shark\frontend
npm run test -- src/components/RouteTransition.test.tsx
```

Expected: PASS.

### Task 2: Cover URL Navigation and Persistent Shell Behavior

**Files:**
- Modify: `frontend/src/layouts/AppLayout.test.tsx`
- Modify: `frontend/src/layouts/AuthLayout.test.tsx`
- Modify: `frontend/src/app/router.test.tsx`

**Interfaces:**
- Consumes: `RouteTransition` and existing `AppLayout`/`AuthLayout` `Outlet`.
- Produces: passing layout and route tests proving the shell and auth behavior remain unchanged.

- [ ] **Step 1: Add failing shell assertion**

In `AppLayout.test.tsx`, extend the child-route test so the animated wrapper is present inside `main` while the `<aside>` and `<header>` are siblings of `main`, not descendants of `.route-transition`.

In `AuthLayout.test.tsx`, add an assertion that login child content is wrapped only for login content and the GIF remains outside `.route-transition`.

In `router.test.tsx`, add a storekeeper and admin route assertion only if needed to prove no redirect behavior changed.

- [ ] **Step 2: Run focused tests and verify failures**

Run:

```powershell
cd D:\Project\Shark\frontend
npm run test -- src/layouts/AppLayout.test.tsx src/layouts/AuthLayout.test.tsx src/app/router.test.tsx
```

Expected: FAIL until the route wrappers are integrated.

- [ ] **Step 3: Integrate the route wrappers**

Modify `AppLayout.tsx` to import `RouteTransition` and replace:

```tsx
<Outlet />
```

inside `<main>` with:

```tsx
<RouteTransition>
  <Outlet />
</RouteTransition>
```

Modify `AuthLayout.tsx` so the same `RouteTransition` wraps `<Outlet />` inside the existing login card section. Keep the GIF and card outside the transition wrapper.

- [ ] **Step 4: Run focused tests and verify they pass**

Run:

```powershell
cd D:\Project\Shark\frontend
npm run test -- src/layouts/AppLayout.test.tsx src/layouts/AuthLayout.test.tsx src/app/router.test.tsx
```

Expected: PASS with existing auth and role behavior preserved.

### Task 3: Add CSS Animation and Reduced-Motion Behavior

**Files:**
- Modify: `frontend/src/index.css`

**Interfaces:**
- Produces: named CSS class `.route-transition` and `@media (prefers-reduced-motion: reduce)` override.

- [ ] **Step 1: Add failing CSS contract test if CSS test tooling can inspect styles**

The Vitest setup does not currently provide a CSS contract test. Add no new test file for CSS-only text. Verify by static class/content review and browser DevTools.

- [ ] **Step 2: Implement the keyframe**

Add a `route-enter` keyframe in `frontend/src/index.css`:

- `0%`: `opacity: 0; transform: translateY(8px);`
- `100%`: `opacity: 1; transform: translateY(0);`

Add:

```css
.route-transition {
  animation: route-enter 200ms cubic-bezier(0.22, 1, 0.36, 1) both;
  min-width: 0;
}

@media (prefers-reduced-motion: reduce) {
  .route-transition {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
```

Do not add `will-change`, scale, exit animation, or transition delay.

- [ ] **Step 3: Run frontend checks**

Run:

```powershell
cd D:\Project\Shark\frontend
npm run typecheck
npm run lint
npm run build
npm run test
```

Expected:

- `typecheck`: exit 0
- `lint`: exit 0
- `build`: exit 0
- `test`: all tests pass

- [ ] **Step 4: Manually verify browser behavior**

With the Vite dev server running, verify:

- navigation between top-level pages;
- nested routes;
- direct URL access and refresh;
- browser back/forward;
- auth redirects;
- reduced-motion mode;
- no animation on filter, search, pagination, sorting, dialog, or local form updates.

Confirm the sidebar, header, and login GIF remain stable and Xevrion loaders remain visually unchanged.
