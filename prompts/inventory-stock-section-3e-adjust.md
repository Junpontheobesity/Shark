# SHARK Section 3E: Adjust Stock

## Goal

Implement and verify only `adjust_stock` in
`backend/apps/inventory/services.py`. The view may enforce the role later;
this section requires the service to enforce admin-only access itself.

Preserve receive and issue behavior and do not implement API, UI, serial,
sales, reversal, or report changes.

## Skills and Design Docs Read

- `AGENTS.md`
- `.agents/skills/` inventory
- `docs/DESIGN.md`, BR-01, BR-02, BR-05, BR-06, BR-07, BR-08, BR-09,
  section 5 stock service flow, and the five big tests
- `backend/apps/inventory/services.py`
- `backend/apps/inventory/models.py`
- `backend/apps/inventory/tests/test_services.py`
- `backend/apps/catalog/models.py`
- `backend/core/exceptions.py`

## Existing Code Inspected

- Inventory service helpers and `adjust_stock`
- Stock document and ledger models
- Catalog product constraints
- Existing receive and issue service implementations
- Inventory service tests, especially adjustment and rollback cases

## Decisions and Assumptions

- `adjust_stock(*, actor, request_key, note, lines)` keeps its existing
  signature and returns `StockDocument`.
- Counted quantities are nonnegative integers.
- Lines may contain products whose counted quantity equals current
  `quantity_on_hand`; those lines are skipped and produce no ledger row.
- The signed adjustment for a changed line is
  `counted_quantity - locked quantity_on_hand`.
- A resulting balance below zero is rejected. Valid counted quantities make
  this a defensive invariant rather than an input condition.
- Changed lines are processed from the already locked, ascending-ID product
  set.
- Mixed lines are supported: unchanged products are skipped while changed
  products create signed ledger lines.
- If every line has no difference, no stock document or ledger line should be
  written. Because no document exists, `request_key` does not need a replay
  document in that case.
- `StockDocument` uses the existing `ADJ` sequence prefix.
- `request_key` behavior remains idempotent and race-safe.

## Files Likely to Change

- `backend/apps/inventory/services.py`
- Focused adjustment tests in
  `backend/apps/inventory/tests/test_services.py` if a gap is exposed

No model or migration changes are expected.

## Implementation Requirements

1. Use `_require_actor(actor, (User.Role.ADMIN,))`.
2. Validate `request_key` and the mandatory note before writes.
3. Normalize adjustment lines: at least one line, valid product identifiers,
   no duplicates, and counted quantities that are nonnegative integers.
4. Use the existing idempotency flow and open all write work in one
   `transaction.atomic()` block.
5. Recheck for an existing document before and after locking products.
6. Lock all affected active product rows with `_lock_products`, which must
   receive sorted ascending product IDs.
7. Compute each signed difference from the locked current quantity.
8. Skip a line whose difference is zero.
9. Before each write, require `counted_quantity >= 0` and
   `balance_after >= 0`.
10. If there are no changed lines, return without creating a document or
    ledger transaction. Do not return a stock document or reuse an unrelated
    key.
11. Create one `ADJUSTMENT` document with the trimmed note and
    `request_key`.
12. For every changed line, write a nonzero `quantity_change`, the counted
    quantity as `balance_after`, and the product's current `unit_cost`.
13. Update `Product.quantity_on_hand` in the same transaction.
14. Preserve `_run_idempotent` and catch/return the existing document on
    a unique-constraint race.
15. Do not alter receive or issue logic.

## Business Rules

- BR-01: ledger rows are immutable and grouped under a stock document.
- BR-02: cached on-hand and ledger totals remain consistent.
- BR-05: adjustment can never produce negative stock.
- BR-06: adjustment is admin-only and uses counted quantities with a
  mandatory note.
- BR-07: adjustments are the correction mechanism; no reversal or edit code.
- BR-08: request keys are idempotent.
- BR-09: affected products are locked in ascending ID order.

## Security Requirements

- Admin actor only; storekeeper receives `PermissionDenied`.
- Missing or inactive actors receive `PermissionDenied`.
- No view or role change is required in this section.
- Backend remains the authority for note, counted quantity, and active
  product validation.

## Acceptance Criteria

- Admin can adjust stock upward or downward.
- A negative counted quantity raises `ValidationError` and writes nothing.
- A zero difference is skipped without a zero ledger row.
- Mixed adjustment lines skip unchanged products and write only changed
  lines.
- All-zero adjustments leave stock, document count, and ledger unchanged.
- Negative resulting balances are rejected.
- Ledger `quantity_change` is signed:
  positive for count above current, negative for count below current.
- Ledger `balance_after` equals the counted quantity for changed lines.
- Ledger `unit_cost` snapshots the product cost.
- Product cached on-hand equals the counted quantity after the adjustment.
- Sequential and concurrent same-key adjustments return the original document
  and create no duplicate ledger or cache writes.
- Admin-only role enforcement is verified.
- `ADJ-` doc-number prefix is used.
- The ledger-cache invariant holds after adjustment.
- Receive and issue behavior remains passing.
- The five big tests and invariant pass together.

## Checks

From `backend`:

```powershell
python manage.py check
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_adjustment_rejects_negative_counted_quantity
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_adjustment_uses_signed_difference_from_counted_quantity
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_ledger_lines_store_balance_after_and_cost_snapshot
python manage.py test apps.inventory.tests.test_services
```

Run all inventory tests after focused adjustment checks. If the Oracle test
environment is available, run the suite and record any environment-only
deviation.

## Manual Test Steps

1. Start local Oracle and watch the Django terminal.
2. Seed or receive a product to a known on-hand quantity.
3. Call `adjust_stock` as an admin with a counted quantity below on hand.
4. Confirm one `ADJ-` document, one signed negative ledger line, exact
   `balance_after`, and updated cached on-hand.
5. Repeat with a counted quantity above on hand and confirm a positive line.
6. Submit a mixed adjustment containing an unchanged product and a changed
   product; confirm only the changed product creates a ledger line.
7. Submit negative counted quantity and confirm `400`-equivalent
   `ValidationError` with no writes.
8. Submit the same request key twice as admin and confirm one document.
9. Call adjustment as a storekeeper and confirm `403`-equivalent
   `PermissionDenied`.
10. Run SQL in SQL Developer to confirm `quantity_on_hand` equals
    `SUM(stock_transactions.quantity_change)` for adjusted products.
