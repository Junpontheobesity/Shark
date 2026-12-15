import uuid

from django.db import IntegrityError, transaction
from django.db.models.deletion import ProtectedError
from django.test import TestCase

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.inventory.models import StockDocument, StockTransaction
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem, Supplier


class InventoryModelTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username="inventory-admin",
            full_name="Inventory Admin",
            password="Strong-inventory-admin-42",
            role=User.Role.ADMIN,
        )
        self.category = Category.objects.create(name="Inventory Phones")
        self.product = Product.objects.create(
            sku="INV-PHONE-001",
            name="Inventory Phone",
            category=self.category,
            unit_cost="300.00",
            selling_price="400.00",
            reorder_level=5,
            quantity_on_hand=10,
        )
        self.supplier = Supplier.objects.create(name="Inventory Supplier")
        self.purchase_order = PurchaseOrder.objects.create(
            po_number="PO-INV-001",
            supplier=self.supplier,
            created_by=self.admin,
        )
        self.po_item = PurchaseOrderItem.objects.create(
            po=self.purchase_order,
            product=self.product,
            quantity_ordered=5,
            quantity_received=0,
            unit_cost="300.00",
        )

    def create_document(self, **overrides):
        values = {
            "doc_type": "RECEIPT",
            "po": self.purchase_order,
            "request_key": str(uuid.uuid4()),
            "created_by": self.admin,
        }
        values.update(overrides)
        return StockDocument.objects.create(**values)

    def create_transaction(self, **overrides):
        document = overrides.pop("doc", self.create_document())
        values = {
            "doc": document,
            "product": self.product,
            "quantity_change": 1,
            "balance_after": 11,
            "unit_cost": "300.00",
        }
        values.update(overrides)
        return StockTransaction.objects.create(**values)

    def test_doc_numbers_are_generated_with_type_prefixes(self):
        receipt = self.create_document(doc_type="RECEIPT")
        issue = self.create_document(
            doc_type="ISSUE",
            po=None,
            reason_code="SALE",
        )
        adjustment = self.create_document(
            doc_type="ADJUSTMENT",
            po=None,
            note="Count correction",
        )

        self.assertTrue(receipt.doc_number.startswith("RCV-"))
        self.assertTrue(issue.doc_number.startswith("ISS-"))
        self.assertTrue(adjustment.doc_number.startswith("ADJ-"))

    def test_duplicate_doc_number_rejected(self):
        document = self.create_document(doc_number="RCV-DUPLICATE")

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                StockDocument.objects.create(
                    doc_number=document.doc_number,
                    doc_type="ISSUE",
                    reason_code="SALE",
                    request_key=str(uuid.uuid4()),
                    created_by=self.admin,
                )

    def test_duplicate_request_key_rejected(self):
        request_key = str(uuid.uuid4())
        self.create_document(request_key=request_key)

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_document(request_key=request_key)

    def test_receipt_requires_purchase_order(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_document(doc_type="RECEIPT", po=None)

    def test_issue_requires_reason_code(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_document(doc_type="ISSUE", po=None, reason_code=None)

    def test_adjustment_requires_note(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_document(doc_type="ADJUSTMENT", po=None, note=None)

    def test_invalid_document_type_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_document(doc_type="UNKNOWN", po=None)

    def test_invalid_issue_reason_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_document(
                    doc_type="ISSUE",
                    po=None,
                    reason_code="UNKNOWN",
                )

    def test_quantity_change_zero_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_transaction(quantity_change=0)

    def test_negative_balance_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_transaction(balance_after=-1)

    def test_negative_unit_cost_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_transaction(unit_cost="-1.00")

    def test_stock_document_created_by_is_protected(self):
        self.create_document()

        with self.assertRaises(ProtectedError):
            self.admin.delete()

    def test_stock_document_po_is_protected(self):
        self.create_document()

        with self.assertRaises(ProtectedError):
            self.purchase_order.delete()

    def test_stock_transaction_product_is_protected(self):
        self.create_transaction()

        with self.assertRaises(ProtectedError):
            self.product.delete()

    def test_stock_transaction_document_is_protected(self):
        document = self.create_document()
        self.create_transaction(doc=document)

        with self.assertRaises(ProtectedError):
            document.delete()

    def test_stock_transaction_po_item_is_protected(self):
        document = self.create_document()
        self.create_transaction(doc=document, po_item=self.po_item)

        with self.assertRaises(ProtectedError):
            self.po_item.delete()
