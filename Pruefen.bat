@echo off
rem Baut das Spiel neu und prueft alles (Syntax, Gesamttest, Physik). Laedt NICHTS hoch.
cd /d "%~dp0"
set "BASH=C:\Program Files\Git\bin\bash.exe"
if not exist "%BASH%" (echo Git for Windows fehlt: https://git-scm.com/download/win & pause & exit /b 1)
"%BASH%" tools/release.sh
echo.
echo Fertig. Steht oben "ALLES GRUEN", ist alles in Ordnung. Das Spiel oeffnet sich jetzt.
start "" "%~dp0index.html"
pause
