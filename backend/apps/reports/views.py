from zoneinfo import ZoneInfo

from django.conf import settings
from django.http import StreamingHttpResponse
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from core.pagination import StandardPagination
from core.permissions import IsActiveUser

from .serializers import (
    DashboardMovementPeriodSerializer,
    DashboardSummaryPeriodSerializer,
    ReportCategorySerializer,
)
from .services import (
    LOW_STOCK_CSV_COLUMNS,
    STOCK_ON_HAND_CSV_COLUMNS,
    get_dashboard_low_stock,
    get_dashboard_movement,
    get_dashboard_open_purchase_orders,
    get_dashboard_recent_activity,
    get_dashboard_summary,
    get_dashboard_value_by_category,
    get_low_stock_queryset,
    get_stock_on_hand_queryset,
    serialize_low_stock_row,
    serialize_stock_on_hand_row,
    stream_report_csv,
)


def _validated_report_category(request):
    categories = request.query_params.getlist("category")
    if len(categories) > 1:
        raise ValidationError({"category": "Only one category value is allowed."})

    data = {"category": categories[0]} if categories else {}
    serializer = ReportCategorySerializer(data=data)
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data.get("category")


class DashboardSummaryView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")

    @extend_schema(
        summary="Get dashboard KPI summary",
        description="Permissions: authenticated active user. Accepts a 7, 30, or 90 day period.",
        parameters=[
            OpenApiParameter(name="period", type=int, enum=(7, 30, 90), default=30, required=False)
        ],
        responses={
            200: OpenApiResponse(description="Dashboard KPI and alert counts."),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )

    def get(self, request):
        periods = request.query_params.getlist("period")
        if len(periods) > 1:
            raise ValidationError({"period": "Only one period value is allowed."})

        data = {"period": periods[0]} if periods else {}
        serializer = DashboardSummaryPeriodSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        period_days = int(serializer.validated_data["period"])
        return Response(get_dashboard_summary(period_days))


class DashboardMovementView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")

    @extend_schema(
        summary="Get dashboard stock movement",
        description="Permissions: authenticated active user.",
        parameters=[
            OpenApiParameter(
                name="period",
                type=int,
                enum=(7, 30, 90),
                default=30,
                required=False,
                description="Rolling movement period in local calendar days.",
            )
        ],
        responses={
            200: dict,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request):
        periods = request.query_params.getlist("period")
        if len(periods) > 1:
            raise ValidationError({"period": "Only one period value is allowed."})

        data = {"period": periods[0]} if periods else {}
        serializer = DashboardMovementPeriodSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        period_days = int(serializer.validated_data["period"])
        return Response(get_dashboard_movement(period_days))


class DashboardValueByCategoryView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")

    @extend_schema(
        summary="Get stock value by category",
        description="Permissions: authenticated active user.",
        responses={
            200: dict,
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request):
        return Response(get_dashboard_value_by_category())


class DashboardLowStockView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")

    @extend_schema(
        summary="Get dashboard low-stock products",
        description="Permissions: authenticated active user.",
        responses={
            200: dict,
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request):
        return Response(get_dashboard_low_stock())


class DashboardOpenPurchaseOrdersView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")

    @extend_schema(
        summary="Get dashboard open purchase orders",
        description="Permissions: authenticated active user.",
        responses={
            200: dict,
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request):
        return Response(get_dashboard_open_purchase_orders())


class DashboardRecentActivityView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")

    @extend_schema(
        summary="Get recent stock activity",
        description="Permissions: authenticated active user.",
        responses={
            200: dict,
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request):
        return Response(get_dashboard_recent_activity())


class ReportStockOnHandView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")

    @extend_schema(
        summary="Get stock-on-hand report",
        description="Permissions: authenticated active user.",
        parameters=[
            OpenApiParameter(
                name="category",
                type=int,
                required=False,
                description="Exact category ID.",
            )
        ],
        responses={
            200: dict,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request):
        category_id = _validated_report_category(request)
        queryset = get_stock_on_hand_queryset(category_id)
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        rows = [serialize_stock_on_hand_row(product) for product in page]
        return paginator.get_paginated_response(rows)


class ReportLowStockView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")

    @extend_schema(
        summary="Get low-stock report",
        description="Permissions: authenticated active user.",
        parameters=[
            OpenApiParameter(
                name="category",
                type=int,
                required=False,
                description="Exact category ID.",
            )
        ],
        responses={
            200: dict,
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request):
        category_id = _validated_report_category(request)
        queryset = get_low_stock_queryset(category_id)
        paginator = StandardPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        rows = [serialize_low_stock_row(product) for product in page]
        return paginator.get_paginated_response(rows)


def _csv_export_response(filename_prefix: str, chunks) -> StreamingHttpResponse:
    business_tz = ZoneInfo(settings.BUSINESS_TIME_ZONE)
    date_tag = timezone.now().astimezone(business_tz).strftime("%Y%m%d")
    response = StreamingHttpResponse(
        chunks,
        content_type="text/csv; charset=utf-8",
    )
    response["Content-Disposition"] = (
        f'attachment; filename="{filename_prefix}-{date_tag}.csv"'
    )
    return response


class ReportStockOnHandExportView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")

    @extend_schema(
        summary="Export stock-on-hand report as CSV",
        description="Permissions: authenticated active user. Streams UTF-8 CSV with BOM.",
        parameters=[
            OpenApiParameter(
                name="category",
                type=int,
                required=False,
                description="Exact category ID.",
            )
        ],
        responses={
            (200, "text/csv"): OpenApiResponse(
                response=OpenApiTypes.BINARY,
                description="UTF-8 CSV file with BOM.",
            ),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request):
        category_id = _validated_report_category(request)
        queryset = get_stock_on_hand_queryset(category_id)
        chunks = stream_report_csv(
            queryset,
            serialize_stock_on_hand_row,
            STOCK_ON_HAND_CSV_COLUMNS,
        )
        return _csv_export_response("stock-on-hand", chunks)


class ReportLowStockExportView(APIView):
    permission_classes = (IsActiveUser,)
    http_method_names = ("get", "head", "options")

    @extend_schema(
        summary="Export low-stock report as CSV",
        description="Permissions: authenticated active user. Streams UTF-8 CSV with BOM.",
        parameters=[
            OpenApiParameter(
                name="category",
                type=int,
                required=False,
                description="Exact category ID.",
            )
        ],
        responses={
            (200, "text/csv"): OpenApiResponse(
                response=OpenApiTypes.BINARY,
                description="UTF-8 CSV file with BOM.",
            ),
            400: OpenApiResponse(description="validation_error."),
            401: OpenApiResponse(description="not_authenticated."),
            403: OpenApiResponse(description="permission_denied."),
            500: OpenApiResponse(description="unexpected_error."),
        },
    )
    def get(self, request):
        category_id = _validated_report_category(request)
        queryset = get_low_stock_queryset(category_id)
        chunks = stream_report_csv(
            queryset,
            serialize_low_stock_row,
            LOW_STOCK_CSV_COLUMNS,
        )
        return _csv_export_response("low-stock", chunks)
