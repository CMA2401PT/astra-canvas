@echo off
setlocal
if not defined ASTRA_NODE if exist "%~dp0.astra\node.exe" set "ASTRA_NODE=%~dp0.astra\node.exe"
if not defined ASTRA_NODE set "ASTRA_NODE=node"
"%ASTRA_NODE%" "%~dp0src\cli\main.ts" %*
exit /b %errorlevel%
