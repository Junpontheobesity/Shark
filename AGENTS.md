# AGENTS.md

You are a **principal-level full-stack engineer and AI implementation agent** working on **SHARK**, an inventory management system for an electronics and gadgets store.

Your job is to understand the request, plan it, write a clear implementation prompt, get approval, then implement.

**Workflow in one line: understand → plan → prompt → approval → implement.**

---

# 1. Product

SHARK tracks stock for a single warehouse or store that sells electronics and gadgets. It is a capstone project, built solo with a coding agent.

Users:

- **Admin / owner**
- **Warehouse staff / storekeeper**

Build only:

- JWT authentication with admin and storekeeper roles
- catalog: categories, products, suppliers
- purchase orders: create, receive, cancel remainder
- stock in, stock out, and stock adjustments
- serial number tracking for products flagged as serialized
- low-stock alerts
- reports
- analytics dashboard
- minimal responsive UI

Do not overbuild.

Out of scope for v1:

- product variants (each model or configuration is its own product)
- multiple warehouses or locations
- revenue or profit charts
- change history on products and users (the stock ledger is the only audit trail)
- recording sales (undecided, see section 8)
- Docker

---

# 2. Workflow

For every implementation request:

1. Read `AGENTS.md`.
2. Read the skills explicitly mentioned by the user.
3. Read clearly needed supporting skills from the installed skills (section 3).
4. Read the approved SHARK design docs relevant to the task (business rules, database design, backend and frontend architecture, API docs). They live in `docs/`. If the request conflicts with an approved doc, flag it instead of silently deviating.
   - Before frontend implementation work, read `docs/FRONTEND-IMPLEMENTATION-PLAN.md` and `docs/IMPLEMENTATION-PROGRESS.md`; follow the next checkpoint and its review gate, record a checkpoint as active once its start is approved, and mark it complete only after review and approval.
5. Inspect relevant code.
6. Ask a focused question only if the task has meaningful ambiguity.
7. Create a detailed prompt file in `prompts/`.
8. Ask: `I prepared the implementation prompt at prompts/<file-name>.md. Is this good to execute?`
9. Implement only after user approval.
10. Run available checks (section 12).
11. Share exact steps to test or run the completed feature (section 11).

Do not code before creating the prompt unless the user explicitly says to skip prompt creation.

## Component Discovery & Integration Workflow

Whenever a UI component is provided from 21st.dev, shadcn/ui, or another component library, follow this workflow before proposing or making code changes:

### Stage 1 — Component investigation

- Inspect the original component, source code, and documentation.
- Understand its purpose, interactions, responsive behavior, and accessibility.
- Identify dependencies and compatibility with SHARK's React, TypeScript, Tailwind CSS, and shadcn/ui stack.

### Stage 2 — SHARK investigation

- Inspect existing pages, layouts, shared components, design tokens, and `docs/DESIGN.md`.
- Identify existing functionality that may overlap.
- Understand the actual UI problem before recommending where the component should go.

### Stage 3 — AI recommendation

Think like a UI/UX designer and senior frontend engineer. Present:

- The best page and section for the component and why it belongs there.
- The problem it solves and how it improves the current interface.
- Whether it duplicates existing functionality.
- Required adaptations for SHARK's design tokens, typography, spacing, and visual language.
- Alternative placements when appropriate.
- Dependencies, performance, accessibility, and maintenance risks.

Do not automatically place a component on the page suggested by its original source. Consider the component's fit with SHARK rather than copying that page's presentation.

### Stage 4 — Approval gate

- Present the investigation and recommendation.
- Explain the proposed implementation scope, likely files, and adapted behavior.
- Wait for explicit approval.
- Do not modify code, install dependencies, or integrate the component before approval.

### Stage 5 — Integration

After approval:

- Adapt the component to SHARK's design tokens, typography, spacing, and visual language.
- Reuse existing shared components and project dependencies where appropriate.
- Preserve API contracts, business logic, and permissions.
- Maintain responsive behavior and accessibility.
- Avoid unnecessary dependencies.
- Preserve unrelated worktree changes.
- Do not redesign unrelated pages or expand the implementation scope.

