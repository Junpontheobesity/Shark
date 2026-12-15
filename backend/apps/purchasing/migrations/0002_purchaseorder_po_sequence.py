from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("purchasing", "0001_initial"),
    ]

    operations = [
        migrations.RunSQL(
            sql=(
                "CREATE SEQUENCE PURCHASING_PO_SEQ "
                "START WITH 1 INCREMENT BY 1"
            ),
            reverse_sql="DROP SEQUENCE PURCHASING_PO_SEQ",
        ),
    ]
