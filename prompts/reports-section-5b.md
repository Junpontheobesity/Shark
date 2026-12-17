# Reports Section 5B: Dashboard Summary

## Goal

Implement the approved read-only dashboard summary endpoint for SHARK:

- `GET /api/v1/dashboard/summary`
- Optional `period` query parameter accepting only `7`, `30`, or `90`
- Default to `30` when omitted
- Return the four KPI groups and the alert counts required by the dashboard summary
- Make both the Admin and Storekeeper roles eligible
- Use Django ORM aggregation only; add no models, migrations, or tables

This is backend-only for Section 5B. Do not implement other dashboard endpoints or frontend UI in this change.

## Skills and design docs read

- User-provided workflow: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - Section 5 backend architecture
  - Section 7 dashboard KPI cards and alerts
  - BR-14 low/out-of-stock rules
  - BR-16 UTC storage and configured business timezone
- Existing project patterns in the Django and DRF backend

## Existing code inspected

- [AGENTS.md](/D:/Project/Shark/AGENTS.md)
- [docs/DESIGN.md](/D:/Project/Shark/docs/DESIGN.md)
- [backend/apps/reports/apps.py](/D:/Project/Shark/backend/apps/reports/apps.py)
- [backend/config/urls.py](/D:/Project/Shark/backend/config/urls.py)
- [backend/config/settings/base.py](/D:/Project/Shark/backend/config/settings/base.py)
- [backend/apps/catalog/models.py](/D:/Project/Shark/backend/apps/catalog/models.py)
- [backend/apps/purchasing/models.py](/D:/Project/Shark/backend/apps/purchasing/models.py)
- [backend/apps/inventory/models.py](/D:/Project/Shark/backend/apps/inventory/models.py)
- [backend/core/permissions.py](/D:/Project/Shark/backend/core/permissions.py)
- Existing inventory and catalog API test patterns

The `apps/reports` app currently has no models, serializers, views, URLs, or tests. It is already registered in Django settings and should remain model-free.

## Decisions and assumptions

- The summary response will use this shape:

```json
{
  "period_days": 30,
  "stock_value": {
    "cost": "280.00",
    "retail": "445.00"
  },
  "low_stock_count": 1,
  "out_of_stock_count": 1,
  "open_purchase_orders": {
    "count": 2,
    "outstanding_value": "250.00"
  },
  "losses": {
    "amount": "130.00"
  },
  "alert_counts": {
    "out_of_stock": 1,
    "overdue_purchase_orders": 1
  }
}
```

- Monetary values are strings containing two decimal places, consistent with DRF DecimalField serialization.
- `period_days` reflects the validated effective period.
- The period window is rolling and uses the configured business timezone:
  - include the business day containing the current local time
  - end at the exclusive start of the next local day
  - start at local midnight for `period_days - 1` calendar days before the current local date
- The configured business timezone will be `BUSINESS_TIME_ZONE`, read from the environment and default to `UTC`.
- Set Django's existing `TIME_ZONE` setting to `BUSINESS_TIME_ZONE` as well, while retaining `USE_TZ=True`, so application settings have one shared timezone source.
- Add `BUSINESS_TIME_ZONE` to `.env.example` and README configuration documentation if `.env.example` is added or restored. Do not expose or alter Oracle credentials.
- Overdue POs are open POs whose `expected_date` is before the current business date. Open POs are `ORDERED` or `PARTIALLY_RECEIVED`.
- `low_stock_count` and `out_of_stock_count` count active products only.
- Stock value is based on the product cache `quantity_on_hand`, not by summing the ledger again.
- Losses sum:
  - absolute quantities of `DAMAGED_LOST` issue transaction lines, multiplied by the ledger line's `unit_cost`
  - negative `ADJUSTMENT` transaction lines, with absolute quantity multiplied by the ledger line's `unit_cost`
  - positive adjustments are excluded
- If no matching rows exist, monetary KPI values return `"0.00"` and counts return `0`.

