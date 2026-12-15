# SHARK Section 2D: Purchase Order Lifecycle

## Goal

Implement the approved Section 2D purchasing backend:

- Add the `purchasing/services.py` functions `create_po`, `update_po`, `mark_ordered`, and `cancel`.
- Add purchase-order CRUD with nested PO lines.
- Make PO lines editable only while the PO status is `DRAFT`.
- Add `POST /api/v1/purchase-orders/{id}/mark-ordered/`.
- Add `POST /api/v1/purchase-orders/{id}/cancel/`.
- Restrict purchase-order writes to admins and reads to both active roles.
- Add and test the `invalid_status_transition` error.
- Test every legal and illegal transition available in this section, draft-only edits, and role permissions.

Stop after Section 2D. Do not implement receiving, stock documents, stock transactions, receipt endpoints, serials, frontend UI, sales, or stock adjustments.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - BR-10 in section 3
  - Purchase order lifecycle in section 9
  - Purchasing model constraints in section 4
  - Backend service/view boundaries and PO endpoint rules in section 5
  - Functional requirements FR-07 and FR-08 in section 10
- Existing code:
  - `backend/apps/purchasing/models.py`
  - `backend/apps/purchasing/serializers.py`
  - `backend/apps/purchasing/views.py`
  - `backend/apps/purchasing/urls.py`
  - `backend/apps/purchasing/tests/test_models.py`
  - `backend/apps/purchasing/tests/test_api.py`
  - `backend/apps/purchasing/migrations/0001_initial.py`
  - `backend/apps/purchasing/migrations/0002_purchaseorder_po_sequence.py`
  - `backend/core/permissions.py`
  - `backend/core/exceptions.py`
  - `backend/config/urls.py`
- Superpowers skills: `using-superpowers`, `brainstorming`

## Existing Code Inspected

- The purchasing app already contains `Supplier`, `PurchaseOrder`, and `PurchaseOrderItem` models.
- Section 2C also added supplier CRUD and PO sequence migration `0002_purchaseorder_po_sequence.py`.
- PO numbers are generated server-side as `PO-` plus a sequence value.
- Database constraints already protect PO status, PO item uniqueness, positive quantities, nonnegative received quantities and cost, and received quantity not exceeding ordered quantity.
- `IsAdmin` and `IsActiveUser` provide the role checks.
- The shared exception handler currently maps DRF validation, auth, permission, not found, throttle, and generic unexpected errors, but it has no PO status transition exception.
- No `purchasing/services.py` exists yet.
- The supplier viewset pattern uses thin DRF views and explicit action permissions.

## Decisions and Assumptions

- Implement purchase-order data writes only in `purchasing/services.py`; views and serializers must not set PO status or call model save/delete methods for lifecycle changes.
- `create_po` creates a PO in `DRAFT` and replaces no existing data.
- `update_po` may update header fields and replace nested lines only when the PO is `DRAFT`.
- PO status, PO number, created-by, item `quantity_received`, item IDs, and timestamps are read-only.
- Purchase-order line payload shape:

```json
{
  "product": 12,
  "quantity_ordered": 5,
  "unit_cost": "299.99"
}
```

- `POST purchase-orders/` requires `supplier` and at least one line.
- `PATCH purchase-orders/{id}/` updates only supplied fields. Supplying `lines` replaces the complete line set. Supplying no editable fields may be rejected as a validation error.
- `PUT`, `DELETE`, and plain status updates are not exposed.
- Admin-only writes: create, update, mark ordered, cancel. Both admin and storekeeper may list and retrieve POs.
- Repeated item products are invalid; duplicate products are a `validation_error`, not `invalid_status_transition`.
- Mark ordered is legal only from `DRAFT` and changes status to `ORDERED`.
- Cancel is legal from `DRAFT`, `ORDERED`, or `PARTIALLY_RECEIVED` and changes status to `CANCELLED`.
- Receiving logic is excluded, so tests may seed `PARTIALLY_RECEIVED`/`RECEIVED` fixtures directly to verify action behavior and plain updates remain blocked.
- Use HTTP `409 Conflict` with `code=invalid_status_transition` for illegal mark-ordered or cancel calls.
- PO number format and existing sequence remain unchanged.

## Files Likely to Change

