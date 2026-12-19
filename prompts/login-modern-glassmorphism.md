# SHARK Modern Glassmorphism Login

## Goal

Polish the existing SHARK login form into a clean, modern glassmorphism design while preserving the animated GIF background, login copy, authentication behavior, validation, route protection, and all unrelated application UI.

The change is limited to `AuthLayout` and `LoginPage` plus focused tests.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Product context: `PRODUCT.md`
- Approved frontend architecture: `docs/DESIGN.md`, Section 6
- Existing login implementation: `prompts/auth-section-1g.md`
- Existing animated background implementation: `prompts/login-animated-gif-background.md`
- Skill: `impeccable`
- Skill: `using-superpowers`
- Skill: `brainstorming`
- Impeccable guidance: `reference/polish.md`

## Existing Code Inspected

- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/features/auth/pages/LoginPage.test.tsx`
- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/features/auth/schemas.ts`
- `frontend/src/features/auth/api.ts`
- `frontend/src/features/auth/context.tsx`
- `frontend/public/bg_login.gif`

## Decisions and Assumptions

- Preserve the existing login title, subtitle, field labels, submit text, loading text, validation text, and navigation to `/dashboard`.
- Use a moderate glass effect, not a full translucent/blur-heavy treatment that makes the GIF difficult to read through.
- Use Lucide icons already available in the project: `UserRound`, `LockKeyhole`, `Eye`, and `EyeOff`.
- Add a password visibility toggle to the existing password field. It must be keyboard accessible and announce its action through an accessible name.
- Keep the card restrained and centered. Do not add new factual copy, branding claims, decorative cards, or a second login panel.
- Preserve the existing GIF and reduced-motion behavior in `AuthLayout`.

## Files Likely to Change

- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/features/auth/pages/LoginPage.test.tsx`
- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`, only if the layout assertion needs updating

No backend, API, auth context, route, catalog, dashboard, or unrelated component files should change.

## Implementation Requirements

### Login Card

In `AuthLayout`:

1. Make the existing login card semi-transparent with `bg-white/85` or an equivalent restrained semi-transparent surface.
2. Add `backdrop-blur-xl` and preserve readability with an opaque text hierarchy and clear input surfaces.
3. Use a soft 1px white/slate border and a subtle soft shadow with non-zero offset and blur.
4. Keep a 12px to 16px card radius.
5. Preserve responsive width and mobile padding.

Do not use gradient text, neon accents, hard offset shadows, nested cards, or oversized glass containers.

### Header

In `LoginPage`:

1. Preserve `Login` and `Sign in to your SHARK account.` as the existing copy.
2. Refine the header hierarchy so the title is clear and the subtitle is restrained.
3. Keep a tight relationship between the header and form.

### Inputs

1. Keep username and password labels and field associations intact.
2. Add a leading username icon and a leading password icon inside the inputs.
3. Use a readable `bg-white/90` or `bg-white/95` input surface.
4. Preserve existing `aria-invalid` and `aria-describedby` behavior.
5. Add a visible, keyboard focusable password visibility button inside the password field on the right.
6. Toggle the password input type between `password` and `text`.
7. Use `Eye` for "Show password" and `EyeOff` for "Hide password".
8. Keep icon-only controls at least 44px tall and 44px wide or provide an equivalent 44px hit area.

### Errors and Loading

1. Preserve field-level and form-level error rendering and text.
2. Keep form alerts readable against the glass card.
3. Preserve the submit button disabled state and "Signing in..." loading text.
4. Add restrained hover and focus transitions to inputs and the submit button.
5. Do not introduce animation that distracts from the login task.

### Submit Button

1. Keep the existing dark professional button style or refine it to a stronger SaaS-primary treatment.
2. Preserve full width and `isSubmitting` behavior.
3. Include visible default, hover, focus, active, and disabled states.
4. Keep white text readable and maintain accessible contrast.

### Responsive and Motion

1. Test at 320px, 375px, 768px, 1024px, and 1440px widths.
2. No horizontal overflow.
3. Card and fields remain usable in portrait and landscape.
4. The GIF remains full-viewport and cover-cropped.
5. `prefers-reduced-motion` hides the GIF and keeps the login interaction static.
6. Hover transitions must not depend on hover for functionality.

## Business Rules That Apply

- Login is public.
- No stock, sales, revenue, profit, purchase-order, catalog, or role behavior is introduced.
- Frontend only hides or presents state; backend role/auth authority is unchanged.

## Security Requirements

- Do not log or render token values.
- Preserve access token memory-only behavior and refresh token localStorage behavior.
- Do not alter login API calls or backend error handling.
- Password visibility toggle must not expose the password in logs or DOM text.
- Keep only public assets and public configuration in the frontend bundle.

## Visual Interpretation

- Surface mode: Operate.
- Goal: direct, readable sign-in on a visually richer animated background.
- Card: semi-transparent white glass surface, subtle 1px border, restrained blur, soft depth.
- Typography: existing slate/black hierarchy, no new display face.
- Inputs: clear white surfaces with leading icons and strong focus rings.
- Button: restrained dark primary action.
- Background: existing animated GIF remains the visual world.
- Spacing: compact task grouping, generous card padding, no oversized form.
- The card must remain readable over bright, dark, and changing GIF frames.

## Acceptance Criteria

- `/login` keeps the existing animated GIF background.
- The login card is visibly semi-transparent with a subtle backdrop blur.
- The card has a soft border and subtle shadow.
- Username and password fields remain clearly readable.
- Leading field icons and password visibility icon are visible and coherent.
- Password visibility toggles correctly and updates the button accessible name.
- Existing validation and backend login errors remain unchanged.
- Successful login still navigates to `/dashboard`.
- Loading and disabled submit states remain unchanged.
- The page is keyboard accessible with logical tab order and visible focus.
- Mobile and desktop layouts have no horizontal overflow.
- Reduced-motion behavior remains intact.
- No unrelated UI or auth logic changes.
- Existing login and layout tests pass.

## Checks to Run

From `frontend/`:

1. `npm run test -- --run src/features/auth/pages/LoginPage.test.tsx src/layouts/AuthLayout.test.tsx`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run build`
5. `npm run dev`

## Exact Manual Test Steps

1. Start Django and Vite if testing live login.
2. Open `http://localhost:5173/login`.
3. Confirm the card appears semi-transparent with subtle backdrop blur and soft depth.
4. Confirm the title, subtitle, username field, password field, and sign-in button remain readable.
5. Confirm the username and password leading icons fit without obscuring text.
6. Type a password, click the eye button, and confirm the password becomes visible.
7. Click again and confirm the password is hidden.
8. Tab through the page and confirm visible focus on both fields, the password toggle, and the submit button.
9. Submit empty fields and confirm existing inline validation text appears.
10. Submit a wrong password and confirm the existing form-level error appears.
11. Submit valid admin and storekeeper credentials and confirm navigation to `/dashboard`.
12. Resize to 320px, 375px, 768px, 1024px, and 1440px.
13. Confirm no horizontal overflow or clipped fields.
14. Enable reduced-motion mode and confirm the GIF is hidden and the login remains usable.
15. Watch both Django and Vite terminals for errors.
