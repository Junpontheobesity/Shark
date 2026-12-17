# Product Detail Return Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a reliable link from product details back to the product list while preserving the post-create detail page.

**Architecture:** Add a React Router `Link` to `/products` on `ProductDetailPage`, visible to both roles. Keep the existing Admin-only Edit link unchanged.

**Tech Stack:** React, TypeScript, React Router, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-16-product-detail-back-to-list-design.md`

## Global Constraints

- Both Admin and Storekeeper can read products.
- Product edits remain Admin-only.
- Keep successful product creation navigation pointed at the newly created product detail page.
- Use the existing compact slate styling and native link semantics.

## Review Focus

- A Storekeeper opening a product detail page must still be able to return to the product list.
- Adding navigation must not accidentally expose Edit to Storekeeper.
- Return navigation must work even when product detail was opened directly, without depending on browser history.

---

### Task 1: Add Back to products navigation on product details

**Files:**
- Modify: `frontend/src/features/products/pages/ProductDetailPage.tsx`
- Test: `frontend/src/features/products/pages/ProductDetailPage.test.tsx`

**Interfaces:**
- Consumes: the existing React Router `/products` route.
- Produces: a link with accessible name “Back to products” and `href="/products"` for both roles.

- [ ] **Step 1: Add role-specific visibility assertions**

Update the Admin detail test to assert that the “Back to products” link points to `/products`. Update the Storekeeper test to assert the same link is present while “Edit product” remains absent.

- [ ] **Step 2: Run the focused tests and verify the regression**

Run:

```powershell
Set-Location D:\Project\Shark\frontend
npm run test -- --run src/features/products/pages/ProductDetailPage.test.tsx
```

Expected: the tests fail because the return link does not exist yet.

- [ ] **Step 3: Add the return link**

In `ProductDetailPage.tsx`, add a React Router `Link` to `/products` above the detail title, labeled “Back to products”. Style it as a secondary slate text link. Keep the existing title and Admin-only Edit link unchanged.

- [ ] **Step 4: Run the focused tests**

Run:

```powershell
npm run test -- --run src/features/products/pages/ProductDetailPage.test.tsx
```

Expected: both Admin and Storekeeper detail tests pass.

### Task 2: Verify frontend

**Files:**
- No additional changes expected.

- [ ] **Step 1: Run frontend typecheck**

```powershell
npm run typecheck
```

Expected: exit code `0`.

- [ ] **Step 2: Run frontend lint**

```powershell
npm run lint
```

Expected: exit code `0`.

- [ ] **Step 3: Run frontend tests and build**

```powershell
npm run test -- --run
npm run build
```

Expected: all tests pass and the production build completes successfully.
