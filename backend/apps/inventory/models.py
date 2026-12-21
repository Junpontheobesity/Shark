from django.conf import settings
from django.db import connection, models

from apps.catalog.models import Product
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem


class StockDocument(models.Model):
    class DocumentType(models.TextChoices):
        RECEIPT = "RECEIPT", "Receipt"
        ISSUE = "ISSUE", "Issue"
        ADJUSTMENT = "ADJUSTMENT", "Adjustment"

    class ReasonCode(models.TextChoices):
        SALE = "SALE", "Sale"
        DAMAGED_LOST = "DAMAGED_LOST", "Damaged or lost"
        RETURN_TO_SUPPLIER = "RETURN_TO_SUPPLIER", "Return to supplier"
        INTERNAL_USE = "INTERNAL_USE", "Internal use"

    doc_number = models.CharField(max_length=30, unique=True)
    doc_type = models.CharField(max_length=20, choices=DocumentType.choices)
    po = models.ForeignKey(
        PurchaseOrder,
        on_delete=models.PROTECT,
        related_name="stock_documents",
        db_index=True,
        blank=True,
        null=True,
    )
    reason_code = models.CharField(
        max_length=30,
        choices=ReasonCode.choices,
        blank=True,
        null=True,
    )
    note = models.CharField(max_length=500, blank=True, null=True)
    request_key = models.CharField(max_length=64, unique=True)
    payload_hash = models.CharField(max_length=64, blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="stock_documents",
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(doc_type__in=("RECEIPT", "ISSUE", "ADJUSTMENT")),
                name="inv_doc_type_valid",
            ),
            models.CheckConstraint(
                condition=~models.Q(doc_type="RECEIPT") | models.Q(po__isnull=False),
                name="inv_doc_receipt_po",
            ),
            models.CheckConstraint(
                condition=~models.Q(doc_type="ISSUE") | models.Q(reason_code__isnull=False),
                name="inv_doc_issue_reason",
            ),
            models.CheckConstraint(
                condition=~models.Q(doc_type="ADJUSTMENT") | models.Q(note__isnull=False),
                name="inv_doc_adjust_note",
            ),
            models.CheckConstraint(
                condition=models.Q(
                    reason_code__in=(
                        "SALE",
                        "DAMAGED_LOST",
                        "RETURN_TO_SUPPLIER",
                        "INTERNAL_USE",
                    )
                )
                | models.Q(reason_code__isnull=True),
                name="inv_doc_reason_valid",
            ),
            models.CheckConstraint(
                condition=models.Q(doc_type="RECEIPT") | models.Q(po__isnull=True),
                name="inv_doc_non_receipt_no_po",
            ),
            models.CheckConstraint(
                condition=models.Q(doc_type="ISSUE")
                | models.Q(reason_code__isnull=True),
                name="inv_doc_non_issue_no_reason",
            ),
        ]
        indexes = [
            models.Index(fields=["doc_type", "created_at"], name="inv_doc_type_created"),
            models.Index(fields=["created_at"], name="inv_doc_created_idx"),
        ]

    def save(self, *args, **kwargs):
        prefixes = {
            self.DocumentType.RECEIPT: ("RCV", "INVENTORY_RECEIPT_SEQ"),
            self.DocumentType.ISSUE: ("ISS", "INVENTORY_ISSUE_SEQ"),
            self.DocumentType.ADJUSTMENT: ("ADJ", "INVENTORY_ADJUSTMENT_SEQ"),
        }
        if not self.doc_number and self.doc_type in prefixes:
            prefix, sequence = prefixes[self.doc_type]
            with connection.cursor() as cursor:
                cursor.execute(f"SELECT {sequence}.NEXTVAL FROM dual")
                sequence_value = cursor.fetchone()[0]
            self.doc_number = f"{prefix}-{sequence_value:06d}"
        super().save(*args, **kwargs)

    def __str__(self):
        return self.doc_number


class StockTransaction(models.Model):
    doc = models.ForeignKey(
        StockDocument,
        on_delete=models.PROTECT,
        related_name="transactions",
        db_index=True,
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name="stock_transactions",
        db_index=True,
    )
    quantity_change = models.IntegerField()
    balance_after = models.IntegerField()
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2)
    po_item = models.ForeignKey(
        PurchaseOrderItem,
        on_delete=models.PROTECT,
        related_name="stock_transactions",
        db_index=True,
        blank=True,
        null=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=~models.Q(quantity_change=0),
                name="inv_txn_qty_not_zero",
            ),
            models.CheckConstraint(
                condition=models.Q(balance_after__gte=0),
                name="inv_txn_balance_gte0",
            ),
            models.CheckConstraint(
                condition=models.Q(unit_cost__gte=0),
                name="inv_txn_cost_gte0",
            ),
        ]
        indexes = [
            models.Index(
                fields=["product", "created_at"],
                name="inv_txn_product_created",
            ),
            models.Index(fields=["created_at"], name="inv_txn_created"),
        ]


class ProductSerial(models.Model):
    class Status(models.TextChoices):
        IN_STOCK = "IN_STOCK", "In stock"
        OUT = "OUT", "Out"

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name="serials",
        db_index=True,
    )
    serial_number = models.CharField(max_length=100)
    status = models.CharField(max_length=10, choices=Status.choices)
    in_txn = models.ForeignKey(
        StockTransaction,
        on_delete=models.PROTECT,
        related_name="serial_entries_in",
        db_index=True,
    )
    out_txn = models.ForeignKey(
        StockTransaction,
        on_delete=models.PROTECT,
        related_name="serial_entries_out",
        db_index=True,
        blank=True,
        null=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["serial_number"],
                name="inv_serial_number_unique",
            ),
            models.CheckConstraint(
                condition=models.Q(status__in=("IN_STOCK", "OUT")),
                name="inv_serial_status_valid",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(status="IN_STOCK", out_txn__isnull=True)
                    | models.Q(status="OUT", out_txn__isnull=False)
                ),
                name="inv_serial_out_txn_valid",
            ),
        ]
        indexes = [
            models.Index(
                fields=["product", "status"],
                name="inv_serial_product_status",
            ),
        ]

    def save(self, *args, **kwargs):
        if self.serial_number is not None:
            self.serial_number = self.serial_number.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.serial_number
