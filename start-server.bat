@echo off
setlocal
title BINAPANI eCommerce Server
cd /d "%~dp0"

echo ========================================================
echo   BINAPANI Atelier - Full-Stack eCommerce Server
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
  )
)

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found in PATH. Please install Node.js LTS first.
  pause
  exit /b 1
)

netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>nul
if not errorlevel 1 (
  echo [INFO] BINAPANI server is already running on http://localhost:3000
  if "%BINAPANI_NO_BROWSER%"=="" (
    echo Opening http://localhost:3000 in your browser...
    start "" "http://localhost:3000"
  )
  echo.
  pause
  exit /b 0
)

if not exist ".env.local" (
  echo [WARNING] .env.local not found. Creating from .env.local.example...
  copy /y ".env.local.example" ".env.local" >nul
  echo Please set MONGODB_URI inside .env.local before continuing if using Atlas.
  echo.
)

if not exist "node_modules" (
  echo [1/3] Installing npm dependencies...
  call npm.cmd install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

if not exist ".next\BUILD_ID" (
  echo [2/3] Building Next.js production bundle...
  call npm.cmd run build
  if errorlevel 1 (
    echo [ERROR] Production build failed.
    pause
    exit /b 1
  )
)

echo [3/3] Starting BINAPANI server...
echo   Storefront : http://localhost:3000
echo   Admin Login: http://localhost:3000/admin/login
echo   Report PDF : http://localhost:3000/BINAPANI_Project_Report.pdf
echo.
echo Press Ctrl+C anytime to stop the server.
echo ========================================================
echo.

if "%BINAPANI_NO_BROWSER%"=="" (
  start /b cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000"
)

call npm.cmd run start
echo.
echo Server stopped.
pause
