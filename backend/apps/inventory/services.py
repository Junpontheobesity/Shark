import hashlib
import json

from django.db import IntegrityError, transaction
from django.db.models import Count, Sum
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.accounts.models import User
from apps.catalog.models import Product
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem
from core.exceptions import (
    DuplicateSerial,
    IdempotencyConflict,
    InsufficientStock,
    InvalidStatusTransition,
    OverReceipt,
)

from .models import ProductSerial, StockDocument, StockTransaction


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
        normalized.append((
            product_id,
            _positive_quantity(line.get(quantity_field), quantity_field),
            line.get("serials"),
        ))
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
        normalized.append((
            po_item_id,
            _positive_quantity(line.get("quantity"), "quantity"),
            line.get("serials"),
        ))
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
        normalized.append((product_id, counted_quantity, line.get("serials")))
    return normalized


def _normalize_serial_numbers(serials, expected_count):
    if not isinstance(serials, (list, tuple)) or len(serials) != expected_count:
        raise ValidationError(
            {"serials": ["Serial numbers must contain exactly one entry per unit."]}
        )

    normalized = []
    for serial in serials:
        if not isinstance(serial, str) or not serial.strip():
            raise ValidationError(
                {"serials": ["Serial numbers must be non-empty strings."]}
            )
        value = serial.strip().upper()
        if len(value) > 100:
            raise ValidationError(
                {"serials": ["Serial numbers must be at most 100 characters."]}
            )
        normalized.append(value)

    if len(normalized) != len(set(normalized)):
        raise DuplicateSerial()
    return normalized


def _reject_serials_on_untracked(serials):
    if serials is None:
        return
    if not isinstance(serials, (list, tuple)) or len(serials) > 0:
        raise ValidationError(
            {
                "serials": [
                    "Serial numbers are not allowed for non-serialized products."
                ]
            }
        )


def _create_serials(*, product: Product, serial_numbers: list[str], in_txn: StockTransaction):
    for serial_number in serial_numbers:
        try:
            with transaction.atomic():
                ProductSerial.objects.create(
                    product=product,
                    serial_number=serial_number,
                    status=ProductSerial.Status.IN_STOCK,
                    in_txn=in_txn,
                )
        except IntegrityError as exc:
            raise DuplicateSerial() from exc


def _lock_serials(product_id, serial_numbers):
    serials = list(
        ProductSerial.objects.select_for_update()
        .filter(serial_number__in=serial_numbers)
        .order_by("id")
    )
    by_number = {serial.serial_number: serial for serial in serials}
    if (
        len(serials) != len(serial_numbers)
        or any(by_number[number].product_id != product_id for number in serial_numbers)
        or any(
            by_number[number].status != ProductSerial.Status.IN_STOCK
            for number in serial_numbers
        )
    ):
        raise ValidationError(
            {"serials": ["Serial numbers must belong to the product and be IN_STOCK."]}
        )
    return [by_number[number] for number in serial_numbers]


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


def _canonical_serials(serials) -> list[str]:
    if serials is None:
        return []
    if not isinstance(serials, (list, tuple)):
        return [str(serials)]
    return [
        item.strip().upper() if isinstance(item, str) else str(item)
        for item in serials
    ]


def _hash_payload(payload: dict) -> str:
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode(
        "utf-8"
    )
    return hashlib.sha256(encoded).hexdigest()


def _find_request_document(request_key):
    return StockDocument.objects.filter(request_key=request_key).first()


def _verify_idempotent_match(
    existing: StockDocument,
    *,
    doc_type: str,
    payload_hash: str,
) -> StockDocument:
    if existing.doc_type != doc_type or (
        existing.payload_hash is not None
        and existing.payload_hash != payload_hash
    ):
        raise IdempotencyConflict()
    return existing


def _run_idempotent(*, request_key: str, doc_type: str, payload_hash: str, write):
    existing = _find_request_document(request_key)
    if existing is not None:
        return _verify_idempotent_match(
            existing,
            doc_type=doc_type,
            payload_hash=payload_hash,
        )

    try:
        with transaction.atomic():
            existing = _find_request_document(request_key)
            if existing is not None:
                return _verify_idempotent_match(
                    existing,
                    doc_type=doc_type,
                    payload_hash=payload_hash,
                )
            return write()
    except IntegrityError:
        existing = _find_request_document(request_key)
        if existing is not None:
            return _verify_idempotent_match(
                existing,
                doc_type=doc_type,
                payload_hash=payload_hash,
            )
        raise


