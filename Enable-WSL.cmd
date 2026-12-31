@echo off
setlocal
cd /d "%SystemRoot%\System32"
echo Windows Subsystem for Linux and Virtual Machine Platform
echo Use Run as administrator only for this Windows feature step.
echo No distribution will be installed. No automatic restart.
"%SystemRoot%\System32\choice.exe" /C YN /N /M "Enable both optional features? [Y/N] "
if errorlevel 2 exit /b 0
"%SystemRoot%\System32\dism.exe" /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
if "%errorlevel%"=="3010" goto vm
if errorlevel 1 goto failed
:vm
"%SystemRoot%\System32\dism.exe" /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
if "%errorlevel%"=="3010" goto done
if errorlevel 1 goto failed
:done
echo Save your work, restart Windows manually if requested, then open Setup.cmd as a normal user and choose 2.
pause
exit /b 0
:failed
echo Windows could not enable the features. Review the DISM message above.
pause
exit /b 1
