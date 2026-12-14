@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1 || (echo Instala Node.js 24 antes de continuar. & exit /b 1)
where npm.cmd >nul 2>&1 || (echo No se encontro npm.cmd. & exit /b 1)
call npm.cmd ci
if errorlevel 1 exit /b %errorlevel%
call npm.cmd exec -- cypress verify
if not errorlevel 1 exit /b 0
call npm.cmd exec -- cypress install
if errorlevel 1 exit /b %errorlevel%
call npm.cmd exec -- cypress verify

