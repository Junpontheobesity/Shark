from decimal import Decimal

from rest_framework import serializers

from apps.catalog.models import Product
from core.mixins import CatalogImageSerializerMixin, RejectUnknownFieldsMixin

from .models import PurchaseOrder, PurchaseOrderItem, Supplier


class SupplierSerializer(
    RejectUnknownFieldsMixin,
    CatalogImageSerializerMixin,
    serializers.ModelSerializer,
):
    image_url_prefix = "/api/v1/suppliers"

    class Meta:
        model = Supplier
        fields = (
            "id",
            "name",
            "contact_person",
            "phone",
            "email",
            "address",
            "is_active",
            "image",
            "clear_image",
            "has_image",
            "image_name",
            "image_content_type",
            "image_url",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "has_image",
            "image_name",
            "image_content_type",
            "image_url",
            "created_at",
            "updated_at",
        )

    def validate_name(self, value):
        return value.strip()


class PurchaseOrderLineSerializer(
    RejectUnknownFieldsMixin,
    serializers.ModelSerializer,
):
    product = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(is_active=True)
    )
    quantity_ordered = serializers.IntegerField(min_value=1)
    unit_cost = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0"),
    )

    class Meta:
        model = PurchaseOrderItem
        fields = (
            "id",
            "product",
            "quantity_ordered",
            "quantity_received",
            "unit_cost",
        )
        read_only_fields = ("id", "quantity_received")


class PurchaseOrderResponseSerializer(serializers.ModelSerializer):
    supplier = serializers.PrimaryKeyRelatedField(read_only=True)
    supplier_name = serializers.CharField(source="supplier.name", read_only=True)
    created_by = serializers.PrimaryKeyRelatedField(read_only=True)
    line_count = serializers.SerializerMethodField()
    outstanding_quantity = serializers.SerializerMethodField()
    total_cost = serializers.SerializerMethodField()
    lines = PurchaseOrderLineSerializer(source="items", many=True, read_only=True)

    class Meta:
        model = PurchaseOrder
        fields = (
            "id",
            "po_number",
            "supplier",
            "supplier_name",
            "status",
            "order_date",
            "expected_date",
            "notes",
            "created_by",
            "line_count",
            "outstanding_quantity",
            "total_cost",
            "lines",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "po_number",
            "supplier_name",
            "status",
            "created_by",
            "line_count",
            "outstanding_quantity",
            "total_cost",
            "created_at",
            "updated_at",
        )

    def _get_items(self, obj: PurchaseOrder):
        return list(obj.items.all())

    def get_line_count(self, obj: PurchaseOrder) -> int:
        return len(self._get_items(obj))

    def get_outstanding_quantity(self, obj: PurchaseOrder) -> int:
        if obj.status == PurchaseOrder.Status.CANCELLED:
            return 0
        return sum(
            max(item.quantity_ordered - item.quantity_received, 0)
            for item in self._get_items(obj)
        )

    def get_total_cost(self, obj: PurchaseOrder) -> str:
        total = sum(
            (Decimal(item.quantity_ordered) * item.unit_cost for item in self._get_items(obj)),
            Decimal("0.00"),
        )
        return format(total.quantize(Decimal("0.01")), ".2f")


class PurchaseOrderCreateSerializer(
    RejectUnknownFieldsMixin,
    serializers.Serializer,
):
    supplier = serializers.PrimaryKeyRelatedField(
        queryset=Supplier.objects.filter(is_active=True)
    )
    order_date = serializers.DateField(required=False, allow_null=True)
    expected_date = serializers.DateField(required=False, allow_null=True)
    notes = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
        max_length=500,
    )
    lines = PurchaseOrderLineSerializer(many=True)

    def validate_lines(self, value):
        if not value:
            raise serializers.ValidationError("At least one line is required.")
        product_ids = [line["product"].id for line in value]
        if len(product_ids) != len(set(product_ids)):
            raise serializers.ValidationError("Duplicate products are not allowed.")
        return value

    def validate(self, attrs):
        order_date = attrs.get("order_date")
        expected_date = attrs.get("expected_date")
        if order_date and expected_date and expected_date < order_date:
            raise serializers.ValidationError(
                {"expected_date": ["Expected date cannot be before order date."]}
            )
        return attrs


class PurchaseOrderUpdateSerializer(
    RejectUnknownFieldsMixin,
    serializers.Serializer,
):
    supplier = serializers.PrimaryKeyRelatedField(
        queryset=Supplier.objects.filter(is_active=True),
        required=False,
    )
    order_date = serializers.DateField(required=False, allow_null=True)
    expected_date = serializers.DateField(required=False, allow_null=True)
    notes = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
        max_length=500,
    )
    lines = PurchaseOrderLineSerializer(many=True, required=False)

    def validate_lines(self, value):
        if not value:
            raise serializers.ValidationError("At least one line is required.")
        product_ids = [line["product"].id for line in value]
        if len(product_ids) != len(set(product_ids)):
            raise serializers.ValidationError("Duplicate products are not allowed.")
        return value

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError("At least one field is required.")
        order_date = attrs.get("order_date")
        expected_date = attrs.get("expected_date")
        if order_date and expected_date and expected_date < order_date:
            raise serializers.ValidationError(
                {"expected_date": ["Expected date cannot be before order date."]}
            )
        return attrs
