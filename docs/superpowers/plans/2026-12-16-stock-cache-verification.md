# Stock Cache Verification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a read-only `verify_stock` management command and optional ledger-based cache repair.

**Architecture:** Keep comparison and repair logic in `apps.inventory.services`; expose it through a thin Django `BaseCommand`. Repair reads each mismatch, locks affected products in ascending ID order, rechecks the ledger sum, and updates only `Product.quantity_on_hand`.

**Tech Stack:** Django management commands, Django ORM, Oracle, Django `TestCase`/`TransactionTestCase`.

**Spec:** `prompts/inventory-stock-section-3g-verify.md`

## Global Constraints

- BR-15: compare cached `quantity_on_hand` with the `StockTransaction.quantity_change` sum and repair from the ledger only.
- Repair never creates, updates, or deletes stock documents or ledger transactions.
- The command is server-side CLI only and requires no role or API authentication.
- All affected product rows must be locked in ascending ID order during repair.
- Keep only cache and `updated_at` writes in the repair path.

## Review Focus

- Clean data must produce no mismatch and no cache writes.
- A tampered positive cache with no ledger rows must be detected and repaired to zero.
- Repair must preserve stock document/transaction row counts and immutable ledger rows.
- A concurrent cache change may race repair; recheck the ledger and skip stale mismatches.
- Output must be deterministic and include SKU, IDs, cached values, and ledger values.

---

### Task 1: Add service verification and repair

**Files:**
- Modify: `backend/apps/inventory/services.py`
- Test: `backend/apps/inventory/tests/test_commands.py`

**Interfaces:**
- Consumes: `Product`, `StockTransaction`
- Produces: `verify_stock_cache(*, repair: bool = False) -> list[dict]`

The result records include `id`, `sku`, `cached`, `ledger`, and, for repaired records,
`repaired=True`. The no-repair path returns mismatches only. The repair path returns
records for mismatches corrected during this invocation.

- [x] **Step 1: Write failing command/service tests for clean data, mismatch detection, repair, no-ledger repair, and ledger immutability**
- [x] **Step 2: Run `python manage.py test apps.inventory.tests.test_commands` and confirm it fails before implementation**
- [x] **Step 3: Implement `verify_stock_cache` in `backend/apps/inventory/services.py`**
- [x] **Step 4: Run `python manage.py test apps.inventory.tests.test_commands` and confirm focused tests pass**

### Task 2: Add the Django management command

**Files:**
- Create: `backend/apps/inventory/management/__init__.py`
- Create: `backend/apps/inventory/management/commands/__init__.py`
- Create: `backend/apps/inventory/management/commands/verify_stock.py`
- Test: `backend/apps/inventory/tests/test_commands.py`

**Interfaces:**
- Consumes: `verify_stock_cache(repair=options["repair"])`
- Produces: stdout mismatch/repair lines and final summary

- [x] **Step 1: Add command tests for default and `--repair` stdout behavior**
- [x] **Step 2: Run `python manage.py test apps.inventory.tests.test_commands` and confirm command tests fail before command implementation**
- [x] **Step 3: Implement `verify_stock` with `BaseCommand` and `--repair`**
- [x] **Step 4: Run `python manage.py check` and focused command tests**

### Task 3: Complete verification

**Files:**
- No additional source changes expected
- Test: `backend/apps/inventory/tests/test_commands.py`

- [x] **Step 1: Run the full inventory test module**
- [x] **Step 2: Run `python manage.py makemigrations --check --dry-run`**
- [x] **Step 3: Search production Python for stock document/transaction writes and cache assignments; confirm only `apps/inventory/services.py` writes them**
- [x] **Step 4: Report exact command results and manual SQL test steps**
