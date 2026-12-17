# Receive Stock Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Align only `receive_stock` with the approved transactional flow and verify receipt behavior.

**Architecture:** Keep receipt rules in the existing inventory service. In one atomic block, return an existing request-key document first, lock the PO and ordered product/PO-item rows, validate, and write the document, ledger, cached values, and PO state together.

**Tech Stack:** Django ORM, Oracle, Django `TransactionTestCase`.

**Spec:** `docs/DESIGN.md`, sections 3 (BR-01–BR-11) and 5; task details in `prompts/inventory-stock-section-3c-receive.md`.

## Global Constraints

- `stock_transactions` is the ledger source of truth; `products.quantity_on_hand` must equal the ledger sum.
- Every stock change and its ledger row succeed or roll back together.
- Use one `transaction.atomic()` and lock affected product and PO-item rows in ascending ID order.
- Duplicate request keys return the original document, including concurrent duplicates.
- Receipt quantities cannot exceed `quantity_ordered - quantity_received`.
- Do not add schema objects, migrations, endpoints, serial handling, or sales behavior.

## Review Focus

- A duplicate key racing on the unique constraint must be returned only after the failed transaction rolls back; otherwise re-raise.
- A multi-line receipt must lock product IDs and PO-item IDs in stable ascending order and derive PO status from every item.
- A failure after a ledger insert must roll back document, ledger, product, PO-item, and PO-status writes.
- A repeated receipt must not write a second document or ledger row and must return the original RCV document.
- Two same-key receipts on independent POs/products must return the single document committed by the unique-key race winner.
- A receipt beyond the latest outstanding quantity must raise `OverReceipt` without changing state.

---

### Task 1: Correct and verify `receive_stock`

**Files:**
- Modify: `backend/apps/inventory/services.py`
- Test: `backend/apps/inventory/tests/test_services.py`

**Interfaces:**
- Consumes: `receive_stock(*, actor: User, po: PurchaseOrder, request_key: str, lines: list[dict]) -> StockDocument`
- Produces: an RCV `StockDocument` with ledger and PO/product updates committed atomically.

- [x] **Step 1: Add receipt idempotency and unique-key race regression tests.**

Assert that sequential retries return the original RCV document without additional writes, and concurrent same-key receipts on independent POs/products return one document and create one ledger row.

- [ ] **Step 2: Run the focused receipt test and record the baseline.**

Run: `python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_reuses_document_for_same_request_key`

- [x] **Step 3: Move receipt idempotency lookup into one atomic block and order locks.**

Keep the PO row lock for status serialization; lock products by ascending ID before PO items by ascending ID. Keep the existing over-receipt validation, snapshot writes, and status derivation.

- [ ] **Step 4: Run receipt tests and system checks.**

Run the receipt selectors documented in `prompts/inventory-stock-section-3c-receive.md`, then `python manage.py check`.

- [x] **Step 5: Review the final diff for scope.**

Confirm changes are limited to receive logic and its receipt test; leave issue, adjustment, models, migrations, and unrelated work untouched.
