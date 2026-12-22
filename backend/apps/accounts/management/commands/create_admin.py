import getpass

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.management.base import BaseCommand, CommandError

from apps.accounts.models import User


class Command(BaseCommand):
    help = "Create the first active SHARK admin user."

    def handle(self, *args, **options):
        username = input("Username: ").strip()
        full_name = input("Full name: ").strip()
        password = getpass.getpass("Password: ")
        password_confirmation = getpass.getpass("Password confirmation: ")

        if not username:
            raise CommandError("Username is required.")
        if not full_name:
            raise CommandError("Full name is required.")
        if not password:
            raise CommandError("Password is required.")
        if password != password_confirmation:
            raise CommandError("Passwords do not match.")
        if User.objects.filter(username=username).exists():
            raise CommandError("A user with that username already exists.")

        candidate = User(
            username=username,
            full_name=full_name,
            role=User.Role.ADMIN,
        )
        try:
            validate_password(password, user=candidate)
        except DjangoValidationError as exc:
            raise CommandError(" ".join(exc.messages)) from exc

        User.objects.create_superuser(
            username=username,
            full_name=full_name,
            password=password,
        )
        self.stdout.write(self.style.SUCCESS("Admin user created successfully."))
