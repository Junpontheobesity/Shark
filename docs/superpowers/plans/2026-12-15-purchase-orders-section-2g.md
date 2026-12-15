# Purchase Orders Section 2G Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the purchase-order list, detail, create, and DRAFT-only edit frontend for admin and storekeeper roles.

**Architecture:** Feature-first React files own PO types, API calls, TanStack Query hooks, Zod validation, and pages. Existing route guards, supplier/product hooks, and shared UI components remain reusable; the backend stays authoritative for permissions and lifecycle transitions.

**Tech Stack:** React 19, TypeScript strict, React Router, TanStack Query, React Hook Form, Zod, shadcn/ui, Tailwind CSS, Vitest, Testing Library.

**Spec:** `prompts/purchase-orders-section-2g.md`

## Global Constraints

- Admin-only create, update, mark ordered, and cancel UI.
- Storekeepers may list and retrieve POs but may not mutate them.
- Lines are editable only in DRAFT.
- No receive button, receive route, stock writes, serial tracking, or sales UI.
- Use existing authenticated `apiClient`, shared components, and Sonner toasts.
- Keep frontend validation mirrored to backend but never duplicate authorization or stock business logic.

## Review Focus

- Direct storekeeper navigation to create/edit routes must be redirected by `AdminRoute`; test this in the router.
- Illegal or stale lifecycle actions must show API errors and leave status unchanged; test detail mutation error handling.
- DRAFT edit must replace all nested lines while non-DRAFT detail has no edit form; test DRAFT and ORDERED states.
- Missing, duplicate, and zero-valued lines must be blocked before submit; test the Zod schema.
- No receive affordance or route may appear; test the detail page and route table.

---

### Task 1: Add PO Types, API Layer, Hooks, and Schema

**Files:**
- Create: `frontend/src/features/purchase-orders/types.ts`
- Create: `frontend/src/features/purchase-orders/api.ts`
- Create: `frontend/src/features/purchase-orders/hooks.ts`
- Create: `frontend/src/features/purchase-orders/schemas.ts`
- Test: `frontend/src/features/purchase-orders/schemas.test.ts`

**Interfaces:**
- Consumes: existing `apiClient`, `Supplier` and `Product` types.
- Produces: `PurchaseOrder`, `PurchaseOrderPage`, `PurchaseOrderInput`, `PurchaseOrderUpdateInput`, `PurchaseOrderListParams`, `purchaseOrderKeys`, `usePurchaseOrders`, `usePurchaseOrder`, `useCreatePurchaseOrder`, `useUpdatePurchaseOrder`, `useMarkPurchaseOrderOrdered`, `useCancelPurchaseOrder`, `purchaseOrderSchema`.

- [ ] **Step 1: Write failing schema tests for at least one line, duplicate products, positive quantities, nonnegative cost, and date order.**

Run: `cd frontend && npm test -- --run src/features/purchase-orders/schemas.test.ts`

Expected: FAIL because the PO schema does not exist.

- [ ] **Step 2: Implement the PO feature types, API calls, TanStack Query hooks, and Zod schema.**

Use the existing API type and hook conventions. The list API must accept `page`, `page_size`, `status`, and `supplier`. Mark ordered and cancel must send empty POST bodies.

- [ ] **Step 3: Run the focused schema test.**

Run: `cd frontend && npm test -- --run src/features/purchase-orders/schemas.test.ts`

Expected: PASS.

### Task 2: Add PO List Page

**Files:**
- Create: `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.tsx`
- Test: `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.test.tsx`

**Interfaces:**
- Consumes: `usePurchaseOrders`, `useAuth`, `DataTable`, `StatusBadge`.
- Produces: `/purchase-orders` page content.

- [ ] **Step 1: Write tests that admin sees “New purchase order” and storekeeper does not.**

Run: `cd frontend && npm test -- --run src/features/purchase-orders/pages/PurchaseOrdersListPage.test.tsx`

Expected: FAIL because the page does not exist.

