# SHARK Section 3F: Stock API

## Goal

Add serializers, thin views, and URL routes for stock receipts, issues,
adjustments, documents, ledger transactions, and product history. The stock
write views must validate input and call the existing services; they must
never write stock tables directly.

Implement only this section. Do not change stock services, models, migrations,
frontend code, or adjacent features.

## Skills and Design Docs Read

- `AGENTS.md`
- `.agents/skills/` was checked but is not present in this workspace.
- User-provided `using-superpowers` and `brainstorming` skill instructions
- `docs/DESIGN.md`, section 5: stock endpoints, role matrix, validation, and
  error contracts
- `docs/superpowers/specs/2026-12-16-inventory-stock-api-section-3f-design.md`

## Existing Code Inspected

- `backend/apps/inventory/services.py`, `models.py`, and existing service/model
  tests
- `backend/apps/catalog/serializers.py`, `views.py`, and `urls.py`
- `backend/apps/purchasing/serializers.py`, `views.py`, and `urls.py`
- `backend/apps/accounts/tests/test_permission_matrix.py`
- `backend/core/permissions.py`, `exceptions.py`, `pagination.py`, and
  `config/urls.py`

The current worktree already contains stock services and exception handling
as user changes. Preserve them; do not revert or rewrite those changes.
`InsufficientStock` and `OverReceipt` already map to HTTP 409 in the
centralized error handler.

## Decisions and Assumptions

- Use explicit DRF views with explicit allowed HTTP methods; no CRUD
  ViewSet for posted stock.
- Use the current service signatures:
  - receipt: `po`, `request_key`, and `lines` with `po_item` and `quantity`
  - issue: `request_key`, `reason_code`, and `lines` with `product` and
    `quantity`
  - adjustment: `request_key`, `note`, and `lines` with `product` and
    `counted_quantity`
- Return HTTP 201 and the service-returned document for each POST, including
  same-key replays, preserving the original result.
- List documents as paginated headers; detail includes nested ledger lines.
- Transaction filter query parameters are `product`, `type`, `date_from`,
  `date_to`, and `user`; product and user are IDs and date bounds are
  inclusive. Invalid filters return the standard 400 error.
- Read endpoints return existing persisted fields only. Product history is
  the product's stock transaction ledger, not change history.
- Follow established trailing slashes and pagination.

## Files Likely to Change

- `backend/apps/inventory/serializers.py` (new)
- `backend/apps/inventory/views.py` (new)
- `backend/apps/inventory/urls.py` (new)
- `backend/config/urls.py`
- `backend/apps/inventory/tests/test_api.py` (new)
- `backend/apps/accounts/tests/test_permission_matrix.py`

No model, migration, service, or database design changes are expected.

## Implementation Requirements

1. Add request serializers for all three POST bodies, including nested line
   validation, required service-specific fields, and rejection of unknown
   fields consistent with existing serializers.
2. Add read serializers for stock document headers, document details with
   nested ledger lines, and ledger transaction rows.
3. Implement:
   - `POST /api/v1/stock/receipts/`
   - `POST /api/v1/stock/issues/`
   - `POST /api/v1/stock/adjustments/`
   - `GET /api/v1/stock/documents/` and
     `GET /api/v1/stock/documents/{id}/`
   - `GET /api/v1/stock/transactions/`
   - `GET /api/v1/products/{id}/history/`
4. Receipt and issue are allowed to admin and storekeeper. Adjustment is
   admin-only. All read endpoints allow both roles. Every endpoint requires
   an active authenticated user.
5. POST views validate with serializers, call only the corresponding
   `receive_stock`, `issue_stock`, or `adjust_stock` service, and serialize
   its returned document. Do not write, update, or delete stock tables in a
   view.
6. Document listing is paginated and returns document headers. Detail returns
   the same header plus nested transactions. Transaction listing supports
   filters `product`, `type`, `date_from`, `date_to`, and `user`; date bounds
   include the full corresponding dates. Product history filters the same
   ledger to the selected product.
7. Map missing document/product resources to the established 404 envelope.
   Let the central exception handler map validation, permissions,
   insufficient stock, and over-receipt without hand-built response
   envelopes.
8. No PUT, PATCH, or DELETE endpoint may exist for stock documents or
   transactions. Confirm unsupported methods return 405.
