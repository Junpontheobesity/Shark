# Inventory Stock Services

## Intent

Implement the missing inventory service module so the Section 3B Oracle integration tests can import and exercise receipt, issue, and adjustment workflows.

## Scope and Constraints

- Add `backend/apps/inventory/services.py`, stock-conflict exception handling in `backend/core/exceptions.py`, and focused tests for the exception-to-HTTP mapping.
- Preserve the approved stock ledger, cache, PO, request-key, and service-layer rules in `docs/DESIGN.md`.
- Do not add migrations, models, API endpoints, serial tracking, or sales behavior.
- Every stock change and its ledger row must commit or roll back together.

## Approaches

- **Atomic ORM services with Oracle row locks (recommended):** lock PO and product rows in ascending ID order, validate current database state, then update document, ledger, cache, costs, and PO lifecycle in one transaction. Handle request-key races through the unique constraint and return the committed original document.
- **Read-then-write without locks or mocks/fakes (rejected):** these do not prevent concurrent overselling or demonstrate Oracle transaction behavior.

## Interface

- `receive_stock(*, actor, po, request_key, lines)` accepts `{"po_item": PurchaseOrderItem, "quantity": int}` lines and returns `StockDocument`.
- `issue_stock(*, actor, request_key, reason_code, lines)` accepts `{"product": Product, "quantity": int}` lines and returns `StockDocument`.
- `adjust_stock(*, actor, request_key, note, lines)` accepts `{"product": Product, "counted_quantity": int}` lines and returns `StockDocument`.
- Add `InsufficientStock` and `OverReceipt` errors with public codes `insufficient_stock` and `over_receipt`, mapped to HTTP 409 by the shared exception handler.

## Decisions and Assumptions

- Admins and storekeepers may receive and issue stock; only admins may post adjustments. This follows the role definitions and admin-only purchasing/adjustment rules while keeping warehouse receipt/issue available to storekeepers.
- API endpoints remain responsible for their own explicit permission declarations; no routes are added in this implementation.
- An adjustment whose counted quantity equals current on-hand is rejected as a no-op, since ledger rows cannot have a zero quantity change.
- A request-key integrity conflict is converted to the already-committed document only when that key exists; unrelated integrity errors are re-raised.

## Verification

Run `python manage.py check`, `python manage.py test core.tests.test_api_contract.ExceptionHandlerTests`, then from `backend` run:

```powershell
python manage.py test apps.inventory.tests.test_services
```

The test suite must use the configured Oracle database. The failure-injection test requires temporary trigger creation/removal privileges in the Oracle test schema.
