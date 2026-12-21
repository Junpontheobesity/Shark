from datetime import datetime, time, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db.models import Count, DecimalField, ExpressionWrapper, F, Min, Q, Sum
from django.db.models.functions import Abs, Coalesce
from django.utils import timezone

from apps.catalog.models import Product
from apps.inventory.models import StockDocument, StockTransaction
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem


MONEY_FIELD = DecimalField(max_digits=12, decimal_places=2)
ZERO_MONEY = Decimal("0.00")


def _money(value):
    if value is None:
        return ZERO_MONEY
    return Decimal(value).quantize(Decimal("0.01"))


def get_stock_on_hand(category_id=None):
    queryset = (
        Product.objects.filter(is_active=True)
        .select_related("category")
        .defer("image", "category__image")
        .order_by("sku", "id")
    )
    if category_id is not None:
        queryset = queryset.filter(category_id=category_id)

    result = []
    for product in queryset:
        stock_value = _money(
            Decimal(product.quantity_on_hand) * product.unit_cost
        )
        result.append(
            {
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
        )
    return result


def get_low_stock(category_id=None):
    open_statuses = (
        PurchaseOrder.Status.ORDERED,
        PurchaseOrder.Status.PARTIALLY_RECEIVED,
    )
    on_order_rows = (
        PurchaseOrderItem.objects.filter(po__status__in=open_statuses)
        .values("product_id")
        .annotate(on_order=Sum(F("quantity_ordered") - F("quantity_received")))
    )
    on_order = {
        row["product_id"]: row["on_order"] or 0
        for row in on_order_rows
    }

    queryset = (
        Product.objects.filter(
            is_active=True,
            quantity_on_hand__gt=0,
        )
        .filter(quantity_on_hand__lte=F("reorder_level"))
        .select_related("category")
        .defer("image", "category__image")
    )
    if category_id is not None:
        queryset = queryset.filter(category_id=category_id)

    result = []
    for product in queryset:
        shortfall = product.reorder_level - product.quantity_on_hand
        result.append(
            {
                "product_id": product.pk,
                "sku": product.sku,
                "name": product.name,
                "category_id": product.category_id,
                "category_name": product.category.name,
                "quantity_on_hand": product.quantity_on_hand,
                "reorder_level": product.reorder_level,
                "shortfall": shortfall,
                "on_order": on_order.get(product.pk, 0),
            }
        )
    result.sort(key=lambda row: (-row["shortfall"], row["sku"]))
    return result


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
    open_statuses = (
        PurchaseOrder.Status.ORDERED,
        PurchaseOrder.Status.PARTIALLY_RECEIVED,
    )
    on_order_rows = (
        PurchaseOrderItem.objects.filter(po__status__in=open_statuses)
        .values("product_id")
        .annotate(
            on_order=Sum(
                F("quantity_ordered") - F("quantity_received")
            )
        )
    )
    on_order = {
        row["product_id"]: row["on_order"] or 0
        for row in on_order_rows
    }

    products = (
        Product.objects.filter(
            is_active=True,
        )
        .filter(quantity_on_hand__lte=F("reorder_level"))
        .defer("image")
    )
    result = []
    for product in products:
        shortfall = product.reorder_level - product.quantity_on_hand
        result.append(
            {
                "product_id": product.pk,
                "sku": product.sku,
                "name": product.name,
                "quantity_on_hand": product.quantity_on_hand,
                "reorder_level": product.reorder_level,
                "shortfall": shortfall,
                "on_order": on_order.get(product.pk, 0),
            }
        )
    result.sort(key=lambda row: (-row["shortfall"], row["sku"]))
    return result


def get_dashboard_open_purchase_orders():
    open_statuses = (
        PurchaseOrder.Status.ORDERED,
        PurchaseOrder.Status.PARTIALLY_RECEIVED,
    )
    business_timezone = ZoneInfo(settings.BUSINESS_TIME_ZONE)
    business_today = timezone.now().astimezone(business_timezone).date()
    result = []

    for po in (
        PurchaseOrder.objects.filter(status__in=open_statuses)
        .select_related("supplier")
        .defer("supplier__image")
    ):
        item_totals = po.items.aggregate(
            outstanding_quantity=Sum(
                F("quantity_ordered") - F("quantity_received")
            ),
            outstanding_value=Coalesce(
                Sum(
                    ExpressionWrapper(
                        (F("quantity_ordered") - F("quantity_received"))
                        * F("unit_cost"),
                        output_field=MONEY_FIELD,
                    )
                ),
                ZERO_MONEY,
                output_field=MONEY_FIELD,
            ),
        )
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
                "outstanding_quantity": item_totals["outstanding_quantity"] or 0,
                "outstanding_value": format(
                    _money(item_totals["outstanding_value"]),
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
        )
        .order_by("-created_at", "-id")[:10]
    )
    for document in documents:
        product_name = document.product_name or None
        units = document.transactions.aggregate(
            units=Coalesce(
                Sum(Abs("quantity_change")),
                0,
            )
        )["units"]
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
                "units": units or 0,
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
            filter=Q(quantity_on_hand__gt=0)
            & Q(quantity_on_hand__lte=F("reorder_level")),
        ),
        out_count=Count(
            "id",
            filter=Q(quantity_on_hand=0),
        ),
    )

    open_statuses = (
        PurchaseOrder.Status.ORDERED,
        PurchaseOrder.Status.PARTIALLY_RECEIVED,
    )
    open_orders = PurchaseOrder.objects.filter(status__in=open_statuses)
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
    damage_loss = StockTransaction.objects.filter(
        created_at__gte=period_start,
        created_at__lt=period_end,
        doc__doc_type="ISSUE",
        doc__reason_code="DAMAGED_LOST",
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
    adjustment_loss = StockTransaction.objects.filter(
        created_at__gte=period_start,
        created_at__lt=period_end,
        doc__doc_type="ADJUSTMENT",
        quantity_change__lt=0,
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

    business_timezone = ZoneInfo(settings.BUSINESS_TIME_ZONE)
    business_today = timezone.now().astimezone(business_timezone).date()
    overdue_count = open_orders.filter(
        expected_date__lt=business_today,
    ).count()

    return {
        "period_days": period_days,
        "stock_value": {
            "cost": format(_money(product_totals["cost"]), ".2f"),
            "retail": format(_money(product_totals["retail"]), ".2f"),
        },
        "low_stock_count": product_totals["low_count"] or 0,
        "out_of_stock_count": product_totals["out_count"] or 0,
        "open_purchase_orders": {
            "count": open_orders.count(),
            "outstanding_value": format(
                _money(outstanding["value"]),
                ".2f",
            ),
        },
        "losses": {
            "amount": format(
                _money(damage_loss["amount"])
                + _money(adjustment_loss["amount"]),
                ".2f",
            ),
        },
        "alert_counts": {
            "out_of_stock": product_totals["out_count"] or 0,
            "overdue_purchase_orders": overdue_count,
        },
    }
