## Goal

Add the supplied Xevrion loader set as a reusable SHARK frontend component under the existing shadcn component structure.

This is a component-library integration, not a redesign or behavior change on existing pages. The component will be added without installing a new demo route or replacing an existing loading indicator unless explicitly approved later.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Product context: `PRODUCT.md`
- Approved frontend architecture: `docs/DESIGN.md`, Section 1 and Section 6
- Existing login/loading implementation: `frontend/src/features/auth/pages/LoginPage.tsx`
- Existing component conventions: `frontend/src/components/ui/`
- Skills: `using-superpowers`, `brainstorming`, `frontend-ui-engineering`

Relevant approved design guidance:

- Frontend: React, TypeScript, strict typing, Tailwind CSS, shadcn-style components
- Keep UI minimal and responsive
- Preserve existing authentication behavior and backend permissions
- Accessibility: keyboard-safe controls, visible status text for assistive technology, reduced-motion support

## Existing Code Inspected

- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/lib/utils.ts`
- `frontend/src/app/router.tsx`
- `frontend/src/components/ui/`
- `frontend/package.json`

## Decisions and Assumptions

- Create `frontend/src/components/ui/xevrion-loader-set.tsx` as the canonical reusable component file.
- Preserve the supplied component API and visual behavior, including `Spinner`, `PulseDots`, `IndeterminateBar`, `SkeletonLines`, and `LoaderSet`.
- Do not add an application route or demo page in this integration.
- Do not modify existing login, dashboard, catalog, purchase-order, stock, report, or backend behavior.
- Use the existing `cn` helper and existing Tailwind setup; no external package or asset dependency is required.
- Keep the component styles colocated in the component file, as supplied.
- Use Lucide icons only if a future SHARK integration requires them; this component already uses CSS/SVG and does not need external icons.

## Approaches Considered

1. **Library-only integration**
   - Copy the reusable component into `frontend/src/components/ui/`.
   - It remains available for a later screen integration.
   - Recommended because the supplied request does not identify a target SHARK screen.
2. **Install and wire immediately into `/login`**
   - Replace or supplement the existing submit/loading text.
   - This would change the login UI and would mix a demo component set into an authentication action.
   - Rejected for this request because no placement or visual target was specified.
3. **Add a standalone demo route**
   - Create a route that showcases all loader variants.
   - Adds unnecessary navigation and product surface area.
   - Rejected under the minimal-SHARK scope.

## Files Likely to Change

- `frontend/src/components/ui/xevrion-loader-set.tsx`
- `frontend/src/components/ui/xevrion-loader-set.test.tsx`, if focused component tests can run with the existing Vitest setup

No existing page, route, API, auth, backend, asset, or database file should change.

## Implementation Requirements

### Component Integration

1. Add the supplied loader component with SHARK's `@/lib/utils` import path.
2. Preserve all exported variants:
   - `Spinner`
   - `PulseDots`
   - `IndeterminateBar`
   - `SkeletonLines`
   - `LoaderSet`
3. Preserve the supplied `done`, `doneLabel`, `label`, `title`, `detail`, and `className` props.
4. Keep the component TypeScript-clean under the project's strict configuration.
5. Replace only code that is incompatible with this React/Vite setup, not supplied behavior or visuals.
6. Do not add Unsplash assets; the component does not require images.
7. Do not add external dependencies if the component's supplied implementation already works.

### Accessibility and Motion

1. Preserve `role="status"` and accessible loading/completion labels.
2. Preserve reduced-motion behavior.
3. Keep interactive tiles keyboard accessible and operable with Enter or Space.
4. Do not introduce a focus trap or route-level state.
5. Ensure the supplied live-region text is not swallowed by decorative tile children.

### Responsive Behavior

1. Preserve the supplied 2-column phone layout.
2. Preserve the 4-column container layout once enough width is available.
3. Test at 320px, 375px, 768px, 1024px, and 1440px widths.
4. Do not introduce horizontal overflow.

### Integration Boundary

1. Do not alter `LoginPage`, `AuthLayout`, the router, JWT handling, or any data hook.
2. Do not add the loader set to a page in this change.
3. Do not add demo-only copy or navigation to the SHARK product UI.

## Security Requirements

- No authentication or permission changes.
- No secrets, remote assets, browser storage, or API calls.
- No logging of credentials or tokens.
- The component must remain presentation-only.

## Acceptance Criteria

- `frontend/src/components/ui/xevrion-loader-set.tsx` exists and exports the supplied loader variants.
- Existing project imports resolve through `@/lib/utils`.
- TypeScript and Tailwind can compile the component.
- Spinner, dots, progress, and skeleton variants render and animate.
- Calling `done` updates the loader completion state and accessible label.
- Reduced-motion mode does not produce traveling or rotating animations.
- Loader tiles are keyboard accessible and the finish action works.
- The component works at mobile and desktop widths without horizontal overflow.
- No existing SHARK page or authentication behavior changes.
- Focused tests pass when tests are added.

## Checks to Run

From `frontend/`:

1. `npm run typecheck`
2. `npm run lint`
3. `npm run test -- --run src/components/ui/xevrion-loader-set.test.tsx` if the focused test is added
4. `npm run build`

Backend checks are not required because no backend file or data model will change.

## Exact Manual Test Steps

1. Start the frontend dev server with `npm run dev`.
2. Load a temporary/local code test environment that renders `LoaderSet`, or import each exported loader in a component under development.
3. Confirm all four variants animate.
4. Select/click each tile and confirm it resolves to its completion state, then replay after the supplied delay.
5. Tab to each tile and press Enter or Space; confirm the finish action works from the keyboard.
6. Enable the operating-system reduced-motion setting and confirm loaders do not travel or rotate.
7. Resize the browser to 320px, 375px, 768px, 1024px, and 1440px.
8. Confirm the two-column layout on narrow screens, the multi-column layout at larger container widths, and no horizontal overflow.
9. Watch the Vite terminal and browser console for TypeScript, React, CSS, or accessibility errors.
