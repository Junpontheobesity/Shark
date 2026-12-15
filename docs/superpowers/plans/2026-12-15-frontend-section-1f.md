# Frontend Section 1F Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold the SHARK Vite frontend shell with Tailwind, shadcn/ui, approved providers, responsive layouts, and placeholder `/login` and `/dashboard` routes.

**Architecture:** Initialize the Vite app under `frontend/`, keep route composition and providers in `src/app/`, layouts in `src/layouts/`, and placeholder route pages in feature folders. Shared primitives stay in `src/components/` and future infrastructure stays in `src/lib/`, `src/hooks/`, and `src/types/`.

**Tech Stack:** React, strict TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query, React Hook Form, Zod, axios, Recharts, Vitest, React Testing Library.

**Spec:** [prompts/frontend-section-1f.md](../../../prompts/frontend-section-1f.md)

## Global Constraints

- Stop after `/login` and `/dashboard`; do not add auth logic, API calls, route guards, or token handling.
- Use the feature folder structure specified in `docs/DESIGN.md` Section 6.
- Keep the frontend responsive from 320px through 1440px with a desktop sidebar and small-screen drawer.
- Use Tailwind/shadcn patterns, semantic HTML, visible focus states, and accessible labels.
- No sales, revenue, profit, stock, serial, purchase-order, or role-specific behavior.
- Oracle and backend behavior are outside this section.

## Review Focus

- Small-screen navigation: 320px viewport must keep menu controls usable and avoid horizontal overflow, owned by the layout task.
- Keyboard navigation: drawer/menu controls must be reachable and operable, owned by the layout task.
- Route isolation: `/login` must use `AuthLayout` and `/dashboard` must use `AppLayout`, owned by the router task.
- Placeholder-only behavior: no network request or auth/storage side effect may occur on initial load, owned by the provider/router task.
- Build reproducibility: strict TypeScript, lint, test, and production build must work from a fresh install, owned by the verification task.

---

