## Goal

Update only the SHARK `/login` card styling so it uses a readable semi-transparent black glass surface while preserving the animated GIF background, existing layout, branding, form behavior, validation, and authentication flow.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Product context: `PRODUCT.md`
- Approved frontend architecture: `docs/DESIGN.md`, Section 6
- Existing login implementation: `prompts/auth-section-1g.md`
- Existing animated background implementation: `prompts/login-animated-gif-background.md`
- Existing glassmorphism implementation: `prompts/login-modern-glassmorphism.md`
- Existing transparency fix: `prompts/login-card-transparency-fix.md`
- Skills: `using-superpowers`, `brainstorming`

Relevant approved design guidance:

- `docs/DESIGN.md`, Section 6: React/TypeScript with Tailwind CSS, React Hook Form, Zod, and restrained responsive UI
- `docs/DESIGN.md`, Section 11: public login route and public JWT login flow
- Keep the GIF visible through the card and do not add unrelated UI

## Existing Code Inspected

- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/features/auth/pages/LoginPage.test.tsx`
- `frontend/src/app/router.tsx`
- `frontend/public/bg_login.gif`

## Decisions and Assumptions

- Preserve the existing card width, radius, padding, viewport centering, login copy, form fields, password visibility control, loading state, validation, route protection, and successful navigation.
- Use one explicit card background color: `rgba(0, 0, 0, 0.55)`.
- Use a 6–8px backdrop blur; use `blur(7px)` as the implementation default.
- Use a subtle translucent white border, approximately `border-white/25` to `border-white/35`.
- The animated GIF remains directly visible through the card and receives no full-screen overlay change.
- This is a visual-only change; authentication logic and backend code do not change.

## Files Likely to Change

- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/features/auth/pages/LoginPage.test.tsx`, only if focused class/style assertions need updating

No other component, route, API, auth context, or backend file should change.

## Implementation Requirements

### Login Card

In `AuthLayout`:

1. Replace the existing semi-transparent white card surface with `rgba(0, 0, 0, 0.55)`.
2. Apply `backdrop-filter: blur(7px)` and the same `-webkit-backdrop-filter` value.
3. Keep the card translucent and ensure the animated GIF remains clearly visible through it.
4. Use a subtle translucent white border, such as `border-white/30`.
5. Preserve the existing rounded card shape, width, padding, shadow, centered layout, and viewport behavior.
6. Do not add or strengthen a full-screen dark overlay over the GIF.

### Light Theme Text and Controls

In `LoginPage`:

1. Use light text for the title and subtitle with strong contrast against the black glass surface.
2. Use light white/slate text for labels and field icons.
3. Use dark, translucent input surfaces with clear light text and visible white/slate borders.
4. Preserve readable placeholder contrast.
5. Keep field-level error text recognizable and accessible over the dark surface.
6. Keep the form-level error surface visible and readable.
7. Preserve the leading username/password icons and password visibility icon.
8. Keep visible keyboard focus rings on inputs, password toggle, and submit button.
9. Preserve the existing submit button behavior and loading text.
10. Avoid changing layout spacing or adding new decorative elements.

### Existing Functionality

1. Preserve React Hook Form/Zod validation.
2. Preserve `aria-invalid`, `aria-describedby`, password toggle state, submit disabled state, form-level API errors, and field-level API errors.
3. Preserve successful navigation to `/dashboard`.
4. Preserve reduced-motion behavior for the GIF.

## Business Rules That Apply

- Login remains public.
- Storekeeper and admin authentication behavior remains unchanged.
- No sales, profit/revenue, stock, purchase-order, catalog, or role behavior is introduced.
- Frontend role and auth state do not replace backend permission authority.

## Security Requirements

- Do not alter JWT storage or login API behavior.
- Keep the refresh token in `localStorage` and the access token in memory.
- Do not log, expose, or render tokens or passwords.
- No remote asset or secret should be introduced.
- Keep all authentication validation backed by the existing backend.

## Visual Interpretation

- Surface mode: Operate.
- Card: translucent black glass, `rgba(0, 0, 0, 0.55)`, 7px blur, subtle translucent white border, restrained depth.
- Typography: existing login hierarchy, restyled with white and light-slate text for contrast.
- Labels: light and legible, not greyed below WCAG-accessible contrast.
- Inputs: dark translucent surfaces with light text and clear light borders/focus rings.
- Icons: light slate or white with adequate contrast.
- Button: retain the existing restrained primary action treatment and ensure text remains readable.
- Background: the animated GIF remains the primary visual world and stays visible through the card.
- Layout: unchanged dimensions and spacing.
- Responsiveness: no horizontal overflow at 320px, 375px, 768px, 1024px, or 1440px widths.

## Acceptance Criteria

- `/login` retains the existing animated GIF background.
- The login card uses `rgba(0, 0, 0, 0.55)` as its starting surface.
- The card uses a 6–8px backdrop blur.
- The card has a subtle translucent white border.
- The title, subtitle, labels, icons, inputs, errors, toggle, and submit button use a coherent light theme with good contrast.
- The GIF remains clearly visible through the card across changing frames.
- Existing layout, card width, branding, and card position remain unchanged.
- Password reveal/hide behavior remains functional.
- Username/password validation and form/API errors remain unchanged.
- Successful login still navigates to `/dashboard`.
- Keyboard focus remains visible and logical.
- Mobile and desktop layouts have no horizontal overflow.
- Reduced-motion behavior remains intact.
- No unrelated UI or authentication logic changes.
- Focused login and auth-layout tests pass.

## Checks to Run

From `frontend/`:

1. `npm run test -- --run src/features/auth/pages/LoginPage.test.tsx src/layouts/AuthLayout.test.tsx`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run build`

Backend check remains in scope if implementation is later extended beyond the frontend; no backend change is required for this request.

## Exact Manual Test Steps

1. Start Django and Vite if testing live login.
2. Open `http://localhost:5173/login`.
3. Confirm the card is translucent black, not white or grey.
4. Confirm the card blur is subtle and the GIF remains clearly visible through it.
5. Confirm the card border is light and translucent.
6. Confirm the title, subtitle, labels, icons, input text, and submit button are light and readable.
7. Type in both fields and confirm text remains visible and input borders/focus rings are clear.
8. Reveal and hide the password and confirm the icon and accessible name update.
9. Submit empty fields and confirm existing validation appears.
10. Submit a wrong password and confirm the existing form-level error appears.
11. Submit valid admin and storekeeper credentials and confirm navigation to `/dashboard`.
12. Resize to 320px, 375px, 768px, 1024px, and 1440px widths.
13. Confirm no horizontal overflow or clipped fields.
14. Enable reduced-motion mode and confirm the login remains usable.
15. Watch both Django and Vite terminals for errors.
