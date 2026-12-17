# Reports Section 5D: Stock On Hand and Low Stock

## Goal

Implement the approved read-only report endpoints for SHARK:

- `GET /api/v1/reports/stock-on-hand`
- `GET /api/v1/reports/low-stock`

Both endpoints must be paginated and filterable by category. Admin and Storekeeper roles may call both endpoints. Use Django ORM and the existing standard pagination. Add no models, migrations, or tables.

This is backend-only for Section 5D. Do not implement valuation, movement, purchase-order reports, CSV export, frontend UI, or any dashboard changes.

## Skills and design docs read

- User-provided workflow: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - Section 5: backend architecture, endpoint naming, roles, pagination, validation, and error shape
  - Section 7: low/out-of-stock and report scope
  - Section 8: permission matrix
  - BR-14: low-stock and out-of-stock rules
  - BR-16: UTC storage and configured business timezone

## Existing code inspected

- `backend/apps/reports/urls.py`
- `backend/apps/reports/views.py`
- `backend/apps/reports/services.py`
- `backend/apps/reports/serializers.py`
- `backend/apps/reports/tests/test_api.py`
- `backend/apps/catalog/models.py`
- `backend/apps/catalog/views.py`
- `backend/core/pagination.py`
- `backend/core/permissions.py`
- `backend/apps/accounts/tests/test_permission_matrix.py`
- `backend/config/urls.py`

## Decisions and assumptions

- Use the existing `StandardPagination`: `page_size=20`, `page_size_query_param=page_size`, `max_page_size=100`.
- Standard paginated response shape:

```json
{
  "count": 2,
  "next": "http://localhost:8000/api/v1/reports/stock-on-hand?page=2",
  "previous": null,
  "results": []
}
```

- Stock-on-hand is for active products only. Inactive products are excluded.
- Low-stock is for active products only and includes `0 < quantity_on_hand <= reorder_level`; out-of-stock is therefore excluded from low-stock unless the existing design contract explicitly changes.
- `category` is an optional exact category ID. Invalid, blank, decimal, negative, or unknown category values should return `400` validation error for invalid category input or `200` with an empty page for a syntactically valid category ID with no matches. Use `400` for invalid category syntax and `200` for an existing or non-existing valid integer ID.
- Repeat `category` query values are not allowed; repeated values return `400`.
- Product report ordering:
  - stock-on-hand: SKU ascending, then ID ascending
  - low-stock: descending shortfall, then SKU ascending
- Monetary values are strings containing two decimal places.
- Quantities are integers.

### Stock-on-hand response row

```json
{
  "product_id": 1,
  "sku": "PHONE-001",
  "name": "Example Phone",
  "category_id": 1,
  "category_name": "Phones",
  "quantity_on_hand": 10,
  "unit_cost": "100.00",
  "stock_value": "1000.00",
  "reorder_level": 5
}
```

### Low-stock response row

```json
{
  "product_id": 2,
  "sku": "PHONE-002",
  "name": "Example Low-Stock Phone",
  "category_id": 1,
  "category_name": "Phones",
  "quantity_on_hand": 3,
  "reorder_level": 5,
  "shortfall": 2,
  "on_order": 4
}
```

## Files likely to change

- `backend/apps/reports/urls.py`
- `backend/apps/reports/views.py`
- `backend/apps/reports/serializers.py`
- `backend/apps/reports/services.py`
- `backend/apps/reports/tests/test_api.py`
- `backend/apps/accounts/tests/test_permission_matrix.py`

No catalog, purchasing, inventory, or migration files should need changes. No database design document update is required because no schema changes are made.

## Implementation requirements

### API

