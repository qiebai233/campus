@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
call env.cmd
node deploy.cjs 1
pause

