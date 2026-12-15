@echo off
setlocal
node "%~dp0scripts\extract.mjs" %*
exit /b %ERRORLEVEL%
