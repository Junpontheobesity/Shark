@echo off
setlocal EnableExtensions

REM Schema-level Oracle Data Pump backup for SHARK.
REM Password is prompted securely by expdp; never pass a password on the command line.

set "SCHEMA=SHARK"
set "CONNECT="
set "USER=SHARK"
set "DIRECTORY=SHARK_BACKUPS"
set "DUMP_PATH=C:\Oracle\backups\SHARK"
set "KEEP=7"

:parse_args
if "%~1"=="" goto args_done
for /f "tokens=1,* delims==" %%A in ("%~1") do (
  if /I "%%A"=="SCHEMA" set "SCHEMA=%%B"
  if /I "%%A"=="CONNECT" set "CONNECT=%%B"
  if /I "%%A"=="USER" set "USER=%%B"
  if /I "%%A"=="DIRECTORY" set "DIRECTORY=%%B"
  if /I "%%A"=="DUMP_PATH" set "DUMP_PATH=%%B"
)
shift
goto parse_args

:args_done
where expdp >nul 2>&1
if errorlevel 1 (
  echo [ERROR] expdp was not found in PATH. Run Oracle-supplied env setup or add Oracle bin to PATH.
  exit /b 2
)

if not exist "%DUMP_PATH%" (
  echo [ERROR] Dump path does not exist: %DUMP_PATH%
  echo Create it on the database server and retry.
  exit /b 2
)

for /f "usebackq delims=" %%T in (`powershell -NoProfile -Command "[DateTime]::UtcNow.ToString('yyyyMMdd_HHmmss')"`) do set "STAMP=%%T"
if "%STAMP%"=="" (
  echo [ERROR] Could not generate a UTC timestamp.
  exit /b 2
)

set "DUMP_NAME=SHARK_%STAMP%.dmp"
set "LOG_NAME=SHARK_%STAMP%.log"
set "CONNECTION=%CONNECT%"
if not "%CONNECTION%"=="" set "CONNECTION=@%CONNECTION%"

echo [BACKUP] Schema: %SCHEMA%
echo [BACKUP] Directory object: %DIRECTORY%
echo [BACKUP] Dump file: %DUMP_PATH%\%DUMP_NAME%

expdp "userid=%USER%%CONNECTION%" ^
  SCHEMAS=%SCHEMA% ^
  DIRECTORY=%DIRECTORY% ^
  DUMPFILE=%DUMP_NAME% ^
  LOGFILE=%LOG_NAME% ^
  CONTENT=ALL

set "EXPDP_STATUS=%ERRORLEVEL%"
if not "%EXPDP_STATUS%"=="0" (
  echo [ERROR] expdp failed with exit code %EXPDP_STATUS%.
  exit /b %EXPDP_STATUS%
)

if not exist "%DUMP_PATH%\%DUMP_NAME%" (
  echo [ERROR] expdp reported success but dump file was not found: %DUMP_PATH%\%DUMP_NAME%
  exit /b 3
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$keep = [int]'%KEEP%'; $pattern = Join-Path '%DUMP_PATH%' 'SHARK_*.dmp'; $dumps = @(Get-ChildItem -Path $pattern -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTimeUtc -Descending); foreach ($dump in @($dumps | Select-Object -Skip $keep)) { $log = [System.IO.Path]::ChangeExtension($dump.FullName, '.log'); Remove-Item -LiteralPath $dump.FullName -Force; if (Test-Path -LiteralPath $log) { Remove-Item -LiteralPath $log -Force } }"

echo [BACKUP] Completed successfully.
echo [BACKUP] Retention target: newest %KEEP% dump sets.

powershell -NoProfile -Command ^
  "$dumps = @(Get-ChildItem -Path (Join-Path '%DUMP_PATH%' 'SHARK_*.dmp') -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTimeUtc -Descending); Write-Output ('[BACKUP] Retained dump count: ' + $dumps.Count); $dumps | ForEach-Object { Write-Output ('[BACKUP] ' + $_.Name) }"

exit /b 0
