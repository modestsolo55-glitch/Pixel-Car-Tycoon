#!/bin/sh
# Rundum-Test in vier Teilen (A Daten, B Strecken, C Modi, D Seiten): sh tools/full.sh [BxH]   (Standard 1300x900; Handy quer z. B. 844x390)
cd "$(dirname "$0")/.." || exit 1
PY=${PYTHON:-$(command -v python || command -v python3)}   # Windows: python, Linux/macOS: python3
SZ=${1:-1300x900}; FAIL=0
for P in ${PARTS:-A B C D}; do
  printf "const PART = '%s';\n" "$P" > tools/.out/full_$P.js; cat tools/full.js >> tools/.out/full_$P.js
  AT_NOSHOT=1 AT_TIMEOUT=${AT_TIMEOUT:-500} VTB=${VTB:-120000} timeout 1100 "$PY" -W ignore tools/harness.py full_$P "$(pwd)/tools/.out/full_$P.js" "$SZ" > tools/.out/full_$P.json 2>&1
  "$PY" - "$P" <<'PY' || FAIL=1
import json,sys
p=sys.argv[1]
try: d=json.load(open('tools/.out/full_%s.json'%p,encoding='utf-8'))
except Exception: print(p,'KEINE AUSGABE'); sys.exit(1)
o=d['out'] if isinstance(d['out'],dict) else {'EXC':d['out']}
pr=o.pop('problems',[]) if isinstance(o,dict) else []
print(p, 'Seitenfehler:',d['errs'], '| Probleme:',len(pr), '|', json.dumps(o,ensure_ascii=False)[:900])
for x in pr: print('   -',x)
sys.exit(1 if d['errs'] or pr or 'EXC' in o else 0)
PY
done
[ $FAIL = 0 ] && echo "RUNDUM-TEST GRÜN ($SZ)" || echo "RUNDUM-TEST MIT PROBLEMEN ($SZ)"
