# Serial Tracking - Section 6B-3

## Goal

Add the serial-tracking frontend and product serial read endpoint:

- add a reusable `SerialInput` for pasted serial lists, one serial per line;
- show the entered serial count compared with the line quantity;
- integrate serial entry for flagged products in receive, issue, and adjustment forms;
- keep the `tracks_serial` product toggle and submitted `0`/`1` value working;
- add `GET /api/v1/products/{id}/serials/`;
- show a serial list on the product detail page for serialized products;
- add an admin adjustment form if one is not already present, using the same line editor and serial behavior.

Stop after this section. Do not add sales, variants, batch tracking, barcode behavior, warranty fields, or serial mutation endpoints.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - BR-13 serial products
  - section 4 `product_serials`
  - section 5 frontend architecture
  - section 11 serial UI scope
- Existing implementation prompts:
  - `prompts/serial-tracking-section-6b-1.md`
  - `prompts/serial-tracking-section-6b-2.md`
- Frontend workflow: `frontend-ui-engineering`
- Testing workflow: `test-driven-development`

## Existing Code Inspected

- `frontend/src/components/LineItemsEditor.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx`
- `frontend/src/features/purchase-orders/types.ts`
- `frontend/src/features/purchase-orders/schemas.ts`
- `frontend/src/features/stock/pages/IssueStockPage.tsx`
- `frontend/src/features/stock/schemas.ts`
- `frontend/src/features/stock/types.ts`
- `frontend/src/features/stock/api.ts`
- `frontend/src/features/stock/hooks.ts`
- `frontend/src/features/products/pages/ProductFormPage.tsx`
- `frontend/src/features/products/pages/ProductDetailPage.tsx`
- `frontend/src/features/products/components/ProductInfo.tsx`
- `frontend/src/features/products/hooks.ts`
- `frontend/src/features/products/api.ts`
- `frontend/src/types/product.ts`
- `frontend/src/app/router.tsx`
- `backend/apps/catalog/views.py`
- `backend/apps/catalog/serializers.py`
- `backend/apps/purchasing/serializers.py`
- `backend/apps/inventory/models.py`
- `backend/apps/inventory/views.py`
- `backend/apps/inventory/serializers.py`

## Decisions and Assumptions

- The backend, including serial counts and serial availability, is authoritative.
- Frontend Zod validation is for immediate feedback only and must mirror the serial count rules for flagged products.
- One serial string is represented by one pasted line. Trim whitespace and normalize to uppercase before constructing API payloads.
- Ignore blank lines in the count and normalization process.
- A `SerialInput` should not call the serial API itself. It receives a value and reports changes.
- The API response for `GET /api/v1/products/{id}/serials/` is a list of serial records, not a paginated envelope.
- The serial list endpoint is read-only and available to authenticated admin and storekeeper users.
- Quantity-only products never show or submit `serials`.
- The adjustment form is currently absent from the frontend and must be added only as an admin-only route/page with existing adjustment API fields.
- No visual redesign outside the serial controls is required.

## Files Likely to Change

