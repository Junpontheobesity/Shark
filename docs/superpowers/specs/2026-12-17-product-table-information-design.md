# Product List Information Design

## Intent

Make the Products list more useful for stock decisions by showing product identity, category, both prices, current quantity, stock status, product status, and existing permitted actions. Keep the existing page and table layout; do not redesign the page or change inventory transactions.

## Goals and non-goals

- Use the requested column order: SKU, Product, Category, Selling Price, Unit Cost, On Hand, Stock Status, Status, Actions.
- Keep stock status separate from active/inactive product status.
- Preserve current filters, URL state, pagination, image thumbnails, and admin-only mutations.
- Do not add a reorder-level column, new table library, database field, migration, inventory workflow, or unrelated product-page feature.
- Keep the server-side quantity and stock rules authoritative.

## Current implementation

- `ProductsListPage` currently shows SKU, product name with a 40px image/placeholder, category name, Unit cost, On hand, Active/Inactive, and Actions.
- Selling price and stock status are missing. Unit cost is displayed as the raw decimal string.
- The list query already includes category, low-stock, active-state, search, page, and page-size parameters. The shared `DataTable` uses horizontal overflow for narrow screens.
- The page currently has no interactive sorting: it passes `sort={null}`, does not mark columns sortable, and the backend orders products by name and ID. Keep that behavior; do not add sorting as part of this scope.
- Admins see Add, Edit, and Activate/Deactivate controls. Storekeepers can read products but have no mutation actions.
- Product API responses already include `sku`, `name`, `category_name`, `selling_price`, `unit_cost`, `quantity_on_hand`, `reorder_level`, `is_active`, and `image_url`. They do not include a stock-status value.

## Approaches

1. **Add a backend-computed, read-only `stock_status` response field (selected).** The API remains the source of the classification; the frontend only renders it. This adds a response field and OpenAPI documentation but requires no model or migration change.
2. **Derive stock status in the frontend.** This avoids an API contract change, but duplicates an inventory rule in the client and conflicts with the approved architecture that keeps business rules in the backend.

## Design and decisions

- Compute `stock_status` from the existing `quantity_on_hand` cache and `reorder_level`, without changing how either value is maintained:
  - quantity `= 0`: `Out of Stock`
  - quantity `> 0` and `<= reorder_level`: `Low Stock`
  - quantity `> reorder_level`: `In Stock`
- Use API values `OUT_OF_STOCK`, `LOW_STOCK`, and `IN_STOCK`, respectively; the frontend formats them as the display labels above.
- Return the computed status as read-only data from the product serializer and document it in the OpenAPI schema. Do not add a database column or change stock services.
- Apply the requested row classification independently of `is_active`; continue to show Active/Inactive as a separate product status. The existing low-stock filter and monitoring remain active-product-only as required by BR-14. Thus an inactive row may display a stock-level badge without becoming eligible for the low-stock filter or alert.
- Serialized products continue to use `quantity_on_hand`; inventory services and the stock verification command already maintain/check it against the ledger and in-stock serial count. Do not calculate per-serial stock in the frontend.
- The current design allows storekeepers to read catalog, purchasing, history, and reports, and describes their read access as viewing everything. Unit cost is already included by the shared product serializer and shown in product details/history. Keep Unit Cost visible to both roles unless the product permissions policy is separately changed and approved; do not introduce role-specific cost suppression in this change.
- Format both prices consistently with the existing dollar convention in Reports, using two decimal places. Keep existing thumbnails and the horizontally scrollable table.
- Leave search, category/stock/status filters, pagination, default name/ID ordering, and admin-only actions unchanged.

## Likely implementation files

- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- `frontend/src/types/product.ts`
- `frontend/src/components/StatusBadge.tsx` (only if needed to give the three stock labels their existing success/warning/destructive treatments)
- `backend/apps/catalog/serializers.py`
- `backend/apps/catalog/tests/test_api.py`
- `docs/api/openapi.yml`
- `backend/schema.yml`

No model, migration, database-schema, inventory-service, or transaction changes are expected.

## Permissions and security

- Product reads require an authenticated active user; admins and storekeepers may read them.
- Product create/update/deactivation remains admin-only, enforced by the backend and reflected by the existing UI visibility.
- Keep Unit Cost visible only according to the current approved policy, which permits both roles to read catalog and purchasing information. Do not return or render it differently by role without a separately approved policy change.
- `stock_status` is read-only and must not be accepted as product input.

## Acceptance criteria

- The list has the requested columns, with category names, small image thumbnails, both formatted prices, on-hand quantity, separate stock and product statuses, and existing admin-only actions.
- Stock status uses the backend-computed value and the stated quantity/reorder boundaries, including quantity zero and reorder level zero.
- Inactive products retain an independent Active/Inactive status; their displayed stock classification does not change the existing active-only low-stock filter or alerts.
- Search, all current filters, URL state, pagination, and default ordering remain unchanged.
- No migration or inventory-transaction logic changes are introduced.

## Tests and checks

- Backend catalog API tests: assert computed statuses for zero, at-threshold, and above-threshold quantities; include reorder level zero, inactive products, and availability to both authorized roles.
- Frontend product-list tests: assert headings and displayed values, distinct stock/product statuses, monetary formatting, thumbnail presence, and admin/storekeeper action visibility; retain coverage for filters and pagination.
- Run the targeted frontend tests, frontend typecheck and lint, frontend build, backend catalog API tests, and `python manage.py check`.
- No migration check is needed if no models change.

## Manual verification after implementation

1. Log in as admin and open Products. Confirm all columns, formatted prices, stock statuses, product statuses, thumbnails, and admin actions.
2. Log in as storekeeper and open Products. Confirm the same permitted read-only product information, including Unit Cost under the current policy, and no Add/Edit/Activate/Deactivate actions.
3. Check products with zero quantity, quantity equal to reorder level, quantity above reorder level, and an inactive product. Confirm stock and product statuses are separate.
4. Search, filter by category, low stock, and active state, then navigate pages. Confirm current behavior and URL state remain intact.
5. Watch both Django and frontend terminals for errors.
