from django.db import transaction
from rest_framework.exceptions import ValidationError

from .models import Product


@transaction.atomic
def update_product(*, product: Product, validated_data: dict) -> Product:
    locked = (
        Product.objects.select_for_update()
        .select_related("category")
        .defer("image", "category__image")
        .get(pk=product.pk)
    )
    if (
        "tracks_serial" in validated_data
        and validated_data["tracks_serial"] != locked.tracks_serial
    ):
        if (
            locked.quantity_on_hand > 0
            or locked.stock_transactions.exists()
            or locked.serials.exists()
        ):
            raise ValidationError(
                {
                    "tracks_serial": [
                        "Cannot change serial tracking after stock, serials, or transactions exist."
                    ]
                }
            )

    for attr, value in validated_data.items():
        setattr(locked, attr, value)
    locked.save()
    return locked
