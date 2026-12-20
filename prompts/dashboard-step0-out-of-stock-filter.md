# SHARK Dashboard Step 0 — Out-of-stock product filter

## Goal

Add a small additive `out_of_stock=true` filter to the existing products list endpoint and products page, then continue to Step 1.

## Skills and design docs read

- `AGENTS.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/api/openapi.yml`
- `brainstorming`
- `test-driven-development`
- `frontend-ui-engineering`

## Existing code inspected

- `backend/apps/catalog/views.py`
- `backend/apps/catalog/tests/test_api.py`
- `backend/apps/reports/services.py`
- `frontend/src/features/products/api.ts`
- `frontend/src/features/products/api.test.ts`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- `frontend/src/components/DataTable.tsx`

## Decisions and assumptions

- `out_of_stock=true` means active products with `quantity_on_hand=0`.
- Keep `low_stock=true` unchanged: active, on hand greater than zero, and at or below reorder level.
- When both filters are true, return an empty result because the filters do not overlap.
- Keep the existing response shape and endpoint.
- The dashboard summary `out_of_stock_count` already uses active products with on hand zero.
- The dashboard needs-reorder table is currently a combined table; do not change it in this step.

## Files likely to change

- `backend/apps/catalog/views.py`
- `backend/apps/catalog/tests/test_api.py`
- `frontend/src/features/products/api.ts`
- `frontend/src/features/products/api.test.ts`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`

## Implementation requirements

### Backend

- Read `out_of_stock=true` in `ProductViewSet.get_queryset()`.
- Filter active products with `quantity_on_hand=0`.
- Preserve existing `low_stock=true` behavior.
- If both filters are true, apply both filters and return an empty result.
- Add `out_of_stock` to the list endpoint OpenAPI parameter description.
- Do not change response fields or add a new endpoint.

### Frontend

- Add `out_of_stock?: boolean` to `ProductListParams`.
- Serialize it to the existing `/products/` request.
- Read `out_of_stock` from the URL and pass it to `useProducts`.
- Show a removable “Out of stock” active-filter chip.
- Removing the chip must preserve search, category, and other unrelated query parameters.
- Reflect the active filter in the page title/count, for example `9 products out of stock`.
- Use `Nothing is out of stock.` as the empty-state message for this filter.

## Security

- Existing authenticated active-user read permission remains unchanged.
- Both admin and storekeeper may read the filter.
- No write permission changes.

## Acceptance criteria

- `GET /api/v1/products/?out_of_stock=true` includes active zero-stock products.
- It excludes in-stock, positive low-stock, and inactive zero-stock products.
- Both filters true returns an empty result.
- The API response shape is unchanged.
- The products page sends `out_of_stock=true`.
- The active-filter chip removes only `out_of_stock` and pagination.
- The page title/count reflects the filtered count.
- The empty state says `Nothing is out of stock.`.

## Checks

- Backend focused catalog API tests
- Backend `python manage.py check`
- Frontend focused products tests
- Frontend lint, typecheck, and tests
