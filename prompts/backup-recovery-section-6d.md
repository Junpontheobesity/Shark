# SHARK Backup and Recovery - Section 6D

## Goal

Prepare an operator-safe Oracle Data Pump backup and restore workflow for the SHARK schema. Create a DBA-run SQL script for the DIRECTORY object and grants, Windows backup and restore scripts, and a runbook with exact commands.

The implementation must stop before any DBA-level SQL or backup/restore execution. The developer will review and run the SQL in SQL Developer, then the coding agent will help run one backup and one restore and record the tested result in the runbook.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`
- Section 8 backup and recovery requirements
- Section 1 environment requirement: no Docker and no application-level DBA execution

## Existing code inspected

- `backend/scripts/sql/01_create_shark_user.sql`
- `backend/scripts/` and `backend/scripts/sql/`
- `docs/DESIGN.md`

## Decisions and assumptions

- Oracle is local to the developer machine and the database server can be the same Windows host.
- Use Oracle Data Pump `expdp` and `impdp` from the Oracle Client or database `bin` directory.
- Use a Windows batch script for direct command-line use on the current environment.
- The Data Pump DIRECTORY object will be named `SHARK_BACKUPS` and will point to an existing Windows directory, for example `C:\Oracle\backups\SHARK`.
- The SHARK schema name is configurable in scripts. The runbook will avoid embedding credentials and will use Oracle Wallet or a prompted password for any interactive command. Do not place credentials in committed files.
- Backup retention means keep the newest 7 dump sets, including the `.dmp` and matching `.log` files. Older dump sets must be deleted only after a successful current export.
- Restore is destructive to the target schema and must require an explicit confirmation argument or prompt. The default procedure will use `impdp` with `TABLE_EXISTS_ACTION=REPLACE` for a restore test only after the operator confirms the target schema and dump file.
- The restore script must preserve the Data Pump log and print exact command output.

## Files likely to change

- `backend/scripts/sql/02_backup_directory.sql`
- `backend/scripts/backup_shark.cmd`
- `backend/scripts/restore_shark.cmd`
- `docs/RUNBOOK.md`

## Implementation requirements

### SQL script

Create `02_backup_directory.sql` for execution by a DBA or appropriately privileged account in SQL Developer.

The script must:

- refuse to run in `CDB$ROOT`; require the intended PDB
- use `SET VERIFY OFF`, `WHENEVER SQLERROR EXIT SQL.SQLCODE`
- define an Oracle DIRECTORY object `SHARK_BACKUPS`
- prompt for the existing Windows server directory path
- create or replace the DIRECTORY object
- grant `READ` and `WRITE` on `SHARK_BACKUPS` to the SHARK schema
- list `directory_name`, `directory_path`, and privileges after creation
- contain no passwords
- include comments identifying the account and PDB requirement

Do not execute this script.

### Backup script

Create `backend/scripts/backup_shark.cmd`.

The script must:

- accept optional arguments for schema name, Oracle connect string, Oracle username, dump directory, and credential source
- default to the repository-approved names where appropriate:
  - DIRECTORY: `SHARK_BACKUPS`
  - dump prefix: `SHARK_<UTC timestamp>`
- run `expdp` for the full SHARK schema with `SCHEMAS=<schema>`
- use a unique dump file and log file for each run
- use `CONTENT=ALL`
- include a service/connection string that does not hard-code credentials
- fail with a non-zero exit code if `expdp` fails
- keep only the newest 7 dump sets
- delete older matching `.dmp`, `.log`, and optional `.dmp.gz`/`.log.gz` files only after confirming the new dump was created successfully
- print the dump file, log file, export status, and retained file count
- leave no credentials or password arguments in command history or committed files

### Restore procedure

Create `backend/scripts/restore_shark.cmd`.

The script must:

- require a dump file and target schema as explicit arguments
- require an explicit `--confirm` argument before starting
- validate that the dump file exists
- validate that a matching Data Pump log target directory can be written
- run `impdp` against the target PDB with `SCHEMAS=<target_schema>`
- use `TABLE_EXISTS_ACTION=REPLACE`
- print the import log and exit status
- warn that the procedure replaces existing objects and data
- never default to `SYS`, `SYSTEM`, or another DBA account
- leave credentials out of committed files

### Runbook

Update or create `docs/RUNBOOK.md` with:

- prerequisites and Oracle PDB/DIRECTORY requirements
- review and execution steps for `02_backup_directory.sql`
- Windows exact command examples for:
  - one backup
  - listing backups
  - one restore
- confirmation steps and SQL Developer verification queries
- the retention behavior
- safety instructions for credentials and the target PDB
- rollback/recovery guidance if a restore fails
- placeholders for the first executed backup and restore result until the user has run the SQL and provided output

The first backup and restore are not to be run by the agent until the user reports that the SQL script has been executed. After approval and user confirmation, record actual dump/log names and command results in the runbook.

## Business rules

- Oracle is the source of truth.
- Backups cover the SHARK schema and its app data.
- The stock ledger and immutable stock documents must be included in the export.
- A backup is a recovery aid, not an application feature.
- Do not add sales, migration history for app entities, or any unrelated database objects.
- Keep the existing schema/table/column definitions unchanged.

## Security requirements

- No secrets in SQL, scripts, runbook, logs, or git.
- Do not run or grant broad access to `SYS`, `SYSTEM`, `PUBLIC`, or CDB$ROOT.
- Grant `READ`/`WRITE` only on `SHARK_BACKUPS` to the least-privileged SHARK schema required for Data Pump.
- Every restore command must require operator confirmation and an explicit target schema/PDB.
- Do not print passwords or credential-bearing URLs.

## Acceptance criteria

- SQL script is syntactically plausible and follows the existing SQL Developer script style.
- Data Pump backup and restore commands use schema-level Data Pump, not broad database exports.
- Backup script creates a timestamped dump and log pair.
- Backup script retains exactly the newest 7 successful dump sets.
- Restore script refuses to run without explicit confirmation.
- Runbook gives exact Windows commands and SQL Developer verification steps.
- No database-level operation is executed by the coding agent.
- No credentials or secrets are added to files.

## Checks

- File and script syntax inspection.
- `python manage.py check` only if repository-backed validation is available and the implementation affects no Django runtime.
- Confirm no model or migration change.
- After user approval and SQL execution, run a local backup only when credentials and PDB details are available.
- After an independent restore target or approved test restore is available, run and record one restore.

## Exact manual test steps

1. In SQL Developer, connect to the intended PDB as an administrator.
2. Review `02_backup_directory.sql`; confirm the directory path exists on the database server.
3. Run the script and verify the DIRECTORY object and SHARK grants.
4. From Windows Command Prompt, create one backup using the exact command in `docs/RUNBOOK.md`.
5. Verify the `.dmp` and `.log` files exist and inspect the expdp success status.
6. For restore testing, stop application writes and back up the current state first.
7. Run the restore command with `--confirm` and an approved test dump.
8. In SQL Developer, verify expected SHARK objects and rows in the target schema.
9. Record the dump name, restore status, timestamp, and verifier in `docs/RUNBOOK.md`.
