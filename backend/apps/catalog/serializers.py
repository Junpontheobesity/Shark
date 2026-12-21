from rest_framework import serializers

from core.mixins import CatalogImageSerializerMixin, RejectUnknownFieldsMixin

from .models import Category, Product
from .services import update_product


class CategorySerializer(
    RejectUnknownFieldsMixin,
    CatalogImageSerializerMixin,
    serializers.ModelSerializer,
):
    image_url_prefix = "/api/v1/categories"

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


class ProductSerializer(
    RejectUnknownFieldsMixin,
    CatalogImageSerializerMixin,
    serializers.ModelSerializer,
):
    image_url_prefix = "/api/v1/products"

    category_name = serializers.CharField(source="category.name", read_only=True)
    stock_status = serializers.SerializerMethodField()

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

    def validate_sku(self, value):
        return value.strip().upper()

    def validate_tracks_serial(self, value):
        if value not in (0, 1):
            raise serializers.ValidationError("Must be either 0 or 1.")
        return value

    def update(self, instance, validated_data):
        return update_product(
            product=instance,
            validated_data=self.prepare_image_update(validated_data),
        )
