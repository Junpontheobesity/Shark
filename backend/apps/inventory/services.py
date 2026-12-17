from django.db import IntegrityError, transaction
from django.db.models import Sum
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.accounts.models import User
from apps.catalog.models import Product
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem
from core.exceptions import InsufficientStock, InvalidStatusTransition, OverReceipt

from .models import StockDocument, StockTransaction


_STOCK_ROLES = (User.Role.ADMIN, User.Role.STOREKEEPER)


def _require_actor(actor, allowed_roles):
    if (
        actor is None
        or not actor.is_active
        or actor.role not in allowed_roles
    ):
        raise PermissionDenied()


def _require_request_key(request_key):
    if not isinstance(request_key, str) or not request_key or len(request_key) > 64:
        raise ValidationError(
            {"request_key": ["A request key of at most 64 characters is required."]}
        )


def _as_id(value, field):
    value = getattr(value, "pk", value)
    if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
        raise ValidationError({field: ["A valid object identifier is required."]})
    return value


def _positive_quantity(value, field):
    if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
        raise ValidationError({field: ["Quantity must be a positive integer."]})
    return value


def _product_lines(lines, quantity_field):
    if not isinstance(lines, (list, tuple)) or not lines:
        raise ValidationError({"lines": ["At least one line is required."]})

    normalized = []
    seen_product_ids = set()
    for line in lines:
        if not isinstance(line, dict) or "product" not in line:
            raise ValidationError({"lines": ["Each line must identify a product."]})
        product_id = _as_id(line["product"], "lines")
        if product_id in seen_product_ids:
            raise ValidationError({"lines": ["Duplicate products are not allowed."]})
        seen_product_ids.add(product_id)
        normalized.append(
            (product_id, _positive_quantity(line.get(quantity_field), quantity_field))
        )
    return normalized


def _receipt_lines(lines):
    if not isinstance(lines, (list, tuple)) or not lines:
        raise ValidationError({"lines": ["At least one line is required."]})

    normalized = []
    seen_item_ids = set()
    for line in lines:
        if not isinstance(line, dict) or "po_item" not in line:
            raise ValidationError({"lines": ["Each line must identify a PO item."]})
        po_item_id = _as_id(line["po_item"], "lines")
        if po_item_id in seen_item_ids:
            raise ValidationError({"lines": ["Duplicate PO items are not allowed."]})
        seen_item_ids.add(po_item_id)
        normalized.append(
            (po_item_id, _positive_quantity(line.get("quantity"), "quantity"))
        )
    return normalized


def _adjustment_lines(lines):
    if not isinstance(lines, (list, tuple)) or not lines:
        raise ValidationError({"lines": ["At least one line is required."]})

    normalized = []
    seen_product_ids = set()
    for line in lines:
        if not isinstance(line, dict) or "product" not in line:
            raise ValidationError({"lines": ["Each line must identify a product."]})
        product_id = _as_id(line["product"], "lines")
        if product_id in seen_product_ids:
            raise ValidationError({"lines": ["Duplicate products are not allowed."]})
        seen_product_ids.add(product_id)
        counted_quantity = line.get("counted_quantity")
        if (
            isinstance(counted_quantity, bool)
            or not isinstance(counted_quantity, int)
            or counted_quantity < 0
        ):
            raise ValidationError(
                {"counted_quantity": ["Counted quantity must be a nonnegative integer."]}
            )
        normalized.append((product_id, counted_quantity))
    return normalized


def _lock_products(product_ids):
    products = list(
        Product.objects.select_for_update()
        .filter(id__in=product_ids)
        .order_by("id")
    )
    if len(products) != len(product_ids):
        raise ValidationError({"lines": ["One or more products do not exist."]})
    if any(not product.is_active for product in products):
        raise ValidationError({"lines": ["All products must be active."]})
    return {product.id: product for product in products}


def _find_request_document(request_key):
    return StockDocument.objects.filter(request_key=request_key).first()


def _run_idempotent(request_key, write):
    existing = _find_request_document(request_key)
    if existing is not None:
        return existing

    try:
        with transaction.atomic():
            existing = _find_request_document(request_key)
            if existing is not None:
                return existing
            return write()
    except IntegrityError:
        existing = _find_request_document(request_key)
        if existing is not None:
            return existing
        raise


