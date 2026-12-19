# SHARK Login Animated GIF Background

## Goal

Add the supplied animated GIF as the full-screen background of the SHARK login page while preserving the existing login layout, branding, form behavior, validation, and authentication flow.

The change is limited to the public login/auth shell. It must not alter dashboard components, route guards, authentication API behavior, or unrelated pages.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Product context: `PRODUCT.md`
- Approved frontend architecture and responsive/usability requirements: `docs/DESIGN.md`
- Existing authentication implementation and login behavior: `prompts/auth-section-1g.md`
- Skill: `impeccable`
- Skill: `using-superpowers`
- Skill: `brainstorming`

Relevant approved design guidance:

- `docs/DESIGN.md`, Section 6: React/TypeScript frontend architecture and `AuthLayout`
- `docs/DESIGN.md`, frontend usability: responsive down to tablet and clear loading/error states
- `docs/DESIGN.md`, security: public login, refresh token in localStorage, backend role authority

## Existing Code Inspected

- `frontend/src/layouts/AuthLayout.tsx`: current public auth shell centered over a neutral slate background
- `frontend/src/features/auth/pages/LoginPage.tsx`: existing SHARK login heading, subtitle, inputs, validation, submit state, and API error handling
- `frontend/src/features/auth/pages/LoginPage.test.tsx`: login validation and backend error tests
- `frontend/src/layouts/AuthLayout.test.tsx`: auth layout/main landmark test
- `frontend/src/app/router.tsx`: `/login` uses `AuthLayout`
- `frontend/src/index.css`: Tailwind CSS entry
- `frontend/public/`: currently contains only `favicon.svg` and `icons.svg`
- The requested `assets/gifs/bg_login` source is referenced by the Impeccable skill context but is not present in the inspected frontend public assets or visible at that skill asset path.

## Decisions and Assumptions

- Preserve the existing login card structure and copy: "Login", "Sign in to your SHARK account.", "Username", "Password", and "Sign in".
- Preserve the current React Hook Form/Zod validation and typed API login behavior.
- Add the background only in `AuthLayout`; do not duplicate it in `LoginPage`.
- Use a local static GIF so the login page does not depend on a third-party network URL.
- The expected asset name is `frontend/public/bg_login.gif`.
- Because the source GIF could not be found locally during recon, implementation must verify that the supplied GIF is available and must not silently substitute a gradient, illustration, placeholder, or unrelated image.
- Add no animated entrance, card hover effect, or other decorative motion. The GIF itself provides the only intended motion.
- A subtle dark overlay may be used only to improve form readability; it must not obscure the image entirely or reduce contrast below accessible levels.
- Keep the existing neutral SHARK branding and restrained form presentation.

## Files Likely to Change

- `frontend/src/layouts/AuthLayout.tsx`
- `frontend/src/layouts/AuthLayout.test.tsx`
- `frontend/src/index.css`, only if a reusable or pseudo-element style is cleaner than Tailwind utilities
- `frontend/public/bg_login.gif` to be created/copied if the supplied source GIF is available

No authentication, API, route, or backend files should change.

## Implementation Requirements

### Asset

1. Use the supplied animated GIF from `assets/gifs/bg_login` in the login background.
2. Copy or reference the exact GIF as `frontend/public/bg_login.gif`.
3. Confirm the file is an animated GIF and that it is suitable for full-screen looping playback.
4. Do not fetch or hotlink a remote GIF.
5. Do not add a separate poster/placeholder asset unless needed for visual fallback; if it is needed, it must be derived from the supplied asset and included in scope.

### Layout and Background

1. Update `AuthLayout` so the login page fills the viewport height using `min-h-svh`.
2. Render the GIF as a fixed or absolute full-screen element covering the viewport.
3. Use `object-cover`, `object-position: center`, or equivalent behavior so it covers desktop and mobile screens without empty bars.
4. Keep the existing `<main>` semantic landmark and keep the `<Outlet />` login card centered.
5. Add an overlay only if required for readability, using a restrained dark semi-transparent layer.
6. Preserve the existing card width and centered layout. The card should remain readable and usable over every animated frame.
7. Ensure the GIF does not intercept pointer events or keyboard focus.
8. Respect `prefers-reduced-motion`:
   - pause or remove the animated effect for users who request reduced motion
   - use a static presentation based on the supplied GIF or a neutral fallback, not unrequested motion

