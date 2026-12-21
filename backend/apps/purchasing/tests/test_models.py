import threading
from concurrent.futures import ThreadPoolExecutor

from django.db import close_old_connections
from django.db import IntegrityError, transaction
from django.db.models.deletion import ProtectedError
from django.test import TestCase, TransactionTestCase

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.purchasing.models import (
    PurchaseOrder,
    PurchaseOrderItem,
    Supplier,
)


class PurchasingModelTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username="purchasing-admin",
            full_name="Purchasing Admin",
            password="Strong-purchasing-admin-42",
            role=User.Role.ADMIN,
        )
        self.supplier = Supplier.objects.create(
            name="Metro Components",
            contact_person="Ava Reyes",
            email="sales@example.com",
            is_active=True,
        )
        self.category = Category.objects.create(name="Phones")
        self.product = Product.objects.create(
            sku="PHONE-001",
            name="Test Phone",
            category=self.category,
            unit_cost="300.00",
            selling_price="400.00",
            reorder_level=5,
            quantity_on_hand=10,
        )

    def test_supplier_duplicate_name_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Supplier.objects.create(name="Metro Components")

    def test_supplier_deactivation_keeps_row(self):
        self.supplier.is_active = False
        self.supplier.save(update_fields=["is_active", "updated_at"])

        self.supplier.refresh_from_db()
        self.assertFalse(self.supplier.is_active)
        self.assertTrue(Supplier.objects.filter(id=self.supplier.id).exists())

    def test_po_numbers_are_generated_and_unique(self):
        purchase_orders = [
            PurchaseOrder.objects.create(
                supplier=self.supplier,
                created_by=self.admin,
            )
            for _ in range(3)
        ]

        numbers = [purchase_order.po_number for purchase_order in purchase_orders]
        self.assertTrue(all(number.startswith("PO-") for number in numbers))
        self.assertEqual(len(numbers), len(set(numbers)))

    def test_duplicate_po_number_rejected(self):
        purchase_order = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                PurchaseOrder.objects.create(
                    po_number=purchase_order.po_number,
                    supplier=self.supplier,
                    created_by=self.admin,
                )

    def test_duplicate_po_product_item_rejected(self):
        purchase_order = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
        )
        PurchaseOrderItem.objects.create(
            po=purchase_order,
            product=self.product,
            quantity_ordered=5,
            quantity_received=0,
            unit_cost="300.00",
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                PurchaseOrderItem.objects.create(
                    po=purchase_order,
                    product=self.product,
                    quantity_ordered=3,
                    quantity_received=0,
                    unit_cost="300.00",
                )

    def test_zero_or_negative_quantity_ordered_rejected(self):
        purchase_order = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
        )

        for quantity in (0, -1):
            with self.subTest(quantity=quantity):
                with self.assertRaises(IntegrityError):
                    with transaction.atomic():
                        PurchaseOrderItem.objects.create(
                            po=purchase_order,
                            product=self.product,
                            quantity_ordered=quantity,
                            quantity_received=0,
                            unit_cost="300.00",
                        )

    def test_negative_quantity_received_rejected(self):
        purchase_order = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                PurchaseOrderItem.objects.create(
                    po=purchase_order,
                    product=self.product,
                    quantity_ordered=5,
                    quantity_received=-1,
                    unit_cost="300.00",
                )

    def test_quantity_received_above_ordered_rejected(self):
        purchase_order = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                PurchaseOrderItem.objects.create(
                    po=purchase_order,
                    product=self.product,
                    quantity_ordered=5,
                    quantity_received=6,
                    unit_cost="300.00",
                )

    def test_negative_unit_cost_rejected(self):
        purchase_order = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                PurchaseOrderItem.objects.create(
                    po=purchase_order,
                    product=self.product,
                    quantity_ordered=5,
                    quantity_received=0,
                    unit_cost="-1.00",
                )

    def test_invalid_po_status_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                PurchaseOrder.objects.create(
                    supplier=self.supplier,
                    created_by=self.admin,
                    status="UNKNOWN",
                )

    def test_valid_po_statuses_accepted(self):
        for status in (
            "DRAFT",
            "ORDERED",
            "PARTIALLY_RECEIVED",
            "RECEIVED",
            "CANCELLED",
        ):
            with self.subTest(status=status):
                purchase_order = PurchaseOrder.objects.create(
                    supplier=self.supplier,
                    created_by=self.admin,
                    status=status,
                )
                self.assertEqual(purchase_order.status, status)

    def test_supplier_with_purchase_orders_cannot_be_deleted(self):
        PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
        )

        with self.assertRaises(ProtectedError):
            self.supplier.delete()

    def test_expected_date_before_order_date_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                PurchaseOrder.objects.create(
                    supplier=self.supplier,
                    created_by=self.admin,
                    order_date="2026-12-20",
                    expected_date="2026-12-19",
                )


class ConcurrentPurchaseOrderNumberTests(TransactionTestCase):
    reset_sequences = True

    def setUp(self):
        self.admin = User.objects.create_user(
            username="concurrent-purchasing-admin",
            full_name="Concurrent Purchasing Admin",
            password="Strong-concurrent-purchasing-admin-42",
            role=User.Role.ADMIN,
        )
        self.supplier = Supplier.objects.create(name="Concurrent Supplier")

    def test_concurrent_po_creates_receive_distinct_numbers(self):
        barrier = threading.Barrier(5)

        def create_po(_worker):
            close_old_connections()
            barrier.wait(timeout=10)
            purchase_order = PurchaseOrder.objects.create(
                supplier_id=self.supplier.id,
                created_by_id=self.admin.id,
            )
            close_old_connections()
            return purchase_order.po_number

        with ThreadPoolExecutor(max_workers=5) as executor:
            futures = [executor.submit(create_po, index) for index in range(5)]
            numbers = [future.result(timeout=20) for future in futures]

        self.assertEqual(len(numbers), len(set(numbers)))
        self.assertTrue(all(number.startswith("PO-") for number in numbers))
