from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.permissions import IsActiveUser, IsAdmin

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
    queryset = Supplier.objects.all().order_by("name", "id")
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
        parameters=[
            OpenApiParameter(
                name="is_active",
                description="Filter suppliers by active state.",
                required=False,
                type=bool,
            ),
        ],
    )
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @extend_schema(summary="Retrieve a supplier")
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

    @extend_schema(summary="Create a supplier")
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    @extend_schema(summary="Update or deactivate a supplier")
    def partial_update(self, request, *args, **kwargs):
        return super().partial_update(request, *args, **kwargs)


@extend_schema(tags=["purchase-orders"])
class PurchaseOrderViewSet(viewsets.ModelViewSet):
    queryset = (
        PurchaseOrder.objects.all()
        .select_related("supplier", "created_by")
        .prefetch_related("items__product")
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
    )
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @extend_schema(summary="Retrieve a purchase order")
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

    @extend_schema(summary="Create a draft purchase order")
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

    @extend_schema(summary="Update a draft purchase order")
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

    @extend_schema(summary="Mark a draft purchase order ordered")
    @action(detail=True, methods=["post"], url_path="mark-ordered")
    def mark_ordered_action(self, request, pk=None):
        po = self.get_object()
        updated_po = mark_ordered(po=po)
        return Response(PurchaseOrderResponseSerializer(updated_po).data)

    @extend_schema(summary="Cancel an allowed purchase order")
    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel_action(self, request, pk=None):
        po = self.get_object()
        updated_po = cancel(po=po)
        return Response(PurchaseOrderResponseSerializer(updated_po).data)