def verify_stock_cache(*, repair: bool = False) -> list[dict]:
    mismatches = []
    products = Product.objects.order_by("id").only(
        "id",
        "sku",
        "quantity_on_hand",
        "tracks_serial",
    )
    ledger_totals = dict(
        StockTransaction.objects.values("product_id")
        .annotate(quantity=Sum("quantity_change"))
        .values_list("product_id", "quantity")
    )
    tracked_ids = [
        product.id
        for product in products
        if product.tracks_serial
    ]
    serial_totals = dict(
        ProductSerial.objects.filter(
            product_id__in=tracked_ids,
            status=ProductSerial.Status.IN_STOCK,
        )
        .values("product_id")
        .annotate(quantity=Count("id"))
        .values_list("product_id", "quantity")
    ) if tracked_ids else {}
    for product in products:
        ledger_quantity = ledger_totals.get(product.id, 0)
        serial_count = (
            serial_totals.get(product.id, 0)
            if product.tracks_serial
            else None
        )
        ledger_mismatch = product.quantity_on_hand != ledger_quantity
        serial_mismatch = (
            product.tracks_serial
            and product.quantity_on_hand != serial_count
        )
        if ledger_mismatch or serial_mismatch:
            record = {
                "id": product.id,
                "sku": product.sku,
                "cached": product.quantity_on_hand,
                "ledger": ledger_quantity,
            }
            if product.tracks_serial:
                record["serial_count"] = serial_count
            mismatches.append(record)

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
            .only("id", "sku", "quantity_on_hand", "tracks_serial")
        )
        for product in products:
            ledger_quantity = (
                StockTransaction.objects.filter(product_id=product.id).aggregate(
                    quantity=Sum("quantity_change")
                )["quantity"]
                or 0
            )
            ledger_mismatch = product.quantity_on_hand != ledger_quantity
            serial_count = (
                ProductSerial.objects.filter(
                    product_id=product.id,
                    status=ProductSerial.Status.IN_STOCK,
                ).count()
                if product.tracks_serial
                else None
            )
            if not ledger_mismatch and (
                not product.tracks_serial
                or product.quantity_on_hand == serial_count
            ):
                continue
            old_quantity = product.quantity_on_hand
            if ledger_mismatch:
                product.quantity_on_hand = ledger_quantity
                product.save(update_fields=["quantity_on_hand", "updated_at"])
                record = {
                    "id": product.id,
                    "sku": product.sku,
                    "cached": old_quantity,
                    "ledger": ledger_quantity,
                    "repaired": True,
                }
                if product.tracks_serial:
                    record["serial_count"] = serial_count
                repaired.append(record)
            elif product.tracks_serial:
                repaired.append({
                    "id": product.id,
                    "sku": product.sku,
                    "cached": old_quantity,
                    "ledger": ledger_quantity,
                    "serial_count": serial_count,
                    "repaired": False,
                })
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
    if reason_code not in dict(StockDocument.ReasonCode.choices):
        raise ValidationError(
            {"reason_code": ["A valid reason code is required."]}
        )

    normalized_lines = _product_lines(lines, "quantity")
    payload_hash = _hash_payload(
        {
            "doc_type": StockDocument.DocumentType.ISSUE,
            "reason_code": reason_code,
            "lines": [
                [product_id, quantity, _canonical_serials(serials)]
                for product_id, quantity, serials in sorted(
                    normalized_lines,
                    key=lambda row: row[0],
                )
            ],
        }
    )
    product_ids = sorted(product_id for product_id, _, _ in normalized_lines)

    def write():
        products = _lock_products(product_ids)
        existing = _find_request_document(request_key)
        if existing is not None:
            return _verify_idempotent_match(
                existing,
                doc_type=StockDocument.DocumentType.ISSUE,
                payload_hash=payload_hash,
            )

        prepared_lines = []
        for product_id, quantity, serial_numbers in normalized_lines:
            product = products[product_id]
            if product.quantity_on_hand < quantity:
                raise InsufficientStock(
                    detail={
                        "product_id": product_id,
                        "available": product.quantity_on_hand,
                        "requested": quantity,
                    }
                )
            serial_entries = None
            if product.tracks_serial:
                normalized_serials = _normalize_serial_numbers(
                    serial_numbers,
                    quantity,
                )
                serial_entries = _lock_serials(product_id, normalized_serials)
            else:
                _reject_serials_on_untracked(serial_numbers)
            prepared_lines.append((product, quantity, serial_entries))

        document = StockDocument.objects.create(
            doc_type=StockDocument.DocumentType.ISSUE,
            reason_code=reason_code,
            request_key=request_key,
            payload_hash=payload_hash,
            created_by=actor,
        )
        for product, quantity, serial_entries in prepared_lines:
            balance_after = product.quantity_on_hand - quantity
            txn = StockTransaction.objects.create(
                doc=document,
                product=product,
                quantity_change=-quantity,
                balance_after=balance_after,
                unit_cost=product.unit_cost,
            )
            if serial_entries is not None:
                for serial in serial_entries:
                    serial.status = ProductSerial.Status.OUT
                    serial.out_txn = txn
                    serial.save(update_fields=["status", "out_txn", "updated_at"])
            product.quantity_on_hand = balance_after
            product.save(update_fields=["quantity_on_hand", "updated_at"])
        return document

    return _run_idempotent(
        request_key=request_key,
        doc_type=StockDocument.DocumentType.ISSUE,
        payload_hash=payload_hash,
        write=write,
    )


def receive_stock(
    *,
    actor: User,
    po: PurchaseOrder,
    request_key: str,
    lines: list[dict],
) -> StockDocument:
    _require_actor(actor, _STOCK_ROLES)
    _require_request_key(request_key)
    po_id = _as_id(po, "po")
    normalized_lines = _receipt_lines(lines)
    payload_hash = _hash_payload(
        {
            "doc_type": StockDocument.DocumentType.RECEIPT,
            "po_id": po_id,
            "lines": [
                [item_id, quantity, _canonical_serials(serials)]
                for item_id, quantity, serials in sorted(
                    normalized_lines,
                    key=lambda row: row[0],
                )
            ],
        }
    )
    requested_item_ids = [po_item_id for po_item_id, _, _ in normalized_lines]

    def write():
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
            return _verify_idempotent_match(
                existing,
                doc_type=StockDocument.DocumentType.RECEIPT,
                payload_hash=payload_hash,
            )

        allowed_statuses = (
            PurchaseOrder.Status.ORDERED,
            PurchaseOrder.Status.PARTIALLY_RECEIVED,
        )
        if locked_po.status not in allowed_statuses:
            raise InvalidStatusTransition(
                current_status=locked_po.status,
                requested_action="receive",
            )

        prepared_lines = []
        all_receipt_serials = []
        for item_id, quantity, serial_numbers in normalized_lines:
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
            product = products[item.product_id]
            normalized_serials = None
            if product.tracks_serial:
                normalized_serials = _normalize_serial_numbers(
                    serial_numbers,
                    quantity,
                )
                all_receipt_serials.extend(normalized_serials)
                if ProductSerial.objects.filter(
                    serial_number__in=normalized_serials
                ).exists():
                    raise DuplicateSerial()
            else:
                _reject_serials_on_untracked(serial_numbers)
            prepared_lines.append((item, product, quantity, normalized_serials))

        if len(all_receipt_serials) != len(set(all_receipt_serials)):
            raise DuplicateSerial()

        document = StockDocument.objects.create(
            doc_type=StockDocument.DocumentType.RECEIPT,
            po=locked_po,
            request_key=request_key,
            payload_hash=payload_hash,
            created_by=actor,
        )
        for item, product, quantity, normalized_serials in prepared_lines:
            balance_after = product.quantity_on_hand + quantity
            txn = StockTransaction.objects.create(
                doc=document,
                product=product,
                quantity_change=quantity,
                balance_after=balance_after,
                unit_cost=item.unit_cost,
                po_item=item,
            )
            if normalized_serials is not None:
                _create_serials(
                    product=product,
                    serial_numbers=normalized_serials,
                    in_txn=txn,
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

    return _run_idempotent(
        request_key=request_key,
        doc_type=StockDocument.DocumentType.RECEIPT,
        payload_hash=payload_hash,
        write=write,
    )


def adjust_stock(
    *,
    actor: User,
    request_key: str,
    note: str,
    lines: list[dict],
) -> StockDocument:
    _require_actor(actor, (User.Role.ADMIN,))
    _require_request_key(request_key)
    if not isinstance(note, str) or not note.strip() or len(note) > 500:
        raise ValidationError({"note": ["A note of at most 500 characters is required."]})

    normalized_lines = _adjustment_lines(lines)
    clean_note = note.strip()
    payload_hash = _hash_payload(
        {
            "doc_type": StockDocument.DocumentType.ADJUSTMENT,
            "note": clean_note,
            "lines": [
                [product_id, counted_quantity, _canonical_serials(serials)]
                for product_id, counted_quantity, serials in sorted(
                    normalized_lines,
                    key=lambda row: row[0],
                )
            ],
        }
    )
    product_ids = sorted(product_id for product_id, _, _ in normalized_lines)

    def write():
        products = _lock_products(product_ids)
        existing_document = _find_request_document(request_key)
        if existing_document is not None:
            return _verify_idempotent_match(
                existing_document,
                doc_type=StockDocument.DocumentType.ADJUSTMENT,
                payload_hash=payload_hash,
            )

        changes = []
        for product_id, counted_quantity, serial_numbers in normalized_lines:
            product = products[product_id]
            quantity_change = counted_quantity - product.quantity_on_hand
            if quantity_change == 0:
                raise ValidationError(
                    {"lines": ["Counted quantity matches current stock; no adjustment is needed."]}
                )
            normalized_serials = None
            serial_entries = None
            if product.tracks_serial:
                normalized_serials = _normalize_serial_numbers(
                    serial_numbers,
                    abs(quantity_change),
                )
                if quantity_change < 0:
                    serial_entries = _lock_serials(
                        product_id,
                        normalized_serials,
                    )
                elif ProductSerial.objects.filter(
                    serial_number__in=normalized_serials
                ).exists():
                    raise DuplicateSerial()
            else:
                _reject_serials_on_untracked(serial_numbers)
            changes.append((
                product,
                counted_quantity,
                quantity_change,
                normalized_serials,
                serial_entries,
            ))

        all_positive_serials = [
            serial
            for _, _, quantity_change, normalized_serials, _ in changes
            if quantity_change > 0 and normalized_serials is not None
            for serial in normalized_serials
        ]
        all_negative_serials = [
            serial
            for _, _, quantity_change, normalized_serials, _ in changes
            if quantity_change < 0 and normalized_serials is not None
            for serial in normalized_serials
        ]
        all_serials = all_positive_serials + all_negative_serials
        if len(all_serials) != len(set(all_serials)):
            raise DuplicateSerial()

        document = StockDocument.objects.create(
            doc_type=StockDocument.DocumentType.ADJUSTMENT,
            note=clean_note,
            request_key=request_key,
            payload_hash=payload_hash,
            created_by=actor,
        )
        for product, counted_quantity, quantity_change, normalized_serials, serial_entries in changes:
            txn = StockTransaction.objects.create(
                doc=document,
                product=product,
                quantity_change=quantity_change,
                balance_after=counted_quantity,
                unit_cost=product.unit_cost,
            )
            if product.tracks_serial and quantity_change < 0:
                for serial in serial_entries:
                    serial.status = ProductSerial.Status.OUT
                    serial.out_txn = txn
                    serial.save(update_fields=["status", "out_txn", "updated_at"])
            elif product.tracks_serial:
                _create_serials(
                    product=product,
                    serial_numbers=normalized_serials,
                    in_txn=txn,
                )
            product.quantity_on_hand = counted_quantity
            product.save(update_fields=["quantity_on_hand", "updated_at"])
        return document

    return _run_idempotent(
        request_key=request_key,
        doc_type=StockDocument.DocumentType.ADJUSTMENT,
        payload_hash=payload_hash,
        write=write,
    )
