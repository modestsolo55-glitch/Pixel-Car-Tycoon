"""Fügt einen Eintrag in REAL_ART (src/02h_realbodies.js) ein oder ersetzt ihn. Aufruf: python tools/addart.py id < eintrag.js"""
import io, sys, re
p = 'src/02h_realbodies.js'
s = io.open(p, encoding='utf-8').read()
key, entry = sys.argv[1], sys.stdin.buffer.read().decode('utf-8').rstrip()
m = re.search(r'\n  // ---------- [^\n]*\n  ' + re.escape(key) + r': \{.*?\n(?=  // ----------|\};\n// Karosserien)', s, re.S)
if m: s = s[:m.start()] + '\n' + entry + '\n' + s[m.end():]
else:
    i = s.index('\n};\n// Karosserien umstellen')
    s = s[:i] + ',\n' + entry + s[i:]
s = s.replace('},\n,\n', '},\n').replace('}\n,\n  //', '},\n  //')
s = re.sub(r'(\] \})\n(  // ----------)', r'\1,\n\2', s)
io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('ok', key)
