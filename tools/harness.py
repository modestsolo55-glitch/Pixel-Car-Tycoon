"""Testlauf: AutoTycoon.html + Testskript in Headless-Chrome.
Aufruf: python harness.py NAME test.js [BxH]
Umgebung: VTB = virtuelles Zeitbudget in ms (Standard 8000).
Gibt {errs, out} aus und schreibt NAME.png (Bildschirmfoto)."""
import os, sys, subprocess, re, json, html as H, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.environ.get('GAME', os.path.join(os.path.dirname(HERE), 'AutoTycoon.html'))
# feste Ablage (neu angelegte Dateien hängen beim ersten Öffnen manchmal – Windows-Prüfung)
OUTDIR = os.environ.get('AT_OUT') or os.path.join(HERE, '.out')
os.makedirs(OUTDIR, exist_ok=True)
from chromefind import find_chrome, extra_flags, file_url
CHROME = find_chrome()
name, test = sys.argv[1], sys.argv[2]
size = sys.argv[3] if len(sys.argv) > 3 else '1300x900'
w, h = size.split('x')
vtb = os.environ.get('VTB', '8000')
src = open(GAME, encoding='utf-8').read()
code = open(test if os.path.isabs(test) else os.path.join(HERE, test), encoding='utf-8').read().replace('document.body.appendChild(div)', 'document.documentElement.appendChild(div)').replace('document.body.appendChild(d)', 'document.documentElement.appendChild(d)')
inj = """<script>
window.__noTour = !/tour/.test(location.pathname);
window.__errs = [];
window.addEventListener('error', e => window.__errs.push(String(e.message)));
window.addEventListener('load', () => setTimeout(async () => {
  let out;
  try { out = await (async () => {\n%s\n})(); } catch (e) { out = { EXC: e.message, stack: String(e.stack || '').split('\\n').slice(0, 3) }; }
  // Testansicht (letztes eingehängtes DIV mit Bildern) in ein PNG umwandeln
  let shot = '';
  try {
    const ov = [...document.documentElement.children].filter(e => e.tagName === 'DIV').pop();
    if (ov) {
      const items = [...ov.querySelectorAll('img,canvas')];
      await Promise.all(items.filter(i => i.tagName === 'IMG').map(i => i.decode ? i.decode().catch(() => {}) : null));
      const gt = ov.style.gridTemplateColumns || '', m = gt.match(/repeat\((\d+)/), cols = m ? +m[1] : Math.max(1, (gt.match(/1fr/g) || []).length);
      const W = parseInt(ov.style.width) || 1300, cw = Math.floor(W / cols);
      const cells = items.map(it => { const iw = it.naturalWidth || it.width, ih = it.naturalHeight || it.height, sw = Math.min(cw - 6, parseInt(it.style.width) || cw - 6); return { it, w: sw, h: Math.round(ih * sw / iw), lab: (it.parentElement && it.parentElement !== ov ? (it.parentElement.querySelector('span') || {}).textContent : '') || '' }; });
      const rows = []; for (let i = 0; i < cells.length; i += cols) rows.push(cells.slice(i, i + cols));
      const rh = rows.map(r => Math.max(...r.map(c => c.h)) + 16), H = rh.reduce((a, b) => a + b, 0) + 4;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.min(H, 8000); const g = cv.getContext('2d');
      g.fillStyle = ov.style.background || '#444'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false; g.font = '11px monospace'; g.fillStyle = '#fff';
      let y = 2; rows.forEach((r, ri) => { r.forEach((c, ci) => { const x = ci * cw + 3; g.fillStyle = '#fff'; g.fillText(c.lab.slice(0, 60), x, y + 11); try { g.drawImage(c.it, x, y + 14, c.w, c.h); } catch (e) {} }); y += rh[ri]; });
      shot = cv.toDataURL('image/png');
    }
  } catch (e) { shot = ''; }
  const sh = document.createElement('pre'); sh.id = '__shot'; sh.style.display = 'none'; sh.textContent = shot; document.body.appendChild(sh);
  const pre = document.createElement('pre'); pre.id = '__out'; pre.style.display = 'none';
  pre.textContent = JSON.stringify({ errs: window.__errs, out });
  document.body.appendChild(pre);
}, 250));
</script>""" % code
page = src.replace('</body>', inj + '</body>', 1) if '</body>' in src else src + inj
pth = os.path.join(OUTDIR, name + '.html')
open(pth, 'w', encoding='utf-8').write(page)
url = file_url(pth)
prof = tempfile.mkdtemp(prefix='at_prof_')
base = [CHROME] + extra_flags() + ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
        '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', f'--user-data-dir={prof}',
        f'--window-size={w},{h}', f'--virtual-time-budget={vtb}']
dom = ''
for attempt in range(2):                       # einmal wiederholen, falls der erste Start hängt
    try:
        dom = subprocess.run(base + ['--dump-dom', url], capture_output=True, timeout=int(os.environ.get('AT_TIMEOUT', '240'))).stdout.decode('utf-8', 'replace'); break
    except subprocess.TimeoutExpired:
        prof = tempfile.mkdtemp(prefix='at_prof_'); base = [b if not b.startswith('--user-data-dir=') else f'--user-data-dir={prof}' for b in base]
m = re.search(r'<pre id="__out"[^>]*>(.*?)</pre>', dom, re.S)
out = H.unescape(m.group(1)) if m else 'NO OUTPUT'
sys.stdout.buffer.write((out + '\n').encode('utf-8'))
png = os.path.join(OUTDIR, name + '.png')
ms = re.search(r'<pre id="__shot"[^>]*>data:image/png;base64,([^<]+)</pre>', dom)
if ms:
    import base64; open(png, 'wb').write(base64.b64decode(ms.group(1)))
elif not os.environ.get('AT_NOSHOT'):
    subprocess.run(base + ['--run-all-compositor-stages-before-draw', f'--screenshot={png}', url], capture_output=True, timeout=600)
