from django.core.cache import cache
from django.db import connection
from django.test import TestCase
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.purchasing.models import Supplier


SAMPLE_PNG = b"\x89PNG\r\n\x1a\nfake-png-bytes"


class BlobDeferRegressionTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="blob-admin",
            full_name="Blob Admin",
            password="Strong-blob-admin-42",
            role=User.Role.ADMIN,
        )
        access = RefreshToken.for_user(self.admin).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        self.categories = []
        self.products = []
        self.suppliers = []
        for idx in range(3):
            category = Category.objects.create(
                name=f"Blob Category {idx}",
                image=SAMPLE_PNG,
                image_name=f"cat-{idx}.png",
                image_content_type="image/png",
            )
            product = Product.objects.create(
                sku=f"BLOB-{idx:03d}",
                name=f"Blob Product {idx}",
                category=category,
                unit_cost="10.00",
                selling_price="20.00",
                reorder_level=2,
                quantity_on_hand=5,
                image=SAMPLE_PNG,
                image_name=f"prod-{idx}.png",
                image_content_type="image/png",
            )
            supplier = Supplier.objects.create(
                name=f"Blob Supplier {idx}",
                image=SAMPLE_PNG,
                image_name=f"sup-{idx}.png",
                image_content_type="image/png",
            )
            self.categories.append(category)
            self.products.append(product)
            self.suppliers.append(supplier)

    def _assert_list_defers_blob(self, list_url: str):
        with CaptureQueriesContext(connection) as queries:
            response = self.client.get(list_url)

        self.assertEqual(response.status_code, 200)
        results = response.data["results"]
        self.assertEqual(len(results), 3)
        for item in results:
            self.assertTrue(item["has_image"])
            self.assertIsNotNone(item["image_url"])
            self.assertTrue(item["image_url"].endswith("/image/"))

        self.assertLessEqual(
            len(queries),
            3,
            f"Expected <= 3 queries for {list_url}, got {len(queries)}",
        )
        for query in queries:
            sql_upper = query["sql"].upper()
            self.assertNotIn(
                '."IMAGE"',
                sql_upper,
                f"List endpoint {list_url} loaded BLOB column: {query['sql']}",
            )

    def test_list_endpoints_do_not_load_image_blob(self):
        self._assert_list_defers_blob("/api/v1/categories/")
        self._assert_list_defers_blob("/api/v1/products/")
        self._assert_list_defers_blob("/api/v1/suppliers/")

    def test_image_endpoints_return_bytes_and_cache_control(self):
        targets = (
            f"/api/v1/categories/{self.categories[0].id}/image/",
            f"/api/v1/products/{self.products[0].id}/image/",
            f"/api/v1/suppliers/{self.suppliers[0].id}/image/",
        )
        for url in targets:
            response = self.client.get(url)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.content, SAMPLE_PNG)
            self.assertEqual(response["Content-Type"], "image/png")
            self.assertEqual(response["Cache-Control"], "private, max-age=300")

    def test_non_dict_json_body_returns_400(self):
        for url in (
            "/api/v1/categories/",
            "/api/v1/products/",
            "/api/v1/suppliers/",
            "/api/v1/users/",
        ):
            response = self.client.post(url, [], format="json")
            self.assertEqual(response.status_code, 400, f"Expected 400 for {url}")
            self.assertEqual(response.data["code"], "validation_error")
