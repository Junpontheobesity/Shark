# Product Table Information Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve the Products list with separate stock and product statuses, both prices, current quantity, and the already-permitted product actions.

**Architecture:** Add a read-only `stock_status` computed by the product API from existing `quantity_on_hand` and `reorder_level`, then have the frontend render that value in the existing DataTable. Preserve the existing cached stock source, role permissions, filters, pagination, default ordering, thumbnail component, and responsive overflow.

**Tech Stack:** Django REST Framework, React, TypeScript, Vitest, Django TestCase, OpenAPI.

**Spec:** `docs/superpowers/specs/2026-12-17-product-table-information-design.md`

## Global Constraints

- Use this column order: SKU, Product, Category, Selling Price, Unit Cost, On Hand, Stock Status, Status, Actions.
- Do not add a reorder-level column, new table library, database field, migration, inventory workflow, or unrelated product-page feature.
- Keep the server-side quantity and stock rules authoritative.
- Stock status rules: quantity `= 0`: `Out of Stock`; quantity `> 0` and `<= reorder_level`: `Low Stock`; quantity `> reorder_level`: `In Stock`.
- Do not add a database column or change stock services.
- Apply the requested row classification independently of `is_active`; continue to show Active/Inactive as a separate product status.
- The existing low-stock filter and monitoring remain active-product-only as required by BR-14.
- Both admin and storekeeper roles may read catalog and purchasing information under the current approved policy. Keep Unit Cost visible to both; do not introduce a new cost restriction.
- Preserve search, category/stock/status filters, URL state, pagination, default ordering, thumbnail behavior, and responsive horizontal scrolling.
- Keep Add/Edit/Activate/Deactivate actions admin-only.

## Review Focus

- Quantity `0` must always classify Out of Stock, including when reorder level is `0`. Pin in Task 1’s API boundary test.
- Quantity equal to a positive reorder level must be Low Stock; quantity above it must be In Stock. Pin all three boundaries in Task 1’s API test.
- An inactive product may display its computed stock status but must remain excluded from the existing low-stock filter. Pin in Task 1’s inactive-product API test.
- Serialized products must display status based on the existing `quantity_on_hand`, not a frontend serial-count calculation. Pin in Task 1’s API test for a `tracks_serial=1` product.
- Storekeepers may read cost under current policy but must not receive product mutation actions; pin API field visibility in Task 1 and frontend action visibility in Task 2.

---

### Task 1: Product API Stock Status

**Files:**
- Modify: `backend/apps/catalog/serializers.py`
- Test: `backend/apps/catalog/tests/test_api.py`
- Modify: `docs/api/openapi.yml`
- Modify: `backend/schema.yml`

**Interfaces:**
- Consumes: `Product.quantity_on_hand`, `Product.reorder_level`, and the existing `ProductSerializer`.
- Produces: a read-only product response field named `stock_status` with wire values `IN_STOCK`, `LOW_STOCK`, or `OUT_OF_STOCK`. It is based solely on the existing quantity and reorder level and is available to both authenticated catalog-read roles.

- [x] **Step 1: Add failing API tests for status boundaries, inactive/serialized rows, and role visibility**

Add a test to `CatalogApiTests` that reads product-list results and asserts:

1. A quantity-zero product with reorder level `0` has `stock_status == "OUT_OF_STOCK"`.
2. A positive-quantity product exactly at its positive reorder level has `stock_status == "LOW_STOCK"`.
3. A product above its reorder level has `stock_status == "IN_STOCK"`.
4. An inactive product still has the status computed from its quantity but is excluded from `?low_stock=true`.
5. A `tracks_serial=1` product’s status follows its `quantity_on_hand` and `reorder_level`.
6. Both admin and storekeeper list responses include the computed field and `unit_cost`.
7. Supplying a forged `stock_status` on create or update cannot override the computed response value.

- [x] **Step 2: Run the focused API test and verify it fails because `stock_status` is absent**

Run from `backend`:

```powershell
python manage.py test apps.catalog.tests.test_api.CatalogApiTests.test_product_list_includes_computed_stock_status
```

Expected: FAIL because product responses do not include `stock_status`.

- [x] **Step 3: Implement the read-only status field in `ProductSerializer`**

Add `stock_status = serializers.SerializerMethodField()` and include it in `Meta.fields` and `Meta.read_only_fields`. Implement `get_stock_status(self, obj) -> str` with the exact wire values:

- `OUT_OF_STOCK` when `obj.quantity_on_hand == 0`
- otherwise `LOW_STOCK` when `obj.quantity_on_hand <= obj.reorder_level`
- otherwise `IN_STOCK`

