# SHARK Dashboard Operations Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the SHARK dashboard a clear inventory-operations overview with accurate stock alerts, useful context, and responsive charts and tables.

**Architecture:** Keep dashboard business data in authenticated DRF report services and display it through independent TanStack Query widgets. Preserve the existing single-store domain and shared role access; add only the out-of-stock read endpoint needed for a correct drilldown. Keep dashboard changes local to its feature and update its API/design documentation.

**Tech Stack:** Django REST Framework, Django ORM, React, TypeScript, TanStack Query, Recharts, Tailwind CSS, Vitest, Django tests.

**Spec:** `prompts/dashboard-operations-redesign.md`; approved source of truth: `docs/DESIGN.md` section 7.

## Global Constraints

- All dashboard reads require an authenticated active user; Admin and Storekeeper may read.
- The same dashboard data is shown to both roles; only quick actions differ.
- Stock changes and ledger rules remain unchanged; no sales, revenue, or profit data.
- Oracle remains the source of truth; no tables, columns, or migrations are in scope.
- Keep the dashboard within the existing SHARK navy/slate visual direction; do not modify the global shell or sidebar.
- Do not install dependencies; Recharts is already in `frontend/package.json`.
- Preserve the approved exception: the top alert strip reports overdue POs only; stock health already displays the out-of-stock count.

## Review Focus

1. **Stock boundary:** zero-stock products must appear in the out-of-stock response, while positive low-stock products and inactive products must not. Test in Task 1.
2. **Incoming supply:** out-of-stock `on_order` must sum outstanding quantities from open POs only. Test ordered/partially-received and closed-PO cases in Task 1.
3. **Range state:** the 7/30/90 selector must update both summary/losses and movement, while snapshot widgets remain unchanged. Test in Task 3.
4. **Failure isolation and drilldown:** a failed out-of-stock query must not hide other widgets, and its count link must target the out-of-stock section rather than `low_stock=true`. Test in Task 3.
5. **Dense and narrow content:** long labels and narrow viewport layouts must remain readable without page-level overflow. Cover long labels in component tests and verify at 320px/375px in manual review in Task 3.

---

### Task 1: Add the out-of-stock dashboard endpoint

**Files:**
- Modify: `backend/apps/reports/services.py`
- Modify: `backend/apps/reports/views.py`
- Modify: `backend/apps/reports/urls.py`
- Test: `backend/apps/reports/tests/test_api.py`
- Modify: `docs/api/openapi.yml`
- Modify: `docs/DESIGN.md`

**Interfaces:**
- Produces `GET /api/v1/dashboard/out-of-stock`.
- Response: an array of `{ product_id: number, sku: string, name: string, quantity_on_hand: number, reorder_level: number, on_order: number }`.
- Permission: `IsActiveUser`; Admin and Storekeeper allowed.
- Service: `get_dashboard_out_of_stock()`, returning active products with `quantity_on_hand = 0`, sorted by SKU.

- [ ] **Step 1: Add failing report API tests**

Add tests proving the response includes active zero-stock products with `on_order`, excludes positive-stock and inactive products, returns `[]` for no matching products, permits both roles, and returns the standard 401 response without credentials. Include open PO outstanding quantities from ORDERED and PARTIALLY_RECEIVED POs and exclude closed POs.

- [ ] **Step 2: Run the focused report tests and verify the new cases fail**

Run: `python manage.py test apps.reports`

Expected: the new route returns 404 or the response/permission assertions fail before implementation.

- [ ] **Step 3: Implement the service, view, and route**

Add `get_dashboard_out_of_stock()` in `backend/apps/reports/services.py`; reuse the existing open-PO outstanding-quantity calculation used by `get_dashboard_low_stock()`. Expose it through a thin `APIView` with `IsActiveUser` and a GET-only method list. Register `dashboard/out-of-stock` in `urls.py`.

- [ ] **Step 4: Document and verify the API**

Document the endpoint, permission, and exact response fields in `docs/api/openapi.yml`; add it to the dashboard endpoint list in `docs/DESIGN.md`.

Run: `python manage.py test apps.reports`

Expected: all report tests pass, including the new role, empty, boundary, and `on_order` cases.

### Task 2: Add the typed frontend query

**Files:**
- Modify: `frontend/src/features/dashboard/types.ts`
- Modify: `frontend/src/features/dashboard/api.ts`
- Modify: `frontend/src/features/dashboard/hooks.ts`
- Test: `frontend/src/features/dashboard/hooks.test.ts`

**Interfaces:**
- Produces `DashboardOutOfStockProduct` with the exact fields in Task 1.
- Produces `getDashboardOutOfStock(): Promise<DashboardOutOfStockProduct[]>`.
- Produces `dashboardKeys.outOfStock()` and `useDashboardOutOfStock()`.

- [ ] **Step 1: Add failing API and query tests**

