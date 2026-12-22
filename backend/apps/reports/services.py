import csv
import io
from datetime import datetime, time, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db.models import (
    Case,
    Count,
    DecimalField,
    ExpressionWrapper,
    F,
    IntegerField,
    Min,
    OuterRef,
    Q,
    Subquery,
    Sum,
    Value,
    When,
)
from django.db.models.functions import Abs, Coalesce
from django.utils import timezone

from apps.catalog.models import Product
from apps.catalog.services import LOW_STOCK_Q, OUT_OF_STOCK_Q
from apps.inventory.models import StockDocument, StockTransaction
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem


MONEY_FIELD = DecimalField(max_digits=18, decimal_places=2)
ZERO_MONEY = Decimal("0.00")


def _money(value):
    if value is None:
        return ZERO_MONEY
    return Decimal(value).quantize(Decimal("0.01"))


def _open_on_order_subquery():
    open_statuses = (
        PurchaseOrder.Status.ORDERED,
        PurchaseOrder.Status.PARTIALLY_RECEIVED,
    )
    return (
        PurchaseOrderItem.objects.filter(
            po__status__in=open_statuses,
            product_id=OuterRef("pk"),
        )
        .values("product_id")
        .annotate(
            total=Sum(
                F("quantity_ordered") - F("quantity_received"),
                output_field=IntegerField(),
            )
        )
        .values("total")
    )


def get_stock_on_hand_queryset(category_id=None):
    queryset = (
        Product.objects.filter(is_active=True)
        .select_related("category")
        .defer("image", "category__image")
        .order_by("sku", "id")
    )
    if category_id is not None:
        queryset = queryset.filter(category_id=category_id)
    return queryset


def serialize_stock_on_hand_row(product: Product) -> dict:
    stock_value = _money(Decimal(product.quantity_on_hand) * product.unit_cost)
    return {
        "product_id": product.pk,
        "sku": product.sku,
        "name": product.name,
        "category_id": product.category_id,
        "category_name": product.category.name,
        "quantity_on_hand": product.quantity_on_hand,
        "unit_cost": format(_money(product.unit_cost), ".2f"),
        "stock_value": format(stock_value, ".2f"),
        "reorder_level": product.reorder_level,
    }


def get_stock_on_hand(category_id=None):
    return [
        serialize_stock_on_hand_row(product)
        for product in get_stock_on_hand_queryset(category_id)
    ]


def get_low_stock_queryset(category_id=None):
    queryset = (
        Product.objects.filter(LOW_STOCK_Q)
        .select_related("category")
        .defer("image", "category__image")
        .annotate(
            shortfall=ExpressionWrapper(
                F("reorder_level") - F("quantity_on_hand"),
                output_field=IntegerField(),
            ),
            on_order=Coalesce(
                Subquery(_open_on_order_subquery(), output_field=IntegerField()),
                Value(0),
                output_field=IntegerField(),
            ),
        )
        .order_by("-shortfall", "sku", "id")
    )
    if category_id is not None:
        queryset = queryset.filter(category_id=category_id)
    return queryset


def serialize_low_stock_row(product: Product) -> dict:
    return {
        "product_id": product.pk,
        "sku": product.sku,
        "name": product.name,
        "category_id": product.category_id,
        "category_name": product.category.name,
        "quantity_on_hand": product.quantity_on_hand,
        "reorder_level": product.reorder_level,
        "shortfall": product.shortfall,
        "on_order": product.on_order,
    }


def get_low_stock(category_id=None):
    return [
        serialize_low_stock_row(product)
        for product in get_low_stock_queryset(category_id)
    ]


STOCK_ON_HAND_CSV_COLUMNS = (
    "product_id",
    "sku",
    "name",
    "category_id",
    "category_name",
    "quantity_on_hand",
    "unit_cost",
    "stock_value",
    "reorder_level",
)

LOW_STOCK_CSV_COLUMNS = (
    "product_id",
    "sku",
    "name",
    "category_id",
    "category_name",
    "quantity_on_hand",
    "reorder_level",
    "shortfall",
    "on_order",
)

