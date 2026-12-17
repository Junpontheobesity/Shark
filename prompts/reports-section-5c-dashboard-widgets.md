# Reports Section 5C: Dashboard Widgets

## Goal

Implement the approved read-only dashboard widget endpoints for SHARK:

- `GET /api/v1/dashboard/movement`
- `GET /api/v1/dashboard/value-by-category`
- `GET /api/v1/dashboard/low-stock`
- `GET /api/v1/dashboard/open-purchase-orders`
- `GET /api/v1/dashboard/recent-activity`

Make both the Admin and Storekeeper roles eligible. Use Django ORM aggregation and queries only. Add no models, migrations, or tables.

This is backend-only for Section 5C. Do not implement top movers, slow stock, integrity-check UI or endpoint, reports, or frontend UI.

## Skills and design docs read

- User-provided workflow: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - Section 5 backend architecture
  - Section 7 dashboard charts and lists
  - BR-14 low/out-of-stock rules
  - BR-16 UTC storage and configured business timezone
- Existing Section 5B dashboard summary implementation and tests
- Existing inventory, purchasing, catalog, and reports patterns

## Existing code inspected

- `backend/apps/reports/services.py`
- `backend/apps/reports/views.py`
- `backend/apps/reports/urls.py`
- `backend/apps/reports/serializers.py`
- `backend/apps/reports/tests/test_api.py`
- `backend/apps/catalog/models.py`
- `backend/apps/purchasing/models.py`
- `backend/apps/inventory/models.py`
- `backend/core/permissions.py`
- `backend/core/exceptions.py`
- `backend/config/urls.py`
- `backend/config/settings/base.py`

## Decisions and assumptions

- All five endpoints accept only the existing period style for range-driven widgets: optional `period=7`, `period=30`, or `period=90`, default `30`. Movement is the only widget that needs period buckets; other list endpoints do not require a period parameter.
- Repeated period values must be rejected as validation errors.
- Period windows use the configured business timezone and the same local-midnight boundaries as the Section 5B summary endpoint.
- Missing or out-of-range data should return an empty list or zero bucket values, not `404`.
- Monetary values are strings containing two decimal places.
- Quantities are integers.
- The endpoint response shapes below are the implementation contract:

```json
GET /api/v1/dashboard/movement?period=30
{
  "period_days": 30,
  "bucket": "day",
  "buckets": [
    {"date": "2026-01-01", "units_in": 12, "units_out": 5}
  ]
}
```

For `period=90`, `"bucket"` is `"week"` and each bucket key is `{"week_start": "2026-01-05", "units_in": 30, "units_out": 18}` instead of `date`. Keep `buckets` as an array.

```json
GET /api/v1/dashboard/value-by-category
[
  {"category_id": 1, "category_name": "Phones", "value": "1250.00"}
]
```

```json
GET /api/v1/dashboard/low-stock
[
  {
    "product_id": 4,
    "sku": "PHONE-001",
    "name": "Example Phone",
    "quantity_on_hand": 2,
    "reorder_level": 5,
    "shortfall": 3,
    "on_order": 6
  }
]
```

```json
GET /api/v1/dashboard/open-purchase-orders
[
  {
    "id": 8,
    "po_number": "PO-000008",
    "status": "PARTIALLY_RECEIVED",
    "supplier_name": "Example Supplier",
    "expected_date": "2026-01-10",
    "is_overdue": true,
    "outstanding_quantity": 12,
    "outstanding_value": "240.00"
  }
]
```

```json
GET /api/v1/dashboard/recent-activity
[
  {
    "id": 20,
    "doc_number": "RCV-000020",
    "doc_type": "RECEIPT",
    "reason_code": null,
    "units": 10,
    "created_by": "admin",
    "created_at": "2026-01-10T08:30:00Z"
  }
]
```

