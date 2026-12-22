from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from core.permissions import IsActiveUser, IsAdmin

from .models import StockDocument, StockTransaction
from .serializers import (
    AdjustmentRequestSerializer,
    IssueRequestSerializer,
    ProductSerialFilterSerializer,
    ProductSerialSerializer,
    ReceiptRequestSerializer,
    StockDocumentDetailSerializer,
    StockDocumentFilterSerializer,
    StockDocumentHeaderSerializer,
    StockTransactionFilterSerializer,
    StockTransactionSerializer,
)
from .services import adjust_stock, issue_stock, receive_stock


class ProductSerialListView(generics.ListAPIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")
    serializer_class = ProductSerialSerializer

    @extend_schema(
        summary="List a product's serial numbers",
        description="Permissions: authenticated active user (admin or storekeeper).",
        parameters=[
            OpenApiParameter(
                name="status",
                type=str,
                enum=("IN_STOCK", "OUT"),
                required=False,
                description="Filter serials by status (IN_STOCK or OUT).",
            )
        ],
        responses={
            200: OpenApiResponse(response=ProductSerialSerializer(many=True)),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
        },
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        statuses = self.request.query_params.getlist("status")
        if len(statuses) > 1:
            raise ValidationError({"status": ["Only one status value is allowed."]})
        filter_data = {"status": statuses[0]} if statuses else {}
        filter_serializer = ProductSerialFilterSerializer(data=filter_data)
        filter_serializer.is_valid(raise_exception=True)

        product = get_object_or_404(
            Product.objects.defer("image"),
            pk=self.kwargs["product_id"],
        )
        queryset = product.serials.select_related("in_txn", "out_txn").order_by(
            "serial_number",
            "id",
        )
        if "status" in filter_serializer.validated_data:
            queryset = queryset.filter(
                status=filter_serializer.validated_data["status"]
            )
        return queryset


class StockReceiptView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("post", "options")
    serializer_class = ReceiptRequestSerializer

    @extend_schema(
        summary="Receive stock against a purchase order",
        description="Permissions: authenticated active user (admin or storekeeper). Receipt quantities cannot exceed PO outstanding quantities.",
        responses={
            201: StockDocumentHeaderSerializer,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            409: OpenApiResponse(description="over_receipt or invalid_status_transition."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def post(self, request):
        serializer = ReceiptRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        document = receive_stock(
            actor=request.user,
            **serializer.validated_data,
        )
        return Response(
            StockDocumentHeaderSerializer(document).data,
            status=status.HTTP_201_CREATED,
        )


class StockIssueView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("post", "options")
    serializer_class = IssueRequestSerializer

    @extend_schema(
        summary="Issue stock",
        description="Permissions: authenticated active user (admin or storekeeper). The service blocks negative stock.",
        responses={
            201: StockDocumentHeaderSerializer,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            409: OpenApiResponse(description="insufficient_stock."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def post(self, request):
        serializer = IssueRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        document = issue_stock(
            actor=request.user,
            **serializer.validated_data,
        )
        return Response(
            StockDocumentHeaderSerializer(document).data,
            status=status.HTTP_201_CREATED,
        )


class StockAdjustmentView(APIView):
    permission_classes = (IsAdmin,)
    http_method_names = ("post", "options")
    serializer_class = AdjustmentRequestSerializer

    @extend_schema(
        summary="Post a stock adjustment",
        description="Permissions: admin only. A counted quantity and note are required.",
        responses={
            201: StockDocumentHeaderSerializer,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            409: OpenApiResponse(description="insufficient_stock."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def post(self, request):
        serializer = AdjustmentRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        document = adjust_stock(
            actor=request.user,
            **serializer.validated_data,
        )
        return Response(
            StockDocumentHeaderSerializer(document).data,
            status=status.HTTP_201_CREATED,
        )


class StockDocumentListView(generics.ListAPIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")
    serializer_class = StockDocumentHeaderSerializer

    @extend_schema(
        summary="List stock documents",
        description="Permissions: authenticated active user.",
        parameters=[
            OpenApiParameter(name="product", type=int, required=False),
            OpenApiParameter(name="type", type=str, required=False),
            OpenApiParameter(name="po", type=int, required=False),
            OpenApiParameter(name="date_from", type=str, required=False),
            OpenApiParameter(name="date_to", type=str, required=False),
        ],
        responses={
            200: OpenApiResponse(response=StockDocumentHeaderSerializer(many=True)),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        filter_serializer = StockDocumentFilterSerializer(
            data=self.request.query_params
        )
        filter_serializer.is_valid(raise_exception=True)
        filters = filter_serializer.validated_data

        queryset = (
            StockDocument.objects.select_related("po", "created_by")
            .order_by("-created_at", "-id")
        )
        po_id = self.request.query_params.get("po")
        doc_type = self.request.query_params.get("doc_type")
        if po_id:
            if po_id.isdigit():
                queryset = queryset.filter(po_id=int(po_id))
            else:
                queryset = queryset.none()
        if doc_type:
            if doc_type in StockDocument.DocumentType.values:
                queryset = queryset.filter(doc_type=doc_type)
            else:
                queryset = queryset.none()
        if "type" in filters:
            queryset = queryset.filter(doc_type=filters["type"])
        if "product" in filters:
            queryset = queryset.filter(
                transactions__product=filters["product"]
            ).distinct()
        if "date_from" in filters:
            queryset = queryset.filter(
                created_at__date__gte=filters["date_from"]
            )
        if "date_to" in filters:
            queryset = queryset.filter(
                created_at__date__lte=filters["date_to"]
            )
        return queryset


class StockDocumentDetailView(generics.RetrieveAPIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")
    serializer_class = StockDocumentDetailSerializer
    queryset = StockDocument.objects.select_related("po", "created_by").prefetch_related(
        Prefetch(
            "transactions",
            queryset=(
                StockTransaction.objects.select_related(
                    "doc__created_by",
                    "product",
                    "po_item",
                )
                .defer("product__image")
                .order_by("id")
            ),
        )
    )

    @extend_schema(
        summary="Retrieve a stock document",
        description="Permissions: authenticated active user.",
        responses={
            200: StockDocumentDetailSerializer,
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


class StockTransactionListView(generics.ListAPIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")
    serializer_class = StockTransactionSerializer

    @extend_schema(
        summary="List stock ledger transactions",
        description="Permissions: authenticated active user.",
        parameters=[
            OpenApiParameter(name="product", type=int, required=False),
            OpenApiParameter(name="type", type=str, required=False),
            OpenApiParameter(name="date_from", type=str, required=False),
            OpenApiParameter(name="date_to", type=str, required=False),
            OpenApiParameter(name="user", type=int, required=False),
        ],
        responses={
            200: OpenApiResponse(response=StockTransactionSerializer(many=True)),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        filter_serializer = StockTransactionFilterSerializer(
            data=self.request.query_params
        )
        filter_serializer.is_valid(raise_exception=True)
        filters = filter_serializer.validated_data

        queryset = (
            StockTransaction.objects.select_related(
                "doc",
                "doc__created_by",
                "product",
                "po_item",
            )
            .defer("product__image")
            .order_by("-created_at", "-id")
        )
        if "product" in filters:
            queryset = queryset.filter(product=filters["product"])
        if "type" in filters:
            queryset = queryset.filter(doc__doc_type=filters["type"])
        if "date_from" in filters:
            queryset = queryset.filter(
                created_at__date__gte=filters["date_from"]
            )
        if "date_to" in filters:
            queryset = queryset.filter(
                created_at__date__lte=filters["date_to"]
            )
        if "user" in filters:
            queryset = queryset.filter(doc__created_by=filters["user"])
        return queryset


class ProductHistoryView(generics.ListAPIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")
    serializer_class = StockTransactionSerializer

    @extend_schema(
        summary="List a product's stock history",
        description="Permissions: authenticated active user.",
        responses={
            200: OpenApiResponse(response=StockTransactionSerializer(many=True)),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            404: OpenApiResponse(description="not_found."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        product = get_object_or_404(
            Product.objects.defer("image"),
            pk=self.kwargs["product_id"],
        )
        return (
            StockTransaction.objects.filter(product=product)
            .select_related("doc", "doc__created_by", "product", "po_item")
            .defer("product__image")
            .order_by("-created_at", "-id")
        )
