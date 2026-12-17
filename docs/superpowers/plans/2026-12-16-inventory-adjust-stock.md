# Inventory Adjust Stock Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Complete `adjust_stock` as an atomic, idempotent, admin-only counted-stock correction that skips unchanged products and never creates negative stock.

**Architecture:** The change stays in the inventory service layer. Adjustment tests add focused coverage around zero differences, mixed lines, admin roles, and idempotency before the implementation is corrected.

**Tech Stack:** Python, Django, Django REST Framework, Oracle, pytest-django/Django test runner.

**Spec:** `prompts/inventory-stock-section-3e-adjust.md`

## Global Constraints

- Admin-only adjustment service; storekeepers receive `PermissionDenied`.
- Counted quantity is a nonnegative integer.
- Adjustment ledger changes are signed differences; zero differences create no ledger row.
- The stock document, ledger, cache, locks, request-key replay, and race handling stay atomic.
- A document is not created when every counted quantity matches current stock.
- No receive, issue, model, migration, API, or UI behavior may change.
- The ledger-cache invariant must hold after every scenario.

## Review Focus

- Mixed lines with unchanged and changed products must not create a zero ledger row.
- All-zero counted quantities must leave document and ledger counts unchanged.
- Concurrent same-key adjustments must return one document and not duplicate writes.
- Storekeeper and inactive actors must receive `PermissionDenied`.
- Negative or corrupt resulting balances must be rejected before cache or ledger writes.
  Test by the existing negative-count test and the defensive balance check implementation.

---

### Task 1: Add Adjustment Edge Tests

**Files:**
- Modify: `backend/apps/inventory/tests/test_services.py`

**Interfaces:**
- Consumes: existing `adjust_stock`, `seed_stock`, `assert_stock_invariant`, and
  `run_concurrently` test helpers.
- Produces: focused tests proving unchanged lines are skipped and all-zero
  adjustments are no-op submissions.

- [ ] **Step 1: Add a mixed-line test**

Name the test `test_adjustment_skips_zero_difference_lines`.

Seed two products to quantities 5 and 3. Submit counted quantities 5 and 2.
Assert one document, only one adjustment ledger line, the first product has
no ledger line for this document, the changed line has `quantity_change=-1`,
`balance_after=2`, and the invariant holds for both products.

- [ ] **Step 2: Add an all-zero test**

Name the test `test_adjustment_with_only_zero_differences_creates_nothing`.

Seed one product to 5. Record document and ledger counts. Call adjustment with
counted quantity 5. Assert no new document or ledger row and unchanged stock.

- [ ] **Step 3: Add an admin-role test**

Name the test `test_adjustment_rejects_storekeeper`.

Create a storekeeper user, seed stock, and assert `PermissionDenied` from
`adjust_stock` with no document or ledger change.

- [ ] **Step 4: Run the focused tests before implementation**

Run:

```powershell
cd D:\Project\Shark\backend
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_adjustment_skips_zero_difference_lines apps.inventory.tests.test_services.InventoryServiceTests.test_adjustment_with_only_zero_differences_creates_nothing apps.inventory.tests.test_services.InventoryServiceTests.test_adjustment_rejects_storekeeper
```

Expected: one or more new tests fail against the current implementation.

### Task 2: Correct `adjust_stock`

**Files:**
- Modify: `backend/apps/inventory/services.py`

**Interfaces:**
- Consumes: `_require_actor`, `_require_request_key`, `_adjustment_lines`,
  `_lock_products`, `_find_request_document`, `_run_idempotent`.
- Produces: `adjust_stock(*, actor: User, request_key: str, note: str,
  lines: list[dict]) -> StockDocument`.

- [ ] **Step 1: Build changed lines only**

Inside `_run_idempotent`'s `write` callback, lock products, recheck
idempotency, and compute `(product, counted_quantity, quantity_change)`.
Skip `quantity_change == 0`.

- [ ] **Step 2: Guard every resulting balance**

For each changed line, if `counted_quantity < 0` or `counted_quantity` is
the resulting negative balance, raise `ValidationError` before document or
ledger creation. Counted quantity validation already rejects negative input,
but retain the defensive balance check.

- [ ] **Step 3: Return a no-op without a document for all-zero lines**

If the changed-line list is empty, return `None` from the write callback.
Update the service annotation to `StockDocument | None` and keep the existing
`_find_request_document` replay path. This is a service no-op and therefore
does not create a request-key document.

- [ ] **Step 4: Preserve document and ledger writes for changed lines**

Create exactly one `ADJUSTMENT` document with trimmed note and
`request_key`, then create nonzero signed ledger rows with counted
`balance_after` and the locked product cost snapshot. Update each cached
`quantity_on_hand` in the same transaction.

- [ ] **Step 5: Run focused adjustment tests**

Run the three tests from Task 1 plus the existing signed-difference,
negative-count, and ledger snapshot tests.

Expected: all pass.

### Task 3: Run Adjustment and Big-Test Verification

**Files:**
- No additional source changes unless verification exposes a defect.

- [ ] **Step 1: Run the complete inventory service suite**

```powershell
cd D:\Project\Shark\backend
python manage.py test apps.inventory.tests.test_services
```

Expected: adjustment, receive, issue, concurrency, rollback, and invariant
tests pass together.

- [ ] **Step 2: Run Django checks**

```powershell
python manage.py check
python manage.py makemigrations --check --dry-run
```

Expected: no Django system-check errors and no missing migrations.

- [ ] **Step 3: Verify invariants and document prefixes**

Confirm changed adjustments have `ADJ-` document numbers and
`cached quantity_on_hand = SUM(quantity_change)` for every adjusted product.
Confirm receive and issue are unchanged.