- The date values in movement buckets are ISO calendar dates in the business timezone.
- The 90-day movement chart uses ISO weeks: include Monday through Sunday. Transactions before the first Monday or after the current local day are grouped naturally into the containing ISO week, but movement buckets outside the 90-day selected window must not be returned.
- The first 90-day bucket may represent a partial ISO week. It must still be internally bounded to the first window date; do not extend it before the 90-day start.
- Open PO sorting: overdue POs first, then earliest `expected_date`, then missing expected dates last, then PO number. Expected dates are compared with the current business date.
- Low-stock sorting: descending shortfall first (`reorder_level - quantity_on_hand`), then SKU ascending.
- Low-stock includes active products where `0 < quantity_on_hand <= reorder_level`.
- Out-of-stock products are excluded from the low-stock list because that list is for reordering and the design applies BR-14 low-stock only to `0 < on_hand <= reorder`.
- `on_order` is the sum of `quantity_ordered - quantity_received` across open POs only (`ORDERED` or `PARTIALLY_RECEIVED`) for the product.
- Value by category includes only active products. It returns categories with active products; zero values are not created for categories without active products. Sort by descending value, then category name.
- Recent activity returns the latest 10 stock documents ordered by `created_at` descending, then ID descending as a stable tie-breaker.
- Recent activity `units` is the sum of absolute `quantity_change` values across the document ledger lines. Adjustment documents therefore show absolute correction units.
- Recent activity `created_by` is the user's username.

## Files likely to change

- `backend/apps/reports/urls.py`
- `backend/apps/reports/views.py`
- `backend/apps/reports/serializers.py`
- `backend/apps/reports/services.py`
- `backend/apps/reports/tests/test_api.py`

No catalog, purchasing, or inventory model or migration files should need changes.

## Implementation requirements

### API

- Register thin DRF views in `backend/apps/reports/urls.py`.
- Use `IsActiveUser` permission so both roles can call every endpoint.
- Missing or invalid JWT continues to return the standard `401` shape.
- Wrong period values return `400` with `code=validation_error`.
- For movement, accept period only as `7`, `30`, or `90`, default `30`.
- For movement, repeated `period` query values return `400`.
- Movement uses period `7` and `30` as daily buckets. Period `90` uses ISO-week buckets.
- The four non-movement endpoints do not need and should ignore no period parameter. If a period parameter is supplied to a non-movement endpoint, no period validation is required.
- Add OpenAPI documentation for all endpoints and the movement period parameter.

### Movement

- Filter `StockTransaction` by:
  - `created_at >= window start`
  - `created_at < window end`
  - `doc__doc_type=RECEIPT` for `units_in`
  - `doc__doc_type=ISSUE` for `units_out`
- Ignore `ADJUSTMENT` lines entirely.
- Use positive quantities in receipt and issue transaction rows. Bucket the issue quantity as an absolute units value.
- Generate all day buckets in Python for 7 and 30 days, including zero-activity days.
- Group 90-day transactions in ORM; use an aggregation/grouping expression or ORM-supported calendar bucketing. Do not use raw SQL.
- Generate all week buckets for 90 days, including zero-activity weeks.
- A 90-day period contains 14 daily calendar buckets before conversion to weeks because it may not align perfectly with Monday. The expected implementation may return 13 or 14 week buckets; it must include both endpoints and no week before the selected window.
- Transaction created by exact local midnight belongs to that local day/week.
- Transactions one unit of time before local midnight belong to the preceding day/week.

### Value by category

- Active products only.
- Sum `quantity_on_hand * unit_cost` per category using ORM aggregation.
- Return category ID and name.
- Sort descending by value, then category name.
- Categories with no active products are omitted.
- Return an empty list if no active products have stock.

### Low stock

- Active products only.
- Filter `0 < quantity_on_hand <= reorder_level`.
- Calculate shortfall as `reorder_level - quantity_on_hand`.
- Calculate `on_order` from open PO items using status `ORDERED` or `PARTIALLY_RECEIVED`.
- Use ORM aggregation and no raw SQL.
- Return an empty list if no matching products exist.

### Open purchase orders

