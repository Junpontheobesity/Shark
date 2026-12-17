from rest_framework import serializers

from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = (
            "id",
            "name",
            "description",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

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
    class Meta:
        model = Product
        fields = (
            "id",
            "sku",
            "name",
            "category",
            "description",
            "unit_cost",
            "selling_price",
            "reorder_level",
            "quantity_on_hand",
            "tracks_serial",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "quantity_on_hand",
            "created_at",
            "updated_at",
        )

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
