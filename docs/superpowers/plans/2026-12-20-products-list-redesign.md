# Products List Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make product identity and stock position scannable in the first table cell while preserving the Products page's existing data and behavior.

**Architecture:** Keep `ProductsListPage` as the route-level composition and continue using the shared `DataTable`, `FilterBar`, `CatalogImage`, and `StatusBadge`. Group product name, SKU, on-hand quantity, and stock status in the Product cell; retain category, price, product status, and admin actions as secondary columns.

**Tech Stack:** React, TypeScript, React Router, Tailwind CSS, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-20-products-list-redesign-design.md`

## Global Constraints

- The frontend displays what the API returns. It does not decide stock quantities and does not duplicate business logic.
- Permissions are enforced on the backend. Hiding a button in the UI is cosmetic.
- Keep current product search, category/stock/status filters, URL state, pagination, default ordering, and admin-only actions.
- Do not add a backend endpoint, API contract, business rule, dependency, or shared table redesign.
- Keep the approved Freight Manifest theme, compact catalog image, and accessible status labels.

## Review Focus

- A long product name must not hide the SKU, on-hand quantity, or stock status; pin all text in the same first-cell test.
- At narrow widths, essential stock information must stay in the first cell; test the DOM grouping and manually review the 320px and 375px layouts.
- Stock classification must remain distinct from active/inactive product status, including an inactive out-of-stock row; retain and run the existing status-independence test.
- Storekeepers must not see Add, Edit, Activate, or Deactivate actions; retain and run the existing role-visibility tests.
- Missing product images must retain the accessible placeholder and not obscure identity or stock fields; retain and run the existing image-placeholder test.

## Execution Gate

After this plan is approved, create `prompts/products-list-redesign.md` with the required visual, behavior, security, acceptance, check, and manual-test details. Ask the user to approve that prompt before changing application code. Mark Phase 4A ACTIVE in `docs/IMPLEMENTATION-PROGRESS.md` only after that prompt approval. Do not start implementation before both gates are cleared.

### Task 1: Group product identity and stock signals

**Files:**
- Modify: `frontend/src/features/products/pages/ProductsListPage.tsx`
- Test: `frontend/src/features/products/pages/ProductsListPage.test.tsx`

**Interfaces:**
- Consumes: Existing `ProductDetail` fields `name`, `sku`, `quantity_on_hand`, `stock_status`, `image_url`, and `updated_at`.
- Produces: No API or shared-component interface changes; the Product table cell presents the existing product and stock fields together.

- [ ] **Step 1: Add a failing test for the compact Product cell**

Add a test with a long product name that asserts the first Product cell contains the product name, SKU, on-hand quantity, stock-status label, and accessible image/placeholder. Keep assertions that category, prices, product status, and actions remain present as separate table data.

- [ ] **Step 2: Run the focused test and confirm it fails**

Run from `frontend`: `npm run test -- --run src/features/products/pages/ProductsListPage.test.tsx`

Expected: the new first-cell grouping assertion fails because SKU, quantity, and stock status are currently in separate columns.

- [ ] **Step 3: Update the Products page table composition**

In `ProductsListPage.tsx`, place the existing compact `CatalogImage`, product link, SKU, quantity, and `StatusBadge` together in the Product cell. Keep Category, Selling Price, Unit Cost, product Status, and admin-only Actions as separate columns. Right-align both prices. Do not change the query, URL state, `DataTable`, pagination, or role checks.

- [ ] **Step 4: Update expected columns and run the focused tests**

Update the current column-order assertion for the grouped Product cell, then run:

Run from `frontend`: `npm run test -- --run src/features/products/pages/ProductsListPage.test.tsx`

Expected: all `ProductsListPage` tests pass, including the new grouped-content test and existing filter, URL, image, stock-status, and role tests.

- [ ] **Step 5: Run frontend validation**

Run from `frontend`: `npm run typecheck`

Expected: exit code 0.

Run from `frontend`: `npm run lint`

Expected: exit code 0; report any existing warnings without changing unrelated code.

Run from `frontend`: `npm run build`

Expected: exit code 0; report any existing build warnings.

- [ ] **Step 6: Run backend validation**

Run from `backend`: `python manage.py check`

Expected: `System check identified no issues (0 silenced).`

- [ ] **Step 7: Manually review responsive and role behavior**

At 320px, 375px, 768px, 1024px, and 1440px, log in as Admin and Storekeeper, open Products, verify the first cell keeps product identity and stock signals visible, and confirm only the existing table viewport scrolls horizontally. Verify filters and pagination still work; Storekeeper sees no mutation actions.

### Task 2: Record review outcome

**Files:**
- Modify: `docs/IMPLEMENTATION-PROGRESS.md`

**Interfaces:**
- Consumes: Task 1 implementation, validation results, reviewer findings, and explicit user approval.
- Produces: Phase 4A status and review notes; Phase 4B remains the next pending checkpoint.

- [ ] **Step 1: Review the implementation and test results**

Check that the diff is limited to the approved Products page change and its tests, that all specified commands were run, and that responsive and role checks are recorded accurately.

- [ ] **Step 2: Update checkpoint status only after user approval**

After implementation review and explicit user approval, mark Phase 4A COMPLETED, record the exact validation and review outcome, and set Phase 4B as NEXT / PENDING. Do not mark the checkpoint complete from implementation or automated tests alone.
