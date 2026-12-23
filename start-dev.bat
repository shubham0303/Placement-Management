@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   Placement Management System - Dev Server
echo ============================================

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo Installing dependencies...
    call npm.cmd install
    if errorlevel 1 (
        echo [ERROR] Failed to install dependencies.
        pause
        exit /b 1
    )
)

if not exist ".env.local" (
    if exist ".env.example" (
        copy ".env.example" ".env.local" >nul
        echo [INFO] Created .env.local from .env.example.
        echo [ACTION REQUIRED] Update MONGODB_URI and AUTH_SECRET in .env.local before signing in.
    ) else (
        echo [WARNING] .env.local is missing. Create it with MONGODB_URI and AUTH_SECRET.
    )
)

echo.
echo Starting Next.js development server on http://localhost:3000 ...
echo Press Ctrl+C to stop.
echo.
call npm.cmd run dev

if errorlevel 1 (
    echo.
    echo [ERROR] Development server exited with an error.
    pause
    exit /b 1
)
