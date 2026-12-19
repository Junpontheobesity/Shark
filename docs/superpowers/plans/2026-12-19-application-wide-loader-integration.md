# Application-Wide Loader Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native in this session) or superpowers:subagent-driven-development.

**Goal:** Integrate the existing Xevrion loader components across appropriate SHARK frontend loading and mutation states without changing application behavior or architecture.

**Architecture:** Add small shared loading primitives, then replace existing loading markup in shared components and directly related feature components. Keep page data fetching in TanStack Query and action pending state in existing mutations/local form state.

**Tech Stack:** React 19, TypeScript, Tailwind CSS, React Testing Library, Vitest, TanStack Query.

**Spec:** `prompts/application-wide-loader-integration.md`

## Global Constraints

- Use `Spinner` for short button/actions, `PulseDots` for inline search, `IndeterminateBar` for longer processing, and `SkeletonLines` for initial content.
- Preserve React Query loading, error, retry, empty, validation, toast, navigation, and permission behavior.
- No artificial delays, demo routes, backend changes, API changes, JWT storage changes, or unrelated login/layout work.
- Preserve stable layout dimensions and reduced-motion behavior.
- Add focused tests before implementation and use the existing Vitest/RTL conventions.

## Review Focus

- Initial table/page loading must not collapse or remove pagination controls: owned by the shared DataTable/loading task.
- Button pending states must not change dimensions or expose repeated loaders: owned by the action-control task.
- Inline product search must show loading without replacing results/error/empty states: owned by the ProductPicker task.
- Confirmation mutations must keep cancel behavior and disable only the confirm action appropriately: owned by the ConfirmDialog/task-action task.
- Logout and auth submission must not change route or token behavior: owned by layout/auth task.

---

### Task 1: Shared Loading Primitives

**Files:**
- Modify: `frontend/src/components/QueryState.tsx`
- Modify: `frontend/src/components/DataTable.tsx`
- Test: focused tests for loading behavior in existing or new component test files

**Interfaces:**
- `LoadingState({ label, variant? })` remains compatible with existing callers.
- `DataTable` remains compatible with existing props and loading behavior.
- Reuse `SkeletonLines` for initial section/table loading.

- [ ] **Step 1: Write failing tests** for `LoadingState` rendering a status with accessible label and `DataTable` rendering stable loading feedback.
- [ ] **Step 2: Run focused tests** and verify they fail because the new Xevrion markup is absent.
- [ ] **Step 3: Implement shared loading markup** using `SkeletonLines` while preserving retry, empty, pagination, and error branches.
- [ ] **Step 4: Run focused tests** and verify them green.

### Task 2: Dashboard and KPI Loading

**Files:**
- Modify: `frontend/src/features/dashboard/components/KpiCard.tsx`
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

**Interfaces:**
- `KpiCard` props remain unchanged.
- Loading KPI markup uses compact `SkeletonLines` and preserves fixed card height.

- [ ] **Step 1: Update tests** to require accessible skeleton loading and existing summary loading behavior.
- [ ] **Step 2: Run focused tests** and verify the new assertions fail.
- [ ] **Step 3: Replace KPI pulse placeholders** with compact `SkeletonLines`; remove duplicate dashboard text feedback only if it does not add useful refresh context.
- [ ] **Step 4: Run focused dashboard tests** and verify them green.

### Task 3: Inline Search and Confirmation Feedback

**Files:**
- Modify: `frontend/src/components/ProductPicker.tsx`
- Modify: `frontend/src/components/ConfirmDialog.tsx`
- Test: `frontend/src/components/ProductPicker.test.tsx`
- Test: create or update a focused ConfirmDialog test

**Interfaces:**
- `ProductPicker` props remain unchanged.
- `ConfirmDialog` props remain unchanged; pending confirm rendering is controlled by `confirmDisabled`.

