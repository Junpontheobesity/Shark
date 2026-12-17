# Catalog Section 2F Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add admin product row Edit/Deactivate/Reactivate actions and use admin-only “New” labels on the existing category and supplier create dialogs.

**Architecture:** Keep the existing React Hook Form/Zod product create/edit page, mutation APIs, and category/supplier dialogs. Add product row actions using the existing `useUpdateProduct` mutation and `ConfirmDialog`; preserve role checks in the list pages.

**Tech Stack:** React, TypeScript, React Router, TanStack Query, React Hook Form, Zod, Vitest, Testing Library.

**Spec:** `prompts/catalog-section-2f-fix.md` and `docs/superpowers/specs/2026-12-16-catalog-section-2f-fix-design.md`

## Global Constraints

- Storekeepers are read-only on products, categories, and suppliers.
- Product/supplier deactivation is used instead of deletion; do not add delete behavior.
- Product stock quantity is server-managed and must not be changed by catalog actions.
- Reuse existing authenticated API hooks and shared ConfirmDialog.
- Do not change backend APIs, models, migrations, or unrelated features.

## Review Focus

- Canceling product status confirmation must not PATCH; assert mutation remains uncalled.
- Confirming active/inactive status must PATCH the inverse `is_active` value; test both directions.
- Storekeepers must not see any mutation actions; assert Add/Edit/Deactivate/Reactivate absent.
- Product backend validation errors must be shown at their matching field; assert SKU error rendering.

---

### Task 1: Product Row Actions and Field-Error Coverage

**Files:**
- Modify: `frontend/src/features/products/pages/ProductsListPage.tsx`
- Modify: `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- Modify: `frontend/src/features/products/pages/ProductFormPage.test.tsx`

**Interfaces:**
- Consumes: `useUpdateProduct(id)` from `frontend/src/features/products/hooks.ts`; shared `ConfirmDialog`.
- Produces: Admin-only per-row Edit link and confirmed status toggle using `{ is_active: boolean }`; tests proving correct role visibility, confirmation and error presentation.

- [ ] **Step 1: Write failing tests** for product row Edit, deactivate confirmation and payload, reactivate confirmation and payload, cancellation with no mutation, and Storekeeper action absence.
- [ ] **Step 2: Run `npm run test -- --run src/features/products/pages/ProductsListPage.test.tsx`** and verify the missing row actions fail.
- [ ] **Step 3: Write a failing product form test** asserting a backend SKU error appears beside the SKU field.
- [ ] **Step 4: Run `npm run test -- --run src/features/products/pages/ProductFormPage.test.tsx`** and verify the test result against current behavior.
- [ ] **Step 5: Add admin-only row actions** to `ProductsListPage.tsx`, call the existing `useUpdateProduct(product.id)` hook after confirmation, and link Edit to `/products/:id/edit`.
- [ ] **Step 6: Keep or fix only the existing field-error mapping as required** for the focused test; do not change unrelated form behavior.
- [ ] **Step 7: Run both focused product page test files** and verify all pass.

### Task 2: Category and Supplier New Controls

**Files:**
- Modify: `frontend/src/features/categories/pages/CategoriesPage.tsx`
- Modify: `frontend/src/features/categories/pages/CategoriesPage.test.tsx`
- Modify: `frontend/src/features/suppliers/pages/SuppliersPage.tsx`
- Modify: `frontend/src/features/suppliers/pages/SuppliersPage.test.tsx`

- [ ] **Step 1: Add focused tests** that admin New buttons open their create dialogs and Storekeepers do not see New or Edit.
- [ ] **Step 2: Run the category and supplier page tests** and verify tests fail where exact “New” controls are absent.
- [ ] **Step 3: Rename the admin-only create buttons to “New”** while keeping the existing dialogs and per-row Edit behavior unchanged.
- [ ] **Step 4: Run category and supplier page tests** and verify all pass.

### Task 3: Verification

**Files:**
- All changed Section 2F fix files.

- [ ] **Step 1: Run `npm run typecheck`, `npm run lint`, `npm run test -- --run`, and `npm run build`** from `frontend/`.
- [ ] **Step 2: Inspect the diff and ensure no files outside the approved fix scope changed.**