_CSV_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def _safe_csv_cell(value):
    if isinstance(value, str) and value.startswith(_CSV_FORMULA_PREFIXES):
        return f"'{value}"
    return value


def _encode_csv_row(values) -> bytes:
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow([_safe_csv_cell(v) for v in values])
    return buffer.getvalue().encode("utf-8")


def stream_report_csv(queryset, serializer_fn, columns):
    yield b"\xef\xbb\xbf" + _encode_csv_row(columns)
    for item in queryset.iterator(chunk_size=500):
        row = serializer_fn(item)
        yield _encode_csv_row(row[col] for col in columns)


def get_business_window(period_days):
    business_timezone = ZoneInfo(settings.BUSINESS_TIME_ZONE)
    local_now = timezone.now().astimezone(business_timezone)
    start_date = local_now.date() - timedelta(days=period_days - 1)

    start = datetime.combine(start_date, time.min)
    end = datetime.combine(local_now.date() + timedelta(days=1), time.min)
    start = timezone.make_aware(start, business_timezone)
    end = timezone.make_aware(end, business_timezone)
    return start, end


def _get_week_bucket_day(local_day, local_start):
    bucket_day = local_day - timedelta(days=local_day.weekday())
    return max(bucket_day, local_start)


def get_dashboard_movement(period_days):
    period_start, period_end = get_business_window(period_days)
    business_timezone = ZoneInfo(settings.BUSINESS_TIME_ZONE)
    local_start = period_start.astimezone(business_timezone).date()
    local_end = (
        period_end.astimezone(business_timezone).date()
        - timedelta(days=1)
    )

    rows = (
        StockTransaction.objects.filter(
            created_at__gte=period_start,
            created_at__lt=period_end,
            doc__doc_type__in=("RECEIPT", "ISSUE"),
        )
        .values("created_at", "doc__doc_type", "quantity_change")
    )

    if period_days in (7, 30):
        totals = {}
        day = local_start
        while day <= local_end:
            totals[day.isoformat()] = {
                "date": day.isoformat(),
                "units_in": 0,
                "units_out": 0,
            }
            day += timedelta(days=1)

        for row in rows:
            local_day = row["created_at"].astimezone(business_timezone).date()
            bucket = totals.get(local_day.isoformat())
            if bucket is None:
                continue
            if row["doc__doc_type"] == "RECEIPT":
                bucket["units_in"] += abs(row["quantity_change"])
            else:
                bucket["units_out"] += abs(row["quantity_change"])

        return {
            "period_days": period_days,
            "bucket": "day",
            "buckets": list(totals.values()),
        }

    week_starts = []
    week_start = local_start
    week_starts.append(week_start)
    next_monday = week_start + timedelta(days=(7 - week_start.weekday()) % 7)
    if next_monday == week_start:
        next_monday += timedelta(days=7)
    week_start = next_monday
    while week_start <= local_end:
        week_starts.append(week_start)
        week_start += timedelta(days=7)

    totals = {
        day.isoformat(): {
            "week_start": day.isoformat(),
            "units_in": 0,
            "units_out": 0,
        }
        for day in week_starts
    }

    for row in rows:
        local_day = row["created_at"].astimezone(business_timezone).date()
        bucket_day = _get_week_bucket_day(local_day, local_start)
        bucket = totals.get(bucket_day.isoformat())
        if bucket is None:
            if bucket_day not in week_starts:
                continue
            bucket = totals[bucket_day.isoformat()]
        if row["doc__doc_type"] == "RECEIPT":
            bucket["units_in"] += abs(row["quantity_change"])
        else:
            bucket["units_out"] += abs(row["quantity_change"])

    return {
        "period_days": period_days,
        "bucket": "week",
        "buckets": list(totals.values()),
    }


