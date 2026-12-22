from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem, Supplier


class SupplierApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="supplier-admin",
            full_name="Supplier Admin",
            password="Strong-supplier-admin-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="supplier-keeper",
            full_name="Supplier Keeper",
            password="Strong-supplier-keeper-42",
            role=User.Role.STOREKEEPER,
        )
        self.supplier = Supplier.objects.create(
            name="Metro Components",
            contact_person="Ava Reyes",
            email="sales@example.com",
            is_active=True,
        )
        self.inactive_supplier = Supplier.objects.create(
            name="Legacy Parts",
            is_active=False,
        )
        self.category = Category.objects.create(name="PO API Category")
        self.product = Product.objects.create(
            sku="PO-API-1",
            name="PO API Product",
            category=self.category,
            unit_cost="100.00",
            selling_price="140.00",
            reorder_level=2,
            quantity_on_hand=0,
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def assert_error(self, response, status_code, code):
        self.assertEqual(response.status_code, status_code)
        self.assertEqual(response.data["code"], code)
        self.assertIn("message", response.data)
        self.assertIn("details", response.data)

    def test_storekeeper_can_read_suppliers_but_cannot_write(self):
        self.authenticate(self.keeper)

        list_response = self.client.get("/api/v1/suppliers/")
        detail_response = self.client.get(
            f"/api/v1/suppliers/{self.supplier.id}/"
        )
        create_response = self.client.post(
            "/api/v1/suppliers/",
            {"name": "Blocked Supplier"},
            format="json",
        )
        update_response = self.client.patch(
            f"/api/v1/suppliers/{self.supplier.id}/",
            {"address": "Blocked address"},
            format="json",
        )

        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(detail_response.status_code, 200)
        self.assert_error(create_response, 403, "permission_denied")
        self.assert_error(update_response, 403, "permission_denied")

    def test_unauthenticated_supplier_requests_return_401(self):
        responses = [
            self.client.get("/api/v1/suppliers/"),
            self.client.get(f"/api/v1/suppliers/{self.supplier.id}/"),
            self.client.post(
                "/api/v1/suppliers/",
                {"name": "Blocked Supplier"},
                format="json",
            ),
            self.client.patch(
                f"/api/v1/suppliers/{self.supplier.id}/",
                {"phone": "111"},
                format="json",
            ),
        ]

        for response in responses:
            self.assert_error(response, 401, "not_authenticated")

    def test_admin_can_create_and_update_suppliers(self):
        self.authenticate(self.admin)

        create_response = self.client.post(
            "/api/v1/suppliers/",
            {
                "name": "  Northstar Supply  ",
                "contact_person": "Sam Lee",
                "phone": "+1-555-0101",
                "email": "sam@example.com",
                "address": "200 Warehouse Road",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(create_response.status_code, 201)
        supplier_id = create_response.data["id"]
        self.assertEqual(create_response.data["name"], "Northstar Supply")

        update_response = self.client.patch(
            f"/api/v1/suppliers/{supplier_id}/",
            {"address": "Updated address"},
            format="json",
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.data["address"], "Updated address")

    def test_supplier_image_upload_clear_and_retrieval(self):
        self.authenticate(self.admin)
        image = SimpleUploadedFile(
            "supplier.webp",
            b"RIFF" + b"\x00\x00\x00\x00" + b"WEBP" + b"supplier",
            content_type="image/webp",
        )

        create_response = self.client.post(
            "/api/v1/suppliers/",
            {"name": "Imaged Supplier", "image": image},
            format="multipart",
        )
        self.assertEqual(create_response.status_code, 201)
        supplier_id = create_response.data["id"]
        self.assertTrue(create_response.data["has_image"])

        retrieve_response = self.client.get(
            f"/api/v1/suppliers/{supplier_id}/image/"
        )
        self.assertEqual(retrieve_response.status_code, 200)
        self.assertEqual(retrieve_response["Content-Type"], "image/webp")

        clear_response = self.client.patch(
            f"/api/v1/suppliers/{supplier_id}/",
            {"clear_image": "true"},
            format="multipart",
        )
        self.assertEqual(clear_response.status_code, 200)
        self.assertFalse(clear_response.data["has_image"])
        self.assertIsNone(clear_response.data["image_name"])
        self.assertIsNone(clear_response.data["image_content_type"])

    def test_storekeeper_cannot_upload_supplier_image(self):
        self.authenticate(self.keeper)
        image = SimpleUploadedFile(
            "supplier.png",
            b"\x89PNG\r\n\x1a\nsupplier",
            content_type="image/png",
        )

        response = self.client.patch(
            f"/api/v1/suppliers/{self.supplier.id}/",
            {"image": image},
            format="multipart",
        )

        self.assert_error(response, 403, "permission_denied")

    def test_admin_can_deactivate_supplier_without_deleting_row(self):
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/suppliers/{self.supplier.id}/",
            {"is_active": False},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["is_active"])
        self.supplier.refresh_from_db()
        self.assertFalse(self.supplier.is_active)
        self.assertTrue(Supplier.objects.filter(id=self.supplier.id).exists())

    def test_is_active_filter(self):
        self.authenticate(self.keeper)

        active_response = self.client.get(
            "/api/v1/suppliers/",
            {"is_active": "true"},
        )
        inactive_response = self.client.get(
            "/api/v1/suppliers/",
            {"is_active": "false"},
        )

        active_ids = [item["id"] for item in active_response.data["results"]]
        inactive_ids = [item["id"] for item in inactive_response.data["results"]]
        self.assertIn(self.supplier.id, active_ids)
        self.assertNotIn(self.inactive_supplier.id, active_ids)
        self.assertIn(self.inactive_supplier.id, inactive_ids)
        self.assertNotIn(self.supplier.id, inactive_ids)

    def test_supplier_delete_route_is_not_exposed(self):
        self.authenticate(self.admin)

        response = self.client.delete(
            f"/api/v1/suppliers/{self.supplier.id}/"
        )

        self.assertIn(response.status_code, (404, 405))
        self.assertTrue(Supplier.objects.filter(id=self.supplier.id).exists())

    def test_openapi_schema_lists_supplier_routes(self):
        response = self.client.get("/api/schema/")

        self.assertEqual(response.status_code, 200)
        schema = response.content.decode("utf-8")
        self.assertIn("/api/v1/suppliers/", schema)

    def test_admin_can_create_update_mark_ordered_and_cancel_draft_po(self):
        self.authenticate(self.admin)

        create_response = self.client.post(
            "/api/v1/purchase-orders/",
            {
                "supplier": self.supplier.id,
                "notes": "Initial PO",
                "lines": [
                    {
                        "product": self.product.id,
                        "quantity_ordered": 5,
                        "unit_cost": "100.00",
                    }
                ],
            },
            format="json",
        )
        self.assertEqual(create_response.status_code, 201)
        po_id = create_response.data["id"]
        self.assertEqual(create_response.data["status"], "DRAFT")

        update_response = self.client.patch(
            f"/api/v1/purchase-orders/{po_id}/",
            {
                "notes": "Updated PO",
                "lines": [
                    {
                        "product": self.product.id,
                        "quantity_ordered": 8,
                        "unit_cost": "95.00",
                    }
                ],
            },
            format="json",
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.data["notes"], "Updated PO")
        self.assertEqual(update_response.data["lines"][0]["quantity_ordered"], 8)

        ordered_response = self.client.post(
            f"/api/v1/purchase-orders/{po_id}/mark-ordered/",
            {},
            format="json",
        )
        self.assertEqual(ordered_response.status_code, 200)
        self.assertEqual(ordered_response.data["status"], "ORDERED")

        update_ordered_response = self.client.patch(
            f"/api/v1/purchase-orders/{po_id}/",
            {"notes": "Blocked update"},
            format="json",
        )
        self.assert_error(
            update_ordered_response,
            409,
            "invalid_status_transition",
        )

        cancel_response = self.client.post(
            f"/api/v1/purchase-orders/{po_id}/cancel/",
            {},
            format="json",
        )
        self.assertEqual(cancel_response.status_code, 200)
        self.assertEqual(cancel_response.data["status"], "CANCELLED")

    def test_storekeeper_reads_pos_but_cannot_write_or_act(self):
        po = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
            status=PurchaseOrder.Status.DRAFT,
        )
        PurchaseOrderItem.objects.create(
            po=po,
            product=self.product,
            quantity_ordered=5,
            quantity_received=0,
            unit_cost="100.00",
        )
        self.authenticate(self.keeper)

        list_response = self.client.get("/api/v1/purchase-orders/")
        detail_response = self.client.get(
            f"/api/v1/purchase-orders/{po.id}/"
        )
        create_response = self.client.post(
            "/api/v1/purchase-orders/",
            {
                "supplier": self.supplier.id,
                "lines": [
                    {
                        "product": self.product.id,
                        "quantity_ordered": 1,
                        "unit_cost": "100.00",
                    }
                ],
            },
            format="json",
        )
        update_response = self.client.patch(
            f"/api/v1/purchase-orders/{po.id}/",
            {"notes": "Blocked"},
            format="json",
        )
        mark_response = self.client.post(
            f"/api/v1/purchase-orders/{po.id}/mark-ordered/",
            {},
            format="json",
        )
        cancel_response = self.client.post(
            f"/api/v1/purchase-orders/{po.id}/cancel/",
            {},
            format="json",
        )

        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(detail_response.status_code, 200)
        for response in (
            create_response,
            update_response,
            mark_response,
            cancel_response,
        ):
            self.assert_error(response, 403, "permission_denied")

    def test_unauthenticated_purchase_order_requests_return_401(self):
        po = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
        )
        responses = [
            self.client.get("/api/v1/purchase-orders/"),
            self.client.get(f"/api/v1/purchase-orders/{po.id}/"),
            self.client.post(
                "/api/v1/purchase-orders/",
                {"supplier": self.supplier.id, "lines": []},
                format="json",
            ),
            self.client.patch(
                f"/api/v1/purchase-orders/{po.id}/",
                {"notes": "Blocked"},
                format="json",
            ),
            self.client.post(
                f"/api/v1/purchase-orders/{po.id}/mark-ordered/",
                {},
                format="json",
            ),
            self.client.post(
                f"/api/v1/purchase-orders/{po.id}/cancel/",
                {},
                format="json",
            ),
        ]
        for response in responses:
            self.assert_error(response, 401, "not_authenticated")

    def test_illegal_mark_ordered_and_cancel_return_conflict(self):
        po = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
            status=PurchaseOrder.Status.RECEIVED,
        )
        self.authenticate(self.admin)

        mark_response = self.client.post(
            f"/api/v1/purchase-orders/{po.id}/mark-ordered/",
            {},
            format="json",
        )
        cancel_response = self.client.post(
            f"/api/v1/purchase-orders/{po.id}/cancel/",
            {},
            format="json",
        )

        self.assert_error(mark_response, 409, "invalid_status_transition")
        self.assert_error(cancel_response, 409, "invalid_status_transition")

    def test_plain_status_and_readonly_fields_cannot_be_updated(self):
        po = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
            status=PurchaseOrder.Status.DRAFT,
        )
        self.authenticate(self.admin)

        status_response = self.client.patch(
            f"/api/v1/purchase-orders/{po.id}/",
            {"status": "RECEIVED"},
            format="json",
        )
        readonly_response = self.client.patch(
            f"/api/v1/purchase-orders/{po.id}/",
            {
                "po_number": "PO-FORGED",
                "created_by": self.keeper.id,
            },
            format="json",
        )

        self.assert_error(status_response, 400, "validation_error")
        self.assert_error(readonly_response, 400, "validation_error")
        po.refresh_from_db()
        self.assertEqual(po.status, PurchaseOrder.Status.DRAFT)
        self.assertNotEqual(po.po_number, "PO-FORGED")

    def test_po_list_and_detail_include_summary_fields_with_constant_queries_and_blob_defer(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext

        self.supplier.image = b"supplier-blob"
        self.supplier.image_name = "sup.png"
        self.supplier.image_content_type = "image/png"
        self.supplier.save(update_fields=["image", "image_name", "image_content_type"])

        second_product = Product.objects.create(
            sku="PO-API-002",
            name="PO API Product Two",
            category=self.category,
            unit_cost="40.50",
            selling_price="75.00",
            reorder_level=2,
            image=b"product-blob",
            image_name="prod.png",
            image_content_type="image/png",
        )

        open_po = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
            status=PurchaseOrder.Status.PARTIALLY_RECEIVED,
        )
        PurchaseOrderItem.objects.create(
            po=open_po,
            product=self.product,
            quantity_ordered=5,
            quantity_received=2,
            unit_cost="100.00",
        )
        PurchaseOrderItem.objects.create(
            po=open_po,
            product=second_product,
            quantity_ordered=4,
            quantity_received=1,
            unit_cost="40.50",
        )

        cancelled_po = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
            status=PurchaseOrder.Status.CANCELLED,
        )
        PurchaseOrderItem.objects.create(
            po=cancelled_po,
            product=self.product,
            quantity_ordered=6,
            quantity_received=2,
            unit_cost="100.00",
        )

        self.authenticate(self.admin)
        self.client.get("/api/v1/purchase-orders/")

        with CaptureQueriesContext(connection) as small_queries:
            list_resp = self.client.get("/api/v1/purchase-orders/")
        self.assertEqual(list_resp.status_code, 200)
        by_id = {row["id"]: row for row in list_resp.data["results"]}

        self.assertEqual(by_id[open_po.id]["supplier_name"], self.supplier.name)
        self.assertEqual(by_id[open_po.id]["line_count"], 2)
        self.assertEqual(by_id[open_po.id]["outstanding_quantity"], 6)
        self.assertEqual(by_id[open_po.id]["total_cost"], "662.00")

        self.assertEqual(by_id[cancelled_po.id]["supplier_name"], self.supplier.name)
        self.assertEqual(by_id[cancelled_po.id]["line_count"], 1)
        self.assertEqual(by_id[cancelled_po.id]["outstanding_quantity"], 0)
        self.assertEqual(by_id[cancelled_po.id]["total_cost"], "600.00")

        for q in small_queries:
            self.assertNotIn('.IMAGE"', q["sql"].upper())

        for _ in range(5):
            extra_po = PurchaseOrder.objects.create(
                supplier=self.supplier,
                created_by=self.admin,
                status=PurchaseOrder.Status.ORDERED,
            )
            PurchaseOrderItem.objects.create(
                po=extra_po,
                product=second_product,
                quantity_ordered=3,
                quantity_received=0,
                unit_cost="40.50",
            )

        with CaptureQueriesContext(connection) as large_queries:
            large_resp = self.client.get("/api/v1/purchase-orders/")
        self.assertEqual(large_resp.status_code, 200)
        self.assertEqual(len(large_queries), len(small_queries))
