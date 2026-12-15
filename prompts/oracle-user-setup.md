# Section 1B: Oracle schema-user script

## Goal

Create a safe, reviewable Oracle SQL Developer script for the dedicated SHARK application schema user. This implementation stops after the SQL script is ready for the developer to review and execute manually.

## Skills and design docs read

- Repository instructions: `AGENTS.md`
- Approved project design: `docs/DESIGN.md`, especially Section 1 Environment and Section 4 Database design conventions
- Project-specific skill inventory: `.agents/skills/` is absent in this workspace; no project-local skills were available.
- Supporting skills used: `using-superpowers`, `brainstorming`, and `source-driven-development`
- Django 6.1 Oracle documentation: https://docs.djangoproject.com/en/6.1/ref/databases/#oracle-notes
- Oracle index privilege documentation: https://docs.oracle.com/en/database/oracle/oracle-database/26/sqlrf/CREATE-INDEX.html
- Oracle `GRANT` syntax documentation: https://docs.oracle.com/en/database/oracle/oracle-database/26/sqlrf/GRANT.html
- Oracle SQL*Plus `ACCEPT` reference for hidden local password entry: https://docs.oracle.com/en/database/oracle/oracle-database/26/sqpug/ACCEPT.html
- Oracle `CREATE USER` reference for password and quota syntax: https://docs.oracle.com/en/database/oracle/oracle-database/26/sqlrf/CREATE-USER.html

## Existing code and environment inspected

- Django settings in `backend/config/settings/base.py` and `dev.py`; no `DATABASES` setting or existing Oracle connection configuration.
- `backend/requirements/base.txt`, `backend/requirements/dev.txt`, `backend/manage.py`, `.env.example`, `.gitignore`, `README.md`, and `prompts/project-skeleton.md`.
- The project virtualenv reports Django 6.1.4 and python-oracledb 26.2.0. The system interpreter reports Django 6.1.3.
- Oracle FREE-related Windows services and a local Oracle installation are present. The user reports their SQL Developer connection is `CDB$ROOT`; the actual PDB service, server version, schema metadata, tablespaces, and quota remain unverified.
- `.env.example` has sample host/port values, which are not confirmed and must not be used as facts.

## Decisions and assumptions

- Use a SQL Developer script that prompts for values at execution time rather than embedding guessed values. Display available tablespaces so the operator can choose values from the actual database environment.
- Prompt for the schema username, default and temporary tablespaces, and storage quota. Prompt for the password locally with input hidden. Never request or print a password in chat or commit one. Use a non-default SQL*Plus substitution character so `&` can be used in passwords; the password cannot contain the delimiter `~` or a double quote.
- Host and port do not affect the DDL, but the service must select the intended PDB in a multitenant database. Do not guess it. Leave connection settings for the later configuration stage.
- Refuse to create an application user when the session container is `CDB$ROOT`; do not use `_ORACLE_SCRIPT`.
- Use only the privileges documented for the installed project Django version. Do not grant `DBA`.
- Grant the documented project test-suite privileges, including admin options required for Django's Oracle test-user setup and cleanup. Do not add `CREATE VIEW` or `CREATE MATERIALIZED VIEW`: Django 6.1 documents these for test suites that need them, particularly Django's own test suite.
- Do not execute SQL or perform DBA operations.

## Files likely to change

- `backend/scripts/sql/01_create_shark_user.sql`
- This prompt file and its short design record at `docs/superpowers/specs/2026-12-15-oracle-user-setup-design.md`

No application settings, `.env.example`, README, models, migrations, or database design files are in scope for this stage.

## Implementation requirements

- Create the dedicated application user, assigning the chosen existing default and temporary tablespaces and a quota limited to the chosen default tablespace.
- Before prompting for values or issuing DDL, check `SYS_CONTEXT('USERENV', 'CON_NAME')` and stop with a clear error if it is `CDB$ROOT`.
- Include individual grants for schema creation: `CREATE TABLE`, `CREATE SEQUENCE`, `CREATE PROCEDURE`, and `CREATE TRIGGER`.
- Do not grant a separate index system privilege. Oracle documents that an owner may create an index on a table in their own schema; do not grant the broader `CREATE ANY INDEX`.
- Include the Django 6.1 Oracle test-suite privileges exactly as documented: `CREATE USER`, `ALTER USER`, `DROP USER`, `CREATE TABLESPACE`, `DROP TABLESPACE`, plus `CREATE SESSION`, `CREATE TABLE`, `CREATE SEQUENCE`, `CREATE PROCEDURE`, and `CREATE TRIGGER` with `ADMIN OPTION`.
- Add an explanatory comment to every `GRANT`.
- Do not use `DBA`, guess environment values, create SHARK tables, or execute the script.
- Show the complete script after it is created. Identify that an administrator account authorized to inspect available tablespaces, create users, and grant the listed privileges must run it, not the SHARK application account.
- Stop and wait for confirmation that the script was executed successfully before implementing any connection setup.

## Business rules that apply

- Oracle remains the source of truth.
- Do not invent or alter application tables, columns, models, or migrations.
- No stock, purchasing, catalog, authentication, API, or frontend behavior is part of this setup step.

## Security requirements

- Never place Oracle or Django credentials in source or chat.
- The schema password must be entered by the operator locally and hidden from terminal/script output. It must not include the script's SQL*Plus substitution delimiter `~` or a double quote.
- Do not print or log secret values.
- The application must use a dedicated non-DBA schema user. Only test-runner-specific database administration privileges may be included, as documented by Django.
- `.env` remains ignored; do not modify environment configuration in this stage.

## Acceptance criteria

- `backend/scripts/sql/01_create_shark_user.sql` exists and is complete for review and manual execution in SQL Developer.
- The script does not assume host, port, service, schema, tablespace, quota, or Oracle server version.
- Password input is local and hidden.
- Every `GRANT` has an explanatory comment and the privilege list matches Django 6.1's official Oracle notes.
- No DBA grant, database connection, migration, table creation, application configuration, or unrelated feature is added.
- The final response includes the full SQL, privilege-group explanation, required execution account, unresolved environment details, and manual steps.
- Stop before connection configuration until the user confirms successful manual execution.

## Checks to run

- Confirm the project virtualenv Django version with `.\.venv\Scripts\python.exe -m django --version`.
- Compare every grant against the cited Django 6.1 documentation.
- Inspect the script for hard-coded secrets or guessed environment values.
- Do not run the script or connect to Oracle.

## Exact manual test steps

1. Open SQL Developer and connect to the intended PDB as an account authorized to inspect `DBA_TABLESPACES`, create users, and grant the listed system privileges. Do not use a connection to `CDB$ROOT`.
2. Open `backend/scripts/sql/01_create_shark_user.sql` and use **Run Script (F5)**.
3. Review the displayed tablespace list; enter the intended SHARK schema name, existing data and temporary tablespaces, and an approved quota.
4. Enter the schema password only at the hidden local prompt. Do not include a tilde (`~`) or double quote in the password; do not paste it into chat or save it in the script.
5. Review Script Output for successful user creation and grants; report any Oracle error without sharing credentials.
6. Do not run migrations or configure the Django connection as part of this manual test.
