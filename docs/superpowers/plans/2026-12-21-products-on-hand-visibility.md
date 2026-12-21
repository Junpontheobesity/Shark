# Products On-Hand Visibility Implementation Plan

> **For agentic workers:** This is a one-task frontend change; execute inline with test-driven development.

**Goal:** Make product on-hand quantities easier to scan by giving them a dedicated, emphasized table column.

**Architecture:** Keep the existing server-backed Products page and shared `DataTable`. Move the returned quantity out of the Product metadata cell into a right-aligned On hand column immediately after Product; keep stock status beside product identity.

**Tech Stack:** React, TypeScript, Tailwind CSS, existing shadcn `DataTable`, Vitest, React Testing Library.

**Spec:** `prompts/products-on-hand-visibility.md`

## Global Constraints

- “The frontend displays what the API returns. It does not decide stock quantities and does not duplicate business logic.”
- “Keep each page's existing column set and responsive priorities.”
- Preserve existing APIs, URL filters, server paging, role checks, product actions, and selection.
- No dependencies or backend changes.

## Review Focus

- Zero on-hand stock remains visible as `0` and stays distinct from a missing row.
- Large integer quantities remain readable in the emphasized numeric column.
- Stock-status badge remains separate from the numeric value and retains its current meaning.
- Storekeepers continue to see the quantity without receiving Admin-only actions.
- Product and On hand remain adjacent in the semantic horizontally scrollable table.

---

### Task 1: Promote on-hand quantity to a dedicated column

**Files:**
- Modify: `frontend/src/features/products/pages/ProductsListPage.tsx`
- Test: `frontend/src/features/products/pages/ProductsListPage.test.tsx`

**Interfaces:**
- Consumes: `ProductDetail.quantity_on_hand` from the existing typed API result; `DataTableColumn<T>` alignment.
- Produces: An `On hand` column immediately after `Product`, with a right-aligned, tabular, emphasized quantity.

- [x] **Step 1: Write failing tests**

Update the Products list tests to assert:
- Header order includes `Product`, `On hand`, then the existing secondary columns.
- The on-hand cell is right-aligned and tabular, with a stronger/larger numeric value.
- The Product cell retains SKU and stock-status badge but no longer repeats “N on hand”.
- Quantities `0` and a large integer render as the exact values received.

- [x] **Step 2: Run the focused tests and verify RED**

Run: `npm test -- --run src/features/products/pages/ProductsListPage.test.tsx`
Expected: the new column/value assertions fail against the existing inline-only quantity presentation.

- [x] **Step 3: Implement the column**

In `ProductsListPage.tsx`, add a right-aligned `quantity_on_hand` column immediately after Product; render the quantity with tabular figures and stronger/larger type. Remove the duplicate inline quantity text while preserving SKU and stock status.

- [x] **Step 4: Run focused tests and verify GREEN**

Run: `npm test -- --run src/features/products/pages/ProductsListPage.test.tsx`
Expected: all Products list tests pass.

- [x] **Step 5: Run project checks**

Run from `frontend/`: `npm run typecheck`, `npm run lint`, `npm run build`.
Run from `backend/`: `python manage.py check`.
Expected: commands exit successfully; report pre-existing lint/build warnings without expanding scope.

**Verification:** Focused Products tests passed (24/24), full frontend suite passed (62 files, 385 tests), typecheck and production build passed, lint passed with existing warnings, Django check passed, and `git diff --check` was clean. The full suite had transient route/purchase-form timing failures on earlier runs; isolated router tests and the final full-suite retry passed.
