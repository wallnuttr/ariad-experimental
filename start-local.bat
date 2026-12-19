@echo off
setlocal
cd /d "%~dp0"

set "PATH=C:\Program Files\nodejs;%PATH%"

echo ==================================================
echo   Ariad Experimental - Yerel Baslatici
echo   Branch: feat/shop-floor-safeguards
echo ==================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [HATA] Node.js bulunamadi. Lutfen Node.js LTS kurun.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/3] Bagimliliklar kuruluyor (npm install)...
  call npm.cmd install
  if errorlevel 1 (
    echo [HATA] npm install basarisiz oldu.
    pause
    exit /b 1
  )
)

echo [2/3] API sunucusu baslatiliyor (http://localhost:3001)...
start "Ariad API Server" cmd /k "set PATH=C:\Program Files\nodejs;%%PATH%% && node server.mjs"

timeout /t 2 /nobreak >nul

echo [3/3] Vite gelistirme sunucusu baslatiliyor (http://localhost:5173)...
echo Not: Windows Uygulama Denetimi Rollup native eklentisini engellerse HANDOFF.md'ye bakin.
call npm.cmd run dev

endlocal
