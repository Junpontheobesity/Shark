# Catalog Frontend Section 2F Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the SHARK products, categories, and suppliers frontend pages with role-aware admin controls.

**Architecture:** Feature folders contain typed API calls, TanStack Query hooks, Zod schemas, components, and pages. Shared `DataTable`, `FilterBar`, form, dialog, badge, and toast components handle presentation; `AppLayout` and `router.tsx` own navigation and guards.

**Tech Stack:** React 19, TypeScript, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS, shadcn/ui, Vitest, Testing Library.

**Spec:** `prompts/catalog-section-2f.md`

## Global Constraints

- Both authenticated roles may read categories, products, and suppliers; only admins may create or patch them.
- Admin-only route and control checks are cosmetic UI guards; the backend permissions remain authoritative.
- Every frontend API request uses the existing authenticated `apiClient`.
- Product quantity, timestamps, purchase orders, stock documents, serials, sales, and variants remain read-only or out of scope.
- Product detail is information-only and does not show stock history.
- Filters and pagination live in the URL query string.
- Business rules remain backend-authoritative; frontend Zod validation is for feedback only.
- Use the existing neutral slate/shadcn visual language and responsive 320/768/1024/1440px behavior.

## Review Focus

- Storekeeper directly visiting an admin product route is redirected by `AdminRoute`: test direct `/products/new` and `/products/:id/edit` navigation.
- A storekeeper mutating through the API receives `403`; UI hides controls but never performs write authorization locally.
- Product edits cannot submit or render `quantity_on_hand`, timestamps, or stock-history controls.
- React Query mutations invalidate list/detail data and clear dialogs/forms only after success.
- API field validation and unmapped errors remain usable: field errors attach to inputs and remaining errors show in a toast.
- Pagination/filter URL state survives back/forward navigation and clears/updates parameters correctly.

---

### Task 1: Define catalog feature types and API/hooks

**Files:**
- Create: `frontend/src/types/category.ts`
- Create: `frontend/src/types/supplier.ts`
- Modify: `frontend/src/types/product.ts`
- Modify: `frontend/src/features/products/api.ts`
- Modify: `frontend/src/features/products/hooks.ts`
- Create: `frontend/src/features/categories/api.ts`
- Create: `frontend/src/features/categories/hooks.ts`
- Create: `frontend/src/features/suppliers/api.ts`
- Create: `frontend/src/features/suppliers/hooks.ts`

**Interfaces:**
- Consumes: existing `apiClient`, `ApiError`, TanStack Query, backend paginated shape.
- Produces:
  - `Category`, `CategoryPage`, `Supplier`, `SupplierPage`, full `Product` plus `ProductInput`
  - `getProducts`, `getProduct`, `createProduct`, `updateProduct`
  - `getCategories`, `getCategory`, `createCategory`, `updateCategory`
  - `getSuppliers`, `createSupplier`, `updateSupplier`
  - TanStack Query hooks for list/detail/search/mutations

- [ ] **Step 1: Add or update type interfaces for category, supplier, and full product API responses.**

Define a standard page interface `count`, `next`, `previous`, and `results`. Product includes `id`, `sku`, `name`, `category`, `description`, `unit_cost`, `selling_price`, `reorder_level`, `quantity_on_hand`, `tracks_serial`, `is_active`, `created_at`, and `updated_at`. `category` may be the integer ID in mutation payloads and the ID in detail/list response unless the serializer shape is confirmed from runtime output.

- [ ] **Step 2: Implement typed feature API functions using `apiClient`; do not call axios directly from components.**

Implement product list/detail/create/PATCH; category list/detail/create/PATCH; and supplier list/detail/create/PATCH. List functions accept a params object and forward `search`, `category`, `low_stock`, `is_active`, `page`, and `page_size` only when supplied.

- [ ] **Step 3: Implement feature hooks around TanStack Query.**

Queries use stable keys and mutations invalidate relevant list/detail query keys after success. Product search remains reusable for existing `useProductSearch`.

- [ ] **Step 4: Run `npm run typecheck` from `frontend/`.**

Expected: PASS with no TypeScript errors.

### Task 2: Implement products list and detail pages

