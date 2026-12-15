# SHARK Section 2B: Category and Product CRUD APIs

## Goal

Implement the approved Section 2B catalog APIs:

- Category and Product CRUD endpoints under `/api/v1/`
- Product search and filtering
- Product pagination with an existing maximum page size
- Product deactivation instead of hard deletion
- Admin full access and storekeeper read-only access
- OpenAPI summaries on every endpoint
- API tests for filters, deactivation, permissions, and unauthenticated requests
- Permission-matrix coverage for catalog writes and reads

Stop after Section 2B. Do not implement suppliers, purchase orders, frontend UI, serial tracking, stock history, sales, or product variants.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
- Relevant design sections:
  - Section 3: BR-12 deactivation and BR-14 low-stock rules
  - Section 4: category and product field types
  - Section 5: endpoints, permissions, pagination, OpenAPI, and error handling
  - Section 8: catalog and low-stock functional requirements
- Existing Section 2A implementation: `backend/apps/catalog/models.py`
- Existing permission and API patterns: `backend/apps/accounts/views.py`, `backend/core/permissions.py`, `backend/core/pagination.py`, `backend/apps/accounts/tests/test_permission_matrix.py`
- Existing Section 2A prompt: `prompts/catalog-section-2a.md`
- Superpowers skills: `using-superpowers`, `brainstorming`

## Existing Code Inspected

- Category and Product models already exist in `backend/apps/catalog/models.py`.
- Product normalization and database constraints already exist in that model.
- The catalog app currently has no serializers, views, URLs, or API tests.
- The root URL configuration includes account routes at `/api/v1/`.
- Shared active-user and admin permissions already exist.
- Shared `StandardPagination` allows `page_size` up to `100`.
- The custom exception handler returns `code`, `message`, and `details` and maps 401/403/400 consistently.
- The existing account permission-matrix tests cover the pattern to extend.

## Decisions and Assumptions

- Use DRF `ModelViewSet` for standard category and product CRUD.
- Category writes are admin-only.
- Product writes are admin-only.
- Both list and detail reads are available to authenticated active admins and storekeepers.
- Storekeeper write attempts return `403 permission_denied`.
- Unauthenticated requests return `401 not_authenticated`.
- Products use `PATCH` for updates and cannot be deleted through the API.
- Deactivation is a `PATCH` update of `is_active=false`; no `DELETE` route is exposed.
- Category deactivation is not defined by the approved design, so categories do not receive an `is_active` field or deactivation action.
- No hard delete route is added for categories or products.
- Category creation and updates reject unknown fields.
- Product creation and updates reject unknown fields.
- Product SKU input is trimmed and uppercased by the existing model save method.
- `tracks_serial` remains in the database model but is out of scope for API exposure in one-week v1.
- `low_stock=true` means active products with `0 < quantity_on_hand <= reorder_level`, exactly as BR-14.
- `low_stock=false` should return all active products? This is ambiguous. The implementation should implement only `low_stock=true` as requested and leave `low_stock=false` without special behavior unless the approved design later specifies it.
- Product `category` filtering matches an exact category ID.
- Search matches case-insensitively across product SKU and name.
- List pagination uses the existing `StandardPagination`; default size is `20`, maximum is `100`.
- OpenAPI summaries are explicit on list, retrieve, create, update, partial update, and destroy/deactivation endpoints that exist.
- No destructive DELETE endpoint is added, even though DRF viewsets expose it by default unless `http_method_names` excludes it.

## Files Likely to Change

- `backend/apps/catalog/serializers.py` (new)
- `backend/apps/catalog/views.py` (new)
- `backend/apps/catalog/urls.py` (new)
- `backend/apps/catalog/tests/test_api.py` (new)
- `backend/apps/accounts/tests/test_permission_matrix.py` (extend)
- `backend/config/urls.py` (include catalog routes)
- `backend/apps/catalog/models.py` only if implementation reveals a mismatch
- `docs/DESIGN.md` only if an approved requirement must be corrected

No frontend files, migrations, supplier files, or stock files are required.

## Implementation Requirements

### URLs

Add:

- `GET/POST /api/v1/categories/`
- `GET/PATCH /api/v1/categories/{id}/`
- `GET/POST /api/v1/products/`
- `GET/PATCH /api/v1/products/{id}/`

Do not add DELETE routes.

Register the catalog URLs under `/api/v1/` in `backend/config/urls.py`.

### Serializers

