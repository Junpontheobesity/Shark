# Clean Minimal Sign-in Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a reusable SHARK-styled sign-in component and use it in the existing username/password login flow without changing authentication behavior.

**Architecture:** Keep `LoginPage` as the owner of React Hook Form, validation, API errors, pending state, and navigation. The shared UI component receives the existing form elements and presentation state via typed props, rendering the compact brand/form surface with accessible controls.

**Tech Stack:** React 19, TypeScript, React Hook Form, Tailwind CSS 4, lucide-react, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-21-clean-minimal-sign-in-design.md`

## Global Constraints

- Component path is `frontend/src/components/ui/clean-minimal-sign-in.tsx`; stylesheet entry is `frontend/src/index.css`.
- Keep SHARK's username/password API contract, GIF-backed dark login visual, Inter typography, brand mark, and existing 44px control height.
- Preserve validation, server-error mapping, pending state, password visibility, navigation, and reduced-motion behavior.
- Do not add social login, forgot-password, demo alerts, remote assets, routes, dependencies, API changes, or backend changes.
- Preserve unrelated dirty worktree changes.

## Review Focus

- API field errors versus form-level errors remain distinguishable and announced — existing LoginPage tests cover this.
- Form submission by Enter continues to work — existing successful-login test covers this.
- Pending submission cannot be submitted repeatedly — existing pending-state test covers disabled state.
- Password reveal does not change tab order or lose input value — existing keyboard and reveal tests cover this.
- At 320px width and with long validation text, the form remains reachable without horizontal overflow — use existing layout behavior and run browser viewport verification.

---

### Task 1: Create reusable sign-in presentation

**Files:**
- Create: `frontend/src/components/ui/clean-minimal-sign-in.tsx`
- Test: `frontend/src/components/ui/clean-minimal-sign-in.test.tsx`

**Interfaces:**
- Produces `CleanMinimalSignInProps`: `children: React.ReactNode`; the component renders a semantic section/heading and the supplied form contents within SHARK's login styling.
- Exports `CleanMinimalSignIn` as a named function.

- [x] **Step 1: Write a failing component test** asserting the Login heading and provided form content are rendered in a semantic section.
- [x] **Step 2: Run** `npm run test -- src/components/ui/clean-minimal-sign-in.test.tsx`; confirm it fails because the module does not exist.
- [x] **Step 3: Implement** the typed presentation component in `frontend/src/components/ui/clean-minimal-sign-in.tsx`, using existing SHARK colors, icon set, 44px control baseline, keyboard focus treatment, and reduced-motion conventions; do not add demo actions.
- [x] **Step 4: Run** `npm run test -- src/components/ui/clean-minimal-sign-in.test.tsx`; confirm it passes.

### Task 2: Integrate with existing login behavior

**Files:**
- Modify: `frontend/src/features/auth/pages/LoginPage.tsx`
- Test: `frontend/src/features/auth/pages/LoginPage.test.tsx`

**Interfaces:**
- Consumes: `CleanMinimalSignIn` from `@/components/ui/clean-minimal-sign-in`.
- Preserves `LoginPage` as the owner of `useForm`, `login`, `navigate`, validation, API error mapping, and password visibility.

- [x] **Step 1: Add focused integration assertions** that the existing SHARK username/password labels, brand, and submit action render through the shared presentation component, and that no email/social/forgot-password controls appear.
- [x] **Step 2: Run** `npm run test -- src/features/auth/pages/LoginPage.test.tsx`; confirm any new expectation fails before integration.
- [x] **Step 3: Integrate** existing form markup into `CleanMinimalSignIn`; retain current real-auth handler, validation messages, pending label/disabled state, reveal control, styling direction, and route navigation.
- [x] **Step 4: Run** `npm run test -- src/components/ui/clean-minimal-sign-in.test.tsx src/features/auth/pages/LoginPage.test.tsx src/layouts/AuthLayout.test.tsx`; confirm all pass.
- [x] **Step 5: Run** `npm run typecheck`, `npm run lint`, and `npm run build` in `frontend`; run `python manage.py check` from `backend`; run `git diff --check`.
- [x] **Step 6: Inspect** `/login` at 320px, 375px, 768px, 1024px, and 1440px; verify visible field labels, no horizontal overflow, keyboard order, pending/error feedback, and existing GIF-backed SHARK styling.
