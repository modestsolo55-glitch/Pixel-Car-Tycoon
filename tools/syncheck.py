"""Syntaxprüfung aller src/*.js mit new Function() in Headless-Chrome. Gibt ALL OK oder die Fehler aus."""
import os, glob, json, subprocess, re, html as H, tempfile, sys
SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src')
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from chromefind import find_chrome, extra_flags, file_url
CHROME = find_chrome()
files = {os.path.basename(p): open(p, encoding='utf-8').read() for p in sorted(glob.glob(os.path.join(SRC, '*.js')))}
page = '<html><body><script>const F = ' + json.dumps(files).replace('</', '<\\/') + ''';
const bad = []; for (const [n, c] of Object.entries(F)) { try { new Function(c); } catch (e) { bad.push(n + ': ' + e.message); } }
const p = document.createElement('pre'); p.id = 'r'; p.textContent = bad.length ? bad.join('\\n') : 'ALL OK'; document.body.appendChild(p);
</script></body></html>'''
OUT = os.path.join(HERE, '.out'); os.makedirs(OUT, exist_ok=True)
pth = os.path.join(OUT, '_syncheck.html')   # feste Datei: neue Dateien hängen beim ersten Öffnen manchmal
open(pth, 'w', encoding='utf-8').write(page)
prof = tempfile.mkdtemp(prefix='at_syn_')
dom = subprocess.run([CHROME] + extra_flags() + ['--headless=new', '--disable-gpu', f'--user-data-dir={prof}', '--dump-dom', file_url(pth)], capture_output=True, timeout=120).stdout.decode('utf-8', 'replace')
m = re.search(r'<pre id="r">(.*?)</pre>', dom, re.S)
sys.stdout.buffer.write(((H.unescape(m.group(1)) if m else 'NO OUTPUT') + '\n').encode('utf-8'))
