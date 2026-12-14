#!/bin/sh
# Echte-Autos-Vergleich ausführen: sh tools/bench_run.sh [bench.js]
cd "$(dirname "$0")/.." || exit 1
AT_NOSHOT=1 VTB=${VTB:-20000} timeout 300 python -W ignore tools/harness.py bench "${1:-bench.js}" > tools/.out/bench.txt 2>&1
python -c "
import json;d=json.load(open('tools/.out/bench.txt',encoding='utf-8'));print('errs',d['errs']);o=d['out'];print('\n'.join(o) if isinstance(o,list) else json.dumps(o,ensure_ascii=False,indent=1))"
