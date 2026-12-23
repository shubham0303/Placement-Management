@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   Placement Management System - Verify
echo ============================================

echo [1/4] Running unit tests...
call npm.cmd test
if errorlevel 1 goto :fail

echo.
echo [2/4] Running TypeScript typecheck...
call npx.cmd tsc --noEmit
if errorlevel 1 goto :fail

echo.
echo [3/4] Running ESLint...
call npm.cmd run lint
if errorlevel 1 goto :fail

echo.
echo [4/4] Cleaning .next and building for production...
if exist ".next" rmdir /s /q ".next"
call npm.cmd run build
if errorlevel 1 goto :fail

echo.
echo ============================================
echo   ALL CHECKS PASSED!
echo ============================================
if /i not "%~1"=="--no-pause" pause
exit /b 0

:fail
echo.
echo [FAILED] One or more checks failed.
if /i not "%~1"=="--no-pause" pause
exit /b 1