- [ ] **Step 1: Write/update tests** for PulseDots search status and Spinner confirm pending state.
- [ ] **Step 2: Run focused tests** and verify they fail.
- [ ] **Step 3: Implement shared inline loading** with `PulseDots` and Spinner while preserving popover, cancel, error, empty, and callback behavior.
- [ ] **Step 4: Run focused tests** and verify them green.

### Task 4: Login and App Layout Pending States

**Files:**
- Modify: `frontend/src/features/auth/pages/LoginPage.tsx`
- Modify: `frontend/src/layouts/AppLayout.tsx`
- Test: `frontend/src/features/auth/pages/LoginPage.test.tsx`
- Test: `frontend/src/layouts/AppLayout.test.tsx`

**Interfaces:**
- Existing login and logout callbacks remain unchanged.
- Spinner is shown only for real pending state and button dimensions remain stable.

- [ ] **Step 1: Update tests** for login submit and logout pending feedback.
- [ ] **Step 2: Run focused tests** and verify they fail.
- [ ] **Step 3: Add Spinner pending feedback** without changing auth layout, storage, navigation, or validation.
- [ ] **Step 4: Run focused tests** and verify them green.

### Task 5: Catalog and Product Mutations

**Files:**
- Modify: `frontend/src/features/categories/components/CategoryDialog.tsx`
- Modify: `frontend/src/features/suppliers/components/SupplierDialog.tsx`
- Modify: `frontend/src/features/products/pages/ProductFormPage.tsx`
- Test: existing category, supplier, and product page/dialog tests

**Interfaces:**
- Existing mutation hooks and form values remain unchanged.
- Spinner is rendered inside submit controls while mutation pending state is true.

- [ ] **Step 1: Update tests** for pending submit controls.
- [ ] **Step 2: Run focused tests** and verify they fail.
- [ ] **Step 3: Add Spinner pending feedback** and preserve existing disabled fields, errors, and success callbacks.
- [ ] **Step 4: Run focused tests** and verify them green.

### Task 6: Purchase Order and Stock Processing

**Files:**
- Modify: `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.tsx`
- Modify: `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
- Modify: `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx`
- Modify: `frontend/src/features/stock/pages/IssueStockPage.tsx`
- Test: existing purchase-order receive/detail/form tests and IssueStockPage test

**Interfaces:**
- Existing mutation and local submitting state remain unchanged.
- Spinner for submit/confirmation; IndeterminateBar only for a visible processing region if it improves the existing form.
- No duplicate loader for one operation.

- [ ] **Step 1: Update tests** for action pending feedback and duplicate-loader prevention.
- [ ] **Step 2: Run focused tests** and verify they fail.
- [ ] **Step 3: Implement pending feedback** without changing PO lifecycle, receive overage, issue validation, or stock business rules.
- [ ] **Step 4: Run focused tests** and verify them green.

### Task 7: Reports and Detail Loading

**Files:**
- Modify: `frontend/src/features/reports/pages/ReportsPage.tsx`
- Modify: `frontend/src/features/products/pages/ProductDetailPage.tsx`
- Modify: `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
- Modify: `frontend/src/features/stock/pages/StockDocumentDetailPage.tsx`
- Test: existing report, product detail, PO detail, and stock document tests

**Interfaces:**
- Existing query loading branches remain.
- Initial detail/report content uses SkeletonLines while preserving surrounding layout.

- [ ] **Step 1: Update tests** for accessible initial loading and existing error/empty behavior.
- [ ] **Step 2: Run focused tests** and verify they fail.
- [ ] **Step 3: Replace appropriate initial loading markup** with section-level SkeletonLines.
- [ ] **Step 4: Run focused tests** and verify them green.

### Task 8: Full Verification and Final Review

- [ ] **Step 1: Run** `npm run test -- --run`.
- [ ] **Step 2: Run** `npm run typecheck`.
- [ ] **Step 3: Run** `npm run lint`.
- [ ] **Step 4: Run** `npm run build`.
- [ ] **Step 5: Review** the complete diff for scope, accessibility, duplicate loaders, and unchanged business behavior.
