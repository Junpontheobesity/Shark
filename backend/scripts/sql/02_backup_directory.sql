-- Run in SQL Developer with Run Script (F5) using a DBA account in the intended PDB.
-- In a multitenant database, connect to the intended PDB, never CDB$ROOT.
-- This script creates an Oracle Data Pump DIRECTORY object and grants it to SHARK.
-- It does not run expdp or impdp and it contains no passwords.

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
      'Connect to the intended PDB before creating the SHARK Data Pump directory.'
    );
  END IF;
END;
/

ACCEPT shark_backup_directory CHAR FORMAT A4000 PROMPT 'Database-server directory for SHARK Data Pump dump files (for example C:\Oracle\backups\SHARK): '
ACCEPT shark_schema CHAR FORMAT A30 PROMPT 'SHARK schema username (unquoted, max 30 characters): '

PROMPT Creating or replacing the SHARK_BACKUPS Oracle DIRECTORY object.
CREATE OR REPLACE DIRECTORY SHARK_BACKUPS AS '~shark_backup_directory';

GRANT READ, WRITE ON DIRECTORY SHARK_BACKUPS TO ~shark_schema;

PROMPT SHARK Data Pump DIRECTORY created and READ/WRITE granted.

COLUMN directory_name FORMAT A30
COLUMN directory_path FORMAT A400
COLUMN grantee FORMAT A30
COLUMN privilege FORMAT A20

SELECT directory_name, directory_path
FROM dba_directories
WHERE directory_name = 'SHARK_BACKUPS';

SELECT grantee, privilege
FROM dba_tab_privs
WHERE table_name = 'SHARK_BACKUPS'
  AND grantee = UPPER('~shark_schema')
ORDER BY privilege;

UNDEFINE shark_backup_directory
UNDEFINE shark_schema