## Files likely to change

- `backend/apps/reports/urls.py`
- `backend/apps/reports/views.py`
- `backend/apps/reports/serializers.py`
- `backend/apps/reports/services.py`
- `backend/apps/reports/tests/test_api.py`
- `backend/config/settings/base.py`
- `backend/config/urls.py`
- `.env.example`
- `README.md`, only if timezone setup documentation is needed

No catalog, purchasing, inventory, or migration files should need changes.

## Implementation requirements

### API

- Add `path("dashboard/summary", DashboardSummaryView.as_view(), ...)` to the reports app at the existing `/api/v1/` prefix.
- Register `apps/reports/urls.py` in `backend/config/urls.py`.
- Use `IsActiveUser` permission so every active authenticated user can call the endpoint, including both roles.
- No role should receive `403` for this endpoint.
- Missing or invalid credentials continue to return the project's standard `401` shape.
- `period` must be a query parameter, not a path parameter.
- Accept only integer strings `7`, `30`, and `90`. Invalid, blank, decimal, negative, or repeated values must return the existing standard `400` validation shape.
- Default omitted `period` to `30`.
- Add OpenAPI documentation for the endpoint and period parameter.

### Calculations

#### Stock value

- Filter `Product.is_active=True`.
- Cost value: sum `quantity_on_hand * unit_cost`.
- Retail value: sum `quantity_on_hand * selling_price`.
- Use ORM aggregate expressions.

#### Low and out of stock

- Active only.
- Low: `0 < quantity_on_hand <= reorder_level`.
- Out: `quantity_on_hand = 0`.
- Use separate ORM counts or a combined aggregate.

#### Open purchase orders

- Open status: `ORDERED` or `PARTIALLY_RECEIVED`.
- Count distinct open POs.
- Outstanding value: for each open PO item, `(quantity_ordered - quantity_received) * unit_cost`, summed across items.
- Use ORM aggregation over `PurchaseOrderItem`, with the PO status filter.
- Do not count DRAFT, RECEIVED, or CANCELLED POs.

#### Losses

- Filter `StockTransaction.created_at` in the business-timezone window.
- Damaged-loss branch:
  - `doc__doc_type=RECEIPT` must not match
  - `doc__doc_type=ISSUE`
  - `doc__reason_code=DAMAGED_LOST`
- Adjustment branch:
  - `doc__doc_type=ADJUSTMENT`
  - `quantity_change < 0`
- Use `Abs("quantity_change") * F("unit_cost")` in ORM aggregate expressions.
- Add both aggregate totals in Python Decimal arithmetic.
- Do not use raw SQL or hand-written SQL.

#### Overdue POs

- Count open POs only.
- `expected_date__lt` the current local business date.
- Do not treat a missing expected date as overdue.

### Timezone

- Use Django timezone utilities and the configured timezone.
- UTC datetimes are stored by Django.
- Convert the current instant to the business timezone.
- Build local-day boundaries and convert the window to aware UTC bounds for ORM filters.
- Do not use `created_at__date` for the period calculation.
- Add tests for a timezone boundary that differs from UTC.

### Business rules

- BR-14: active products only for low/out counts.
- BR-16: store UTC and group/bound periods by the configured business timezone.
- This endpoint is read-only and has no effect on stock or PO state.
- The dashboard is the same for both roles.

## Security requirements

- Authentication: required.
- Role: both `ADMIN` and `STOREKEEPER` may call it.
- Permission class: `IsActiveUser`.
- Missing or invalid JWT: `401`, standard error shape.
- Wrong period value: `400`, standard error shape.
- No endpoint should expose write operations.

## Acceptance criteria

