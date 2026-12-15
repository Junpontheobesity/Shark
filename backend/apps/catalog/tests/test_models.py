from django.db import IntegrityError, transaction
from django.db.models.deletion import ProtectedError
from django.test import TestCase

from apps.catalog.models import Category, Product


class CatalogModelTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(
            name="Phones",
            description="Mobile devices",
        )

    def create_product(self, **overrides):
        values = {
            "sku": "TEST-001",
            "name": "Test Phone",
            "category": self.category,
            "unit_cost": "299.00",
            "selling_price": "399.00",
            "reorder_level": 5,
        }
        values.update(overrides)
        return Product.objects.create(**values)

    def test_negative_cost_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_product(unit_cost="-1.00")

    def test_negative_quantity_on_hand_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_product(quantity_on_hand=-1)

    def test_duplicate_sku_rejected(self):
        self.create_product(sku=" duplicate-sku ")

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_product(sku=" DUPLICATE-SKU ")

    def test_sku_normalization(self):
        product = self.create_product(sku="  abc-123  ")

        self.assertEqual(product.sku, "ABC-123")
        product.refresh_from_db()
        self.assertEqual(product.sku, "ABC-123")

    def test_deleting_category_with_products_is_blocked(self):
        self.create_product()

        with self.assertRaises(ProtectedError):
            self.category.delete()