9. Extend the permission-matrix test to cover the stock role matrix and read
   access for both roles.

## Business Rules

- Stock in remains purchase-order-based; a receipt must name its PO and
  `po_item` lines, and over-receipt remains blocked by the service.
- Storekeepers may receive and issue stock, but may not adjust stock.
- Adjustments remain admin-only.
- Every stock mutation and ledger row remains in the existing service's
  atomic transaction.
- Posted documents and ledger rows are immutable; no update, delete, reversal,
  or direct view writes.
- `stock_transactions` remains the only stock audit/history source.

## Security Requirements

- All stock routes require JWT authentication and an active user.
- Receipt/issue: admin or storekeeper.
- Adjustment: admin only; storekeeper receives 403 with
  `permission_denied`.
- Document, transaction, and product-history reads: admin or storekeeper.
- Missing/invalid credentials return 401; role denial returns 403; serializer
  or invalid-filter errors return 400; every error uses `code`, `message`,
  and `details`.
- `insufficient_stock` and `over_receipt` return 409 with the same error
  envelope.
- Views never bypass services to write stock data.

## Acceptance Criteria

- Each of the seven routes works on its happy path with the expected response
  fields and status.
- Both roles may receive, issue, and read history; only admin may adjust.
- Missing authentication, wrong role, invalid input/filter, missing detail
  resource, insufficient stock, and over-receipt return the expected status
  and shared error shape.
- Repeating each stock POST with the same `request_key` returns the original
  document result and creates no duplicate document or ledger lines.
- Transaction filters correctly scope by product, document type, date range,
  and creator.
- No stock document/transaction update or delete endpoint exists.
- Existing service and API permission-matrix tests continue to pass.

## Checks

From `backend`:

```powershell
python manage.py check
python manage.py test apps.inventory.tests.test_api apps.accounts.tests.test_permission_matrix
```

The endpoint tests require the configured Oracle test database. If available,
also run:

```powershell
python manage.py test apps.inventory.tests
```

## Manual Test Steps

Use a valid JWT access token for either admin or storekeeper. Replace
`<api>` with the configured API origin and IDs with existing fixture records.

1. As admin, `POST <api>/api/v1/stock/receipts/` with
   `Authorization: Bearer <access token>` and JSON:
   `{"po": <po_id>, "request_key": "receipt-3f-001", "lines": [{"po_item": <po_item_id>, "quantity": 1}]}`
   Expect `201`, a receipt document, and nested receipt lines on a detail GET.
2. As storekeeper, repeat with a fresh valid PO and request key. Expect `201`.
   Repeat the exact request with that same key; expect the same document result
   and no duplicate ledger line.
3. As admin or storekeeper, `POST <api>/api/v1/stock/issues/` with
   `{"request_key": "issue-3f-001", "reason_code": "INTERNAL_USE", "lines": [{"product": <product_id>, "quantity": 1}]}`
   Expect `201`. Repeat with the same key and expect the original result.
4. As admin, `POST <api>/api/v1/stock/adjustments/` with
   `{"request_key": "adjust-3f-001", "note": "Cycle count", "lines": [{"product": <product_id>, "counted_quantity": <counted_quantity>}]}`
   Expect `201`. As storekeeper, submit a valid adjustment and expect `403`
   with `permission_denied`.
5. As both roles, `GET <api>/api/v1/stock/documents/`, then
   `GET <api>/api/v1/stock/documents/<document_id>/`; expect paginated headers
   and detail with nested ledger lines, respectively.
6. As both roles, `GET <api>/api/v1/stock/transactions/?product=<product_id>&type=ISSUE&date_from=2026-01-01&date_to=2026-12-31&user=<user_id>`;
   expect only matching ledger rows. `GET
   <api>/api/v1/products/<product_id>/history/` returns that product's ledger.
7. Submit an issue above available stock and a receipt above PO outstanding;
   expect `409` with `insufficient_stock` and `over_receipt`. Submit invalid
   fields/filter values; expect `400`, each with `code`, `message`, and
   `details`.
8. Attempt `PUT`, `PATCH`, and `DELETE` on a document and transaction URL;
   expect `405`. Confirm missing/invalid credentials return `401`.
9. Watch the Django dev-server terminal for errors.
