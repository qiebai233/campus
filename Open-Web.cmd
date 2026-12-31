@echo off
setlocal
cd /d "%~dp0"
call env.cmd
where.exe node.exe >nul 2>&1 || goto nodeerror
node web-ready.cjs
if not errorlevel 1 goto web
docker info >nul || goto engine
if not exist ".env" goto first
docker compose up -d --no-build --no-recreate --pull never gateway user goods trade search recommend es || goto fail
docker compose up -d --no-deps --no-build --pull never web || goto fail
node -e "fetch('http://127.0.0.1:5174/ui-fair.png',{signal:AbortSignal.timeout(3000)}).then(r=>process.exit(r.status===404?1:0)).catch(()=>process.exit(0))"
if errorlevel 1 goto update
echo Waiting for both web ports and the login service...
node web-ready.cjs 240 || goto fail
:web
start "" "http://127.0.0.1:5174/"
exit /b 0
:update
call Update-Web.cmd
exit /b %errorlevel%
:nodeerror
echo Install Node.js 22 or newer with npm.
pause
exit /b 1
:engine
echo Start Docker Desktop and wait for Engine running.
pause
exit /b 1
:first
echo Run full.cmd for the initial build.
pause
exit /b 1
:fail
docker compose ps -a
echo Check ports 5173, 5174 and 8080. Close any old Vite window using 5174.
echo Run Update-Web.cmd for the newest web interface or full.cmd for missing images.
pause
exit /b 1
