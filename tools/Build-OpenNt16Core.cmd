@echo off
setlocal DisableDelayedExpansion
if "%~4"=="" goto usage
if not "%~5"=="" goto usage
if not exist "%~f1" goto usage
if not exist "%~f2\." goto usage
if not exist "%~f3" goto usage
set "compiler=%~f1"
set "headers=%~f2"
set "source=%~f3"
rem cl16 requires short environment strings and a local scratch directory.
set "PATH=%~dp1;%SystemRoot%\System32"
if exist "%~dp1runtime\INC\string.h" set "INCLUDE=%~dp1runtime\INC"
if not exist "%~f4\." mkdir "%~f4"
if not exist "%~f4\." exit /b 1
pushd "%~f4" || exit /b 1
set "TEMP=."
set "TMP=."
"%compiler%" /nologo /AL /D MYSMB_DOS16_TARGET /D MYGAMES_DOS16_TARGET /c /I "%headers%" /I "%headers%\kvm" /I "%headers%\..\lib" "%source%"
set "result=%errorlevel%"
popd
exit /b %result%

:usage
>&2 echo Usage: %~nx0 compiler include-directory source output-directory
exit /b 2
