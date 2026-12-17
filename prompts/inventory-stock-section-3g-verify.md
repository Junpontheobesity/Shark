# SHARK Section 3G: Verify Stock Cache

## Goal

Add a Django management command named `verify_stock` that compares every
product's cached `quantity_on_hand` with the sum of its
`StockTransaction.quantity_change` ledger rows.

With no `--repair` option, the command prints mismatches and does not change
data. With `--repair`, it rebuilds mismatched product caches from the ledger
and never inserts, updates, or deletes any stock ledger or stock document row.

Implement only this section. Do not add API routes, frontend UI, migrations,
sales behavior, serial tracking behavior, or changes to stock services.

## Skills and Design Docs Read

- `AGENTS.md`
- User-provided `using-superpowers` and `brainstorming` skill instructions
- `.agents/skills/` was checked but is not present in this workspace
- `docs/DESIGN.md`, BR-01, BR-02, BR-09, and BR-15
- Existing inventory implementation and test patterns in
  `backend/apps/inventory/`

## Existing Code Inspected

- `backend/apps/inventory/models.py`
- `backend/apps/catalog/models.py`
- `backend/apps/inventory/services.py`
- `backend/apps/inventory/tests/test_services.py`
- `backend/apps/inventory/tests/test_models.py`
- `backend/core/management/commands/check_oracle_connection.py`
- Existing inventory prompt files, especially
  `prompts/inventory-stock-section-3e-adjust.md` and
  `prompts/inventory-stock-section-3f-api.md`

## Decisions and Assumptions

- Add `backend/apps/inventory/management/__init__.py`,
  `backend/apps/inventory/management/commands/__init__.py`, and
  `backend/apps/inventory/management/commands/verify_stock.py`.
- Put cache comparison/rebuild business logic in
  `backend/apps/inventory/services.py` or a small service helper in that module,
  so management command code remains a thin CLI adapter.
- The command may read `Product` and `StockTransaction`; repair may update only
  `Product.quantity_on_hand` and `Product.updated_at`.
- Use Django `Sum("quantity_change")`, treating no ledger rows as a sum of `0`.
- Compare and repair all products, including inactive products, because cache
  accuracy is database-wide.
- Lock mismatched product rows during repair with `select_for_update()` and
  recheck each ledger sum inside the transaction.
- Keep output concise and deterministic. Print one mismatch line per affected
  product and a final summary. Suggested output:
  - mismatch: `PRODUCT <sku> (id=<id>): cached=<cached>, ledger=<ledger>`
  - repair: `REPAIRED PRODUCT <sku> (id=<id>): cached=<old>, ledger=<ledger>`
  - success: `Stock verification complete: no mismatches found.`
  - summary: `Stock verification complete: <count> mismatch(es) found.`
- The command exits successfully in normal mismatch/repair operation. It does
  not need a nonzero exit code for mismatches.

## Files Likely to Change

- `backend/apps/inventory/management/__init__.py` (new)
- `backend/apps/inventory/management/commands/__init__.py` (new)
- `backend/apps/inventory/management/commands/verify_stock.py` (new)
- `backend/apps/inventory/services.py` (add a focused verification/repair helper)
- `backend/apps/inventory/tests/test_commands.py` (new)

No model, migration, API, frontend, or database-design changes are expected.

## Implementation Requirements

1. Implement `BaseCommand` with `--repair`, an action flag defaulting to false.
2. The command calls an inventory service function rather than performing
   business logic or direct stock-table writes itself.
3. The service computes ledger totals per product and identifies differences
   between the ledger sum and `quantity_on_hand`.
4. With `--repair`, wrap affected cache updates in one database transaction.
   Lock mismatched products in ascending ID order and recompute the ledger sum
   before setting the cache.
5. The repair writes only `quantity_on_hand` and `updated_at` on `Product`.
   It must not call `save()` on `StockDocument` or `StockTransaction`, and it
   must not create, update, or delete ledger/document rows.
6. Without `--repair`, the command is read-only and reports all mismatches.
7. In clean data, print no mismatch lines and the success message.
8. For multiple products, report deterministic one-line results by product ID
   or SKU. Repair output includes the old and corrected values.
9. If no repair mismatch remains after locking/rechecking, do not write that
   product.
10. Preserve existing receive, issue, adjustment, ledger, PO, and role behavior.

## Business Rules

- BR-01: `stock_transactions` rows remain immutable.
- BR-02: current stock is the ledger sum; `quantity_on_hand` is rebuildable
  from the ledger.
- BR-09: repair locks affected product rows in ascending ID order.
- BR-15: verification compares cache to ledger sum; repair rebuilds cache from
  ledger only and never edits the ledger.
- No reversal or editing of posted stock documents or ledger transactions.

## Security Requirements

- This is a server-side management command, not an API route.
- It requires no user role or JWT.
- It must not expose credentials or print Oracle secrets.
- It may run only through Django's configured database; do not accept a
  database URL or alternate database from CLI arguments.
- It must not bypass inventory services for cache repair.

## Acceptance Criteria

- `python manage.py verify_stock` reports clean data with no mismatch.
- A deliberately tampered `Product.quantity_on_hand` value is detected.
- `python manage.py verify_stock --repair` changes only the mismatched cache
  value to the ledger sum.
- Re-running verification after repair reports no mismatch.
- The stock document and stock transaction counts and rows are unchanged by
  repair.
- Multiple mismatches are all detected/repaired.
- A product with no ledger rows has a ledger sum of zero and can be repaired
  from a tampered positive cache.
- The command remains read-only without `--repair`.
- Existing inventory receive, issue, adjustment, and API behavior remains
  passing.

## Checks

From `backend`:

```powershell
python manage.py check
python manage.py test apps.inventory.tests.test_commands
python manage.py test apps.inventory.tests
```

The command tests require the configured Oracle test database. If Oracle tests
cannot run, record the exact environment limitation and do not claim the tests
passed.

## Manual Test Steps

1. Start the local Oracle database and Django dev server terminal.
2. Run `python manage.py verify_stock` with clean test data. Expect success
   with no mismatch lines.
3. Deliberately tamper one product's cache with SQL Developer:
   `UPDATE products SET quantity_on_hand = <different_value> WHERE id = <id>;`
   Commit the update.
4. Run `python manage.py verify_stock`. Confirm the SKU, cached value, and
   ledger sum appear as a mismatch. Confirm no ledger/document/data mismatch
   changes occur.
5. Run `python manage.py verify_stock --repair`. Confirm the mismatched product
   is reported as repaired with the ledger sum.
6. Run `python manage.py verify_stock` again. Confirm no mismatch remains.
7. In SQL Developer, confirm the product cache equals
   `COALESCE(SUM(stock_transactions.quantity_change), 0)` and confirm the
   stock document/transaction row counts and IDs remain unchanged.
