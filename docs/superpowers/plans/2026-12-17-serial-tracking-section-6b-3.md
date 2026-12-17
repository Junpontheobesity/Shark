# Serial Tracking Section 6B-3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete serial tracking UI and product serial read access for receive, issue, adjustment, and product detail flows.

**Architecture:** Add a focused reusable serial input and serial query hook, extend existing typed stock/product models, expose a read-only Django product serial endpoint, and add an admin-only adjustment page that reuses the existing line editor and stock mutation API.

**Tech Stack:** Django REST Framework, React, TypeScript, React Hook Form, Zod, TanStack Query, Tailwind, shadcn/ui patterns, Vitest, React Testing Library.

**Spec:** [prompts/serial-tracking-section-6b-3.md](../../../prompts/serial-tracking-section-6b-3.md)

## Global Constraints

- Frontend Zod validation is user feedback only; backend services remain authoritative.
- Receive, issue, and adjustment mutations stay transactional in Django.
- The adjustment route and mutation remain admin-only.
- Quantity-only products must not submit or require `serials`.
- Serialized count equals quantity for receipt/issue and absolute on-hand-to-counted difference for adjustment.
- Serial numbers are trimmed and uppercased before API submission and storage.
- `GET /api/v1/products/{id}/serials/` is read-only and available to both authenticated roles.
- No migration or model change is expected.
- No sales, variants, batch, barcode, warranty, history, or serial mutation UI is allowed.

## Review Focus

- Pasted whitespace, blank lines, and duplicates must be counted and validated deliberately; test `SerialInput`/`LineItemsEditor`.
- A receive quantity of zero must not require serials or submit a serialized line.
- An adjustment from counted 1 to on-hand 3 is a negative change of 2 and requires exactly 2 serial names; test the adjustment page.
- Storekeeper access to the adjustment route and API must remain blocked.
- Unknown product and empty serial-list requests must have defined 404 and 200 behavior; test the product serial endpoint.
- Serial data refetches after stock success without stale product-detail serial rows; test invalidation and the detail page.

---

### Task 1: Add product serial endpoint and tests

**Files:**
- Modify: `backend/apps/catalog/views.py`
- Modify: `backend/apps/catalog/tests/test_api.py`
- Create or modify: `backend/apps/catalog/serializers.py`

**Interfaces:**
- Produces: `GET /api/v1/products/{id}/serials/`
- Response row: `{ id, serial_number, status, in_txn, out_txn, created_at, updated_at }`
- Access: `IsActiveUser`, with admin and storekeeper allowed

- [ ] **Step 1: Add Django API tests**

Add tests asserting:
- admin receives `200` and ordered serial rows for a tracked product;
- storekeeper receives `200`;
- unknown product receives `404`;
- product with no serial rows receives `200` with `[]`;
- response status values and transaction links match the model.

- [ ] **Step 2: Run the focused catalog tests and verify RED**

Run: `python manage.py test apps.catalog.tests.test_api`
Expected: one or more serial endpoint tests fail because the route/action does not exist.

- [ ] **Step 3: Implement read-only endpoint**

Add a product viewset action or dedicated view that uses `get_object_or_404(Product, pk=...)`, queries `product.serials.order_by("serial_number")`, and serializes model fields. Keep it authenticated and read-only.

- [ ] **Step 4: Run the focused tests**

Run: `python manage.py test apps.catalog.tests.test_api`
Expected: catalog API tests pass, including serial endpoint cases.

### Task 2: Add SerialInput and LineItemsEditor serial state

**Files:**
- Create: `frontend/src/components/SerialInput.tsx`
- Modify: `frontend/src/components/LineItemsEditor.tsx`
- Modify: `frontend/src/components/LineItemsEditor.test.tsx`
- Modify: `frontend/src/types/product.ts`

**Interfaces:**
- `SerialInputProps`: `{ value: string[]; quantity: number; onChange: (serials: string[]) => void; id: string; error?: string }`
- `LineItemValue`: add `serials?: string[]`
- A serialized product renders SerialInput only when `tracks_serial === 1`.

- [ ] **Step 1: Add failing component tests**

Test `SerialInput` for normalized one-line-per-value behavior, count mismatch, blank-line handling, duplicate retention, and accessible error output. Test `LineItemsEditor` with a tracked product and an untracked product.

- [ ] **Step 2: Run focused frontend tests and verify RED**

Run: `npm run test -- --run src/components/LineItemsEditor.test.tsx`
Expected: SerialInput and tracked-product tests fail.

- [ ] **Step 3: Implement component and shared line state**

Add `serials?: string[]` to line state, `tracks_serial: number` to product types, and render SerialInput for tracked products. Normalize only at submission, while preserving duplicate and blank-line feedback in the UI.

- [ ] **Step 4: Run focused tests**

Run: `npm run test -- --run src/components/LineItemsEditor.test.tsx`
Expected: component tests pass.

### Task 3: Add serials to receive and issue forms

