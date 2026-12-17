# Manual Test: Stock Purchase, Receive, Issue, Adjustment, and History

Scope: stock operations from Section 4F. This test does not cover sales,
serial tracking, reports, or document editing/deletion.

Use the existing local Django and frontend servers. In the examples below:

- `<api>` is the backend base, for example `http://localhost:8000/api/v1`
- `<frontend>` is the frontend base, for example `http://localhost:5173`
- `<admin-token>` is the access token for an admin
- `<storekeeper-token>` is the access token for a storekeeper

## 1. Record the test values

Before testing, create or select one dedicated test product with:

- SKU: `STOCK-MANUAL-01`
- Starting `quantity_on_hand`: `0`
- Selling and cost prices greater than or equal to `0`

Create or select one supplier. This test uses the following planned values:

| Item | Value |
|---|---:|
| Test SKU | `STOCK-MANUAL-01` |
| Initial on hand | `0` |
| PO 1 ordered quantity | `10` |
| PO 1 first receipt | `4` |
| PO 1 remaining receipt | `6` |
| Admin issue quantity | `3` |
| Physical count after issue | `8` |
| PO 2 ordered quantity | `2` |
| Storekeeper receipt | `2` |
| Storekeeper issue | `1` |
| Final on hand | `9` |

Record the actual product ID, product name, supplier ID, PO numbers, and
document numbers as you complete the test. The UI currently identifies ledger
products and document detail lines by product/document ID, so record these IDs
carefully.

## 2. Prepare the test data as admin

1. Start the Django and frontend development servers.
2. Log in with an admin account.
3. Open `Products`.
4. Confirm `STOCK-MANUAL-01` has an on-hand quantity of `0`.
   - If it does not exist, create it as an active product with SKU
     `STOCK-MANUAL-01`.
   - Do not use a product that has existing stock or a history that could make
     the balance sequence ambiguous.
5. Open `Purchase orders`.
6. Select `New purchase order`.
7. Select the test supplier and add `STOCK-MANUAL-01` with ordered quantity
   `10` and a unit cost of `100`.
8. Submit the purchase order.

Expected:

- The browser opens the new PO detail page.
- The PO status is `DRAFT`.
- The line shows ordered `10`, received `0`, and outstanding `10`.
- The `Edit purchase order` and `Mark ordered` buttons are visible.
- No stock is added yet; the test product remains at `0`.

## 3. Mark PO 1 ordered

1. On the PO 1 detail page, select `Mark ordered`.
2. Confirm the dialog.

Expected:

- A success toast appears.
- The PO status changes to `ORDERED`.
- The line still shows ordered `10` and received `0`.
- `Receive` is available.
- Marking ordered has not changed on hand or created a stock document.

## 4. Receive the first part of PO 1

1. Select `Receive` on PO 1.
2. Enter received quantity `4`.
3. Submit once.

Expected:

- The browser returns to the PO detail page.
- A success toast appears.
- The PO status is `PARTIALLY_RECEIVED`.
- Ordered is `10`, received is `4`, and outstanding is `6`.
- A `RECEIPT` document exists for PO 1.
- Test product on hand is `4`.

Verify immediately:

1. Open `Stock history`.
2. Select the test product in `Product`.
3. Open the `Ledger` tab.
4. Find the first receipt document.

Expected ledger line:

- Type: `RECEIPT`
- Quantity: `+4`
- Balance after: `4`
- Unit cost: `100`
- The document links to a detail page showing the PO and one ledger line.

## 5. Receive the rest of PO 1

1. Open PO 1 and select `Receive`.
2. Confirm the `Outstanding` value is `6`.
3. Enter received quantity `6`.
4. Submit once.

Expected:

- The PO status changes to `RECEIVED`.
- Ordered is `10`, received is `10`, and outstanding is `0`.
- A second `RECEIPT` document exists for PO 1.
- Test product on hand becomes `10`.
- `Receive` is no longer shown.

Verify immediately:

1. Open `Stock history`.
2. Filter to the test product.
3. Open `Documents`, then find the two PO 1 receipt documents.
4. Open `Ledger` and confirm both receipts.

Expected ledger rows, newest first:

| Sequence | Type | Quantity change | Balance after |
|---|---|---:|---:|
| 2 | RECEIPT | `+6` | `10` |
| 1 | RECEIPT | `+4` | `4` |

Open each document detail and confirm it shows the matching signed quantity,
balance after, unit cost, PO number, and created-by user.

## 6. Issue stock once

1. Select `Issue stock` in the navigation.
2. Choose reason `Internal use`.
3. Select `STOCK-MANUAL-01`.
4. Confirm `On hand: 10` is shown.
5. Enter quantity `3`.
6. Double-submit the form by quickly pressing the submit button twice, or
   pressing Enter twice.

Expected:

- The submit button becomes disabled while submitting.
- Only one success toast appears.
- The form resets and a success toast says `Stock issued`.
- Test product on hand becomes `7`.
- Exactly one `ISSUE` document is created.
- No duplicate issue document or duplicate negative ledger row is created.

In browser Network tools, the issue request should contain the same
`request_key` for duplicate attempts, or only one request should be sent after
the submit guard disables the button.

Verify in `Stock history`:

1. Filter `Product` to `STOCK-MANUAL-01`.
2. Select `Type = Issue`.
3. Open `Ledger`.

Expected latest row:

- Type: `ISSUE`
- Quantity: `-3`
- Balance after: `7`
- Reason: `INTERNAL_USE` is visible in the document detail

Open the document detail and confirm:

- Type is `ISSUE`
- PO is `-`
- Reason is `INTERNAL_USE`
- The ledger line is `-3` with balance after `7`

## 7. Reject an issue larger than on hand

1. Stay on `Issue stock`.
2. Select the test product.
3. Enter quantity `100`.
4. Choose `Sale` or `Internal use`.
5. Submit.

Expected:

- The issue is rejected.
- The matching product line shows an insufficient-stock error.
- The error identifies available `7` and requested `100`.
- No success toast or new document appears.
- The test product remains at `7`.
- The stock history gains no `ISSUE` row for the failed attempt.

## 8. Adjust to a physical count as admin

The current frontend has no adjustment page. Use Postman as admin.

Postman setup:

```text
Method: POST
URL: <api>/stock/adjustments/
Headers:
  Authorization: Bearer <admin-token>
  Content-Type: application/json
Body:
{
  "request_key": "manual-adjust-count-001",
  "note": "Manual cycle count",
  "lines": [
    {
      "product": <product-id>,
      "counted_quantity": 8
    }
  ]
}
```

Expected status and response:

- Status: `201 Created`
- The response has a stock document ID and `doc_type: "ADJUSTMENT"`
- The response includes `request_key: "manual-adjust-count-001"`
- The test product on hand becomes `8`

The adjustment is a counted quantity, not a signed amount. Because counted
quantity `8` minus the previous on-hand `7` equals `+1`, the ledger line is
`+1` with balance after `8`.

Verify in `Stock history`:

1. Filter to the test product.
2. Select `Type = Adjustment`.
3. Open `Ledger`.

Expected latest row:

- Type: `ADJUSTMENT`
- Quantity: `+1`
- Balance after: `8`

Open the document detail and confirm:

- Type is `ADJUSTMENT`
- Note is `Manual cycle count`
- The ledger line is `+1` with balance after `8`

Optional duplicate-adjustment check:

1. Resubmit the same adjustment request with the same `request_key`.
2. It should return the original document or successful idempotent response.
3. No second document or second `+1` ledger line should be created.
4. On hand remains `8`.

## 9. Create PO 2 for the storekeeper test

1. Log in as admin.
2. Open `Purchase orders` and select `New purchase order`.
3. Select the test supplier.
4. Add `STOCK-MANUAL-01` with ordered quantity `2` and unit cost `100`.
5. Submit and mark the PO ordered.

Expected:

- PO 2 status is `ORDERED`.
- Ordered `2`, received `0`, outstanding `2`.
- The test product remains at `8`.

## 10. Log in as storekeeper

1. Log out of the admin account.
2. Log in with the storekeeper account.
3. Confirm the header shows the storekeeper role.

Expected storekeeper navigation:

- `Purchase orders`
- `Issue stock`
- `Stock history`
- No `Users` link

The storekeeper can view the catalog and stock pages but cannot manage catalog
or admin-only PO/adjustment actions.

## 11. Storekeeper receives stock

1. Open `Purchase orders`.
2. Open PO 2.
3. Confirm `Receive` is visible.
4. Select `Receive`.
5. Enter received quantity `2`.
6. Submit once.

Expected:

- PO 2 status changes to `RECEIVED`.
- Ordered `2`, received `2`, outstanding `0`.
- A `RECEIPT` document is created.
- Test product on hand becomes `10`.

Verify in `Stock history`:

- The latest receipt ledger line is `+2` with balance after `10`.
- The receipt document links to PO 2 and shows one `+2` ledger line.

## 12. Storekeeper issues stock

1. Open `Issue stock`.
2. Select reason `Damaged or lost`.
3. Select `STOCK-MANUAL-01`.
4. Confirm `On hand: 10`.
5. Enter quantity `1`.
6. Submit once.

Expected:

- A success toast appears.
- Test product on hand becomes `9`.
- Exactly one `ISSUE` document is created.
- The document detail shows reason `DAMAGED_LOST`.

Verify in `Stock history`:

- The latest issue ledger line is `-1` with balance after `9`.

## 13. Storekeeper adjustment is unavailable

Postman setup:

```text
Method: POST
URL: <api>/stock/adjustments/
Headers:
  Authorization: Bearer <storekeeper-token>
  Content-Type: application/json
Body:
{
  "request_key": "storekeeper-adjust-denied-001",
  "note": "Should be denied",
  "lines": [
    {
      "product": <product-id>,
      "counted_quantity": 9
    }
  ]
}
```

Expected:

- Status: `403 Forbidden`
- No document is created.
- No ledger line is created.
- Test product remains at `9`.

There must be no adjustment form or adjustment action in the storekeeper UI.

## 14. Storekeeper PO editing is unavailable

1. While logged in as storekeeper, open PO 2 or a new DRAFT PO owned by the
   test setup.
2. Confirm `Edit purchase order` is not visible.
3. Confirm `Mark ordered` and `Cancel` are not visible.
4. Directly visit `<frontend>/purchase-orders/<draft-po-id>/edit`.

Expected:

- No edit form is usable.
- The app returns to an allowed page or shows an access-denied state.
- The PO is not modified.

Postman API check:

```text
Method: PATCH
URL: <api>/purchase-orders/<draft-po-id>/
Headers:
  Authorization: Bearer <storekeeper-token>
  Content-Type: application/json
Body:
{
  "notes": "Storekeeper edit attempt"
}
```

Expected:

- Status: `403 Forbidden`
- The PO notes are unchanged.

## 15. Final history verification

As either admin or storekeeper, open `Stock history`, filter to
`STOCK-MANUAL-01`, and open the `Ledger` tab.

For the clean test sequence, the newest-first ledger rows must correspond to:

| Document | Type | Quantity change | Balance after |
|---|---|---:|---:|
| Storekeeper issue | ISSUE | `-1` | `9` |
| Storekeeper receipt | RECEIPT | `+2` | `10` |
| Admin adjustment | ADJUSTMENT | `+1` | `8` |
| Admin issue | ISSUE | `-3` | `7` |
| PO 1 rest receipt | RECEIPT | `+6` | `10` |
| PO 1 first receipt | RECEIPT | `+4` | `4` |

If a ledger includes previously existing transactions on the test product,
compare against the deltas above instead of assuming these are the only rows.

Open `Documents`, filter to `STOCK-MANUAL-01`, and confirm these document
types exist:

- `ISSUE` for admin and storekeeper
- `ADJUSTMENT` for the admin count
- `RECEIPT` for PO 1 and PO 2

Open each document detail and confirm the header and ledger lines agree with
the history list.

Open the test product detail and confirm:

- On-hand quantity: `9`
- Ledger history contains the receipts, issue documents, and adjustment

## 16. SQL Developer verification

Replace the SKU and PO numbers with the actual test values, then run:

```sql
SELECT p.sku,
       p.quantity_on_hand
FROM products p
WHERE p.sku = 'STOCK-MANUAL-01';

SELECT d.doc_number,
       d.doc_type,
       d.request_key,
       d.reason_code,
       d.note,
       d.created_at,
       t.quantity_change,
       t.balance_after,
       t.unit_cost
FROM stock_documents d
JOIN stock_transactions t ON t.doc_id = d.id
JOIN products p ON p.id = t.product_id
WHERE p.sku = 'STOCK-MANUAL-01'
ORDER BY t.created_at DESC, t.id DESC;

SELECT po.po_number,
       po.status,
       poi.quantity_ordered,
       poi.quantity_received
FROM purchase_orders po
JOIN purchase_order_items poi ON poi.po_id = po.id
JOIN products p ON p.id = poi.product_id
WHERE p.sku = 'STOCK-MANUAL-01'
ORDER BY po.id DESC;
```

Expected SQL results:

- `p.quantity_on_hand = 9`
- The ledger has exactly one `+4`, one `+6`, one `-3`, one `+1`, one `+2`,
  and one `-1` transaction added by this test
- The sum of `quantity_change` for `STOCK-MANUAL-01` equals `9`
- PO 1 status is `RECEIVED` with ordered `10` and received `10`
- PO 2 status is `RECEIVED` with ordered `2` and received `2`
- The failed over-issue and denied storekeeper adjustment created no rows

Confirm the database cache and ledger agree:

```sql
SELECT p.sku,
       p.quantity_on_hand,
       SUM(t.quantity_change) AS ledger_balance
FROM products p
JOIN stock_transactions t ON t.product_id = p.id
WHERE p.sku = 'STOCK-MANUAL-01'
GROUP BY p.sku, p.quantity_on_hand;
```

Expected:

- `quantity_on_hand` equals `ledger_balance`, for a total of `9`.

## 17. Record failures

For each failure, report:

- Step number
- Role used
- Exact URL or API endpoint
- Request body or UI values
- Actual status/message/result
- Whether on-hand quantity changed
- Whether a document or ledger row was added
- Screenshot or browser Network response if available
- Django terminal and frontend terminal errors

Do not continue fixing or rerun code for this test. The first failing step and
its observed data are enough for diagnosis.