- Filter open statuses `ORDERED` or `PARTIALLY_RECEIVED`.
- Return each PO once, even if it has multiple items.
- Outstanding quantity is the sum of `quantity_ordered - quantity_received` across items.
- Outstanding value is the sum of `(quantity_ordered - quantity_received) * unit_cost`.
- Include missing expected dates in the response and sort them last.
- `is_overdue` is `expected_date < current business date`; missing expected dates are not overdue.
- Sort overdue first, then earliest expected date, then missing expected date, then PO number.
- Use ORM aggregation; no raw SQL.

### Recent activity

- Query stock documents only.
- Return latest 10 documents.
- Sum absolute `quantity_change` across each document's transaction lines.
- Include `reason_code` only for ISSUE and otherwise return `null`.
- Include a stable username and ISO `created_at`.
- Return an empty list if no documents exist.

### Business rules

- BR-14: low-stock counts and values use active products only.
- BR-16: store UTC and use the configured business timezone for local-day grouping and PO overdue checks.
- The dashboard is the same for both roles.
- This section has no writes and no effect on stock or PO state.

## Security requirements

- Authentication: required.
- Role: both `ADMIN` and `STOREKEEPER` may call all endpoints.
- Permission: `IsActiveUser`.
- Missing or invalid JWT: `401`, standard error shape.
- Wrong movement period: `400`, standard error shape.
- No endpoint should expose write operations.

## Acceptance criteria

- All five endpoints return `200` for an Admin.
- All five endpoints return `200` for a Storekeeper.
- Unauthenticated calls to all five endpoints return `401`.
- Movement supports `period=7`, `30`, and `90`, defaulting to `30`.
- Movement defaults and period validation match the summary endpoint convention.
- Movement includes zero buckets and excludes adjustments.
- Movement for 90 days uses weekly buckets.
- Movement hand-computed fixed dataset totals match in/out quantities.
- A timezone boundary test shows exact local-midnight inclusion and the immediately preceding transaction exclusion.
- Value by category matches active product on-hand cost.
- Low-stock list follows `0 < quantity_on_hand <= reorder_level`, excludes inactive and out-of-stock products, includes the correct on-order quantity, and sorts shortfall descending.
- Open PO list includes only open statuses, aggregates each PO once, marks overdue correctly, excludes received/draft/cancelled POs, and follows overdue-first sorting.
- Recent activity returns at most 10, newest first, with absolute document units and username.
- Empty-data scenarios return empty lists or zero-filled movement buckets.
- Fixed test dataset numbers are exactly hand-computed and asserted.
- No migrations or new database tables are created.
- No raw SQL is added.

## Fixed test dataset

Create a small isolated API test fixture with hand-computed expected values.

### Shared catalog and PO fixtures

Active categories:

| Category | Products |
|---|---|
| Phones | P1 quantity 10 cost 100 retail 150 reorder 5; P2 quantity 3 cost 50 retail 80 reorder 5 |
| Audio | P3 quantity 0 cost 40 retail 60 reorder 2 |
| Accessories | P4 quantity 8 cost 25 retail 40 reorder 10 |

Inactive product:

| Category | Quantity | Cost |
|---|---:|---:|
| Phones | 100 | 999.00 |

Hand-computed category values:

- Phones: `(10 * 100) + (3 * 50) = 1150.00`
- Accessories: `8 * 25 = 200.00`
- Audio: `0 * 40 = 0.00`

Only return categories with active products. Accessories should sort after Phones. Audio should be omitted because it has no on-hand stock, or if the implementation contract is changed, include category value 0.00 consistently. The default assumption is omit zero-stock categories.

Low-stock fixed rows:

| SKU | On hand | Reorder | Shortfall | On order |
|---|---:|---:|---:|---:|
| P2 | 3 | 5 | 2 | 4 |
| P4 | 8 | 10 | 2 | 6 |

Sorting is by SKU after equal shortfall: P2 then P4.

Open POs:

| PO | Status | Expected date | Items remaining |
|---|---|---|---|
| OLD-ORDERED | ORDERED | current business date minus 1 day | P1: 2 at 100.00; P2: 4 at 50.00 |
| FUTURE-PARTIAL | PARTIALLY_RECEIVED | current business date plus 2 days | P4: 6 at 25.00 |
| NO-DATE | ORDERED | null | P1: 1 at 100.00 |
| RECEIVED | RECEIVED | old date | P1: 0 |
| DRAFT | DRAFT | old date | P1: 20 |

