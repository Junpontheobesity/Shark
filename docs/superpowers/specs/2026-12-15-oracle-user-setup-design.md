# SHARK Oracle User Setup Design

## Intent

Prepare the first SHARK Oracle setup step safely: a SQL Developer script that creates a dedicated application schema user, without connecting to or changing the database from this workspace.

## Scope and constraints

- Create only `backend/scripts/sql/01_create_shark_user.sql` in this implementation stage.
- Do not configure Django's database connection, change `.env.example` or `README.md`, run the SQL, run migrations, or create SHARK tables.
- Do not put database passwords in chat or source. The password must be entered locally when the script is run.
- Do not guess the host, listener port, service name, schema username, tablespaces, quota, or Oracle server version.
- For a multitenant database, create the application user in the intended PDB, not `CDB$ROOT`; fail fast if the script is run from the root container.
- The project virtualenv contains Django 6.1.4. The system interpreter has Django 6.1.3; use the project virtualenv version for the privilege check.

## Approaches

1. **Embed values provided in chat.** Direct and easy to review, but no connection/schema/tablespace values were supplied, and passwords must not be sent in chat.
2. **Prompt for values in SQL Developer at execution time (recommended).** Display available tablespaces, then request the schema name, default and temporary tablespaces, quota, and a hidden local password. This avoids guessed values or committed secrets while leaving the script reviewable. Use a non-default SQL*Plus substitution character so `&` can be used in the password; document the excluded delimiter character. In a multitenant database, the operator must connect to the intended PDB service; explicitly reject `CDB$ROOT`.
3. **Use conventional defaults such as `SHARK`, `USERS`, and `TEMP`.** Rejected because the approved design and request explicitly prohibit guessing environment-specific details.

## Privileges

Use the individual grants documented for Django 6.1 Oracle:

- Schema creation: `CREATE TABLE`, `CREATE SEQUENCE`, `CREATE PROCEDURE`, and `CREATE TRIGGER`. Oracle permits an owner to create an index on a table in their own schema; do not grant `CREATE ANY INDEX`.
- Oracle project-test-suite setup/cleanup: `CREATE USER`, `ALTER USER`, `DROP USER`, `CREATE TABLESPACE`, `DROP TABLESPACE`, and the documented `WITH ADMIN OPTION` variants for `CREATE SESSION`, `CREATE TABLE`, `CREATE SEQUENCE`, `CREATE PROCEDURE`, and `CREATE TRIGGER`.

Do not grant `DBA`. Do not add view or materialized-view grants: Django's documentation reserves those for suites that create such objects, specifically Django's own test suite, not this application's documented needs. Explain every `GRANT` inline. Set a quota only on the chosen default tablespace.

Official framework reference: https://docs.djangoproject.com/en/6.1/ref/databases/#oracle-notes

Oracle index privilege reference: https://docs.oracle.com/en/database/oracle/oracle-database/26/sqlrf/CREATE-INDEX.html

Oracle `ACCEPT ... HIDE` reference for local password entry: https://docs.oracle.com/en/database/oracle/oracle-database/26/sqpug/ACCEPT.html

Oracle `CREATE USER` reference for password and quota syntax: https://docs.oracle.com/en/database/oracle/oracle-database/26/sqlrf/CREATE-USER.html

## Implementation and verification

Create the SQL script only after this design and its implementation prompt are approved. Do not execute it. Review the final script against the cited documentation, ensure it contains no guessed connection/schema/tablespace values or password, and show its complete contents with a manual SQL Developer run guide. Stop after that handoff and wait for confirmation that the user executed it successfully before beginning connection configuration.