- [ ] **Step 2: Implement the list page with PO-number links, status badges, supplier/status filters in URL state, and server pagination.**

No edit or lifecycle controls belong on the list page.

- [ ] **Step 3: Run the focused list test.**

Run: `cd frontend && npm test -- --run src/features/purchase-orders/pages/PurchaseOrdersListPage.test.tsx`

Expected: PASS.

### Task 3: Add PO Detail Page

**Files:**
- Create: `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
- Test: `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.test.tsx`

**Interfaces:**
- Consumes: `usePurchaseOrder`, `useMarkPurchaseOrderOrdered`, `useCancelPurchaseOrder`, `useAuth`, `ConfirmDialog`, `StatusBadge`.
- Produces: `/purchase-orders/:id` read/detail view and confirmed admin lifecycle actions.

- [ ] **Step 1: Write tests for DRAFT admin controls, DRAFT-only edit visibility, storekeeper read-only visibility, and no receive control.**

Run: `cd frontend && npm test -- --run src/features/purchase-orders/pages/PurchaseOrderDetailPage.test.tsx`

Expected: FAIL because the detail page does not exist.

- [ ] **Step 2: Implement detail metadata and lines, confirm mark-ordered/cancel dialogs, mutation feedback, and DRAFT-only edit.**

Use cancel for DRAFT, ORDERED, and PARTIALLY_RECEIVED; show no receive control anywhere.

- [ ] **Step 3: Run the focused detail test.**

Run: `cd frontend && npm test -- --run src/features/purchase-orders/pages/PurchaseOrderDetailPage.test.tsx`

Expected: PASS.

### Task 4: Add PO Create/Edit Form

**Files:**
- Create: `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.tsx`
- Test: `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.test.tsx`

**Interfaces:**
- Consumes: `purchaseOrderSchema`, `usePurchaseOrder`, `useCreatePurchaseOrder`, `useUpdatePurchaseOrder`, `useSuppliers`, `useProductSearch`, `LineItemsEditor`, `SelectField`.
- Produces: create/edit form behavior at `/purchase-orders/new` and `/purchase-orders/:id/edit`.

- [ ] **Step 1: Write tests for create submission, DRAFT edit replacement, and non-DRAFT edit guard.**

Run: `cd frontend && npm test -- --run src/features/purchase-orders/pages/PurchaseOrderFormPage.test.tsx`

Expected: FAIL because the form page does not exist.

- [ ] **Step 2: Implement create and DRAFT edit modes with active supplier data and controlled product line data.**

Map API field errors to form fields, toast unmapped errors, and navigate to detail after success.

- [ ] **Step 3: Run the focused form test.**

Run: `cd frontend && npm test -- --run src/features/purchase-orders/pages/PurchaseOrderFormPage.test.tsx`

Expected: PASS.

### Task 5: Wire Routes and Navigation

**Files:**
- Modify: `frontend/src/app/router.tsx`
- Modify: `frontend/src/layouts/AppLayout.tsx`

- [ ] **Step 1: Add list/detail/form imports and route entries.**

Protect new/edit routes with `AdminRoute`; list/detail stay under `ProtectedRoute`.

- [ ] **Step 2: Add “Purchase orders” to sidebar and mobile navigation.**

Use the existing navigation item pattern for both roles.

- [ ] **Step 3: Run typecheck and the existing route/page tests.**

Run: `cd frontend && npm run typecheck && npm test -- --run src/features/purchase-orders src/features/products src/features/suppliers`

Expected: typecheck exit 0 and focused tests pass.

### Task 6: Full Verification

**Files:**
- Verify only; no unrelated edits.

- [ ] **Step 1: Run the full frontend test suite.**

Run: `cd frontend && npm test -- --run`

Expected: 0 failures.

- [ ] **Step 2: Run lint and build.**

Run: `cd frontend && npm run lint && npm run build`

Expected: lint and build exit 0.

- [ ] **Step 3: Run Django check.**

Run: `cd backend && python manage.py check`

Expected: `System check identified no issues (0 silenced)`.