Open PO fixture expectations:

- OLD-ORDERED: outstanding quantity 6, value `400.00`, overdue true
- FUTURE-PARTIAL: outstanding quantity 6, value `150.00`, overdue false
- NO-DATE: outstanding quantity 1, value `100.00`, overdue false
- Sorting: overdue first, future dated second, missing date last

### Movement fixture

Create a fixed UTC or business-timezone window with a known reference local now.

Hand-computed current 30-day fixture:

| Day or doc | Doc type | Signed quantity | Units bucket |
|---|---|---:|---:|
| Day 1 | RECEIPT | +12 | in 12 |
| Day 1 | ISSUE | -5 | out 5 |
| Day 2 | RECEIPT | +3 | in 3 |
| Day 2 | ADJUSTMENT | -7 | excluded |
| Day 3 | ISSUE | -8 | out 8 |

Assert:

- Day 1: `units_in=12`, `units_out=5`
- Day 2: `units_in=3`, `units_out=0`
- Day 3: `units_in=0`, `units_out=8`
- Every other 30-day day: zeros
- Total in = 15
- Total out = 13
- Adjustment excluded

For 7-day calls, assert 7 zero-filled or populated local days within the fixed window.

For 90-day calls, assert `bucket=week`, at least no negative/duplicate week buckets, all transaction units fall in the expected ISO weeks, and sum totals equal in = 15/out = 13.

### Recent activity fixture

Create 11 documents with fixed timestamps and assert only the latest 10. Assert a latest receipt reports the sum of its ledger absolute quantities and the username. Assert newest-first ordering with the ID tie-breaker if timestamps are identical.

### Timezone boundary test

Use an override for `Asia/Manila` and a mocked local reference instant.

- A transaction at `2026-01-04 16:00 UTC` is local midnight `2026-01-05 00:00`.
- A transaction at `2026-01-04 15:59:59 UTC` is `2026-01-04 23:59:59`.
- For a 7-day window starting local midnight `2026-01-05`, assert the exact-midnight receipt appears in the `2026-01-05` bucket and the just-before transaction appears in `2026-01-04` and is excluded from the 7-day window.

This test must cover the boundary explicitly rather than relying only on Django `timezone.localdate()`.

## Checks to run

Backend:

1. `cd backend`
2. `python manage.py check`
3. `python manage.py makemigrations --check --dry-run`
4. `python manage.py test apps.reports`

If the Oracle test database is unavailable, report the exact infrastructure limitation and do not claim the tests passed.

Frontend:

- No frontend changes are required in Section 5C, so no frontend build/typecheck/lint is required.

## Manual test steps expected after implementation

Postman setup:

1. Login with an Admin and copy the access token.
2. Set `Authorization: Bearer <access token>` and `Accept: application/json`.
3. Send `GET http://localhost:8000/api/v1/dashboard/movement?period=30`; confirm `200`, `bucket=day`, and 30 buckets with zero-filled gaps.
4. Repeat movement with `period=7` and `period=90`; confirm 7 day buckets and ISO-week buckets respectively.
5. Send invalid `period=14`; confirm `400` with `code=validation_error`.
6. Send `GET http://localhost:8000/api/v1/dashboard/value-by-category`; confirm active-stock category values.
7. Send `GET http://localhost:8000/api/v1/dashboard/low-stock`; confirm low active products, shortfall, and on-order quantities.
8. Send `GET http://localhost:8000/api/v1/dashboard/open-purchase-orders`; confirm overdue POs first and outstanding totals.
9. Send `GET http://localhost:8000/api/v1/dashboard/recent-activity`; confirm at most 10 newest documents and absolute units.
10. Login with a Storekeeper and repeat each endpoint; confirm `200`.
11. Send each endpoint with no `Authorization`; confirm `401` with `code=not_authenticated`.

SQL Developer verification is not required to create data. If testing against seeded data, confirm the relevant product quantities and PO items do not change after widget calls.
