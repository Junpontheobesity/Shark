from django_filters.rest_framework import DjangoFilterBackend
from django.http import Http404, HttpResponse
from django.db.models import Prefetch
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.permissions import IsActiveUser, IsAdmin
from apps.catalog.models import Product

from .models import Supplier
from .models import PurchaseOrder
from .serializers import (
    PurchaseOrderCreateSerializer,
    PurchaseOrderResponseSerializer,
    PurchaseOrderUpdateSerializer,
    SupplierSerializer,
)
from .services import cancel, create_po, mark_ordered, update_po


@extend_schema(tags=["suppliers"])
class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.defer("image").order_by("name", "id")
    serializer_class = SupplierSerializer
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "post", "patch", "head", "options")
    filter_backends = (DjangoFilterBackend,)
    filterset_fields = ("is_active",)

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update"):
            return [IsAdmin()]
        return [IsActiveUser()]

    @extend_schema(
        summary="List suppliers",
        description="Permissions: authenticated active user.",
        parameters=[
            OpenApiParameter(
                name="is_active",
                description="Filter suppliers by active state.",
                required=False,
                type=bool,
            ),
        ],
        responses={
            200: OpenApiResponse(response=SupplierSerializer(many=True)),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @extend_schema(
        summary="Retrieve a supplier",
        description="Permissions: authenticated active user.",
        responses={
            200: SupplierSerializer,
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

    @extend_schema(
        summary="Create a supplier",
        description="Permissions: admin only.",
        responses={
            201: SupplierSerializer,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    @extend_schema(
        summary="Update or deactivate a supplier",
        description="Permissions: admin only.",
        responses={
            200: SupplierSerializer,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def partial_update(self, request, *args, **kwargs):
        return super().partial_update(request, *args, **kwargs)

    @action(detail=True, methods=["get"], url_path="image", url_name="image")
    def image(self, request, pk=None):
        supplier = self.get_object()
        if not supplier.image or not supplier.image_content_type:
            raise Http404
        return HttpResponse(
            bytes(supplier.image),
            content_type=supplier.image_content_type,
        )


@extend_schema(tags=["purchase-orders"])
class PurchaseOrderViewSet(viewsets.ModelViewSet):
    queryset = (
        PurchaseOrder.objects.all()
        .select_related("supplier", "created_by")
        .prefetch_related(
            Prefetch(
                "items__product",
                queryset=Product.objects.defer("image"),
            )
        )
        .order_by("-id")
    )
    serializer_class = PurchaseOrderResponseSerializer
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "post", "patch", "head", "options")
    filter_backends = (DjangoFilterBackend,)
    filterset_fields = ("status", "supplier")

    def get_permissions(self):
        if self.action in (
            "create",
            "partial_update",
            "mark_ordered_action",
            "cancel_action",
        ):
            return [IsAdmin()]
        return [IsActiveUser()]

    def get_serializer_class(self):
        if self.action == "create":
            return PurchaseOrderCreateSerializer
        if self.action == "partial_update":
            return PurchaseOrderUpdateSerializer
        return PurchaseOrderResponseSerializer

    @extend_schema(
        summary="List purchase orders",
        description="Permissions: authenticated active user.",
        parameters=[
            OpenApiParameter(
                name="status",
                description="Filter purchase orders by status.",
                required=False,
                type=str,
            ),
            OpenApiParameter(
                name="supplier",
                description="Filter purchase orders by supplier ID.",
                required=False,
                type=int,
            ),
        ],
        responses={
            200: OpenApiResponse(response=PurchaseOrderResponseSerializer(many=True)),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @extend_schema(
        summary="Retrieve a purchase order",
        description="Permissions: authenticated active user.",
        responses={
            200: PurchaseOrderResponseSerializer,
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

    @extend_schema(
        summary="Create a draft purchase order",
        description="Permissions: admin only.",
        responses={
            201: PurchaseOrderResponseSerializer,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def create(self, request, *args, **kwargs):
        serializer = PurchaseOrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated_data = serializer.validated_data
        po = create_po(
            actor=request.user,
            supplier_id=validated_data["supplier"].id,
            lines=validated_data["lines"],
            order_date=validated_data.get("order_date"),
            expected_date=validated_data.get("expected_date"),
            notes=validated_data.get("notes"),
        )
        return Response(
            PurchaseOrderResponseSerializer(po).data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        summary="Update a draft purchase order",
        description="Permissions: admin only. Lines and fields are editable only while the PO is DRAFT.",
        responses={
            200: PurchaseOrderResponseSerializer,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            409: OpenApiResponse(description="invalid_status_transition."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def partial_update(self, request, *args, **kwargs):
        po = self.get_object()
        serializer = PurchaseOrderUpdateSerializer(
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        validated_data = dict(serializer.validated_data)
        lines = validated_data.pop("lines", None)
        if lines is not None:
            validated_data["lines"] = lines
        updated_po = update_po(
            po=po,
            actor=request.user,
            validated_data=validated_data,
        )
        return Response(PurchaseOrderResponseSerializer(updated_po).data)

    @extend_schema(
        summary="Mark a draft purchase order ordered",
        description="Permissions: admin only.",
        responses={
            200: PurchaseOrderResponseSerializer,
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            409: OpenApiResponse(description="invalid_status_transition."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    @action(detail=True, methods=["post"], url_path="mark-ordered")
    def mark_ordered_action(self, request, pk=None):
        po = self.get_object()
        updated_po = mark_ordered(po=po)
        return Response(PurchaseOrderResponseSerializer(updated_po).data)

    @extend_schema(
        summary="Cancel an allowed purchase order",
        description="Permissions: admin only. Cancelling a partially received PO cancels only the remainder.",
        responses={
            200: PurchaseOrderResponseSerializer,
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            409: OpenApiResponse(description="invalid_status_transition."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel_action(self, request, pk=None):
        po = self.get_object()
        updated_po = cancel(po=po)
        return Response(PurchaseOrderResponseSerializer(updated_po).data)
