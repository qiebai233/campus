@echo off
setlocal
cd /d "%~dp0"
call env.cmd
if not exist ".env" goto first
docker info >nul || goto fail
if not exist "web\node_modules\.bin\vite.cmd" goto normal
set "BASE="
for %%I in (nginx:alpine public.ecr.aws/docker/library/nginx:alpine) do (
  docker image inspect %%I >nul 2>&1 && set "BASE=%%I"
)
if not defined BASE goto normal
call npm.cmd --prefix web run build || goto fail
docker build --pull=false -f web\Dockerfile.local --build-arg "NGINX_IMAGE=%BASE%" -t campus-demo-web:latest web || goto fail
goto apply
:normal
docker compose build web || goto fail
:apply
docker compose up -d --no-deps --no-build --pull never --force-recreate web || goto fail
node web-ready.cjs 90 || goto fail
start "" "http://127.0.0.1:5174/"
exit /b 0
:first
echo Run full.cmd for the initial build.
pause
exit /b 1
:fail
echo Web update failed. Check Docker Desktop and the build output.
pause
exit /b 1

