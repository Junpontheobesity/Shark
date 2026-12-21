# Purchase Order List (Phase 5A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the Phase 5A purchase-order list checkpoint with theme-consistent create/filter styling and regression coverage for its existing URL filters and server paging.

**Architecture:** Keep the existing purchase-order page, query hook, API response, and server-side paging. Apply semantic theme classes to the page’s create link and filter labels, and add page-level tests that verify query mapping and URL parameter preservation.

**Tech Stack:** React, TypeScript, React Router, TanStack Query, Tailwind CSS, Vitest, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-20-purchase-orders-5a-design.md`

## Global Constraints

- Keep this checkpoint frontend-only; do not change the existing purchase-order API contract.
- Display only fields returned by the existing list API; do not calculate outstanding quantity or value in the frontend.
- Keep Admin-only purchase-order creation and authenticated, read-only list access unchanged.
- Preserve current status and numeric supplier-ID filters, `page_size: 20`, list columns, detail links, and server paging.
- Use the existing warm-paper/navy semantic theme tokens and established component patterns.
- Do not add dependencies, routes, backend behavior, or inventory business rules.

## Review Focus

- A filter update with several active query parameters must preserve the other filter and unrelated parameters while resetting `page`.
- Paging must preserve active filters and unrelated query parameters while changing only `page`.
- URL-provided status and supplier values must map to the expected query-hook arguments, including `page_size: 20`.
- A Storekeeper must not see the Admin-only create link.

---

### Task 1: Polish and test the purchase-order list

**Files:**
- Modify: `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.tsx`
- Test: `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.test.tsx`

**Interfaces:**
- Consumes: Existing `usePurchaseOrders({ page, page_size, status, supplier })`, `useSearchParams`, `Button` theme conventions, and `DataTable` pagination callbacks.
- Produces: The same list content and API arguments, with semantic theme styling and tests that lock current URL/filter/paging behavior.

- [x] **Step 1: Add focused page regression tests**

  Update the hook mock to capture the query arguments and add a location probe inside `MemoryRouter`.

  Cover these behaviors:
  - Initial URL parameters map status, numeric supplier ID, page, and the fixed page size to `usePurchaseOrders`.
  - Changing status preserves supplier and unrelated query parameters and removes `page`.
  - Changing supplier preserves status and unrelated query parameters and removes `page`.
  - Moving to the next server page preserves filters and unrelated parameters while setting `page=2`.
  - Admin sees the create link and Storekeeper does not.

- [x] **Step 2: Run the focused tests against the current behavior**

  Run from `frontend`:

  ```powershell
  npm test -- --run src/features/purchase-orders/pages/PurchaseOrdersListPage.test.tsx
  ```

  Expected: all tests pass, confirming the current URL/query behavior before visual styling changes. These are regression tests for existing behavior, so a red phase is not expected. Verified: 6 tests passed.

- [x] **Step 3: Apply minimal semantic theme styling**

  In `PurchaseOrdersListPage.tsx`, preserve the create action as a `Link` to `/purchase-orders/new`, but replace its slate colors with the existing primary theme tokens and retain its current size and accessible text. Replace the filter labels’ hard-coded slate text color with the existing secondary text token. Do not change layout, controls, table columns, or behavior.

- [x] **Step 4: Re-run the focused tests after styling**

  Keep the existing query mapping and parameter-update behavior intact. If tests expose a regression, make only the narrow correction needed to preserve the specified behavior; do not modify API or business logic.
  
  Verified: 6 tests passed.

- [x] **Step 5: Run checkpoint verification**

  Run from `frontend`:

  ```powershell
  npm test -- --run src/features/purchase-orders/pages/PurchaseOrdersListPage.test.tsx
  npm run typecheck
  npm run lint
  npm run build
  ```

  Run from `backend`:

  ```powershell
  python manage.py check
  ```

  Run from the repository root:

  ```powershell
  git diff --check
  ```

  Expected: focused tests, typecheck, build, backend check, and diff check pass. Report any existing lint warnings without expanding scope to unrelated code.

  Verified: focused tests 6/6; full frontend suite 288/288; typecheck passed; lint exited 0 with 12 existing Dashboard Fast Refresh warnings; build passed with the existing >500 kB chunk warning; Django check reported no issues; diff check was clean.

- [ ] **Step 6: Review the checkpoint before marking it complete**

  Confirm the visual changes are limited to the create link and filter labels; verify the columns, supplier-ID display, filters, paging, Admin-only action, and API contract are unchanged. Provide Admin and Storekeeper click-through steps and request the user’s review. Do not mark Phase 5A complete until the user approves the review gate.

## Manual review steps

1. Log in as Admin and open **Purchase orders**. Confirm the themed **New purchase order** link navigates to `/purchase-orders/new`, and the filters/table remain unchanged.
2. Set a status and supplier ID, then change pages. Confirm both filters remain active and the list stays paginated by the server.
3. Log in as Storekeeper and open **Purchase orders**. Confirm the list remains readable and **New purchase order** is absent.
4. Repeat at desktop and narrow mobile widths; confirm no new horizontal overflow or changed table behavior.
5. Watch both Django and frontend terminals for errors.
