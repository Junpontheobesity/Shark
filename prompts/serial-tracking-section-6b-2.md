# Serial Tracking - Section 6B-2

## Goal

Activate serial tracking in the stock services for flagged products:

- receipts create `IN_STOCK` serial rows;
- issues and negative adjustments move the named `IN_STOCK` serial rows to `OUT`;
- positive adjustments create `IN_STOCK` serial rows;
- `verify_stock` checks both ledger totals and the flagged-product serial invariant.

This section is backend-only. It must make the Section 6B-1 serial tests pass and keep all earlier stock tests green.

Stop after this section. Do not add serial UI, sales, variants, batch tracking, barcode behavior, warranty fields, or product/history endpoints.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- User-requested scope: BR-13 in `docs/DESIGN.md`, Section 6B-2 only
- Approved design:
  - `docs/DESIGN.md` BR-13
  - `docs/DESIGN.md` database design, `product_serials`
  - `docs/DESIGN.md` service/API architecture
- Existing implementation prompt: `prompts/serial-tracking-section-6b-1.md`
- Existing stock prompts: `prompts/inventory-stock-section-3c-receive.md`, `prompts/inventory-stock-section-3d-issue.md`, `prompts/inventory-stock-section-3e-adjust.md`, `prompts/inventory-stock-section-3g-verify.md`

## Existing Code Inspected

- `backend/apps/inventory/models.py`
- `backend/apps/inventory/migrations/0003_productserial.py`
- `backend/apps/inventory/serializers.py`
- `backend/apps/inventory/services.py`
- `backend/apps/inventory/views.py`
- `backend/apps/inventory/management/commands/verify_stock.py`
- `backend/apps/inventory/tests/test_services.py`
- `backend/apps/inventory/tests/test_commands.py`
- `backend/apps/catalog/models.py`
- `backend/core/exceptions.py`

## Decisions and Assumptions

- `tracks_serial=1` identifies a serialized product.
- Serial numbers are normalized with `.strip().upper()` before validation and storage.
- The system-wide unique serial number constraint in `ProductSerial` is authoritative.
- Stock mutations remain in backend services; frontend stock forms need no changes in this section.
- For serialized receipt/issue/adjustment lines, `serials` is a list of strings on each line.
- For quantity-only products, `serials` is not required and must not change behavior.
- All successful serial mutations and ledger rows stay in the same database transaction.

## Files Likely to Change

- `backend/apps/inventory/services.py`
- `backend/apps/inventory/serializers.py`
- `backend/apps/inventory/management/commands/verify_stock.py`
- `backend/apps/inventory/tests/test_services.py`
- `backend/apps/inventory/tests/test_commands.py`
- `backend/apps/inventory/tests/test_api.py`
- `docs/DESIGN.md` if approved status wording is incomplete or incorrect

No model or migration change is expected.

## Implementation Requirements

### 1. Receipt

- Extend receipt line input to accept optional `serials`.
- For a `tracks_serial=1` product:
  - exactly one serial is required for each received unit;
  - `serials` count must equal the receipt `quantity`;
  - normalize every serial by trimming and uppercasing;
  - reject duplicates within the request;
  - reject duplicate serial numbers already used anywhere in `product_serials`;
  - create one `IN_STOCK` `ProductSerial` row per unit;
  - set `in_txn` to the receipt `StockTransaction`;
  - leave `out_txn` null;
- Validation and PO updates must complete only after serial validation succeeds.
- Existing duplicate request-key behavior must continue to return the original document without mutating serials or stock.
- Receiving more than the PO outstanding quantity remains blocked.

### 2. Issue

- Extend issue line input to accept optional `serials`.
- For a `tracks_serial=1` product:
  - exactly one serial is required for each issued unit;
  - `serials` count must equal the issue `quantity`;
  - normalize every serial before lookup;
  - reject duplicates within the request;
  - reject unknown serials;
  - reject serials belonging to another product;
  - reject serials whose status is not `IN_STOCK`;
  - lock matching `ProductSerial` rows in deterministic product/id order;
  - after the issue `StockTransaction` is created, set each serial's status to `OUT` and `out_txn` to that transaction.
- Existing insufficient-stock and reason-code validation must remain correct.
- Every serial validation error must leave the stock document, ledger, quantity, PO, and serial rows unchanged.

### 3. Adjustment