### Task 1: Initialize Vite and Dependencies

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/package-lock.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/tsconfig*.json`
- Create: `frontend/src/**`
- Create: `frontend/components.json`
- Create: `frontend/index.html`
- Create: `frontend/README.md`

**Interfaces:**
- Produces npm scripts: `dev`, `build`, `lint`, `typecheck`, `test`.
- Produces standard Vite entry: `src/main.tsx`.

- [ ] **Step 1: Scaffold Vite React TypeScript in the existing frontend folder**

Run:

```powershell
cd frontend
npm create vite@latest . -- --template react-ts
```

If Vite reports that the folder is not empty because of `.gitkeep`, remove only `frontend/.gitkeep` first.

- [ ] **Step 2: Install runtime and testing dependencies**

Run:

```powershell
npm install react-router-dom @tanstack/react-query react-hook-form zod axios recharts
npm install -D tailwindcss @tailwindcss/vite vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom eslint-plugin-react-hooks eslint-plugin-react-refresh
```

- [ ] **Step 3: Configure Tailwind and add shadcn/ui**

Configure the Tailwind Vite plugin and initialize shadcn/ui with the project's neutral defaults:

```powershell
npx shadcn@latest init
```

Do not add application components or theme colors unrelated to the shell.

- [ ] **Step 4: Configure strict scripts and test tooling**

Verify strict TypeScript in `tsconfig.app.json`.
Add `typecheck`, `lint`, and `test --run` scripts to `package.json`.
Configure Vitest with the jsdom environment and Jest DOM setup in `vite.config.ts`.

- [ ] **Step 5: Verify the scaffold starts**

Run:

```powershell
npm run build
npm run typecheck
```

Expected: Vite builds and strict TypeScript reports no errors.

### Task 2: Create Folder Structure and App Providers

**Files:**
- Create: `frontend/src/app/App.tsx`
- Create: `frontend/src/app/providers.tsx`
- Create: `frontend/src/app/router.tsx`
- Create: `frontend/src/features/auth/pages/LoginPage.tsx`
- Create: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Create: `frontend/src/lib/.gitkeep`
- Create: `frontend/src/hooks/.gitkeep`
- Create: `frontend/src/types/.gitkeep`
- Create: `frontend/src/components/.gitkeep`

**Interfaces:**
- Produces `App` component with `QueryClientProvider` and router.
- Produces `<RouterProvider router={router} />`.
- No API client or auth provider is implemented.

- [ ] **Step 1: Add a failing route smoke test**

Create `frontend/src/app/router.test.tsx`.
Test:

```text
render RouterProvider at /login
expect screen.getByRole("heading", { name: "Login" })
render RouterProvider at /dashboard
expect screen.getByRole("heading", { name: "Dashboard" })
```

The tests may require layouts implemented in later tasks, so run once to verify they fail before implementation.

Run:

```powershell
npm run test -- --run src/app/router.test.tsx
```

Expected: FAIL because routes/layouts/pages are not implemented.

- [ ] **Step 2: Create provider and router composition**

Create a `QueryClient` in `providers.tsx` and render TanStack Query's provider around React Router.
Create routes only for `/login` and `/dashboard`.
Add `/` redirect behavior: redirect `/` to `/login` because no auth state exists.

- [ ] **Step 3: Create minimal placeholder pages**

Implement `LoginPage` with a heading named `Login`.
Implement `DashboardPage` with a heading named `Dashboard`.
Do not add forms, data hooks, or API calls.

- [ ] **Step 4: Wire `main.tsx` and `App.tsx`**

Mount `App` in `main.tsx`.
Keep provider/router imports out of presentation components.

- [ ] **Step 5: Run the route test**

Run:

```powershell
npm run test -- --run src/app/router.test.tsx
```

Expected: PASS for `/login` and `/dashboard`.

### Task 3: Implement Auth and App Layouts

**Files:**
- Create: `frontend/src/layouts/AuthLayout.tsx`
- Create: `frontend/src/layouts/AppLayout.tsx`
- Test: `frontend/src/layouts/AppLayout.test.tsx`
- Test: `frontend/src/layouts/AuthLayout.test.tsx`

**Interfaces:**
- `AuthLayout` renders an `<Outlet />` in a centered auth shell.
- `AppLayout` renders sidebar/topbar landmarks and an `<Outlet />`.
- Drawer open/close state is local component state only.

- [ ] **Step 1: Add failing layout tests**

Test `AuthLayout` renders its outlet and uses `<main>`.
Test `AppLayout` exposes a menu button with an accessible label and opens an element with an accessible drawer label.

- [ ] **Step 2: Implement `AuthLayout`**

Create a centered, constrained login surface.
Use semantic `<main>` and restrained neutral Tailwind classes.

- [ ] **Step 3: Implement desktop `AppLayout`**

Add a persistent left sidebar for `md:` and larger.
Add a top bar and an outlet content region.
Keep placeholder navigation text local to the layout.

- [ ] **Step 4: Implement small-screen drawer**

Use local state for open/closed.
At widths below `md`, hide the desktop sidebar and show a menu button in the top bar.
Render an overlay and labeled drawer that closes from the close button and menu control.

- [ ] **Step 5: Run layout tests**

Run:

```powershell
npm run test -- --run src/layouts/AuthLayout.test.tsx src/layouts/AppLayout.test.tsx
```

Expected: PASS for auth outlet, app outlet, and accessible drawer controls.

### Task 4: Add Responsive Polish and Documentation

**Files:**
- Modify: `frontend/src/index.css`
- Modify: `frontend/README.md`
- Modify: `frontend/package.json`
- Modify: `README.md`

**Interfaces:**
- Provides only global Tailwind/theme setup and the required package scripts.

- [ ] **Step 1: Apply global shell styles**

Configure Tailwind base styles, neutral theme tokens, typography, and focus styles.
Add no arbitrary pixel values or decorative gradients.

- [ ] **Step 2: Document frontend setup**

In `frontend/README.md`, document Node prerequisites, `npm install`, `npm run dev`, `npm run typecheck`, `npm run lint`, `npm run test -- --run`, and `npm run build`.

- [ ] **Step 3: Link frontend setup from root README**

Add a concise frontend section containing commands from the repository root.
Keep existing backend instructions intact.

- [ ] **Step 4: Run complete frontend verification**

Run:

```powershell
cd frontend
npm run typecheck
npm run lint
npm run test -- --run
npm run build
```

Expected: each command exits successfully. Record exact output.

- [ ] **Step 5: Start and verify runtime**

Run:

```powershell
npm run dev
```

Visit `/login` and `/dashboard`.
Check 320px, 768px, 1024px, and 1440px widths for overflow and drawer behavior.
Stop the dev server after visual verification.
