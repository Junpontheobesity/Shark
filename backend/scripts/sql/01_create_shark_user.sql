-- Run in SQL Developer with Run Script (F5) using an administrator account
-- authorized to inspect DBA_TABLESPACES, create users, and grant system privileges.
-- Do not run this as the SHARK application account.
-- In a multitenant database, connect to the intended PDB, never CDB$ROOT.
-- This creates only the SHARK schema user; it does not create application tables.
-- Privileges: https://docs.djangoproject.com/en/6.1/ref/databases/#oracle-notes
-- SQL*Plus ACCEPT HIDE: https://docs.oracle.com/en/database/oracle/oracle-database/26/sqpug/ACCEPT.html

SET ECHO OFF
SET VERIFY OFF
SET DEFINE ~
WHENEVER SQLERROR EXIT SQL.SQLCODE

DECLARE
  container_name VARCHAR2(128) := SYS_CONTEXT('USERENV', 'CON_NAME');
BEGIN
  IF container_name = 'CDB$ROOT' THEN
    RAISE_APPLICATION_ERROR(
      -20001,
      'Connect to the intended PDB before creating the SHARK schema user.'
    );
  END IF;
END;
/

PROMPT Available Oracle tablespaces (choose an ONLINE permanent and temporary one):
COLUMN tablespace_name FORMAT A30
COLUMN contents FORMAT A12
COLUMN status FORMAT A10
SELECT tablespace_name, contents, status
FROM dba_tablespaces
ORDER BY contents, tablespace_name;

ACCEPT shark_username CHAR FORMAT A30 PROMPT 'SHARK schema username (unquoted, max 30 characters): '
ACCEPT shark_default_tablespace CHAR FORMAT A30 PROMPT 'Existing ONLINE permanent default tablespace: '
ACCEPT shark_temporary_tablespace CHAR FORMAT A30 PROMPT 'Existing ONLINE temporary tablespace: '
ACCEPT shark_tablespace_quota CHAR FORMAT A20 PROMPT 'Quota on the default tablespace (for example 100M or UNLIMITED): '
ACCEPT shark_password CHAR PROMPT 'Set the SHARK schema password (hidden; do not use double quote or tilde): ' HIDE

CREATE USER ~shark_username
  IDENTIFIED BY "~shark_password"
  DEFAULT TABLESPACE ~shark_default_tablespace
  TEMPORARY TABLESPACE ~shark_temporary_tablespace
  QUOTA ~shark_tablespace_quota ON ~shark_default_tablespace;

UNDEFINE shark_password

GRANT CREATE USER TO ~shark_username; -- Allows Django's Oracle test runner to create its temporary test user.
GRANT ALTER USER TO ~shark_username; -- Allows Django's Oracle test runner to configure its temporary test user.
GRANT DROP USER TO ~shark_username; -- Allows Django's Oracle test runner to remove its temporary test user.
GRANT CREATE TABLESPACE TO ~shark_username; -- Allows Django's Oracle test runner to create its temporary test tablespace.
GRANT DROP TABLESPACE TO ~shark_username; -- Allows Django's Oracle test runner to remove its temporary test tablespace.
GRANT CREATE SESSION TO ~shark_username WITH ADMIN OPTION; -- Allows SHARK to connect and delegate sessions to its test user.
GRANT CREATE TABLE TO ~shark_username WITH ADMIN OPTION; -- Allows SHARK to create its tables and delegate table creation to its test user.
GRANT CREATE SEQUENCE TO ~shark_username WITH ADMIN OPTION; -- Allows SHARK to create sequences and delegate sequence creation to its test user.
GRANT CREATE PROCEDURE TO ~shark_username WITH ADMIN OPTION; -- Allows SHARK to create procedures and delegate procedure creation to its test user.
GRANT CREATE TRIGGER TO ~shark_username WITH ADMIN OPTION; -- Allows SHARK to create triggers and delegate trigger creation to its test user.

PROMPT SHARK schema user and documented Django test-runner privileges created.

UNDEFINE shark_username
UNDEFINE shark_default_tablespace
UNDEFINE shark_temporary_tablespace
UNDEFINE shark_tablespace_quota