Verify the API calls `/dashboard/out-of-stock` with no period parameter, preserves the response fields, and the query uses a unique dashboard key and loads through its own hook.

- [ ] **Step 2: Run the focused dashboard data-layer tests and verify failure**

Run: `npm run test -- --run src/features/dashboard/hooks.test.ts`

Expected: the new API/type/hook assertions fail before implementation.

- [ ] **Step 3: Add the response type, API function, key, and hook**

Use the shared `apiClient` and existing dashboard query patterns. Do not add fallback data or snapshot period parameters.

- [ ] **Step 4: Run the focused data-layer tests**

Run: `npm run test -- --run src/features/dashboard/hooks.test.ts`

Expected: all dashboard API/query tests pass.

### Task 3: Reshape the dashboard for operational priorities

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- Modify: `frontend/src/features/dashboard/components/KpiCard.tsx`
- Modify: `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- Modify: `frontend/src/features/dashboard/components/DashboardTables.tsx`
- Modify: `frontend/src/features/dashboard/components/InventoryValueByCategoryChart.tsx`
- Modify: `frontend/src/features/dashboard/components/StockMovementChart.tsx` only as needed for legibility
- Modify: `frontend/src/features/dashboard/components/DashboardWidget.tsx` only as needed for the linked section
- Modify: `frontend/src/features/dashboard/formatters.ts`
- Modify: `prompts/dashboard-redesign.md`

**Interfaces:**
- Consumes `useDashboardOutOfStock()` from Task 2.
- Out-of-stock table rows display product/SKU, on hand, reorder level, and on order.
- KPI groups: inventory cost value, stock health (low and out counts), open POs, and losses for the selected period.
- The range selector updates `useDashboardSummary(period)` and `useDashboardMovement(period)` only.

- [ ] **Step 1: Add failing page/component tests**

Cover the stock-health KPI’s two distinct counts, period-scoped losses, movement period behavior, the out-of-stock count link targeting its section, actual out-of-stock row values, independent loading/error/empty states, removal of the disabled Adjust Stock action, and role-specific quick actions. Add a long category/product label case and assert the category chart exposes its label and value.

- [ ] **Step 2: Run focused dashboard tests and verify failure**

Run: `npm run test -- --run src/features/dashboard`

Expected: new assertions fail before the UI changes.

- [ ] **Step 3: Update the dashboard query and KPI groups**

Pass the selected period to the summary and movement hooks. Show stock cost with clearly labeled listed retail value; show low-stock and out-of-stock counts together; show open PO count/value; show recorded losses for the selected range. Keep the overdue alert strip without repeating the out-of-stock count.

- [ ] **Step 4: Add the out-of-stock table and correct drilldown**

Render the new query in an independent `DashboardWidget` with loading/error/retry/empty behavior. Make the stock-health out-of-stock count link to the table section. Do not link it to `/products?low_stock=true`.

- [ ] **Step 5: Improve visual hierarchy and chart comparison**

Move functional quick actions near the top; remove the disabled Adjust Stock action. Replace the category donut with sorted horizontal bars and exact values. Keep movement as received-versus-issued day/week buckets. Use restrained status colors and ensure text or labels also convey status.

- [ ] **Step 6: Clarify values and activity labels**

Format money with digit grouping while preserving the existing dollar sign and decimal precision. Label recent activity quantity as “Units affected”. Do not describe it as a signed net adjustment or add unavailable comparisons.

- [ ] **Step 7: Update the older dashboard prompt**

Align `prompts/dashboard-redesign.md` with the approved losses KPI, stock-health grouping, selected-period behavior, out-of-stock endpoint, and the decisions above. Do not alter unrelated prompts.

- [ ] **Step 8: Run focused dashboard tests**

Run: `npm run test -- --run src/features/dashboard`

Expected: all dashboard tests pass, including period propagation, links, role actions, error isolation, empty states, and chart/table labels.

### Task 4: Run project checks and manual verification

**Files:**
- No planned source changes. Fix only defects directly caused by Tasks 1–3.

- [ ] **Step 1: Run required backend checks**

Run from `backend`: `python manage.py check`

Expected: Django reports no system-check issues.

Run from `backend`: `python manage.py test apps.reports`

Expected: report tests pass.

- [ ] **Step 2: Run required frontend checks**

Run from `frontend`: `npm run typecheck`, `npm run lint`, `npm run test -- --run src/features/dashboard`, and `npm run build`.

Expected: each command exits successfully.

- [ ] **Step 3: Manually verify role behavior and API parity**

Follow the Postman and dashboard steps in `prompts/dashboard-operations-redesign.md` for Admin and Storekeeper. Compare displayed values with authenticated API responses.

- [ ] **Step 4: Verify responsive and accessible behavior**

Check desktop, tablet, 320px/375px mobile, keyboard navigation, visible focus, color-independent status meaning, long labels, and one failed widget while other widgets remain usable. Confirm the page itself does not horizontally overflow.
