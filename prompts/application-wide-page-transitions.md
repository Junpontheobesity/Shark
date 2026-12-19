# Application-Wide Page Transitions

## Goal

Add a consistent, subtle route-level Fade + Slide Up transition across the SHARK application. The transition must apply only to main page content, keep the sidebar and top navigation stable, avoid unwanted rerenders for URL query-string changes, and preserve all existing loading and authentication behavior.

## Skills and Design Docs Read

- SHARK `AGENTS.md`
- Frontend UI Engineering skill
- `docs/DESIGN.md`
- Approved frontend architecture in `AGENTS.md`
- No approved design doc contains a conflicting route-transition requirement

## Existing Code Inspected

- `frontend/src/app/App.tsx`
- `frontend/src/app/router.tsx`
- `frontend/src/app/routeGuards.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/index.css`
- `frontend/package.json`
- `frontend/src/layouts/AppLayout.test.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/app/router.test.tsx`
- `frontend/src/components/ui/xevrion-loader-set.tsx`

## Routing Architecture

The app uses `createBrowserRouter(appRoutes)` and React Router `Outlet` boundaries:

- `AuthLayout` owns `/login`.
- `ProtectedRoute` restores or validates authentication and redirects unauthenticated users.
- `AppLayout` owns the persistent sidebar, header, mobile drawer, and main landmark.
- Nested page routes render through `AppLayout`'s `<Outlet />`.
- `AdminRoute` may redirect a storekeeper to `/dashboard`.

The transition belongs inside `AppLayout` around its existing `<Outlet />`, and can also be reused around the existing `<Outlet />` in `AuthLayout` for login route content. It must not wrap the entire application shell, authentication guard, or route configuration.

## Decisions and Assumptions

- Use no animation dependency; the frontend currently has no route animation library.
- Implement the transition with native React and CSS, preferably a small reusable `RouteTransition` component and Tailwind utilities or a named CSS keyframe.
- Key the transition by `location.pathname`, not `location.key`, full URL, or search params.
- This ensures:
  - navigation between distinct routes animates once;
  - nested route path changes animate once;
  - direct URL access renders the first page with the route-enter animation;
  - browser back and forward navigation animate;
  - filter, search, pagination, and hash-only updates do not animate.
- Do not add delays or exit animations; render the next route immediately and animate its enter state.
- Avoid wrapping Xevrion loaders or applying route motion to individual query/loading states.
- Authentication initialization and redirect components must remain outside the transition boundary.

## Files Likely to Change

- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/index.css`
- `frontend/src/components/RouteTransition.tsx` (new)
- `frontend/src/components/RouteTransition.test.tsx` (new)
- `frontend/src/layouts/AppLayout.test.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/app/router.test.tsx` if route-level assertions are needed

No backend files or database migrations should change.

## Visual Interpretation

- Initial state:
  - opacity: `0.0`
  - transform: `translateY(8px)`
- Final state:
  - opacity: `1`
  - transform: `translateY(0)`
- Duration: approximately `200ms`
- Easing: smooth ease-out, such as `cubic-bezier(0.22, 1, 0.36, 1)` or a project-standard `ease-out`
- No bounce, scale, blur, rotation, or exit movement
- The transition must not affect sidebar, header, mobile drawer, or auth GIF/card
- The content area should reserve its normal layout space before and during the animation to avoid layout shift
- Xevrion loading components must keep their own existing animation and rendering behavior

## Implementation Requirements

1. Create a reusable `RouteTransition` component that reads the current React Router location.
2. Detect route changes using `location.pathname`.
3. Remount or reapply the enter animation only when `location.pathname` changes.
4. Place the component around `Outlet` in `AppLayout`, inside `<main>`, so the persistent shell remains stable.
5. Optionally reuse it around `Outlet` in `AuthLayout`, while keeping the login GIF and glass card structure unchanged.
6. Use CSS `@keyframes` or a Tailwind class only for the route content wrapper.
7. Apply `prefers-reduced-motion: reduce` so the wrapper has no transform or opacity animation.
8. Do not add a route exit wait, `transitionend` handler, animation timer, or delay before interaction.
9. Do not add any dependency and do not modify `package.json` unless the existing code is found to require it.
10. Keep the existing `<main id="main-content">`, skip link, drawer, logout, role guards, loading behavior, and Xevrion loaders unchanged apart from wrapping the outlet.

## Avoiding Duplicate and Unwanted Animations

- One route transition boundary only; do not animate at both router and layout levels.
- Do not key from `location.search` or `location.hash`.
- Do not key from React Router `location.key`.
- Do not place the transition inside reusable data tables, dialogs, cards, forms, filters, or TanStack Query loading states.
- Local state and server-refetch state changes must not remount the route wrapper.
- Nested routes should use the same outer route boundary and change only once when `pathname` changes.

## Security and Role Behavior

- The transition is presentational and must not change permissions.
- Backend permission enforcement is unchanged.
- `ProtectedRoute` must still return `401`/login behavior based on existing auth state.
- `AdminRoute` must still redirect storekeepers to `/dashboard`.
- The route wrapper must not run before or alter authentication initialization.
- Both admin and storekeeper routes receive the same transition behavior.

## Acceptance Criteria

- Distinct page navigations fade in and slide upward approximately 8px over approximately 200ms.
- The sidebar and top navigation do not move or remount during route changes.
- Nested routes use the transition at the shared content boundary.
- Direct URL navigation and refresh enter with the transition.
- Browser back and forward navigation enter with the transition.
- Authentication redirects preserve existing behavior and do not introduce duplicate or delayed page content.
- Search, filter, pagination, sorting, dialogs, and local form updates do not trigger route animation.
- `prefers-reduced-motion: reduce` disables the animation.
- The route becomes interactive immediately; no exit delay or post-animation interaction lock exists.
- Layout remains stable with no flicker or horizontal overflow.
- Xevrion loaders remain intact and do not animate as route wrappers.
- Existing route, layout, auth, and role tests continue to pass.

## Automated Checks

Add focused tests for:

- A `pathname` change remounts or reapplies the route transition wrapper.
- A search-param-only change does not remount or reapply the route wrapper.
- Nested route navigation reaches the same route transition boundary.
- Authentication redirects still render login or role-protected routes.
- Reduced-motion CSS is present and disables the route animation.
- Existing layout tests confirm persistent shell elements remain outside the animated outlet wrapper.

Minimum commands after implementation:

```powershell
cd D:\Project\Shark\frontend
npm run typecheck
npm run lint
npm run build
npm run test
```

Backend commands are not required because no backend or model behavior changes.

## Manual Test Steps

1. Start the frontend:

```powershell
cd D:\Project\Shark\frontend
npm run dev
```

2. Open `http://localhost:5173/login`.
3. Log in as an admin.
4. Navigate between Dashboard, Products, Categories, Suppliers, Purchase Orders, Stock History, Reports, and Users.
5. Confirm each page content area fades in while moving about 8px upward for roughly 200ms.
6. Confirm the sidebar and top header do not animate, flicker, or remount.
7. Open a nested route such as a product detail, product edit, purchase order detail, or stock document detail.
8. Navigate back and forward in the browser and confirm one enter transition per pathname.
9. Open direct URLs in a new tab or refresh on Dashboard, Products, nested detail pages, Reports, and Users.
10. Confirm direct URL access works with the same enter behavior.
11. Change filters, search text, pagination, sorting, and dialogs on a list page.
12. Confirm the page content itself does not restart or visibly animate for these local updates.
13. Log out and confirm `/login` renders normally.
14. As a storekeeper, open an admin-only URL such as `/users`, `/products/new`, or `/purchase-orders/new`.
15. Confirm the existing redirect to `/dashboard` remains intact.
16. Enable OS/browser reduced-motion mode and repeat navigation.
17. Confirm content appears immediately without fade or slide movement.
18. Watch the browser console and Vite terminal for errors.

At reduced-motion mode, the route wrapper must have no opacity or transform transition.
