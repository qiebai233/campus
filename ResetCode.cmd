@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
call env.cmd
node reset-code.cjs
pause
