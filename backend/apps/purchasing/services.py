from django.db import transaction
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.accounts.models import User
from apps.catalog.models import Product

from core.exceptions import InvalidStatusTransition

from .models import PurchaseOrder, PurchaseOrderItem, Supplier


@transaction.atomic
def create_po(
    *,
    actor: User,
    supplier_id: int,
    lines: list,
    order_date=None,
    expected_date=None,
    notes=None,
) -> PurchaseOrder:
    if actor.role != User.Role.ADMIN:
        raise PermissionDenied()
    if not lines:
        raise ValidationError({"lines": ["At least one line is required."]})
    if order_date and expected_date and expected_date < order_date:
        raise ValidationError(
            {"expected_date": ["Expected date cannot be before order date."]}
        )

    suppliers = list(
        Supplier.objects.select_for_update()
        .filter(id=supplier_id, is_active=True)
    )
    if not suppliers:
        raise ValidationError({"supplier": ["Active supplier not found."]})
    supplier = suppliers[0]

    product_ids = []
    for line in lines:
        if "quantity_received" in line:
            raise ValidationError(
                {"quantity_received": ["This field is read-only."]}
            )
        if line["quantity_ordered"] <= 0:
            raise ValidationError(
                {"quantity_ordered": ["Quantity must be greater than zero."]}
            )
        if line["unit_cost"] < 0:
            raise ValidationError(
                {"unit_cost": ["Unit cost cannot be negative."]}
            )
        if line["quantity_ordered"] <= 0:
            raise ValidationError(
                {"quantity_ordered": ["Quantity must be greater than zero."]}
            )
        if line["unit_cost"] < 0:
            raise ValidationError(
                {"unit_cost": ["Unit cost cannot be negative."]}
            )
        product = line["product"]
        product_id = product.id if isinstance(product, Product) else int(product)
        if product_id in product_ids:
            raise ValidationError({"lines": ["Duplicate products are not allowed."]})
        product_ids.append(product_id)

    products = {
        product.id: product
        for product in Product.objects.select_for_update()
        .filter(id__in=product_ids, is_active=True)
        .order_by("id")
    }
    if len(products) != len(product_ids):
        raise ValidationError({"lines": ["All products must be active."]})

    po = PurchaseOrder.objects.create(
        supplier=supplier,
        status=PurchaseOrder.Status.DRAFT,
        order_date=order_date,
        expected_date=expected_date,
        notes=notes,
        created_by=actor,
    )
    for line in lines:
        product = line["product"]
        product_id = product.id if isinstance(product, Product) else int(product)
        PurchaseOrderItem.objects.create(
            po=po,
            product=products[product_id],
            quantity_ordered=line["quantity_ordered"],
            quantity_received=0,
            unit_cost=line["unit_cost"],
        )
    return po


@transaction.atomic
def update_po(*, po: PurchaseOrder, actor: User, validated_data: dict) -> PurchaseOrder:
    if actor.role != User.Role.ADMIN:
        raise PermissionDenied()

    readonly_fields = {
        "status",
        "po_number",
        "created_by",
        "quantity_received",
    }
    supplied_readonly = readonly_fields.intersection(validated_data)
    if supplied_readonly:
        raise ValidationError(
            {
                field: ["This field is read-only."]
                for field in sorted(supplied_readonly)
            }
        )

    locked_po = (
        PurchaseOrder.objects.select_for_update()
        .select_related("supplier")
        .get(id=po.id)
    )
    if locked_po.status != PurchaseOrder.Status.DRAFT:
        raise InvalidStatusTransition(
            current_status=locked_po.status,
            requested_action="update",
        )

    lines = validated_data.pop("lines", None)
    order_date = validated_data.get("order_date", locked_po.order_date)
    expected_date = validated_data.get("expected_date", locked_po.expected_date)
    if order_date and expected_date and expected_date < order_date:
        raise ValidationError(
            {"expected_date": ["Expected date cannot be before order date."]}
        )
    editable_fields = {
        "supplier",
        "order_date",
        "expected_date",
        "notes",
    }
    for field, value in validated_data.items():
        if field not in editable_fields:
            raise ValidationError(
                {field: ["This field is not editable."]}
            )
        setattr(locked_po, field, value)
    locked_po.save()

    if lines is not None:
        if not lines:
            raise ValidationError({"lines": ["At least one line is required."]})
        product_ids = []
        for line in lines:
            if "quantity_received" in line:
                raise ValidationError(
                    {"quantity_received": ["This field is read-only."]}
                )
            product = line["product"]
            product_id = product.id if isinstance(product, Product) else int(product)
            if product_id in product_ids:
                raise ValidationError({"lines": ["Duplicate products are not allowed."]})
            product_ids.append(product_id)

        products = {
            product.id: product
            for product in Product.objects.select_for_update()
            .filter(id__in=product_ids, is_active=True)
            .order_by("id")
        }
        if len(products) != len(product_ids):
            raise ValidationError({"lines": ["All products must be active."]})

        PurchaseOrderItem.objects.filter(po=locked_po).delete()
        for line in lines:
            product = line["product"]
            product_id = product.id if isinstance(product, Product) else int(product)
            PurchaseOrderItem.objects.create(
                po=locked_po,
                product=products[product_id],
                quantity_ordered=line["quantity_ordered"],
                quantity_received=0,
                unit_cost=line["unit_cost"],
            )

    return locked_po


@transaction.atomic
def mark_ordered(*, po: PurchaseOrder) -> PurchaseOrder:
    locked_po = PurchaseOrder.objects.select_for_update().get(id=po.id)
    if locked_po.status != PurchaseOrder.Status.DRAFT:
        raise InvalidStatusTransition(
            current_status=locked_po.status,
            requested_action="mark-ordered",
        )
    locked_po.status = PurchaseOrder.Status.ORDERED
    locked_po.save(update_fields=["status", "updated_at"])
    return locked_po


@transaction.atomic
def cancel(*, po: PurchaseOrder) -> PurchaseOrder:
    locked_po = PurchaseOrder.objects.select_for_update().get(id=po.id)
    allowed = {
        PurchaseOrder.Status.DRAFT,
        PurchaseOrder.Status.ORDERED,
        PurchaseOrder.Status.PARTIALLY_RECEIVED,
    }
    if locked_po.status not in allowed:
        raise InvalidStatusTransition(
            current_status=locked_po.status,
            requested_action="cancel",
        )
    locked_po.status = PurchaseOrder.Status.CANCELLED
    locked_po.save(update_fields=["status", "updated_at"])
    return locked_po
