import getpass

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

        User.objects.create_superuser(
            username=username,
            full_name=full_name,
            password=password,
        )
        self.stdout.write(self.style.SUCCESS("Admin user created successfully."))