- Add thin DRF views for the two report routes.
- Register URLs under the existing `apps/reports/urls.py` and `/api/v1/` prefix.
- Use `IsActiveUser` permission so both roles can call both endpoints.
- Missing or invalid JWT continues to return the standard `401` shape.
- Wrong role: no role receives `403` because both roles are eligible.
- Add OpenAPI documentation for both endpoints and the `category` parameter.
- Accept `category` as an optional exact category ID.
- Repeated `category` query values return `400` with `code=validation_error`.
- Support `page` and `page_size` through `StandardPagination`.

### Stock on hand

- Filter `Product.is_active=True`.
- Filter `category_id=category` when category is supplied.
- Calculate stock value from `quantity_on_hand * unit_cost` in Python or ORM; do not use raw SQL.
- Sort by SKU ascending, then ID ascending.
- Return an empty paginated page shape when no products match.
- Return no inactive products.

### Low stock

- Filter active products with `0 < quantity_on_hand <= reorder_level`.
- Calculate `shortfall=reorder_level-quantity_on_hand`.
- Calculate `on_order` as the sum of `quantity_ordered-quantity_received` for `ORDERED` or `PARTIALLY_RECEIVED` purchase orders.
- Sort by descending shortfall, then SKU ascending.
- Filter category before sorting and pagination.
- Return an empty paginated page shape when no products match.

### Pagination and validation

- Use `StandardPagination.paginate_queryset` and `get_paginated_response`.
- Validate `category` with a small DRF serializer or Django integer query validation.
- Do not invent or expose local JSON, browser storage, or database data.
- Invalid page values should use DRF's standard validation behavior if supported by pagination.
- Keep view logic thin: query and aggregation live in `reports/services.py`.

## Business rules

- BR-14: low-stock counts and values use active products only.
- BR-14: low means `0 < quantity_on_hand <= reorder_level`; out of stock means `quantity_on_hand=0`.
- BR-16: no date grouping is required, so no business-timezone calculation is needed for 5D.
- The dashboard and reports are read-only and do not modify products, POs, or stock.

## Security requirements

- Authentication: required.
- Role: both `ADMIN` and `STOREKEEPER` may call both endpoints.
- Permission class: `IsActiveUser`.
- Missing or invalid JWT: `401`, standard error shape.
- Invalid category: `400`, standard error shape.
- No endpoint should expose write operations.

## Fixed test dataset

Create an isolated API test fixture with:

Active categories:

| Category | Products |
|---|---|
| Phones | P1 quantity 10 cost 100 reorder 5; P2 quantity 3 cost 50 reorder 5 |
| Audio | P3 quantity 0 cost 40 reorder 2 |
| Accessories | P4 quantity 8 cost 25 reorder 10 |

Inactive product:

| Category | Quantity | Cost |
|---|---:|---:|
| Phones | 100 | 999.00 |

Open POs:

| PO | Status | Items remaining |
|---|---|---|
| OLD-ORDERED | ORDERED | P1 2 at 100.00; P2 4 at 50.00 |
| FUTURE-PARTIAL | PARTIALLY_RECEIVED | P4 6 at 25.00 |
| RECEIVED | RECEIVED | P1 0 |
| DRAFT | DRAFT | P1 20 |

Hand-computed report expectations:

- Stock-on-hand page without filter has active products P1, P2, P3, P4. P1/P2/P3/P4 sort by SKU, P3 quantity 0 is included.
- P1 stock value `1000.00`
- P2 stock value `150.00`
- P3 stock value `0.00`
- P4 stock value `200.00`
- Inactive product is excluded.
- Category filter for Phones returns P1 and P2.
- Category filter for Accessories returns P4.
- Category filter for empty/no product category returns zero result count.
- Low-stock rows: P2 on hand 3, reorder 5, shortfall 2, on_order 4; P4 on hand 8, reorder 10, shortfall 2, on_order 6.
- P2 and P4 sort equal shortfall by SKU ascending: P2 then P4.
- P3 is out of stock and excluded.
- Category filter on Phones returns P2 only.
- Pagination tests include `page_size=1` and a second page, plus `count` and next/previous behavior.
- Empty-data scenario returns `count=0`, `results=[]`, `next=null`, `previous=null`.

