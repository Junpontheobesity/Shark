from rest_framework import serializers

from apps.accounts.models import User
from apps.catalog.models import Product
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem
from core.mixins import RejectUnknownFieldsMixin

from .models import ProductSerial, StockDocument, StockTransaction


class ProductSerialSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductSerial
        fields = (
            "id",
            "serial_number",
            "status",
            "in_txn",
            "out_txn",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class ProductSerialFilterSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=ProductSerial.Status.choices,
        required=False,
    )


class ReceiptLineInputSerializer(
    RejectUnknownFieldsMixin,
    serializers.Serializer,
):
    po_item = serializers.PrimaryKeyRelatedField(
        queryset=PurchaseOrderItem.objects.all()
    )
    quantity = serializers.IntegerField(min_value=1)
    serials = serializers.ListField(
        child=serializers.CharField(),
        required=False,
    )


class ReceiptRequestSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    po = serializers.PrimaryKeyRelatedField(queryset=PurchaseOrder.objects.all())
    request_key = serializers.CharField(min_length=1, max_length=64)
    lines = ReceiptLineInputSerializer(many=True, allow_empty=False)

    def validate_lines(self, value):
        po_item_ids = [line["po_item"].id for line in value]
        if len(po_item_ids) != len(set(po_item_ids)):
            raise serializers.ValidationError("Duplicate PO items are not allowed.")
        return value


class IssueLineInputSerializer(
    RejectUnknownFieldsMixin,
    serializers.Serializer,
):
    product = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(is_active=True)
    )
    quantity = serializers.IntegerField(min_value=1)
    serials = serializers.ListField(
        child=serializers.CharField(),
        required=False,
    )


class IssueRequestSerializer(RejectUnknownFieldsMixin, serializers.Serializer):
    request_key = serializers.CharField(min_length=1, max_length=64)
    reason_code = serializers.ChoiceField(choices=StockDocument.ReasonCode.choices)
    lines = IssueLineInputSerializer(many=True, allow_empty=False)

    def validate_lines(self, value):
        product_ids = [line["product"].id for line in value]
        if len(product_ids) != len(set(product_ids)):
            raise serializers.ValidationError("Duplicate products are not allowed.")
        return value


class AdjustmentLineInputSerializer(
    RejectUnknownFieldsMixin,
    serializers.Serializer,
):
    product = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(is_active=True)
    )
    counted_quantity = serializers.IntegerField(min_value=0)
    serials = serializers.ListField(
        child=serializers.CharField(),
        required=False,
    )


class AdjustmentRequestSerializer(
    RejectUnknownFieldsMixin,
    serializers.Serializer,
):
    request_key = serializers.CharField(min_length=1, max_length=64)
    note = serializers.CharField(min_length=1, max_length=500)
    lines = AdjustmentLineInputSerializer(many=True, allow_empty=False)

    def validate_lines(self, value):
        product_ids = [line["product"].id for line in value]
        if len(product_ids) != len(set(product_ids)):
            raise serializers.ValidationError("Duplicate products are not allowed.")
        return value


class StockTransactionFilterSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(),
        required=False,
    )
    type = serializers.ChoiceField(
        choices=StockDocument.DocumentType.choices,
        required=False,
    )
    date_from = serializers.DateField(required=False)
    date_to = serializers.DateField(required=False)
    user = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(),
        required=False,
    )

    def validate(self, attrs):
        date_from = attrs.get("date_from")
        date_to = attrs.get("date_to")
        if date_from is not None and date_to is not None and date_from > date_to:
            raise serializers.ValidationError(
                {"date_to": ["Must be on or after date_from."]}
            )
        return attrs


class StockDocumentFilterSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(),
        required=False,
    )
    type = serializers.ChoiceField(
        choices=StockDocument.DocumentType.choices,
        required=False,
    )
    date_from = serializers.DateField(required=False)
    date_to = serializers.DateField(required=False)

    def validate(self, attrs):
        date_from = attrs.get("date_from")
        date_to = attrs.get("date_to")
        if date_from is not None and date_to is not None and date_from > date_to:
            raise serializers.ValidationError(
                {"date_to": ["Must be on or after date_from."]}
            )
        return attrs


class StockTransactionSerializer(serializers.ModelSerializer):
    doc_type = serializers.CharField(source="doc.doc_type", read_only=True)
    created_by_name = serializers.CharField(
        source="doc.created_by.full_name",
        read_only=True,
    )
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = StockTransaction
        fields = (
            "id",
            "doc",
            "doc_type",
            "created_by_name",
            "product",
            "product_sku",
            "product_name",
            "quantity_change",
            "balance_after",
            "unit_cost",
            "po_item",
            "created_at",
        )
        read_only_fields = fields


class StockDocumentHeaderSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(
        source="created_by.full_name",
        read_only=True,
    )

    class Meta:
        model = StockDocument
        fields: tuple[str, ...] = (
            "id",
            "doc_number",
            "doc_type",
            "po",
            "reason_code",
            "note",
            "created_by",
            "created_by_name",
            "created_at",
        )
        read_only_fields: tuple[str, ...] = fields


class StockDocumentDetailSerializer(StockDocumentHeaderSerializer):
    transactions = StockTransactionSerializer(many=True, read_only=True)

    class Meta(StockDocumentHeaderSerializer.Meta):
        fields: tuple[str, ...] = (
            StockDocumentHeaderSerializer.Meta.fields + ("transactions",)
        )
        read_only_fields: tuple[str, ...] = fields
