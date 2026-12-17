# SHARK Section 3C: Receive Stock

## Goal

Implement and verify only `receive_stock` in `backend/apps/inventory/services.py`, following `docs/DESIGN.md` section 5. Preserve the existing issue and adjustment services.

## Skills and Design Docs Read

- `AGENTS.md`
- `docs/DESIGN.md`, sections 3 (BR-01 through BR-11) and 5 (service flow)
- `backend/apps/inventory/tests/test_services.py` (3B service tests)
- Test-driven development guidance

## Existing Code Inspected

- `backend/apps/inventory/services.py`
- `backend/apps/inventory/models.py`
- `backend/apps/purchasing/models.py` and `backend/apps/purchasing/services.py`
- `backend/apps/inventory/tests/test_services.py`
- `backend/core/exceptions.py` and `backend/core/tests/test_api_contract.py`

The receive implementation and `OverReceipt` exception already exist in uncommitted workspace changes. The implementation currently performs an idempotency lookup outside its transaction and locks PO lines before products.

## Decisions and Assumptions

- Treat the explicit request as approval to execute the narrow receive-only change.
- Preserve the parent PO lock for lifecycle serialization; lock product rows by ascending ID before locking PO line rows by ascending ID.
- Keep document number generation server-side through the existing `StockDocument.save()` sequence behavior, which assigns the `RCV` prefix to receipts.
- Do not modify models, migrations, APIs, issue/adjust behavior, or unrelated existing work.

## Files Likely to Change

- Modify `backend/apps/inventory/services.py`
- Modify `backend/apps/inventory/tests/test_services.py` for receipt idempotency/document-number regression coverage, if needed
- No exception changes are expected because `OverReceipt` and its HTTP 409 mapping already exist.

## Implementation Requirements

1. Use one `transaction.atomic()` block for receipt work; check `request_key` first inside it and return an existing document.
2. Lock the PO for lifecycle serialization, then affected products and PO lines with simple `select_for_update()` queries ordered by ascending ID.
3. Check PO state (`ORDERED` or `PARTIALLY_RECEIVED`), line ownership, positive quantities, and outstanding quantities. Raise `OverReceipt` when a request exceeds the outstanding amount.
4. On a unique-key race, let the failed atomic block roll back, fetch and return the original document if present, otherwise re-raise the integrity error.
5. Write an RCV document and receipt ledger entries with resulting `balance_after` and the PO line's `unit_cost`; update product on-hand/current cost, received quantities, and derived PO status in the same transaction.

## Business Rules and Security

- Applicable: BR-01, BR-02, BR-03, BR-05, BR-08, BR-09, BR-10, and BR-11.
- BR-04 (issue), BR-06 (adjustment), and BR-07 (correction policy) are outside this receive-only change.
- Admins and storekeepers may receive stock per the 3B service-test contract; do not add API permissions or endpoints.
- No stock change may commit without its ledger row; do not add serial-number behavior or schema changes.

## Acceptance Criteria

- Receipt idempotency lookup is first within a single atomic transaction; duplicate-key races return the original document after rollback.
- Product and PO-item locks are individually ordered by ascending ID.
- Only eligible PO states and quantities within outstanding are accepted.
- Receipt document number has the server-generated `RCV` prefix.
- Ledger snapshots, product quantity/cost, PO received quantities/status, and rollback behavior satisfy the receipt tests.
- Issue and adjustment implementations remain unchanged.

## Checks

From `backend`:

```powershell
python manage.py check
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_rejects_quantity_above_po_outstanding apps.inventory.tests.test_services.InventoryServiceTests.test_partial_receipt_updates_po_status apps.inventory.tests.test_services.InventoryServiceTests.test_full_receipt_updates_po_status apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_rejects_draft_received_and_cancelled_purchase_orders apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_updates_current_cost_and_snapshots_cost apps.inventory.tests.test_services.InventoryServiceTests.test_service_failure_after_first_ledger_line_rolls_back_everything
```

Run both receipt idempotency cases with the same test runner. Tests must use the configured Oracle database.

## Manual Test Steps

1. Start local Oracle and confirm the test schema is available.
2. From `backend`, run the focused receipt tests above.
3. Confirm the test output includes receipt status, cost/balance snapshots, sequential and concurrent idempotency, over-receipt, and rollback coverage, with no Oracle errors.
4. Watch the Django test-runner output for errors.
