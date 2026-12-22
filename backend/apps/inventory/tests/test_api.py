import uuid

from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.inventory.models import ProductSerial, StockDocument, StockTransaction
from apps.inventory.services import issue_stock, receive_stock
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem, Supplier


class StockApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="stock-api-admin",
            full_name="Stock API Admin",
            password="Strong-stock-api-admin-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="stock-api-keeper",
            full_name="Stock API Keeper",
            password="Strong-stock-api-keeper-42",
            role=User.Role.STOREKEEPER,
        )
        self.category = Category.objects.create(name="Stock API Category")
        self.supplier = Supplier.objects.create(name="Stock API Supplier")
        self.product = self.create_product("STOCK-API-001")
        self.other_product = self.create_product("STOCK-API-002")
        self.receipt_po, self.receipt_item = self.create_po(self.product, 5)
        self.seed_po, self.seed_item = self.create_po(self.product, 5)
        self.seed_document = receive_stock(
            actor=self.admin,
            po=self.seed_po,
            request_key="stock-api-seed",
            lines=[{"po_item": self.seed_item, "quantity": 2}],
        )

    def create_product(self, sku):
        return Product.objects.create(
            sku=sku,
            name=f"Product {sku}",
            category=self.category,
            unit_cost="10.00",
            selling_price="20.00",
            reorder_level=1,
        )

    def create_po(self, product, quantity):
        po = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
            status=PurchaseOrder.Status.ORDERED,
        )
        item = PurchaseOrderItem.objects.create(
            po=po,
            product=product,
            quantity_ordered=quantity,
            unit_cost=product.unit_cost,
        )
        return po, item

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def assert_error(self, response, status_code, code):
        self.assertEqual(response.status_code, status_code)
        self.assertEqual(response.data["code"], code)
        self.assertIn("message", response.data)
        self.assertIn("details", response.data)

    def test_receipt_endpoint_creates_document_and_nested_ledger_line(self):
        self.authenticate(self.admin)
        response = self.client.post(
            "/api/v1/stock/receipts/",
            {
                "po": self.receipt_po.id,
                "request_key": "stock-api-receipt",
                "lines": [{"po_item": self.receipt_item.id, "quantity": 1}],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["doc_type"], StockDocument.DocumentType.RECEIPT)
        detail = self.client.get(f"/api/v1/stock/documents/{response.data['id']}/")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(len(detail.data["transactions"]), 1)

    def test_serial_receipt_endpoint_accepts_serials_and_creates_in_stock_row(self):
        self.product.tracks_serial = 1
        self.product.save(update_fields=["tracks_serial", "updated_at"])
        self.authenticate(self.admin)
        response = self.client.post(
            "/api/v1/stock/receipts/",
            {
                "po": self.receipt_po.id,
                "request_key": "stock-api-serial-receipt",
                "lines": [{
                    "po_item": self.receipt_item.id,
                    "quantity": 1,
                    "serials": ["  api-serial-1  "],
                }],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        serial = ProductSerial.objects.get(product=self.product)
        self.assertEqual(serial.serial_number, "API-SERIAL-1")
        self.assertEqual(serial.status, ProductSerial.Status.IN_STOCK)
        self.assertIsNone(serial.out_txn)

    def test_receipt_endpoint_replays_same_request_key(self):
        self.authenticate(self.admin)
        payload = {
            "po": self.receipt_po.id,
            "request_key": "stock-api-receipt-replay",
            "lines": [{"po_item": self.receipt_item.id, "quantity": 1}],
        }

        first = self.client.post("/api/v1/stock/receipts/", payload, format="json")
        second = self.client.post("/api/v1/stock/receipts/", payload, format="json")

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 201)
        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(
            StockDocument.objects.filter(request_key=payload["request_key"]).count(),
            1,
        )
        self.assertEqual(
            StockTransaction.objects.filter(
                doc__request_key=payload["request_key"]
            ).count(),
            1,
        )

    def test_issue_endpoint_creates_document_and_replays_request_key(self):
        self.authenticate(self.admin)
        payload = {
            "request_key": "stock-api-issue",
            "reason_code": StockDocument.ReasonCode.INTERNAL_USE,
            "lines": [{"product": self.product.id, "quantity": 1}],
        }

        first = self.client.post("/api/v1/stock/issues/", payload, format="json")
        second = self.client.post("/api/v1/stock/issues/", payload, format="json")

        self.assertEqual(first.status_code, 201)
        self.assertEqual(first.data["doc_type"], StockDocument.DocumentType.ISSUE)
        self.assertEqual(second.status_code, 201)
        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(
            StockTransaction.objects.filter(
                doc__request_key=payload["request_key"]
            ).count(),
            1,
        )

    def test_adjustment_endpoint_creates_document_and_replays_request_key(self):
        self.authenticate(self.admin)
        payload = {
            "request_key": "stock-api-adjustment",
            "note": "Cycle count",
            "lines": [{"product": self.product.id, "counted_quantity": 3}],
        }

        first = self.client.post(
            "/api/v1/stock/adjustments/",
            payload,
            format="json",
        )
        second = self.client.post(
            "/api/v1/stock/adjustments/",
            payload,
            format="json",
        )

        self.assertEqual(first.status_code, 201)
        self.assertEqual(
            first.data["doc_type"],
            StockDocument.DocumentType.ADJUSTMENT,
        )
        self.assertEqual(second.status_code, 201)
        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(
            StockTransaction.objects.filter(
                doc__request_key=payload["request_key"]
            ).count(),
            1,
        )

    def test_reusing_request_key_across_endpoints_or_payloads_returns_409(self):
        self.authenticate(self.admin)
        request_key = "stock-api-idempotency-collision"
        first = self.client.post(
            "/api/v1/stock/issues/",
            {
                "request_key": request_key,
                "reason_code": StockDocument.ReasonCode.INTERNAL_USE,
                "lines": [{"product": self.product.id, "quantity": 1}],
            },
            format="json",
        )
        self.assertEqual(first.status_code, 201)

        different_payload = self.client.post(
            "/api/v1/stock/issues/",
            {
                "request_key": request_key,
                "reason_code": StockDocument.ReasonCode.SALE,
                "lines": [{"product": self.product.id, "quantity": 1}],
            },
            format="json",
        )
        self.assert_error(different_payload, 409, "idempotency_conflict")

        different_endpoint = self.client.post(
            "/api/v1/stock/receipts/",
            {
                "po": self.receipt_po.id,
                "request_key": request_key,
                "lines": [{"po_item": self.receipt_item.id, "quantity": 1}],
            },
            format="json",
        )
        self.assert_error(different_endpoint, 409, "idempotency_conflict")

    def test_document_list_filters_by_po_and_receipt_type(self):
        self.authenticate(self.admin)
        other_po, other_item = self.create_po(self.other_product, 5)
        receive_stock(
            actor=self.admin,
            po=other_po,
            request_key="stock-api-filter-other-po",
            lines=[{"po_item": other_item, "quantity": 1}],
        )

        response = self.client.get(
            "/api/v1/stock/documents/",
            {"po": self.seed_po.id, "doc_type": "RECEIPT"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertGreaterEqual(response.data["count"], 1)
        self.assertTrue(
            all(
                document["po"] == self.seed_po.id
                and document["doc_type"] == "RECEIPT"
                for document in response.data["results"]
            )
        )
        self.assertTrue(
            any(document["id"] == self.seed_document.id
                for document in response.data["results"])
        )

    def test_document_list_is_paginated_and_detail_contains_ledger_lines(self):
        self.authenticate(self.admin)

        list_response = self.client.get("/api/v1/stock/documents/")
        detail_response = self.client.get(
            f"/api/v1/stock/documents/{self.seed_document.id}/"
        )

        self.assertEqual(list_response.status_code, 200)
        self.assertIn("results", list_response.data)
        listed_document = next(
            item
            for item in list_response.data["results"]
            if item["id"] == self.seed_document.id
        )
        self.assertNotIn("transactions", listed_document)
        self.assertEqual(detail_response.status_code, 200)
        self.assertEqual(detail_response.data["id"], self.seed_document.id)
        self.assertEqual(len(detail_response.data["transactions"]), 1)

    def test_document_list_filters_by_product_type_and_inclusive_dates(self):
        self.authenticate(self.admin)
        issue_stock(
            actor=self.admin,
            request_key="stock-api-document-filter-issue",
            reason_code=StockDocument.ReasonCode.INTERNAL_USE,
            lines=[{"product": self.product, "quantity": 1}],
        )
        created_date = self.seed_document.created_at.date().isoformat()

        receipt_response = self.client.get(
            "/api/v1/stock/documents/",
            {
                "product": self.product.id,
                "type": "RECEIPT",
                "date_from": created_date,
                "date_to": created_date,
            },
        )
        issue_response = self.client.get(
            "/api/v1/stock/documents/",
            {"product": self.product.id, "type": "ISSUE"},
        )

        self.assertEqual(receipt_response.status_code, 200)
        self.assertTrue(
            all(
                document["doc_type"] == "RECEIPT"
                for document in receipt_response.data["results"]
            )
        )
        self.assertTrue(
            any(
                document["id"] == self.seed_document.id
                for document in receipt_response.data["results"]
            )
        )
        self.assertEqual(issue_response.status_code, 200)
        self.assertTrue(
            all(
                document["doc_type"] == "ISSUE"
                for document in issue_response.data["results"]
            )
        )

    def test_document_list_filter_rejects_invalid_values_and_reversed_range(self):
        self.authenticate(self.admin)

        invalid_responses = (
            self.client.get(
                "/api/v1/stock/documents/",
                {"product": "not-an-id"},
            ),
            self.client.get(
                "/api/v1/stock/documents/",
                {"type": "UNKNOWN"},
            ),
            self.client.get(
                "/api/v1/stock/documents/",
                {"date_from": "2026-02-02", "date_to": "2026-02-01"},
            ),
        )

        for response in invalid_responses:
            self.assert_error(response, 400, "validation_error")

    def test_transactions_endpoint_filters_by_product_type_dates_and_user(self):
        self.authenticate(self.admin)
        other_po, other_item = self.create_po(self.other_product, 5)
        receive_stock(
            actor=self.admin,
            po=other_po,
            request_key="stock-api-filter-other-product",
            lines=[{"po_item": other_item, "quantity": 1}],
        )
        keeper_po, keeper_item = self.create_po(self.product, 5)
        receive_stock(
            actor=self.keeper,
            po=keeper_po,
            request_key="stock-api-filter-other-user",
            lines=[{"po_item": keeper_item, "quantity": 1}],
        )
        issue_stock(
            actor=self.admin,
            request_key="stock-api-filter-other-type",
            reason_code=StockDocument.ReasonCode.INTERNAL_USE,
            lines=[{"product": self.product, "quantity": 1}],
        )
        created_date = self.seed_document.created_at.date().isoformat()
        response = self.client.get(
            "/api/v1/stock/transactions/",
            {
                "product": self.product.id,
                "type": StockDocument.DocumentType.RECEIPT,
                "date_from": created_date,
                "date_to": created_date,
                "user": self.admin.id,
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(
            response.data["results"][0]["product"],
            self.product.id,
        )
        self.assertEqual(
            response.data["results"][0]["doc_type"],
            StockDocument.DocumentType.RECEIPT,
        )

        outside_range_response = self.client.get(
            "/api/v1/stock/transactions/",
            {"date_from": "2100-01-01", "date_to": "2100-01-02"},
        )
        self.assertEqual(outside_range_response.status_code, 200)
        self.assertEqual(outside_range_response.data["results"], [])

    def test_product_history_endpoint_returns_only_product_ledger(self):
        self.authenticate(self.keeper)
        response = self.client.get(
            f"/api/v1/products/{self.product.id}/history/"
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["results"])
        self.assertTrue(
            all(
                transaction["product"] == self.product.id
                for transaction in response.data["results"]
            )
        )

    def test_invalid_issue_quantity_returns_validation_error_shape(self):
        self.authenticate(self.admin)
        response = self.client.post(
            "/api/v1/stock/issues/",
            {
                "request_key": str(uuid.uuid4()),
                "reason_code": StockDocument.ReasonCode.INTERNAL_USE,
                "lines": [{"product": self.product.id, "quantity": 0}],
            },
            format="json",
        )

        self.assert_error(response, 400, "validation_error")

    def test_insufficient_stock_returns_conflict_error_shape(self):
        self.authenticate(self.admin)
        response = self.client.post(
            "/api/v1/stock/issues/",
            {
                "request_key": str(uuid.uuid4()),
                "reason_code": StockDocument.ReasonCode.INTERNAL_USE,
                "lines": [{"product": self.product.id, "quantity": 3}],
            },
            format="json",
        )

        self.assert_error(response, 409, "insufficient_stock")

    def test_over_receipt_returns_conflict_error_shape(self):
        self.authenticate(self.admin)
        response = self.client.post(
            "/api/v1/stock/receipts/",
            {
                "po": self.receipt_po.id,
                "request_key": str(uuid.uuid4()),
                "lines": [
                    {"po_item": self.receipt_item.id, "quantity": 6}
                ],
            },
            format="json",
        )

        self.assert_error(response, 409, "over_receipt")

    def test_receipt_item_from_another_po_returns_validation_error(self):
        _, other_item = self.create_po(self.product, 5)
        self.authenticate(self.admin)
        response = self.client.post(
            "/api/v1/stock/receipts/",
            {
                "po": self.receipt_po.id,
                "request_key": str(uuid.uuid4()),
                "lines": [{"po_item": other_item.id, "quantity": 1}],
            },
            format="json",
        )

        self.assert_error(response, 400, "validation_error")

    def test_inactive_product_in_issue_returns_validation_error(self):
        self.product.is_active = False
        self.product.save(update_fields=["is_active"])
        self.authenticate(self.admin)
        response = self.client.post(
            "/api/v1/stock/issues/",
            {
                "request_key": str(uuid.uuid4()),
                "reason_code": StockDocument.ReasonCode.INTERNAL_USE,
                "lines": [{"product": self.product.id, "quantity": 1}],
            },
            format="json",
        )

        self.assert_error(response, 400, "validation_error")

    def test_invalid_transaction_filters_return_validation_error_shape(self):
        self.authenticate(self.admin)
        invalid_filters = (
            {"product": "not-an-id"},
            {"type": "UNKNOWN"},
            {"date_from": "2026-02-02", "date_to": "2026-02-01"},
            {"user": "not-an-id"},
        )

        for filters in invalid_filters:
            response = self.client.get(
                "/api/v1/stock/transactions/",
                filters,
            )
            self.assert_error(response, 400, "validation_error")

    def test_missing_document_and_product_history_return_not_found_shape(self):
        self.authenticate(self.admin)
        document_response = self.client.get(
            "/api/v1/stock/documents/99999999/"
        )
        history_response = self.client.get(
            "/api/v1/products/99999999/history/"
        )

        self.assert_error(document_response, 404, "not_found")
        self.assert_error(history_response, 404, "not_found")

    def test_document_and_transaction_routes_reject_updates_and_deletes(self):
        self.authenticate(self.admin)
        document_url = f"/api/v1/stock/documents/{self.seed_document.id}/"
        transaction_url = "/api/v1/stock/transactions/"

        for method in ("put", "patch", "delete"):
            document_response = getattr(self.client, method)(
                document_url,
                {},
                format="json",
            )
            transaction_response = getattr(self.client, method)(
                transaction_url,
                {},
                format="json",
            )
            self.assertEqual(document_response.status_code, 405)
            self.assertEqual(transaction_response.status_code, 405)

    def test_non_serialized_product_rejects_non_empty_serials_with_400(self):
        self.authenticate(self.admin)
        response = self.client.post(
            "/api/v1/stock/issues/",
            {
                "request_key": "stock-api-untracked-serials",
                "reason_code": StockDocument.ReasonCode.INTERNAL_USE,
                "lines": [
                    {
                        "product": self.product.id,
                        "quantity": 1,
                        "serials": ["SN-NOT-ALLOWED"],
                    }
                ],
            },
            format="json",
        )
        self.assert_error(response, 400, "validation_error")

    def test_documents_and_transactions_include_user_and_product_fields_and_defer_blobs(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext

        self.product.image = b"product-blob-bytes"
        self.product.image_name = "product.png"
        self.product.image_content_type = "image/png"
        self.product.save(
            update_fields=["image", "image_name", "image_content_type"]
        )

        self.authenticate(self.admin)
        self.client.get("/api/v1/stock/documents/")

        with CaptureQueriesContext(connection) as doc_list_queries:
            doc_list = self.client.get("/api/v1/stock/documents/")
        self.assertEqual(doc_list.status_code, 200)
        doc_row = next(
            row
            for row in doc_list.data["results"]
            if row["id"] == self.seed_document.id
        )
        self.assertEqual(doc_row["created_by_name"], self.admin.full_name)
        for q in doc_list_queries:
            self.assertNotIn('.IMAGE"', q["sql"].upper())

        with CaptureQueriesContext(connection) as doc_detail_queries:
            doc_detail = self.client.get(
                f"/api/v1/stock/documents/{self.seed_document.id}/"
            )
        self.assertEqual(doc_detail.status_code, 200)
        self.assertEqual(
            doc_detail.data["created_by_name"],
            self.admin.full_name,
        )
        detail_txn = doc_detail.data["transactions"][0]
        self.assertEqual(detail_txn["created_by_name"], self.admin.full_name)
        self.assertEqual(detail_txn["product_sku"], self.product.sku)
        self.assertEqual(detail_txn["product_name"], self.product.name)
        for q in doc_detail_queries:
            self.assertNotIn('.IMAGE"', q["sql"].upper())

        with CaptureQueriesContext(connection) as txn_list_queries:
            txn_list = self.client.get("/api/v1/stock/transactions/")
        self.assertEqual(txn_list.status_code, 200)
        txn_row = txn_list.data["results"][0]
        self.assertEqual(txn_row["created_by_name"], self.admin.full_name)
        self.assertEqual(txn_row["product_sku"], self.product.sku)
        self.assertEqual(txn_row["product_name"], self.product.name)
        for q in txn_list_queries:
            self.assertNotIn('.IMAGE"', q["sql"].upper())

        with CaptureQueriesContext(connection) as history_queries:
            history = self.client.get(
                f"/api/v1/products/{self.product.id}/history/"
            )
        self.assertEqual(history.status_code, 200)
        hist_row = history.data["results"][0]
        self.assertEqual(hist_row["created_by_name"], self.admin.full_name)
        self.assertEqual(hist_row["product_sku"], self.product.sku)
        self.assertEqual(hist_row["product_name"], self.product.name)
        for q in history_queries:
            self.assertNotIn('.IMAGE"', q["sql"].upper())
