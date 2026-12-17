# Serial Tracking - Section 6B-1

## Goal

Add the serial-tracking foundation for the stock domain:

- create the `product_serials` table and Django migration;
- expose `tracks_serial` as an editable product field on the backend and frontend;
- add failing tests for serial uniqueness, unavailable serial issue, serial-count matching, and the in-stock serial invariant;
- add the `duplicate_serial` error type;
- do not change receive, issue, or adjustment services in this section.

Stop after this section. Do not implement serial behavior inside stock services.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- TDD workflow: `test-driven-development`
- Brainstorming workflow: `brainstorming`
- Approved design: `docs/DESIGN.md`
  - BR-13 serial products
  - section 4 `product_serials`
  - section 5 service and API architecture
- Existing implementation prompt style: `prompts/stock-issue-section-4c.md`

## Existing Code Inspected

- `backend/apps/catalog/models.py`
- `backend/apps/catalog/serializers.py`
- `backend/apps/catalog/tests/test_models.py`
- `backend/apps/catalog/tests/test_api.py`
- `backend/apps/inventory/models.py`
- `backend/apps/inventory/serializers.py`
- `backend/apps/inventory/services.py`
- `backend/apps/inventory/tests/test_models.py`
- `backend/apps/inventory/tests/test_services.py`
- `backend/core/exceptions.py`
- `frontend/src/features/products/pages/ProductFormPage.tsx`
- `frontend/src/features/products/pages/ProductFormPage.test.tsx`
- `frontend/src/features/products/schemas.ts`
- `frontend/src/features/products/hooks.ts`
- `frontend/src/types/product.ts`

## Decisions and Assumptions

- The product flag already exists as `tracks_serial` and remains an integer `0`/`1` in the API, matching the existing backend model.
- `serial_number` is trimmed and uppercased before storage.
- Serials are unique system-wide, not only within a product.
- `status` is `IN_STOCK` or `OUT`.
- `in_txn_id` is required; `out_txn_id` is nullable and set only for issued serials.
- No sales, variants, batch tracking, barcode behavior, or serial endpoints are added in this section.
- The next serial section will place serial assignment and validation in the inventory services. This section only adds the foundation and tests.

## Files Likely to Change

- `backend/apps/inventory/models.py`
- `backend/apps/inventory/migrations/0003_productserial.py`
- `backend/apps/catalog/serializers.py`
- `backend/core/exceptions.py`
- `backend/apps/inventory/tests/test_models.py`
- `backend/apps/inventory/tests/test_services.py`
- `backend/apps/catalog/tests/test_api.py`
- `frontend/src/types/product.ts`
- `frontend/src/features/products/schemas.ts`
- `frontend/src/features/products/pages/ProductFormPage.tsx`
- `frontend/src/features/products/pages/ProductFormPage.test.tsx`
- `docs/DESIGN.md` if section status text or deferred wording must be updated

No migration or model change may invent fields outside the approved `product_serials` table.

## TDD Sequence

Write the tests before implementation:

1. Confirm the focused baseline command and test files used by the repository.
2. Add model/API/service tests for the serial rules below.
3. Run the focused tests and record the RED failures.
4. Implement only the foundation and API/form exposure needed to turn model/API tests green.
5. Re-run focused tests. Serial workflow tests that remain intentionally blocked by the no-service-change rule must stay visibly red for the next section.

Do not modify an existing passing test merely to hide a failure.

## Required Failing Tests

### Duplicate serial

Add a test proving that the same serial number cannot belong to two products or two rows:

- normalize serial input to uppercase and trim whitespace;
- attempt to create a duplicate serial for a different product;
- verify database integrity rejects the duplicate.

Expected future service/API error code: `duplicate_serial`.

### Issuing an unavailable serial

Add a serial-aware issue test for a flagged product:

- an issued serial must exist for the product;
- an issued serial must have status `IN_STOCK`;
- reject an `OUT` serial;
- reject a serial belonging to another product;
- reject an unknown serial;
- do not create a stock document or ledger transaction on rejection;
- preserve `quantity_on_hand`.

These tests require serial inputs on issue lines and remain unimplemented until the service section.

### Serial count equals quantity

Add tests for flagged products proving that receive/issue serial input count equals the quantity:

- receiving quantity `n` requires exactly `n` serial numbers;
- issuing quantity `n` requires exactly `n` serial numbers;
- reject missing or extra serial numbers;
- reject duplicate serial numbers within one request.

No quantity calculation may move to the frontend.

### Invariant

For every serial-tracking scenario, assert:

```text
product.quantity_on_hand ==
COUNT(product_serials rows WHERE product_id = product.id AND status = IN_STOCK)
```

Apply the invariant after successful receipt, successful issue, rejected receipt, rejected issue, rejected adjustment, and rollback scenarios. It must hold after every test scenario, including no-serial baseline scenarios for unflagged products.

## Implementation Requirements

