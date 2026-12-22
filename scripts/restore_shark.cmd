@echo off
setlocal EnableExtensions

REM Destructive schema restore. Confirmation and an explicit dump file are required.

set "DUMPFILE="
set "SCHEMA=SHARK"
set "SOURCE_SCHEMA=SHARK"
set "CONNECT="
set "USER=SHARK"
set "DIRECTORY=SHARK_BACKUPS"
set "DUMP_PATH=C:\Oracle\backups\SHARK"
set "CONFIRMED=0"

:parse_args
if "%~1"=="" goto args_done
set "ARG=%~1"
if /I "%ARG%"=="--confirm" set "CONFIRMED=1"
for /f "tokens=1,* delims==" %%A in ("%ARG%") do (
  if /I "%%A"=="DUMPFILE" set "DUMPFILE=%%B"
  if /I "%%A"=="SCHEMA" set "SCHEMA=%%B"
  if /I "%%A"=="SOURCE_SCHEMA" set "SOURCE_SCHEMA=%%B"
  if /I "%%A"=="CONNECT" set "CONNECT=%%B"
  if /I "%%A"=="USER" set "USER=%%B"
  if /I "%%A"=="DIRECTORY" set "DIRECTORY=%%B"
  if /I "%%A"=="DUMP_PATH" set "DUMP_PATH=%%B"
)
shift
goto parse_args

:args_done
if "%CONFIRMED%"=="0" (
  echo [ERROR] Restore blocked. Re-run with --confirm only after stopping application writes.
  exit /b 2
)
if "%DUMPFILE%"=="" (
  echo [ERROR] DUMPFILE is required, for example DUMPFILE=SHARK_20261217_120000.dmp
  exit /b 2
)
if "%CONNECT%"=="" (
  echo [ERROR] CONNECT is required, for example CONNECT=localhost:1521/FREEPDB1
  exit /b 2
)
if not exist "%DUMP_PATH%\%DUMPFILE%" (
  echo [ERROR] Dump file was not found at %DUMP_PATH%\%DUMPFILE%
  exit /b 2
)

where impdp >nul 2>&1
if errorlevel 1 (
  echo [ERROR] impdp was not found in PATH. Run Oracle-supplied env setup or add Oracle bin to PATH.
  exit /b 2
)

set "BASE=%DUMPFILE:.dmp=%"
set "LOGFILE=restore_%BASE%.log"

echo [WARNING] This restore replaces existing objects and data for schema %SCHEMA%.
echo [WARNING] Stop Django, the frontend, scheduled jobs, and all database writes before continuing.
echo [RESTORE] Dump file: %DUMPFILE%
echo [RESTORE] Target schema: %SCHEMA%
echo [RESTORE] Import log: %LOGFILE%

if /I "%SOURCE_SCHEMA%"=="%SCHEMA%" (
  impdp "userid=%USER%@%CONNECT%" ^
    DIRECTORY=%DIRECTORY% ^
    DUMPFILE=%DUMPFILE% ^
    LOGFILE=%LOGFILE% ^
    SCHEMAS=%SCHEMA% ^
    TABLE_EXISTS_ACTION=REPLACE
) else (
  impdp "userid=%USER%@%CONNECT%" ^
    DIRECTORY=%DIRECTORY% ^
    DUMPFILE=%DUMPFILE% ^
    LOGFILE=%LOGFILE% ^
    SCHEMAS=%SOURCE_SCHEMA% ^
    REMAP_SCHEMA=%SOURCE_SCHEMA%:%SCHEMA% ^
    TABLE_EXISTS_ACTION=REPLACE
)

set "IMPDP_STATUS=%ERRORLEVEL%"
if not "%IMPDP_STATUS%"=="0" (
  echo [ERROR] impdp failed with exit code %IMPDP_STATUS%.
  echo [ERROR] Read the import log and do not restart writes until the schema state is verified.
  exit /b %IMPDP_STATUS%
)

echo [RESTORE] Completed successfully.
echo [RESTORE] Verify objects and row counts in SQL Developer before restarting application writes.
exit /b 0
