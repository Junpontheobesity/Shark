from django.db import transaction
from django.db.models import F, Q
from rest_framework.exceptions import ValidationError

from .models import Product


LOW_STOCK_Q = Q(
    is_active=True,
    quantity_on_hand__gt=0,
    quantity_on_hand__lte=F("reorder_level"),
)
OUT_OF_STOCK_Q = Q(is_active=True, quantity_on_hand=0)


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
