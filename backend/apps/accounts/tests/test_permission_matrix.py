from django.core.cache import cache
from django.test import TestCase
from django.urls import URLPattern, URLResolver, get_resolver, reverse
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.inventory.models import StockDocument
from apps.inventory.services import receive_stock
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem, Supplier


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


class StockEndpointPermissionMatrixTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="stock-matrix-admin",
            full_name="Stock Matrix Admin",
            password="Strong-stock-matrix-admin-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="stock-matrix-keeper",
            full_name="Stock Matrix Keeper",
            password="Strong-stock-matrix-keeper-42",
            role=User.Role.STOREKEEPER,
        )
        category = Category.objects.create(name="Stock Matrix Category")
        self.product = Product.objects.create(
            sku="STOCK-MATRIX-001",
            name="Stock Matrix Product",
            category=category,
            unit_cost="10.00",
            selling_price="20.00",
            reorder_level=1,
        )
        self.supplier = Supplier.objects.create(name="Stock Matrix Supplier")
        seed_po, seed_item = self.create_po(10)
        self.seed_document = receive_stock(
            actor=self.admin,
            po=seed_po,
            request_key="stock-matrix-seed",
            lines=[{"po_item": seed_item, "quantity": 10}],
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def assert_error(self, response, status_code, code):
        self.assertEqual(response.status_code, status_code)
        self.assertEqual(response.data["code"], code)
        self.assertIn("message", response.data)
        self.assertIn("details", response.data)

    def create_po(self, quantity):
        po = PurchaseOrder.objects.create(
            supplier=self.supplier,
            created_by=self.admin,
            status=PurchaseOrder.Status.ORDERED,
        )
        item = PurchaseOrderItem.objects.create(
            po=po,
            product=self.product,
            quantity_ordered=quantity,
            unit_cost=self.product.unit_cost,
        )
        return po, item

    def test_role_matrix_for_stock_writes_and_history_reads(self):
        for user in (self.admin, self.keeper):
            po, item = self.create_po(2)
            self.authenticate(user)
            receipt = self.client.post(
                "/api/v1/stock/receipts/",
                {
                    "po": po.id,
                    "request_key": f"stock-matrix-receipt-{user.id}",
                    "lines": [{"po_item": item.id, "quantity": 1}],
                },
                format="json",
            )
            issue = self.client.post(
                "/api/v1/stock/issues/",
                {
                    "request_key": f"stock-matrix-issue-{user.id}",
                    "reason_code": StockDocument.ReasonCode.INTERNAL_USE,
                    "lines": [{"product": self.product.id, "quantity": 1}],
                },
                format="json",
            )

            self.assertEqual(receipt.status_code, 201)
            self.assertEqual(issue.status_code, 201)
            self.assertEqual(
                self.client.get("/api/v1/stock/documents/").status_code,
                200,
            )
            self.assertEqual(
                self.client.get(
                    f"/api/v1/stock/documents/{self.seed_document.id}/"
                ).status_code,
                200,
            )
            self.assertEqual(
                self.client.get("/api/v1/stock/transactions/").status_code,
                200,
            )
            self.assertEqual(
                self.client.get(
                    f"/api/v1/products/{self.product.id}/history/"
                ).status_code,
                200,
            )

        self.authenticate(self.keeper)
        adjustment_response = self.client.post(
            "/api/v1/stock/adjustments/",
            {
                "request_key": "stock-matrix-keeper-adjust",
                "note": "Should not be allowed",
                "lines": [
                    {
                        "product": self.product.id,
                        "counted_quantity": self.product.quantity_on_hand + 1,
                    }
                ],
            },
            format="json",
        )
        self.assert_error(adjustment_response, 403, "permission_denied")

        self.authenticate(self.admin)
        adjustment_response = self.client.post(
            "/api/v1/stock/adjustments/",
            {
                "request_key": "stock-matrix-admin-adjust",
                "note": "Allowed count correction",
                "lines": [
                    {
                        "product": self.product.id,
                        "counted_quantity": self.product.quantity_on_hand + 1,
                    }
                ],
            },
            format="json",
        )
        self.assertEqual(adjustment_response.status_code, 201)

    def test_unauthenticated_stock_access_returns_401_error_shape(self):
        response = self.client.get("/api/v1/stock/documents/")

        self.assert_error(response, 401, "not_authenticated")


class DashboardAndReportPermissionMatrixTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="read-matrix-admin",
            full_name="Read Matrix Admin",
            password="Strong-read-matrix-admin-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="read-matrix-keeper",
            full_name="Read Matrix Keeper",
            password="Strong-read-matrix-keeper-42",
            role=User.Role.STOREKEEPER,
        )
        self.paths = (
            "/api/v1/dashboard/summary/",
            "/api/v1/dashboard/movement/",
            "/api/v1/dashboard/value-by-category/",
            "/api/v1/dashboard/low-stock/",
            "/api/v1/dashboard/open-purchase-orders/",
            "/api/v1/dashboard/recent-activity/",
            "/api/v1/reports/stock-on-hand/",
            "/api/v1/reports/stock-on-hand/export/",
            "/api/v1/reports/low-stock/",
            "/api/v1/reports/low-stock/export/",
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def assert_error(self, response, status_code, code):
        self.assertEqual(response.status_code, status_code)
        self.assertEqual(response.data["code"], code)
        self.assertIn("message", response.data)
        self.assertIn("details", response.data)

    def test_admin_and_storekeeper_can_read_every_dashboard_and_report(self):
        for user in (self.admin, self.keeper):
            self.authenticate(user)
            for path in self.paths:
                with self.subTest(role=user.role, path=path):
                    response = self.client.get(path)
                    self.assertEqual(response.status_code, 200)

    def test_unauthenticated_cannot_read_every_dashboard_and_report(self):
        self.client.credentials()
        for path in self.paths:
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assert_error(
                    response,
                    401,
                    "not_authenticated",
                )


class CompleteRegisteredEndpointPermissionMatrixTests(TestCase):
    MATRIX = {
        ("GET", "health"): "active",
        ("GET", "api-root"): "active",
        ("POST", "auth-login"): "public",
        ("POST", "auth-refresh"): "public",
        ("POST", "auth-logout"): "active",
        ("GET", "auth-me"): "active",
        ("POST", "auth-change-password"): "active",
        ("GET", "user-list"): "admin",
        ("POST", "user-list"): "admin",
        ("GET", "user-detail"): "admin",
        ("PATCH", "user-detail"): "admin",
        ("GET", "category-list"): "active",
        ("POST", "category-list"): "admin",
        ("GET", "category-detail"): "active",
        ("PATCH", "category-detail"): "admin",
        ("GET", "category-image"): "active",
        ("GET", "product-list"): "active",
        ("POST", "product-list"): "admin",
        ("GET", "product-detail"): "active",
        ("PATCH", "product-detail"): "admin",
        ("GET", "product-image"): "active",
        ("GET", "supplier-list"): "active",
        ("POST", "supplier-list"): "admin",
        ("GET", "supplier-detail"): "active",
        ("PATCH", "supplier-detail"): "admin",
        ("GET", "supplier-image"): "active",
        ("GET", "purchase-order-list"): "active",
        ("POST", "purchase-order-list"): "admin",
        ("GET", "purchase-order-detail"): "active",
        ("PATCH", "purchase-order-detail"): "admin",
        ("POST", "purchase-order-mark-ordered-action"): "admin",
        ("POST", "purchase-order-cancel-action"): "admin",
        ("POST", "stock-receipts"): "active",
        ("POST", "stock-issues"): "active",
        ("POST", "stock-adjustments"): "admin",
        ("GET", "stock-document-list"): "active",
        ("GET", "stock-document-detail"): "active",
        ("GET", "stock-transaction-list"): "active",
        ("GET", "product-history"): "active",
        ("GET", "product-serial-list"): "active",
        ("GET", "dashboard-summary"): "active",
        ("GET", "dashboard-movement"): "active",
        ("GET", "dashboard-value-by-category"): "active",
        ("GET", "dashboard-low-stock"): "active",
        ("GET", "dashboard-open-purchase-orders"): "active",
        ("GET", "dashboard-recent-activity"): "active",
        ("GET", "report-stock-on-hand"): "active",
        ("GET", "report-stock-on-hand-export"): "active",
        ("GET", "report-low-stock"): "active",
        ("GET", "report-low-stock-export"): "active",
    }

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="complete-matrix-admin",
            full_name="Complete Matrix Admin",
            password="Strong-complete-matrix-admin-42",
            role=User.Role.ADMIN,
        )
        self.keeper = User.objects.create_user(
            username="complete-matrix-keeper",
            full_name="Complete Matrix Keeper",
            password="Strong-complete-matrix-keeper-42",
            role=User.Role.STOREKEEPER,
        )
        category = Category.objects.create(name="Complete Matrix Category")
        self.product = Product.objects.create(
            sku="COMPLETE-MATRIX-001",
            name="Complete Matrix Product",
            category=category,
            unit_cost="10.00",
            selling_price="20.00",
            reorder_level=1,
        )

    def authenticate(self, user):
        access = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def registered_api_route_names(self):
        names = set()
        stack = [("", get_resolver().url_patterns)]

        while stack:
            prefix, patterns = stack.pop()
            for pattern in patterns:
                if isinstance(pattern, URLResolver):
                    stack.append((prefix + str(pattern.pattern), pattern.url_patterns))
                elif isinstance(pattern, URLPattern) and pattern.name:
                    route = prefix + str(pattern.pattern)
                    if route.startswith("api/v1/"):
                        names.add(pattern.name)

        return names

    def matrix_route_names(self):
        return {route_name for _method, route_name in self.MATRIX}

    def reverse_route(self, route_name):
        detail_routes = {
            "user-detail",
            "category-detail",
            "category-image",
            "product-detail",
            "product-image",
            "supplier-detail",
            "supplier-image",
            "purchase-order-detail",
            "purchase-order-mark-ordered-action",
            "purchase-order-cancel-action",
            "stock-document-detail",
            "product-history",
            "product-serial-list",
        }
        if route_name in detail_routes:
            kwargs = (
                {"product_id": self.product.id}
                if route_name in ("product-history", "product-serial-list")
                else {"pk": 1}
            )
            return reverse(route_name, kwargs=kwargs)
        return reverse(route_name)

    def assert_error(self, response, status_code, code):
        self.assertEqual(response.status_code, status_code)
        self.assertEqual(response.data["code"], code)
        self.assertIn("message", response.data)
        self.assertIn("details", response.data)

    def test_every_registered_api_v1_route_is_in_the_permission_matrix(self):
        missing = sorted(
            self.registered_api_route_names() - self.matrix_route_names()
        )
        self.assertEqual(
            missing,
            [],
            f"Registered endpoints missing from the permission matrix: {missing}",
        )

    def test_every_registered_endpoint_matches_the_three_actor_matrix(self):
        for (method, route_name), required_access in self.MATRIX.items():
            path = self.reverse_route(route_name)

            actor_responses = (
                ("admin", self.admin, "active" if required_access == "public" else required_access),
                ("storekeeper", self.keeper, "active" if required_access == "public" else required_access),
                ("unauthenticated", None, "public"),
            )

            for actor_name, actor, _expected in actor_responses:
                if actor is None:
                    self.client.credentials()
                else:
                    self.authenticate(actor)

                with self.subTest(method=method, route=route_name, actor=actor_name):
                    response = getattr(self.client, method.lower())(
                        path,
                        {},
                        format="json",
                    )

                    if required_access == "public":
                        self.assertNotIn(response.status_code, (401, 403))
                    elif required_access == "active":
                        if actor is None:
                            self.assert_error(response, 401, "not_authenticated")
                        else:
                            self.assertNotIn(response.status_code, (401, 403))
                    elif required_access == "admin":
                        if actor is None:
                            self.assert_error(response, 401, "not_authenticated")
                        elif actor.role != User.Role.ADMIN:
                            self.assert_error(response, 403, "permission_denied")
                        else:
                            self.assertNotIn(response.status_code, (401, 403))