- Extend adjustment line input to accept optional `serials`.
- For a `tracks_serial=1` product:
  - negative adjustment: `serials` count must equal the absolute quantity decrease;
  - positive adjustment: `serials` count must equal the positive quantity increase;
  - negative adjustments use the issue rules: named serials must belong to the product and be `IN_STOCK`;
  - flip negative-adjustment serials to `OUT` and set `out_txn` to the adjustment `StockTransaction`;
  - positive adjustments create `IN_STOCK` serial rows and set `in_txn` to the adjustment `StockTransaction`;
  - receipt uniqueness and count rules apply to positive-adjustment serials.
- Zero change remains a validation error and must not mutate serial rows.
- Existing signed ledger behavior remains: `quantity_change = counted_quantity - current on hand`.

### 4. Stock Verification

- Keep the existing `verify_stock` ledger-cache comparison.
- For every `tracks_serial=1` product, report mismatch if `quantity_on_hand` differs from the count of `IN_STOCK` `ProductSerial` rows.
- Keep bounded verification behavior and repair behavior.
- On `--repair`, repair `quantity_on_hand` from the ledger first/authoritatively while also reporting serial mismatches; do not edit serial rows or the ledger.
- The command must not claim clean status unless both ledger cache and serial count invariants match.

## Business Rules That Apply

- BR-13: flagged products track exact serial units.
- Serials are unique system-wide.
- `IN_STOCK` serials require `in_txn` and no `out_txn`.
- `OUT` serials require `out_txn`.
- `quantity_on_hand == count(ProductSerial status=IN_STOCK)` for every serialized product.
- Receiving above PO outstanding quantity remains blocked.
- PO/item adjustments remain locked and atomic.
- No reversals or editing/deleting posted documents or transactions.
- No sales recording.

## Security and Permissions

- Receive: existing authenticated `ADMIN` or `STOREKEEPER` behavior remains.
- Issue: existing authenticated `ADMIN` or `STOREKEEPER` behavior remains.
- Adjustment: admin-only remains.
- Backend validation is authoritative.
- Serial numbers must not create or expose a public serial endpoint in this section.

## Acceptance Criteria

- Receipts for serialized products create exact `IN_STOCK` rows and reject bad counts, duplicate request serials, and system-wide duplicates.
- Issuing and negative adjustment require exact `IN_STOCK` serial names for the correct product.
- Unknown, other-product, duplicate, and `OUT` serials are rejected without mutation.
- Positive adjustments create exact `IN_STOCK` serial rows.
- All stock and serial mutations are committed/rolled back atomically.
- `verify_stock` detects cached-versus-ledger and cached-versus-in-stock-count mismatches.
- The invariant remains true after success and rollback scenarios.
- Existing quantity-only receive, issue, and adjustment behavior remains unchanged.
- Section 6B-1 tests pass and all earlier tests remain green.

## Checks to Run

Backend:

- `python manage.py makemigrations --check --dry-run`
- `python manage.py check`
- `python manage.py test apps.inventory.tests.test_services apps.inventory.tests.test_api apps.inventory.tests.test_commands apps.inventory.tests.test_models apps.catalog.tests.test_models apps.catalog.tests.test_api core.tests.test_api_contract`

Frontend:

- No frontend code change is expected; run existing frontend checks only if a frontend file is touched.

## Exact Manual Test Steps

1. Start the Django server.
2. Log in as admin and create or identify a product with `tracks_serial: 1`.
3. Create and receive a PO for quantity 2 with two unique serial strings containing whitespace/lowercase.
4. Confirm each stored serial is trimmed and uppercase, `IN_STOCK`, linked to the receipt transaction, and `OUT` null.
5. Issue quantity 1 with that serial and confirm it becomes `OUT`, `out_txn` is set, and quantity decreases by 1.
6. Repeat the same issue serial and confirm it is rejected without a new document or quantity change.
7. Post a negative adjustment for the remaining serial and confirm it becomes `OUT`.
8. Post a positive adjustment with one or more new serials and confirm exact `IN_STOCK` rows are created.
9. Attempt missing/extra/duplicate/other-product serial values and confirm `400` validation with no mutation.
10. Run `python manage.py verify_stock` and confirm no mismatch for consistent data.
11. Tamper only the cache and run `verify_stock --repair`, confirming cache repair does not edit the ledger or serial rows.
12. Log in as storekeeper and confirm adjustment remains `403`; confirm existing receive/issue role behavior remains as approved.
13. In SQL Developer, verify serial states and linkages:

```sql
SELECT product_id, serial_number, status, in_txn_id, out_txn_id
FROM product_serials
ORDER BY product_id, serial_number;
```
