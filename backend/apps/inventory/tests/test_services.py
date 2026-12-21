# Assumed service signatures:
# receive_stock(*, actor: User, po: PurchaseOrder, request_key: str,
#               lines=[{"po_item": PurchaseOrderItem, "quantity": int}])
#     -> StockDocument
# issue_stock(*, actor: User, request_key: str, reason_code: str,
#             lines=[{"product": Product, "quantity": int}]) -> StockDocument
# adjust_stock(*, actor: User, request_key: str, note: str,
#              lines=[{"product": Product, "counted_quantity": int}])
#     -> StockDocument
# Expected domain errors: core.exceptions.InsufficientStock (insufficient_stock)
# and core.exceptions.OverReceipt (over_receipt); negative counts raise ValidationError.
# Invalid PO receipt states raise core.exceptions.InvalidStatusTransition.

import threading
import uuid
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from decimal import Decimal
from unittest.mock import patch

from django.db import DatabaseError, close_old_connections, connection, connections
from django.db.models import Sum
from django.test import TransactionTestCase
from rest_framework.exceptions import ValidationError

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.inventory.models import ProductSerial, StockDocument, StockTransaction
from apps.inventory import services as inventory_services
from apps.inventory.services import adjust_stock, issue_stock, receive_stock
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem, Supplier
from core.exceptions import (
    DuplicateSerial,
    IdempotencyConflict,
    InsufficientStock,
    InvalidStatusTransition,
    OverReceipt,
)


