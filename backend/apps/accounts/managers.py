from django.contrib.auth.base_user import BaseUserManager


class UserManager(BaseUserManager):
    def create_user(
        self,
        username,
        full_name,
        password=None,
        email=None,
        role="STOREKEEPER",
        **extra_fields,
    ):
        if not username:
            raise ValueError("The username is required.")
        if not full_name:
            raise ValueError("The full name is required.")

        email = self.normalize_email(email) if email else None
        username = self.model.normalize_username(username)
        user = self.model(
            username=username,
            full_name=full_name,
            email=email,
            role=role,
            **extra_fields,
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(
        self,
        username,
        full_name,
        password,
        email=None,
        **extra_fields,
    ):
        extra_fields.setdefault("is_active", True)
        role = extra_fields.pop("role", "ADMIN")
        if role != "ADMIN":
            raise ValueError("Superusers must have the ADMIN role.")
        return self.create_user(
            username=username,
            full_name=full_name,
            password=password,
            email=email,
            role="ADMIN",
            **extra_fields,
        )