def get_dashboard_value_by_category():
    rows = (
        Product.objects.filter(is_active=True)
        .values("category_id", "category__name")
        .annotate(
            value=Coalesce(
                Sum(
                    ExpressionWrapper(
                        F("quantity_on_hand") * F("unit_cost"),
                        output_field=MONEY_FIELD,
                    )
                ),
                ZERO_MONEY,
                output_field=MONEY_FIELD,
            )
        )
        .order_by("category__name")
    )

    result = []
    for row in rows:
        value = _money(row["value"])
        if value <= ZERO_MONEY:
            continue
        result.append(
            {
                "category_id": row["category_id"],
                "category_name": row["category__name"],
                "value": format(value, ".2f"),
            }
        )
    result.sort(
        key=lambda row: (
            -Decimal(row["value"]),
            row["category_name"],
        )
    )
    return result


def get_dashboard_low_stock():
    products = (
        Product.objects.filter(LOW_STOCK_Q | OUT_OF_STOCK_Q)
        .defer("image")
        .annotate(
            is_out=Case(
                When(quantity_on_hand=0, then=Value(0)),
                default=Value(1),
                output_field=IntegerField(),
            ),
            shortfall=ExpressionWrapper(
                F("reorder_level") - F("quantity_on_hand"),
                output_field=IntegerField(),
            ),
            on_order=Coalesce(
                Subquery(_open_on_order_subquery(), output_field=IntegerField()),
                Value(0),
                output_field=IntegerField(),
            ),
        )
        .order_by("is_out", "-shortfall", "sku", "id")
    )
    return [
        {
            "product_id": product.pk,
            "sku": product.sku,
            "name": product.name,
            "quantity_on_hand": product.quantity_on_hand,
            "reorder_level": product.reorder_level,
            "shortfall": product.shortfall,
            "on_order": product.on_order,
        }
        for product in products
    ]


def get_dashboard_open_purchase_orders():
    open_statuses = (
        PurchaseOrder.Status.ORDERED,
        PurchaseOrder.Status.PARTIALLY_RECEIVED,
    )
    business_timezone = ZoneInfo(settings.BUSINESS_TIME_ZONE)
    business_today = timezone.now().astimezone(business_timezone).date()
    result = []

    orders = (
        PurchaseOrder.objects.filter(status__in=open_statuses)
        .select_related("supplier")
        .defer("supplier__image")
        .annotate(
            outstanding_quantity=Coalesce(
                Sum(
                    F("items__quantity_ordered") - F("items__quantity_received"),
                    output_field=IntegerField(),
                ),
                Value(0),
                output_field=IntegerField(),
            ),
            outstanding_value=Coalesce(
                Sum(
                    ExpressionWrapper(
                        (F("items__quantity_ordered") - F("items__quantity_received"))
                        * F("items__unit_cost"),
                        output_field=MONEY_FIELD,
                    )
                ),
                ZERO_MONEY,
                output_field=MONEY_FIELD,
            ),
        )
    )

    for po in orders:
        is_overdue = bool(
            po.expected_date is not None
            and po.expected_date < business_today
        )
        result.append(
            {
                "id": po.pk,
                "po_number": po.po_number,
                "status": po.status,
                "supplier_name": po.supplier.name,
                "expected_date": (
                    po.expected_date.isoformat()
                    if po.expected_date is not None
                    else None
                ),
                "is_overdue": is_overdue,
                "outstanding_quantity": po.outstanding_quantity or 0,
                "outstanding_value": format(
                    _money(po.outstanding_value),
                    ".2f",
                ),
            }
        )

    result.sort(
        key=lambda row: (
            0 if row["is_overdue"] else (
                1 if row["expected_date"] is not None else 2
            ),
            row["expected_date"] or "9999-12-31",
            row["po_number"],
        )
    )
    return result


