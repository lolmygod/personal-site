@echo off
setlocal
set "ROOT=%~dp0"
set "D=%DATE:~0,10%"
set "D=%D:/=-%"
set "T=%TIME:~0,8%"
set "STAMP=%D%-%T::=-%"
set "STAMP=%STAMP: =0%"
set "SAFE=%ROOT%_backup\auto-before-restore-%STAMP%"
if not exist "%SAFE%" mkdir "%SAFE%"
copy /Y "%ROOT%index.html" "%SAFE%\" >nul
copy /Y "%ROOT%style.css" "%SAFE%\" >nul
copy /Y "%ROOT%content.js" "%SAFE%\" >nul
if exist "%ROOT%app.js" copy /Y "%ROOT%app.js" "%SAFE%\" >nul
if exist "%ROOT%effects.js" copy /Y "%ROOT%effects.js" "%SAFE%\" >nul

set "LATEST="
set "FALLBACK="
for /f "delims=" %%d in ('dir /b /ad /o-d "%ROOT%_backup"') do (
  if exist "%ROOT%_backup\%%d\index.html" if exist "%ROOT%_backup\%%d\content.js" (
    echo %%d | findstr /i /b "auto-before-restore-" >nul
    if errorlevel 1 (
      if /I "%%d"=="v0-initial" (
        if not defined FALLBACK set "FALLBACK=%%d"
      ) else (
        if not defined LATEST set "LATEST=%%d"
      )
    )
  )
)
if not defined LATEST set "LATEST=%FALLBACK%"
if not defined LATEST (
  echo No usable backup found.
  pause
  exit /b 1
)
echo.
echo Restoring from: %LATEST%
echo Current version saved to: auto-before-restore-%STAMP%
echo.
copy /Y "%ROOT%_backup\%LATEST%\index.html" "%ROOT%" >nul
copy /Y "%ROOT%_backup\%LATEST%\style.css" "%ROOT%" >nul
copy /Y "%ROOT%_backup\%LATEST%\content.js" "%ROOT%" >nul
if exist "%ROOT%_backup\%LATEST%\app.js" copy /Y "%ROOT%_backup\%LATEST%\app.js" "%ROOT%" >nul
if exist "%ROOT%_backup\%LATEST%\effects.js" copy /Y "%ROOT%_backup\%LATEST%\effects.js" "%ROOT%" >nul
echo Done. Refresh your browser.
echo.
pause
