@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1 || (echo Instala Node.js 24 antes de continuar. & exit /b 1)
where npm.cmd >nul 2>&1 || (echo No se encontro npm.cmd. & exit /b 1)
if not exist node_modules\jest\bin\jest.js (echo Ejecuta primero 01_Instalar_Dependencias.bat. & exit /b 1)
call npm.cmd run test:coverage
if errorlevel 1 exit /b %errorlevel%
call npm.cmd run test:e2e

