@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1 || (echo Instala Node.js 24 antes de continuar. & exit /b 1)
where npm.cmd >nul 2>&1 || (echo No se encontro npm.cmd. & exit /b 1)
node scripts\run-platform.mjs --stop

