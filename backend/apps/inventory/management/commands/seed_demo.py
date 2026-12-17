from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.inventory.services import issue_stock, receive_stock
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem, Supplier


DEMO_NOTE = "SHARK_DEMO_DATA"


class Command(BaseCommand):
    help = "Seed repeatable demo catalog, purchase orders, and stock data."

    @transaction.atomic
    def handle(self, *args, **options):
        if PurchaseOrder.objects.filter(notes=DEMO_NOTE).exists():
            self.stdout.write(
                self.style.WARNING(
                    "Demo data already exists; no changes were made."
                )
            )
            return

        actor = User.objects.filter(role=User.Role.ADMIN, is_active=True).first()
        if actor is None:
            raise CommandError(
                "Create an active admin first with `python manage.py create_admin`."
            )

        categories = {
            "Networking": "Routers, switches, access points, and networking accessories",
            "Computing": "Laptops, desktops, and computer accessories",
            "Mobile": "Phones, tablets, and mobile accessories",
            "Audio": "Headphones, speakers, microphones, and audio equipment",
        }
        category_rows = {}
        for name, description in categories.items():
            category, _ = Category.objects.update_or_create(
                name=name,
                defaults={"description": description},
            )
            category_rows[name] = category

        suppliers = {
            "MetroTech Supplies": "Metro Manila",
            "Island Components": "Cebu",
            "Digital Hub Wholesale": "Quezon City",
        }
        supplier_rows = {}
        for name, address in suppliers.items():
            supplier, _ = Supplier.objects.update_or_create(
                name=name,
                defaults={
                    "contact_person": "Demo Contact",
                    "phone": "555-0100",
                    "email": f"{name.lower().replace(' ', '-')}@example.invalid",
                    "address": address,
                    "is_active": True,
                },
            )
            supplier_rows[name] = supplier

        product_specs = [
            ("NET-RTR-001", "Gigabit Wireless Router", "Networking", 1800, 2799, 5),
            ("NET-SWT-008", "Managed 8-Port Switch", "Networking", 2200, 3499, 3),
            ("CMP-LTP-015", "14-inch Business Laptop", "Computing", 28000, 34999, 2),
            ("CMP-MON-024", "27-inch IPS Monitor", "Computing", 9000, 12999, 4),
            ("MBL-ACC-010", "USB-C Fast Charger", "Mobile", 350, 799, 12),
            ("AUD-HDP-006", "Wireless Noise-Canceling Headphones", "Audio", 1800, 2999, 6),
        ]
        products = {}
        for sku, name, category_name, unit_cost, selling_price, reorder_level in product_specs:
            product, _ = Product.objects.update_or_create(
                sku=sku,
                defaults={
                    "name": name,
                    "category": category_rows[category_name],
                    "description": "Demo inventory item",
                    "unit_cost": unit_cost,
                    "selling_price": selling_price,
                    "reorder_level": reorder_level,
                    "tracks_serial": 0,
                    "is_active": True,
                },
            )
            products[sku] = product

        received_po = PurchaseOrder.objects.create(
            supplier=supplier_rows["MetroTech Supplies"],
            status=PurchaseOrder.Status.ORDERED,
            notes=DEMO_NOTE,
            created_by=actor,
        )
        router_item = PurchaseOrderItem.objects.create(
            po=received_po,
            product=products["NET-RTR-001"],
            quantity_ordered=10,
            quantity_received=0,
            unit_cost=1800,
        )
        charger_item = PurchaseOrderItem.objects.create(
            po=received_po,
            product=products["MBL-ACC-010"],
            quantity_ordered=20,
            quantity_received=0,
            unit_cost=350,
        )
        receive_stock(
            actor=actor,
            po=received_po,
            request_key="demo-receipt-001",
            lines=[
                {"po_item": router_item, "quantity": 10},
                {"po_item": charger_item, "quantity": 20},
            ],
        )

        partial_po = PurchaseOrder.objects.create(
            supplier=supplier_rows["Island Components"],
            status=PurchaseOrder.Status.ORDERED,
            notes=DEMO_NOTE,
            created_by=actor,
        )
        laptop_item = PurchaseOrderItem.objects.create(
            po=partial_po,
            product=products["CMP-LTP-015"],
            quantity_ordered=4,
            quantity_received=0,
            unit_cost=28000,
        )
        receive_stock(
            actor=actor,
            po=partial_po,
            request_key="demo-receipt-002",
            lines=[{"po_item": laptop_item, "quantity": 2}],
        )

        ordered_po = PurchaseOrder.objects.create(
            supplier=supplier_rows["Island Components"],
            status=PurchaseOrder.Status.ORDERED,
            notes=DEMO_NOTE,
            created_by=actor,
        )
        PurchaseOrderItem.objects.create(
            po=ordered_po,
            product=products["CMP-MON-024"],
            quantity_ordered=5,
            quantity_received=0,
            unit_cost=9000,
        )

        draft_po = PurchaseOrder.objects.create(
            supplier=supplier_rows["Digital Hub Wholesale"],
            status=PurchaseOrder.Status.DRAFT,
            notes=DEMO_NOTE,
            created_by=actor,
        )
        PurchaseOrderItem.objects.create(
            po=draft_po,
            product=products["AUD-HDP-006"],
            quantity_ordered=6,
            quantity_received=0,
            unit_cost=1800,
        )

        cancelled_po = PurchaseOrder.objects.create(
            supplier=supplier_rows["MetroTech Supplies"],
            status=PurchaseOrder.Status.CANCELLED,
            notes=DEMO_NOTE,
            created_by=actor,
        )
        PurchaseOrderItem.objects.create(
            po=cancelled_po,
            product=products["NET-SWT-008"],
            quantity_ordered=3,
            quantity_received=0,
            unit_cost=2200,
        )

        issue_stock(
            actor=actor,
            request_key="demo-issue-001",
            reason_code="DAMAGED_LOST",
            lines=[{"product": products["NET-RTR-001"], "quantity": 1}],
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Demo data seeded: 4 categories, 3 suppliers, 6 products, "
                "5 purchase orders, and initial stock movements."
            )
        )