**Files:**
- Create: `frontend/src/features/products/pages/ProductsListPage.tsx`
- Create: `frontend/src/features/products/pages/ProductDetailPage.tsx`
- Create: `frontend/src/features/products/components/ProductInfo.tsx`
- Create: `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- Create: `frontend/src/features/products/pages/ProductDetailPage.test.tsx`
- Modify: `frontend/src/app/router.tsx`

**Interfaces:**
- Consumes: `useProducts`, `useProduct`, `useAuth`, `DataTable`, `FilterBar`, `StatusBadge`.
- Produces: `/products` and `/products/:id` route elements.

- [ ] **Step 1: Write failing tests for list loading/results/empty/error and detail information-only rendering.**

Assert list links to detail, Add Product is admin-only, edit actions are absent for storekeepers, and detail contains no stock-history heading or controls.

- [ ] **Step 2: Run focused Vitest tests and confirm they fail before implementation.**

Run: `npm test -- --run src/features/products/pages/ProductsListPage.test.tsx src/features/products/pages/ProductDetailPage.test.tsx`

- [ ] **Step 3: Implement `ProductsListPage` with URL-backed search/filter/pagination and a controlled `DataTable`.**

Use `FilterBar` for `search`, `category`, `low_stock`, and `is_active`; calculate page state from `page`; render active state with `StatusBadge`; show admin-only Add Product and edit links.

- [ ] **Step 4: Implement `ProductDetailPage` and `ProductInfo` for the complete response fields.**

Show SKU, name, category, description, costs, reorder level, serial tracking, quantity on hand, active state, and timestamps only. The edit button is rendered only for admins.

- [ ] **Step 5: Register `/products` and `/products/:id` in the protected route tree.**

- [ ] **Step 6: Run focused tests and `npm run typecheck`; expected PASS.**

### Task 3: Implement product create/edit form

**Files:**
- Create: `frontend/src/features/products/schemas.ts`
- Create: `frontend/src/features/products/pages/ProductFormPage.tsx`
- Create: `frontend/src/features/products/components/ProductForm.tsx`
- Create: `frontend/src/features/products/pages/ProductFormPage.test.tsx`
- Modify: `frontend/src/app/router.tsx`

**Interfaces:**
- Consumes: `useProduct`, `useCategories`, `createProduct`, `updateProduct`, `useAuth`, React Hook Form, Zod, `FormField`.
- Produces: `/products/new` and `/products/:id/edit` route elements.

- [ ] **Step 1: Write failing tests for create/edit payloads, validation, field-error mapping, and no editable stock fields.**

Assert create/edit sends only `sku`, `name`, `category`, `description`, `unit_cost`, `selling_price`, `reorder_level`, and `is_active`; quantity and timestamps never appear.

- [ ] **Step 2: Run the focused test and confirm it fails.**

Run: `npm test -- --run src/features/products/pages/ProductFormPage.test.tsx`

- [ ] **Step 3: Add Zod product schemas and `ProductForm`.**

Require SKU and name, require category ID, keep description optional, require unit cost and selling price to be non-negative, and require reorder level to be a non-negative integer.

- [ ] **Step 4: Implement `ProductFormPage` for create and edit modes.**

On create navigate to `/products/:id`; on edit navigate to `/products/:id`; submit stays disabled in flight; map field details onto inputs and show unmapped API errors through Sonner.

- [ ] **Step 5: Register `/products/new` and `/products/:id/edit` behind `AdminRoute`.**

- [ ] **Step 6: Run the focused test and `npm run typecheck`; expected PASS.**

### Task 4: Implement categories list and dialogs

**Files:**
- Create: `frontend/src/features/categories/schemas.ts`
- Create: `frontend/src/features/categories/pages/CategoriesPage.tsx`
- Create: `frontend/src/features/categories/components/CategoryDialog.tsx`
- Create: `frontend/src/features/categories/pages/CategoriesPage.test.tsx`
- Modify: `frontend/src/app/router.tsx`

**Interfaces:**
- Consumes: `useCategories`, `createCategory`, `updateCategory`, `useAuth`, `DataTable`, `Dialog`, `FormField`.
- Produces: `/categories` route and create/edit category dialog behavior.

- [ ] **Step 1: Write failing tests for storekeeper/admin controls, create/edit payloads, and loading/empty/error states.**

- [ ] **Step 2: Run the focused test and confirm it fails.**

Run: `npm test -- --run src/features/categories/pages/CategoriesPage.test.tsx`

- [ ] **Step 3: Implement Zod category schema and controlled create/edit dialog.**

Trim name before submit, allow optional blank/empty description, disable submit in flight, and map field errors plus toast unmapped errors.

- [ ] **Step 4: Implement `CategoriesPage` and register `/categories` as a protected route.**

Show name and description, admin-only Add/Edit controls, loading/empty/error states, and refetch after successful mutations.

- [ ] **Step 5: Run the focused test and `npm run typecheck`; expected PASS.**

### Task 5: Implement suppliers list and dialogs

**Files:**
- Create: `frontend/src/features/suppliers/schemas.ts`
- Create: `frontend/src/features/suppliers/pages/SuppliersPage.tsx`
- Create: `frontend/src/features/suppliers/components/SupplierDialog.tsx`
- Create: `frontend/src/features/suppliers/pages/SuppliersPage.test.tsx`
- Modify: `frontend/src/app/router.tsx`

**Interfaces:**
- Consumes: `useSuppliers`, `createSupplier`, `updateSupplier`, `useAuth`, `DataTable`, `StatusBadge`, `Dialog`, `FormField`.
- Produces: `/suppliers` route and create/edit supplier dialog behavior.

- [ ] **Step 1: Write failing tests for storekeeper/admin controls, create/edit payloads, active state, and loading/empty/error states.**

- [ ] **Step 2: Run the focused test and confirm it fails.**

Run: `npm test -- --run src/features/suppliers/pages/SuppliersPage.test.tsx`

- [ ] **Step 3: Implement Zod supplier schema and controlled create/edit dialog.**

Fields are name, contact person, phone, email, address, and active state. Trim name, allow optional blank values, and validate email when nonblank.

- [ ] **Step 4: Implement `SuppliersPage` and register `/suppliers` as a protected route.**

Show supplier fields and active status; render admin-only Add/Edit controls; support loading/empty/error states; invalidate/refetch after success.

- [ ] **Step 5: Run the focused test and `npm run typecheck`; expected PASS.**

### Task 6: Wire sidebar and route guard behavior

**Files:**
- Modify: `frontend/src/layouts/AppLayout.tsx`
- Modify: `frontend/src/app/router.tsx`
- Modify: `frontend/src/layouts/AppLayout.test.tsx`
- Modify: `frontend/src/app/router.test.tsx`

**Interfaces:**
- Consumes: existing `useAuth`, `NavigationLinks`, `ProtectedRoute`, `AdminRoute`.
- Produces: catalog links visible to both roles and admin-only product form routes.

- [ ] **Step 1: Extend existing sidebar tests for Products, Categories, and Suppliers visibility and route highlighting.**

Assert both roles see all three catalog links and Users remains admin-only.

- [ ] **Step 2: Run the two focused layout/router tests and confirm the catalog assertions fail.**

Run: `npm test -- --run src/layouts/AppLayout.test.tsx src/app/router.test.tsx`

- [ ] **Step 3: Update `AppLayout` navigation with catalog items and close the mobile drawer after navigation.**

- [ ] **Step 4: Register all Section 2F routes and wrap only product create/edit routes with `AdminRoute`.**

- [ ] **Step 5: Run focused layout/router tests and `npm run typecheck`; expected PASS.**

### Task 7: Finish accessibility, responsive behavior, and full verification

**Files:**
- Modify: catalog feature pages/components as needed
- Modify: relevant frontend tests

**Interfaces:**
- Consumes: implemented feature slices and existing shared components.
- Produces: responsive, keyboard-accessible catalog UI with complete loading/error/empty states.

- [ ] **Step 1: Review each catalog page at 320, 768, 1024, and 1440px behavior in the browser.**

Verify stack/scroll behavior, sidebar/drawer behavior, dialog fit, form layout, table overflow, and text wrapping.

- [ ] **Step 2: Keyboard-test list actions, detail edit links, form controls, category/supplier dialogs, and drawer.**

Verify visible focus, labels, dialog focus handling, Escape/Cancel behavior, and no unreachable controls.

- [ ] **Step 3: Run full frontend checks from `frontend/`.**

Run:

```powershell
npm run typecheck
npm run lint
npm test -- --run
npm run build
```

Expected: all commands pass.

- [ ] **Step 4: Start both runtime servers and smoke-test admin/storekeeper behavior.**

Start Django with `python manage.py runserver` from `backend/`; start Vite with `npm run dev` from `frontend/`; log in with both roles and exercise one read and one mutation path. Watch both terminals for errors.
