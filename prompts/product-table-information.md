# Implementation Prompt: Improve Product List Information

## Goal

Improve the Product List table to show useful product, pricing, and stock information while preserving its existing layout and behavior. Follow the approved design in [Product List Information Design](../docs/superpowers/specs/2026-12-17-product-table-information-design.md).

## Skills and design docs read

- `AGENTS.md`
- Brainstorming skill
- `docs/DESIGN.md` — product, stock, serial-tracking, permissions, and frontend architecture rules
- `docs/api/README.md`
- `docs/api/openapi.yml`
- `docs/superpowers/specs/2026-12-17-product-table-information-design.md`

The repository `.agents/skills/` directory is absent.

## Existing code inspected

- Product list and tests: `frontend/src/features/products/pages/ProductsListPage.tsx` and `.test.tsx`
- Product API/types: `frontend/src/features/products/api.ts`, `frontend/src/types/product.ts`
- Shared table, image, badge, and filter components: `frontend/src/components/DataTable.tsx`, `CatalogImage.tsx`, `StatusBadge.tsx`, and `FilterBar.tsx`
- Backend product model, serializer, viewset, permissions, and API tests under `backend/apps/catalog/` and `backend/core/permissions.py`
- Stock reconciliation and low-stock rules in `backend/apps/inventory/services.py`, `backend/apps/reports/services.py`, and `docs/DESIGN.md`
- API schemas: `docs/api/openapi.yml` and `backend/schema.yml`

## Decisions and assumptions

- Add a read-only, backend-computed `stock_status` response field. The frontend should render it, not duplicate the stock rule.
- Use `quantity_on_hand` and `reorder_level`, without changing the existing quantity source or stock services:
  - `0` → `Out of Stock`
  - `> 0` and `<= reorder_level` → `Low Stock`
  - `> reorder_level` → `In Stock`
- Encode those statuses in the response as `OUT_OF_STOCK`, `LOW_STOCK`, and `IN_STOCK`, respectively; format them as human-readable labels in the UI.
- Apply this table classification independently of `is_active`; keep product status separate and preserve the existing active-only low-stock filter and alerts.
- Both admin and storekeeper roles may read catalog and purchasing information under the current approved policy. Keep Unit Cost visible to both; do not introduce a new cost restriction.
- Use the existing dollar convention and display two decimal places. Keep existing product thumbnail sizing and horizontal table overflow.
- The Products page does not currently have interactive sorting; preserve its current name/ID ordering and do not add sorting.
- No model, migration, database-schema, transaction, or inventory-service change is in scope.

## Files likely to change

- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- `frontend/src/types/product.ts`
- `frontend/src/components/StatusBadge.tsx` if necessary for the new stock labels
- `backend/apps/catalog/serializers.py`
- `backend/apps/catalog/tests/test_api.py`
- `docs/api/openapi.yml`
- `backend/schema.yml`

## Implementation requirements

1. Use this column order: SKU, Product (thumbnail and name), Category, Selling Price, Unit Cost, On Hand, Stock Status, Status, Actions.
2. Use `category_name`, not the category ID.
3. Use the existing `quantity_on_hand` cache and `reorder_level`; do not recalculate quantity from the ledger or serials in the list endpoint.
4. Expose `stock_status` as a read-only product response field and update both checked-in OpenAPI schemas. Do not accept client input for this value.
5. Format both prices consistently to two decimal places.
6. Preserve search, category/low-stock/active filters, URL state, pagination, default ordering, thumbnail behavior, and responsive horizontal scrolling.
7. Keep Add/Edit/Activate/Deactivate actions admin-only. Keep storekeeper catalog access read-only.
8. Do not add a reorder-level column, alter stock workflow logic, add a migration, or redesign the Product page.

## Applicable business rules

- Current stock is ledger-derived and cached as `quantity_on_hand`; the cache is maintained with stock transactions.
- Serialized-product on-hand quantity is checked against its in-stock serial count by the existing stock verification flow.
- BR-14 limits low-stock monitoring to active products. The table's stock-level label is a separate per-product classification; do not change filter/alert eligibility.
- Products are deactivated rather than deleted. Do not add product or transaction mutation actions.

## Security and permissions

- Authenticated active admin and storekeeper users may read products.
- Only admins may create/update/deactivate products; backend permissions remain authoritative.
- The current design permits both roles to read product and purchasing information, including Unit Cost.
- Keep `stock_status` read-only and do not expose any new sensitive fields.

## Acceptance criteria

- All requested columns render correctly and the stock status is distinct from Active/Inactive.
- Boundaries are correct for zero quantity, quantity equal to reorder level, quantity above reorder level, and reorder level zero.
- Category names, small thumbnails, formatted prices, and current on-hand values render from existing product data.
- Admin actions remain visible only to admins; storekeepers retain read-only behavior.
- Existing search, filters, URL state, pagination, and default ordering remain intact.
- API documentation matches the additive read-only response field; no migration or inventory logic change is introduced.

## Checks to run

- Targeted frontend `ProductsListPage` tests
- Frontend `npm run typecheck`, `npm run lint`, and `npm run build`
- Backend catalog API tests
- Backend `python manage.py check`
- No migration check is needed unless model files are unexpectedly changed (do not change them for this task).

## Manual test steps

1. Log in as admin and open Products. Confirm each requested column, thumbnails, formatted prices, and admin actions.
2. Log in as storekeeper. Confirm the same permitted read-only product information, including Unit Cost under the current policy, and no mutation actions.
3. Verify stock values for zero quantity, quantity at reorder level, quantity above reorder level, reorder level zero, and an inactive product. Confirm Product Status remains independent.
4. Search, filter by category, low stock, and active state; move between pages and confirm URL state and existing behavior remain intact.
5. Confirm the API's product list response includes the read-only status value and that both authorized roles receive it.
6. Watch the Django and frontend terminals for errors.
