# Inventory Service Tests: Section 3B Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Oracle-backed integration tests for the inventory service behaviors in Section 3B without implementing any service code.

**Architecture:** Keep all coverage in `backend/apps/inventory/tests/test_services.py`. Use `TransactionTestCase`, real Oracle transactions, and independently opened connections in worker threads; seed ledger-consistent fixtures and assert the cache/ledger invariant after every scenario.

**Tech Stack:** Django, pytest-django conventions, Django ORM, Oracle, Python threading.

**Spec:** `docs/superpowers/specs/2026-12-15-inventory-stock-section-3b-tests-design.md`; implementation requirements in `prompts/inventory-stock-section-3b-tests.md`.

## Global Constraints

- Oracle is the source of truth; do not use SQLite for concurrency or transaction tests.
- All stock writes remain in inventory services; this task adds tests only.
- Current stock equals the sum of ledger `quantity_change`; the cached product field is updated in the same transaction.
- Use `select_for_update` semantics as exercised by real Oracle transactions; do not mock service or database behavior.
- A repeated `request_key` returns the original result and creates no additional document or ledger rows.
- Reject issues above available stock and receipts above PO-line outstanding quantity.
- Issue quantities must be positive; receipt is allowed only for `ORDERED` and `PARTIALLY_RECEIVED` POs.
- PO receiving accepts `ORDERED` and `PARTIALLY_RECEIVED` and updates those statuses to `PARTIALLY_RECEIVED` and `RECEIVED`.
- An adjustment is expressed as a counted quantity and a required note; ledger change is the signed difference.

## Review Focus

- A thread reuses the main test connection instead of opening its own: ensure both workers close old connections before service calls and close connections in `finally`.
- A concurrency barrier only synchronizes function entry, not query order: assert final outcomes and persisted state, not timing or lock acquisition sequence.
- A supposedly sequential idempotency test verifies only returned IDs: assert exactly one document and its ledger rows exist.
- Rollback failure happens before any write: install a temporary Oracle trigger that fails the second product’s ledger insert and verify all affected state is unchanged.
- Test fixtures start with a cache/ledger mismatch: seed a matching opening ledger row and assert the invariant before and after each scenario.

---

### Task 1: Add Oracle Inventory Service Integration Tests

**Files:**
- Create: `backend/apps/inventory/tests/test_services.py`

**Interfaces:**
- Consumes:
  - `receive_stock(*, actor: User, po: PurchaseOrder, request_key: str, lines: list[dict]) -> StockDocument`
  - Receipt line: `{"po_item": PurchaseOrderItem, "quantity": int}`
  - `issue_stock(*, actor: User, request_key: str, reason_code: str, lines: list[dict]) -> StockDocument`
  - Issue line: `{"product": Product, "quantity": int}`
  - `adjust_stock(*, actor: User, request_key: str, note: str, lines: list[dict]) -> StockDocument`
  - Adjustment line: `{"product": Product, "counted_quantity": int}`
  - `core.exceptions.InsufficientStock` (`default_code == "insufficient_stock"`)
  - `core.exceptions.OverReceipt` (`default_code == "over_receipt"`)
- Produces: One test-only service contract and regression suite. The comment at the top of the test module documents the assumed signatures and exceptions.

- [ ] **Step 1: Add transaction-capable test fixtures and the invariant assertion.**

Create admin, category, products, supplier, ordered PO and lines as required. Provide helpers to seed on-hand stock with a matching receipt document/ledger row and to assert each tested product’s cached quantity equals its ledger sum.

- [ ] **Step 2: Add tests for concurrent and repeated request behavior.**

Add these tests:

- `test_concurrent_issues_of_last_unit_allow_exactly_one_success`: two threads use separate connections and a barrier; assert one returned document, one `InsufficientStock`, one new issue document, and zero remaining stock.
- `test_same_request_key_reuses_document_sequentially`: call the same service twice with identical inputs and key; assert both returned IDs match, one document and its lines exist.
- `test_concurrent_same_request_key_returns_one_document`: two threads submit identical inputs and key; assert both returned IDs match and only one document/line set exists.

- [ ] **Step 3: Add tests for receipt, issue, and adjustment rules.**

Add these tests:

- `test_receipt_rejects_quantity_above_po_outstanding`: assert `OverReceipt`, unchanged received quantity, and no stock writes.
- `test_receipt_rejects_draft_received_and_cancelled_purchase_orders`: assert invalid receipt status is rejected for each state, with no writes.
- `test_issue_rejects_quantity_above_on_hand`: assert `InsufficientStock` and unchanged stock.
- `test_issue_rejects_zero_and_negative_quantities`: assert DRF `ValidationError` and no writes for both inputs.
- `test_adjustment_rejects_negative_counted_quantity`: assert DRF `ValidationError` and unchanged stock.
- `test_partial_receipt_updates_po_status`: receive less than the outstanding amount; assert `PARTIALLY_RECEIVED` and the correct received count.
- `test_full_receipt_updates_po_status`: first partially receive an ordered PO, then receive the remainder; assert transition to `RECEIVED` and the correct received count.
- `test_receipt_updates_current_cost_and_snapshots_cost`: assert current `Product.unit_cost` and receipt `StockTransaction.unit_cost` equal the PO line cost.
- `test_adjustment_uses_signed_difference_from_counted_quantity`: seed five units, count three, and assert one ledger change of `-2` and a balance of three.
- `test_ledger_lines_store_balance_after_and_cost_snapshot`: assert the issued/adjusted lines use the expected resulting balance and product cost snapshot.

- [ ] **Step 4: Add a real mid-transaction failure and rollback test.**

Add `test_service_failure_after_first_ledger_line_rolls_back_everything`. Create a temporary Oracle trigger that raises on the second product’s stock-transaction insert after the first line has been written. Assert no new stock document or ledger line remains and every affected product cache/cost and PO quantity/status matches its pre-call value. Drop the trigger in `finally`.

- [ ] **Step 5: Assert the ledger/cache invariant in every scenario.**

Call the invariant helper after each successful operation and after each expected failure, including worker-thread scenarios.

- [ ] **Step 6: Run the focused test module against Oracle.**

Run from `backend`:

```powershell
python manage.py test apps.inventory.tests.test_services
```

Before the separate service implementation exists, the expected initial result is failure at import because `apps.inventory.services` and the proposed stock exceptions do not yet exist. Do not add service or exception code in this task.
