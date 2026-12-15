# SHARK Oracle User Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a SQL Developer script that creates the dedicated SHARK Oracle schema user with only Django 6.1-documented application and project-test-runner grants.

**Architecture:** Keep this setup outside Django. The script displays actual available tablespaces, prompts at execution time for the values and local hidden password, then issues `CREATE USER` and individual documented grants. It is not executed by the implementation agent.

**Tech Stack:** Oracle SQL*Plus-compatible script, SQL Developer, Django 6.1.4.

**Spec:** `docs/superpowers/specs/2026-12-15-oracle-user-setup-design.md`

## Global Constraints

- Do not guess Oracle host, port, service name, schema username, tablespaces, quota, or server version.
- In a multitenant database, create SHARK only in the intended PDB; the script must abort in `CDB$ROOT`.
- Do not request or commit a password; enter it locally with hidden input only.
- Do not execute SQL, connect to Oracle, run migrations, or configure Django's database in this stage.
- Do not grant `DBA`, create SHARK tables, models, or migrations.
- Use Django 6.1's official Oracle privilege documentation, not another Django version's list.
- Keep `.env` ignored; do not edit `.env.example` or `README.md` until after user confirmation of successful script execution.

## Review Focus

- Password echo or inclusion in script output/source: use SQL*Plus `ACCEPT ... HIDE`, with echo and substitution verification disabled; use `~` instead of `&` as the substitution character so ordinary ampersands work in passwords.
- Missing/incorrect tablespaces: display actual tablespaces and require explicit operator input; never supply a guessed default.
- Overbroad grants: grant no `DBA` or `CREATE ANY INDEX`; index creation in own schema requires ownership of the table, not a separate index privilege.
- Oracle test-runner delegation: include the precise Django 6.1 test setup/cleanup grants, including only the documented `ADMIN OPTION` variants.
- Boundary of scope: verify no application connection config, README edits, migration, database connection, or SQL execution.

---

### Task 1: Create the Oracle schema-user SQL script

**Files:**
- Create: `backend/scripts/sql/01_create_shark_user.sql`

**Interfaces:**
- Consumes: values supplied locally in SQL Developer when the script is run.
- Produces: a dedicated application user with a chosen existing default and temporary tablespace and quota; the Django 6.1 project test runner's documented privileges.

- [ ] Display the actual available tablespaces and prompt for the application username, default and temporary tablespaces, quota, and hidden local password. Do not define environment-specific defaults.
- [ ] Before prompting or changing the database, abort with a clear error if `SYS_CONTEXT('USERENV', 'CON_NAME')` is `CDB$ROOT`.
- [ ] Create the user and add an explanatory comment to every individual `GRANT`.
- [ ] Compare the grants to https://docs.djangoproject.com/en/6.1/ref/databases/#oracle-notes and index permissions to https://docs.oracle.com/en/database/oracle/oracle-database/26/sqlrf/CREATE-INDEX.html.
- [ ] Inspect the file for secrets and guessed values; do not execute the script. Report that a suitably privileged DBA/database administrator must execute it manually in SQL Developer.
- [ ] Stop before connection configuration and wait for confirmation of successful execution.
