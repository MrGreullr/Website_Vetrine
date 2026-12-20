@echo off
set "ProgramFiles(x86)=C:\Program Files (x86)"
set "ProgramFiles=C:\Program Files"
set "ProgramW6432=C:\Program Files"
set "CommonProgramFiles(x86)=C:\Program Files (x86)\Common Files"
set "CommonProgramFiles=C:\Program Files\Common Files"
set "CommonProgramW6432=C:\Program Files\Common Files"
cd /d "%~dp0"
"C:\Program Files\dotnet\dotnet.exe" %*
set EXITCODE=%ERRORLEVEL%
exit /b %EXITCODE%
