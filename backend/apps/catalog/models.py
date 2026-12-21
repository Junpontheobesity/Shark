from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=100)
    description = models.CharField(max_length=255, blank=True, null=True)
    image = models.BinaryField(blank=True, null=True)
    image_name = models.CharField(max_length=255, blank=True, null=True)
    image_content_type = models.CharField(max_length=100, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["name"],
                name="catalog_category_name_unique",
            ),
        ]

    def __str__(self):
        return self.name


class Product(models.Model):
    sku = models.CharField(max_length=50)
    name = models.CharField(max_length=200)
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="products",
        db_index=True,
    )
    description = models.CharField(max_length=1000, blank=True, null=True)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2)
    selling_price = models.DecimalField(max_digits=12, decimal_places=2)
    reorder_level = models.PositiveIntegerField()
    quantity_on_hand = models.PositiveIntegerField(default=0)
    tracks_serial = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    image = models.BinaryField(blank=True, null=True)
    image_name = models.CharField(max_length=255, blank=True, null=True)
    image_content_type = models.CharField(max_length=100, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["sku"],
                name="catalog_product_sku_unique",
            ),
            models.CheckConstraint(
                condition=models.Q(unit_cost__gte=0),
                name="catalog_product_cost_gte0",
            ),
            models.CheckConstraint(
                condition=models.Q(selling_price__gte=0),
                name="catalog_product_price_gte0",
            ),
            models.CheckConstraint(
                condition=models.Q(reorder_level__gte=0),
                name="catalog_product_reorder_gte0",
            ),
            models.CheckConstraint(
                condition=models.Q(quantity_on_hand__gte=0),
                name="catalog_product_qty_gte0",
            ),
            models.CheckConstraint(
                condition=models.Q(tracks_serial__in=(0, 1)),
                name="catalog_product_serial_0_1",
            ),
        ]
        indexes = [
            models.Index(fields=["name"], name="catalog_product_name_idx"),
            models.Index(fields=["is_active"], name="catalog_product_active_idx"),
        ]

    def save(self, *args, **kwargs):
        if self.sku is not None:
            self.sku = self.sku.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.sku} - {self.name}"
