# SHARK Section 5A: Seed Demo Management Command

## Goal

Add a Django management command named `seed_demo` that creates realistic electronics inventory demo data for the existing SHARK services and reports the totals needed to verify the dashboard.

The command must be idempotent and must create data only through real service functions. It must not create categories, suppliers, products, purchase orders, stock documents, or ledger rows by raw SQL or bare model writes.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design:
  - `docs/DESIGN.md` section 7 for dashboard totals and data definitions
  - `docs/DESIGN.md` section 12 open items
  - `docs/DESIGN.md` section 3 business rules BR-01 through BR-15
  - `docs/DESIGN.md` section 4 database design
- Existing command pattern:
  - `backend/apps/inventory/management/commands/verify_stock.py`
- Existing implementation prompts:
  - `prompts/inventory-stock-section-3b-services.md`
  - `prompts/inventory-stock-section-3c-receive.md`
  - `prompts/purchase-orders-section-4b.md`

No project-local `.agents/skills/` directory is currently present, so no repository skill file was available to read.

## Existing Code Inspected

- `backend/apps/catalog/models.py`
- `backend/apps/catalog/serializers.py`
- `backend/apps/catalog/views.py`
- `backend/apps/purchasing/models.py`
- `backend/apps/purchasing/services.py`
- `backend/apps/purchasing/serializers.py`
- `backend/apps/inventory/models.py`
- `backend/apps/inventory/services.py`
- `backend/apps/inventory/serializers.py`
- `backend/apps/accounts/models.py`
- `backend/apps/inventory/management/commands/verify_stock.py`

## Decisions and Assumptions

- Idempotency is the reset behavior for this command; no destructive reset mode is added.
- Demo records are identifiable by fixed SKUs and fixed names. The command may use a stable demo namespace such as `DEMO-` for products and explicit demo supplier/category names.
- Re-running the command must not create duplicate catalog records, POs, stock documents, or ledger lines.
- Use the first active `ADMIN` user as the service actor. If none exists, print a clear `CommandError` and stop; do not create a demo user or login credentials.
- Existing PO and inventory services are authoritative. Catalog and supplier writes need thin service functions because those apps currently have no catalog/supplier service modules.
- Use stable request keys derived from fixed demo identifiers, so inventory service retries remain idempotent.
- Spread receipt and issue documents across a deterministic 60-day schedule. The command may extend inventory service signatures with an internal optional timestamp parameter used only by the seed command; approved API payloads must not expose this parameter.
- Until confirmed otherwise, stock values use the existing design placeholder `$` and timestamps use Django `TIME_ZONE=UTC`.
- No user-facing frontend, dashboard endpoint, sales model, serial tracking, migration, or schema change is in scope.

## Files Likely to Change

- Create: `backend/apps/inventory/management/commands/seed_demo.py`
- Potentially create:
  - `backend/apps/catalog/services.py`
  - `backend/apps/purchasing/services.py` may remain unchanged if suppliers are added through a catalog service module
- Potentially modify:
  - `backend/apps/purchasing/services.py` for demo-safe date handling only if required
  - `backend/apps/inventory/services.py` for optional internal timestamps only if required
- Add focused tests under `backend/apps/inventory/tests/test_commands.py` or a dedicated command test module.
- Update no database design document unless a migration or column is introduced.

## Implementation Requirements

### 1. Demo catalog

Create or reuse exactly these four category names:

- Phones
- Laptops
- Accessories
- Audio

Create about 30 active products across those categories with:

- realistic electronics names and unique SKU values
- a `DEMO-` SKU prefix
- positive or realistic unit cost values
- selling prices above cost
- reorder levels
- `tracks_serial=False`
- short product descriptions

Create 3 to 4 active suppliers with realistic names and contact details.

Catalog writes must use new small catalog/supplier service functions rather than direct model creation in the command. The service functions must reuse or update existing demo records safely and enforce the existing model constraints.

### 2. Initial stock

Use purchase-order creation and receive services, not direct quantity or ledger writes, to establish stock.

Create enough received POs and receipts to produce realistic on-hand quantities, including:

- several products below reorder level
- several products at exactly zero
- enough healthy stock to make low-stock and stock-value widgets meaningful

Issues must be performed through `issue_stock` with these mandatory reasons:

- `SALE`
- `DAMAGED_LOST`
- `RETURN_TO_SUPPLIER`
- `INTERNAL_USE`

Spread receipts and issues over the last 60 days deterministically, while preserving service invariants and stock availability.

### 3. Purchase-order statuses

Create POs representing every approved status:

- `DRAFT`
- `ORDERED`
- `PARTIALLY_RECEIVED`
- `RECEIVED`
- `CANCELLED`

Use:

- `create_po`
- `mark_ordered`
- `receive_stock`
- `cancel`

for the corresponding lifecycle transitions. Do not set `PurchaseOrder.status` directly.

Create at least one partial PO and ensure its received quantities remain below ordered quantities.

Create at least one cancelled PO from a valid pre-received state.

### 4. Adjustments

Create a few `ADJUSTMENT` documents through `adjust_stock` using an admin actor and clear notes.

Adjustments must produce valid signed differences and must never drive stock below zero.

### 5. Idempotency

The command must be safe to run twice in sequence.

Use stable request keys for every stock action. The inventory service's existing idempotency must be sufficient to replay without duplicate document or ledger writes.

