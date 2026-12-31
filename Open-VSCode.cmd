@echo off
setlocal
cd /d "%~dp0"
for %%F in ("%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" "%ProgramFiles%\Microsoft VS Code\Code.exe" "D:\Dev\Microsoft VS Code\Code.exe") do (
  if exist "%%~F" (
    start "" "%%~F" "%~dp0Campus.code-workspace"
    exit /b 0
  )
)
where.exe code.cmd >nul 2>&1
if errorlevel 1 (
  echo Open Campus.code-workspace in Visual Studio Code.
  pause
  exit /b 1
)
call code.cmd "%~dp0Campus.code-workspace"
