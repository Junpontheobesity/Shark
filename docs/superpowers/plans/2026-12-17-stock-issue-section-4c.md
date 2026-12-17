# Stock Issue Page Section 4C Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the authenticated `/stock/issue` form for both roles with validation, on-hand display, request-key retry safety, and insufficient-stock field errors.

**Architecture:** The page composes existing React Hook Form/Zod patterns with the shared `LineItemsEditor`, `ProductPicker`, `useIssueStock`, `useRequestKey`, and `mapStockApiError`. Route and sidebar changes add only navigation; no backend or stock calculations are added.

**Tech Stack:** React, TypeScript, React Router, TanStack Query, React Hook Form, Zod, Tailwind, shadcn/ui, Vitest, React Testing Library

**Spec:** `prompts/stock-issue-section-4c.md`

## Global Constraints

- Issue stock remains allowed to both admin and storekeeper roles.
- The reason is mandatory and limited to `SALE`, `DAMAGED_LOST`, `RETURN_TO_SUPPLIER`, and `INTERNAL_USE`.
- Every submission uses `useRequestKey`; failed retries reuse it and success regenerates it.
- Submit disables while pending.
- `insufficient_stock` maps to the matching product line, not a general toast.
- Frontend validation is feedback only; backend remains authoritative.
- No backend, serial, sales, adjustment, or history implementation.

## Review Focus

- Wrong line selected for insufficient stock: test `details.product_id` matches the second product line.
- Retry without changing the key: test two mutation calls share `requestKey`.
- Success-only key regeneration: test failure preserves the key and success creates a new key.
- Duplicate products and no-lines: test Zod rejects before mutation.
- Mobile drawer: test Issue stock remains available for storekeeper and admin.
- Unmapped backend errors: test one toast instead of duplicated field output.

---

### Task 1: Add issue form schema and failing line-editor/on-hand tests

**Files:**
- Create: `frontend/src/features/stock/schemas.ts`
- Modify: `frontend/src/components/LineItemsEditor.tsx`
- Modify: `frontend/src/components/LineItemsEditor.test.tsx`
- Test: `frontend/src/features/stock/schemas.test.ts`

**Interfaces:**
- Consumes: existing `LineItemValue`, existing `Product.quantity_on_hand`.
- Produces: `issueStockSchema`, `IssueStockFormValues`, and optional `showOnHand`/`lineErrors` props on `LineItemsEditor`.

- [ ] **Step 1: Write failing schema tests for required reason, at least one line, duplicate products, missing products, positive integer quantities.**
- [ ] **Step 2: Run `npm test -- --run src/features/stock/schemas.test.ts` from `frontend/`; expected: fail because the schema does not exist.**
- [ ] **Step 3: Write the minimal Zod schema and export `IssueStockFormValues`.**
- [ ] **Step 4: Add the optional `showOnHand` prop and a `lineErrors?: Record<number, string>` prop to `LineItemsEditor`; render `On hand: <quantity>` beside quantity and render the matching line error.**
- [ ] **Step 5: Add focused LineItemsEditor tests for on-hand text and matching line error.**
- [ ] **Step 6: Run `npm test -- --run src/features/stock/schemas.test.ts src/components/LineItemsEditor.test.tsx`; expected: PASS.**

### Task 2: Add the issue page and route

**Files:**
- Create: `frontend/src/features/stock/pages/IssueStockPage.tsx`
- Create: `frontend/src/features/stock/pages/IssueStockPage.test.tsx`
- Modify: `frontend/src/app/router.tsx`
- Modify: `frontend/src/layouts/AppLayout.tsx`

**Interfaces:**
- Consumes: `useIssueStock`, `useRequestKey`, `useProductSearch`, `mapStockApiError`, `issueStockSchema`.
- Produces: route `IssueStockPage` and navigation label `Issue stock`.

- [ ] **Step 1: Write failing page tests for reason validation, mutation payload, pending submit disable, request-key reuse on failure, regeneration on success, and insufficient-stock line mapping.**
- [ ] **Step 2: Run `npm test -- --run src/features/stock/pages/IssueStockPage.test.tsx`; expected: fail because the page does not exist.**
- [ ] **Step 3: Implement the issue page with React Hook Form/Zod and existing Sonner conventions.**
- [ ] **Step 4: Add `/stock/issue` to the authenticated router without `AdminRoute`.**
- [ ] **Step 5: Add `Issue stock` to the AppLayout navigation for both roles.**
- [ ] **Step 6: Run the page test file and AppLayout tests; expected: PASS.**

### Task 3: Final frontend verification and review

**Files:**
- Modify only as required by failing verification or final review.

- [ ] **Step 1: Run `npm run typecheck` from `frontend/`; expected: exit 0.**
- [ ] **Step 2: Run `npm run lint`; expected: exit 0.**
- [ ] **Step 3: Run `npm test -- --run features/stock src/components/LineItemsEditor.test.tsx src/layouts/AppLayout.test.tsx`; expected: all relevant tests pass.**
- [ ] **Step 4: Run `npm run build`; expected: exit 0.**
- [ ] **Step 5: Inspect the complete diff and verify no backend or unrelated files changed.**
