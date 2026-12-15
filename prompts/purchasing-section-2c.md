# SHARK Section 2C: Purchasing Models and Supplier CRUD

## Goal

Implement the approved Section 2C purchasing backend:

- Add `Supplier`, `PurchaseOrder`, and `PurchaseOrderItem` models matching `docs/DESIGN.md` section 4.
- Declare the approved database constraints in Django models.
- Generate unique, server-side `PurchaseOrder.po_number` values with a human-readable `PO` prefix.
- Add supplier list, detail, create, update, and deactivate endpoints.
- Keep storekeepers read-only on suppliers.
- Add focused model and supplier permission tests.
- Create and apply the Django migration.

Stop after Section 2C. Do not implement PO creation/editing/actions, receiving, stock, serial tracking, frontend UI, sales, or product variants.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - Section 3: lifecycle and deactivation rules
  - Section 4: supplier and purchasing tables
  - Section 5: model, service, view, and permission layers
  - Section 8: purchasing functional requirements
- Existing code:
  - `backend/apps/catalog/models.py`
  - `backend/apps/catalog/views.py`
  - `backend/apps/catalog/serializers.py`
  - `backend/apps/catalog/urls.py`
  - `backend/apps/catalog/tests/test_models.py`
  - `backend/apps/catalog/tests/test_api.py`
  - `backend/core/permissions.py`
  - `backend/core/exceptions.py`
  - `backend/config/urls.py`
- Superpowers skills: `using-superpowers`, `brainstorming`

## Existing Code Inspected

- The Django project has the `purchasing` app installed but no models or routes.
- Catalog models use Django constraints and Oracle-compatible model naming.
- Catalog CRUD uses thin DRF `ModelViewSet` classes, explicit action permissions, and the shared exception handler.
- Active-user and admin permissions are centralized in `backend/core/permissions.py`.
- Suppliers must follow catalog CRUD patterns.
- The account and catalog migrations establish the existing migration convention.
- The design defines PO lifecycle statuses but Section 2C creates only the data model; lifecycle actions remain deferred.

## Decisions and Assumptions

- Use sequential PO numbers in the form `PO-000001`, `PO-000002`, and so on.
- Generation is server-side. Plain PO create APIs are not added in this section, so `po_number` is not an accepted writable field.
- The model should generate `po_number` when it is blank, but status and lifecycle transitions must not be implemented in `save()`.
- The exact number format is an implementation choice within the approved open format rule. `PO-` plus a zero-padded six-digit numeric sequence is human-readable and bounded by the 30-character field.
- `supplier.name` is unique, trimmed, and normalized consistently by the supplier `save()` method or serializer.
- Supplier writes reject unknown fields.
- Supplier deactivation uses `PATCH is_active=false`; no supplier `DELETE` route is exposed.
- Supplier reads use `IsActiveUser`; supplier writes use `IsAdmin`.
- PO and PO-item records use the approved foreign keys with `PROTECT` and indexed foreign-key columns.
- PO status is stored with choices `DRAFT`, `ORDERED`, `PARTIALLY_RECEIVED`, `RECEIVED`, `CANCELLED`.
- Plain PATCH/PUT of PO status is not exposed because no PO endpoint is being added in this section.

## Files Likely to Change

- `backend/apps/purchasing/models.py`
- `backend/apps/purchasing/serializers.py`
- `backend/apps/purchasing/views.py`
- `backend/apps/purchasing/urls.py`
- `backend/apps/purchasing/tests/test_models.py`
- `backend/apps/purchasing/tests/test_api.py`
- `backend/apps/purchasing/migrations/0001_initial.py`
- `backend/config/urls.py`
- `docs/DESIGN.md`, if the final PO number format or implemented column details require updating the approved design

No frontend files, inventory files, receipt services, PO action endpoints, or serial files are required.

## Models

### Supplier

Columns:

- `name`: `CharField(max_length=150)`, unique, not null
- `contact_person`: `CharField(max_length=100)`, blank/null
- `phone`: `CharField(max_length=30)`, blank/null
- `email`: `EmailField(max_length=254)`, blank/null
- `address`: `CharField(max_length=255)`, blank/null
- `is_active`: `BooleanField(default=True)`
- `created_at`: `DateTimeField(auto_now_add=True)`
- `updated_at`: `DateTimeField(auto_now=True)`

Add a supplier name unique constraint. Keep FK references protected at the database/application level.

### PurchaseOrder

Columns:

- `po_number`: `CharField(max_length=30)`, unique, not null
- `supplier`: `ForeignKey(Supplier, on_delete=PROTECT, related_name="purchase_orders")`
- `status`: `CharField(max_length=20)`, choices and default `DRAFT`
- `order_date`: `DateField(blank=True, null=True)`
- `expected_date`: `DateField(blank=True, null=True)`
- `notes`: `CharField(max_length=500, blank=True, null=True)`
- `created_by`: `ForeignKey(User, on_delete=PROTECT, related_name="purchase_orders")`
- `created_at`: `DateTimeField(auto_now_add=True)`
- `updated_at`: `DateTimeField(auto_now=True)`

