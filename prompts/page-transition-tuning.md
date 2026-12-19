# Page Transition Tuning

## Goal

Tune the existing SHARK application-wide page enter animation to feel smoother and more relaxed without changing routing or component structure.

## Skills and Design Docs Read

- `AGENTS.md`
- `docs/DESIGN.md`
- Emil Kowalski `animate` skill
- Existing approved application-wide page-transition prompt and implementation

## Existing Code Inspected

- `frontend/src/index.css`
- `frontend/src/components/RouteTransition.tsx`
- `frontend/src/components/RouteTransition.test.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `prompts/application-wide-page-transitions.md`

## Decisions and Assumptions

- This is a CSS-only tuning of the existing route-enter keyframe.
- Keep native CSS and make no dependency or package changes.
- Keep the same route transition boundary and pathname-based remount behavior.
- Keep the same enter-only opacity-and-transform animation.
- No exit animation, delay, timer, or interaction lock is allowed.

## Files Likely to Change

- `frontend/src/index.css`

No routing, layout, auth, backend, or test implementation files should need changes.

## Implementation Requirements

1. Change the route-enter keyframe start state from `translateY(8px)` to `translateY(6px)`.
2. Keep the keyframe end state at `opacity: 1` and `transform: translateY(0)`.
3. Change the `.route-transition` animation duration from `200ms` to `350ms`.
4. Keep `opacity: 0` at the start and `opacity: 1` at the end.
5. Preserve `cubic-bezier(0.23, 1, 0.32, 1)`.
6. Preserve the existing `prefers-reduced-motion: reduce` override.
7. Do not modify `RouteTransition.tsx`, `AppLayout.tsx`, router code, or auth routing.
8. Do not add dependencies or any animation library.

## Visual Interpretation

- Initial state: opacity `0`, translate upward from `6px`.
- Final state: opacity `1`, translate `0`.
- Duration: `350ms`.
- Easing: `cubic-bezier(0.23, 1, 0.32, 1)`.
- The persistent app shell remains outside the wrapper.
- Reduced-motion mode remains immediate and static.

## Business Rules

- No backend or inventory behavior changes.
- No authentication or role behavior changes.

## Security Requirements

- No secrets, auth state, permissions, or backend routes are affected.

## Acceptance Criteria

- `.route-transition` uses `route-enter 350ms cubic-bezier(0.23, 1, 0.32, 1)`.
- `route-enter` starts at `opacity: 0` and `translateY(6px)`.
- `route-enter` ends at `opacity: 1` and `translateY(0)`.
- Query-string-only and local-state changes do not remount or restart the wrapper.
- Route shell and persistent navigation do not move.
- No exit animation or delay is introduced.
- Reduced-motion mode keeps the route wrapper static.
- Navigation does not appear perceptibly slow or delayed.

## Checks to Run

Frontend:

```powershell
cd D:\Project\Shark\frontend
npm run typecheck
npm run lint
npm run build
npm run test
```

## Manual Test Steps

1. Start the frontend and log in as an admin.
2. Navigate between Dashboard, Products, Categories, Suppliers, Purchase Orders, Stock History, Reports, and Users.
3. Confirm the content fades in and moves upward only 6px over 350ms.
4. Confirm navigation feels smooth and still becomes interactive immediately.
5. Confirm the sidebar, header, and mobile drawer do not move.
6. Navigate back and forward and open a nested route.
7. Change a query parameter or filter and confirm the route wrapper does not restart.
8. Enable OS/browser reduced-motion mode and navigate.
9. Confirm content appears immediately without fade or translate movement.
10. Watch the Vite terminal and browser console for errors.
