# SHARK Section 3B: Inventory Service Tests

## Goal

Add Oracle-backed integration tests for the inventory stock services only. Cover concurrency, request-key idempotency, receipt and adjustment rules, ledger/cache consistency, and atomic rollback. Do not implement `apps/inventory/services.py` or change models, migrations, endpoints, or business rules.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - Section 3 business rules, especially BR-01 through BR-11
  - Section 5 service flow
  - Section 11 “The big five tests”
- Available TDD guidance: `test-driven-development`
- The repository `.agents/skills` folder is not present.

## Existing Code Inspected

- `backend/apps/inventory/models.py`
- `backend/apps/inventory/tests/test_models.py`
- `backend/apps/catalog/models.py`
- `backend/apps/purchasing/models.py`
- `backend/apps/purchasing/services.py`
- `backend/apps/purchasing/tests/test_services.py`
- `backend/core/exceptions.py`
- `backend/config/settings/base.py`
- `backend/pytest.ini`

The inventory app has document and ledger models but no stock service module. The project is configured for Oracle and pytest-django. Purchase orders start in `DRAFT`; test fixtures must prepare an eligible ordered PO. The model `Product.quantity_on_hand` is a cached quantity, and `StockTransaction.quantity_change` is the ledger source of truth.

## Decisions and Assumptions

- Use `TransactionTestCase` and real Oracle transactions. Concurrency calls run in separate threads with independent Django connections; no mocks.
- Restrict this section to a new `backend/apps/inventory/tests/test_services.py` test module, with a short interface/exception comment at its top.
- Assume the public service interface is:

  ```python
  receive_stock(
      *, actor: User, po: PurchaseOrder, request_key: str,
      lines: list[{"po_item": PurchaseOrderItem, "quantity": int}],
  ) -> StockDocument

  issue_stock(
      *, actor: User, request_key: str, reason_code: str,
      lines: list[{"product": Product, "quantity": int}],
  ) -> StockDocument

  adjust_stock(
      *, actor: User, request_key: str, note: str,
      lines: list[{"product": Product, "counted_quantity": int}],
  ) -> StockDocument
  ```

- Assume service exceptions expose the design error codes `insufficient_stock` and `over_receipt` (proposed classes `InsufficientStock` and `OverReceipt`). A negative counted quantity is invalid input and should be rejected without changing stock.
- Use an Oracle test-schema trigger to raise a database error on the second ledger insert in the rollback test. This is preferred to mocks because it exercises a genuine mid-transaction database failure; create and drop it only within the test fixture.
- Seed baseline on-hand stock and matching ledger entries as test data, so the invariant is meaningful before and after each scenario.
- Use admin actors in service fixtures. API role permissions and the receipt role matrix are outside this service-test scope.

## Files Likely to Change

- Create: `backend/apps/inventory/tests/test_services.py`
- No service, model, migration, API, or design-document changes.

## Implementation Requirements

1. Cover exactly-one-success behavior for two simultaneous issues of the final unit.
2. Verify same-key sequential retries return the same document without duplicating writes.
3. Verify concurrent same-key submissions both return the same document and create one document only.
4. Reject receipts exceeding the PO line’s outstanding quantity with `over_receipt`.
5. Reject issues that would make stock negative with `insufficient_stock`.
6. Reject zero or negative issue quantities, and reject receipts against `DRAFT`, `RECEIVED`, and `CANCELLED` POs.
7. Reject a negative counted quantity without changing inventory.
8. Verify partial receipt moves an ordered PO to `PARTIALLY_RECEIVED`, and the remaining receipt moves that PO to `RECEIVED`.
9. Verify receipt cost updates the product’s current cost and the receipt ledger line’s cost snapshot.
10. Verify counted-quantity adjustment writes the correct signed quantity change.
11. Verify ledger lines record the expected `balance_after` and cost snapshot.
12. Force a real database failure after the first ledger line; assert the document, all ledger lines, PO counters/status, product cost, and cached quantity all roll back.
13. After each scenario, assert for every scenario product that `quantity_on_hand` equals the sum of its `quantity_change` ledger rows.
14. Do not weaken or skip tests to accommodate a non-Oracle database; these concurrency/integrity tests require Oracle.

## Business and Security Requirements

- Stock-in is only by receipt against an `ORDERED` or `PARTIALLY_RECEIVED` PO; over-receipt is blocked.
- Issues cannot exceed on-hand quantity.
- Adjustments use counted quantity, require a note, and cannot produce negative stock.
- The stock ledger is immutable and is the source of truth; the cached product quantity changes in the same transaction.
- A repeated request key returns the original document.
- Preserve the service/API separation. Do not add role or endpoint behavior in this test-only section.

## Acceptance Criteria

- The new test module imports the assumed `receive_stock`, `issue_stock`, and `adjust_stock` service functions and documents the assumed interface and exception classes in a short leading comment.
- All listed behaviors have focused tests using real Oracle-backed models.
- Both concurrency tests use separate threads and database connections.
- No production service code, schema, migration, or endpoint is added or changed.
- The focused test command is:

  ```powershell
  cd backend
  python manage.py test apps.inventory.tests.test_services
  ```

  Before service implementation, failure due to missing service imports is expected. After the services are implemented separately, the tests must run against Oracle and pass.

## Manual Test Steps

1. Start the local Oracle instance and ensure the test user can create/drop a trigger in the test schema.
2. From `backend`, run `python manage.py test apps.inventory.tests.test_services`.
3. Confirm concurrency tests use independent database connections, all cases assert the ledger/cache invariant, and the test trigger is removed after the rollback test.
4. Watch the Django/test-runner output for Oracle errors; do not run these tests against SQLite.