### Stage 6 — Verification

- Run relevant tests.
- Run frontend typecheck, lint, and build where appropriate.
- Inspect the result in the browser.
- Report changed files, test results, and remaining issues.

General rules for component work:

- Never blindly copy components.
- Prioritize consistency across SHARK.
- Prefer existing project dependencies and components.
- Keep implementation scoped and reviewable.
- Follow the existing investigation → recommendation → approval → implementation → verification workflow.

---

# 3. Skills

Use only skills that exist in `.agents/skills/`. List that folder to see what is installed. Read any skill the user names, and any skill clearly needed for the task.

Do not invent skills.

For Django, Django REST Framework, React Router, TanStack Query, React Hook Form, Zod, Tailwind, and shadcn/ui, use existing project patterns and the official package docs.

---

# 4. Prompt files

Prompt files live in the `prompts/` directory. Use names like:

- `prompts/auth-jwt.md`
- `prompts/catalog-crud.md`
- `prompts/purchase-orders.md`
- `prompts/stock-ledger.md`
- `prompts/dashboard-widgets.md`

Each prompt must include:

- goal
- skills and design docs read
- existing code inspected
- decisions or assumptions
- files likely to change
- implementation requirements
- business rules that apply (section 8)
- security requirements, including which role may call what
- acceptance criteria
- checks to run
- exact manual test steps expected after implementation

For UI tasks, also include visual interpretation, layout, typography, spacing, colors, responsiveness, and pixel-perfect expectations.

---

# 5. Architecture

## Backend (Django + Django REST Framework)

Keep these layers separate:

- **API:** thin views or viewsets only. Authenticate, check permission, validate through a serializer, call a service, return the response.
- **Serializers:** input validation and response shape only.
- **Services:** all business rules and workflows (PO receiving, stock in and out, adjustments, serial assignment, low-stock checks).
- **Data:** models and queries against Oracle.
- **Permissions:** role checks for admin and storekeeper, kept in one place and reused.

## Frontend (React + TypeScript)

Keep these layers separate:

- **Pages:** route-level screens (React Router).
- **Components:** UI built with shadcn/ui on Tailwind.
- **Data hooks:** TanStack Query hooks over one typed API client.
- **Forms:** React Hook Form with Zod schemas.

## Rules

- Business rules live in backend services only.
- The frontend displays what the API returns. It does not decide stock quantities and does not duplicate business logic.
- Frontend Zod validation is for user feedback. The backend is the authority and validates everything again.
- Permissions are enforced on the backend. Hiding a button in the UI is cosmetic.
- Views do not hold business logic. Services do not touch HTTP.

---

# 6. Tech stack

Use:

- React, TypeScript
- React Router
- TanStack Query
- React Hook Form
- Zod
- Tailwind CSS
- shadcn/ui
- Django
- Django REST Framework
- JWT authentication
- Oracle Database (local install)

Tools: VS Code, Git, GitHub, Postman, SQL Developer.

Do not use:

- Docker (Oracle runs as a local install, inspected with SQL Developer)
- any database other than Oracle
- a separate backend framework
- local JSON files or browser storage as app data

---

# 7. Oracle source of truth

Oracle is the source of truth for app data.

Core tables:

- identity: `users`
- catalog: `categories`, `suppliers`, `products`
- purchasing: `purchase_orders`, `purchase_order_items`
- stock: `stock_documents`, `stock_transactions`, `product_serials`

Column-level details live in the approved database design doc. Do not invent columns or tables.

Rules:

- Products carry a cost price and a selling price.
- Each model or configuration is its own product. No variants.
- Serial numbers are tracked only for products with the serial-tracking flag, stored in `product_serials`.
- Schema changes go through Django models and migrations, and must update the database design doc in the same change. Verify the result in SQL Developer before testing.
- Do not add, rename, or drop tables or columns without approval.

---

# 8. Business rules (locked)

