from django.core.management.base import BaseCommand, CommandError

from apps.inventory.services import verify_stock_cache


class Command(BaseCommand):
    help = "Verify product on-hand caches against stock ledger sums."

    def add_arguments(self, parser):
        parser.add_argument(
            "--repair",
            action="store_true",
            help="Rebuild mismatched product caches from ledger sums.",
        )

    def handle(self, *args, **options):
        repair = options["repair"]
        records = verify_stock_cache(repair=repair)

        if repair:
            unrepaired = []
            for record in records:
                if record["repaired"]:
                    self.stdout.write(
                        f"REPAIRED PRODUCT {record['sku']} (id={record['id']}): "
                        f"cached={record['cached']}, ledger={record['ledger']}"
                    )
                else:
                    unrepaired.append(record)
                    self.stdout.write(
                        f"SERIAL MISMATCH PRODUCT {record['sku']} (id={record['id']}): "
                        f"cached={record['cached']}, ledger={record['ledger']}, "
                        f"serial_count={record['serial_count']}"
                    )
            if unrepaired:
                raise CommandError(
                    f"Stock verification failed: {len(unrepaired)} "
                    f"unrepaired mismatch(es) remain."
                )
            if records:
                self.stdout.write(
                    self.style.SUCCESS(
                        f"Stock verification complete: {len(records)} "
                        f"mismatch(es) repaired."
                    )
                )
            else:
                self.stdout.write(
                    self.style.SUCCESS(
                        "Stock verification complete: no mismatches found."
                    )
                )
            return

        for record in records:
            if "serial_count" in record:
                self.stdout.write(
                    f"PRODUCT {record['sku']} (id={record['id']}): "
                    f"cached={record['cached']}, ledger={record['ledger']}, "
                    f"serial_count={record['serial_count']}"
                )
            else:
                self.stdout.write(
                    f"PRODUCT {record['sku']} (id={record['id']}): "
                    f"cached={record['cached']}, ledger={record['ledger']}"
                )
        if records:
            raise CommandError(
                f"Stock verification failed: {len(records)} mismatch(es) found."
            )
        self.stdout.write(
            self.style.SUCCESS(
                "Stock verification complete: no mismatches found."
            )
        )
