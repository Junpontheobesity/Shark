from rest_framework import serializers
from .image_validation import ValidatedCatalogImage, validate_catalog_image
from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    image = serializers.FileField(write_only=True, required=False, allow_null=True)
    clear_image = serializers.BooleanField(write_only=True, required=False)
    has_image = serializers.SerializerMethodField()
    image_name = serializers.CharField(read_only=True)
    image_content_type = serializers.CharField(read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = (
            "id",
            "name",
            "description",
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
        path = f"/api/v1/categories/{obj.pk}/image/"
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


class ProductSerializer(serializers.ModelSerializer):
    image = serializers.FileField(write_only=True, required=False, allow_null=True)
    clear_image = serializers.BooleanField(write_only=True, required=False)
    category_name = serializers.CharField(source="category.name", read_only=True)
    stock_status = serializers.SerializerMethodField()
    has_image = serializers.SerializerMethodField()
    image_name = serializers.CharField(read_only=True)
    image_content_type = serializers.CharField(read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            "id",
            "sku",
            "name",
            "category",
            "category_name",
            "stock_status",
            "description",
            "unit_cost",
            "selling_price",
            "reorder_level",
            "quantity_on_hand",
            "tracks_serial",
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
            "quantity_on_hand",
            "category_name",
            "stock_status",
            "has_image",
            "image_name",
            "image_content_type",
            "image_url",
            "created_at",
            "updated_at",
        )

    def get_stock_status(self, obj: Product) -> str:
        if obj.quantity_on_hand == 0:
            return "OUT_OF_STOCK"
        if obj.quantity_on_hand <= obj.reorder_level:
            return "LOW_STOCK"
        return "IN_STOCK"

    def get_has_image(self, obj) -> bool:
        return bool(obj.image)

    def get_image_url(self, obj) -> str | None:
        if not obj.image:
            return None
        request = self.context.get("request")
        path = f"/api/v1/products/{obj.pk}/image/"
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

    def validate_sku(self, value):
        return value.strip().upper()

    def validate_tracks_serial(self, value):
        if value not in (0, 1):
            raise serializers.ValidationError("Must be either 0 or 1.")
        return value
