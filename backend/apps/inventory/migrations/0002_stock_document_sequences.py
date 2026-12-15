from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("inventory", "0001_initial"),
    ]

    operations = [
        migrations.RunSQL(
            sql="CREATE SEQUENCE INVENTORY_RECEIPT_SEQ START WITH 1 INCREMENT BY 1",
            reverse_sql="DROP SEQUENCE INVENTORY_RECEIPT_SEQ",
        ),
        migrations.RunSQL(
            sql="CREATE SEQUENCE INVENTORY_ISSUE_SEQ START WITH 1 INCREMENT BY 1",
            reverse_sql="DROP SEQUENCE INVENTORY_ISSUE_SEQ",
        ),
        migrations.RunSQL(
            sql="CREATE SEQUENCE INVENTORY_ADJUSTMENT_SEQ START WITH 1 INCREMENT BY 1",
            reverse_sql="DROP SEQUENCE INVENTORY_ADJUSTMENT_SEQ",
        ),
    ]
