from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User
from apps.catalog.models import Category, Product


class UserEndpointPermissionMatrixTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="matrix-admin",
            full_name="Matrix Admin",
            password="Strong-admin-password-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="matrix-keeper",
            full_name="Matrix Keeper",
            password="Strong-keeper-password-42",
            role=User.Role.STOREKEEPER,
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def assert_error(self, response, status_code, code):
        self.assertEqual(response.status_code, status_code)
        self.assertEqual(response.data["code"], code)
        self.assertIn("message", response.data)
        self.assertIn("details", response.data)

    def test_storekeeper_is_denied_on_every_users_endpoint(self):
        self.authenticate(self.keeper)
        detail_url = f"/api/v1/users/{self.admin.id}/"

        responses = [
            self.client.get("/api/v1/users/"),
            self.client.get(detail_url),
            self.client.post(
                "/api/v1/users/",
                {
                    "username": "blocked",
                    "full_name": "Blocked User",
                    "password": "Strong-blocked-password-42",
                    "role": "STOREKEEPER",
                },
                format="json",
            ),
            self.client.patch(
                detail_url,
                {"full_name": "Blocked Update"},
                format="json",
            ),
        ]

        for response in responses:
            self.assert_error(response, 403, "permission_denied")

    def test_unauthenticated_user_is_denied_on_every_users_endpoint(self):
        detail_url = f"/api/v1/users/{self.admin.id}/"

        responses = [
            self.client.get("/api/v1/users/"),
            self.client.get(detail_url),
            self.client.post(
                "/api/v1/users/",
                {
                    "username": "blocked",
                    "full_name": "Blocked User",
                    "password": "Strong-blocked-password-42",
                    "role": "STOREKEEPER",
                },
                format="json",
            ),
            self.client.patch(detail_url, {"full_name": "Blocked Update"}, format="json"),
        ]

        for response in responses:
            self.assert_error(response, 401, "not_authenticated")

    def test_active_admin_can_access_every_users_endpoint(self):
        self.authenticate(self.admin)

        list_response = self.client.get("/api/v1/users/")
        detail_response = self.client.get(f"/api/v1/users/{self.keeper.id}/")
        create_response = self.client.post(
            "/api/v1/users/",
            {
                "username": "new-keeper",
                "full_name": "New Keeper",
                "password": "Strong-new-password-42",
                "role": "STOREKEEPER",
            },
            format="json",
        )
        update_response = self.client.patch(
            f"/api/v1/users/{self.keeper.id}/",
            {"full_name": "Updated Keeper"},
            format="json",
        )

        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(detail_response.status_code, 200)
        self.assertEqual(create_response.status_code, 201)
        self.assertEqual(update_response.status_code, 200)


class CatalogEndpointPermissionMatrixTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="catalog-matrix-admin",
            full_name="Catalog Matrix Admin",
            password="Strong-catalog-matrix-admin-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="catalog-matrix-keeper",
            full_name="Catalog Matrix Keeper",
            password="Strong-catalog-matrix-keeper-42",
            role=User.Role.STOREKEEPER,
        )
        self.category = Category.objects.create(name="Matrix Audio")
        self.product = Product.objects.create(
            sku="MATRIX-001",
            name="Matrix Speaker",
            category=self.category,
            unit_cost="10.00",
            selling_price="20.00",
            reorder_level=5,
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def assert_error(self, response, status_code, code):
        self.assertEqual(response.status_code, status_code)
        self.assertEqual(response.data["code"], code)
        self.assertIn("message", response.data)
        self.assertIn("details", response.data)

    def test_storekeeper_is_denied_on_catalog_writes(self):
        self.authenticate(self.keeper)

        responses = [
            self.client.post(
                "/api/v1/categories/",
                {"name": "Blocked Category"},
                format="json",
            ),
            self.client.patch(
                f"/api/v1/categories/{self.category.id}/",
                {"description": "Blocked"},
                format="json",
            ),
            self.client.post(
                "/api/v1/products/",
                {
                    "sku": "BLOCKED",
                    "name": "Blocked Product",
                    "category": self.category.id,
                    "unit_cost": "1.00",
                    "selling_price": "2.00",
                    "reorder_level": 1,
                },
                format="json",
            ),
            self.client.patch(
                f"/api/v1/products/{self.product.id}/",
                {"name": "Blocked Update"},
                format="json",
            ),
        ]

        for response in responses:
            self.assert_error(response, 403, "permission_denied")

    def test_unauthenticated_is_denied_on_catalog_endpoints(self):
        responses = [
            self.client.get("/api/v1/categories/"),
            self.client.get(f"/api/v1/categories/{self.category.id}/"),
            self.client.post(
                "/api/v1/categories/",
                {"name": "Blocked"},
                format="json",
            ),
            self.client.get("/api/v1/products/"),
            self.client.get(f"/api/v1/products/{self.product.id}/"),
            self.client.post(
                "/api/v1/products/",
                {
                    "sku": "BLOCKED",
                    "name": "Blocked",
                    "category": self.category.id,
                    "unit_cost": "1.00",
                    "selling_price": "2.00",
                    "reorder_level": 1,
                },
                format="json",
            ),
        ]

        for response in responses:
            self.assert_error(response, 401, "not_authenticated")

    def test_storekeeper_and_admin_can_read_catalog(self):
        for user in (self.keeper, self.admin):
            self.authenticate(user)
            self.assertEqual(
                self.client.get("/api/v1/categories/").status_code,
                200,
            )
            self.assertEqual(
                self.client.get(
                    f"/api/v1/categories/{self.category.id}/"
                ).status_code,
                200,
            )
            self.assertEqual(
                self.client.get("/api/v1/products/").status_code,
                200,
            )
            self.assertEqual(
                self.client.get(
                    f"/api/v1/products/{self.product.id}/"
                ).status_code,
                200,
            )
