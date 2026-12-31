@echo off
if exist "D:\Dev\node,js\node.exe" set "PATH=D:\Dev\node,js;%PATH%"
if exist "D:\Dev\Git\cmd\git.exe" set "PATH=D:\Dev\Git\cmd;%PATH%"
if not exist "%JAVA_HOME%\bin\javac.exe" if exist "D:\Dev\PyCharm\jbr\bin\javac.exe" set "JAVA_HOME=D:\Dev\PyCharm\jbr"
if exist "%JAVA_HOME%\bin\javac.exe" set "PATH=%JAVA_HOME%\bin;%PATH%"
set "PATH=%~dp0.tools\apache-maven-3.9.16\bin;%~dp0.tools\apache-jmeter-5.6.3\bin;%PATH%"

