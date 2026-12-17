# SHARK Inventory Test Migration Discovery

## Goal

Make Django discover the existing inventory migrations so Oracle test-database setup applies them in dependency order and the receive-stock tests can run.

## Skills and Design Docs Read

- `AGENTS.md`
- `docs/DESIGN.md`, sections 3C and 5
- `debugging-and-error-recovery`

## Existing Code Inspected

- `backend/apps/inventory/migrations/0001_initial.py`
- `backend/apps/inventory/migrations/0002_stock_document_sequences.py`
- `backend/apps/purchasing/migrations/0001_initial.py` and `0002_purchaseorder_po_sequence.py`
- `backend/apps/inventory/apps.py`
- `backend/config/settings/base.py`
- `backend/apps/inventory/tests/test_services.py`
- Django Oracle test-database creation behavior and the verbose test-runner output

The inventory migration files exist, but `backend/apps/inventory/migrations/` has no `__init__.py`. Django consequently lists `inventory` as unmigrated and attempts `syncdb`; Oracle setup then fails with `ORA-00942` for `PURCHASING_PURCHASEORDER`. The test connection is verified as `SHARK` in `FREEPDB1`. The failed run's generated test user and tablespaces were cleaned up.

## Decisions and Assumptions

- Add only the missing empty migration-package marker; do not change existing migration contents, models, business logic, or API behavior.
- No new tables, columns, or schema definitions are introduced by this change.
- Run tests only against Django's isolated Oracle test user/tablespaces; let the test runner remove them afterward.
- Keep the change limited to test/migration discovery. Do not implement issue or adjustment behavior.

## Files Likely to Change

- Add `backend/apps/inventory/migrations/__init__.py` (empty).

## Implementation Requirements

1. Add the package marker so Django's migration loader recognizes the existing inventory migrations.
2. Verify inventory migrations appear in `showmigrations` and are no longer listed under unmigrated apps during test setup.
3. Keep the existing migration files and database design unchanged.
4. Run the receive-related tests using the configured Oracle PDB; verify temporary test objects are removed on completion.

## Business Rules

No BR-01 through BR-11 behavior changes are intended. The change only enables test setup for the existing receipt implementation; issue, adjustment, and permissions remain untouched.

## Security Requirements

- No authentication, authorization, roles, endpoints, or secrets are changed.
- Use only the isolated `TEST_SHARK` test schema and its generated test tablespaces.
- Do not print or commit Oracle credentials. Do not modify application data.

## Acceptance Criteria

- Django recognizes `inventory.0001_initial` and `inventory.0002_stock_document_sequences` as migrations.
- The test runner applies the existing purchasing migrations before inventory migrations, without the `PUBLIC.PURCHASING_PURCHASEORDER` error.
- The focused receipt tests pass, including over-receipt, PO status, cost/balance snapshots, and sequential/concurrent idempotency.
- The test runner leaves no `TEST_SHARK` user or test tablespaces after the run.
- No issue/adjust implementation or schema definition is changed.

## Checks

From `backend`:

```powershell
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_rejects_quantity_above_po_outstanding apps.inventory.tests.test_services.InventoryServiceTests.test_partial_receipt_updates_po_status apps.inventory.tests.test_services.InventoryServiceTests.test_full_receipt_updates_po_status apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_rejects_draft_received_and_cancelled_purchase_orders apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_updates_current_cost_and_snapshots_cost apps.inventory.tests.test_services.InventoryServiceTests.test_receipt_reuses_document_for_same_request_key apps.inventory.tests.test_services.InventoryServiceTests.test_concurrent_receipts_with_same_request_key_return_one_document
```

## Manual Test Steps

1. Confirm the local ignored `.env` targets `freepdb1`; never share its password.
2. Run the focused receipt test command above from `backend`.
3. Confirm all seven tests pass and the test runner completes teardown.
4. Confirm no `TEST_SHARK` user or test tablespaces remain; do not inspect or alter application rows.
