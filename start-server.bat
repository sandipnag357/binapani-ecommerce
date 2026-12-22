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
  echo [ERROR] Node.js was not found in PATH. Please install Node.js LTS first.
  pause
  exit /b 1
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

call npm.cmd run start
if errorlevel 1 (
  echo.
  echo [ERROR] Server stopped unexpectedly.
  pause
)
