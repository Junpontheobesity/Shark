# SHARK Dashboard Reorder Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn `/dashboard` into an actionable inventory-reordering dashboard while preserving SHARK's existing API, role, and visual architecture.

**Architecture:** Keep dashboard reads as independent authenticated DRF report endpoints and independent TanStack Query hooks. Reuse existing dashboard response shapes, derive only presentation status in the frontend, and keep role-specific actions at the route boundary.

**Tech Stack:** Django REST Framework, Django ORM, React, TypeScript, TanStack Query, Recharts, Tailwind CSS, shadcn/ui, Vitest, React Testing Library.

**Spec:** Attached dashboard request; Step 1 prompt: `prompts/dashboard-reorder-redesign-step-1.md`.

## Global Constraints

- Preserve all existing modified and untracked work; do not reset, clean, stash, switch branches, or commit without approval.
- Keep one existing API endpoint per dashboard widget. Do not add a combined dashboard endpoint.
- Do not change existing dashboard response shapes.
- Keep Admin and Storekeeper dashboard data identical; only actions differ.
- Use existing typed API functions, query keys, hooks, and independent loading/error states.
- Do not add dependencies or runtime schema libraries.
- Do not add sales, revenue, profit, or unrelated backend behavior.
- Preserve the stock ledger and all locked inventory business rules.
- Keep the existing navy sidebar, light dashboard surface, shadcn/ui components, and project design tokens.
- Implement one approved step at a time and stop for review before the next step.

## Review Focus

- Zero stock must be included in the existing low-stock endpoint without changing its response shape.
- Out-of-stock rows must sort before low-stock rows; shortfall must determine the remaining order.
- Role-specific actions must reuse existing routes and remain backend-authoritative.
- Alert links must use real filtered routes; do not invent URL parameters that the target page does not read.
- Recent activity must not claim product names when the API does not provide them.
- The top bar must not introduce duplicate authentication or invent a global search without an existing behavior.

---

## Step 1 — Needs-reorder data and table

**Files:**
- Modify: `backend/apps/reports/services.py`
- Test: `backend/apps/reports/tests/test_api.py`
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- Modify: `frontend/src/features/dashboard/components/DashboardTables.tsx`

**Approval gate:** Approve the smallest backend filter change: remove `quantity_on_hand__gt=0` from `get_dashboard_low_stock()`. Preserve the response shape.

**Implementation:**
- Add a failing backend test proving active zero-stock products are included, positive low-stock products remain included, and inactive zero-stock products remain excluded.
- Update the report service only enough to include zero stock.
- Replace the dashboard low-stock table with a unified `Needs reorder` table.
- Infer status from `quantity_on_hand === 0`: out of stock is red; otherwise low stock is amber.
- Sort out-of-stock rows first, then by shortfall descending, then by SKU as a deterministic tie-breaker.
- Show SKU, Product, On hand, Reorder level, Shortfall, On order, Status, and Action.
- Highlight `On order = 0`.
- Admin action: `Create PO` to `/purchase-orders/new`.
- Storekeeper action: `View` to `/products/:id`.
- Preserve independent loading, error/retry, and empty behavior.
- Add focused tests for zero-stock inclusion, sorting, status, role actions, and zero on-order emphasis.

**Stop:** Run focused backend/frontend checks, report changed files and test output, and wait for review.

## Step 2 — Alert banner

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- Likely modify: `frontend/src/features/products/api.ts`
- Likely modify: `frontend/src/features/products/pages/ProductsListPage.tsx`
- Likely test: product API and page tests
- Likely modify: `backend/apps/catalog/views.py`
- Likely test: `backend/apps/catalog/tests/test_api.py`
- Likely modify: `frontend/src/features/purchase-orders/api.ts`
- Likely modify: `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.tsx`
- Likely test: purchase-order API/page tests
- Likely modify: `backend/apps/purchasing/views.py`
- Likely test: `backend/apps/purchasing/tests/test_api.py`

**Approval gate:** Existing APIs have no out-of-stock product filter and no overdue-PO filter. Approve the smallest query-param/filter changes before implementing the links.

