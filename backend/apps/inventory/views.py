from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from core.permissions import IsActiveUser, IsAdmin

from .models import StockDocument, StockTransaction
from .serializers import (
    AdjustmentRequestSerializer,
    IssueRequestSerializer,
    ReceiptRequestSerializer,
    StockDocumentDetailSerializer,
    StockDocumentFilterSerializer,
    StockDocumentHeaderSerializer,
    StockTransactionFilterSerializer,
    StockTransactionSerializer,
)
from .services import adjust_stock, issue_stock, receive_stock


class StockReceiptView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("post", "options")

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
            queryset=StockTransaction.objects.order_by("id"),
        )
    )


class StockTransactionListView(generics.ListAPIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")
    serializer_class = StockTransactionSerializer

    def get_queryset(self):
        filter_serializer = StockTransactionFilterSerializer(
            data=self.request.query_params
        )
        filter_serializer.is_valid(raise_exception=True)
        filters = filter_serializer.validated_data

        queryset = (
            StockTransaction.objects.select_related(
                "doc",
                "product",
                "po_item",
            )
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

    def get_queryset(self):
        product = get_object_or_404(Product, pk=self.kwargs["product_id"])
        return (
            StockTransaction.objects.filter(product=product)
            .select_related("doc", "product", "po_item")
            .order_by("-created_at", "-id")
        )