- `GET /api/v1/dashboard/summary` returns `200` for an Admin.
- The same endpoint returns `200` for a Storekeeper.
- Unauthenticated calls return `401`.
- Omitted `period` returns `30` in `period_days`.
- `period=7`, `30`, and `90` return `200`.
- Invalid period values return `400` with `code=validation_error`.
- Stock cost and retail values match active-product quantities.
- Low count follows `0 < quantity_on_hand <= reorder_level`.
- Out count follows `quantity_on_hand = 0`.
- Open PO count and outstanding value match only open POs and remaining quantities.
- Losses match damaged-lost issue lines and negative adjustment lines in the bounded period.
- Both alert counts match current stock and POs.
- Fixed test dataset numbers are exactly hand-computed and asserted.
- No migrations or new database tables are created.
- No raw SQL is added.

## Fixed test dataset

Create a small isolated API test fixture with hand-computed expected values:

Active products:

| SKU | Quantity | Cost | Retail | Reorder |
|---|---:|---:|---:|---:|
| SUM-A | 10 | 25.00 | 40.00 | 5 |
| SUM-B | 3 | 10.00 | 15.00 | 5 |
| SUM-C | 0 | 50.00 | 70.00 | 5 |

Inactive product:

| SKU | Quantity | Cost | Retail | Reorder |
|---|---:|---:|---:|---:|
| SUM-X | 100 | 100.00 | 200.00 | 0 |

Expected product KPIs:

- Cost stock value: `280.00`
- Retail stock value: `445.00`
- Low stock count: `1`
- Out of stock count: `1`

Open POs:

| PO status | Remaining quantities |
|---|---|
| ORDERED | SUM-A: 4 at 20.00; SUM-B: 2 at 10.00 |
| PARTIALLY_RECEIVED | SUM-C: 3 at 50.00 |
| RECEIVED | SUM-A: 0 remaining |
| DRAFT | SUM-A: 9 at 20.00 |

Expected open PO KPIs:

- Count: `2`
- Outstanding value: `250.00`

Losses in the selected period:

| Transaction | Signed quantity | Ledger cost | Loss |
|---|---:|---:|---:|
| DAMAGED_LOST issue | -2 | 50.00 | 100.00 |
| Negative adjustment | -3 | 10.00 | 30.00 |
| Positive adjustment | +4 | 10.00 | 0.00 |
| DAMAGED_LOST issue outside period | -20 | 50.00 | excluded |

Expected loss: `130.00`

Overdue PO fixture:

- One open PO with `expected_date` before the business date
- One open PO with `expected_date` equal to or after the business date
- One received PO with an old `expected_date`

Expected overdue alert count: `1`

Tests must assert the complete summary response or separately assert every value. Include at least:

- Fixed 30-day dataset call with all hand-computed values
- Fixed 7-, 30-, and 90-day calls for period validation
- Invalid period values
- Admin access
- Storekeeper access
- Unauthenticated access
- A timezone boundary test showing a transaction just before local midnight is excluded and one at local midnight is included
- Empty active products/PO/transaction scenario returning zeros

## Checks to run

Backend:

1. `cd backend`
2. `python manage.py check`
3. `python manage.py makemigrations --check --dry-run`
4. `python manage.py test apps.reports`

If the Oracle test database is unavailable, report the exact infrastructure limitation and do not claim the tests passed.

Frontend:

- No frontend changes are required in Section 5B, so no frontend build/typecheck/lint is required for this section.

## Manual test steps expected after implementation

Postman setup:

1. Login with an Admin and copy the access token.
2. Send `GET http://localhost:8000/api/v1/dashboard/summary?period=30`.
3. Headers:
   - `Authorization: Bearer <access token>`
   - `Accept: application/json`
4. Confirm `200` and the response fields described above.
5. Repeat with `period=7` and `period=90`.
6. Repeat with an invalid value such as `period=14`; confirm `400` with `code=validation_error`.
7. Login with a Storekeeper and repeat `period=30`; confirm `200`.
8. Send the request with no `Authorization`; confirm `401` with `code=not_authenticated`.

SQL Developer verification is not required to create data; if testing against seeded data, confirm the relevant product quantities and PO items do not change after summary calls.
