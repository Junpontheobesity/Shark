from django.http import Http404, HttpResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import serializers
from rest_framework.decorators import action

from core.images import ValidatedCatalogImage, validate_catalog_image


class RejectUnknownFieldsMixin:
    def to_internal_value(self, data):
        if hasattr(data, "keys"):
            unknown_fields = set(data.keys()) - set(self.fields.keys())
            if unknown_fields:
                raise serializers.ValidationError(
                    {
                        field: ["This field is not allowed."]
                        for field in sorted(unknown_fields)
                    }
                )
        return super().to_internal_value(data)


class CatalogImageSerializerMixin(serializers.Serializer):
    image_url_prefix: str = ""

    image = serializers.FileField(write_only=True, required=False, allow_null=True)
    clear_image = serializers.BooleanField(write_only=True, required=False)
    has_image = serializers.SerializerMethodField()
    image_name = serializers.CharField(read_only=True)
    image_content_type = serializers.CharField(read_only=True)
    image_url = serializers.SerializerMethodField()

    def get_has_image(self, obj) -> bool:
        return bool(obj.image_content_type)

    def get_image_url(self, obj) -> str | None:
        if not self.get_has_image(obj):
            return None
        request = self.context.get("request")
        path = f"{self.image_url_prefix}/{obj.pk}/image/"
        return request.build_absolute_uri(path) if request else path

    def validate_image(self, value):
        return validate_catalog_image(value)

    def validate(self, attrs):
        attrs = super().validate(attrs)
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

    @staticmethod
    def prepare_image_update(validated_data: dict) -> dict:
        data = dict(validated_data)
        image = data.pop("image", None)
        clear_image = data.pop("clear_image", False)
        if clear_image:
            data["image"] = None
            data["image_name"] = None
            data["image_content_type"] = None
        elif isinstance(image, ValidatedCatalogImage):
            data["image"] = image.bytes
            data["image_name"] = image.name
            data["image_content_type"] = image.content_type
        return data

    def update(self, instance, validated_data):
        return super().update(instance, self.prepare_image_update(validated_data))


class CatalogImageViewMixin:
    def get_queryset(self):
        queryset = super().get_queryset()
        if getattr(self, "action", None) == "image":
            return queryset.select_related(None).defer(None).only(
                "id", "image", "image_content_type"
            )
        return queryset

    @extend_schema(
        summary="Retrieve catalog image",
        description="Permissions: authenticated active user.",
        responses={
            (200, "image/*"): OpenApiResponse(
                response=OpenApiTypes.BINARY,
                description="Catalog image binary.",
            ),
            401: OpenApiResponse(description="not_authenticated."),
            404: OpenApiResponse(description="not_found."),
        },
    )
    @action(detail=True, methods=["get"], url_path="image", url_name="image")
    def image(self, request, pk=None):
        obj = self.get_object()
        if not obj.image or not obj.image_content_type:
            raise Http404
        response = HttpResponse(
            bytes(obj.image),
            content_type=obj.image_content_type,
        )
        response["Cache-Control"] = "private, max-age=300"
        return response