Catalog and PO replay must be guarded by stable demo identifiers and/or lookups. A rerun must not create duplicate POs or change existing on-hand quantities through duplicate services.

The command must verify or repair cache consistency with `verify_stock_cache(repair=True)` only after its own demo stock is established. It must not bypass or rewrite the ledger.

### 6. Summary

Print a short final summary containing at least:

- stock value: active products, using `quantity_on_hand * unit_cost`
- low-stock count: `0 < quantity_on_hand <= reorder_level`
- out-of-stock count: `quantity_on_hand = 0`
- open PO count: `ORDERED` plus `PARTIALLY_RECEIVED`

Optionally include a compact retail value and demo record counts.

The summary must use Django's output styling, and the command must remain usable in local development.

### 7. Timestamp handling

No stock transaction may be created with a timestamp outside the actual service workflow.

Prefer an internal optional timestamp argument in `receive_stock`, `issue_stock`, and `adjust_stock`, with the service setting the document and transaction timestamps as part of the same atomic operation.

Do not expose this argument in DRF serializers or HTTP endpoints.

If that approach would expand the public service contract unnecessarily, the command may derive only metadata timestamps after service calls, but it must not write quantities, PO quantities/statuses, or ledger lines outside the real services.

This decision must be described in the implementation prompt and reported as a deviation if changed.

## Business Rules

- `stock_transactions` remains the only audit trail and is never edited or deleted by the command.
- Every stock change remains atomic with its cached quantity.
- Receipts only come from `ORDERED` or `PARTIALLY_RECEIVED` POs.
- Receiving cannot exceed PO outstanding quantity.
- Issues require a valid reason and cannot exceed on-hand stock.
- Adjustments are admin-only and use counted quantity plus a note.
- Negative stock is forbidden.
- Purchase orders and stock documents remain immutable after posting; no reversals or direct status edits are used outside the service layer.
- Serial tracking remains out of scope.
- Sales recording remains out of scope.

## Security and Role Requirements

- The management command requires no HTTP role input.
- It resolves only an active admin for admin-only services.
- It must not accept or store credentials.
- It must not expose demo credentials or secrets.
- Existing backend permission checks remain unchanged.

## Acceptance Criteria

- [ ] `python manage.py seed_demo` creates the four categories and about 30 active demo products.
- [ ] 3 to 4 suppliers are created or reused.
- [ ] POs exist in DRAFT, ORDERED, PARTIALLY_RECEIVED, RECEIVED, and CANCELLED statuses.
- [ ] Receipts and issues cover a 60-day span.
- [ ] Issues include all four reason codes.
- [ ] Several adjustments are posted with valid notes.
- [ ] Several active products are low stock and several are out of stock.
- [ ] No stock document or ledger write bypasses `receive_stock`, `issue_stock`, or `adjust_stock`.
- [ ] Running the command twice does not duplicate demo POs, stock documents, ledger lines, or change stock totals.
- [ ] The command prints stock value, low-stock count, out-of-stock count, and open PO count.
- [ ] `verify_stock_cache(repair=True)` reports no mismatches or the command fails clearly if mismatches remain.
- [ ] No migration or frontend change is added.

## Checks

From `backend`:

```powershell
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test apps.inventory.tests.test_commands
python manage.py seed_demo
python manage.py seed_demo
python manage.py verify_stock --repair
```

If there is no command test module, add focused tests for:

- running twice is idempotent
- all four issue reasons exist
- all five PO statuses exist
- low-stock and out-of-stock totals are present
- summary totals match ORM calculations
- no negative stock or ledger/cache mismatch remains

## Exact Manual Test Steps After Implementation

1. Start the local Oracle database and ensure the Django schema is migrated.
2. Ensure at least one active Admin user exists:

   ```powershell
   python manage.py shell
   ```

   ```python
   from apps.accounts.models import User
   print(list(User.objects.filter(role=User.Role.ADMIN, is_active=True).values_list("username", flat=True)))
   ```

3. From `backend`, run:

   ```powershell
   python manage.py seed_demo
   ```

4. Record the printed stock value, low-stock count, out-of-stock count, and open PO count.
5. Run `python manage.py seed_demo` again and confirm the totals are unchanged.
6. Run:

   ```powershell
   python manage.py verify_stock --repair
   ```

   Confirm no mismatches remain.
7. In SQL Developer, verify demo-only rows and totals:

   ```sql
   SELECT COUNT(*) AS demo_product_count
   FROM products
   WHERE sku LIKE 'DEMO-%';

   SELECT status, COUNT(*) AS po_count
   FROM purchase_orders
   WHERE po_number IS NOT NULL
   GROUP BY status
   ORDER BY status;

   SELECT reason_code, COUNT(*) AS issue_count
   FROM stock_documents
   WHERE doc_type = 'ISSUE'
   GROUP BY reason_code
   ORDER BY reason_code;

   SELECT
     SUM(quantity_on_hand * unit_cost) AS stock_value,
     SUM(CASE
       WHEN quantity_on_hand > 0
        AND quantity_on_hand <= reorder_level
       THEN 1 ELSE 0
     END) AS low_stock_count,
     SUM(CASE WHEN quantity_on_hand = 0 THEN 1 ELSE 0 END) AS out_of_stock_count
   FROM products
   WHERE is_active = 1
     AND sku LIKE 'DEMO-%';
   ```

8. Watch the Django terminal for command errors.
9. Open the dashboard if it has been implemented and confirm the hand totals match the printed summary.
