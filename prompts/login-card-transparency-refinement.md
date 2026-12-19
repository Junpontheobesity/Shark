## Goal

Refine the SHARK `/login` form by reducing the visual strength of the current black glass treatment without changing the animated GIF, layout, copy, authentication behavior, or form functionality.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Product context: `PRODUCT.md`
- Approved design specification: `docs/DESIGN.md`
- Existing login implementation: `prompts/login-card-black-glass.md`
- Existing login transparency fix: `prompts/login-card-transparency-fix.md`
- Skills: `using-superpowers`, `brainstorming`, `impeccable`
- Impeccable playbook: `quieter` and `craft-floor`

## Existing Code Inspected

- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/features/auth/pages/LoginPage.test.tsx`
- `frontend/public/bg_login.gif`

## Decisions and Assumptions

- Preserve the login card's width, height, radius, padding, viewport centering, and existing form content.
- Interpret the feedback as: keep the black transparent glass identity, but make it lighter and less visually dominant.
- Use `rgba(0, 0, 0, 0.40)` for the card surface instead of the current `0.55`.
- Use `blur(5px)` instead of `blur(7px)`, keeping blur functional but less obscuring.
- Use `bg-black/25` for inputs instead of `bg-black/35`.
- Preserve the animated GIF and remove no existing assets or sections.
- Do not change authentication, validation, route protection, JWT handling, or backend code.

## Approaches Considered

1. **Reduce only card density**: lower card opacity and blur while retaining strong input surfaces.
   - Keeps the current layout and readable controls.
   - Rejected as insufficient because the inputs may remain heavier than the card.
2. **Lighten the entire glass treatment consistently**: reduce card opacity, blur, and input opacity together.
   - Reduces the black wash across the form while preserving hierarchy and GIF visibility.
   - Recommended: this directly addresses the reported visual weight.
3. **Replace black glass with a light glass card**:
   - Would change the incumbent visual identity and text/icon contrast strategy.
   - Rejected as a redesign outside this narrow refinement.

## Files Likely to Change

- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- Focused login tests only if style assertions need updating

No backend, route, auth context, API, or unrelated frontend files should change.

## Implementation Requirements

### Login Card

- Change the card background from `rgba(0, 0, 0, 0.55)` to `rgba(0, 0, 0, 0.40)`.
- Change backdrop blur from `7px` to `5px`; update both `backdropFilter` and `WebkitBackdropFilter`.
- Preserve the translucent white border, card radius, spacing, shadow, width, and viewport positioning.
- Do not add a full-screen overlay or further decorative effects.
- Keep the GIF visible through the card and outside it.

### Form Controls

- Change username and password inputs from `bg-black/35` to `bg-black/25`.
- Preserve light text, placeholders, borders, icons, validation text, focus rings, password reveal button, loading state, and submit behavior.
- Preserve visible focus and accessible contrast; body and placeholder text must remain at least 4.5:1 contrast.
- Do not change copy or add decoration.

### Existing Functionality

- Preserve React Hook Form and Zod validation.
- Preserve `aria-invalid`, `aria-describedby`, password visibility, submit loading/disabled behavior, API errors, and successful navigation.
- Preserve reduced-motion behavior for the GIF.
- Preserve responsiveness at 320px, 375px, 768px, 1024px, and 1440px widths.

## Business Rules That Apply

- Login remains public.
- Storekeeper and admin authentication behavior remains unchanged.
- Frontend role and auth state do not replace backend permission authority.

## Security Requirements

- Do not alter JWT storage or login API behavior.
- Keep refresh tokens in `localStorage` and access tokens in memory.
- Do not log, expose, or render passwords or tokens.

## Visual Interpretation

- Surface mode: Operate.
- Goal: quieter, more transparent black glass.
- Card: translucent black surface at 40% opacity, subtle 5px blur, restrained white border and depth.
- Inputs: lighter translucent black at 25% opacity.
- Hierarchy: title, labels, and controls remain readable anchors; no single surface competes with the GIF.
- Typography, spacing, and layout remain unchanged.
- Mobile: retain no horizontal overflow and preserve touch targets.

## Acceptance Criteria

- `/login` retains the animated GIF background.
- The card is visibly lighter and less dominant than the current 55% black surface.
- Card blur is 5px and the GIF remains clearly visible through it.
- Input surfaces are lighter than before but keep clear text and borders.
- Title, subtitle, labels, icons, placeholders, errors, and button remain readable.
- Existing layout, card position, copy, spacing, authentication, validation, and password reveal behavior remain unchanged.
- Keyboard focus remains visible.
- No unrelated UI or backend changes occur.
- Focused login and auth-layout tests pass.

## Checks to Run

From `frontend/`:

1. `npm run test -- --run src/features/auth/pages/LoginPage.test.tsx src/layouts/AuthLayout.test.tsx`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run build`

## Exact Manual Test Steps

1. Start the Django and Vite servers.
2. Open `http://localhost:5173/login`.
3. Confirm the black card is visibly lighter and less opaque than before.
4. Confirm the GIF remains clearly visible through the card across changing frames.
5. Confirm the input fields are lighter but retain strong text and border contrast.
6. Type text and reveal/hide the password; confirm normal behavior.
7. Submit empty fields and confirm existing validation.
8. Submit invalid credentials and confirm the existing form-level error.
9. Submit valid admin and storekeeper credentials and confirm navigation to `/dashboard`.
10. Resize to 320px, 375px, 768px, 1024px, and 1440px widths.
11. Confirm no horizontal overflow or clipped content.
12. Watch both Django and Vite terminals for errors.