### Existing Login Preservation

1. Do not alter `LoginPage` copy or form behavior unless a test exposes a compatibility issue.
2. Preserve React Hook Form/Zod validation, field-level errors, form-level errors, submit loading state, and navigation to `/dashboard`.
3. Preserve visible keyboard focus, labels, `aria-invalid`, and `aria-describedby`.
4. Preserve the public `/login` route and auth layout routing.

### Responsive Behavior

Test at least:

- 320px mobile portrait
- 375px mobile portrait
- 768px tablet portrait
- 1024px tablet landscape
- 1440px desktop

Requirements:

- no horizontal overflow
- card remains fully visible with appropriate viewport padding
- background covers the viewport at all sizes and orientations
- the card does not require a hover state
- touch targets remain usable
- browser chrome and viewport resizing do not leave a blank background strip

## Business Rules That Apply

- Login is public.
- No sales, profit/revenue, stock, ledger, serial, or purchase-order behavior is introduced.
- This change does not affect role permissions or route security.

## Security Requirements

- The GIF is a local public asset only.
- Do not add secrets or credentials to asset names or markup.
- Do not alter refresh-token storage or access-token behavior.
- Do not alter the backend role authority or route guards.
- Do not use `dangerouslySetInnerHTML`, inline remote CSS, or remote GIF URLs.

## Visual Interpretation

- Surface mode: Operate for the login task, with the supplied GIF as the only full-screen visual world.
- Preserve the existing card as the primary task surface. The background must support it rather than compete with it.
- Keep the card readable: existing white/slate styling may remain, with the dark overlay used only if needed.
- Card elevation should remain restrained: a border and soft shadow are acceptable; do not add ghost cards or nested cards.
- Keep existing type scale and spacing; do not add kickers, section numbers, or new decorative copy.
- The GIF should loop smoothly and be cropped naturally. Do not stretch it or show a transformed/low-detail replacement.

## Acceptance Criteria

- `/login` displays the supplied animated GIF as a full-screen loop.
- The GIF covers the viewport on desktop and mobile without a blank gap or stretched distortion.
- The existing login card remains visually distinct and readable on bright and dark frames.
- The existing username/password fields and submit flow still work.
- Validation and backend login errors remain unchanged.
- Successful login still navigates to `/dashboard`.
- The page remains keyboard accessible and works with visible focus.
- Reduced-motion users receive a static or paused presentation.
- No unrelated UI or authentication files change.
- Existing login and auth-layout Vitest tests pass.
- Frontend typecheck, lint, and build pass.

## Checks to Run

From `frontend/` after implementation:

1. `npm run typecheck`
2. `npm run lint`
3. `npm run test -- --run src/features/auth/pages/LoginPage.test.tsx src/layouts/AuthLayout.test.tsx`
4. `npm run build`
5. `npm run dev`

If the change introduces or modifies test behavior beyond the layout test, add only focused assertions needed for the background/overlay semantics.

## Exact Manual Test Steps

1. Start the backend if login submission is to be tested:

   ```powershell
   cd backend
   python manage.py runserver
   ```

2. Start the frontend:

   ```powershell
   cd frontend
   npm run dev
   ```

3. Open `http://localhost:5173/login`.
4. Confirm the supplied GIF fills the entire viewport and loops.
5. Confirm the existing SHARK login card is centered and readable over changing GIF frames.
6. Resize to 320px, 375px, 768px, 1024px, and 1440px widths.
7. Check portrait and landscape mobile orientations for overflow or clipping of the login card.
8. Submit empty fields and confirm existing inline validation remains visible.
9. Submit valid admin and storekeeper credentials and confirm successful navigation to `/dashboard`.
10. Submit a wrong password and confirm the existing form-level API error remains visible.
11. Tab through the page and confirm the username, password, and submit controls retain visible focus and a logical tab order.
12. Enable reduced-motion mode in the browser and confirm the background pauses or becomes static.
13. Watch the Django and Vite terminals for runtime or asset-loading errors.
