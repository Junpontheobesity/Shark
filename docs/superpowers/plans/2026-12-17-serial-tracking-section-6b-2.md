# Serial Tracking Section 6B-2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement BR-13 serial mutations for receive, issue, adjustment, and stock verification.

**Architecture:** Keep validation and mutation in `backend/apps/inventory/services.py`, accept `serials` arrays through existing DRF stock serializers, and report serialized-product cache mismatches through `verify_stock_cache`.

**Tech Stack:** Django, Django REST Framework, Oracle, Django TestCase/TransactionTestCase.

**Spec:** `prompts/serial-tracking-section-6b-2.md`

## Global Constraints

- Serials are unique system-wide and normalized to trimmed uppercase text.
- Serialized stock is atomically consistent with `quantity_on_hand == COUNT(status=IN_STOCK)`.
- No service or frontend API may expose serial endpoints.
- Existing role, PO, ledger, idempotency, and quantity-only behavior remains unchanged.

## Review Focus

- Duplicate serial in one request: reject before any document or ledger mutation.
- Reused serial across products: reject with `duplicate_serial`.
- Serial from another product or `OUT`: reject without stock mutation.
- Missing/extra serial count: reject before PO/item/product mutation.
- Verification mismatch with a correct ledger: report serial invariant mismatch without altering ledger or serial rows.

---

### Task 1: Add failing serial workflow tests

**Files:**
- Modify: `backend/apps/inventory/tests/test_services.py`
- Modify: `backend/apps/inventory/tests/test_commands.py`
- Modify: `backend/apps/inventory/tests/test_api.py`

- [ ] **Step 1:** Add service tests for successful serialized receipt, normalized duplicate rejection, serialized issue, positive adjustment, negative adjustment, and unknown/other-product/OUT serial rejection.
- [ ] **Step 2:** Add verify tests for cached mismatch against `IN_STOCK` serial count and repair behavior that does not edit serial rows.
- [ ] **Step 3:** Add API tests proving `serials` is accepted and duplicate serial responses use the existing 409 contract.
- [ ] **Step 4:** Run focused tests and confirm they fail for missing serial behavior.

Expected: RED failures for not-yet-implemented serial service and verifier behavior.

### Task 2: Implement receipt and issue serial mutations

**Files:**
- Modify: `backend/apps/inventory/serializers.py`
- Modify: `backend/apps/inventory/services.py`
- Import: `ProductSerial`, `DuplicateSerial`

- [ ] **Step 1:** Add `serials` list fields to receipt and issue line serializers.
- [ ] **Step 2:** Normalize and validate serialized receipt counts, duplicates, and system-wide uniqueness before creating the stock document.
- [ ] **Step 3:** Create `IN_STOCK` serial rows with the receipt ledger transaction.
- [ ] **Step 4:** Normalize and validate serialized issue counts and availability, then set matching serial rows to `OUT` with the issue transaction.
- [ ] **Step 5:** Run the receipt/issue focused tests and verify they pass.

Expected: Serialized receipt and issue tests pass while quantity-only tests remain green.

### Task 3: Implement adjustment serial mutations

**Files:**
- Modify: `backend/apps/inventory/serializers.py`
- Modify: `backend/apps/inventory/services.py`

- [ ] **Step 1:** Add `serials` list field to the adjustment line serializer.
- [ ] **Step 2:** Prevalidate negative adjustments by count, product ownership, and `IN_STOCK` status.
- [ ] **Step 3:** Prevalidate positive adjustments by count and system-wide uniqueness.
- [ ] **Step 4:** Create or move serial rows in the same transaction as the adjustment ledger line.
- [ ] **Step 5:** Run adjustment focused tests and verify them.

Expected: Positive and negative serialized adjustment tests pass with the invariant intact.

### Task 4: Extend stock verification

**Files:**
- Modify: `backend/apps/inventory/services.py`
- Modify: `backend/apps/inventory/management/commands/verify_stock.py`

- [ ] **Step 1:** Add one grouped `IN_STOCK` serial-count query for tracked products.
- [ ] **Step 2:** Include each serialized product in mismatches when cache differs from ledger or serial count.
- [ ] **Step 3:** Preserve ledger repair behavior and never edit serial rows.
- [ ] **Step 4:** Update command output to show serial count mismatches.
- [ ] **Step 5:** Run verifier tests and verify them.

Expected: Ledger and serial invariants are both checked; serial mismatch is reported without mutation.

### Task 5: Run complete backend verification

**Files:**
- No additional source files expected

- [ ] **Step 1:** Run `python manage.py makemigrations --check --dry-run`.
- [ ] **Step 2:** Run `python manage.py check`.
- [ ] **Step 3:** Run the focused inventory/catalog/core tests named in the approved prompt.
- [ ] **Step 4:** Run the full backend test suite.
- [ ] **Step 5:** Re-read the final diff and run a whole-branch review pass.