def verify_stock_cache(*, repair: bool = False) -> list[dict]:
    mismatches = []
    products = Product.objects.order_by("id").only(
        "id",
        "sku",
        "quantity_on_hand",
    )
    ledger_totals = dict(
        StockTransaction.objects.values("product_id")
        .annotate(quantity=Sum("quantity_change"))
        .values_list("product_id", "quantity")
    )
    for product in products:
        ledger_quantity = ledger_totals.get(product.id, 0)
        if product.quantity_on_hand != ledger_quantity:
            mismatches.append(
                {
                    "id": product.id,
                    "sku": product.sku,
                    "cached": product.quantity_on_hand,
                    "ledger": ledger_quantity,
                }
            )

    if not repair:
        return mismatches

    if not mismatches:
        return []

    mismatch_ids = [record["id"] for record in mismatches]
    repaired = []
    with transaction.atomic():
        products = list(
            Product.objects.select_for_update()
            .filter(id__in=mismatch_ids)
            .order_by("id")
            .only("id", "sku", "quantity_on_hand")
        )
        for product in products:
            ledger_quantity = (
                StockTransaction.objects.filter(product_id=product.id).aggregate(
                    quantity=Sum("quantity_change")
                )["quantity"]
                or 0
            )
            if product.quantity_on_hand == ledger_quantity:
                continue
            old_quantity = product.quantity_on_hand
            product.quantity_on_hand = ledger_quantity
            product.save(update_fields=["quantity_on_hand", "updated_at"])
            repaired.append(
                {
                    "id": product.id,
                    "sku": product.sku,
                    "cached": old_quantity,
                    "ledger": ledger_quantity,
                    "repaired": True,
                }
            )
    return repaired


def issue_stock(
    *,
    actor: User,
    request_key: str,
    reason_code: str,
    lines: list[dict],
) -> StockDocument:
    _require_actor(actor, _STOCK_ROLES)
    _require_request_key(request_key)
    try:
        with transaction.atomic():
            existing = _find_request_document(request_key)
            if existing is not None:
                return existing

            if reason_code not in dict(StockDocument.ReasonCode.choices):
                raise ValidationError(
                    {"reason_code": ["A valid reason code is required."]}
                )

            normalized_lines = _product_lines(lines, "quantity")
            product_ids = sorted(
                product_id for product_id, _ in normalized_lines
            )
            products = _lock_products(product_ids)

            existing = _find_request_document(request_key)
            if existing is not None:
                return existing

            for product_id, quantity in normalized_lines:
                product = products[product_id]
                if product.quantity_on_hand < quantity:
                    raise InsufficientStock(
                        detail={
                            "product_id": product_id,
                            "available": product.quantity_on_hand,
                            "requested": quantity,
                        }
                    )

            document = StockDocument.objects.create(
                doc_type=StockDocument.DocumentType.ISSUE,
                reason_code=reason_code,
                request_key=request_key,
                created_by=actor,
            )
            for product_id, quantity in normalized_lines:
                product = products[product_id]
                balance_after = product.quantity_on_hand - quantity
                StockTransaction.objects.create(
                    doc=document,
                    product=product,
                    quantity_change=-quantity,
                    balance_after=balance_after,
                    unit_cost=product.unit_cost,
                )
                product.quantity_on_hand = balance_after
                product.save(update_fields=["quantity_on_hand", "updated_at"])
            return document
    except IntegrityError:
        existing = _find_request_document(request_key)
        if existing is not None:
            return existing
        raise


