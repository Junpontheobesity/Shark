# SHARK Section 2A: Category and Product Models

## Goal

Implement the approved Section 2A catalog data models:

- `Category`
- `Product`
- Oracle-compatible Django migrations for both models
- Database constraints for prices, reorder level, stock quantity, serial tracking, and SKU uniqueness
- Model-level SKU normalization
- Focused model tests for the requested database and normalization behaviors

Stop after Section 2A. Do not implement catalog API endpoints, serializers, services, supplier models, or frontend UI in this section.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
- Relevant design sections:
  - Section 2: catalog and deactivation decisions
  - Section 3: `BR-12` deactivation and `BR-14` low-stock rules
  - Section 4: categories and products, field types, constraints, indexes, and foreign-key conventions
- Existing project prompt patterns in `prompts/users-section-1e.md`
- Superpowers skills: `using-superpowers`, `brainstorming`, `writing-plans`

## Existing Code Inspected

- Catalog app configuration at `backend/apps/catalog/apps.py`
- The catalog app currently contains no `models.py`, migrations, serializers, views, or tests.
- Account model style at `backend/apps/accounts/models.py`
- Existing migration style at `backend/apps/accounts/migrations/0001_initial.py`
- Django test settings in `backend/config/settings/dev.py` and `pytest.ini`

## Decisions and Assumptions

- Category and Product are the only database models to add in this section.
- Use Django model fields and constraints that map to the approved Oracle types.
- Category deletion is blocked automatically by `PROTECT` when referenced by products.
- Product deletion behavior is not changed or exposed in this section.
- `tracks_serial` exists in the model with a default of `0` and a 0/1 `CheckConstraint`, but it is not exposed by any API because no API exists in this section.
- The SKU is trimmed and uppercased before save/create so direct model writes also normalize it.
- The implementation does not add suppliers in this section.
- A category is flat; no parent or nesting field is added.
- `quantity_on_hand` defaults to `0`.
- Use generated Django migration names and migrate the local configured Oracle database after migration generation.

## Files Likely to Change

- `backend/apps/catalog/models.py` (new)
- `backend/apps/catalog/migrations/0001_initial.py` (generated)
- `backend/apps/catalog/migrations/__init__.py` (new, if absent)
- `backend/apps/catalog/tests/__init__.py` (new)
- `backend/apps/catalog/tests/test_models.py` (new)
- `docs/DESIGN.md` only if the implementation reveals an approved design mismatch; no mismatch is expected

Do not change account, purchasing, inventory, reports, or frontend files in this section.

## Implementation Requirements

### Category Model

Create `apps.catalog.models.Category` with:

- `name`: `CharField(max_length=100, unique=True, blank=False, null=False)`
- `description`: `CharField(max_length=255, blank=True, null=True)`
- `created_at` and `updated_at`: Django `DateTimeField`, with `auto_now_add=True` and `auto_now=True`
- `__str__` returning the category name

Define no extra category constraints beyond the approved unique name constraint.

### Product Model

Create `apps.catalog.models.Product` with:

- `sku`: `CharField(max_length=50, unique=True, blank=False, null=False)`
- `name`: `CharField(max_length=200, blank=False, null=False)`
- `category`: `ForeignKey(Category, on_delete=models.PROTECT, related_name="products")`
- `description`: `CharField(max_length=1000, blank=True, null=True)` or a `TextField` only if not contradicted by the approved `VARCHAR2(1000)` design
- `unit_cost`: decimal field mapped to `NUMBER(12,2)`, non-negative
- `selling_price`: decimal field mapped to `NUMBER(12,2)`, non-negative
- `reorder_level`: integer field, non-negative
- `quantity_on_hand`: integer field, non-negative, default `0`
- `tracks_serial`: boolean field or `SmallIntegerField` mapped to Oracle `NUMBER(1)`, default `0`, constrained to 0 or 1
- `is_active`: boolean field, default `True`
- `created_at` and `updated_at`: Django `DateTimeField`, with `auto_now_add=True` and `auto_now=True`
- `__str__` returning the SKU and name or a clear equivalent

Use decimal fields with `max_digits=12, decimal_places=2`.
Use integer fields for the approved quantity and reorder-level types.
Use `models.PositiveIntegerField` only as field validation is not sufficient; the requested database constraint must still be explicit.

### SKU Normalization

Normalize `sku` in `Product.save()`:

1. Trim leading and trailing whitespace.
2. Uppercase it.
3. Assign the normalized value.

Apply normalization on create and update. Do not expose `tracks_serial` or add any catalog API in this section.

### Foreign Keys

- `Product.category` must use `on_delete=models.PROTECT`.
- Add a database index for the category foreign key.
- Add a database index for `products (name)` if the declared Django model/index mapping can create it.

### Database Constraints

Declare constraints with Django `CheckConstraint` and `UniqueConstraint`.

Required constraints:

- `catalog_category_name_uniq`: unique constraint on `Category.name`
- `catalog_product_sku_uniq`: unique constraint on `Product.sku`
- `catalog_product_unit_cost_gte_zero`: `unit_cost >= 0`
- `catalog_product_selling_price_gte_zero`: `selling_price >= 0`
- `catalog_product_reorder_level_gte_zero`: `reorder_level >= 0`
- `catalog_product_quantity_gte_zero`: `quantity_on_hand >= 0`
- `catalog_product_tracks_serial_valid`: `tracks_serial in (0, 1)`

