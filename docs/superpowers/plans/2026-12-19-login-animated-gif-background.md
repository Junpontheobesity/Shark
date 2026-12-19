# Login Animated GIF Background Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the supplied animated GIF as the full-screen, mobile-safe background of the existing SHARK login page.

**Architecture:** Keep the change entirely in the public auth layout. Use a decorative local `<img>`, a subtle overlay, and a centered existing card; do not modify auth state or login behavior.

**Tech Stack:** React, TypeScript, React Router, Tailwind CSS, Vitest, React Testing Library.

**Spec:** `prompts/login-animated-gif-background.md`

## Global Constraints

- Preserve existing login copy, form behavior, route guards, and authentication API behavior.
- Use the exact supplied GIF locally with no remote URL.
- Preserve the semantic `<main>` landmark and existing login card width.
- Hide the animation under `prefers-reduced-motion`.
- Do not add unrelated UI or backend changes.

## Review Focus

- Full-viewport mobile coverage: the GIF must remain cover-cropped without shifting the centered card.
- Reduced-motion behavior: the GIF must not animate for motion-sensitive users.
- Accessibility: decorative image has empty alt text and is excluded from the accessibility tree.
- Error/loading states: login behavior must remain unchanged.
- Asset loading: the local GIF must exist and load at `/bg_login.gif`.

---

### Task 1: Add the login background asset and layout

**Files:**
- Create: `frontend/public/bg_login.gif`
- Modify: `frontend/src/layouts/AuthLayout.tsx`
- Test: `frontend/src/layouts/AuthLayout.test.tsx`

**Interfaces:**
- Consumes: existing `Outlet` route content and `/login` route.
- Produces: `/login` full-viewport background and unchanged centered auth card.

- [ ] **Step 1: Copy the exact supplied GIF to `frontend/public/bg_login.gif`.**

Run: `Copy-Item 'C:\Users\kkun0\Downloads\bg_login.gif' 'D:\Project\Shark\frontend\public\bg_login.gif' -Force`

Expected: the public asset exists and is a GIF file.

- [ ] **Step 2: Run the focused auth-layout test and verify the new background assertion fails.**

Run: `cd frontend && npm run test -- --run src/layouts/AuthLayout.test.tsx`

Expected: FAIL because `AuthLayout` does not yet render `img[src="/bg_login.gif"]`.

- [ ] **Step 3: Update `AuthLayout` to render the local GIF behind a subtle overlay and existing card.**

Use a decorative `<img>` with `src="/bg_login.gif"`, `alt=""`, `aria-hidden="true"`, fixed positioning, `h-full w-full object-cover object-center`, and `motion-reduce:hidden`.

Use fixed inset background classes for the dark overlay and keep the existing card section at `z-10`.

- [ ] **Step 4: Run the focused auth-layout test.**

Run: `cd frontend && npm run test -- --run src/layouts/AuthLayout.test.tsx`

Expected: PASS.

- [ ] **Step 5: Run login and auth-layout tests, typecheck, lint, and build.**

Run:

```powershell
cd frontend
npm run test -- --run src/features/auth/pages/LoginPage.test.tsx src/layouts/AuthLayout.test.tsx
npm run typecheck
npm run lint
npm run build
```

Expected: all commands pass.