- `backend/apps/purchasing/services.py` (new)
- `backend/apps/purchasing/serializers.py`
- `backend/apps/purchasing/views.py`
- `backend/apps/purchasing/urls.py`
- `backend/apps/purchasing/tests/test_services.py` (new)
- `backend/apps/purchasing/tests/test_api.py`
- `backend/core/exceptions.py`
- `backend/core/tests/test_api_contract.py`
- `backend/schema.yml` by regeneration
- `docs/DESIGN.md` only if implementation exposes a documented detail that differs from the approved design

No migration should be required unless implementation reveals a genuine model defect. No inventory or receiving files may change.

## Implementation Requirements

### 1. Services

Create `purchasing/services.py` with explicit functions:

```python
def create_po(*, actor, supplier_id, lines, order_date=None, expected_date=None, notes=None):
    ...

def update_po(*, actor, po, validated_data):
    ...

def mark_ordered(*, po):
    ...

def cancel(*, po):
    ...
```

The signatures may be refined to fit project conventions, but status changes must remain behind these functions.

All PO writes must use `transaction.atomic()`. Lock the PO row with `select_for_update()` and lock line or product rows when necessary. Keep service logic independent of HTTP request and response objects.

`create_po`:

- Validate at least one line in the serializer; the service may additionally defend this rule.
- Verify the supplier and products exist and are active.
- Create the PO with status `DRAFT` and `created_by=actor`.
- Create one `PurchaseOrderItem` per unique product with `quantity_received=0`.
- Return the created PO.

`update_po`:

- Lock the PO and item rows.
- Reject update unless current status is `DRAFT`.
- Replace nested lines only if `lines` is supplied.
- Preserve item quantity received at `0`; no receiver can create a partial quantity in this section.
- Return the updated PO.

`mark_ordered`:

- Lock the PO.
- Accept only `DRAFT -> ORDERED`.
- Set status only through this function.

`cancel`:

- Lock the PO.
- Accept `DRAFT -> CANCELLED`, `ORDERED -> CANCELLED`, and `PARTIALLY_RECEIVED -> CANCELLED`.
- A partial cancel does not alter any existing received quantities.
- Set status only through this function.

Do not add or call receiving logic.

### 2. Invalid Status Transition

Add a custom exception in `core/exceptions.py` for `invalid_status_transition` mapped to HTTP `409`:

```json
{
  "code": "invalid_status_transition",
  "message": "The purchase order status transition is not allowed.",
  "details": {
    "current_status": "ORDERED",
    "requested_action": "mark-ordered"
  }
}
```

The exact detail field names may be simple and consistent, but status and action must be identifiable. Register the exception in `custom_exception_handler` if it is not handled by DRF's generic exception mapping.

### 3. Serializers

Add:

- `PurchaseOrderItemSerializer`
- `PurchaseOrderSerializer`
- `PurchaseOrderCreateSerializer`
- `PurchaseOrderUpdateSerializer`
- `PurchaseOrderActionSerializer` only if it provides a useful no-body action contract

Line serializer fields:

- `id`: read-only
- `product`: writable on create/update
- `quantity_ordered`: required, integer, greater than zero
- `unit_cost`: decimal, greater than or equal to zero
- `quantity_received`: read-only

PO create fields:

- `supplier`
- `order_date`
- `expected_date`
- `notes`
- `lines`
- response fields `id`, `po_number`, `status`, `created_by`, timestamps

PO response fields:

- `id`
- `po_number`
- `supplier`
- `supplier` may be an ID or nested summary; preserve one response shape consistently
- `status`
- `order_date`
- `expected_date`
- `notes`
- `created_by`
- `lines`
- `created_at`
- `updated_at`

Mark `po_number`, `status`, `created_by`, `quantity_received`, and timestamps read-only. Reject unknown fields.

Validate:

- at least one line on create
- no duplicate products in `lines`
- quantity is above zero
- unit cost is zero or positive
- order and expected dates are valid date values
- expected date should not precede order date if both are supplied
- inactive supplier/products are rejected in service code with a consistent validation or not-found shape

### 4. Views and Endpoints

Use one DRF viewset or split read/create/update and action methods, while keeping business logic in services.

Purchase order routes:

- `GET /api/v1/purchase-orders/`
- `POST /api/v1/purchase-orders/`
- `GET /api/v1/purchase-orders/{id}/`
- `PATCH /api/v1/purchase-orders/{id}/`
- `POST /api/v1/purchase-orders/{id}/mark-ordered/`
- `POST /api/v1/purchase-orders/{id}/cancel/`

Do not expose:

- `PUT`
- `DELETE`
- direct status field writes
- receiving endpoints

List pagination should follow existing pagination. Add filters for `status`, `supplier`, and optionally search by `po_number`; these are read-only and should not alter PO status.

The viewset must:

- use `IsAdmin` for create, update, mark ordered, and cancel
- use `IsActiveUser` for list and retrieve
- call services after serializer validation
- use `@extend_schema` or existing drf-spectacular decorators for the routes

Views must not contain lifecycle checks or status assignments.

## Legal and Illegal Status Transition Matrix

Implement service tests for this matrix:

| Current status | Action | Result |
|---|---|---|
| DRAFT | mark ordered | `ORDERED` |
| DRAFT | cancel | `CANCELLED` |
| ORDERED | cancel | `CANCELLED` |
| PARTIALLY_RECEIVED | cancel | `CANCELLED` |
| ORDERED | mark ordered | `invalid_status_transition` |
| PARTIALLY_RECEIVED | mark ordered | `invalid_status_transition` |
| RECEIVED | mark ordered | `invalid_status_transition` |
| CANCELLED | mark ordered | `invalid_status_transition` |
| RECEIVED | cancel | `invalid_status_transition` |
| CANCELLED | cancel | `invalid_status_transition` |

No service in this section may change `ORDERED` or `PARTIALLY_RECEIVED` to `RECEIVED`, and no receive endpoint may be added.

Plain update tests must cover:

- A DRAFT PO accepts editable header and line changes.
- An ORDERED PO rejects every header and line edit.
- A PARTIALLY_RECEIVED PO rejects every header and line edit.
- A RECEIVED PO rejects every header and line edit.
- A CANCELLED PO rejects every header and line edit.
- Supplying `status`, `po_number`, `created_by`, or `quantity_received` is rejected or ignored by read-only fields; never status-change the PO.

## Business Rules That Apply

- BR-10: PO status changes only through the approved actions and receive service.
- Section 2D implements only `mark_ordered` and `cancel`; it must not implement the receive service.
- Lines are editable only in DRAFT.
- Admin may cancel from DRAFT, ORDERED, or PARTIALLY_RECEIVED.
- Cancelling a partial PO cancels the remainder; already received quantities are not changed or reversed.
- A plain update cannot set status.
- Receiving more than ordered quantity remains deferred.
- Stock ledger, stock documents, adjustments, reversals, and sales remain out of scope.

## Security Requirements

- Every PO route requires an authenticated and active user.
- Missing or invalid credentials return `401 not_authenticated`.
- Storekeepers may call list/retrieve only.
- Storekeepers receive `403 permission_denied` for create, update, mark ordered, and cancel.
- Admin role is the only write role.
- Views and serializers must not permit direct status writes.
- Services must be callable only with a current authenticated actor where actor identity matters.
- The frontend is not changed in this section.

## Database and Migration

- Reuse the existing PO and PO item tables and constraints.
- No schema changes are expected.
- Verify no migration is missing.
- Do not add tables or columns.

## Acceptance Criteria

- `create_po` creates a DRAFT PO with nested lines and a server-generated PO number.
- `update_po` edits DRAFT POs and replaces nested lines correctly.
- `update_po` rejects edits on every non-DRAFT status.
- `mark_ordered` performs only DRAFT to ORDERED.
- `cancel` performs only DRAFT/ORDERED/PARTIALLY_RECEIVED to CANCELLED.
- Illegal transitions return HTTP 409 with `code=invalid_status_transition`.
- A plain PATCH cannot change status or PO number.
- Storekeepers can list/retrieve POs.
- Storekeepers receive 403 on all write and action routes.
- Unauthenticated requests receive 401.
- Duplicate PO line products and zero/negative quantities are rejected.
- The OpenAPI schema exposes the four PO lifecycle routes and does not expose PUT or DELETE routes.
- No receiving or stock code is added.

## Tests

Add service tests:

- Create PO with nested lines in DRAFT.
- Create rejects duplicate product lines.
- Create rejects missing lines.
- Update DRAFT header and nested lines.
- Update DRAFT replaces rather than merges the line set.
- Update rejects every non-DRAFT status.
- Mark ordered succeeds from DRAFT.
- Mark ordered rejects ORDERED, PARTIALLY_RECEIVED, RECEIVED, and CANCELLED.
- Cancel succeeds from DRAFT, ORDERED, and PARTIALLY_RECEIVED.
- Cancel rejects RECEIVED and CANCELLED.
- Cancelled partial PO preserves existing received quantities.
- Direct status assignment through normal model save is not enough to authorize lifecycle changes; test service guards independently of model test setup.