Do not change the viewset queryset, product model, stock services, or low-stock filter.

- [x] **Step 4: Run the focused API test and verify it passes**

Run from `backend`:

```powershell
python manage.py test apps.catalog.tests.test_api.CatalogApiTests.test_product_list_includes_computed_stock_status
```

Expected: PASS for boundaries, inactive filtering, serialized products, role access, and non-overridable response status.

- [x] **Step 5: Update the checked-in OpenAPI product schemas**

Document `stock_status` as a required, read-only string enum with values `IN_STOCK`, `LOW_STOCK`, and `OUT_OF_STOCK` in both `docs/api/openapi.yml` and the matching `backend/schema.yml` schema.

- [x] **Step 6: Run backend catalog API tests and API schema consistency checks**

Run from `backend`:

```powershell
python manage.py test apps.catalog.tests.test_api
python manage.py check
```

Expected: both commands pass. Verify the Product schema field is identical in `docs/api/openapi.yml` and `backend/schema.yml`.

### Task 2: Product List Columns and Rendering

**Files:**
- Modify: `frontend/src/types/product.ts`
- Modify: `frontend/src/features/products/pages/ProductsListPage.tsx`
- Test: `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- Modify: `frontend/src/components/StatusBadge.tsx`

**Interfaces:**
- Consumes: Task 1’s `stock_status` wire values (`IN_STOCK`, `LOW_STOCK`, `OUT_OF_STOCK`) and the existing `ProductDetail` response type.
- Produces: the Products table renders all requested fields in order; stock labels read In Stock, Low Stock, and Out of Stock, using success, warning, and destructive badge treatments respectively. Product Status remains Active/Inactive.

- [x] **Step 1: Extend the mocked product type and add failing list assertions**

In `ProductsListPage.test.tsx`, add `stock_status` to the product fixture. Add a test that asserts the exact requested column headings, category name, `$39.99` Selling Price, `$25.00` Unit Cost, current quantity, “Low Stock”, and independent “Active” status for the existing sample product. Add a separate inactive/out-of-stock fixture assertion to confirm “Out of Stock” and “Inactive” both appear. Retain the current image, filter, pagination, and admin/storekeeper behavior assertions.

- [x] **Step 2: Run the product-list test and verify the new assertions fail**

Run from `frontend`:

```powershell
npm run test -- src/features/products/pages/ProductsListPage.test.tsx
```

Expected: FAIL on missing columns/status labels and price formatting.

- [x] **Step 3: Add the typed status and render the requested column order**

In `frontend/src/types/product.ts`, define the wire-value union:

```ts
export type ProductStockStatus =
  | 'IN_STOCK'
  | 'LOW_STOCK'
  | 'OUT_OF_STOCK'
```

Add `stock_status: ProductStockStatus` to `ProductDetail`.

In `ProductsListPage.tsx`, render SKU, Product, Category, Selling Price, Unit Cost, On Hand, Stock Status, Status, and Actions in order. Prefix the API’s two-decimal price strings with `$`. Render stock status through `StatusBadge`; convert its underscores to human-readable spaces without deriving status from quantity or reorder level.

- [x] **Step 4: Map stock badges and retain product-status badge behavior**

In `StatusBadge.tsx`, map `IN_STOCK` to success, `LOW_STOCK` to warning, and `OUT_OF_STOCK` to destructive. Ensure labels display as “In Stock”, “Low Stock”, and “Out of Stock”; keep existing ACTIVE/INACTIVE mappings unchanged.

- [x] **Step 5: Run the focused product-list test and verify it passes**

Run from `frontend`:

```powershell
npm run test -- src/features/products/pages/ProductsListPage.test.tsx
```

Expected: PASS, including existing thumbnail/filter/status-action cases and the new requested-column assertions.

- [x] **Step 6: Run required frontend checks**

Run from `frontend`:

```powershell
npm run typecheck
npm run lint
npm run build
```

Expected: all commands pass.

## Manual Verification

1. Log in as admin and open Products. Confirm all requested columns, thumbnails, formatted prices, stock statuses, product statuses, and admin actions.
2. Log in as storekeeper and open Products. Confirm the same permitted read-only product information, including Unit Cost under the current policy, and no Add/Edit/Activate/Deactivate actions.
3. Check products with zero quantity, quantity equal to reorder level, quantity above reorder level, and an inactive product. Confirm stock and product statuses are separate.
4. Search, filter by category, low stock, and active state, then navigate pages. Confirm current behavior and URL state remain intact.
5. Confirm both roles receive `stock_status` from the API and it cannot be overridden by client input.
6. Watch the Django and frontend terminals for errors.
