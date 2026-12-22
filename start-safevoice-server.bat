@echo off
setlocal EnableDelayedExpansion
title SafeVoice server
cd /d "%~dp0"
echo.
echo  ===== SafeVoice server =====
echo.

rem 1. Docker Desktop must be installed and running.
where docker >nul 2>nul
if errorlevel 1 (
  echo  Docker Desktop is not installed yet.
  echo  Install it from the page that opens, restart the laptop, then double-click this file again.
  start "" "https://www.docker.com/products/docker-desktop/"
  pause
  exit /b 1
)
docker info >nul 2>nul
if not errorlevel 1 goto dockerup
echo  Starting Docker Desktop. This can take a minute...
if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
set /a tries=0
:waitdocker
timeout /t 3 /nobreak >nul
docker info >nul 2>nul
if not errorlevel 1 goto dockerup
set /a tries+=1
if !tries! lss 60 goto waitdocker
echo  Docker Desktop did not start. Open it from the Start menu, wait until it says Engine running,
echo  then double-click this file again.
pause
exit /b 1
:dockerup
echo  [1/4] Docker is running.

rem 2. A private sign-in secret for this laptop, made once.
if not exist ".env" (
  for /f "delims=" %%s in ('powershell -NoProfile -Command "[guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')"') do echo SAFEVOICE_JWT_SECRET=%%s> .env
)
echo  [2/4] Settings ready.

rem 3. Database and server. The first run downloads and builds them, about 5 to 10 minutes.
echo  [3/4] Starting the database and server (first time: 5 to 10 minutes)...
docker compose up -d --build
if errorlevel 1 (
  echo  Something went wrong starting SafeVoice. Copy the lines above and send them to Claude.
  pause
  exit /b 1
)
set /a tries=0
:waitserver
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 http://localhost:4000/health; exit 0 } catch { exit 1 }" >nul 2>nul
if not errorlevel 1 goto serverup
set /a tries+=1
if !tries! lss 100 (
  timeout /t 3 /nobreak >nul
  goto waitserver
)
echo  The server did not answer. Its last lines:
docker compose logs --tail 30 server
echo  Send these lines to Claude.
pause
exit /b 1
:serverup
echo  [4/4] Server is up.
echo.

rem 4. Link the phone over USB, if adb and a phone are here.
set "ADB="
where adb >nul 2>nul && set "ADB=adb"
if not defined ADB for %%p in (
  "%USERPROFILE%\Downloads\platform-tools-latest-windows\platform-tools\adb.exe"
  "%USERPROFILE%\Downloads\platform-tools\adb.exe"
  "%USERPROFILE%\Desktop\platform-tools-latest-windows\platform-tools\adb.exe"
  "%USERPROFILE%\Desktop\platform-tools\adb.exe"
  "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"
  "C:\platform-tools\adb.exe"
) do if not defined ADB if exist %%p set "ADB=%%~p"
set "USBOK="
if defined ADB (
  "%ADB%" reverse tcp:4000 tcp:4000 >nul 2>nul && set "USBOK=1"
)

echo  ================= READY =================
if defined USBOK (
  echo   Phone on the USB cable: in SafeVoice tap
  echo     Connect to server  ^>  USB cable
) else (
  echo   USB link not made. Plug the phone in with USB debugging on
  echo   and run this file again, or use Wi-Fi below.
)
echo.
echo   Phone on the same Wi-Fi: type this address in SafeVoice:
for /f "delims=" %%i in ('powershell -NoProfile -Command "Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254*' -and $_.PrefixOrigin -ne 'WellKnown' } | ForEach-Object { 'http://' + $_.IPAddress + ':4000' }"') do echo     %%i
echo.
echo   Test sign-ins: nia@hopeplace.test or mary@hopeplace.test
echo   Password: demo1234
echo  =========================================
echo.
echo  SafeVoice keeps running after you close this window.
echo  To stop it, double-click stop-safevoice-server.bat
pause