## Permission-matrix tests

Extend `backend/apps/accounts/tests/test_permission_matrix.py` with every dashboard and report endpoint, not only the two report endpoints:

Dashboard:

- `/api/v1/dashboard/summary`
- `/api/v1/dashboard/movement`
- `/api/v1/dashboard/value-by-category`
- `/api/v1/dashboard/low-stock`
- `/api/v1/dashboard/open-purchase-orders`
- `/api/v1/dashboard/recent-activity`

Reports:

- `/api/v1/reports/stock-on-hand`
- `/api/v1/reports/low-stock`

Test matrix requirements:

- Admin and Storekeeper both receive `200` for every read endpoint.
- Unauthenticated calls receive `401` with `code=not_authenticated`.
- No dashboard or report endpoint should be treated as Admin-only.
- Keep the test loops endpoint-based and use the standard error shape helper.

## Acceptance criteria

- `GET /api/v1/reports/stock-on-hand` returns `200` for Admin and Storekeeper.
- `GET /api/v1/reports/low-stock` returns `200` for Admin and Storekeeper.
- Both endpoints return standard paginated responses.
- `category` filters exact category ID and excludes other categories.
- Repeated or invalid category values return `400` with `code=validation_error`.
- Stock-on-hand includes active products, including zero quantity, and excludes inactive products.
- Stock-on-hand stock values match `quantity_on_hand * unit_cost`.
- Low-stock excludes out-of-stock and inactive products.
- Low-stock on-order totals include only open POs.
- Low-stock sorting and category filtering match the fixed dataset.
- Fixed dataset rows and totals are asserted exactly.
- Empty result sets use the standard paginated empty shape.
- Every dashboard and report endpoint is present in the permission-matrix test.
- No migrations or new database tables are created.
- No raw SQL is added.

## Checks to run

Backend:

1. `cd backend`
2. `python manage.py check`
3. `python manage.py makemigrations --check --dry-run`
4. `python manage.py test apps.reports apps.accounts.tests.test_permission_matrix`

If the Oracle test database is unavailable, report the exact infrastructure limitation and do not claim the tests passed.

Frontend:

- No frontend changes are required in Section 5D, so no frontend build/typecheck/lint is required.

## Manual test steps expected after implementation

Postman:

1. Login as Admin and copy the access token.
2. Set `Authorization: Bearer <access token>` and `Accept: application/json`.
3. Send `GET http://localhost:8000/api/v1/reports/stock-on-hand?page=1&page_size=20`.
4. Confirm `200`, count, stock rows, active-only stock values, and SKU ordering.
5. Send `GET http://localhost:8000/api/v1/reports/stock-on-hand?category=<phones-category-id>`.
6. Confirm only Phones products are returned.
7. Send `GET http://localhost:8000/api/v1/reports/stock-on-hand?page_size=1&page=2`.
8. Confirm the second SKU row and correct next/previous links.
9. Send `GET http://localhost:8000/api/v1/reports/low-stock?page=1&page_size=20`.
10. Confirm P2 and P4 rows, shortfall and on-order values, and SKU tie ordering.
11. Repeat the low-stock category filter with the Phones category and confirm P2 only.
12. Send repeated or invalid `category` values; confirm `400` with `code=validation_error`.
13. Login as Storekeeper and repeat both reports; confirm `200`.
14. Send both reports with no Authorization; confirm `401` with `code=not_authenticated`.

Permission matrix spot-check:

15. Authenticate as Admin and GET all dashboard/report paths; confirm `200`.
16. Authenticate as Storekeeper and GET all dashboard/report paths; confirm `200`.
17. Repeat unauthenticated for every path; confirm `401`.

SQL Developer verification is not required to create report data. If testing against seeded data, confirm report calls do not change product quantities or PO item received quantities.
