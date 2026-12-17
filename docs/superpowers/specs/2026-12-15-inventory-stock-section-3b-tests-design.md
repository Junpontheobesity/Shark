# Inventory Service Tests: Section 3B

## Intent

Add integration tests that pin down inventory stock-service correctness before those services are implemented. The goal is confidence in real Oracle locking, idempotency, transactional rollback, and the ledger/cache invariant.

## Scope and Constraints

- Add only `backend/apps/inventory/tests/test_services.py` after approval.
- Do not add service code, schema changes, migrations, or API behavior.
- Use Oracle `TransactionTestCase`, real transactions, and separate thread connections for concurrency; do not mock service or database behavior.
- Every scenario checks that cached on-hand equals the stock-ledger sum.

## Approaches

- **Oracle integration tests (recommended):** transaction-capable tests and threaded independent connections exercise the actual database semantics that matter for stock locking. Use a temporary Oracle trigger to produce a real failure after an earlier ledger insert and verify rollback.
- **Mocks or SQLite tests (rejected):** easier to run locally, but cannot demonstrate Oracle row-lock behavior or actual database transaction rollback under the stated requirements.

The request explicitly selects Oracle-backed concurrency testing, so the first approach is the only one that meets the task. The trigger-based failure case assumes the Oracle test schema permits temporary trigger creation and removal.

## Assumed Interface

`receive_stock(*, actor, po, request_key, lines)` accepts PO-item/quantity lines; `issue_stock(*, actor, request_key, reason_code, lines)` accepts product/quantity lines; `adjust_stock(*, actor, request_key, note, lines)` accepts product/counted-quantity lines. Each returns a `StockDocument`. `InsufficientStock` and `OverReceipt` are the assumed named exceptions corresponding to the design’s `insufficient_stock` and `over_receipt` error codes. Negative counted quantity is treated as invalid input.

## Test Coverage

Test simultaneous last-unit issues, sequential and concurrent request-key replay, over-receipt, invalid issue quantities, issue and adjustment nonnegative-stock protection, eligible and ineligible PO receipt states, partial/full receipt lifecycle, receipt cost update and snapshot, counted adjustment sign, ledger balance/cost snapshots, and rollback after a real mid-transaction database failure.

## Remaining Builder Calls

The exact concrete exception class names and whether the Oracle test schema allows trigger DDL remain assumptions to review before test implementation.
