@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
call env.cmd
cd web
if not exist node_modules\vite\bin\vite.js call npm.cmd ci --no-audit --no-fund
node node_modules\vite\bin\vite.js build --configLoader native --mode invited --outDir ../.build/invited --emptyOutDir || goto failed
cd ..
node invite.mjs
if not errorlevel 1 exit /b 0
:failed
echo Check Docker backend, Node.js and port 5188.
pause
exit /b 1