Create `CategorySerializer` with fields:

- `id`
- `name`
- `description`
- `created_at`
- `updated_at`

Make `id`, `created_at`, and `updated_at` read-only.

Create `ProductSerializer` with fields:

- `id`
- `sku`
- `name`
- `category`
- `description`
- `unit_cost`
- `selling_price`
- `reorder_level`
- `quantity_on_hand`
- `tracks_serial`
- `is_active`
- `created_at`
- `updated_at`

Make `id`, `quantity_on_hand`, `created_at`, and `updated_at` read-only.

Product API writes must not allow changing cached stock or timestamps.
Whether `tracks_serial` is writable can remain as the existing model field, but because serials are deferred the value may stay at the default and should not trigger serial behavior.

Reject unknown fields for create and update.
Trim and require category and product text fields according to normal DRF validation.
Uppercase SKU by relying on the existing `Product.save()` normalization.

### Category ViewSet

- Queryset: all categories ordered by `name`, `id`.
- Read/write permissions: `IsAdmin` for all actions.
- However, approved requirement says storekeepers read categories. Implement read actions as `IsActiveUser`, write actions as `IsAdmin`.
- Remove `destroy` and POST/delete/PUT/DELETE behavior.

Use a thin viewset:

```python
permission_classes = (IsActiveUser,)

def get_permissions(self):
    if self.action in ("create", "update", "partial_update"):
        return [IsAdmin()]
    return [IsActiveUser()]
```

This does not introduce business logic into the viewset.

### Product ViewSet

- Queryset: active and inactive products; storekeeper and admin reads can see both unless `is_active` filtering is applied.
- Read actions use `IsActiveUser`.
- Create and partial update use `IsAdmin`.
- Remove `destroy`, full update, and DELETE behavior.
- Apply search and filters:
  - `search` searches `sku` and `name`
  - `category=<id>` exact category match
  - `low_stock=true` active products with `0 < quantity_on_hand <= reorder_level`
  - `is_active=true|false` exact active state
- Use existing pagination and return normal DRF paginated fields.

DRF filter behavior should use `DjangoFilterBackend` and `SearchFilter`, or an explicit filterset; keep this section small.

### Deactivation

Products are deactivated by:

```http
PATCH /api/v1/products/{id}/
{"is_active": false}
```

The response must contain the updated product with `is_active=false`.
Do not delete the product row or expose `DELETE`.

No category deactivation is specified.

### OpenAPI

Use `drf-spectacular` `extend_schema` on every endpoint exposed by the viewsets.

Minimum summaries:

- Categories: list, retrieve, create, update, partial update
- Products: list, retrieve, create, update, partial update

No destroy endpoint should be registered.

Add filter parameter documentation for product `search`, `category`, `low_stock`, and `is_active` where appropriate.

## Permissions

- Admin may list, retrieve, create, update, and deactivate catalog records.
- Storekeeper may list and retrieve categories and products.
- Storekeeper receives `403` on category/product POST/PATCH.
- Missing or invalid JWT receives `401`.
- Active account and role checks remain centralized in `core.permissions`.
- Every route declares permission behavior explicitly in code.

## Business Rules That Apply

- **BR-12:** Products are deactivated rather than deleted once referenced.
- **BR-14:** Low stock includes only active products where `0 < quantity_on_hand <= reorder_level`.
- The stock cache is not written by catalog CRUD.
- No sales or stock-document behavior is introduced.
- Category deletion remains protected by the existing foreign key if attempted outside the API.

## Error Handling

Preserve the custom one-shape response:

```json
{
  "code": "validation_error",
  "message": "Validation error.",
  "details": {}
}
```

No custom validation implementation is needed beyond DRF and the custom exception handler.

## Acceptance Criteria

- `/api/v1/categories/` and `/api/v1/products/` are reachable.
- Category and product list/detail endpoints support authenticated reads for both roles.
- Admin can create and patch categories and products.
- Storekeeper gets `403` on category and product writes.
- Unauthenticated requests get `401`.
- Category and product DELETE routes do not exist.
- Product can be deactivated with `PATCH`.
- Product row remains in the database after deactivation.
- Search matches SKU and name case-insensitively.
- Exact category filtering works.
- `low_stock=true` returns only active, positive, at-or-below-reorder-level products.
- `is_active=true|false` filters the active state.
- Pagination returns the standard page shape and rejects `page_size` values above `100` by capping to `100`.
- OpenAPI includes explicit summaries and filter parameters.
- No stock quantities or timestamps can be set through product writes.
- Existing account endpoint behavior remains intact.

