@echo off
setlocal
set "ROOT=%~dp0"
set "D=%DATE:~0,10%"
set "D=%D:/=-%"
set "T=%TIME:~0,8%"
set "STAMP=%D%-%T::=-%"
set "STAMP=%STAMP: =0%"
set "DST=%ROOT%_backup\%STAMP%"
if not exist "%DST%" mkdir "%DST%"
copy /Y "%ROOT%index.html" "%DST%\" >nul
copy /Y "%ROOT%style.css" "%DST%\" >nul
copy /Y "%ROOT%content.js" "%DST%\" >nul
if exist "%ROOT%app.js" copy /Y "%ROOT%app.js" "%DST%\" >nul
if exist "%ROOT%effects.js" copy /Y "%ROOT%effects.js" "%DST%\" >nul
echo.
echo Backup saved to:
echo %DST%
echo.
pause
