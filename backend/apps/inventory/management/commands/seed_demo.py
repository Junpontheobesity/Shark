from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.inventory.models import ProductSerial, StockDocument
from apps.inventory.services import adjust_stock, issue_stock, receive_stock
from apps.purchasing.models import PurchaseOrder, PurchaseOrderItem, Supplier


DEMO_NOTE = "SHARK_DEMO_DATA"
SERIAL_DEMO_NOTE = "SHARK_DEMO_DATA_SERIAL"


class Command(BaseCommand):
    help = "Seed repeatable demo catalog, purchase orders, serials, and stock movements."

    @transaction.atomic
    def handle(self, *args, **options):
        base_seeded = PurchaseOrder.objects.filter(notes=DEMO_NOTE).exists()
        serial_seeded = PurchaseOrder.objects.filter(notes=SERIAL_DEMO_NOTE).exists()
        adjustments_seeded = (
            StockDocument.objects.filter(
                request_key__in=(
                    "demo-adjust-001",
                    "demo-adjust-002",
                    "demo-adjust-serial-001",
                )
            ).count()
            == 3
        )

        if base_seeded and serial_seeded and adjustments_seeded:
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
            "Computing": "Laptops, desktops, storage, and computer accessories",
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
            ("NET-RTR-001", "Gigabit Wireless Router", "Networking", 1800, 2799, 5, 0),
            ("NET-SWT-008", "Managed 8-Port Switch", "Networking", 2200, 3499, 3, 0),
            ("CMP-LTP-015", "14-inch Business Laptop", "Computing", 28000, 34999, 2, 0),
            ("CMP-MON-024", "27-inch IPS Monitor", "Computing", 9000, 12999, 4, 0),
            ("MBL-ACC-010", "USB-C Fast Charger", "Mobile", 350, 799, 12, 0),
            ("AUD-HDP-006", "Wireless Noise-Canceling Headphones", "Audio", 1800, 2999, 6, 0),
            ("MBL-PHN-128", "Flagship 5G Smartphone 128GB", "Mobile", 24000, 32999, 3, 1),
            ("CMP-SSD-002", "2TB NVMe Gen4 SSD", "Computing", 6200, 8999, 4, 1),
        ]
        products = {}
        for (
            sku,
            name,
            category_name,
            unit_cost,
            selling_price,
            reorder_level,
            tracks_serial,
        ) in product_specs:
            product, _ = Product.objects.get_or_create(
                sku=sku,
                defaults={
                    "name": name,
                    "category": category_rows[category_name],
                    "description": "Demo inventory item",
                    "unit_cost": unit_cost,
                    "selling_price": selling_price,
                    "reorder_level": reorder_level,
                    "tracks_serial": tracks_serial,
                    "is_active": True,
                },
            )
            products[sku] = product

        if not base_seeded:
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

        if not serial_seeded:
            serial_po = PurchaseOrder.objects.create(
                supplier=supplier_rows["Digital Hub Wholesale"],
                status=PurchaseOrder.Status.ORDERED,
                notes=SERIAL_DEMO_NOTE,
                created_by=actor,
            )
            phone_item = PurchaseOrderItem.objects.create(
                po=serial_po,
                product=products["MBL-PHN-128"],
                quantity_ordered=4,
                quantity_received=0,
                unit_cost=24000,
            )
            ssd_item = PurchaseOrderItem.objects.create(
                po=serial_po,
                product=products["CMP-SSD-002"],
                quantity_ordered=3,
                quantity_received=0,
                unit_cost=6200,
            )
            phone_serials = [f"DEMO-PHN128-{idx:04d}" for idx in range(1, 5)]
            ssd_serials = [f"DEMO-SSD2TB-{idx:04d}" for idx in range(1, 4)]
            receive_stock(
                actor=actor,
                po=serial_po,
                request_key="demo-receipt-serial-001",
                lines=[
                    {
                        "po_item": phone_item,
                        "quantity": 4,
                        "serials": phone_serials,
                    },
                    {
                        "po_item": ssd_item,
                        "quantity": 3,
                        "serials": ssd_serials,
                    },
                ],
            )
            issue_stock(
                actor=actor,
                request_key="demo-issue-serial-001",
                reason_code="SALE",
                lines=[
                    {
                        "product": products["MBL-PHN-128"],
                        "quantity": 1,
                        "serials": ["DEMO-PHN128-0001"],
                    }
                ],
            )

        if not StockDocument.objects.filter(request_key="demo-adjust-001").exists():
            switch = Product.objects.get(pk=products["NET-SWT-008"].pk)
            if not switch.tracks_serial:
                adjust_stock(
                    actor=actor,
                    request_key="demo-adjust-001",
                    note="Cycle count: found 2 unrecorded switches in rack B",
                    lines=[
                        {
                            "product": switch,
                            "counted_quantity": switch.quantity_on_hand + 2,
                        }
                    ],
                )

        if not StockDocument.objects.filter(request_key="demo-adjust-002").exists():
            charger = Product.objects.get(pk=products["MBL-ACC-010"].pk)
            if not charger.tracks_serial:
                target_qty = (
                    charger.quantity_on_hand - 1
                    if charger.quantity_on_hand >= 1
                    else charger.quantity_on_hand + 1
                )
                adjust_stock(
                    actor=actor,
                    request_key="demo-adjust-002",
                    note="Cycle count: charger bin variance reconciliation",
                    lines=[
                        {
                            "product": charger,
                            "counted_quantity": target_qty,
                        }
                    ],
                )

        if not StockDocument.objects.filter(
            request_key="demo-adjust-serial-001"
        ).exists():
            ssd = Product.objects.get(pk=products["CMP-SSD-002"].pk)
            if (
                ssd.tracks_serial
                and ssd.quantity_on_hand >= 1
                and ProductSerial.objects.filter(
                    product=ssd,
                    serial_number="DEMO-SSD2TB-0003",
                    status=ProductSerial.Status.IN_STOCK,
                ).exists()
            ):
                adjust_stock(
                    actor=actor,
                    request_key="demo-adjust-serial-001",
                    note="Cycle count: 1 serialized SSD missing during audit",
                    lines=[
                        {
                            "product": ssd,
                            "counted_quantity": ssd.quantity_on_hand - 1,
                            "serials": ["DEMO-SSD2TB-0003"],
                        }
                    ],
                )

        self.stdout.write(
            self.style.SUCCESS(
                "Demo data seeded: 4 categories, 3 suppliers, 8 products "
                "(including 2 serialized), purchase orders, serials, and adjustments."
            )
        )