Add API tests:

- Admin can create, list, retrieve, and PATCH a DRAFT PO.
- Admin can mark DRAFT PO ordered.
- Admin can cancel DRAFT and ORDERED POs.
- Admin can cancel seeded PARTIALLY_RECEIVED PO and preserve received quantities.
- Storekeeper can list/retrieve.
- Storekeeper receives 403 on create, PATCH, mark ordered, and cancel.
- Unauthenticated list/retrieve/create/PATCH/action requests return 401.
- Illegal actions return 409 and `invalid_status_transition`.
- PATCH of status, PO number, created by, or quantity received is blocked.
- `PUT` and `DELETE` routes are absent or rejected.
- List filters for status and supplier work.
- OpenAPI schema contains the PO CRUD and action routes.

Use the repository's existing `TestCase`, `APIClient`, `RefreshToken`, and `assert_error` patterns.

## Checks to Run

From `backend/`:

1. `python manage.py check`
2. `python manage.py makemigrations --check --dry-run`
3. `python manage.py test apps.purchasing.tests -v 2`
4. `python -m pytest apps/purchasing/tests -v`
5. `python manage.py spectacular --file schema.yml`

No frontend checks are required unless frontend files change.

## Exact Manual Test Steps

### Admin Creates a DRAFT PO

```http
POST /api/v1/purchase-orders/
Authorization: Bearer <admin-access-token>
Content-Type: application/json

{
  "supplier": <supplier-id>,
  "order_date": "2026-12-15",
  "expected_date": "2026-12-22",
  "notes": "December restock",
  "lines": [
    {
      "product": <active-product-id>,
      "quantity_ordered": 5,
      "unit_cost": "299.99"
    }
  ]
}
```

Expected: `201`, status `DRAFT`, generated PO number, nested line with `quantity_received=0`.

### Admin Updates a DRAFT PO

```http
PATCH /api/v1/purchase-orders/<po-id>/
Authorization: Bearer <admin-access-token>
Content-Type: application/json

{
  "notes": "Updated restock",
  "lines": [
    {
      "product": <active-product-id>,
      "quantity_ordered": 8,
      "unit_cost": "295.00"
    }
  ]
}
```

Expected: `200`, updated notes and replaced line quantity/cost.

### Admin Marks Ordered

```http
POST /api/v1/purchase-orders/<po-id>/mark-ordered/
Authorization: Bearer <admin-access-token>
Content-Length: 0
```

Expected: `200`, status `ORDERED`.

### Illegal Mark Ordered

Mark the same PO ordered again.

Expected: `409`, `code=invalid_status_transition`.

### Admin Cancels an OPEN PO

```http
POST /api/v1/purchase-orders/<po-id>/cancel/
Authorization: Bearer <admin-access-token>
Content-Length: 0
```

Expected: `200`, status `CANCELLED`.

### Illegal Cancel

Cancel the CANCELLED PO again.

Expected: `409`, `code=invalid_status_transition`.

### Storekeeper Read and Write

```http
GET /api/v1/purchase-orders/
Authorization: Bearer <storekeeper-access-token>
```

Expected: `200`.

Try POST create, PATCH update, mark ordered, or cancel with the storekeeper token.

Expected: `403`, `code=permission_denied` on each write route.

### Plain Status Update

```http
PATCH /api/v1/purchase-orders/<po-id>/
Authorization: Bearer <admin-access-token>
Content-Type: application/json

{"status": "RECEIVED"}
```

Expected: `400 validation_error`; status remains unchanged.

### SQL Developer

Confirm PO and line rows:

```sql
SELECT id, po_number, status, supplier_id, created_by_id
FROM purchasing_purchaseorder
ORDER BY id;

SELECT id, po_id, product_id, quantity_ordered, quantity_received, unit_cost
FROM purchasing_purchaseorderitem
ORDER BY po_id, id;
```

Confirm the status is changed only by successful mark-ordered/cancel calls, and non-DRAFT line edits do not persist.

## Deliverable

Implement only the Section 2D backend purchase-order lifecycle and tests described above.

Stop after Section 2D and report:

- What was built
- Commands run and exact results
- Deviations from this prompt
- Open questions

Wait for the user's go-ahead before receiving or stock functionality.
