@echo off
setlocal
cd /d "%~dp0"
call env.cmd
call mvn.cmd -B -f gateway\pom.xml -Dmaven.repo.local="%CD%\.tools\repository" package || goto failed
call mvn.cmd -B -f server\pom.xml -Dmaven.repo.local="%CD%\.tools\repository" package || goto failed
echo Build complete.
pause
exit /b 0
:failed
echo Build failed. Check Maven, network and Java version. JDK 17 is recommended for Spring Boot.
pause
exit /b 1