- `frontend/src/components/LineItemsEditor.tsx`
- `frontend/src/components/LineItemsEditor.test.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.test.tsx`
- `frontend/src/features/purchase-orders/types.ts`
- `frontend/src/features/purchase-orders/schemas.ts`
- `frontend/src/features/stock/pages/IssueStockPage.tsx`
- `frontend/src/features/stock/pages/IssueStockPage.test.tsx`
- `frontend/src/features/stock/pages/AdjustmentStockPage.tsx` (new)
- `frontend/src/features/stock/pages/AdjustmentStockPage.test.tsx` (new)
- `frontend/src/features/stock/schemas.ts`
- `frontend/src/features/stock/types.ts`
- `frontend/src/features/stock/api.ts`
- `frontend/src/features/stock/hooks.ts`
- `frontend/src/features/products/pages/ProductDetailPage.tsx`
- `frontend/src/features/products/pages/ProductDetailPage.test.tsx`
- `frontend/src/features/products/hooks.ts`
- `frontend/src/features/products/api.ts`
- `frontend/src/features/products/api.test.ts`
- `frontend/src/types/product.ts`
- `frontend/src/app/router.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `backend/apps/catalog/views.py`
- `backend/apps/catalog/serializers.py` or a focused inventory serial serializer
- `backend/apps/catalog/tests/test_api.py`
- `backend/apps/purchasing/serializers.py`
- `backend/apps/purchase-orders...` only if receive-line tracking metadata is not already available
- `docs/DESIGN.md` if implementation status wording needs updating

No migration or model change is expected.

## Implementation Requirements

### 1. Shared SerialInput

Add a focused serial input component in `frontend/src/components/` or an existing component folder used by the project.

Required behavior:

- a textarea labeled `Serial numbers`;
- placeholder explaining one serial per line;
- controlled value of type `string[]` or a string state owned by `LineItemsEditor`;
- split pasted text on newline;
- trim each line;
- remove blank lines;
- uppercase non-empty lines for API submission;
- preserve duplicates for validation feedback instead of silently removing them;
- show a live count such as `2 / 3 serials entered`;
- mark the count red or add an accessible error when the count differs from quantity;
- support `320px` through desktop widths without overflowing;
- be accessible by label and ARIA description;
- use existing Tailwind and shadcn conventions.

### 2. LineItemsEditor

Extend `LineItemValue` to include optional serial state.

- add `tracks_serial: number` to the frontend `Product` and `ProductDetail` types;
- update existing product search/list fixtures and mocks to include `tracks_serial: 0` unless they test a serial product;
- for an item whose selected product has `tracks_serial === 1`, render `SerialInput` beneath or alongside quantity;
- pass quantity and serial values independently to the item update callback;
- changing quantity updates the live count comparison;
- changing or clearing the product clears serial state when appropriate;
- quantity-only products do not render serial input and do not submit `serials`;
- line errors from the API can be shown at the matching line.

For receive, add the serial control to each receive line for a serialized PO product. If the PO API response does not expose `tracks_serial`, extend the purchase-order line response with a read-only `tracks_serial` field sourced from the product. Do not duplicate quantity or stock rules in the frontend.

### 3. Receive form

- for each active PO line:
  - show `SerialInput` only if `line.tracks_serial === 1`;
  - the line quantity is the receive quantity entered;
  - normalized serial count must equal positive receive quantity;
  - omit blank or zero-quantity lines;
- submit `serials` as an array on serialized receive lines:

```json
{
  "po_item": 41,
  "quantity": 2,
  "serials": ["SERIAL-1", "SERIAL-2"]
}
```

- Zod or RHF validation must prevent submission when the count is not exact;
- quantity-only receive lines remain unchanged.

### 4. Issue form

- update `IssueStockFormValues` and Zod validation for optional `serials`;
- for serialized products, require exactly `quantity` normalized, non-empty serial strings;
- reject duplicate serial strings within a line;
- submit `serials` on serialized issue lines;
- quantity-only lines must not submit `serials`;
- map backend serial errors to the matching line rather than a generic toast where possible;
- preserve current request-key retry behavior.

Example payload:

```json
{
  "request_key": "uuid",
  "reason_code": "INTERNAL_USE",
  "lines": [
    {
      "product": 12,
      "quantity": 1,
      "serials": ["SERIAL-1"]
    }
  ]
}
```

### 5. Adjustment form

Create the missing admin-only adjustment UI:

- route `/stock/adjustments` or `/stock/adjust`;
- add an admin route guard;
- use `LineItemsEditor`;
- fields:
  - counted quantity per line;
  - mandatory adjustment note;
  - optional serial input for flagged products;
- for serialized products:
  - compare entered serial count to the absolute quantity change, not the counted quantity;
  - for a positive change, the serial list identifies serial units to create;
  - for a negative change, the serial list identifies current `IN_STOCK` serial units;
- calculate no stock values in the frontend; calculate the signed change and validate the serial count only after the API reports current on hand. The count may be compared when the selected product includes `quantity_on_hand`:
  - positive count = counted quantity - on hand;
  - negative count = on hand - counted quantity;
- Zod can show immediate count feedback, but the backend remains authoritative.
- submit the existing API shape:

```json
{
  "request_key": "uuid",
  "note": "Count correction",
  "lines": [
    {
      "product": 12,
      "counted_quantity": 3,
      "serials": ["SERIAL-3", "SERIAL-4"]
    }
  ]
}
```

- storekeeper access must be blocked by the existing admin route guard;
- connect adjustment success to existing stock invalidation hooks.
- enable or replace the dashboard disabled adjustment action with a link for admins only; do not add it for storekeepers.

### 6. Product toggle

The product form already requires the `tracks_serial` toggle from Section 6B-1.

Verify it remains:

- a checkbox labeled `Track serial numbers`;
- default `false`;
- reset edit mode from `product.tracks_serial === 1`;
- payload sends `tracks_serial: 1` or `0`;
- storekeeper writes remain `403`.

Do not remove or hide this toggle in Section 6B-3.

### 7. Product serial endpoint

Add `GET /api/v1/products/{id}/serials/`.

- authenticate with `IsActiveUser`;
- admin and storekeeper both may call it;
- return `404` for an unknown product;
- return an empty list for an active or inactive serialized product with no serial rows;
- optionally return an empty list for a quantity-only product; do not return `400` based on `tracks_serial`;
- response shape for each row:

```json
{
  "id": 1,
  "serial_number": "SERIAL-1",
  "status": "IN_STOCK",
  "in_txn": 20,
  "out_txn": null,
  "created_at": "2026-12-17T05:00:00Z",
  "updated_at": "2026-12-17T05:00:00Z"
}
```

- order rows deterministically by `serial_number`;
- declare the route in OpenAPI;
- add backend tests for authenticated access, storekeeper access, unknown product, empty result, and serialized rows.

Response field names must be derived from the `ProductSerial` model. Do not expose extra fields or model history.

### 8. Product detail serial list

On `ProductDetailPage`:

- fetch `GET /api/v1/products/{id}/serials/` for all products or only for `tracks_serial === 1`;
- add a TanStack Query hook and typed API client function;
- show a `Serial numbers` section only when tracking is enabled;
- show loading, error with retry, empty, and success states;
- success list must show serial number and status;
- status text must include `IN_STOCK` or `OUT` in a readable form such as `In stock` and `Out`;
- use a compact responsive table or list; no card grid;
- storekeeper and admin see the same list;
- refetch serial data after receipt, issue, or adjustment success through existing product/stock invalidation or the serial query key.

## Business Rules That Apply

- BR-13: serialized receipt, issue, and adjustment serial names must match exact units;
- serial numbers are trimmed and uppercased;
- serial numbers are unique system-wide;
- serialized on-hand equals `IN_STOCK` serial count;
- receiving more than PO outstanding remains blocked;
- issuing above on-hand remains blocked;
- adjustments are admin-only;
- corrections use adjustments only;
- no reversals or posted-document edits/deletes;
- no sales recording;
- every stock mutation and serial mutation remains backend transactional.

## Security and Permissions

- Receive: existing admin/storekeeper behavior remains;
- Issue: existing admin/storekeeper behavior remains;
- Adjustment: admin-only on backend and frontend;
- Serial endpoint: both active roles may read;
- Product writes: admin-only;
- Product reads: authenticated active users;
- Backend validation remains authoritative even if frontend checks pass;
- Every endpoint returns existing consistent error shapes.

## Acceptance Criteria

- `SerialInput` accepts paste, shows normalized count versus quantity, and identifies mismatch accessibly;
- `LineItemsEditor` shows serial input only for `tracks_serial === 1` products;
- receive, issue, and adjust payloads include `serials` only for serialized lines;
- normalized serial count equals quantity or absolute adjustment change;
- quantity-only receive, issue, and adjustment behavior remains unchanged;
- duplicate serial strings in one form line are blocked by frontend feedback and backend validation;
- adjustment form exists and is admin-only;
- product form keeps `tracks_serial` toggle and sends `0`/`1`;
- `GET /api/v1/products/{id}/serials/` is authenticated and accessible to both roles;
- unknown product and empty serial list behavior is tested;
- product detail shows serial number and status for tracked products;
- loading, error, empty, and success states are handled;
- no migration or model change is needed;
- existing receive, issue, adjustment, and PO tests remain green.

## Tests to Add

Frontend Vitest/RTL:

- `SerialInput` or `LineItemsEditor` shows `2 / 3 serials entered`;
- count mismatch is visible and accessible;
- blank lines are ignored and duplicate lines remain visible for validation;
- tracked product renders serial input;
- quantity-only product does not render serial input;
- receive form submits normalized serial arrays;
- issue form submits normalized serial arrays and blocks count mismatch;
- adjustment form submits positive and negative adjustment serial arrays;
- adjustment form storekeeper route is blocked;
- product detail serial loading, success, empty, and error states;
- existing product toggle create/edit tests remain green.

Backend Django:

- serial endpoint returns `200` and normalized serial rows for an authenticated admin;
- storekeeper receives `200`;
- unknown product receives `404`;
- empty list receives `200`;
- no mutation endpoint is exposed;
- OpenAPI documents the route.

Follow red-green-refactor: add or update tests before implementation.

## Checks to Run

Backend:

- `python manage.py makemigrations --check --dry-run`
- `python manage.py check`
- `python manage.py test apps.catalog.tests.test_api apps.inventory.tests.test_api apps.inventory.tests.test_services apps.inventory.tests.test_models core.tests.test_api_contract`

Frontend:

- `npm run test -- --run`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Report each exact command and result.

## Exact Manual Test Steps

1. Start Django and frontend servers.
2. Log in as admin.
3. Create or edit a product, enable `Track serial numbers`, and save.
4. Open receive stock for a PO containing quantity 2 of that product.
5. Enter two serial strings, including whitespace/lowercase, and confirm the count shows `2 / 2 serials entered`.
6. Submit and confirm the API sends normalized uppercase serial strings.
7. Open Issue stock, select the tracked product, enter quantity 1 and paste one serial, then submit.
8. Open the admin adjustment page and test positive and negative adjustment serial lists.
9. Confirm storekeeper cannot open or submit the adjustment page/action.
10. Open the tracked product detail page and confirm `Serial numbers` shows serial number and status.
11. Open an untracked product and confirm no serial section or serial list is required.
12. Postman:
   - `GET /api/v1/products/{id}/serials/`
   - Header: `Authorization: Bearer <access token>`
   - Expected `200` for a valid product and empty list or serial rows.
13. SQL Developer, read-only:

```sql
SELECT product_id, serial_number, status, in_txn_id, out_txn_id
FROM product_serials
ORDER BY product_id, serial_number;
```

14. Watch both Django and frontend terminals for errors.
