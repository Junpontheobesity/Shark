# Inventory Stock Services Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement receipt, issue, and counted-adjustment services so the Oracle service suite can run.

**Architecture:** Keep stock mutations in `apps/inventory/services.py`, use Oracle-compatible ORM row locks and one atomic transaction per request, and map stock conflicts through the existing `core.exceptions` handler. The approved service tests are the behavior contract.

**Tech Stack:** Django ORM, Django REST Framework exceptions, Oracle, pytest-django/Django test runner.

**Spec:** `docs/superpowers/specs/2026-12-15-inventory-stock-services-design.md`; detailed requirements in `prompts/inventory-stock-section-3b-services.md`.

## Global Constraints

- `stock_transactions` is the ledger source of truth; `products.quantity_on_hand` must equal the ledger sum.
- Every stock change and its ledger row succeed or roll back together.
- Use `transaction.atomic()` and lock affected product rows in ascending ID order; lock PO and receipt-line rows on receipt.
- Request-key retries return the original result, including concurrent duplicates.
- Receipt quantity cannot exceed `quantity_ordered - quantity_received`.
- Issue quantities must be positive and cannot exceed available stock.
- Adjustment input is a counted quantity; adjustments require an admin actor and a note.
- Do not add schema objects, migrations, endpoints, serial handling, or sales behavior.

## Review Focus

- Concurrent duplicate keys can race on a unique constraint: return the committed original only after leaving the failed atomic block; re-raise unrelated integrity errors.
- Oracle `select_for_update` does not support every joined query shape: lock through simple ordered queries without `DISTINCT` or aggregation.
- A partial receipt must update line counters and derive PO status from all lines, not only submitted lines.
- Every ledger line must capture the resulting balance and transaction-time cost; cached quantity and receipt cost must roll back with a later line failure.
- A zero-difference adjustment cannot insert a zero ledger row; reject it before creating a document.

---

### Task 1: Add Stock Conflict Exceptions

**Files:**
- Modify: `backend/core/exceptions.py`
- Modify: `backend/core/tests/test_api_contract.py`

**Interfaces:**
- Produces `InsufficientStock` (`default_code == "insufficient_stock"`) and `OverReceipt` (`default_code == "over_receipt"`), each mapped to HTTP 409.

- [ ] **Step 1: Add handler tests for the two stock conflicts.**

Add `ExceptionHandlerTests` cases that assert status 409 and the exact code for each exception.

- [ ] **Step 2: Run the focused exception tests and observe the missing-class failure.**

Run from `backend`:

```powershell
python manage.py test core.tests.test_api_contract.ExceptionHandlerTests
```

Expected: FAIL because the stock conflict exceptions and mappings are absent.

- [ ] **Step 3: Implement the two `APIException` classes and handler mappings.**

Preserve all existing exception mappings and the shared `{code, message, details}` response shape.

- [ ] **Step 4: Re-run the focused exception tests.**

Expected: PASS.

### Task 2: Implement Inventory Stock Services

**Files:**
- Create: `backend/apps/inventory/services.py`
- Test: `backend/apps/inventory/tests/test_services.py`

**Interfaces:**
- Consumes the exact signatures and payload shapes documented in the test module’s leading comment.
- Produces `receive_stock`, `issue_stock`, and `adjust_stock`, each returning `StockDocument`.

- [ ] **Step 1: Add the shared validation, lock, request-key, and transaction helpers.**

Keep ORM queries simple for Oracle. Resolve duplicate request-key races after atomic rollback; do not convert unrelated `IntegrityError`s.

- [ ] **Step 2: Implement `issue_stock` and verify its tests.**

Cover last-unit contention, request-key replay, positive quantity/reason validation, stock shortage, signed ledger quantity, `balance_after`, and cost snapshot.

Run: `python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_concurrent_issues_of_last_unit_allow_exactly_one_success apps.inventory.tests.test_services.InventoryServiceTests.test_same_request_key_reuses_document_sequentially apps.inventory.tests.test_services.InventoryServiceTests.test_concurrent_same_request_key_returns_one_document apps.inventory.tests.test_services.InventoryServiceTests.test_issue_rejects_quantity_above_on_hand apps.inventory.tests.test_services.InventoryServiceTests.test_issue_rejects_zero_and_negative_quantities`

- [ ] **Step 3: Implement `receive_stock` and verify receipt tests.**

Lock the PO, all PO lines, then affected products in ascending ID order. Validate allowed states and outstanding quantity, write receipt cost snapshots, update product cost/on-hand and received counters, then derive PO status.

Run: `python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_rejects_quantity_above_po_outstanding apps.inventory.tests.test_services.InventoryServiceTests.test_partial_receipt_updates_po_status apps.inventory.tests.test_services.InventoryServiceTests.test_full_receipt_updates_po_status apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_rejects_draft_received_and_cancelled_purchase_orders apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_updates_current_cost_and_snapshots_cost apps.inventory.tests.test_services.InventoryServiceTests.test_service_failure_after_first_ledger_line_rolls_back_everything`

- [ ] **Step 4: Implement `adjust_stock` and verify adjustment tests.**

Require an admin actor and a note, validate nonnegative counted quantities, compute signed differences from locked on-hand values, reject no-op lines, and write nonzero ledger rows.

Run: `python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_adjustment_rejects_negative_counted_quantity apps.inventory.tests.test_services.InventoryServiceTests.test_adjustment_uses_signed_difference_from_counted_quantity apps.inventory.tests.test_services.InventoryServiceTests.test_ledger_lines_store_balance_after_and_cost_snapshot`

- [ ] **Step 5: Run all required checks.**

Run from `backend`:

```powershell
python manage.py check
python manage.py test core.tests.test_api_contract.ExceptionHandlerTests
python manage.py test apps.inventory.tests.test_services
```

Expected: system checks and all focused tests pass against Oracle. Do not substitute SQLite for concurrency or rollback verification.
