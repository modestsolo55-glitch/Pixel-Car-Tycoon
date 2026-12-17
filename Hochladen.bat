@echo off
rem Baut, prueft und laedt das Spiel auf GitHub hoch (nur wenn alle Tests gruen sind).
cd /d "%~dp0"
set "BASH=C:\Program Files\Git\bin\bash.exe"
if not exist "%BASH%" (echo Git for Windows fehlt: https://git-scm.com/download/win & pause & exit /b 1)
set /p MSG=Was wurde geaendert (kurz)? 
if "%MSG%"=="" set "MSG=Update"
"%BASH%" tools/release.sh "%MSG%"
echo.
echo Steht oben "HOCHGELADEN", ist die neue Version in 1-2 Minuten online.
pause
