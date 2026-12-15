# SHARK Section 1F: Frontend Skeleton

## Goal

Initialize the Vite + React + TypeScript frontend for SHARK and add only the approved application shell:

- Vite with strict TypeScript
- Tailwind CSS
- shadcn/ui
- React Router
- TanStack Query
- React Hook Form
- Zod
- axios
- Recharts
- Vitest and React Testing Library
- `AuthLayout` and `AppLayout`
- Placeholder `/login` and `/dashboard` routes
- Frontend README install and run instructions

Stop after this section. Do not add authentication behavior, API calls, database logic, or routes beyond `/login` and `/dashboard`.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`, Section 6 (`Frontend architecture (React + TypeScript)`)
- Skills: `using-superpowers`, `brainstorming`, `frontend-ui-engineering`

## Existing Code Inspected

- `frontend/` currently contains only `.gitkeep`
- Root `README.md` is backend-focused setup documentation
- The approved frontend structure and route/layout decisions are in `docs/DESIGN.md` lines 442-486
- No existing frontend patterns or package files are present

## Decisions and Assumptions

- Use the standard Vite React TypeScript template under `frontend/`.
- Tailwind and shadcn/ui should be initialized as local project dependencies and configuration, not as runtime API integrations.
- Use React Router for client routing:
  - `/login` uses `AuthLayout`
  - `/dashboard` uses `AppLayout`
- `/` may redirect to `/login` or `/dashboard` only as a harmless placeholder; `/dashboard` should be the default authenticated-looking shell even though auth is not implemented.
- TanStack Query has a provider and no queries.
- axios is installed and can have a future typed client module, but no API calls or base-url behavior should be implemented in this section.
- React Hook Form and Zod are dependencies; no forms beyond placeholders are required.
- Recharts is installed; no charts are implemented.
- Vitest and React Testing Library are configured, with at least one smoke test if it is small and test infrastructure is established.
- No auth context, token storage, permissions, route guards, or API calls are added.

## Files Likely to Change

- `frontend/package.json`
- `frontend/package-lock.json`
- `frontend/vite.config.ts`
- `frontend/tsconfig*.json`
- `frontend/components.json`
- `frontend/index.html`
- `frontend/src/**`
- `frontend/README.md`
- Root `README.md` (frontend setup and run section only)
- `frontend/.gitignore` if generated and needed

## Implementation Requirements

### Project Setup

1. Initialize Vite + React + strict TypeScript in `frontend/`.
2. Install and configure Tailwind CSS.
3. Initialize shadcn/ui for React and Tailwind.
4. Install:
   - `react-router-dom`
   - `@tanstack/react-query`
   - `react-hook-form`
   - `zod`
   - `axios`
   - `recharts`
   - `vitest`
   - `@testing-library/react`
   - `@testing-library/jest-dom`
   - `@testing-library/user-event`
5. Add npm scripts for `dev`, `build`, `lint`, `typecheck`, and `test`.

### Folder Structure

Create this structure under `frontend/src/`:

```text
src/
  app/
  layouts/
  features/
    auth/
      pages/
    dashboard/
      pages/
  components/
  lib/
  types/
  hooks/
```

Use small page and layout components. Feature folders may start with placeholder pages only.

### App Shell

Create a typed React provider/router entry in `src/app/`.

- `AppLayout`
  - Desktop: persistent sidebar and top bar
  - Small screens: sidebar collapses to an accessible drawer
  - Include a menu button with an accessible label
  - Sidebar groups can be represented by simple placeholder navigation labels
  - Top bar includes a non-functional placeholder user area
- `AuthLayout`
  - Centered login card container
  - No real form or auth logic

### Placeholder Pages

- `/login`: an intentionally minimal login placeholder inside `AuthLayout`
- `/dashboard`: an intentionally minimal dashboard placeholder inside `AppLayout`
- No API calls or data loading

### Visual Requirements

- Mobile-first, responsive layout
- Test at 320px, 768px, 1024px, and 1440px
- Use Tailwind and shadcn/ui semantic/component patterns
- Consistent spacing scale and typography hierarchy
- No stock card-grid or oversized card treatment unless useful for a future dashboard
- Accessible contrast, focus states, keyboard drawer/menu behavior, and semantic landmarks
- No purple/indigo theme or generic AI aesthetic
- Use neutral dashboard colors and restrained borders/shadows

## Business Rules That Apply

- No sales or revenue/profit UI
- No stock ledgers, purchase orders, serial tracking, adjustments, or catalog forms
- Dashboard is not to imply role-specific behavior or data
- Placeholder shell only

## Security Requirements

- No authentication logic
- Do not add token storage or access-token handling
- Do not add secrets to frontend files
- Do not add API calls or CORS configuration
- Public environment variables only if a future `.env.example` explicitly requires them

## Acceptance Criteria

- `npm install`/`npm ci` can prepare the project
- `npm run dev` starts Vite
- `/login` renders through `AuthLayout`
- `/dashboard` renders through `AppLayout`
- The sidebar is persistent on desktop and becomes a drawer on small screens
- The drawer is keyboard accessible and closes by the same control or overlay
- Strict TypeScript compiles
- shadcn/ui is initialized
- All requested packages are present
- No API calls, auth code, or role logic exist
- Vitest and React Testing Library are configured
- Frontend README documents install and run commands
- Root README includes or links to frontend setup/run instructions

## Checks to Run

After implementation approval:

1. `cd frontend`
2. `npm install`
3. `npm run typecheck`
4. `npm run lint`
5. `npm run build`
6. `npm run test -- --run`
7. `npm run dev`
8. `git --no-pager status --short --branch`

The implementation is complete only after the frontend checks return successfully and output is reported.

## Exact Manual Test Steps

1. Start the frontend:

   ```powershell
   cd frontend
   npm run dev
   ```

2. Open the Vite URL, normally `http://localhost:5173`.
3. Visit `/login`.
4. Confirm the auth layout is centered and the placeholder login content is visible.
5. Visit `/dashboard`.
6. Confirm the sidebar, top bar, and placeholder dashboard content are visible.
7. Resize the browser to a small width (320px or 375px).
8. Confirm the sidebar changes to a drawer and the menu control remains visible and usable.
9. Use Tab and Shift+Tab to confirm the menu control and drawer controls are keyboard reachable.
10. Resize through 768px, 1024px, and 1440px and confirm no horizontal overflow or broken layout.
11. Confirm no network API calls are made and no login/auth behavior is implemented.