**Files:**
- Modify: `frontend/src/features/purchase-orders/types.ts`
- Modify: `frontend/src/features/purchase-orders/schemas.ts`
- Modify: `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx`
- Modify: `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.test.tsx`
- Modify: `frontend/src/features/stock/pages/IssueStockPage.tsx`
- Modify: `frontend/src/features/stock/pages/IssueStockPage.test.tsx`
- Modify: `frontend/src/features/stock/schemas.ts`
- Modify: `frontend/src/features/stock/types.ts`
- Modify: `backend/apps/purchasing/serializers.py`

**Interfaces:**
- `PurchaseOrderLine.tracks_serial: number`
- `ReceiptLineInput.serials?: string[]`
- `IssueLineInput.serials?: string[]`

- [ ] **Step 1: Add failing receive and issue tests**

Add tests for exact receive count, normalized payload, issue exact count, duplicate issue serial feedback, and quantity-only payload omission.

- [ ] **Step 2: Run focused tests and verify RED**

Run:
- `npm run test -- --run src/features/purchase-orders/pages/PurchaseOrderReceivePage.test.tsx`
- `npm run test -- --run src/features/stock/pages/IssueStockPage.test.tsx`
Expected: serialized payload tests fail.

- [ ] **Step 3: Extend PO line metadata and stock forms**

Expose read-only `tracks_serial` on purchase-order lines. Add receive-line serial state, Zod count validation, normalized issue payload serials, and matching backend/serial error mapping.

- [ ] **Step 4: Run focused tests**

Run both receive and issue test files.
Expected: both pass.

### Task 4: Add the admin adjustment form

**Files:**
- Create: `frontend/src/features/stock/pages/AdjustmentStockPage.tsx`
- Create: `frontend/src/features/stock/pages/AdjustmentStockPage.test.tsx`
- Modify: `frontend/src/features/stock/types.ts`
- Modify: `frontend/src/features/stock/schemas.ts`
- Modify: `frontend/src/app/router.tsx`
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`

**Interfaces:**
- Route: `/stock/adjustments`
- `AdjustmentLineInput.serials?: string[]`
- Uses `LineItemsEditor`, `useAdjustStock`, `useRequestKey`, and the existing stock API shape.

- [ ] **Step 1: Add failing adjustment tests**

Test positive adjustment count, negative adjustment absolute count, normalization, admin route presence, storekeeper route guard, and serial omission for quantity-only products.

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npm run test -- --run src/features/stock/pages/AdjustmentStockPage.test.tsx`
Expected: adjustment page tests fail because page and route do not exist.

- [ ] **Step 3: Implement adjustment page**

Add route and admin guard, a counted quantity line editor, mandatory note, request key, serialized count feedback, normalized payload construction, and dashboard link for admin only.

- [ ] **Step 4: Run the focused test**

Run: `npm run test -- --run src/features/stock/pages/AdjustmentStockPage.test.tsx`
Expected: adjustment tests pass.

### Task 5: Add product serial query and detail UI

**Files:**
- Modify: `frontend/src/features/products/api.ts`
- Modify: `frontend/src/features/products/api.test.ts`
- Modify: `frontend/src/features/products/hooks.ts`
- Modify: `frontend/src/features/products/pages/ProductDetailPage.tsx`
- Modify: `frontend/src/features/products/pages/ProductDetailPage.test.tsx`
- Modify: `frontend/src/features/stock/hooks.ts`

**Interfaces:**
- `getProductSerials(id): Promise<ProductSerial[]>`
- `useProductSerials(id): UseQueryResult<ProductSerial[]>`
- `productSerialKeys.detail(id)`

- [ ] **Step 1: Add failing API and detail tests**

Test endpoint request and detail states: loading, success rows, empty, error/retry, and no serial section for untracked products.

- [ ] **Step 2: Run focused tests and verify RED**

Run:
- `npm run test -- --run src/features/products/api.test.ts`
- `npm run test -- --run src/features/products/pages/ProductDetailPage.test.tsx`
Expected: serial API/hook/detail tests fail.

- [ ] **Step 3: Implement serial query and detail section**

Add typed `ProductSerial` and API hook, render a compact serial number/status list only for tracked products, and invalidate serial detail queries after stock mutations.

- [ ] **Step 4: Run focused tests**

Run both product test files.
Expected: both pass.

### Task 6: Verify and finish

**Files:**
- Any directly related documentation in `docs/DESIGN.md`

- [ ] **Step 1: Run backend verification**

Run:
- `python manage.py makemigrations --check --dry-run`
- `python manage.py check`
- `python manage.py test apps.catalog.tests.test_api apps.inventory.tests.test_api apps.inventory.tests.test_services apps.inventory.tests.test_models core.tests.test_api_contract`

- [ ] **Step 2: Run frontend verification**

Run:
- `npm run test -- --run`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

- [ ] **Step 3: Run start commands**

Start Django and Vite, then verify receive, issue, adjustment, product serial endpoint, and product detail states in the browser/Postman.

- [ ] **Step 4: Review the diff**

Confirm only Section 6B-3 files changed, no migration or model change exists, and no out-of-scope sales or variants code was introduced.