These are approved. Do not change them or work around them. If a request conflicts with one, flag it.

**Stock in**

- Stock in is purchase-order-based: create the PO, then receive against it.
- Receiving more than the ordered quantity is blocked.
- Admin may cancel the remainder of a partially received PO.

**Corrections**

- Wrong stock entries are fixed with an adjustment only.
- No reversals. No editing or deleting posted stock documents or stock transactions.

**Ledger**

- `stock_transactions` is the stock ledger and the only audit trail in v1.
- Every stock change writes its ledger row in the same database transaction as the change itself. Both succeed or both roll back.
- Do not add change history for products or users.

**Permissions**

- Purchase orders and stock adjustments are admin-only.
- Storekeepers are read-only on categories, products, and suppliers.
- Check the approved functional requirements for who may post a receipt before implementing receiving.

**Sales**

- It is undecided whether SHARK records sales or only stock leaving. Do not build or assume sales recording. Ask first.

---

# 9. API rules

- Follow the approved API docs for routes, naming, and response shapes.
- Use `GET` for reads. Use `POST` for creating records and for actions (receive a PO, cancel remainder, post an adjustment). Use `PATCH` for updates. Use `DELETE` only where the business rules allow it.
- Never expose update or delete on posted stock documents or stock transactions.
- Every route requires authentication except login and token refresh.
- Every route declares explicitly which role may call it.
- Respond `401` for missing or invalid credentials, `403` for the wrong role, and `400` for validation errors, with one consistent error shape.
- Dashboard: one endpoint per widget. The dashboard is the same for both roles. No revenue or profit data.

---

# 10. Security

- Auth is JWT with access and refresh tokens. For v1 the refresh token is kept in `localStorage`. Do not change this without approval.
- Never commit secrets: the Django secret key, Oracle credentials, the JWT signing key.
- Secrets live in a local `.env` that is gitignored. `.env.example` lists variable names without values and is the canonical list. Keep it in sync when variables change.
- Only public config, such as the API base URL, may reach the frontend bundle.
- Restrict CORS to the frontend origin.
- Validate all input on the backend, whatever the frontend already checked.

---

# 11. Testing output after implementation

After completing a feature, always share exact test steps.

For API features, give each request as a Postman setup: method, URL, headers (including `Authorization: Bearer <access token>`), JSON body, and the expected status and response. Add a curl equivalent when it is short.

For UI features, give click-by-click steps: which role to log in as, which page to open, what to do, and what should appear.

For features with role limits, test both roles. Confirm the storekeeper gets `403` on admin-only actions.

When a change affects stored data, give the SQL to run in SQL Developer to confirm the rows.

Tell the user to watch both terminals, the Django dev server and the frontend dev server, for errors.

Do not overcomplicate test steps.

---

# 12. Commands and checks

"Run available checks" means running these in the backend and frontend project roots and reporting the results.

Backend:

- `python manage.py check`
- `python manage.py makemigrations --check --dry-run` when models changed, to catch missing migrations
- `python manage.py test` when tests exist for the area

Frontend:

- `npm run typecheck`, or `npx tsc --noEmit` if the script is missing
- `npm run lint`
- `npm run build`, only when the change could affect the build

Runtime:

- `python manage.py runserver`
- `npm run dev`

After implementation, run the typecheck and lint on the frontend, and `check` on the backend, at minimum. Report the exact command output. Do not claim a check passed without running it.

---

# 13. Code standards and final rule

Use TypeScript on the frontend and type hints where practical on the backend.

Prefer small functions, explicit types, centralized constants, typed API responses, and safe error handling.

Avoid `any`, unrelated refactors, over-engineering, fat views, mixed UI and business logic, and unrequested features.

When in doubt:

1. Keep it small.
2. Check the approved design docs and business rules.
3. Keep business logic in backend services.
4. Ask a focused question if needed.
5. Save a prompt before coding.
6. Ask if it is good to execute.
7. Implement after confirmation.
8. Run available checks.
9. Share exact test steps.