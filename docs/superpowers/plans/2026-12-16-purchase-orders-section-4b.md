# Purchase Orders Section 4B Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the PO receive page, detail-page receive action and receipts display, with client-side quantity validation and double-submit protection.

**Architecture:** Reuse the existing purchase-order query and stock receipt mutation. Keep page state and React Hook Form/Zod validation in the frontend; keep outstanding and receipt truth from API response data. Add only a minimal PO filter to the existing stock-document list API if the detail page cannot otherwise retrieve complete receipt rows.

**Tech Stack:** React 19, TypeScript, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS, Django REST Framework.

**Spec:** `prompts/purchase-orders-section-4b.md`

## Global Constraints

- Receiving is purchase-order-based and allowed only for `ORDERED` and `PARTIALLY_RECEIVED`.
- Receiving may not exceed `quantity_ordered - quantity_received`.
- Admin and Storekeeper may receive.
- Duplicate submissions use a stable request key.
- The frontend does not duplicate backend stock authority.
- Serial tracking remains deferred.

## Review Focus

- Out-of-bounds quantity must fail inline and never reach the API; test positive, zero, negative, fractional, and over-outstanding values.
- Rapid repeated submit must make one mutation call; test the pending guard.
- Receive button and route must be available to both roles; test both role values.
- Receipts must belong to the current PO and expose loading and empty states.

---

### Task 1: Add Receive Page and Validation Tests

**Files:**
- Create: `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.test.tsx`
- Create: `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx`
- Modify: `frontend/src/app/router.tsx`
- Modify: `frontend/src/features/purchase-orders/schemas.ts`

- [ ] **Step 1: Write receive-page tests** for over-outstanding, all-zero, successful payload, pending disable, and duplicate submit.
- [ ] **Step 2: Run `npm run test -- --run src/features/purchase-orders/pages/PurchaseOrderReceivePage.test.tsx`** and verify it fails because the page is absent.
- [ ] **Step 3: Add a receive Zod schema and receive page using `usePurchaseOrder`, `useReceiveStock`, and `useRequestKey`.**
- [ ] **Step 4: Register `/purchase-orders/:id/receive` in the protected app router.**
- [ ] **Step 5: Run the focused receive-page test** and verify it passes.

### Task 2: Add PO Detail Receive and Receipts

**Files:**
- Modify: `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
- Modify: `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.test.tsx`
- Modify: `frontend/src/features/stock/api.ts`
- Modify: `frontend/src/features/stock/types.ts`
- Modify: `frontend/src/features/stock/hooks.ts`
- Modify: `backend/apps/inventory/views.py` only if PO-filter support is needed
- Modify: `backend/apps/inventory/tests/test_api.py` only if PO-filter support is needed

- [ ] **Step 1: Add detail-page tests** for Receive visibility to both roles on open statuses and hidden on closed statuses.
- [ ] **Step 2: Run `npm run test -- --run src/features/purchase-orders/pages/PurchaseOrderDetailPage.test.tsx`** and verify Receive tests fail.
- [ ] **Step 3: Add the Receive link and receipts query/section to the detail page.**
- [ ] **Step 4: Add a typed PO filter to stock-document API types/hooks or implement the minimum backend filter, based on existing API behavior.**
- [ ] **Step 5: Run focused detail-page and stock API tests** and verify they pass.

### Task 3: Verification and Final Review

**Files:**
- All files changed for Section 4B.

- [ ] **Step 1: Run frontend typecheck, lint, focused tests, full frontend tests, and build.**
- [ ] **Step 2: Run backend checks/tests if backend files changed.**
- [ ] **Step 3: Inspect the final diff and report every deviation or ruling.**