Constraints:

- Unique `po_number`
- Status check containing only `DRAFT`, `ORDERED`, `PARTIALLY_RECEIVED`, `RECEIVED`, `CANCELLED`
- Index/status index if Django migration generation and existing conventions support it

Generate `po_number` on model creation if it is blank. The implementation must handle an existing same suffix and enforce uniqueness; the database unique constraint remains the final authority.

### PurchaseOrderItem

Columns:

- `po`: `ForeignKey(PurchaseOrder, on_delete=PROTECT, related_name="items")`
- `product`: `ForeignKey(Product, on_delete=PROTECT, related_name="purchase_order_items")`
- `quantity_ordered`: integer/positive integer, not null
- `quantity_received`: positive integer or integer default `0`
- `unit_cost`: `DecimalField(max_digits=12, decimal_places=2)`, not null

Constraints:

- Unique `(po, product)`
- `quantity_ordered > 0`
- `quantity_received >= 0`
- `quantity_received <= quantity_ordered`
- `unit_cost >= 0`

Use explicit constraint names with names short enough for Oracle.

## PO Number Generation

- Prefix: `PO-`
- Format: `PO-` plus a six-digit sequence, for example `PO-000001`
- Generate server-side only.
- Do not accept `po_number` from a serializer or allow callers to overwrite an existing value.
- Resolve the next sequence safely enough for normal creates and test concurrency where practical.
- Use the database unique constraint as final uniqueness protection.
- Do not use or expose stock logic in PO number generation.

## Supplier API

Add `/api/v1/suppliers/` as a DRF `ModelViewSet`.

Exposed routes:

- `GET /api/v1/suppliers/`
- `POST /api/v1/suppliers/`
- `GET /api/v1/suppliers/{id}/`
- `PATCH /api/v1/suppliers/{id}/`

Do not expose:

- `PUT`
- `DELETE`
- Supplier hard deletion
- Any PO route in this section

### SupplierSerializer

Fields:

- `id`
- `name`
- `contact_person`
- `phone`
- `email`
- `address`
- `is_active`
- `created_at`
- `updated_at`

Read-only:

- `id`
- `created_at`
- `updated_at`

Reject unknown fields. Normalize supplier name consistently by trimming and preserving the intended display case.

### SupplierViewSet

- Queryset: all suppliers ordered by `name`, `id`
- Filter support: optional `is_active=true|false`
- Read actions use `IsActiveUser`
- Create and partial-update actions use `IsAdmin`
- No destroy action
- Use `DjangoFilterBackend` if the existing project pattern is used
- Include explicit OpenAPI summaries and `is_active` filter documentation

### Deactivation

Admin patches:

```http
PATCH /api/v1/suppliers/{id}/
Content-Type: application/json

{"is_active": false}
```

The supplier row remains in Oracle. A supplier with POs may be deactivated, and existing POs remain referenceable because supplier FKs use `PROTECT`.

## Permissions

- Admin may list, retrieve, create, patch, and deactivate suppliers.
- Storekeeper may list and retrieve suppliers.
- Storekeeper receives `403 permission_denied` for supplier create/PATCH.
- Missing or invalid JWT receives `401 not_authenticated`.
- Supplier writes must not be permitted through hidden UI or serializer behavior alone; enforce in `get_permissions`.

## Business Rules That Apply

- Supplier and product deactivation, never deletion where referenced.
- Supplier FK on POs uses `PROTECT`.
- PO receiving more than ordered quantity is prohibited in later stock services; this section only creates the database constraint.
- Wrong stock entries, reversals, and editing posted stock documents remain out of scope.
- PO status changes only by future approved actions/services; this section must not add status write endpoints.
- No sales recording or stock behavior.

## Security and Validation

- Every route requires authentication.
- Return the repository-standard error shape for 400, 401, 403, and 404.
- Validate supplier input in the serializer and database constraints.
- Never expose or require `po_number` on supplier or PO endpoints.
- No secrets or credentials in code or migrations.

## Database Migration

- Create `backend/apps/purchasing/migrations/0001_initial.py`.
- Dependencies: purchasing migration depends on accounts `0001_initial` and catalog `0001_initial` because `PurchaseOrder.created_by` and `PurchaseOrderItem.product` have FKs.
- Migration must create:
  - `Supplier`
  - `PurchaseOrder`
  - `PurchaseOrderItem`
- Migration must declare every unique and check constraint in Django model metadata.
- Use Oracle-compatible constraint names.
- Run migration after the migration file is generated.
- Confirm migration state via `makemigrations --check --dry-run`.

## Acceptance Criteria

