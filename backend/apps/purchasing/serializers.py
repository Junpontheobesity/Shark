from decimal import Decimal

from rest_framework import serializers
from apps.catalog.models import Product
from apps.catalog.image_validation import ValidatedCatalogImage, validate_catalog_image

from .models import PurchaseOrder, PurchaseOrderItem, Supplier


class SupplierSerializer(serializers.ModelSerializer):
    image = serializers.FileField(write_only=True, required=False, allow_null=True)
    clear_image = serializers.BooleanField(write_only=True, required=False)
    has_image = serializers.SerializerMethodField()
    image_name = serializers.CharField(read_only=True)
    image_content_type = serializers.CharField(read_only=True)
    image_url = serializers.SerializerMethodField()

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

    def get_has_image(self, obj) -> bool:
        return bool(obj.image_name or obj.image_content_type)

    def get_image_url(self, obj) -> str | None:
        if not obj.image:
            return None
        request = self.context.get("request")
        path = f"/api/v1/suppliers/{obj.pk}/image/"
        return request.build_absolute_uri(path) if request else path

    def validate_image(self, value):
        return validate_catalog_image(value)

    def validate(self, attrs):
        if attrs.get("image") is not None and attrs.get("clear_image") is True:
            raise serializers.ValidationError(
                {"clear_image": ["Cannot send image and clear_image=true together."]}
            )
        return attrs

    def create(self, validated_data):
        image = validated_data.pop("image", None)
        validated_data.pop("clear_image", None)
        if isinstance(image, ValidatedCatalogImage):
            validated_data["image"] = image.bytes
            validated_data["image_name"] = image.name
            validated_data["image_content_type"] = image.content_type
        return super().create(validated_data)

    def update(self, instance, validated_data):
        image = validated_data.pop("image", None)
        clear_image = validated_data.pop("clear_image", False)
        if clear_image:
            validated_data["image"] = None
            validated_data["image_name"] = None
            validated_data["image_content_type"] = None
        elif isinstance(image, ValidatedCatalogImage):
            validated_data["image"] = image.bytes
            validated_data["image_name"] = image.name
            validated_data["image_content_type"] = image.content_type
        return super().update(instance, validated_data)

    def to_internal_value(self, data):
        unknown_fields = set(data.keys()) - set(self.fields.keys())
        if unknown_fields:
            raise serializers.ValidationError(
                {
                    field: ["This field is not allowed."]
                    for field in sorted(unknown_fields)
                }
            )
        return super().to_internal_value(data)

    def validate_name(self, value):
        return value.strip()


class PurchaseOrderLineSerializer(serializers.ModelSerializer):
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

    def to_internal_value(self, data):
        unknown_fields = set(data.keys()) - set(self.fields.keys())
        if unknown_fields:
            raise serializers.ValidationError(
                {
                    field: ["This field is not allowed."]
                    for field in sorted(unknown_fields)
                }
            )
        return super().to_internal_value(data)


class PurchaseOrderResponseSerializer(serializers.ModelSerializer):
    supplier = serializers.PrimaryKeyRelatedField(read_only=True)
    created_by = serializers.PrimaryKeyRelatedField(read_only=True)
    lines = PurchaseOrderLineSerializer(source="items", many=True, read_only=True)

    class Meta:
        model = PurchaseOrder
        fields = (
            "id",
            "po_number",
            "supplier",
            "status",
            "order_date",
            "expected_date",
            "notes",
            "created_by",
            "lines",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "po_number",
            "status",
            "created_by",
            "created_at",
            "updated_at",
        )


class PurchaseOrderCreateSerializer(serializers.Serializer):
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

    def to_internal_value(self, data):
        unknown_fields = set(data.keys()) - set(self.fields.keys())
        if unknown_fields:
            raise serializers.ValidationError(
                {
                    field: ["This field is not allowed."]
                    for field in sorted(unknown_fields)
                }
            )
        return super().to_internal_value(data)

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


class PurchaseOrderUpdateSerializer(serializers.Serializer):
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

    def to_internal_value(self, data):
        unknown_fields = set(data.keys()) - set(self.fields.keys())
        if unknown_fields:
            raise serializers.ValidationError(
                {
                    field: ["This field is not allowed."]
                    for field in sorted(unknown_fields)
                }
            )
        return super().to_internal_value(data)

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
