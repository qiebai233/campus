@echo off
setlocal
cd /d "%~dp0"
call env.cmd
if not exist ".build" mkdir ".build"
javac -version || goto failed
javac -encoding UTF-8 --release 17 -d .build server\src\main\java\edu\campus\Recommendation.java offline\Check.java || goto failed
java -cp .build edu.campus.Check || goto failed
node -v || goto failed
node test\model.cjs || goto failed
echo PASS: offline tests. Spring and middleware not tested.
if not "%1"=="auto" pause
exit /b 0
:failed
echo Check failed. See output above.
if not "%1"=="auto" pause
exit /b 1