def get_dashboard_recent_activity():
    result = []
    documents = (
        StockDocument.objects.select_related("created_by")
        .annotate(
            product_count=Count(
                "transactions__product",
                distinct=True,
            ),
            product_name=Min("transactions__product__name"),
            units=Coalesce(
                Sum(
                    Abs("transactions__quantity_change"),
                    output_field=IntegerField(),
                ),
                Value(0),
                output_field=IntegerField(),
            ),
        )
        .order_by("-created_at", "-id")[:10]
    )
    for document in documents:
        product_name = document.product_name or None
        created_at = document.created_at
        if timezone.is_aware(created_at):
            created_at_text = timezone.localtime(created_at).isoformat()
        else:
            created_at_text = created_at.isoformat()
        result.append(
            {
                "id": document.pk,
                "doc_number": document.doc_number,
                "doc_type": document.doc_type,
                "reason_code": (
                    document.reason_code
                    if document.doc_type == "ISSUE"
                    else None
                ),
                "product_name": (
                    f"{document.product_count} products"
                    if document.product_count > 1
                    else product_name
                ),
                "units": document.units or 0,
                "created_by": document.created_by.username,
                "created_at": created_at_text,
            }
        )
    return result


def get_dashboard_summary(period_days):
    product_totals = Product.objects.filter(is_active=True).aggregate(
        cost=Coalesce(
            Sum(
                ExpressionWrapper(
                    F("quantity_on_hand") * F("unit_cost"),
                    output_field=MONEY_FIELD,
                )
            ),
            ZERO_MONEY,
            output_field=MONEY_FIELD,
        ),
        retail=Coalesce(
            Sum(
                ExpressionWrapper(
                    F("quantity_on_hand") * F("selling_price"),
                    output_field=MONEY_FIELD,
                )
            ),
            ZERO_MONEY,
            output_field=MONEY_FIELD,
        ),
        low_count=Count(
            "id",
            filter=LOW_STOCK_Q,
        ),
        out_count=Count(
            "id",
            filter=OUT_OF_STOCK_Q,
        ),
    )

    open_statuses = (
        PurchaseOrder.Status.ORDERED,
        PurchaseOrder.Status.PARTIALLY_RECEIVED,
    )
    business_timezone = ZoneInfo(settings.BUSINESS_TIME_ZONE)
    business_today = timezone.now().astimezone(business_timezone).date()
    open_order_counts = PurchaseOrder.objects.filter(
        status__in=open_statuses
    ).aggregate(
        open_count=Count("id"),
        overdue_count=Count(
            "id",
            filter=Q(expected_date__lt=business_today),
        ),
    )
    open_items = PurchaseOrderItem.objects.filter(po__status__in=open_statuses)
    outstanding = open_items.aggregate(
        value=Coalesce(
            Sum(
                ExpressionWrapper(
                    (F("quantity_ordered") - F("quantity_received"))
                    * F("unit_cost"),
                    output_field=MONEY_FIELD,
                )
            ),
            ZERO_MONEY,
            output_field=MONEY_FIELD,
        )
    )

    period_start, period_end = get_business_window(period_days)
    losses = StockTransaction.objects.filter(
        created_at__gte=period_start,
        created_at__lt=period_end,
    ).filter(
        Q(doc__doc_type="ISSUE", doc__reason_code="DAMAGED_LOST")
        | Q(doc__doc_type="ADJUSTMENT", quantity_change__lt=0)
    ).aggregate(
        amount=Coalesce(
            Sum(
                ExpressionWrapper(
                    Abs("quantity_change") * F("unit_cost"),
                    output_field=MONEY_FIELD,
                )
            ),
            ZERO_MONEY,
            output_field=MONEY_FIELD,
        )
    )

    return {
        "period_days": period_days,
        "stock_value": {
            "cost": format(_money(product_totals["cost"]), ".2f"),
            "retail": format(_money(product_totals["retail"]), ".2f"),
        },
        "low_stock_count": product_totals["low_count"] or 0,
        "out_of_stock_count": product_totals["out_count"] or 0,
        "open_purchase_orders": {
            "count": open_order_counts["open_count"] or 0,
            "outstanding_value": format(
                _money(outstanding["value"]),
                ".2f",
            ),
        },
        "losses": {
            "amount": format(
                _money(losses["amount"]),
                ".2f",
            ),
        },
        "alert_counts": {
            "out_of_stock": product_totals["out_count"] or 0,
            "overdue_purchase_orders": open_order_counts["overdue_count"] or 0,
        },
    }
