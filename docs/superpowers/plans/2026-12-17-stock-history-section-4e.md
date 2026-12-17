# Stock History Section 4E Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the read-only stock history and document detail UI, product history/on-hand display, and URL-bound low-stock filtering.

**Architecture:** Keep the existing feature boundaries: thin Django list views with validated query parameters, typed stock API functions and TanStack hooks, and route-level React pages composed from existing DataTable/FilterBar components.

**Tech Stack:** Django REST Framework, React, TypeScript, React Router, TanStack Query, Tailwind CSS, shadcn/ui, Vitest, React Testing Library.

**Spec:** `prompts/frontend-stock-section-4e.md`

## Global Constraints

- Every route requires authentication; history/document reads allow both admin and storekeeper.
- No stock document or ledger update/delete endpoint or UI.
- The frontend does not calculate quantities or duplicate stock business rules.
- Filters and pagination live in URL query strings.
- Low stock means `0 < quantity_on_hand <= reorder_level`; the UI must not call it out of stock.
- No migrations or database schema changes.

## Review Focus

- Invalid or reversed filter ranges must return 400 and not silently empty; tests in Task 1.
- Document filters must be distinct across repeated matching transactions; tests in Task 1.
- Reloaded history URLs must restore filters and page; tests in Task 2.
- Both roles must read history and document detail; tests in Tasks 2 and 3.
- Product detail history must remain read-only and show on-hand; tests in Task 4.
- The `low_stock=true` URL must survive reload and clearing removes the parameter; tests in Task 4.

---

### Task 1: Add document list filters

**Files:**
- Modify: `backend/apps/inventory/serializers.py`
- Modify: `backend/apps/inventory/views.py`
- Test: `backend/apps/inventory/tests/test_api.py`

**Interfaces:**
- Consumes: existing `StockTransactionFilterSerializer` and `StockDocument` models.
- Produces: validated `product`, `type`, `date_from`, and `date_to` filters on document list; no model/migration changes.

- [ ] **Step 1: Add backend API tests** for product, type, inclusive date range, reversed range, invalid product/type/date, and distinct documents.
- [ ] **Step 2: Run the focused inventory API test module and verify the new tests fail.**
- [ ] **Step 3: Add a document filter serializer and apply its validated values in `StockDocumentListView`, preserving `po` and `doc_type` behavior.**
- [ ] **Step 4: Run the focused inventory API test module and verify it passes.**
- [ ] **Step 5: Commit with `test: add stock document filters` and a co-authored trailer.**

### Task 2: Add stock history page

**Files:**
- Create: `frontend/src/features/stock/pages/StockHistoryPage.tsx`
- Create: `frontend/src/features/stock/pages/StockHistoryPage.test.tsx`
- Modify: `frontend/src/features/stock/api.ts`
- Modify: `frontend/src/features/stock/hooks.ts`
- Modify: `frontend/src/features/stock/types.ts`
- Modify: `frontend/src/app/router.tsx`
- Modify: `frontend/src/layouts/AppLayout.tsx`
- Test: `frontend/src/app/router.test.tsx`

**Interfaces:**
- Consumes: existing `useStockTransactions`, `useStockDocuments`, `useProducts`, `DataTable`, `FilterBar`.
- Produces: `/stock/history` route and URL-backed ledger/document tabs.

- [ ] **Step 1: Add page and route tests that fail until the history page exists and the route/nav entries are present.**
- [ ] **Step 2: Run the focused Vitest files and verify they fail.**
- [ ] **Step 3: Implement the history page, stock API params, route, and desktop/mobile navigation with shared URL filters and pagination.**
- [ ] **Step 4: Run the focused Vitest files and verify they pass.**
- [ ] **Step 5: Commit with `feat: add stock history page` and a co-authored trailer.**

### Task 3: Add document detail page

**Files:**
- Create: `frontend/src/features/stock/pages/StockDocumentDetailPage.tsx`
- Create: `frontend/src/features/stock/pages/StockDocumentDetailPage.test.tsx`
- Modify: `frontend/src/app/router.tsx`

**Interfaces:**
- Consumes: existing `useStockDocument(id)`, `StockDocumentDetail`, and `StockTransaction`.
- Produces: `/stock/documents/:id` read-only detail route.

- [ ] **Step 1: Add detail tests for header, nested lines, invalid ID, loading/error/empty states, and back navigation; verify RED.**
- [ ] **Step 2: Implement the detail page and route.**
- [ ] **Step 3: Run the focused detail and router tests and verify GREEN.**
- [ ] **Step 4: Commit with `feat: add stock document detail` and a co-authored trailer.**

### Task 4: Extend product detail and verify low-stock URL behavior

**Files:**
- Modify: `frontend/src/features/products/pages/ProductDetailPage.tsx`
- Modify: `frontend/src/features/products/pages/ProductDetailPage.test.tsx`
- Modify: `frontend/src/features/products/pages/ProductsListPage.tsx`
- Modify: `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- Modify: `frontend/src/features/stock/api.ts`
- Modify: `frontend/src/features/stock/hooks.ts`

**Interfaces:**
- Consumes: existing product detail query and stock transaction/product-history API.
- Produces: on-hand display, product ledger rows, and confirmed `low_stock=true` URL behavior.

- [ ] **Step 1: Add/adjust tests for product on-hand/history and direct/reloaded/cleared low-stock URLs; verify RED.**
- [ ] **Step 2: Add a typed product-history API/hook or use existing transaction filtering, then render the product history table.**
- [ ] **Step 3: Preserve/refine the existing low-stock control and ensure `low_stock=true` is set/removed correctly.**
- [ ] **Step 4: Run the targeted product and stock tests and verify GREEN.**
- [ ] **Step 5: Commit with `feat: add product stock history` and a co-authored trailer.**
