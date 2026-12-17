# SHARK Section 3B: Inventory Stock Services

## Goal

Implement the missing `apps.inventory.services` module so the approved Oracle service tests can execute. Add `receive_stock`, `issue_stock`, and `adjust_stock`, plus the custom stock-conflict errors needed by those services. Do not change the tests, models, migrations, or add API endpoints.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - Section 3 business rules BR-01 through BR-11
  - Section 5 backend service flow
  - Section 11 “The big five tests”
- Existing test contract: `backend/apps/inventory/tests/test_services.py`
- Supporting guidance: `test-driven-development`, `systematic-debugging`, and `incremental-implementation`

## Existing Code Inspected

- `backend/apps/inventory/models.py`
- `backend/apps/inventory/tests/test_models.py`
- `backend/apps/catalog/models.py`
- `backend/apps/purchasing/models.py`
- `backend/apps/purchasing/services.py`
- `backend/core/exceptions.py`
- `backend/config/settings/base.py`

The inventory models and migrations exist, but `backend/apps/inventory/services.py` does not. The test module currently fails at its service import, before connecting to Oracle.

## Decisions and Assumptions

- Service signatures and line payloads are fixed by the comment at the top of `backend/apps/inventory/tests/test_services.py`.
- Admins and storekeepers may receive and issue stock; adjustments are admin-only. There are no API endpoints in scope.
- An adjustment with no quantity difference is a validation error, because ledger transaction quantity changes cannot be zero.
- The service validates current-state rules itself; serializers/API views remain out of scope.
- A duplicate request-key `IntegrityError` is handled only after the atomic block has rolled back, and only when a document for that key can be fetched. Otherwise re-raise the original error.
- Preserve the test-only trigger rollback scenario; do not mock service or database operations.

## Files Likely to Change

- Create: `backend/apps/inventory/services.py`
- Modify: `backend/core/exceptions.py`
- Modify: `backend/core/tests/test_api_contract.py` for the two new error mappings.
- No models, migrations, routes, or approved design docs should change.

## Implementation Requirements

1. Make each public service atomic; all document, transaction, cached quantity, cost, PO-line count, and PO-status writes are in the same transaction.
2. Check `request_key` before work. Lock affected PO/line/product rows with simple Oracle-compatible `select_for_update` queries ordered by ascending ID. Recheck idempotency after locking; recover unique-key races by reading the original document outside the failed transaction.
3. `receive_stock` accepts only `ORDERED` or `PARTIALLY_RECEIVED` POs, rejects nonpositive quantities and over-receipts, writes positive receipt rows with PO-item cost snapshots, updates product cost/on-hand and received quantities, and derives `PARTIALLY_RECEIVED` versus `RECEIVED`.
4. `issue_stock` requires a valid reason and positive quantities; it rejects stock shortages with `InsufficientStock`, writes negative ledger quantities with current cost snapshots and resulting balances, and updates cached on-hand.
5. `adjust_stock` requires an admin actor, nonempty note and positive/nonnegative counted quantities; it computes `counted_quantity - quantity_on_hand`, rejects negative counts, writes signed nonzero ledger rows, and updates cached on-hand.
6. Raise `InsufficientStock` with code `insufficient_stock` and `OverReceipt` with code `over_receipt`, both HTTP 409. Register both in the shared exception handler without changing other error mappings.
7. Preserve existing database constraints as defense-in-depth; do not add tables or columns.

## Business and Security Requirements

- The ledger is the source of truth; `Product.quantity_on_hand` always equals the sum of ledger `quantity_change`.
- No stock may go negative. Every ledger row has a nonzero signed change, nonnegative `balance_after`, and a cost snapshot.
- Receipt costs come from the PO line and become the product’s current cost.
- Issues require a reason code and cannot exceed available stock.
- Adjustments use a counted quantity and a note; only admins may post them.
- Request-key retries return the original document without new writes.
- No sales documents, serial-number behavior, reversals, or updates/deletes of posted records.

## Acceptance Criteria

- `apps.inventory.services` exports all three functions with the documented signatures.
- Stock exceptions use the exact design codes and HTTP 409 mapping.
- The 14 tests in `apps.inventory.tests.test_services` pass against Oracle, including threaded concurrency and trigger-induced rollback.
- `python manage.py check` passes.
- No migration or endpoint is introduced.

## Checks

From `backend`:

```powershell
python manage.py check
python manage.py test core.tests.test_api_contract.ExceptionHandlerTests
python manage.py test apps.inventory.tests.test_services
```

After the focused tests pass, run the existing backend test suite if the configured Oracle test database is available.

## Manual Test Steps

1. Ensure local Oracle is running and the test user can create/drop a temporary trigger in the test schema.
2. From `backend`, run `python manage.py check`.
3. Run `python manage.py test apps.inventory.tests.test_services`; confirm the concurrency, idempotency, PO lifecycle, ledger/cache, and rollback cases pass.
4. Watch test-runner output for Oracle errors. The test command must use Oracle, not SQLite.
