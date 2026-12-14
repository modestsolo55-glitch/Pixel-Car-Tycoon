#!/bin/sh
# Baut das Spiel und prüft es, bevor es hochgeladen wird. Bricht bei jedem Fehler ab.
#   sh tools/release.sh            -> bauen + prüfen
#   sh tools/release.sh "Nachricht" -> zusätzlich committen und pushen (nur wenn alles grün ist)
cd "$(dirname "$0")/.." || exit 1
sh build.sh >/dev/null || { echo "BUILD FEHLGESCHLAGEN"; exit 1; }
cp AutoTycoon.html index.html
R=$(python -W ignore tools/syncheck.py)
if [ "$R" != "ALL OK" ]; then echo "SYNTAXFEHLER:"; echo "$R"; exit 1; fi
echo "Syntax: ALL OK"
OUT=$(AT_NOSHOT=1 VTB=60000 python -W ignore tools/harness.py smoke smoke.js 1300x900)
echo "Gesamttest: $OUT"
echo "$OUT" | grep -q '^{"errs":\[\],' || { echo "TEST FEHLGESCHLAGEN (Fehler auf der Seite)"; exit 1; }
echo "$OUT" | grep -q '"EXC"' && { echo "TEST FEHLGESCHLAGEN (Ausnahme)"; exit 1; }
echo "$OUT" | grep -q '"errs":\[\]}}$' || { echo "TEST FEHLGESCHLAGEN (Teilschritt)"; exit 1; }
echo "$OUT" | grep -q '"shown":true' || { echo "TEST FEHLGESCHLAGEN (Rennen nicht beendet)"; exit 1; }
PH=$(AT_NOSHOT=1 VTB=20000 python -W ignore tools/harness.py physics physics.js 1300x900)
echo "Physik: $PH"
echo "$PH" | grep -q '"ok":true' || { echo "PHYSIK-WÄCHTER SCHLÄGT AN"; exit 1; }
echo "ALLES GRÜN"
if [ -n "$1" ]; then
  G="${GIT:-/c/Program Files/Git/cmd/git.exe}"
  "$G" add -A && "$G" -c user.name=modestsolo55-glitch -c user.email=modestsolo55-glitch@users.noreply.github.com commit -q -m "$1" && "$G" push -q origin main && echo "HOCHGELADEN"
fi
