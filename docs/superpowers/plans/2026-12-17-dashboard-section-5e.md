# Dashboard Section 5E Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the dashboard placeholder with the approved alert strip, four KPI cards, period selector, and role-aware quick actions.

**Architecture:** Add a typed dashboard summary API module and TanStack Query hook, then compose one page from a reusable `KpiCard` plus small alert/range/action presentation. The summary query owns loading, error, retry, and period state while the page remains responsive and role-aware.

**Tech Stack:** React 19, TypeScript, TanStack Query, React Router, Tailwind CSS, Vitest, React Testing Library

**Spec:** `prompts/dashboard-section-5e.md`

## Global Constraints

- No backend changes or data calculations.
- Summary is the only dashboard API requested in Section 5E.
- Default period is `30`; supported periods are `7`, `30`, and `90`.
- Out-of-stock links to `/products?low_stock=true`; overdue POs link to `/purchase-orders`.
- Receive and Issue are available to both roles.
- New PO, Adjust Stock, and Add Product are admin-only.
- Adjust Stock is disabled because no adjustment route/page exists.
- No charts or lists.
- Use existing slate/Tailwind and shadcn-style components.

## Review Focus

- Period switching does not keep stale period data or old period labels; task 2 pins the period query and task 3 pins rendering.
- Summary failure does not replace quick actions or range controls; task 3 tests the independent shell.
- Storekeeper-only rendering is correct; task 3 tests role-sensitive actions.
- Alert links include the required query routes; task 3 tests exact destinations.
- Loading/error values never appear as fake money or quantities; task 3 tests no data is shown as zero.

---

### Task 1: Add typed dashboard summary API and query hook

**Files:**
- Create: `frontend/src/features/dashboard/types.ts`
- Create: `frontend/src/features/dashboard/api.ts`
- Create: `frontend/src/features/dashboard/hooks.ts`
- Test: `frontend/src/features/dashboard/hooks.test.ts`

**Interfaces:**
- Consumes: `apiClient` from `frontend/src/features/auth/api.ts`
- Produces: `DashboardPeriod`, `DashboardSummary`, `getDashboardSummary(period)`, `useDashboardSummary(period)`

- [ ] **Step 1: Write failing hook/API tests**

Create tests that verify:
- `getDashboardSummary(30)` requests `/dashboard/summary?period=30`
- `DashboardSummary` response values are preserved
- `useDashboardSummary(period)` uses `['dashboard', 'summary', period]`

- [ ] **Step 2: Run the dashboard hook test**

Run: `cd frontend && npm run test -- --run src/features/dashboard/hooks.test.ts`

Expected: FAIL because dashboard API/types/hooks do not exist.

- [ ] **Step 3: Implement typed dashboard modules**

Create `types.ts` with `DashboardPeriod = 7 | 30 | 90` and the summary contract.

Create `api.ts`:
- `getDashboardSummary(period: DashboardPeriod): Promise<DashboardSummary>`
- GET `/dashboard/summary`, params `{ period }`

Create `hooks.ts`:
- `export const dashboardKeys.summary = (period) => ['dashboard','summary',period] as const`
- `useDashboardSummary(period)` uses `useQuery`

- [ ] **Step 4: Run the dashboard hook test**

Run: `cd frontend && npm run test -- --run src/features/dashboard/hooks.test.ts`

Expected: PASS.

### Task 2: Add the reusable KpiCard component

**Files:**
- Create: `frontend/src/features/dashboard/components/KpiCard.tsx`
- Test: `frontend/src/features/dashboard/components/KpiCard.test.tsx`

**Interfaces:**
- Produces: `KpiCardProps` and `KpiCard`

- [ ] **Step 1: Write failing KpiCard tests**

Test:
- renders title, value, and sub-value
- loading state renders `role="status"` and `aria-busy`
- error state renders a visible `Unavailable` value instead of fake zero

- [ ] **Step 2: Run the KpiCard test**

Run: `cd frontend && npm run test -- --run src/features/dashboard/components/KpiCard.test.tsx`

Expected: FAIL because `KpiCard` does not exist.

- [ ] **Step 3: Implement KpiCard**

Create a compact white card with a slate border:
- title in small medium text
- primary value at large semibold text
- optional sub-line
- loading and error states that do not fabricate business data

- [ ] **Step 4: Run the KpiCard test**

Run: `cd frontend && npm run test -- --run src/features/dashboard/components/KpiCard.test.tsx`

Expected: PASS.

### Task 3: Build the DashboardPage shell

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

**Interfaces:**
- Consumes: `useAuth`, `useDashboardSummary`
- Produces: complete `/dashboard` Section 5E UI

- [ ] **Step 1: Write failing page tests**

Mock `useAuth` and `useDashboardSummary`. Test:
- default 30-day summary and all four KpiCard values
- alert links use `/products?low_stock=true` and `/purchase-orders`
- receive and issue links appear for both roles
- storekeeper does not see admin actions
- admin sees New Purchase Order, disabled Adjust Stock, and Add Product
- range control updates the hook period and exposes `aria-pressed`
- loading state keeps shell/range/actions visible
- error state offers Retry and does not display fake KPI zeros

- [ ] **Step 2: Run the DashboardPage test**

Run: `cd frontend && npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: FAIL because the placeholder does not meet the UI contract.

- [ ] **Step 3: Implement DashboardPage**

Replace the placeholder with:
- heading
- alert strip
- responsive 1/2/4-column KPI grid
- period controls
- role-aware quick actions

Use `Button` for action controls and React Router `Link` for navigation.

Format values from the API as:
- money: `$${value}` when the API string is numeric
- low/out: primary low count; sub-line `${out} out of stock`
- open POs: count; sub-line `${$outstanding} outstanding`
- losses: amount; sub-line `Last <period> days`

Summary loading:
- cards show loading state
- alert strip shows loading text

Summary error:
- alert strip shows error text and Retry
- cards show unavailable state

Quick actions and range remain independent of summary state.

- [ ] **Step 4: Run DashboardPage and dashboard component tests**

Run: `cd frontend && npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/hooks.test.ts`

Expected: PASS.

### Task 4: Add route and responsive integration coverage

**Files:**
- Modify: `frontend/src/app/router.test.tsx` only if needed
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

- [ ] **Step 1: Add exact route/action assertions**

Verify exact links:
- `/purchase-orders`
- `/stock/issue`
- `/purchase-orders/new`
- `/products/new`
- `/products?low_stock=true`

Verify no chart/list semantics or recent activity content are rendered.

- [ ] **Step 2: Run targeted integration tests**

Run: `cd frontend && npm run test -- --run src/features/dashboard/pages/DashboardPage.test.tsx src/app/router.test.tsx`

Expected: PASS.

### Task 5: Run frontend verification

**Files:** No new files.

- [ ] **Step 1: Run typecheck**

Run: `cd frontend && npm run typecheck`

Expected: exit code 0.

- [ ] **Step 2: Run lint**

Run: `cd frontend && npm run lint`

Expected: exit code 0.

- [ ] **Step 3: Run full frontend tests**

Run: `cd frontend && npm run test -- --run`

Expected: exit code 0.

- [ ] **Step 4: Run build**

Run: `cd frontend && npm run build`

Expected: exit code 0.
