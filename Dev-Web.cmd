@echo off
setlocal
cd /d "%~dp0"
call env.cmd
where.exe npm.cmd >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or newer with npm, then reopen this file.
  goto failed
)
cd web
if not exist "node_modules\.bin\vite.cmd" (
  call npm.cmd install --no-audit --no-fund || goto failed
)
echo Keep the Docker backend running. Press Ctrl+C to stop Vite.
call npm.cmd run dev -- --open
if errorlevel 1 goto failed
exit /b 0
:failed
pause
exit /b 1
