from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.inventory.models import (
    ProductSerial,
    StockDocument,
    StockTransaction,
)


class CatalogApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="catalog-admin",
            full_name="Catalog Admin",
            password="Strong-catalog-admin-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="catalog-keeper",
            full_name="Catalog Keeper",
            password="Strong-catalog-keeper-42",
            role=User.Role.STOREKEEPER,
        )
        self.audio = Category.objects.create(
            name="Audio",
            description="Headphones and speakers",
        )
        self.phones = Category.objects.create(
            name="Phones",
            description="Mobile devices",
        )
        self.low_product = Product.objects.create(
            sku="SPK-001",
            name="Bluetooth Speaker",
            category=self.audio,
            unit_cost="25.00",
            selling_price="39.99",
            reorder_level=5,
            quantity_on_hand=3,
        )
        self.inactive_low_product = Product.objects.create(
            sku="OLD-SPK",
            name="Old Speaker",
            category=self.audio,
            unit_cost="10.00",
            selling_price="20.00",
            reorder_level=5,
            quantity_on_hand=2,
            is_active=False,
        )
        self.out_product = Product.objects.create(
            sku="OUT-001",
            name="Out of Stock Phone",
            category=self.phones,
            unit_cost="100.00",
            selling_price="150.00",
            reorder_level=5,
            quantity_on_hand=0,
        )
        self.normal_product = Product.objects.create(
            sku="PHONE-001",
            name="Test Phone",
            category=self.phones,
            unit_cost="300.00",
            selling_price="400.00",
            reorder_level=5,
            quantity_on_hand=10,
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def assert_error(self, response, status_code, code):
        self.assertEqual(response.status_code, status_code)
        self.assertEqual(response.data["code"], code)
        self.assertIn("message", response.data)
        self.assertIn("details", response.data)

    def test_storekeeper_can_read_but_cannot_write_catalog(self):
        self.authenticate(self.keeper)

        category_list = self.client.get("/api/v1/categories/")
        product_detail = self.client.get(
            f"/api/v1/products/{self.normal_product.id}/"
        )
        category_create = self.client.post(
            "/api/v1/categories/",
            {"name": "Blocked Category"},
            format="json",
        )
        product_update = self.client.patch(
            f"/api/v1/products/{self.normal_product.id}/",
            {"name": "Blocked Update"},
            format="json",
        )

        self.assertEqual(category_list.status_code, 200)
        self.assertEqual(product_detail.status_code, 200)
        self.assert_error(category_create, 403, "permission_denied")
        self.assert_error(product_update, 403, "permission_denied")

    def test_product_list_and_detail_include_category_name(self):
        self.authenticate(self.keeper)

        list_response = self.client.get(
            "/api/v1/products/",
            {"category": self.audio.id},
        )
        self.assertEqual(list_response.status_code, 200)
        product_data = next(
            item
            for item in list_response.data["results"]
            if item["id"] == self.low_product.id
        )
        self.assertEqual(product_data["category"], self.audio.id)
        self.assertEqual(product_data["category_name"], self.audio.name)

        detail_response = self.client.get(
            f"/api/v1/products/{self.low_product.id}/"
        )
        self.assertEqual(detail_response.status_code, 200)
        self.assertEqual(detail_response.data["category"], self.audio.id)
        self.assertEqual(detail_response.data["category_name"], self.audio.name)

    def test_unauthenticated_catalog_requests_return_401(self):
        responses = [
            self.client.get("/api/v1/categories/"),
            self.client.get(f"/api/v1/categories/{self.audio.id}/"),
            self.client.post(
                "/api/v1/categories/",
                {"name": "Blocked"},
                format="json",
            ),
            self.client.patch(
                f"/api/v1/categories/{self.audio.id}/",
                {"description": "Blocked"},
                format="json",
            ),
            self.client.get("/api/v1/products/"),
            self.client.get(f"/api/v1/products/{self.normal_product.id}/"),
            self.client.post(
                "/api/v1/products/",
                {
                    "sku": "BLOCKED",
                    "name": "Blocked",
                    "category": self.audio.id,
                    "unit_cost": "1.00",
                    "selling_price": "2.00",
                    "reorder_level": 1,
                },
                format="json",
            ),
            self.client.patch(
                f"/api/v1/products/{self.normal_product.id}/",
                {"name": "Blocked"},
                format="json",
            ),
        ]

        for response in responses:
            self.assert_error(response, 401, "not_authenticated")

    def test_admin_can_create_and_update_categories_and_products(self):
        self.authenticate(self.admin)

        category_response = self.client.post(
            "/api/v1/categories/",
            {"name": "Cameras", "description": "Digital cameras"},
            format="json",
        )
        self.assertEqual(category_response.status_code, 201)
        category_id = category_response.data["id"]

        category_update = self.client.patch(
            f"/api/v1/categories/{category_id}/",
            {"description": "Updated cameras"},
            format="json",
        )
        self.assertEqual(category_update.status_code, 200)
        self.assertEqual(category_update.data["description"], "Updated cameras")

        product_response = self.client.post(
            "/api/v1/products/",
            {
                "sku": "  cam-001  ",
                "name": "Camera One",
                "category": category_id,
                "description": "Mirrorless camera",
                "unit_cost": "500.00",
                "selling_price": "650.00",
                "reorder_level": 3,
                "tracks_serial": 0,
                "is_active": True,
            },
            format="json",
        )
        self.assertEqual(product_response.status_code, 201)
        self.assertEqual(product_response.data["sku"], "CAM-001")
        self.assertEqual(product_response.data["quantity_on_hand"], 0)
        self.assertEqual(product_response.data["tracks_serial"], 0)

        update_response = self.client.patch(
            f"/api/v1/products/{product_response.data['id']}/",
            {"tracks_serial": 1},
            format="json",
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.data["tracks_serial"], 1)

    def test_tracks_serial_rejects_values_outside_zero_and_one(self):
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/products/{self.normal_product.id}/",
            {"tracks_serial": 2},
            format="json",
        )

        self.assert_error(response, 400, "validation_error")

    def test_admin_can_deactivate_product_without_deleting_row(self):
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/products/{self.low_product.id}/",
            {"is_active": False},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["is_active"])
        self.low_product.refresh_from_db()
        self.assertFalse(self.low_product.is_active)
        self.assertTrue(Product.objects.filter(id=self.low_product.id).exists())

    def test_product_search_is_case_insensitive_across_sku_and_name(self):
        self.authenticate(self.keeper)

        sku_response = self.client.get("/api/v1/products/", {"search": "phone-001"})
        name_response = self.client.get("/api/v1/products/", {"search": "speaker"})

        self.assertEqual(sku_response.status_code, 200)
        self.assertEqual(name_response.status_code, 200)
        self.assertIn(
            self.normal_product.id,
            [item["id"] for item in sku_response.data["results"]],
        )
        self.assertIn(
            self.low_product.id,
            [item["id"] for item in name_response.data["results"]],
        )

    def test_product_category_filter_is_exact(self):
        self.authenticate(self.keeper)

        response = self.client.get(
            "/api/v1/products/",
            {"category": self.audio.id},
        )

        self.assertEqual(response.status_code, 200)
        ids = [item["id"] for item in response.data["results"]]
        self.assertIn(self.low_product.id, ids)
        self.assertIn(self.inactive_low_product.id, ids)
        self.assertNotIn(self.normal_product.id, ids)

    def test_low_stock_filter_returns_only_active_positive_low_stock(self):
        self.authenticate(self.keeper)

        response = self.client.get(
            "/api/v1/products/",
            {"low_stock": "true"},
        )

        self.assertEqual(response.status_code, 200)
        ids = [item["id"] for item in response.data["results"]]
        self.assertIn(self.low_product.id, ids)
        self.assertNotIn(self.inactive_low_product.id, ids)
        self.assertNotIn(self.out_product.id, ids)

    def test_out_of_stock_filter_returns_only_active_zero_stock(self):
        for user in (self.keeper, self.admin):
            with self.subTest(role=user.role):
                self.authenticate(user)
                response = self.client.get(
                    "/api/v1/products/",
                    {"out_of_stock": "true"},
                )

                self.assertEqual(response.status_code, 200)
                ids = [
                    item["id"] for item in response.data["results"]
                ]
                self.assertIn(self.out_product.id, ids)
                self.assertNotIn(self.low_product.id, ids)
                self.assertNotIn(self.normal_product.id, ids)
                self.assertNotIn(self.inactive_low_product.id, ids)

    def test_combined_low_and_out_of_stock_filters_return_empty(self):
        self.authenticate(self.keeper)

        response = self.client.get(
            "/api/v1/products/",
            {
                "low_stock": "true",
                "out_of_stock": "true",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

    def test_product_list_includes_computed_stock_status(self):
        zero_reorder = Product.objects.create(
            sku="ZERO-REORDER",
            name="Zero Reorder Product",
            category=self.audio,
            unit_cost="5.00",
            selling_price="10.00",
            reorder_level=0,
            quantity_on_hand=0,
        )
        at_reorder = Product.objects.create(
            sku="AT-REORDER",
            name="At Reorder Product",
            category=self.audio,
            unit_cost="5.00",
            selling_price="10.00",
            reorder_level=5,
            quantity_on_hand=5,
        )
        serialized = Product.objects.create(
            sku="SERIAL-LOW",
            name="Serialized Low Product",
            category=self.audio,
            unit_cost="5.00",
            selling_price="10.00",
            reorder_level=5,
            quantity_on_hand=4,
            tracks_serial=1,
        )

        self.authenticate(self.keeper)
        list_response = self.client.get("/api/v1/products/")
        self.assertEqual(list_response.status_code, 200)
        products = {
            product["id"]: product
            for product in list_response.data["results"]
        }

        self.assertEqual(
            products[zero_reorder.id]["stock_status"],
            "OUT_OF_STOCK",
        )
        self.assertEqual(
            products[self.out_product.id]["stock_status"],
            "OUT_OF_STOCK",
        )
        self.assertEqual(
            products[at_reorder.id]["stock_status"],
            "LOW_STOCK",
        )
        self.assertEqual(
            products[self.normal_product.id]["stock_status"],
            "IN_STOCK",
        )
        self.assertEqual(
            products[self.inactive_low_product.id]["stock_status"],
            "LOW_STOCK",
        )
        self.assertEqual(products[serialized.id]["tracks_serial"], 1)
        self.assertEqual(products[serialized.id]["stock_status"], "LOW_STOCK")
        self.assertEqual(products[self.low_product.id]["unit_cost"], "25.00")

        low_stock_response = self.client.get(
            "/api/v1/products/",
            {"low_stock": "true"},
        )
        self.assertEqual(low_stock_response.status_code, 200)
        low_stock_ids = {
            product["id"] for product in low_stock_response.data["results"]
        }
        self.assertNotIn(self.inactive_low_product.id, low_stock_ids)

        self.authenticate(self.admin)
        admin_response = self.client.get("/api/v1/products/")
        self.assertEqual(admin_response.status_code, 200)
        admin_products = {
            product["id"]: product
            for product in admin_response.data["results"]
        }
        self.assertEqual(
            admin_products[self.low_product.id]["stock_status"],
            "LOW_STOCK",
        )
        self.assertEqual(
            admin_products[self.low_product.id]["unit_cost"],
            "25.00",
        )

        create_response = self.client.post(
            "/api/v1/products/",
            {
                "sku": "FORGED-STATUS",
                "name": "Forged Status Product",
                "category": self.audio.id,
                "unit_cost": "5.00",
                "selling_price": "10.00",
                "reorder_level": 5,
                "stock_status": "IN_STOCK",
            },
            format="json",
        )
        self.assertEqual(create_response.status_code, 201)
        self.assertEqual(create_response.data["stock_status"], "OUT_OF_STOCK")

        update_response = self.client.patch(
            f"/api/v1/products/{self.normal_product.id}/",
            {"stock_status": "OUT_OF_STOCK"},
            format="json",
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.data["stock_status"], "IN_STOCK")

    def test_is_active_filter(self):
        self.authenticate(self.keeper)

        active_response = self.client.get(
            "/api/v1/products/",
            {"is_active": "true"},
        )
        inactive_response = self.client.get(
            "/api/v1/products/",
            {"is_active": "false"},
        )

        active_ids = [item["id"] for item in active_response.data["results"]]
        inactive_ids = [item["id"] for item in inactive_response.data["results"]]
        self.assertNotIn(self.inactive_low_product.id, active_ids)
        self.assertIn(self.inactive_low_product.id, inactive_ids)

    def test_pagination_defaults_and_caps_page_size(self):
        self.authenticate(self.keeper)

        default_response = self.client.get("/api/v1/products/")
        response = self.client.get(
            "/api/v1/products/",
            {"page_size": "1000"},
        )

        self.assertEqual(default_response.status_code, 200)
        self.assertEqual(response.status_code, 200)
        self.assertIn("count", response.data)
        self.assertIn("results", response.data)
        self.assertLessEqual(len(response.data["results"]), 100)

    def test_admin_can_upload_replace_clear_and_retrieve_category_image(self):
        self.authenticate(self.admin)
        png = SimpleUploadedFile(
            "category.png",
            b"\x89PNG\r\n\x1a\ncategory-image",
            content_type="image/png",
        )

        create_response = self.client.post(
            "/api/v1/categories/",
            {"name": "Imaged Category", "description": "", "image": png},
            format="multipart",
        )
        self.assertEqual(create_response.status_code, 201)
        self.assertTrue(create_response.data["has_image"])
        self.assertEqual(create_response.data["image_name"], "category.png")
        category_id = create_response.data["id"]

        image_response = self.client.get(
            f"/api/v1/categories/{category_id}/image/"
        )
        self.assertEqual(image_response.status_code, 200)
        self.assertEqual(image_response["Content-Type"], "image/png")

        jpeg = SimpleUploadedFile(
            "category.jpg",
            b"\xff\xd8\xffreplacement",
            content_type="image/jpeg",
        )
        replace_response = self.client.patch(
            f"/api/v1/categories/{category_id}/",
            {"image": jpeg},
            format="multipart",
        )
        self.assertEqual(replace_response.status_code, 200)
        self.assertEqual(replace_response.data["image_name"], "category.jpg")
        self.assertEqual(replace_response.data["image_content_type"], "image/jpeg")

        clear_response = self.client.patch(
            f"/api/v1/categories/{category_id}/",
            {"clear_image": "true"},
            format="multipart",
        )
        self.assertEqual(clear_response.status_code, 200)
        self.assertFalse(clear_response.data["has_image"])
        self.assertIsNone(clear_response.data["image_name"])
        self.assertIsNone(clear_response.data["image_content_type"])
        self.assertIsNone(clear_response.data["image_url"])

    def test_category_image_conflict_and_storekeeper_upload_are_rejected(self):
        image = SimpleUploadedFile(
            "category.png",
            b"\x89PNG\r\n\x1a\nimage",
            content_type="image/png",
        )
        self.authenticate(self.admin)
        conflict = self.client.patch(
            f"/api/v1/categories/{self.audio.id}/",
            {"image": image, "clear_image": "true"},
            format="multipart",
        )
        self.assert_error(conflict, 400, "validation_error")

        self.authenticate(self.keeper)
        keeper_upload = self.client.patch(
            f"/api/v1/categories/{self.audio.id}/",
            {
                "image": SimpleUploadedFile(
                    "category.png",
                    b"\x89PNG\r\n\x1a\nimage",
                    content_type="image/png",
                )
            },
            format="multipart",
        )
        self.assert_error(keeper_upload, 403, "permission_denied")

    def test_product_text_update_preserves_existing_image(self):
        self.normal_product.image = b"\x89PNG\r\n\x1a\nexisting"
        self.normal_product.image_name = "existing.png"
        self.normal_product.image_content_type = "image/png"
        self.normal_product.save(
            update_fields=["image", "image_name", "image_content_type", "updated_at"]
        )
        self.authenticate(self.admin)

        response = self.client.patch(
            f"/api/v1/products/{self.normal_product.id}/",
            {"name": "Updated Phone"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["has_image"])
        self.assertEqual(response.data["image_name"], "existing.png")

        image_response = self.client.get(
            f"/api/v1/products/{self.normal_product.id}/image/"
        )
        self.assertEqual(image_response.status_code, 200)
        self.assertEqual(image_response["Content-Type"], "image/png")

    def test_openapi_schema_lists_catalog_summaries(self):
        response = self.client.get("/api/schema/")

        self.assertEqual(response.status_code, 200)
        schema = response.content.decode("utf-8")
        self.assertIn("/api/v1/categories/", schema)
        self.assertIn("/api/v1/products/", schema)
        self.assertIn("List categories", schema)
        self.assertIn("List products", schema)

    def test_catalog_delete_routes_are_not_exposed(self):
        self.authenticate(self.admin)

        category_response = self.client.delete(
            f"/api/v1/categories/{self.audio.id}/"
        )
        product_response = self.client.delete(
            f"/api/v1/products/{self.low_product.id}/"
        )

        self.assertIn(category_response.status_code, (404, 405))
        self.assertIn(product_response.status_code, (404, 405))

    def test_product_serials_endpoint_returns_rows_to_admin_and_storekeeper(self):
        self.normal_product.tracks_serial = 1
        self.normal_product.save(update_fields=["tracks_serial", "updated_at"])
        document = StockDocument.objects.create(
            doc_number="SER-ENDPOINT-001",
            doc_type=StockDocument.DocumentType.ISSUE,
            reason_code=StockDocument.ReasonCode.INTERNAL_USE,
            request_key="serial-endpoint-request",
            created_by=self.admin,
        )
        transaction = StockTransaction.objects.create(
            doc=document,
            product=self.normal_product,
            quantity_change=2,
            balance_after=2,
            unit_cost="300.00",
        )
        ProductSerial.objects.create(
            product=self.normal_product,
            serial_number="SER-B",
            status=ProductSerial.Status.IN_STOCK,
            in_txn=transaction,
        )
        ProductSerial.objects.create(
            product=self.normal_product,
            serial_number="SER-A",
            status=ProductSerial.Status.IN_STOCK,
            in_txn=transaction,
        )

        out_txn = StockTransaction.objects.create(
            doc=document,
            product=self.normal_product,
            quantity_change=-1,
            balance_after=1,
            unit_cost="100.00",
        )
        ProductSerial.objects.create(
            product=self.normal_product,
            serial_number="SER-C",
            status=ProductSerial.Status.OUT,
            in_txn=transaction,
            out_txn=out_txn,
        )

        for user in (self.admin, self.keeper):
            self.authenticate(user)
            response = self.client.get(
                f"/api/v1/products/{self.normal_product.id}/serials/"
            )

            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.data["count"], 3)
            results = response.data["results"]
            self.assertEqual(
                [row["serial_number"] for row in results],
                ["SER-A", "SER-B", "SER-C"],
            )
            self.assertEqual(results[0]["status"], "IN_STOCK")
            self.assertEqual(results[0]["in_txn"], transaction.id)
            self.assertIsNone(results[0]["out_txn"])

        self.authenticate(self.admin)
        in_stock_resp = self.client.get(
            f"/api/v1/products/{self.normal_product.id}/serials/",
            {"status": "IN_STOCK", "page": 1, "page_size": 1},
        )
        self.assertEqual(in_stock_resp.status_code, 200)
        self.assertEqual(in_stock_resp.data["count"], 2)
        self.assertEqual(
            [row["serial_number"] for row in in_stock_resp.data["results"]],
            ["SER-A"],
        )
        self.assertIsNotNone(in_stock_resp.data["next"])

        out_resp = self.client.get(
            f"/api/v1/products/{self.normal_product.id}/serials/",
            {"status": "OUT"},
        )
        self.assertEqual(out_resp.status_code, 200)
        self.assertEqual(out_resp.data["count"], 1)
        self.assertEqual(
            [row["serial_number"] for row in out_resp.data["results"]],
            ["SER-C"],
        )
        self.assertEqual(out_resp.data["results"][0]["out_txn"], out_txn.id)

        invalid_status_resp = self.client.get(
            f"/api/v1/products/{self.normal_product.id}/serials/",
            {"status": "INVALID"},
        )
        self.assertEqual(invalid_status_resp.status_code, 400)
        self.assertEqual(invalid_status_resp.data["code"], "validation_error")

    def test_product_serials_endpoint_returns_empty_list_and_not_found(self):
        self.authenticate(self.keeper)

        empty_response = self.client.get(
            f"/api/v1/products/{self.normal_product.id}/serials/"
        )
        missing_response = self.client.get(
            "/api/v1/products/99999999/serials/"
        )

        self.assertEqual(empty_response.status_code, 200)
        self.assertEqual(empty_response.data["count"], 0)
        self.assertEqual(empty_response.data["results"], [])
        self.assertEqual(missing_response.status_code, 404)

    def test_tracks_serial_can_change_only_before_stock_or_history_exists(self):
        self.authenticate(self.admin)

        fresh = Product.objects.create(
            sku="FRESH-SER-001",
            name="Fresh Serial Product",
            category=self.phones,
            unit_cost="100.00",
            selling_price="150.00",
            reorder_level=2,
            quantity_on_hand=0,
            tracks_serial=0,
        )
        allowed = self.client.patch(
            f"/api/v1/products/{fresh.id}/",
            {"tracks_serial": 1},
            format="json",
        )
        self.assertEqual(allowed.status_code, 200)
        self.assertEqual(allowed.data["tracks_serial"], 1)

        blocked_on_hand = self.client.patch(
            f"/api/v1/products/{self.normal_product.id}/",
            {"tracks_serial": 1},
            format="json",
        )
        self.assert_error(blocked_on_hand, 400, "validation_error")
        self.assertIn("tracks_serial", blocked_on_hand.data["details"])

        document = StockDocument.objects.create(
            doc_type=StockDocument.DocumentType.ADJUSTMENT,
            note="Historical transaction test",
            request_key="tracks-serial-history-lock",
            created_by=self.admin,
        )
        StockTransaction.objects.create(
            doc=document,
            product=self.out_product,
            quantity_change=-1,
            balance_after=0,
            unit_cost="100.00",
        )
        blocked_history = self.client.patch(
            f"/api/v1/products/{self.out_product.id}/",
            {"tracks_serial": 1},
            format="json",
        )
        self.assert_error(blocked_history, 400, "validation_error")
        self.assertIn("tracks_serial", blocked_history.data["details"])
