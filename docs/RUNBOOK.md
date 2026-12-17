# SHARK Oracle Backup and Restore Runbook

## Scope

This runbook covers Oracle Data Pump schema backup and restore for SHARK. It is a local recovery procedure for an Oracle PDB on the developer machine.

The application account must not run DBA-level setup. A privileged DBA operator performs the SQL script in SQL Developer.

## Prerequisites

- Oracle Database is running in the intended PDB.
- SQL Developer is connected to the intended PDB, never `CDB$ROOT`.
- `expdp` and `impdp` are available in `PATH`.
- The `SHARK_BACKUPS` directory exists on the database server.
- The dump path is an existing Windows directory and is visible to the Oracle database host.
- Application writes are stopped before restore.
- Backups are copied to another machine or drive. The local Oracle data files are not a backup.

## 1. Create the Data Pump directory

In SQL Developer:

1. Connect to the intended PDB using a DBA or appropriately privileged account.
2. Open `backend/scripts/sql/02_backup_directory.sql`.
3. Review the database-server directory path and SHARK schema name.
4. Run the script with **Run Script** (`F5`).
5. Enter the existing Windows directory path, for example:

   `C:\Oracle\backups\SHARK`

6. Enter the SHARK schema name, for example `SHARK`.
7. Confirm the script reports `SHARK_BACKUPS` and `READ, WRITE` for the SHARK schema.

The script does not run expdp or impdp and does not contain a password.

## 2. Backup

Run this command from the repository root in Windows Command Prompt:

```cmd
backend\scripts\backup_shark.cmd SCHEMA=SHARK USER=SHARK CONNECT=localhost:1521/FREEPDB1 DIRECTORY=SHARK_BACKUPS DUMP_PATH=C:\Oracle\backups\SHARK
```

Replace the connect string and dump path with the intended PDB and server directory.

The script:

- prompts securely for the Oracle password
- creates one timestamped `.dmp` file and matching `.log` file
- exports only the SHARK schema
- keeps the newest 7 successful dump sets
- removes older `.dmp` and matching `.log` files only after the new dump is verified

Do not put the password in the command or a batch file.

After a backup, verify in SQL Developer:

```sql
SELECT directory_name, directory_path
FROM dba_directories
WHERE directory_name = 'SHARK_BACKUPS';

SELECT owner, object_type, COUNT(*) AS object_count
FROM dba_objects
WHERE owner = 'SHARK'
GROUP BY owner, object_type
ORDER BY object_type;
```

Then inspect the timestamped log file in the dump directory.

## 3. Restore

Restore is destructive. Before starting:

1. Stop Django and the frontend.
2. Stop scheduled jobs or any process that writes to Oracle.
3. Create a fresh backup of the current schema.
4. Confirm the dump file belongs to the intended PDB and SHARK schema.
5. Confirm the restore target schema and dump file in writing.

Run the restore from the repository root in Windows Command Prompt:

```cmd
backend\scripts\restore_shark.cmd DUMPFILE=SHARK_20261217_120000.dmp SCHEMA=SHARK SOURCE_SCHEMA=SHARK USER=SHARK CONNECT=localhost:1521/FREEPDB1 DIRECTORY=SHARK_BACKUPS DUMP_PATH=C:\Oracle\backups\SHARK --confirm
```

Replace the values with the tested dump and intended PDB. The script prompts securely for the Oracle password.

The command uses `impdp`, `SCHEMAS=SHARK`, and `TABLE_EXISTS_ACTION=REPLACE`. If `SOURCE_SCHEMA` differs from `SCHEMA`, the script adds `REMAP_SCHEMA=SOURCE_SCHEMA:SCHEMA`.

The script exits with an error and does not restart application writes if `impdp` fails. Read the restore log and verify the target schema before retrying.

## 4. Restore verification

After `impdp` reports success, run in SQL Developer while application writes remain stopped:

```sql
SELECT table_name
FROM dba_tables
WHERE owner = 'SHARK'
ORDER BY table_name;

SELECT COUNT(*) AS category_count
FROM SHARK.categories;

SELECT COUNT(*) AS product_count
FROM SHARK.products;

SELECT COUNT(*) AS stock_transaction_count
FROM SHARK.stock_transactions;
```

Run the Django integrity command only after migrations and application configuration are confirmed:

```cmd
cd backend
python manage.py verify_stock
```

Restart Django and the frontend only after the object and row checks match expectations.

## 5. Failed restore recovery

- Leave Django and the frontend stopped.
- Read the restore log named `restore_<dump-base>.log`.
- Do not repeat the restore until the target PDB and target schema are confirmed.
- Restore from the latest known-good dump using the same explicit confirmation procedure.
- If the original schema was damaged and no dump can be imported, restore from the off-machine copy or escalate to a DBA.
- Record the failure and recovery result in the **Test records** section below.

## Test records

### First backup test

Status: **Pending - run after `02_backup_directory.sql` succeeds**

- Executed by:
- Date and UTC time:
- PDB:
- SHARK schema:
- Dump file:
- Log file:
- `expdp` exit code:
- Verification result:
- Off-machine copy location:

### First restore test

Status: **Pending - run after a backup and approved destructive test window**

- Executed by:
- Date and UTC time:
- PDB:
- Source schema:
- Target schema:
- Dump file:
- Restore log:
- `impdp` exit code:
- Verification result:
- Application restart result:
