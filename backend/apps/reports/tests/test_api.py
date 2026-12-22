from datetime import datetime, timedelta, timezone as dt_timezone
from unittest.mock import patch

from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.inventory.models import StockDocument, StockTransaction
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem, Supplier


class DashboardSummaryApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="summary-admin",
            full_name="Summary Admin",
            password="Strong-summary-admin-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="summary-keeper",
            full_name="Summary Keeper",
            password="Strong-summary-keeper-42",
            role=User.Role.STOREKEEPER,
        )
        self.category = Category.objects.create(name="Summary Category")
        self.supplier = Supplier.objects.create(name="Summary Supplier")

        self.product_a = Product.objects.create(
            sku="SUM-A",
            name="Summary A",
            category=self.category,
            unit_cost="25.00",
            selling_price="40.00",
            reorder_level=5,
            quantity_on_hand=10,
        )
        self.product_b = Product.objects.create(
            sku="SUM-B",
            name="Summary B",
            category=self.category,
            unit_cost="10.00",
            selling_price="15.00",
            reorder_level=5,
            quantity_on_hand=3,
        )
        self.product_c = Product.objects.create(
            sku="SUM-C",
            name="Summary C",
            category=self.category,
            unit_cost="50.00",
            selling_price="70.00",
            reorder_level=5,
            quantity_on_hand=0,
        )
        Product.objects.create(
            sku="SUM-X",
            name="Inactive Summary",
            category=self.category,
            unit_cost="100.00",
            selling_price="200.00",
            reorder_level=0,
            quantity_on_hand=100,
            is_active=False,
        )

        now = timezone.now()
        today = timezone.localdate()
        self.ordered_po = self.create_po(
            "PO-SUM-ORDERED",
            PurchaseOrder.Status.ORDERED,
            today - timedelta(days=1),
        )
        self.create_po_item(self.ordered_po, self.product_a, 4, 0, "20.00")
        self.create_po_item(self.ordered_po, self.product_b, 2, 0, "10.00")

        self.partial_po = self.create_po(
            "PO-SUM-PARTIAL",
            PurchaseOrder.Status.PARTIALLY_RECEIVED,
            today + timedelta(days=2),
        )
        self.create_po_item(self.partial_po, self.product_c, 5, 2, "50.00")

        received_po = self.create_po(
            "PO-SUM-RECEIVED",
            PurchaseOrder.Status.RECEIVED,
            today - timedelta(days=2),
        )
        self.create_po_item(received_po, self.product_a, 1, 1, "25.00")

        draft_po = self.create_po(
            "PO-SUM-DRAFT",
            PurchaseOrder.Status.DRAFT,
            today - timedelta(days=3),
        )
        self.create_po_item(draft_po, self.product_a, 9, 0, "20.00")

        damage = StockDocument.objects.create(
            doc_number="ISS-SUM-DAMAGE",
            doc_type=StockDocument.DocumentType.ISSUE,
            reason_code=StockDocument.ReasonCode.DAMAGED_LOST,
            request_key="summary-damage",
            created_by=self.admin,
        )
        StockTransaction.objects.create(
            doc=damage,
            product=self.product_c,
            quantity_change=-2,
            balance_after=0,
            unit_cost="50.00",
        )

        negative_adjustment = StockDocument.objects.create(
            doc_number="ADJ-SUM-NEGATIVE",
            doc_type=StockDocument.DocumentType.ADJUSTMENT,
            note="Cycle count loss",
            request_key="summary-negative-adjustment",
            created_by=self.admin,
        )
        StockTransaction.objects.create(
            doc=negative_adjustment,
            product=self.product_b,
            quantity_change=-3,
            balance_after=0,
            unit_cost="10.00",
        )

        positive_adjustment = StockDocument.objects.create(
            doc_number="ADJ-SUM-POSITIVE",
            doc_type=StockDocument.DocumentType.ADJUSTMENT,
            note="Cycle count gain",
            request_key="summary-positive-adjustment",
            created_by=self.admin,
        )
        StockTransaction.objects.create(
            doc=positive_adjustment,
            product=self.product_a,
            quantity_change=4,
            balance_after=14,
            unit_cost="25.00",
        )

        old_damage = StockDocument.objects.create(
            doc_number="ISS-SUM-OLD-DAMAGE",
            doc_type=StockDocument.DocumentType.ISSUE,
            reason_code=StockDocument.ReasonCode.DAMAGED_LOST,
            request_key="summary-old-damage",
            created_by=self.admin,
        )
        old_transaction = StockTransaction.objects.create(
            doc=old_damage,
            product=self.product_c,
            quantity_change=-20,
            balance_after=0,
            unit_cost="50.00",
        )
        old_time = now - timedelta(days=91)
        StockTransaction.objects.filter(pk=old_transaction.pk).update(created_at=old_time)

    def create_po(self, number, status, expected_date):
        return PurchaseOrder.objects.create(
            po_number=number,
            supplier=self.supplier,
            status=status,
            expected_date=expected_date,
            created_by=self.admin,
        )

    def create_po_item(
        self,
        po,
        product,
        quantity_ordered,
        quantity_received,
        unit_cost,
    ):
        return PurchaseOrderItem.objects.create(
            po=po,
            product=product,
            quantity_ordered=quantity_ordered,
            quantity_received=quantity_received,
            unit_cost=unit_cost,
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def assert_fixed_summary(self, response):
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["stock_value"]["cost"], "280.00")
        self.assertEqual(response.data["stock_value"]["retail"], "445.00")
        self.assertEqual(response.data["low_stock_count"], 1)
        self.assertEqual(response.data["out_of_stock_count"], 1)
        self.assertEqual(response.data["open_purchase_orders"]["count"], 2)
        self.assertEqual(
            response.data["open_purchase_orders"]["outstanding_value"],
            "250.00",
        )
        self.assertEqual(response.data["losses"]["amount"], "130.00")
        self.assertEqual(response.data["alert_counts"]["out_of_stock"], 1)
        self.assertEqual(
            response.data["alert_counts"]["overdue_purchase_orders"],
            1,
        )

    def test_admin_and_storekeeper_get_fixed_summary(self):
        for user in (self.admin, self.keeper):
            with self.subTest(role=user.role):
                self.authenticate(user)
                response = self.client.get(
                    "/api/v1/dashboard/summary/?period=30"
                )
                self.assert_fixed_summary(response)
                self.assertEqual(response.data["period_days"], 30)

    def test_supported_period_values_and_default(self):
        self.authenticate(self.admin)
        for period in (7, 30, 90):
            with self.subTest(period=period):
                response = self.client.get(
                    f"/api/v1/dashboard/summary/?period={period}"
                )
                self.assert_fixed_summary(response)
                self.assertEqual(response.data["period_days"], period)

        response = self.client.get("/api/v1/dashboard/summary/")
        self.assert_fixed_summary(response)
        self.assertEqual(response.data["period_days"], 30)

    def test_invalid_period_returns_standard_validation_error(self):
        self.authenticate(self.admin)
        for period in ("", "14", "-1", "7.0", "abc"):
            with self.subTest(period=period):
                response = self.client.get(
                    "/api/v1/dashboard/summary/",
                    {"period": period},
                )
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.data["code"], "validation_error")

    def test_unauthenticated_request_returns_401(self):
        self.client.credentials()
        response = self.client.get("/api/v1/dashboard/summary/")
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["code"], "not_authenticated")

    @override_settings(BUSINESS_TIME_ZONE="Asia/Manila")
    @patch("apps.reports.services.timezone.now")
    def test_timezone_boundary_is_inclusive_on_local_midnight(self, mock_now):
        from datetime import datetime, timezone as dt_timezone

        mock_now.return_value = datetime(
            2026,
            1,
            11,
            12,
            0,
            tzinfo=dt_timezone.utc,
        )

        boundary_doc = StockDocument.objects.create(
            doc_number="ISS-SUM-BOUNDARY",
            doc_type=StockDocument.DocumentType.ISSUE,
            reason_code=StockDocument.ReasonCode.DAMAGED_LOST,
            request_key="summary-boundary",
            created_by=self.admin,
        )
        boundary_transaction = StockTransaction.objects.create(
            doc=boundary_doc,
            product=self.product_c,
            quantity_change=-1,
            balance_after=0,
            unit_cost="10.00",
        )
        StockTransaction.objects.filter(pk=boundary_transaction.pk).update(
            created_at=datetime(
                2026,
                1,
                4,
                16,
                0,
                tzinfo=dt_timezone.utc,
            )
        )

        before_doc = StockDocument.objects.create(
            doc_number="ISS-SUM-BEFORE",
            doc_type=StockDocument.DocumentType.ISSUE,
            reason_code=StockDocument.ReasonCode.DAMAGED_LOST,
            request_key="summary-before",
            created_by=self.admin,
        )
        before_transaction = StockTransaction.objects.create(
            doc=before_doc,
            product=self.product_c,
            quantity_change=-1,
            balance_after=0,
            unit_cost="20.00",
        )
        StockTransaction.objects.filter(pk=before_transaction.pk).update(
            created_at=datetime(
                2026,
                1,
                4,
                15,
                59,
                59,
                tzinfo=dt_timezone.utc,
            )
        )

        self.authenticate(self.admin)
        response = self.client.get(
            "/api/v1/dashboard/summary/",
            {"period": 7},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["losses"]["amount"], "10.00")

    @override_settings(BUSINESS_TIME_ZONE="UTC")
    @patch("apps.reports.services.timezone.now")
    def test_movement_fixed_buckets_and_period_validation(self, mock_now):
        mock_now.return_value = datetime(
            2026,
            1,
            31,
            12,
            0,
            tzinfo=dt_timezone.utc,
        )
        StockTransaction.objects.all().delete()
        StockDocument.objects.all().delete()

        receipt = StockDocument.objects.create(
            doc_number="RCV-SUM-MOVE",
            doc_type=StockDocument.DocumentType.RECEIPT,
            po=self.ordered_po,
            request_key="movement-fixed-receipt",
            created_by=self.admin,
        )
        receipt_a = StockTransaction.objects.create(
            doc=receipt,
            product=self.product_a,
            quantity_change=12,
            balance_after=22,
            unit_cost="25.00",
        )
        StockTransaction.objects.filter(pk=receipt_a.pk).update(
            created_at=datetime(2026, 1, 29, 12, 0, tzinfo=dt_timezone.utc)
        )

        issue = StockDocument.objects.create(
            doc_number="ISS-SUM-MOVE",
            doc_type=StockDocument.DocumentType.ISSUE,
            reason_code=StockDocument.ReasonCode.DAMAGED_LOST,
            request_key="movement-fixed-issue",
            created_by=self.admin,
        )
        issue_a = StockTransaction.objects.create(
            doc=issue,
            product=self.product_a,
            quantity_change=-5,
            balance_after=17,
            unit_cost="25.00",
        )
        StockTransaction.objects.filter(pk=issue_a.pk).update(
            created_at=datetime(2026, 1, 29, 13, 0, tzinfo=dt_timezone.utc)
        )

        receipt_two = StockDocument.objects.create(
            doc_number="RCV-SUM-MOVE-TWO",
            doc_type=StockDocument.DocumentType.RECEIPT,
            po=self.ordered_po,
            request_key="movement-fixed-receipt-two",
            created_by=self.admin,
        )
        receipt_b = StockTransaction.objects.create(
            doc=receipt_two,
            product=self.product_b,
            quantity_change=3,
            balance_after=6,
            unit_cost="10.00",
        )
        StockTransaction.objects.filter(pk=receipt_b.pk).update(
            created_at=datetime(2026, 1, 30, 12, 0, tzinfo=dt_timezone.utc)
        )

        issue_two = StockDocument.objects.create(
            doc_number="ISS-SUM-MOVE-TWO",
            doc_type=StockDocument.DocumentType.ISSUE,
            reason_code=StockDocument.ReasonCode.SALE,
            request_key="movement-fixed-issue-two",
            created_by=self.admin,
        )
        issue_b = StockTransaction.objects.create(
            doc=issue_two,
            product=self.product_b,
            quantity_change=-8,
            balance_after=0,
            unit_cost="10.00",
        )
        StockTransaction.objects.filter(pk=issue_b.pk).update(
            created_at=datetime(2026, 1, 31, 12, 0, tzinfo=dt_timezone.utc)
        )

        adjustment = StockDocument.objects.create(
            doc_number="ADJ-SUM-MOVE",
            doc_type=StockDocument.DocumentType.ADJUSTMENT,
            note="Movement fixture adjustment",
            request_key="movement-fixed-adjustment",
            created_by=self.admin,
        )
        adjustment_txn = StockTransaction.objects.create(
            doc=adjustment,
            product=self.product_a,
            quantity_change=-7,
            balance_after=15,
            unit_cost="25.00",
        )
        StockTransaction.objects.filter(pk=adjustment_txn.pk).update(
            created_at=datetime(2026, 1, 30, 13, 0, tzinfo=dt_timezone.utc)
        )

        self.authenticate(self.admin)
        response = self.client.get("/api/v1/dashboard/movement/?period=30")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["period_days"], 30)
        self.assertEqual(response.data["bucket"], "day")
        self.assertEqual(len(response.data["buckets"]), 30)

        buckets = {row["date"]: row for row in response.data["buckets"]}
        self.assertEqual(buckets["2026-01-29"]["units_in"], 12)
        self.assertEqual(buckets["2026-01-29"]["units_out"], 5)
        self.assertEqual(buckets["2026-01-30"]["units_in"], 3)
        self.assertEqual(buckets["2026-01-30"]["units_out"], 0)
        self.assertEqual(buckets["2026-01-31"]["units_in"], 0)
        self.assertEqual(buckets["2026-01-31"]["units_out"], 8)
        self.assertEqual(sum(row["units_in"] for row in response.data["buckets"]), 15)
        self.assertEqual(sum(row["units_out"] for row in response.data["buckets"]), 13)

        for period in (7, 30, 90):
            with self.subTest(period=period):
                period_response = self.client.get(
                    f"/api/v1/dashboard/movement/?period={period}"
                )
                self.assertEqual(period_response.status_code, 200)
                self.assertEqual(period_response.data["period_days"], period)
                if period == 7:
                    self.assertEqual(len(period_response.data["buckets"]), 7)
                if period == 90:
                    self.assertEqual(
                        period_response.data["bucket"],
                        "week",
                    )
                    self.assertEqual(
                        sum(
                            row["units_in"]
                            for row in period_response.data["buckets"]
                        ),
                        15,
                    )
                    self.assertEqual(
                        sum(
                            row["units_out"]
                            for row in period_response.data["buckets"]
                        ),
                        13,
                    )
                    buckets = {
                        row["week_start"]: row
                        for row in period_response.data["buckets"]
                    }
                    self.assertEqual(buckets["2026-01-26"]["units_in"], 15)
                    self.assertEqual(buckets["2026-01-26"]["units_out"], 13)

        invalid_response = self.client.get(
            "/api/v1/dashboard/movement/?period=14"
        )
        self.assertEqual(invalid_response.status_code, 400)
        self.assertEqual(invalid_response.data["code"], "validation_error")

        repeated_response = self.client.get(
            "/api/v1/dashboard/movement/?period=7&period=30"
        )
        self.assertEqual(repeated_response.status_code, 400)
        self.assertEqual(repeated_response.data["code"], "validation_error")

        self.authenticate(self.keeper)
        keeper_response = self.client.get("/api/v1/dashboard/movement/?period=30")
        self.assertEqual(keeper_response.status_code, 200)

        self.client.credentials()
        unauthenticated_response = self.client.get(
            "/api/v1/dashboard/movement/?period=30"
        )
        self.assertEqual(unauthenticated_response.status_code, 401)

    @override_settings(BUSINESS_TIME_ZONE="Asia/Manila")
    @patch("apps.reports.services.timezone.now")
    def test_movement_timezone_exact_midnight_inclusion(self, mock_now):
        mock_now.return_value = datetime(
            2026,
            1,
            11,
            12,
            0,
            tzinfo=dt_timezone.utc,
        )
        StockTransaction.objects.all().delete()
        StockDocument.objects.all().delete()

        exact_doc = StockDocument.objects.create(
            doc_number="RCV-SUM-MIDNIGHT",
            doc_type=StockDocument.DocumentType.RECEIPT,
            po=self.ordered_po,
            request_key="movement-exact-midnight",
            created_by=self.admin,
        )
        exact_txn = StockTransaction.objects.create(
            doc=exact_doc,
            product=self.product_a,
            quantity_change=10,
            balance_after=20,
            unit_cost="25.00",
        )
        StockTransaction.objects.filter(pk=exact_txn.pk).update(
            created_at=datetime(2026, 1, 4, 16, 0, tzinfo=dt_timezone.utc)
        )

        before_doc = StockDocument.objects.create(
            doc_number="ISS-SUM-BEFORE-MIDNIGHT",
            doc_type=StockDocument.DocumentType.ISSUE,
            reason_code=StockDocument.ReasonCode.SALE,
            request_key="movement-before-midnight",
            created_by=self.admin,
        )
        before_txn = StockTransaction.objects.create(
            doc=before_doc,
            product=self.product_a,
            quantity_change=-1,
            balance_after=19,
            unit_cost="25.00",
        )
        StockTransaction.objects.filter(pk=before_txn.pk).update(
            created_at=datetime(
                2026,
                1,
                4,
                15,
                59,
                59,
                tzinfo=dt_timezone.utc,
            )
        )

        self.authenticate(self.admin)
        response = self.client.get("/api/v1/dashboard/movement/?period=7")

        self.assertEqual(response.status_code, 200)
        buckets = {row["date"]: row for row in response.data["buckets"]}
        self.assertEqual(buckets["2026-01-05"]["units_in"], 10)
        self.assertNotIn("2026-01-04", buckets)

    def test_empty_data_returns_zero_summary(self):
        Product.objects.update(is_active=False)
        PurchaseOrderItem.objects.all().delete()
        PurchaseOrder.objects.all().delete()
        StockTransaction.objects.all().delete()

        self.authenticate(self.admin)
        response = self.client.get("/api/v1/dashboard/summary/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["stock_value"]["cost"], "0.00")
        self.assertEqual(response.data["stock_value"]["retail"], "0.00")
        self.assertEqual(response.data["low_stock_count"], 0)
        self.assertEqual(response.data["out_of_stock_count"], 0)
        self.assertEqual(response.data["open_purchase_orders"]["count"], 0)
        self.assertEqual(
            response.data["open_purchase_orders"]["outstanding_value"],
            "0.00",
        )
        self.assertEqual(response.data["losses"]["amount"], "0.00")
        self.assertEqual(response.data["alert_counts"]["out_of_stock"], 0)
        self.assertEqual(
            response.data["alert_counts"]["overdue_purchase_orders"],
            0,
        )


class DashboardWidgetApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="widget-admin",
            full_name="Widget Admin",
            password="Strong-widget-admin-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="widget-keeper",
            full_name="Widget Keeper",
            password="Strong-widget-keeper-42",
            role=User.Role.STOREKEEPER,
        )
        self.phones = Category.objects.create(name="Phones")
        self.audio = Category.objects.create(name="Audio")
        self.accessories = Category.objects.create(name="Accessories")
        self.supplier = Supplier.objects.create(name="Widget Supplier")

        self.p1 = Product.objects.create(
            sku="P1",
            name="Phone One",
            category=self.phones,
            unit_cost="100.00",
            selling_price="150.00",
            reorder_level=5,
            quantity_on_hand=10,
        )
        self.p2 = Product.objects.create(
            sku="P2",
            name="Phone Two",
            category=self.phones,
            unit_cost="50.00",
            selling_price="80.00",
            reorder_level=5,
            quantity_on_hand=3,
        )
        self.p3 = Product.objects.create(
            sku="P3",
            name="Speaker",
            category=self.audio,
            unit_cost="40.00",
            selling_price="60.00",
            reorder_level=2,
            quantity_on_hand=0,
        )
        self.p4 = Product.objects.create(
            sku="P4",
            name="Cable",
            category=self.accessories,
            unit_cost="25.00",
            selling_price="40.00",
            reorder_level=10,
            quantity_on_hand=8,
        )
        Product.objects.create(
            sku="INACTIVE",
            name="Inactive Phone",
            category=self.phones,
            unit_cost="999.00",
            selling_price="1200.00",
            reorder_level=5,
            quantity_on_hand=0,
            is_active=False,
        )

        today = timezone.localdate()
        self.old_po = self.create_po(
            "WIDGET-OLD",
            PurchaseOrder.Status.ORDERED,
            today - timedelta(days=1),
        )
        PurchaseOrderItem.objects.create(
            po=self.old_po,
            product=self.p1,
            quantity_ordered=2,
            quantity_received=0,
            unit_cost="100.00",
        )
        PurchaseOrderItem.objects.create(
            po=self.old_po,
            product=self.p2,
            quantity_ordered=4,
            quantity_received=0,
            unit_cost="50.00",
        )

        self.future_po = self.create_po(
            "WIDGET-FUTURE",
            PurchaseOrder.Status.PARTIALLY_RECEIVED,
            today + timedelta(days=2),
        )
        PurchaseOrderItem.objects.create(
            po=self.future_po,
            product=self.p4,
            quantity_ordered=8,
            quantity_received=2,
            unit_cost="25.00",
        )

        self.no_date_po = self.create_po(
            "WIDGET-NODATE",
            PurchaseOrder.Status.ORDERED,
            None,
        )
        PurchaseOrderItem.objects.create(
            po=self.no_date_po,
            product=self.p1,
            quantity_ordered=1,
            quantity_received=0,
            unit_cost="100.00",
        )

        received_po = self.create_po(
            "WIDGET-RECEIVED",
            PurchaseOrder.Status.RECEIVED,
            today - timedelta(days=10),
        )
        PurchaseOrderItem.objects.create(
            po=received_po,
            product=self.p1,
            quantity_ordered=1,
            quantity_received=1,
            unit_cost="100.00",
        )

        draft_po = self.create_po(
            "WIDGET-DRAFT",
            PurchaseOrder.Status.DRAFT,
            today - timedelta(days=10),
        )
        PurchaseOrderItem.objects.create(
            po=draft_po,
            product=self.p1,
            quantity_ordered=20,
            quantity_received=0,
            unit_cost="100.00",
        )

    def create_po(self, number, status, expected_date):
        return PurchaseOrder.objects.create(
            po_number=number,
            supplier=self.supplier,
            status=status,
            expected_date=expected_date,
            created_by=self.admin,
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def test_value_by_category_fixed_data(self):
        self.authenticate(self.admin)
        response = self.client.get("/api/v1/dashboard/value-by-category/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data,
            [
                {
                    "category_id": self.phones.pk,
                    "category_name": "Phones",
                    "value": "1150.00",
                },
                {
                    "category_id": self.accessories.pk,
                    "category_name": "Accessories",
                    "value": "200.00",
                },
            ],
        )

    def test_low_stock_fixed_data(self):
        self.authenticate(self.admin)
        response = self.client.get("/api/v1/dashboard/low-stock/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data,
            [
                {
                    "product_id": self.p3.pk,
                    "sku": "P3",
                    "name": "Speaker",
                    "quantity_on_hand": 0,
                    "reorder_level": 2,
                    "shortfall": 2,
                    "on_order": 0,
                },
                {
                    "product_id": self.p2.pk,
                    "sku": "P2",
                    "name": "Phone Two",
                    "quantity_on_hand": 3,
                    "reorder_level": 5,
                    "shortfall": 2,
                    "on_order": 4,
                },
                {
                    "product_id": self.p4.pk,
                    "sku": "P4",
                    "name": "Cable",
                    "quantity_on_hand": 8,
                    "reorder_level": 10,
                    "shortfall": 2,
                    "on_order": 6,
                },
            ],
        )

    def test_open_purchase_orders_fixed_data(self):
        self.authenticate(self.admin)
        response = self.client.get("/api/v1/dashboard/open-purchase-orders/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [row["po_number"] for row in response.data],
            ["WIDGET-OLD", "WIDGET-FUTURE", "WIDGET-NODATE"],
        )
        old = response.data[0]
        future = response.data[1]
        no_date = response.data[2]
        self.assertEqual(old["outstanding_quantity"], 6)
        self.assertEqual(old["outstanding_value"], "400.00")
        self.assertTrue(old["is_overdue"])
        self.assertEqual(future["outstanding_quantity"], 6)
        self.assertEqual(future["outstanding_value"], "150.00")
        self.assertFalse(future["is_overdue"])
        self.assertEqual(no_date["outstanding_quantity"], 1)
        self.assertEqual(no_date["outstanding_value"], "100.00")
        self.assertFalse(no_date["is_overdue"])

    def test_recent_activity_latest_ten_and_roles(self):
        for index in range(11):
            doc = StockDocument.objects.create(
                doc_number=f"ACT-{index:02d}",
                doc_type=StockDocument.DocumentType.ISSUE,
                reason_code=StockDocument.ReasonCode.SALE,
                request_key=f"widget-recent-{index}",
                created_by=self.admin,
            )
            StockTransaction.objects.create(
                doc=doc,
                product=self.p1,
                quantity_change=-1,
                balance_after=9,
                unit_cost="100.00",
            )

        for user in (self.admin, self.keeper):
            with self.subTest(role=user.role):
                self.authenticate(user)
                response = self.client.get("/api/v1/dashboard/recent-activity/")
                self.assertEqual(response.status_code, 200)
                self.assertEqual(len(response.data), 10)
                self.assertEqual(response.data[0]["units"], 1)
                self.assertEqual(response.data[0]["created_by"], "widget-admin")

    def test_recent_activity_product_name_semantics(self):
        single = StockDocument.objects.create(
            doc_number="ACT-SINGLE",
            doc_type=StockDocument.DocumentType.RECEIPT,
            po=self.old_po,
            request_key="widget-recent-single",
            created_by=self.admin,
        )
        StockTransaction.objects.create(
            doc=single,
            product=self.p1,
            quantity_change=1,
            balance_after=11,
            unit_cost="100.00",
        )

        multiple = StockDocument.objects.create(
            doc_number="ACT-MULTIPLE",
            doc_type=StockDocument.DocumentType.RECEIPT,
            po=self.old_po,
            request_key="widget-recent-multiple",
            created_by=self.admin,
        )
        StockTransaction.objects.create(
            doc=multiple,
            product=self.p1,
            quantity_change=1,
            balance_after=12,
            unit_cost="100.00",
        )
        StockTransaction.objects.create(
            doc=multiple,
            product=self.p2,
            quantity_change=1,
            balance_after=4,
            unit_cost="50.00",
        )

        no_product = StockDocument.objects.create(
            doc_number="ACT-NONE",
            doc_type=StockDocument.DocumentType.ADJUSTMENT,
            note="No product transaction",
            request_key="widget-recent-none",
            created_by=self.admin,
        )

        self.authenticate(self.admin)
        response = self.client.get("/api/v1/dashboard/recent-activity/")

        self.assertEqual(response.status_code, 200)
        rows = {row["doc_number"]: row for row in response.data}
        self.assertEqual(rows[single.doc_number]["product_name"], "Phone One")
        self.assertEqual(rows[multiple.doc_number]["product_name"], "2 products")
        self.assertIsNone(rows[no_product.doc_number]["product_name"])

    def test_widget_endpoints_require_authentication(self):
        paths = (
            "/api/v1/dashboard/value-by-category/",
            "/api/v1/dashboard/low-stock/",
            "/api/v1/dashboard/open-purchase-orders/",
            "/api/v1/dashboard/recent-activity/",
        )
        for path in paths:
            with self.subTest(path=path):
                self.client.credentials()
                response = self.client.get(path)
                self.assertEqual(response.status_code, 401)
                self.assertEqual(response.data["code"], "not_authenticated")

    def test_storekeeper_can_read_all_fixed_widgets(self):
        self.authenticate(self.keeper)
        paths = (
            "/api/v1/dashboard/value-by-category/",
            "/api/v1/dashboard/low-stock/",
            "/api/v1/dashboard/open-purchase-orders/",
            "/api/v1/dashboard/recent-activity/",
        )
        for path in paths:
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertEqual(response.status_code, 200)

    def test_widget_empty_data_shapes(self):
        StockTransaction.objects.all().delete()
        StockDocument.objects.all().delete()
        PurchaseOrderItem.objects.all().delete()
        PurchaseOrder.objects.all().delete()
        Product.objects.update(is_active=False)

        self.authenticate(self.admin)
        paths = (
            "/api/v1/dashboard/value-by-category/",
            "/api/v1/dashboard/low-stock/",
            "/api/v1/dashboard/open-purchase-orders/",
            "/api/v1/dashboard/recent-activity/",
        )
        for path in paths:
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.data, [])


class ReportApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="report-admin",
            full_name="Report Admin",
            password="Strong-report-admin-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="report-keeper",
            full_name="Report Keeper",
            password="Strong-report-keeper-42",
            role=User.Role.STOREKEEPER,
        )
        self.phones = Category.objects.create(name="Phones")
        self.audio = Category.objects.create(name="Audio")
        self.accessories = Category.objects.create(name="Accessories")
        self.supplier = Supplier.objects.create(name="Report Supplier")

        self.p1 = Product.objects.create(
            sku="P1",
            name="Phone One",
            category=self.phones,
            unit_cost="100.00",
            selling_price="150.00",
            reorder_level=5,
            quantity_on_hand=10,
        )
        self.p2 = Product.objects.create(
            sku="P2",
            name="Phone Two",
            category=self.phones,
            unit_cost="50.00",
            selling_price="80.00",
            reorder_level=5,
            quantity_on_hand=3,
        )
        self.p3 = Product.objects.create(
            sku="P3",
            name="Speaker",
            category=self.audio,
            unit_cost="40.00",
            selling_price="60.00",
            reorder_level=2,
            quantity_on_hand=0,
        )
        self.p4 = Product.objects.create(
            sku="P4",
            name="Cable",
            category=self.accessories,
            unit_cost="25.00",
            selling_price="40.00",
            reorder_level=10,
            quantity_on_hand=8,
        )
        Product.objects.create(
            sku="INACTIVE",
            name="Inactive Phone",
            category=self.phones,
            unit_cost="999.00",
            selling_price="1200.00",
            reorder_level=0,
            quantity_on_hand=100,
            is_active=False,
        )

        old_po = PurchaseOrder.objects.create(
            po_number="REPORT-OLD",
            supplier=self.supplier,
            status=PurchaseOrder.Status.ORDERED,
            created_by=self.admin,
        )
        PurchaseOrderItem.objects.create(
            po=old_po,
            product=self.p1,
            quantity_ordered=2,
            quantity_received=0,
            unit_cost="100.00",
        )
        PurchaseOrderItem.objects.create(
            po=old_po,
            product=self.p2,
            quantity_ordered=4,
            quantity_received=0,
            unit_cost="50.00",
        )

        future_po = PurchaseOrder.objects.create(
            po_number="REPORT-FUTURE",
            supplier=self.supplier,
            status=PurchaseOrder.Status.PARTIALLY_RECEIVED,
            created_by=self.admin,
        )
        PurchaseOrderItem.objects.create(
            po=future_po,
            product=self.p4,
            quantity_ordered=8,
            quantity_received=2,
            unit_cost="25.00",
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def test_stock_on_hand_fixed_data_and_category_filter(self):
        self.authenticate(self.admin)
        response = self.client.get("/api/v1/reports/stock-on-hand/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 4)
        rows = response.data["results"]
        self.assertEqual(
            [row["sku"] for row in rows],
            ["P1", "P2", "P3", "P4"],
        )
        self.assertEqual(
            {row["sku"]: row["stock_value"] for row in rows},
            {
                "P1": "1000.00",
                "P2": "150.00",
                "P3": "0.00",
                "P4": "200.00",
            },
        )

        response = self.client.get(
            "/api/v1/reports/stock-on-hand/",
            {"category": self.phones.pk},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [row["sku"] for row in response.data["results"]],
            ["P1", "P2"],
        )

    def test_low_stock_fixed_data_category_filter_and_roles(self):
        for user in (self.admin, self.keeper):
            with self.subTest(role=user.role):
                self.authenticate(user)
                response = self.client.get("/api/v1/reports/low-stock/")
                self.assertEqual(response.status_code, 200)
                self.assertEqual(
                    [
                        (row["sku"], row["shortfall"], row["on_order"])
                        for row in response.data["results"]
                    ],
                    [("P2", 2, 4), ("P4", 2, 6)],
                )

        self.authenticate(self.admin)
        response = self.client.get(
            "/api/v1/reports/low-stock/",
            {"category": self.phones.pk},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [row["sku"] for row in response.data["results"]],
            ["P2"],
        )

    def test_report_pagination_and_empty_shape(self):
        self.authenticate(self.admin)
        response = self.client.get(
            "/api/v1/reports/stock-on-hand/",
            {"page": 2, "page_size": 1},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 4)
        self.assertEqual(response.data["results"][0]["sku"], "P2")
        self.assertIsNotNone(response.data["previous"])

        response = self.client.get(
            "/api/v1/reports/stock-on-hand/",
            {"category": 999999},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])
        self.assertIsNone(response.data["next"])
        self.assertIsNone(response.data["previous"])

    def test_report_category_validation(self):
        self.authenticate(self.admin)
        for category in ("", "abc", "-1", "1.5"):
            with self.subTest(category=category):
                response = self.client.get(
                    "/api/v1/reports/stock-on-hand/",
                    {"category": category},
                )
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.data["code"], "validation_error")

        response = self.client.get(
            f"/api/v1/reports/low-stock/?category={self.phones.pk}"
            f"&category={self.audio.pk}"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["code"], "validation_error")

    def test_reports_require_authentication(self):
        paths = (
            "/api/v1/reports/stock-on-hand/",
            "/api/v1/reports/stock-on-hand/export/",
            "/api/v1/reports/low-stock/",
            "/api/v1/reports/low-stock/export/",
        )
        for path in paths:
            with self.subTest(path=path):
                self.client.credentials()
                response = self.client.get(path)
                self.assertEqual(response.status_code, 401)
                self.assertEqual(response.data["code"], "not_authenticated")

    def test_stock_on_hand_and_low_stock_csv_exports(self):
        import csv
        import io

        formula_product = Product.objects.create(
            sku="P-FORMULA",
            name="=CMD|' /C calc'!A0 — Телефон",
            category=self.phones,
            unit_cost="15.00",
            selling_price="25.00",
            reorder_level=5,
            quantity_on_hand=2,
            image=b"blob-should-be-deferred",
            image_name="p.png",
            image_content_type="image/png",
        )

        for user in (self.admin, self.keeper):
            with self.subTest(role=user.role):
                self.authenticate(user)
                resp = self.client.get("/api/v1/reports/stock-on-hand/export/")
                self.assertEqual(resp.status_code, 200)
                self.assertTrue(resp.streaming)
                self.assertEqual(
                    resp["Content-Type"],
                    "text/csv; charset=utf-8",
                )
                self.assertIn(
                    'attachment; filename="stock-on-hand-',
                    resp["Content-Disposition"],
                )
                raw = b"".join(resp.streaming_content)
                self.assertTrue(raw.startswith(b"\xef\xbb\xbf"))
                text = raw.decode("utf-8-sig")
                rows = list(csv.DictReader(io.StringIO(text)))
                self.assertEqual(
                    [r["sku"] for r in rows],
                    ["P-FORMULA", "P1", "P2", "P3", "P4"],
                )
                formula_row = next(r for r in rows if r["sku"] == "P-FORMULA")
                self.assertEqual(
                    formula_row["name"],
                    f"'=CMD|' /C calc'!A0 — Телефон",
                )
                self.assertEqual(formula_row["stock_value"], "30.00")

        self.authenticate(self.admin)
        low_resp = self.client.get(
            "/api/v1/reports/low-stock/export/",
            {"category": self.phones.pk},
        )
        self.assertEqual(low_resp.status_code, 200)
        self.assertIn(
            'attachment; filename="low-stock-',
            low_resp["Content-Disposition"],
        )
        low_raw = b"".join(low_resp.streaming_content)
        self.assertTrue(low_raw.startswith(b"\xef\xbb\xbf"))
        low_rows = list(csv.DictReader(io.StringIO(low_raw.decode("utf-8-sig"))))
        self.assertEqual(
            [r["sku"] for r in low_rows],
            ["P-FORMULA", "P2"],
        )
        self.assertEqual(
            [int(r["shortfall"]) for r in low_rows],
            [3, 2],
        )
        self.assertNotIn(str(formula_product.pk), [r["sku"] for r in low_rows])

        bad_resp = self.client.get(
            "/api/v1/reports/low-stock/export/",
            {"category": "invalid"},
        )
        self.assertEqual(bad_resp.status_code, 400)
        self.assertEqual(bad_resp.data["code"], "validation_error")


class LowStockRuleParityTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="parity-admin",
            full_name="Parity Admin",
            password="Strong-parity-admin-42",
            role=User.Role.ADMIN,
        )
        access = RefreshToken.for_user(self.admin).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        self.category = Category.objects.create(name="Parity Category")

        self.out_zero_reorder = Product.objects.create(
            sku="PAR-OUT-0",
            name="Out Zero Reorder",
            category=self.category,
            unit_cost="10.00",
            selling_price="15.00",
            reorder_level=0,
            quantity_on_hand=0,
        )
        self.out_high_reorder = Product.objects.create(
            sku="PAR-OUT-5",
            name="Out High Reorder",
            category=self.category,
            unit_cost="10.00",
            selling_price="15.00",
            reorder_level=5,
            quantity_on_hand=0,
        )
        self.low_equal = Product.objects.create(
            sku="PAR-LOW-EQ",
            name="Low Equal Reorder",
            category=self.category,
            unit_cost="10.00",
            selling_price="15.00",
            reorder_level=5,
            quantity_on_hand=5,
        )
        self.low_below = Product.objects.create(
            sku="PAR-LOW-LT",
            name="Low Below Reorder",
            category=self.category,
            unit_cost="10.00",
            selling_price="15.00",
            reorder_level=10,
            quantity_on_hand=2,
        )
        self.healthy = Product.objects.create(
            sku="PAR-OK",
            name="Healthy Stock",
            category=self.category,
            unit_cost="10.00",
            selling_price="15.00",
            reorder_level=5,
            quantity_on_hand=6,
        )
        Product.objects.create(
            sku="PAR-INACT-LOW",
            name="Inactive Low",
            category=self.category,
            unit_cost="10.00",
            selling_price="15.00",
            reorder_level=5,
            quantity_on_hand=2,
            is_active=False,
        )
        Product.objects.create(
            sku="PAR-INACT-OUT",
            name="Inactive Out",
            category=self.category,
            unit_cost="10.00",
            selling_price="15.00",
            reorder_level=5,
            quantity_on_hand=0,
            is_active=False,
        )

    def test_low_and_out_of_stock_rules_match_across_endpoints(self):
        expected_low_ids = {self.low_equal.pk, self.low_below.pk}
        expected_out_ids = {self.out_zero_reorder.pk, self.out_high_reorder.pk}

        summary = self.client.get("/api/v1/dashboard/summary/").data
        self.assertEqual(summary["low_stock_count"], len(expected_low_ids))
        self.assertEqual(summary["out_of_stock_count"], len(expected_out_ids))
        self.assertEqual(
            summary["alert_counts"]["out_of_stock"],
            len(expected_out_ids),
        )

        report_low = self.client.get("/api/v1/reports/low-stock/").data["results"]
        self.assertEqual(
            {row["product_id"] for row in report_low},
            expected_low_ids,
        )

        products_low = self.client.get(
            "/api/v1/products/",
            {"low_stock": "true"},
        ).data["results"]
        self.assertEqual(
            {row["id"] for row in products_low},
            expected_low_ids,
        )

        products_out = self.client.get(
            "/api/v1/products/",
            {"out_of_stock": "true"},
        ).data["results"]
        self.assertEqual(
            {row["id"] for row in products_out},
            expected_out_ids,
        )

        widget_rows = self.client.get("/api/v1/dashboard/low-stock/").data
        self.assertEqual(
            {row["product_id"] for row in widget_rows},
            expected_low_ids | expected_out_ids,
        )
        self.assertEqual(
            [row["product_id"] for row in widget_rows],
            [
                self.out_high_reorder.pk,
                self.out_zero_reorder.pk,
                self.low_below.pk,
                self.low_equal.pk,
            ],
        )


class ReportQueryCountAndPrecisionTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="perf-admin",
            full_name="Perf Admin",
            password="Strong-perf-admin-42",
            role=User.Role.ADMIN,
        )
        access = RefreshToken.for_user(self.admin).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        self.category = Category.objects.create(
            name="Perf Category",
            image=b"cat-blob-bytes",
            image_name="cat.png",
            image_content_type="image/png",
        )
        self.supplier = Supplier.objects.create(
            name="Perf Supplier",
            image=b"sup-blob-bytes",
            image_name="sup.png",
            image_content_type="image/png",
        )

    def _seed_batch(self, prefix: str, count: int):
        for idx in range(count):
            product = Product.objects.create(
                sku=f"{prefix}-P-{idx:03d}",
                name=f"{prefix} Product {idx}",
                category=self.category,
                unit_cost="12.50",
                selling_price="20.00",
                reorder_level=10,
                quantity_on_hand=3,
                image=b"prod-blob-bytes",
                image_name="prod.png",
                image_content_type="image/png",
            )
            po = PurchaseOrder.objects.create(
                po_number=f"{prefix}-PO-{idx:03d}",
                supplier=self.supplier,
                status=PurchaseOrder.Status.ORDERED,
                created_by=self.admin,
            )
            PurchaseOrderItem.objects.create(
                po=po,
                product=product,
                quantity_ordered=5,
                quantity_received=1,
                unit_cost="12.50",
            )
            doc = StockDocument.objects.create(
                doc_number=f"{prefix}-DOC-{idx:03d}",
                doc_type=StockDocument.DocumentType.ISSUE,
                reason_code=StockDocument.ReasonCode.SALE,
                request_key=f"{prefix}-req-{idx:03d}",
                created_by=self.admin,
            )
            StockTransaction.objects.create(
                doc=doc,
                product=product,
                quantity_change=-1,
                balance_after=2,
                unit_cost="12.50",
            )

    def test_dashboard_and_report_query_counts_are_constant_and_defer_blobs(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext

        self._seed_batch("SMALL", 2)
        small_counts = {}
        endpoints = (
            "/api/v1/dashboard/summary/",
            "/api/v1/dashboard/movement/?period=30",
            "/api/v1/dashboard/value-by-category/",
            "/api/v1/dashboard/low-stock/",
            "/api/v1/dashboard/open-purchase-orders/",
            "/api/v1/dashboard/recent-activity/",
            "/api/v1/reports/stock-on-hand/?page=1&page_size=2",
            "/api/v1/reports/low-stock/?page=1&page_size=2",
        )
        # Warm auth / contenttypes caches if any
        self.client.get("/api/v1/dashboard/summary/")

        for path in endpoints:
            with CaptureQueriesContext(connection) as captured:
                response = self.client.get(path)
            self.assertEqual(response.status_code, 200)
            small_counts[path] = len(captured)
            for query in captured:
                self.assertNotIn('.IMAGE"', query["sql"].upper())

        self._seed_batch("LARGE", 12)
        for path in endpoints:
            with self.subTest(path=path):
                with CaptureQueriesContext(connection) as captured:
                    response = self.client.get(path)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(len(captured), small_counts[path])
                self.assertLessEqual(len(captured), 5)

        with CaptureQueriesContext(connection) as report_captured:
            page_resp = self.client.get(
                "/api/v1/reports/stock-on-hand/?page=2&page_size=3"
            )
        self.assertEqual(page_resp.status_code, 200)
        self.assertEqual(page_resp.data["count"], 14)
        self.assertEqual(len(page_resp.data["results"]), 3)
        data_queries = [
            q["sql"].upper()
            for q in report_captured
            if "CATALOG_PRODUCT" in q["sql"].upper()
            and "COUNT(" not in q["sql"].upper()
        ]
        self.assertEqual(len(data_queries), 1)
        self.assertTrue(
            "FETCH FIRST" in data_queries[0] or "ROWNUM" in data_queries[0],
            f"Expected DB pagination clause in SQL: {data_queries[0]}",
        )

    def test_large_decimal_sums_exceeding_twelve_digits_do_not_overflow(self):
        for idx in range(3):
            Product.objects.create(
                sku=f"BIG-{idx}",
                name=f"Big Value {idx}",
                category=self.category,
                unit_cost="5000000000.00",
                selling_price="8000000000.00",
                reorder_level=1,
                quantity_on_hand=100,
            )

        summary = self.client.get("/api/v1/dashboard/summary/")
        self.assertEqual(summary.status_code, 200)
        self.assertEqual(
            summary.data["stock_value"]["cost"],
            "1500000000000.00",
        )
        self.assertEqual(
            summary.data["stock_value"]["retail"],
            "2400000000000.00",
        )

        by_cat = self.client.get("/api/v1/dashboard/value-by-category/")
        self.assertEqual(by_cat.status_code, 200)
        self.assertEqual(by_cat.data[0]["value"], "1500000000000.00")