## Tests

Add `backend/apps/catalog/tests/test_api.py` with focused Django TestCase/APIClient tests.

Required coverage:

- Category/product list and detail reads for admin and storekeeper
- Storekeeper write denied for category POST/PATCH
- Storekeeper write denied for product POST/PATCH
- Unauthenticated list/detail/create/write requests receive `401`
- Admin can create category and product
- Admin can patch category
- Admin can deactivate product
- Deactivation keeps the product row and sets `is_active=false`
- Search matches SKU and name
- Category filter matches exact category
- Low-stock filter returns only active low-stock products
- Low-stock filter excludes out-of-stock and inactive products
- `is_active=true|false` filters correctly
- Pagination default and `page_size` cap behavior
- DELETE returns `405` or route is absent as `404` (only no hard deletion is accepted)
- OpenAPI schema contains endpoint summaries and filter parameters

Extend `backend/apps/accounts/tests/test_permission_matrix.py` with catalog endpoint rows.

The matrix should include:

- Storekeeper denied POST/PATCH category and product
- Storekeeper allowed GET category and product lists/details
- Unauthenticated denied GET/POST/PATCH category and product routes
- Admin allowed category and product list/detail/create/PATCH

Use the existing `assert_error` pattern and JWT setup.

## Checks to Run

From `backend/`:

1. `python manage.py check`
2. `python manage.py makemigrations --check --dry-run` only if models change
3. `python manage.py test apps.catalog.tests.test_api apps.accounts.tests.test_permission_matrix`
4. `python -m pytest apps/catalog/tests/test_api.py apps/accounts/tests/test_permission_matrix.py -v`
5. `python manage.py spectacular --file schema.yml`
6. Confirm no migrations are generated unexpectedly.

After implementation, run the repository-required frontend checks only if frontend files change. They do not change in this section.

## Exact Manual Test Steps

### Postman Setup

Create an access token for the admin and storekeeper using the existing login endpoint:

```http
POST /api/v1/auth/login/
Authorization: none
Content-Type: application/json

{
  "username": "<admin-username>",
  "password": "<password>"
}
```

Use `<access-token>` in:

```http
Authorization: Bearer <access-token>
```

### Admin Creates a Category

```http
POST /api/v1/categories/
Authorization: Bearer <admin-access-token>
Content-Type: application/json

{
  "name": "Audio",
  "description": "Headphones and speakers"
}
```

Expected: `201`, category response fields, and no `500`.

### Admin Creates a Product

```http
POST /api/v1/products/
Authorization: Bearer <admin-access-token>
Content-Type: application/json

{
  "sku": "  spk-001  ",
  "name": "Bluetooth Speaker",
  "category": <category-id>,
  "description": "Portable speaker",
  "unit_cost": "25.00",
  "selling_price": "39.99",
  "reorder_level": 5,
  "tracks_serial": 0,
  "is_active": true
}
```

Expected: `201`, normalized SKU `SPK-001`, and `quantity_on_hand=0`.

### Storekeeper Reads

```http
GET /api/v1/categories/
Authorization: Bearer <storekeeper-access-token>
```

```http
GET /api/v1/products/?search=speaker&category=<category-id>&low_stock=true&is_active=true&page_size=100
Authorization: Bearer <storekeeper-access-token>
```

Expected: `200` and standard paginated response.

### Storekeeper Writes

```http
POST /api/v1/categories/
Authorization: Bearer <storekeeper-access-token>
Content-Type: application/json

{"name": "Blocked"}
```

Expected: `403` with `code=permission_denied`.

Repeat with product POST and category/product PATCH; each should be `403`.

### Unauthenticated Requests

Call category and product list/detail/create/PATCH without an Authorization header.

Expected:

- Reads and writes: `401`
- Response: `code=not_authenticated`

### Deactivate a Product

```http
PATCH /api/v1/products/<product-id>/
Authorization: Bearer <admin-access-token>
Content-Type: application/json

{"is_active": false}
```

Expected: `200`, `is_active=false`, and a later `GET` detail still returns the product.

### SQL Developer

Run:

```sql
SELECT id, sku, name, is_active, quantity_on_hand, reorder_level
FROM catalog_product
WHERE sku = 'SPK-001';
```

Confirm the deactivated product row still exists and `is_active=0`.