class InventoryServiceTests(TransactionTestCase):
    reset_sequences = True

    def setUp(self):
        self.admin = User.objects.create_user(
            username="inventory-service-admin",
            full_name="Inventory Service Admin",
            password="Strong-inventory-service-admin-42",
            role=User.Role.ADMIN,
        )
        self.category = Category.objects.create(name="Inventory Service Category")
        self.supplier = Supplier.objects.create(name="Inventory Service Supplier")
        self.product = self.create_product("SERVICE-001")
        self.assert_stock_invariant(self.product)

    def create_product(self, sku, unit_cost="100.00"):
        return Product.objects.create(
            sku=sku,
            name=f"Product {sku}",
            category=self.category,
            unit_cost=unit_cost,
            selling_price="150.00",
            reorder_level=2,
            quantity_on_hand=0,
        )

    def create_po(self, lines, status=PurchaseOrder.Status.ORDERED):
        po = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
            status=status,
        )
        items = []
        for product, ordered, received, unit_cost in lines:
            items.append(
                PurchaseOrderItem.objects.create(
                    po=po,
                    product=product,
                    quantity_ordered=ordered,
                    quantity_received=received,
                    unit_cost=unit_cost,
                )
            )
        return po, items

    def seed_stock(self, product, quantity, unit_cost=None):
        if quantity <= 0:
            raise ValueError("Opening stock quantity must be positive.")
        cost = Decimal(unit_cost if unit_cost is not None else product.unit_cost)
        po, items = self.create_po(
            [(product, quantity, quantity, cost)],
            status=PurchaseOrder.Status.RECEIVED,
        )
        return self.seed_receipt_line(po, items[0], quantity, cost)

    def seed_receipt_line(self, po, po_item, quantity, unit_cost):
        product = po_item.product
        cost = Decimal(unit_cost)
        product.refresh_from_db()
        document = StockDocument.objects.create(
            doc_type=StockDocument.DocumentType.RECEIPT,
            po=po,
            request_key=str(uuid.uuid4()),
            created_by=self.admin,
        )
        StockTransaction.objects.create(
            doc=document,
            product=product,
            quantity_change=quantity,
            balance_after=product.quantity_on_hand + quantity,
            unit_cost=cost,
            po_item=po_item,
        )
        product.refresh_from_db()
        product.quantity_on_hand += quantity
        product.unit_cost = cost
        product.save(update_fields=["quantity_on_hand", "unit_cost", "updated_at"])
        return document

    def assert_stock_invariant(self, *products):
        for product in products:
            ledger_quantity = (
                StockTransaction.objects.filter(product_id=product.id).aggregate(
                    quantity=Sum("quantity_change")
                )["quantity"]
                or 0
            )
            product.refresh_from_db()
            self.assertEqual(
                product.quantity_on_hand,
                ledger_quantity,
                f"{product.sku}: cached on-hand differs from ledger sum",
            )
            if product.tracks_serial:
                in_stock_count = ProductSerial.objects.filter(
                    product_id=product.id,
                    status=ProductSerial.Status.IN_STOCK,
                ).count()
                self.assertEqual(
                    product.quantity_on_hand,
                    in_stock_count,
                    f"{product.sku}: cached on-hand differs from IN_STOCK serial count",
                )

    def run_concurrently(self, calls):
        barrier = threading.Barrier(len(calls))

        def run(call):
            close_old_connections()
            try:
                barrier.wait(timeout=10)
                try:
                    return call()
                except Exception as error:
                    return error
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=len(calls)) as executor:
            futures = [executor.submit(run, call) for call in calls]
            return [future.result(timeout=30) for future in futures]

    @contextmanager
    def fail_transaction_insert_for_product(self, product_id):
        trigger_name = "INV_TEST_FAIL_TXN"
        table_name = StockTransaction._meta.db_table
        with connection.cursor() as cursor:
            cursor.execute(
                f"""
                CREATE OR REPLACE TRIGGER {trigger_name}
                BEFORE INSERT ON {table_name}
                FOR EACH ROW
                WHEN (NEW.product_id = {int(product_id)})
                BEGIN
                    RAISE_APPLICATION_ERROR(-20001, 'forced inventory test failure');
                END;
                """
            )
        try:
            yield
        finally:
            with connection.cursor() as cursor:
                cursor.execute(f"DROP TRIGGER {trigger_name}")

    def test_concurrent_issues_of_last_unit_allow_exactly_one_success(self):
        self.seed_stock(self.product, 1)
        request_keys = [str(uuid.uuid4()), str(uuid.uuid4())]

        results = self.run_concurrently(
            [
                lambda request_key=request_key: issue_stock(
                    actor=self.admin,
                    request_key=request_key,
                    reason_code=StockDocument.ReasonCode.INTERNAL_USE,
                    lines=[{"product": self.product, "quantity": 1}],
                )
                for request_key in request_keys
            ]
        )

        successes = [result for result in results if isinstance(result, StockDocument)]
        failures = [result for result in results if isinstance(result, Exception)]
        self.assertEqual(len(successes), 1)
        self.assertEqual(len(failures), 1)
        self.assertIsInstance(failures[0], InsufficientStock)
        self.product.refresh_from_db()
        self.assertEqual(self.product.quantity_on_hand, 0)
        self.assertEqual(
            StockDocument.objects.filter(request_key__in=request_keys).count(),
            1,
        )
        self.assert_stock_invariant(self.product)

    def test_same_request_key_reuses_document_sequentially(self):
        self.seed_stock(self.product, 3)
        request_key = str(uuid.uuid4())
        arguments = {
            "actor": self.admin,
            "request_key": request_key,
            "reason_code": StockDocument.ReasonCode.INTERNAL_USE,
            "lines": [{"product": self.product, "quantity": 1}],
        }

        first = issue_stock(**arguments)
        second = issue_stock(**arguments)

        self.assertEqual(first.id, second.id)
        self.assertEqual(
            StockDocument.objects.filter(request_key=request_key).count(),
            1,
        )
        self.assertEqual(
            StockTransaction.objects.filter(doc__request_key=request_key).count(),
            1,
        )
        self.assert_stock_invariant(self.product)

    def test_concurrent_same_request_key_returns_one_document(self):
        self.seed_stock(self.product, 3)
        request_key = str(uuid.uuid4())

        results = self.run_concurrently(
            [
                lambda: issue_stock(
                    actor=self.admin,
                    request_key=request_key,
                    reason_code=StockDocument.ReasonCode.INTERNAL_USE,
                    lines=[{"product": self.product, "quantity": 1}],
                )
                for _ in range(2)
            ]
        )

        self.assertTrue(all(isinstance(result, StockDocument) for result in results))
        self.assertEqual(results[0].id, results[1].id)
        self.assertEqual(
            StockDocument.objects.filter(request_key=request_key).count(),
            1,
        )
        self.assertEqual(
            StockTransaction.objects.filter(doc__request_key=request_key).count(),
            1,
        )
        self.assert_stock_invariant(self.product)

    def test_receipt_rejects_quantity_above_po_outstanding(self):
        po, items = self.create_po([(self.product, 3, 1, Decimal("80.00"))])
        self.seed_receipt_line(po, items[0], 1, Decimal("80.00"))
        request_key = str(uuid.uuid4())

        with self.assertRaises(OverReceipt):
            receive_stock(
                actor=self.admin,
                po=po,
                request_key=request_key,
                lines=[{"po_item": items[0], "quantity": 3}],
            )

        items[0].refresh_from_db()
        self.assertEqual(items[0].quantity_received, 1)
        self.assertFalse(StockDocument.objects.filter(request_key=request_key).exists())
        self.assert_stock_invariant(self.product)

    def test_receipt_rejects_serial_count_not_equal_quantity(self):
        tracked = self.create_product("SERVICE-SERIAL-RECEIVE")
        tracked.tracks_serial = 1
        tracked.save(update_fields=["tracks_serial", "updated_at"])
        po, items = self.create_po([(tracked, 2, 0, Decimal("80.00"))])
        request_key = str(uuid.uuid4())

        with self.assertRaises(ValidationError):
            receive_stock(
                actor=self.admin,
                po=po,
                request_key=request_key,
                lines=[{
                    "po_item": items[0],
                    "quantity": 2,
                    "serials": ["SER-RECEIVE-ONLY-ONE"],
                }],
            )

        items[0].refresh_from_db()
        tracked.refresh_from_db()
        self.assertEqual(items[0].quantity_received, 0)
        self.assertEqual(tracked.quantity_on_hand, 0)
        self.assertFalse(
            StockDocument.objects.filter(request_key=request_key).exists()
        )
        self.assert_stock_invariant(tracked)

    def test_issue_rejects_quantity_above_on_hand(self):
        self.seed_stock(self.product, 2)
        request_key = str(uuid.uuid4())

        with self.assertRaises(InsufficientStock):
            issue_stock(
                actor=self.admin,
                request_key=request_key,
                reason_code=StockDocument.ReasonCode.DAMAGED_LOST,
                lines=[{"product": self.product, "quantity": 3}],
            )

        self.product.refresh_from_db()
        self.assertEqual(self.product.quantity_on_hand, 2)
        self.assertFalse(StockDocument.objects.filter(request_key=request_key).exists())
        self.assert_stock_invariant(self.product)

    def test_issue_rejects_serial_not_in_stock(self):
        tracked = self.create_product("SERVICE-SERIAL-OUT")
        tracked.tracks_serial = 1
        tracked.save(update_fields=["tracks_serial", "updated_at"])
        seed_document = self.seed_stock(tracked, 1)
        in_txn = seed_document.transactions.first()
        serial = ProductSerial.objects.create(
            product=tracked,
            serial_number="SER-OUT",
            status=ProductSerial.Status.OUT,
            in_txn=in_txn,
            out_txn=in_txn,
        )
        ProductSerial.objects.create(
            product=tracked,
            serial_number="SER-OUT-AVAILABLE",
            status=ProductSerial.Status.IN_STOCK,
            in_txn=in_txn,
        )
        request_key = str(uuid.uuid4())

        with self.assertRaises(ValidationError):
            issue_stock(
                actor=self.admin,
                request_key=request_key,
                reason_code=StockDocument.ReasonCode.INTERNAL_USE,
                lines=[{
                    "product": tracked,
                    "quantity": 1,
                    "serials": [serial.serial_number],
                }],
            )

        tracked.refresh_from_db()
        self.assertEqual(tracked.quantity_on_hand, 1)
        self.assertFalse(
            StockDocument.objects.filter(request_key=request_key).exists()
        )
        self.assert_stock_invariant(tracked)

    def test_issue_rejects_serial_count_not_equal_quantity(self):
        tracked = self.create_product("SERVICE-SERIAL-COUNT")
        tracked.tracks_serial = 1
        tracked.save(update_fields=["tracks_serial", "updated_at"])
        seed_document = self.seed_stock(tracked, 1)
        in_txn = seed_document.transactions.first()
        serial = ProductSerial.objects.create(
            product=tracked,
            serial_number="SER-COUNT",
            status=ProductSerial.Status.IN_STOCK,
            in_txn=in_txn,
        )
        request_key = str(uuid.uuid4())

        with self.assertRaises(ValidationError):
            issue_stock(
                actor=self.admin,
                request_key=request_key,
                reason_code=StockDocument.ReasonCode.INTERNAL_USE,
                lines=[{
                    "product": tracked,
                    "quantity": 1,
                    "serials": [],
                }],
            )

        tracked.refresh_from_db()
        self.assertEqual(tracked.quantity_on_hand, 1)
        self.assertTrue(
            ProductSerial.objects.filter(
                product=tracked,
                serial_number=serial.serial_number,
                status=ProductSerial.Status.IN_STOCK,
            ).exists()
        )
        self.assert_stock_invariant(tracked)

    def test_serial_receipt_normalizes_and_creates_in_stock_serials(self):
        tracked = self.create_product("SERVICE-SERIAL-RECEIVE-SUCCESS")
        tracked.tracks_serial = 1
        tracked.save(update_fields=["tracks_serial", "updated_at"])
        po, items = self.create_po([(tracked, 2, 0, Decimal("80.00"))])

        document = receive_stock(
            actor=self.admin,
            po=po,
            request_key=str(uuid.uuid4()),
            lines=[{
                "po_item": items[0],
                "quantity": 2,
                "serials": ["  alpha-1  ", "beta-1"],
            }],
        )

        transaction = StockTransaction.objects.get(doc=document, product=tracked)
        serials = ProductSerial.objects.filter(product=tracked).order_by("serial_number")
        self.assertEqual(
            list(serials.values_list("serial_number", "status", "in_txn_id", "out_txn_id")),
            [
                ("ALPHA-1", ProductSerial.Status.IN_STOCK, transaction.id, None),
                ("BETA-1", ProductSerial.Status.IN_STOCK, transaction.id, None),
            ],
        )
        self.assert_stock_invariant(tracked)

    def test_serial_receipt_rejects_duplicate_numbers_before_mutation(self):
        tracked = self.create_product("SERVICE-SERIAL-RECEIVE-DUPLICATE")
        tracked.tracks_serial = 1
        tracked.save(update_fields=["tracks_serial", "updated_at"])
        po, items = self.create_po([(tracked, 2, 0, Decimal("80.00"))])
        request_key = str(uuid.uuid4())

        with self.assertRaises(DuplicateSerial):
            receive_stock(
                actor=self.admin,
                po=po,
                request_key=request_key,
                lines=[{
                    "po_item": items[0],
                    "quantity": 2,
                    "serials": [" duplicate-1 ", "DUPLICATE-1"],
                }],
            )

        items[0].refresh_from_db()
        tracked.refresh_from_db()
        self.assertEqual(items[0].quantity_received, 0)
        self.assertFalse(StockDocument.objects.filter(request_key=request_key).exists())
        self.assert_stock_invariant(tracked)

    def test_serial_issue_flips_in_stock_serial_to_out(self):
        tracked = self.create_product("SERVICE-SERIAL-ISSUE-SUCCESS")
        tracked.tracks_serial = 1
        tracked.save(update_fields=["tracks_serial", "updated_at"])
        seed_document = self.seed_stock(tracked, 1)
        in_txn = seed_document.transactions.first()
        serial = ProductSerial.objects.create(
            product=tracked,
            serial_number="SER-ISSUE-SUCCESS",
            status=ProductSerial.Status.IN_STOCK,
            in_txn=in_txn,
        )

        document = issue_stock(
            actor=self.admin,
            request_key=str(uuid.uuid4()),
            reason_code=StockDocument.ReasonCode.INTERNAL_USE,
            lines=[{
                "product": tracked,
                "quantity": 1,
                "serials": ["  ser-issue-success  "],
            }],
        )

        out_txn = StockTransaction.objects.get(doc=document, product=tracked)
        serial.refresh_from_db()
        self.assertEqual(serial.status, ProductSerial.Status.OUT)
        self.assertEqual(serial.out_txn_id, out_txn.id)
        self.assert_stock_invariant(tracked)

    def test_serial_positive_adjustment_creates_in_stock_rows(self):
        tracked = self.create_product("SERVICE-SERIAL-ADJUST-POS")
        tracked.tracks_serial = 1
        tracked.save(update_fields=["tracks_serial", "updated_at"])

        document = adjust_stock(
            actor=self.admin,
            request_key=str(uuid.uuid4()),
            note="Found units",
            lines=[{
                "product": tracked,
                "counted_quantity": 2,
                "serials": [" adj-pos-1 ", "ADJ-POS-2"],
            }],
        )

        txn = StockTransaction.objects.get(doc=document, product=tracked)
        serials = ProductSerial.objects.filter(product=tracked)
        self.assertEqual(serials.filter(status=ProductSerial.Status.IN_STOCK).count(), 2)
        self.assertFalse(serials.exclude(in_txn_id=txn.id).exists())
        self.assert_stock_invariant(tracked)

    def test_serial_negative_adjustment_flips_in_stock_rows_to_out(self):
        tracked = self.create_product("SERVICE-SERIAL-ADJUST-NEG")
        tracked.tracks_serial = 1
        tracked.save(update_fields=["tracks_serial", "updated_at"])
        seed_document = self.seed_stock(tracked, 2)
        in_txn = seed_document.transactions.first()
        first = ProductSerial.objects.create(
            product=tracked,
            serial_number="ADJ-NEG-1",
            status=ProductSerial.Status.IN_STOCK,
            in_txn=in_txn,
        )
        second = ProductSerial.objects.create(
            product=tracked,
            serial_number="ADJ-NEG-2",
            status=ProductSerial.Status.IN_STOCK,
            in_txn=in_txn,
        )

        document = adjust_stock(
            actor=self.admin,
            request_key=str(uuid.uuid4()),
            note="Cycle count",
            lines=[{
                "product": tracked,
                "counted_quantity": 1,
                "serials": [" adj-neg-2 "],
            }],
        )

        out_txn = StockTransaction.objects.get(doc=document, product=tracked)
        first.refresh_from_db()
        second.refresh_from_db()
        self.assertEqual(first.status, ProductSerial.Status.IN_STOCK)
        self.assertEqual(second.status, ProductSerial.Status.OUT)
        self.assertEqual(second.out_txn_id, out_txn.id)
        self.assert_stock_invariant(tracked)

    def test_issue_rejects_zero_and_negative_quantities(self):
        self.seed_stock(self.product, 2)

        for quantity in (0, -1):
            with self.subTest(quantity=quantity):
                request_key = str(uuid.uuid4())
                with self.assertRaises(ValidationError):
                    issue_stock(
                        actor=self.admin,
                        request_key=request_key,
                        reason_code=StockDocument.ReasonCode.INTERNAL_USE,
                        lines=[{"product": self.product, "quantity": quantity}],
                    )

                self.assertFalse(
                    StockDocument.objects.filter(request_key=request_key).exists()
                )
                self.assert_stock_invariant(self.product)

    def test_adjustment_rejects_negative_counted_quantity(self):
        self.seed_stock(self.product, 2)
        request_key = str(uuid.uuid4())

        with self.assertRaises(ValidationError):
            adjust_stock(
                actor=self.admin,
                request_key=request_key,
                note="Invalid negative count",
                lines=[{"product": self.product, "counted_quantity": -1}],
            )

        self.product.refresh_from_db()
        self.assertEqual(self.product.quantity_on_hand, 2)
        self.assertFalse(StockDocument.objects.filter(request_key=request_key).exists())
        self.assert_stock_invariant(self.product)

    def test_partial_receipt_updates_po_status(self):
        po, items = self.create_po([(self.product, 5, 0, Decimal("80.00"))])

        receive_stock(
            actor=self.admin,
            po=po,
            request_key=str(uuid.uuid4()),
            lines=[{"po_item": items[0], "quantity": 2}],
        )

        po.refresh_from_db()
        items[0].refresh_from_db()
        self.assertEqual(po.status, PurchaseOrder.Status.PARTIALLY_RECEIVED)
        self.assertEqual(items[0].quantity_received, 2)
        self.assert_stock_invariant(self.product)

    def test_full_receipt_updates_po_status(self):
        po, items = self.create_po([(self.product, 5, 0, Decimal("80.00"))])

        receive_stock(
            actor=self.admin,
            po=po,
            request_key=str(uuid.uuid4()),
            lines=[{"po_item": items[0], "quantity": 2}],
        )
        items[0].refresh_from_db()
        receive_stock(
            actor=self.admin,
            po=po,
            request_key=str(uuid.uuid4()),
            lines=[{"po_item": items[0], "quantity": 3}],
        )

        po.refresh_from_db()
        items[0].refresh_from_db()
        self.assertEqual(po.status, PurchaseOrder.Status.RECEIVED)
        self.assertEqual(items[0].quantity_received, 5)
        self.assert_stock_invariant(self.product)

    def test_receipt_rejects_draft_received_and_cancelled_purchase_orders(self):
        scenarios = (
            (PurchaseOrder.Status.DRAFT, 0, InvalidStatusTransition),
            (PurchaseOrder.Status.RECEIVED, 5, InvalidStatusTransition),
            (PurchaseOrder.Status.CANCELLED, 0, InvalidStatusTransition),
        )

        for status, received, expected_error in scenarios:
            with self.subTest(status=status):
                po, items = self.create_po(
                    [
                        (
                            self.product,
                            5,
                            received,
                            Decimal("80.00"),
                        )
                    ],
                    status=status,
                )
                if received:
                    self.seed_receipt_line(po, items[0], received, Decimal("80.00"))

                request_key = str(uuid.uuid4())
                with self.assertRaises(expected_error):
                    receive_stock(
                        actor=self.admin,
                        po=po,
                        request_key=request_key,
                        lines=[{"po_item": items[0], "quantity": 1}],
                    )

                po.refresh_from_db()
                items[0].refresh_from_db()
                self.assertEqual(po.status, status)
                self.assertEqual(items[0].quantity_received, received)
                self.assertFalse(
                    StockDocument.objects.filter(request_key=request_key).exists()
                )
                self.assert_stock_invariant(self.product)

    def test_receipt_updates_current_cost_and_snapshots_cost(self):
        po, items = self.create_po([(self.product, 4, 0, Decimal("87.25"))])

        document = receive_stock(
            actor=self.admin,
            po=po,
            request_key=str(uuid.uuid4()),
            lines=[{"po_item": items[0], "quantity": 2}],
        )

        self.product.refresh_from_db()
        transaction = StockTransaction.objects.get(doc=document, product=self.product)
        self.assertEqual(self.product.unit_cost, Decimal("87.25"))
        self.assertEqual(transaction.unit_cost, Decimal("87.25"))
        self.assertEqual(transaction.quantity_change, 2)
        self.assertEqual(transaction.balance_after, 2)
        self.assert_stock_invariant(self.product)

    def test_receipt_reuses_document_for_same_request_key(self):
        po, items = self.create_po([(self.product, 4, 0, Decimal("87.25"))])
        request_key = str(uuid.uuid4())

        first = receive_stock(
            actor=self.admin,
            po=po,
            request_key=request_key,
            lines=[{"po_item": items[0], "quantity": 2}],
        )
        retry = receive_stock(
            actor=self.admin,
            po=po,
            request_key=request_key,
            lines=[{"po_item": items[0], "quantity": 2}],
        )

        self.assertEqual(first.id, retry.id)
        self.assertIsNotNone(first.payload_hash)
        self.assertTrue(first.doc_number.startswith("RCV-"))
        self.assertEqual(
            StockDocument.objects.filter(request_key=request_key).count(),
            1,
        )
        self.assertEqual(
            StockTransaction.objects.filter(doc__request_key=request_key).count(),
            1,
        )
        items[0].refresh_from_db()
        self.assertEqual(items[0].quantity_received, 2)
        self.assert_stock_invariant(self.product)

    def test_request_key_rejects_different_doc_type_or_payload(self):
        po, items = self.create_po([(self.product, 4, 0, Decimal("87.25"))])
        request_key = str(uuid.uuid4())

        receive_stock(
            actor=self.admin,
            po=po,
            request_key=request_key,
            lines=[{"po_item": items[0], "quantity": 2}],
        )

        with self.assertRaises(IdempotencyConflict):
            receive_stock(
                actor=self.admin,
                po=po,
                request_key=request_key,
                lines=[{"po_item": items[0], "quantity": 1}],
            )

        with self.assertRaises(IdempotencyConflict):
            issue_stock(
                actor=self.admin,
                request_key=request_key,
                reason_code=StockDocument.ReasonCode.INTERNAL_USE,
                lines=[{"product": self.product, "quantity": 1}],
            )

        with self.assertRaises(IdempotencyConflict):
            adjust_stock(
                actor=self.admin,
                request_key=request_key,
                note="Attempt reuse across ops",
                lines=[{"product": self.product, "counted_quantity": 5}],
            )

        self.assertEqual(
            StockDocument.objects.filter(request_key=request_key).count(),
            1,
        )
        self.assert_stock_invariant(self.product)

    def test_concurrent_receipts_with_same_request_key_return_one_document(self):
        first_po, first_items = self.create_po(
            [(self.product, 4, 0, Decimal("87.25"))]
        )
        request_key = str(uuid.uuid4())

        results = self.run_concurrently(
            [
                lambda: receive_stock(
                    actor=self.admin,
                    po=first_po,
                    request_key=request_key,
                    lines=[{"po_item": first_items[0], "quantity": 2}],
                ),
                lambda: receive_stock(
                    actor=self.admin,
                    po=first_po,
                    request_key=request_key,
                    lines=[{"po_item": first_items[0], "quantity": 2}],
                ),
            ]
        )

        self.assertTrue(all(isinstance(result, StockDocument) for result in results))
        self.assertEqual(results[0].id, results[1].id)
        self.assertEqual(
            StockDocument.objects.filter(request_key=request_key).count(),
            1,
        )
        self.assertEqual(
            StockTransaction.objects.filter(doc__request_key=request_key).count(),
            1,
        )
        self.assert_stock_invariant(self.product)

    def test_concurrent_receipts_with_same_request_key_and_different_payload_conflict(self):
        second_product = self.create_product("SERVICE-002")
        first_po, first_items = self.create_po(
            [(self.product, 4, 0, Decimal("87.25"))]
        )
        second_po, second_items = self.create_po(
            [(second_product, 4, 0, Decimal("92.50"))]
        )
        request_key = str(uuid.uuid4())

        results = self.run_concurrently(
            [
                lambda: receive_stock(
                    actor=self.admin,
                    po=first_po,
                    request_key=request_key,
                    lines=[{"po_item": first_items[0], "quantity": 2}],
                ),
                lambda: receive_stock(
                    actor=self.admin,
                    po=second_po,
                    request_key=request_key,
                    lines=[{"po_item": second_items[0], "quantity": 2}],
                ),
            ]
        )

        documents = [r for r in results if isinstance(r, StockDocument)]
        conflicts = [r for r in results if isinstance(r, IdempotencyConflict)]
        self.assertEqual(len(documents), 1)
        self.assertEqual(len(conflicts), 1)
        self.assertEqual(
            StockDocument.objects.filter(request_key=request_key).count(),
            1,
        )
        self.assert_stock_invariant(self.product, second_product)

    def test_concurrent_same_key_receipt_reuses_document_after_po_is_received(self):
        po, items = self.create_po([(self.product, 2, 0, Decimal("87.25"))])
        request_key = str(uuid.uuid4())
        initial_lookups = threading.Barrier(2)
        thread_state = threading.local()
        original_lookup = inventory_services._find_request_document

        def synchronize_initial_lookup(key):
            document = original_lookup(key)
            if not getattr(thread_state, "initial_lookup_done", False):
                thread_state.initial_lookup_done = True
                self.assertIsNone(document)
                initial_lookups.wait(timeout=10)
            return document

        with patch(
            "apps.inventory.services._find_request_document",
            side_effect=synchronize_initial_lookup,
        ):
            results = self.run_concurrently(
                [
                    lambda: receive_stock(
                        actor=self.admin,
                        po=po,
                        request_key=request_key,
                        lines=[{"po_item": items[0], "quantity": 2}],
                    )
                    for _ in range(2)
                ]
            )

        self.assertTrue(all(isinstance(result, StockDocument) for result in results))
        self.assertEqual(results[0].id, results[1].id)
        po.refresh_from_db()
        items[0].refresh_from_db()
        self.assertEqual(po.status, PurchaseOrder.Status.RECEIVED)
        self.assertEqual(items[0].quantity_received, 2)
        self.assertEqual(
            StockDocument.objects.filter(request_key=request_key).count(),
            1,
        )
        self.assertEqual(
            StockTransaction.objects.filter(doc__request_key=request_key).count(),
            1,
        )
        self.assert_stock_invariant(self.product)

    def test_adjustment_uses_signed_difference_from_counted_quantity(self):
        self.seed_stock(self.product, 5)

        document = adjust_stock(
            actor=self.admin,
            request_key=str(uuid.uuid4()),
            note="Cycle count",
            lines=[{"product": self.product, "counted_quantity": 3}],
        )

        transaction = StockTransaction.objects.get(doc=document, product=self.product)
        self.assertEqual(transaction.quantity_change, -2)
        self.assertEqual(transaction.balance_after, 3)
        self.assert_stock_invariant(self.product)

    def test_ledger_lines_store_balance_after_and_cost_snapshot(self):
        self.seed_stock(self.product, 5, unit_cost="123.45")

        issue = issue_stock(
            actor=self.admin,
            request_key=str(uuid.uuid4()),
            reason_code=StockDocument.ReasonCode.INTERNAL_USE,
            lines=[{"product": self.product, "quantity": 2}],
        )
        adjustment = adjust_stock(
            actor=self.admin,
            request_key=str(uuid.uuid4()),
            note="Cycle count",
            lines=[{"product": self.product, "counted_quantity": 4}],
        )

        issue_line = StockTransaction.objects.get(doc=issue, product=self.product)
        adjustment_line = StockTransaction.objects.get(
            doc=adjustment,
            product=self.product,
        )
        self.assertEqual(issue_line.quantity_change, -2)
        self.assertEqual(issue_line.balance_after, 3)
        self.assertEqual(issue_line.unit_cost, Decimal("123.45"))
        self.assertEqual(adjustment_line.quantity_change, 1)
        self.assertEqual(adjustment_line.balance_after, 4)
        self.assertEqual(adjustment_line.unit_cost, Decimal("123.45"))
        self.assert_stock_invariant(self.product)

    def test_service_failure_after_first_ledger_line_rolls_back_everything(self):
        second_product = self.create_product("SERVICE-002", unit_cost="200.00")
        po, items = self.create_po(
            [
                (self.product, 5, 0, Decimal("80.00")),
                (second_product, 5, 0, Decimal("90.00")),
            ]
        )
        request_key = str(uuid.uuid4())
        document_count = StockDocument.objects.count()
        transaction_count = StockTransaction.objects.count()
        initial_products = {
            product.id: (
                product.quantity_on_hand,
                Decimal(str(product.unit_cost)),
            )
            for product in (self.product, second_product)
        }

        with self.fail_transaction_insert_for_product(second_product.id):
            with self.assertRaises(DatabaseError):
                receive_stock(
                    actor=self.admin,
                    po=po,
                    request_key=request_key,
                    lines=[
                        {"po_item": items[0], "quantity": 2},
                        {"po_item": items[1], "quantity": 2},
                    ],
                )

        self.assertEqual(StockDocument.objects.count(), document_count)
        self.assertEqual(StockTransaction.objects.count(), transaction_count)
        self.assertFalse(StockDocument.objects.filter(request_key=request_key).exists())
        po.refresh_from_db()
        self.assertEqual(po.status, PurchaseOrder.Status.ORDERED)
        for item in items:
            item.refresh_from_db()
            self.assertEqual(item.quantity_received, 0)
        for product in (self.product, second_product):
            product.refresh_from_db()
            self.assertEqual(
                (product.quantity_on_hand, product.unit_cost),
                initial_products[product.id],
            )
        self.assert_stock_invariant(self.product, second_product)

    def test_concurrent_duplicate_serial_across_distinct_requests_raises_duplicate_serial(self):
        first_tracked = self.create_product("SER-RACE-001")
        first_tracked.tracks_serial = 1
        first_tracked.save(update_fields=["tracks_serial", "updated_at"])
        second_tracked = self.create_product("SER-RACE-002")
        second_tracked.tracks_serial = 1
        second_tracked.save(update_fields=["tracks_serial", "updated_at"])

        first_po, first_items = self.create_po(
            [(first_tracked, 1, 0, Decimal("100.00"))]
        )
        second_po, second_items = self.create_po(
            [(second_tracked, 1, 0, Decimal("100.00"))]
        )
        key_one = str(uuid.uuid4())
        key_two = str(uuid.uuid4())
        insert_barrier = threading.Barrier(2)
        original_create_serials = inventory_services._create_serials

        def synchronized_create_serials(*, product, serial_numbers, in_txn):
            insert_barrier.wait(timeout=10)
            return original_create_serials(
                product=product,
                serial_numbers=serial_numbers,
                in_txn=in_txn,
            )

        with patch(
            "apps.inventory.services._create_serials",
            side_effect=synchronized_create_serials,
        ):
            results = self.run_concurrently(
                [
                    lambda: receive_stock(
                        actor=self.admin,
                        po=first_po,
                        request_key=key_one,
                        lines=[
                            {
                                "po_item": first_items[0],
                                "quantity": 1,
                                "serials": ["RACE-SERIAL-001"],
                            }
                        ],
                    ),
                    lambda: receive_stock(
                        actor=self.admin,
                        po=second_po,
                        request_key=key_two,
                        lines=[
                            {
                                "po_item": second_items[0],
                                "quantity": 1,
                                "serials": ["race-serial-001"],
                            }
                        ],
                    ),
                ]
            )

        documents = [r for r in results if isinstance(r, StockDocument)]
        duplicates = [r for r in results if isinstance(r, DuplicateSerial)]
        self.assertEqual(len(documents), 1)
        self.assertEqual(len(duplicates), 1)
        self.assertEqual(
            ProductSerial.objects.filter(serial_number="RACE-SERIAL-001").count(),
            1,
        )
        self.assertEqual(
            StockDocument.objects.filter(request_key__in=[key_one, key_two]).count(),
            1,
        )
        self.assert_stock_invariant(first_tracked, second_tracked)

    def test_serials_rejected_on_non_serialized_products(self):
        self.seed_stock(self.product, 3)
        po, items = self.create_po([(self.product, 2, 0, Decimal("50.00"))])

        with self.assertRaises(ValidationError):
            receive_stock(
                actor=self.admin,
                po=po,
                request_key=str(uuid.uuid4()),
                lines=[
                    {
                        "po_item": items[0],
                        "quantity": 1,
                        "serials": ["UNTRACKED-SN-1"],
                    }
                ],
            )

        with self.assertRaises(ValidationError):
            issue_stock(
                actor=self.admin,
                request_key=str(uuid.uuid4()),
                reason_code=StockDocument.ReasonCode.SALE,
                lines=[
                    {
                        "product": self.product,
                        "quantity": 1,
                        "serials": ["UNTRACKED-SN-1"],
                    }
                ],
            )

        with self.assertRaises(ValidationError):
            adjust_stock(
                actor=self.admin,
                request_key=str(uuid.uuid4()),
                note="Untracked serial attempt",
                lines=[
                    {
                        "product": self.product,
                        "counted_quantity": 4,
                        "serials": ["UNTRACKED-SN-1"],
                    }
                ],
            )

        self.assert_stock_invariant(self.product)
