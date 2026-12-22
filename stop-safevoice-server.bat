@echo off
title Stop SafeVoice server
cd /d "%~dp0"
echo  Stopping the SafeVoice server and database. Your data is kept.
docker compose stop
echo  Stopped. Double-click start-safevoice-server.bat to start again.
pause
