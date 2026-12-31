@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
call env.cmd
where.exe node.exe >nul 2>&1
if errorlevel 1 (
 echo Node.js 22 or newer required.
 pause
 exit /b 1
)
:menu
node deploy.cjs
if errorlevel 1 echo Step not completed. See the message above.
choice /C YN /N /M "Return to menu? [Y/N] "
if errorlevel 2 exit /b
goto menu
