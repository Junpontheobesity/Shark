from django.conf import settings
from django.db import connection, models

from apps.catalog.models import Product


class Supplier(models.Model):
    name = models.CharField(max_length=150)
    contact_person = models.CharField(max_length=100, blank=True, null=True)
    phone = models.CharField(max_length=30, blank=True, null=True)
    email = models.EmailField(max_length=254, blank=True, null=True)
    address = models.CharField(max_length=255, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    image = models.BinaryField(blank=True, null=True)
    image_name = models.CharField(max_length=255, blank=True, null=True)
    image_content_type = models.CharField(max_length=100, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["name"],
                name="purch_supplier_name_unique",
            ),
        ]

    def save(self, *args, **kwargs):
        if self.name is not None:
            self.name = self.name.strip()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class PurchaseOrder(models.Model):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        ORDERED = "ORDERED", "Ordered"
        PARTIALLY_RECEIVED = "PARTIALLY_RECEIVED", "Partially received"
        RECEIVED = "RECEIVED", "Received"
        CANCELLED = "CANCELLED", "Cancelled"

    po_number = models.CharField(max_length=30, unique=True)
    supplier = models.ForeignKey(
        Supplier,
        on_delete=models.PROTECT,
        related_name="purchase_orders",
        db_index=True,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )
    order_date = models.DateField(blank=True, null=True)
    expected_date = models.DateField(blank=True, null=True)
    notes = models.CharField(max_length=500, blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="purchase_orders",
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    status__in=(
                        "DRAFT",
                        "ORDERED",
                        "PARTIALLY_RECEIVED",
                        "RECEIVED",
                        "CANCELLED",
                    )
                ),
                name="purch_po_status_valid",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(order_date__isnull=True)
                    | models.Q(expected_date__isnull=True)
                    | models.Q(expected_date__gte=models.F("order_date"))
                ),
                name="purch_po_expected_gte_order",
            ),
        ]
        indexes = [
            models.Index(fields=["status"], name="purch_po_status_idx"),
            models.Index(
                fields=["status", "expected_date"],
                name="purch_po_status_exp_idx",
            ),
        ]

    def save(self, *args, **kwargs):
        if not self.po_number:
            self.po_number = self.generate_po_number()
        super().save(*args, **kwargs)

    @classmethod
    def generate_po_number(cls):
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT PURCHASING_PO_SEQ.NEXTVAL FROM dual"
            )
            sequence_value = cursor.fetchone()[0]
        return f"PO-{sequence_value:06d}"

    def __str__(self):
        return self.po_number


class PurchaseOrderItem(models.Model):
    po = models.ForeignKey(
        PurchaseOrder,
        on_delete=models.PROTECT,
        related_name="items",
        db_index=True,
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name="purchase_order_items",
        db_index=True,
    )
    quantity_ordered = models.IntegerField()
    quantity_received = models.IntegerField(default=0)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["po", "product"],
                name="purch_poitem_po_product_unique",
            ),
            models.CheckConstraint(
                condition=models.Q(quantity_ordered__gt=0),
                name="purch_poitem_ordered_gt0",
            ),
            models.CheckConstraint(
                condition=models.Q(quantity_received__gte=0),
                name="purch_poitem_received_gte0",
            ),
            models.CheckConstraint(
                condition=models.Q(quantity_received__lte=models.F("quantity_ordered")),
                name="purch_poitem_received_lte",
            ),
            models.CheckConstraint(
                condition=models.Q(unit_cost__gte=0),
                name="purch_poitem_cost_gte0",
            ),
        ]
