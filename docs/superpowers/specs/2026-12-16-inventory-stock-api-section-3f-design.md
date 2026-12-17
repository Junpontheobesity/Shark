# Inventory stock API, section 3F

## Intent

Expose the existing stock receipt, issue, and adjustment services through the
authenticated API, and make stock documents and the immutable ledger
readable to both roles. This completes the backend API layer without changing
stock business rules or persistence.

## Goals and non-goals

- Add three POST stock actions and read-only document, transaction, and
  product-history endpoints.
- Keep authorization explicit and match the approved role matrix.
- Preserve the shared `code`, `message`, `details` error envelope and the
  existing `409` mappings for insufficient stock and over-receipt.
- Do not change models, migrations, stock services, frontend behavior, sales,
  serial tracking, or any posted-stock update/delete behavior.

## Constraints

- Django REST Framework, existing inventory models/services, active-user and
  admin permissions, global pagination, and exception handler are the source
  of implementation patterns.
- Receipt, issue, and adjustment input fields follow the existing service
  signatures: receipt uses `po`; issue uses `reason_code`; adjustment uses
  `note`; each also takes `request_key` and nested `lines`.
- Transaction filters use `product`, `type`, `date_from`, `date_to`, and
  `user`; product and user values are object IDs, and date bounds are
  inclusive.
- Document list results contain headers; document detail includes nested
  ledger lines. This is the selected response shape.

## Approaches

- **Explicit APIViews with serializers (selected):** maps each required path
  directly, makes supported HTTP methods obvious, and calls the existing
  write services without introducing CRUD semantics for immutable stock.
- **A stock-document ViewSet with custom actions:** reuses patterns from
  catalog and purchasing but adds action routing around a resource that must
  not expose updates or deletes. It is not needed for this fixed endpoint
  set.
- **Writing stock operations directly in views:** rejected because it
  duplicates business rules and bypasses the existing atomic/idempotent
  services.

## Implementation outline

Use operation-specific request serializers and read serializers. POST views
validate input, call `receive_stock`, `issue_stock`, or `adjust_stock`, and
serialize the returned document. Read views query the existing models, apply
the specified ledger filters, and use the standard pagination. All routes
require an active authenticated user; adjustment additionally requires admin.
No endpoint will accept PUT, PATCH, or DELETE for stock documents or ledger
transactions.

## Unresolved builder choices

Use the established trailing-slash URL convention and existing pagination
and response conventions. Keep read data limited to existing model fields;
do not add derived stock state or schema fields.