### Backend model and migration

Create `ProductSerial` in `backend/apps/inventory/models.py` with:

- `product`: foreign key to `Product`, `PROTECT`, related name `serials`;
- `serial_number`: `CharField(max_length=100)`;
- `status`: `CharField(max_length=10)` with choices `IN_STOCK` and `OUT`;
- `in_txn`: foreign key to `StockTransaction`, `PROTECT`, related name `serial_entries_in`;
- `out_txn`: nullable foreign key to `StockTransaction`, `PROTECT`, related name `serial_entries_out`;
- `created_at` and `updated_at`;
- unique system-wide serial number constraint;
- status check constraint;
- index on `(product, status)`;
- serial normalization in `save()` using trimmed uppercase text.
- database checks equivalent to the approved design, including `out_txn` being null while `IN_STOCK` and non-null while `OUT`.

Do not add `barcode`, `warranty`, `location`, or other unapproved fields.

Generate and retain the corresponding Django migration. Update `docs/DESIGN.md` to remove `[deferred]` only for the serial table/foundation area if the implementation is being activated, while keeping serial service behavior explicit.

### Product API

- make `tracks_serial` writable on create and update;
- keep `quantity_on_hand` read-only;
- keep the existing reject-unknown-fields behavior;
- validate `tracks_serial` as `0` or `1`;
- preserve admin-only writes and storekeeper read-only behavior;
- return `tracks_serial` in product detail and list responses.

### Product frontend

- add a checkbox labeled `Track serial numbers`;
- add `tracks_serial: boolean` to the Zod form values;
- default it to `false`;
- reset edit mode from `product.tracks_serial === 1`;
- include `tracks_serial: values.tracks_serial ? 1 : 0` in the create/update payload;
- add `tracks_serial: number` to `ProductInput` or preserve the existing `0`/`1` API type explicitly;
- do not show or submit serial numbers, quantity edits, or stock mutation fields in this section.
- keep existing responsive Tailwind and shadcn/form patterns.

### Duplicate serial error

Add a `DuplicateSerial` API exception in `core/exceptions.py`:

- HTTP `409`;
- code `duplicate_serial`;
- message: `"The serial number is already in use."`;
- include it in the custom exception handler and audit classification.

Do not implement serial service behavior or stock transaction creation in this section.

## Business Rules That Apply

- BR-13: flagged products track serial numbers per unit;
- every serial is unique system-wide;
- status is only `IN_STOCK` or `OUT`;
- receive and issue must name exact serials;
- for flagged products: `quantity_on_hand` equals the count of `IN_STOCK` serials;
- receiving more than an ordered quantity remains blocked;
- issuing above on-hand remains blocked;
- wrong entries remain adjustments;
- no reversals or stock document editing/deletion;
- no sales recording.

## Security and Permissions

- Product create/update remains admin-only.
- Product reads remain available to authenticated admin and storekeeper users.
- Storekeeper product writes remain `403`.
- Serial model data is not exposed by a new endpoint in this section.
- Every stock route remains authenticated and explicit by role.

## Acceptance Criteria

- `product_serials` exists through a Django migration.
- `ProductSerial` has the approved fields, constraints, and indexes.
- Serial numbers normalize to trimmed uppercase.
- Duplicate serial numbers are blocked at the database level.
- `tracks_serial` is editable through product API create and update.
- The product form exposes a serial-tracking checkbox and sends `0` or `1`.
- Storekeeper cannot create or update products.
- `duplicate_serial` is present in the exception mapping.
- Failing tests cover duplicate serial, unavailable issue serial, serial count/quantity matching, and the IN_STOCK invariant.
- Existing receive, issue, adjustment, and PO behavior is unchanged.
- No service or serializer stock-input implementation is added for serial numbers.

## Checks to Run

Backend:

- `python manage.py makemigrations --check --dry-run`
- `python manage.py check`
- `python manage.py test apps.catalog.tests.test_models apps.catalog.tests.test_api apps.inventory.tests.test_models apps.inventory.tests.test_services`

Frontend:

- `npm run typecheck`
- `npm run lint`
- `npm run build`

Report each exact command and result.

## Exact Manual Test Steps

1. Start the Django and frontend development servers.
2. Log in as admin.
3. Open an existing product edit page.
4. Enable `Track serial numbers`, save, and verify the product detail/API shows `tracks_serial: 1`.
5. Edit the product again, disable tracking, save, and verify `tracks_serial: 0`.
6. Create a product with serial tracking enabled and verify the API returns `tracks_serial: 1`.
7. Log in as storekeeper and attempt to create or update a product. Confirm `403`.
8. In SQL Developer, confirm the `product_serials` table and constraints/indexes exist.
9. In SQL Developer, run read-only queries confirming the table:

```sql
SELECT product_id, serial_number, status, in_txn_id, out_txn_id
FROM product_serials;
```

10. Watch both Django and frontend terminals for errors.