def receive_stock(
    *,
    actor: User,
    po: PurchaseOrder,
    request_key: str,
    lines: list[dict],
) -> StockDocument:
    _require_actor(actor, _STOCK_ROLES)
    _require_request_key(request_key)
    try:
        with transaction.atomic():
            existing = _find_request_document(request_key)
            if existing is not None:
                return existing

            po_id = _as_id(po, "po")
            normalized_lines = _receipt_lines(lines)
            requested_item_ids = [
                po_item_id for po_item_id, _ in normalized_lines
            ]

            locked_pos = list(
                PurchaseOrder.objects.select_for_update().filter(id=po_id)
            )
            if not locked_pos:
                raise ValidationError({"po": ["Purchase order not found."]})
            locked_po = locked_pos[0]

            requested_item_products = dict(
                PurchaseOrderItem.objects.filter(
                    id__in=requested_item_ids,
                    po_id=locked_po.id,
                )
                .order_by("id")
                .values_list("id", "product_id")
            )
            if len(requested_item_products) != len(requested_item_ids):
                raise ValidationError(
                    {"lines": ["All lines must belong to this purchase order."]}
                )

            products = _lock_products(
                sorted(set(requested_item_products.values()))
            )
            po_items = list(
                PurchaseOrderItem.objects.select_for_update()
                .filter(po_id=locked_po.id)
                .order_by("id")
            )
            item_map = {item.id: item for item in po_items}
            existing = _find_request_document(request_key)
            if existing is not None:
                return existing

            allowed_statuses = (
                PurchaseOrder.Status.ORDERED,
                PurchaseOrder.Status.PARTIALLY_RECEIVED,
            )
            if locked_po.status not in allowed_statuses:
                raise InvalidStatusTransition(
                    current_status=locked_po.status,
                    requested_action="receive",
                )

            for item_id, quantity in normalized_lines:
                item = item_map[item_id]
                outstanding = item.quantity_ordered - item.quantity_received
                if quantity > outstanding:
                    raise OverReceipt(
                        detail={
                            "po_item_id": item_id,
                            "outstanding": outstanding,
                            "requested": quantity,
                        }
                    )

            document = StockDocument.objects.create(
                doc_type=StockDocument.DocumentType.RECEIPT,
                po=locked_po,
                request_key=request_key,
                created_by=actor,
            )
            for item_id, quantity in normalized_lines:
                item = item_map[item_id]
                product = products[item.product_id]
                balance_after = product.quantity_on_hand + quantity
                StockTransaction.objects.create(
                    doc=document,
                    product=product,
                    quantity_change=quantity,
                    balance_after=balance_after,
                    unit_cost=item.unit_cost,
                    po_item=item,
                )
                product.quantity_on_hand = balance_after
                product.unit_cost = item.unit_cost
                product.save(
                    update_fields=["quantity_on_hand", "unit_cost", "updated_at"]
                )
                item.quantity_received += quantity
                item.save(update_fields=["quantity_received"])

            if all(
                item.quantity_received == item.quantity_ordered
                for item in po_items
            ):
                locked_po.status = PurchaseOrder.Status.RECEIVED
            else:
                locked_po.status = PurchaseOrder.Status.PARTIALLY_RECEIVED
            locked_po.save(update_fields=["status", "updated_at"])
            return document
    except IntegrityError:
        existing = _find_request_document(request_key)
        if existing is not None:
            return existing
        raise


def adjust_stock(
    *,
    actor: User,
    request_key: str,
    note: str,
    lines: list[dict],
) -> StockDocument:
    _require_actor(actor, (User.Role.ADMIN,))
    _require_request_key(request_key)
    existing = _find_request_document(request_key)
    if existing is not None:
        return existing
    if not isinstance(note, str) or not note.strip() or len(note) > 500:
        raise ValidationError({"note": ["A note of at most 500 characters is required."]})

    normalized_lines = _adjustment_lines(lines)
    product_ids = sorted(product_id for product_id, _ in normalized_lines)

    def write():
        products = _lock_products(product_ids)
        existing_document = _find_request_document(request_key)
        if existing_document is not None:
            return existing_document

        changes = []
        for product_id, counted_quantity in normalized_lines:
            product = products[product_id]
            quantity_change = counted_quantity - product.quantity_on_hand
            if quantity_change == 0:
                raise ValidationError(
                    {"lines": ["Counted quantity matches current stock; no adjustment is needed."]}
                )
            changes.append((product, counted_quantity, quantity_change))

        document = StockDocument.objects.create(
            doc_type=StockDocument.DocumentType.ADJUSTMENT,
            note=note.strip(),
            request_key=request_key,
            created_by=actor,
        )
        for product, counted_quantity, quantity_change in changes:
            StockTransaction.objects.create(
                doc=document,
                product=product,
                quantity_change=quantity_change,
                balance_after=counted_quantity,
                unit_cost=product.unit_cost,
            )
            product.quantity_on_hand = counted_quantity
            product.save(update_fields=["quantity_on_hand", "updated_at"])
        return document

    return _run_idempotent(request_key, write)
