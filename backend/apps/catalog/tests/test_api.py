from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User
from apps.catalog.models import Category, Product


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
