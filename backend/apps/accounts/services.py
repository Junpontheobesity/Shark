from django.db import transaction
from django.db.models import Q
from rest_framework.exceptions import ValidationError

from .models import User


@transaction.atomic
def update_user(*, target: User, actor: User, validated_data: dict) -> User:
    locked_users = list(
        User.objects.select_for_update()
        .filter(
            Q(id=target.id)
            | Q(role=User.Role.ADMIN, is_active=True)
        )
        .order_by("id")
    )
    locked_target = next(user for user in locked_users if user.id == target.id)

    active_admin_count = sum(
        user.role == User.Role.ADMIN and user.is_active
        for user in locked_users
    )
    new_role = validated_data.get("role", locked_target.role)
    new_is_active = validated_data.get("is_active", locked_target.is_active)

    if target.id == actor.id and new_is_active is False:
        raise ValidationError({"is_active": ["An admin cannot deactivate themselves."]})

    if (
        target.id == actor.id
        and locked_target.role == User.Role.ADMIN
        and new_role == User.Role.STOREKEEPER
    ):
        raise ValidationError({"role": ["An admin cannot demote themselves."]})

    removing_admin = (
        locked_target.role == User.Role.ADMIN
        and locked_target.is_active
        and (
            new_role != User.Role.ADMIN
            or new_is_active is False
        )
    )
    if removing_admin and active_admin_count <= 1:
        raise ValidationError(
            {"detail": ["The last remaining active admin cannot be changed."]}
        )

    update_fields = []
    for field, value in validated_data.items():
        setattr(locked_target, field, value)
        update_fields.append(field)

    if update_fields:
        locked_target.save(update_fields=update_fields)

    return locked_target