**Implementation:**
- Combine out-of-stock, low-stock, and overdue PO alerts in one responsive banner.
- Hide zero-count categories.
- Link out-of-stock to an actual out-of-stock product filter.
- Link low stock to the existing low-stock product filter.
- Link overdue POs to an actual overdue PO filter.
- Show overdue days using the existing `expected_date`/`is_overdue` dashboard data.
- Preserve semantic red/amber colors and text labels.
- Add tests for count visibility, multiple alerts, link targets, and responsive structure.

**Stop:** Review alert behavior and approved filter changes before Step 3.

## Step 3 — KPI cards

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- Modify: `frontend/src/features/dashboard/components/KpiCard.tsx`
- Modify: `frontend/src/features/dashboard/formatters.ts`

**Implementation:**
- Reorder cards: Out of stock, Low stock, Inventory cost value, Open purchase orders.
- Add semantic red/amber emphasis and clickable navigation.
- Format money with thousands separators and meaningful precision.
- Keep open PO outstanding value.
- Use four columns on wide screens, two on medium, one on narrow.
- Add focused tests for order, links, formatting, loading, error, and responsive classes.

**Stop:** Review KPI behavior before Step 4.

## Step 4 — Stock movement chart

**Files:**
- Modify: `frontend/src/features/dashboard/components/StockMovementChart.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

**Implementation:**
- Preserve the existing 7/30/90 selector and API response shape.
- Keep received and issued series distinct with navy/blue colors.
- Add date and quantity tooltips.
- Fix Y-axis clipping and X-axis overlap/readability.
- Keep chart responsive and accessible.
- Add focused tests for period data, tooltip labels, and axis configuration.

**Stop:** Review chart behavior before Step 5.

## Step 5 — Inventory value by category

**Files:**
- Modify: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

**Implementation:**
- Replace the donut with sorted horizontal bars.
- Show category, inventory value, and percentage of total.
- Use distinguishable but consistent blue shades.
- Handle empty data and zero total safely.
- Add tooltips if useful.
- Add focused tests for sorting, formatting, percentages, empty data, and zero total.

**Stop:** Review category comparison before Step 6.

## Step 6 — Recent inventory activity

**Files:**
- Modify: `frontend/src/features/dashboard/components/DashboardTables.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

**Approval gate:** The current recent-activity response does not contain product names. Do not add extra API calls or change the response shape without approval.

**Implementation:**
- Show Document number, Product, Type, Reason, Units, User, and Date.
- If product names remain unavailable, explicitly show the approved limitation rather than fabricating a name.
- Format reason codes consistently, for example `DAMAGED_LOST` → `Damaged / Lost`.
- Use green for received and red for issued.
- Use one readable date/time format.
- Add focused tests for formatting and semantic type colors.

**Stop:** Review the limitation and activity behavior before Step 7.

## Step 7 — Top bar and sidebar

**Files:**
- Modify: `frontend/src/layouts/AppLayout.tsx`
- Test: `frontend/src/layouts/AppLayout.test.tsx`
- Modify: `frontend/src/layouts/DesktopSidebar.tsx`
- Test: `frontend/src/layouts/DesktopSidebar.test.tsx`
- Possibly modify: `frontend/src/layouts/navigationConfig.ts`

**Approval gate:** No existing global application search behavior exists. Reuse page-level `FilterBar` behavior only if it can be integrated without creating duplicate search state; otherwise report the limitation.

**Implementation:**
- Add current page title, search, and user menu to the top bar.
- Reuse existing auth/user actions and do not duplicate authentication logic.
- Preserve responsive behavior.
- Add destination-name tooltips to navigation icons, including collapsed sidebar behavior.
- Preserve role-filtered navigation.
- Add focused tests for page title, search behavior, user actions, tooltips, and responsive states.

**Stop:** Review shell behavior before Step 8.

## Step 8 — Final responsive and regression review

**Files:**
- Review only; modify only defects caused by Steps 1–7.

**Implementation:**
- Check Admin and Storekeeper dashboard data/actions.
- Check desktop, tablet, and mobile layouts.
- Run focused dashboard/layout tests, frontend typecheck/lint/build, backend checks, and `git diff --check`.
- Confirm no unrelated work was included.
- Record remaining warnings or limitations.

**Stop:** Report exact changed files, test output, and manual test steps.
