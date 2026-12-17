# SHARK Section 3D: Issue Stock

## Goal

Implement and verify only `issue_stock` in `backend/apps/inventory/services.py`.
Preserve the existing receive and adjustment behavior and do not implement
adjustment changes.

## Skills and Design Docs Read

- `AGENTS.md`
- `docs/DESIGN.md`, section 3 (`BR-01`, `BR-02`, `BR-04`, `BR-05`,
  `BR-08`, `BR-09`, `BR-11`) and section 5 (stock service flow)
- `backend/apps/inventory/tests/test_services.py`
- Test-driven development and incremental implementation guidance

## Existing Code Inspected

- `backend/apps/inventory/services.py`
- `backend/apps/inventory/models.py`
- `backend/apps/catalog/models.py`
- `backend/core/exceptions.py`
- Inventory service tests

## Decisions and Assumptions

- `issue_stock` keeps the documented service signature.
- Admin and storekeeper actors may issue stock, matching the approved service
  contract.
- Product input may be a Product instance or object identifier.
- Duplicate request keys return the original issue document without creating
  ledger or cached-stock changes.
- Only the existing reason codes `SALE`, `DAMAGED_LOST`,
  `RETURN_TO_SUPPLIER`, and `INTERNAL_USE` are accepted.
- No serial-number behavior or sales model is introduced.

## Files Likely to Change

- Modify `backend/apps/inventory/services.py`
- No model, migration, API, test, or adjustment changes unless an issue test
  exposes a missing existing exception mapping.

## Implementation Requirements

1. Open one `transaction.atomic()` block for issue work.
2. Check the validated request key and existing document first inside the
   transaction, before locks or writes.
3. Validate `reason_code`; the value must be required and belong to
   `StockDocument.ReasonCode`.
4. Normalize issue lines and reject duplicate products, inactive or missing
   products, and quantities that are not positive integers.
5. Lock affected product rows using `select_for_update()` ordered by ascending
   product ID.
6. Recheck idempotency after locking.
7. Verify enough stock for every line before creating a document.
8. Raise `InsufficientStock` with `product_id`, `available`, and `requested`
   details when a requested quantity exceeds stock on hand.
9. Create an `ISS` stock document and negative ledger rows in the same
   transaction.
10. Store `balance_after = quantity_on_hand - quantity` and
    `unit_cost = product.unit_cost` on every issue ledger line.
11. Reduce `Product.quantity_on_hand` with the same transaction; never allow
    a negative balance.
12. On a unique-key race, catch `IntegrityError` after transaction rollback,
    fetch the original document, and return it if present; otherwise re-raise.

## Business Rules

- BR-01: issue ledger rows are immutable and grouped under a stock document.
- BR-02: ledger sum remains the source of truth and the product cache is
  updated together with every ledger write.
- BR-04: issues require a valid reason and positive quantity within on hand.
- BR-05: stock may never become negative.
- BR-08: repeated request keys are idempotent.
- BR-09: affected products are locked in ascending ID order.
- BR-11: issue ledger rows snapshot the product's current unit cost.

## Security Requirements

- `_require_actor` remains the single role check.
- Admin and storekeeper may issue stock.
- No API endpoint or permission code is required for this section.
- Missing or invalid credentials are handled outside the service.

## Acceptance Criteria

- `issue_stock` is atomic and idempotent.
- Sequential and concurrent same-key issue requests return one document.
- Concurrent submissions for the last unit allow exactly one success and one
  `InsufficientStock`.
- Invalid or missing reason codes are rejected.
- Zero and negative quantities are rejected.
- Insufficient stock leaves the product and ledger unchanged.
- Issue documents use the `ISS` prefix.
- Ledger lines are negative, have the resulting `balance_after`, and snapshot
  the current cost.
- Product cached on-hand is reduced consistently.
- `adjust_stock` is unchanged.

## Checks

From `backend`:

```powershell
python manage.py check
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_concurrent_issues_of_last_unit_allow_exactly_one_success
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_same_request_key_reuses_document_sequentially
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_concurrent_same_request_key_returns_one_document
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_issue_rejects_quantity_above_on_hand
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_issue_rejects_zero_and_negative_quantities
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_ledger_lines_store_balance_after_and_cost_snapshot
```

## Manual Test Steps

1. Start local Oracle.
2. From `backend`, run `python manage.py check`.
3. Run the focused issue tests listed above.
4. Confirm exactly one success in the last-unit concurrency test and the
   concurrent same-key test returns the same document.
5. Confirm zero/negative, invalid reason, and insufficient-stock cases create
   no issue document.
6. Confirm the issue ledger line is negative, `balance_after` is correct,
   `unit_cost` is the product cost snapshot, and cached on-hand is reduced.
