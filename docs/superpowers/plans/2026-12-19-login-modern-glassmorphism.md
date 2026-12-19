# Modern Glassmorphism Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Polish the SHARK login form with a readable glassmorphism card, leading icons, and an accessible password visibility toggle.

**Architecture:** Keep the existing GIF background in `AuthLayout` and refine only the auth card shell. Put password visibility state and icons in `LoginPage`; preserve the existing React Hook Form submit and auth API flow.

**Tech Stack:** React, TypeScript, React Router, Tailwind CSS, Lucide icons, Vitest, React Testing Library.

**Spec:** `prompts/login-modern-glassmorphism.md`

## Global Constraints

- Preserve existing login copy, validation text, auth API behavior, navigation, and route guards.
- Keep the animated GIF background and reduced-motion behavior unchanged.
- Use a moderate semi-transparent card with backdrop blur, soft border, and soft shadow.
- Preserve accessible labels, field associations, keyboard focus, and 44px password-toggle hit area.
- Do not modify unrelated pages or backend code.

## Review Focus

- Password reveal state: typing a password and toggling the control must switch input type and accessible name.
- Validation states: reveal controls must not remove field-level or form-level error associations.
- Loading state: the submit button must remain disabled and show "Signing in..." while submitting.
- Responsive layout: the card and controls must remain usable at 320px and wide desktop sizes.
- Reduced motion and GIF coverage: the existing background behavior must remain intact.

---

### Task 1: Add password visibility behavior

**Files:**
- Modify: `frontend/src/features/auth/pages/LoginPage.tsx`
- Test: `frontend/src/features/auth/pages/LoginPage.test.tsx`

**Interfaces:**
- Consumes: existing `register('password')`, `errors.password`, and `isSubmitting`.
- Produces: `showPassword` local state and a password-toggle button with `type="button"`, accessible label, and `aria-pressed`.

- [ ] **Step 1: Add failing tests for password reveal and hide behavior.**

Add a test that:

1. Types `secret-password` into the password field.
2. Confirms the input starts with `type="password"`.
3. Clicks a button named `Show password`.
4. Confirms the input becomes `type="text"`.
5. Confirms the button name becomes `Hide password`.
6. Clicks it again and confirms the input returns to `type="password"`.

- [ ] **Step 2: Run the focused login test and verify it fails.**

Run: `cd frontend && npm run test -- --run src/features/auth/pages/LoginPage.test.tsx`

Expected: FAIL because the password-toggle button does not exist.

- [ ] **Step 3: Add password visibility state and the accessible toggle control.**

Import `Eye`, `EyeOff` from `lucide-react` and `useState` already exists.

Add `const [showPassword, setShowPassword] = useState(false)` and wrap the password input with a relative container.

Render a 44px square `type="button"` control with `aria-label={showPassword ? 'Hide password' : 'Show password'}` and `aria-pressed={showPassword}`.

Set the input `type={showPassword ? 'text' : 'password'}` and preserve `register('password')`.

- [ ] **Step 4: Run the focused login test.**

Run: `cd frontend && npm run test -- --run src/features/auth/pages/LoginPage.test.tsx`

Expected: PASS.

### Task 2: Polish the auth card and login form

**Files:**
- Modify: `frontend/src/layouts/AuthLayout.tsx`
- Modify: `frontend/src/features/auth/pages/LoginPage.tsx`
- Test: `frontend/src/features/auth/pages/LoginPage.test.tsx`
- Test: `frontend/src/layouts/AuthLayout.test.tsx`

**Interfaces:**
- Consumes: existing GIF, `Outlet`, login form state, and Lucide icon exports.
- Produces: glass card surface and icon-labeled username/password controls.

- [ ] **Step 1: Add failing layout assertions for the glass card surface.**

Update `AuthLayout.test.tsx` to assert that the login card includes `backdrop-blur-xl` and `bg-white/85`.

- [ ] **Step 2: Run the auth-layout test and verify it fails.**

Run: `cd frontend && npm run test -- --run src/layouts/AuthLayout.test.tsx`

Expected: FAIL because the card is currently solid white.

- [ ] **Step 3: Apply the glass card treatment and preserve existing markup semantics.**

In `AuthLayout`, change the card classes to include:

- `bg-white/85`
- `backdrop-blur-xl`
- `border-white/50`
- `shadow-[0_16px_48px_-12px_rgba(15,23,42,0.45)]`
- `rounded-2xl`

Preserve `relative z-10`, `w-full max-w-md`, and `p-6`.

- [ ] **Step 4: Refine the login form markup and icons.**

In `LoginPage`:

- Import `LockKeyhole`, `UserRound`, `Eye`, `EyeOff`.
- Keep the same heading and subtitle copy.
- Add a leading icon container to each input.
- Keep the password toggle in the right edge.
- Refine spacing and transitions with existing Tailwind conventions.
- Preserve error alerts, field errors, submit loading state, and API logic.

- [ ] **Step 5: Run focused login/auth tests and verify pass.**

Run:

```powershell
cd frontend
npm run test -- --run src/features/auth/pages/LoginPage.test.tsx src/layouts/AuthLayout.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Run typecheck, lint, build, and visual verification.**

Run:

```powershell
cd frontend
npm run typecheck
npm run lint
npm run build
npm run dev
```

Expected: typecheck and build pass; lint reports no new errors.

Capture `/login` at 1440×900 and 375×812 and inspect card readability, overflow, focus, and the existing GIF.