- Migration creates exactly the three approved purchasing models and no extra app tables.
- Supplier CRUD endpoint supports admin writes and storekeeper reads.
- Storekeeper supplier writes return `403`.
- Supplier deactivation keeps the row and sets `is_active=false`.
- No supplier DELETE route is exposed.
- `po_number` is never writable from API input and is generated server-side.
- Every generated PO number starts with `PO-` and is unique.
- `(po, product)` is unique on PO items.
- `quantity_ordered <= 0` fails at the database level.
- `quantity_received < 0` fails at the database level.
- `quantity_received > quantity_ordered` fails at the database level.
- Negative `unit_cost` fails at the database level.
- Invalid PO status fails at the database level.
- Supplier deletion with existing POs is blocked with `PROTECT`.
- Unauthenticated supplier requests return `401`.

## Tests

Add model tests covering:

- Supplier duplicate name rejected
- Supplier deactivation without deletion
- PO number generation starts with `PO-`
- Concurrent or repeated PO creates do not reuse a PO number
- Duplicate `po_number` direct-create attempt rejected
- Duplicate `(po, product)` PO item rejected
- `quantity_ordered = 0` and negative value rejected
- `quantity_received = -1` rejected
- `quantity_received > quantity_ordered` rejected
- Negative PO item unit cost rejected
- Invalid PO status rejected
- Valid PO statuses accepted
- Supplier with POs cannot be deleted

Add supplier API tests covering:

- Storekeeper can list/retrieve suppliers
- Admin can create and patch suppliers
- Storekeeper cannot create or patch suppliers
- Storekeeper and admin unauthenticated requests receive `401`
- Supplier deactivation keeps the row
- Supplier DELETE is not exposed
- `is_active=true|false` filtering works
- OpenAPI schema contains supplier route summaries

Use Django `TestCase`, `APIClient`, `RefreshToken`, and the existing `assert_error` pattern.

## Checks to Run

From `backend/`:

1. `python manage.py makemigrations purchasing`
2. Inspect the generated migration.
3. `python manage.py migrate`
4. `python manage.py check`
5. `python manage.py makemigrations --check --dry-run`
6. `python manage.py test apps.purchasing.tests`
7. `python -m pytest apps/purchasing/tests -v`
8. `python manage.py spectacular --file schema.yml`

Backend-only section. Frontend checks are not required unless frontend files change.

## Exact Manual Test Steps

### Admin Login

Use the existing login endpoint and an admin access token:

```http
POST /api/v1/auth/login/
Authorization: none
Content-Type: application/json

{
  "username": "<admin-username>",
  "password": "<password>"
}
```

### Admin Creates Supplier

```http
POST /api/v1/suppliers/
Authorization: Bearer <admin-access-token>
Content-Type: application/json

{
  "name": "Metro Components",
  "contact_person": "Ava Reyes",
  "phone": "+1-555-0100",
  "email": "sales@metro-components.example",
  "address": "100 Industrial Road",
  "is_active": true
}
```

Expected: `201`, supplier fields, and `is_active=true`.

### Storekeeper Reads Supplier

```http
GET /api/v1/suppliers/
Authorization: Bearer <storekeeper-access-token>
```

Expected: `200` and the supplier in the paginated results.

### Storekeeper Supplier Write

```http
POST /api/v1/suppliers/
Authorization: Bearer <storekeeper-access-token>
Content-Type: application/json

{"name": "Blocked Supplier"}
```

Expected: `403` with `code=permission_denied`.

### Admin Deactivates Supplier

```http
PATCH /api/v1/suppliers/<supplier-id>/
Authorization: Bearer <admin-access-token>
Content-Type: application/json

{"is_active": false}
```

Expected: `200`, `is_active=false`, and the row remains readable.

### Supplier DELETE

```http
DELETE /api/v1/suppliers/<supplier-id>/
Authorization: Bearer <admin-access-token>
```

Expected: `404` or `405`; no row deletion.

### SQL Developer

After migration and test data creation, run:

```sql
SELECT table_name
FROM user_tables
WHERE table_name IN (
  'PURCHASING_SUPPLIER',
  'PURCHASING_PURCHASEORDER',
  'PURCHASING_PURCHASEORDERITEM'
)
ORDER BY table_name;
```

Confirm the three tables exist.

```sql
SELECT id, name, is_active
FROM purchasing_supplier
WHERE name = 'Metro Components';
```

Confirm deactivation updates `is_active=0` rather than deleting the row.

```sql
SELECT po_number, status, supplier_id, created_by_id
FROM purchasing_purchaseorder
ORDER BY id;
```

Confirm PO numbers start with `PO-` and are unique.

## Deliverable

Only Section 2C backend implementation and tests described above. Stop after migration and supplier endpoint verification, then report:

- What was built
- Commands run and exact results
- Deviations from this prompt
- Open questions

Wait for the user's go-ahead before PO endpoints/actions or any later section.