Use `models.UniqueConstraint(fields=["name"], name="catalog_category_name_uniq")` for category uniqueness.
Use `models.UniqueConstraint(fields=["sku"], name="catalog_product_sku_uniq")` for SKU uniqueness.

### Migration

Generate a migration after models are complete:

```powershell
cd backend
python manage.py makemigrations catalog
```

Then migrate the configured Oracle database:

```powershell
python manage.py migrate
```

Do not use SQLite or mock database settings for migration verification.

## Security Requirements

This section is model-only.

- No catalog route is added.
- No catalog permission is declared or changed.
- No role may call an API that does not exist yet.
- No secrets or Oracle credentials may be added to tracked files.
- Keep all existing authentication and permission behavior unchanged.

## Business Rules That Apply

- **BR-12:** Products are not deleted once referenced; foreign keys use `PROTECT`. Category deletion must be blocked if products reference the category.
- **BR-14:** Low-stock and out-of-stock status will use `quantity_on_hand` and `reorder_level`, but no low-stock API or UI is implemented in this section.
- The stock ledger remains authoritative; this section only introduces the cached `quantity_on_hand` field.
- No sales, serial-number tracking, suppliers, purchase orders, or stock transactions are implemented.

## Acceptance Criteria

- The catalog app defines exactly `Category` and `Product` for Section 2A.
- Category and Product table/model field names match the approved design.
- Negative `unit_cost` is rejected by a database constraint.
- Negative `selling_price` is also rejected by a database constraint.
- Negative `reorder_level` is rejected by a database constraint.
- Negative `quantity_on_hand` is rejected by a database constraint.
- `quantity_on_hand` defaults to `0`.
- `tracks_serial` accepts only `0` or `1`.
- Duplicate SKU values are rejected by a database constraint, including after normalization.
- SKU input is trimmed and uppercased before save.
- Duplicate category names are rejected.
- Deleting a category that has products raises `ProtectedError`.
- Existing account migration behavior remains intact.
- The migration applies successfully to the configured Oracle database.

## Tests

Create `backend/apps/catalog/tests/test_models.py` with focused Django `TestCase` tests.

Required tests:

- `test_negative_cost_rejected`
- `test_negative_quantity_on_hand_rejected`
- `test_duplicate_sku_rejected`
- `test_sku_normalization`
- `test_deleting_category_with_products_is_blocked`

Use `IntegrityError` inside `transaction.atomic()` for check and unique constraint failures.
Use `ProtectedError` for category deletion.
For SKU normalization, test input such `"  abc-123  "` becomes `"ABC-123"`.

The tests may also cover:

- negative selling price
- negative reorder level
- `tracks_serial` invalid value
- quantity default
- duplicate category name

Do not add API tests in this section.

## Checks to Run

After implementation:

1. `python manage.py check`
2. `python manage.py makemigrations --check --dry-run catalog`
3. `python manage.py test apps.catalog.tests.test_models`
4. `python -m pytest apps/catalog/tests/test_models.py -v`
5. Confirm migration `0001_initial.py` exists and contains all requested constraints.
6. Confirm no secret values were added to tracked files.
7. Verify Oracle table and constraint definitions in SQL Developer.

Run the backend commands from `backend/`.

## Exact Manual Test Steps

### Django Shell

From `backend/`, run:

```powershell
python manage.py shell
```

Create a category and product:

```python
from apps.catalog.models import Category, Product

category = Category.objects.create(name="Phones", description="Mobile devices")
product = Product.objects.create(
    sku="  abc-123  ",
    name="Phone 1",
    category=category,
    unit_cost="299.00",
    selling_price="399.00",
    reorder_level=5,
)

print(product.sku)  # ABC-123
print(product.quantity_on_hand)  # 0
```

Deleting the category:

```python
from django.db.models.deletion import ProtectedError

try:
    category.delete()
except ProtectedError:
    print("Category is protected")
```

### Negative Cost

Attempt to create a product with `unit_cost="-1.00"` and verify Django raises `IntegrityError` due to the database check constraint.

### Negative Quantity

Attempt to create a product with `quantity_on_hand=-1` and verify Django raises `IntegrityError`.

### Duplicate SKU

Create one product with `"dup-sku"` and another with `" DUP-SKU "`; verify the second insert raises `IntegrityError`.

### SQL Developer

Run:

```sql
SELECT table_name
FROM user_tables
WHERE table_name IN ('CATALOG_CATEGORY', 'CATALOG_PRODUCT')
ORDER BY table_name;

SELECT constraint_name, constraint_type, search_condition
FROM user_constraints
WHERE table_name IN ('CATALOG_CATEGORY', 'CATALOG_PRODUCT')
ORDER BY table_name, constraint_name;

SELECT id, name, description
FROM catalog_category;

SELECT id, sku, name, category_id, unit_cost, selling_price,
       reorder_level, quantity_on_hand, tracks_serial, is_active
FROM catalog_product;
```

Confirm:

- Both catalog tables exist.
- Check constraints exist for cost, price, reorder level, quantity, and tracks_serial.
- A unique constraint exists for category name and product SKU.
- The normalized SKU appears in uppercase.
- Attempting to delete a category with a product is blocked.
