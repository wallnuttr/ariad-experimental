@echo off
title Cutmaxxer by Ariad — Yerel Sunucu (http://localhost:3001)
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"

:loop
echo.
echo [Cutmaxxer] Sunucu baslatiliyor: http://localhost:3001
node server.mjs
echo.
echo [Cutmaxxer] Sunucu kapandi, 2 saniye icinde yeniden baslatiliyor...
timeout /t 2 /nobreak >nul
goto loop
