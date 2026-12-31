@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
call env.cmd
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or newer from https://nodejs.org/ and reopen this file.
  pause
  exit /b 1
)
node deploy.cjs 3
if errorlevel 1 (
  pause
  exit /b 1
)
start "" "http://127.0.0.1:5174/"
