// ===================== Marktreife-Paket (Dez. 2026) =====================
// Schneller Start ohne fremde Server (3D erst bei Bedarf, eigenes Pixel-Logo statt Web-Schrift), einheitliches
// Vektor-Symbolset, hochwertigere Klänge und Kino-Effekte im Rennen. Letztes Modul im Build, nur Hüllen.

// ---------- 1) 3D-Bibliothek erst laden, wenn jemand die 3D-Ansicht öffnet (spart ~600 KB beim Start) ----------
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
let _threeP = null;
function loadThree() {
  if (typeof THREE !== 'undefined') return Promise.resolve();
  if (_threeP) return _threeP;
  _threeP = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = THREE_URL; s.async = true;
    s.onload = () => (typeof THREE !== 'undefined' ? res() : rej(new Error('THREE fehlt')));
    s.onerror = () => { _threeP = null; s.remove(); rej(new Error('Netz')); };
    document.head.appendChild(s);
  });
  return _threeP;
}
{
  const _o3 = open3D;
  open3D = function (design) {
    if (typeof THREE !== 'undefined') return _o3(design);
    toast(`${ico('car')} 3D-Ansicht wird geladen …`, '', 1800);
    loadThree().then(() => _o3(design)).catch(() => toast('Die 3D-Ansicht braucht beim ersten Öffnen Internet.', 'bad', 5000));
  };
}

// ---------- 2) Pixel-Logo aus der eigenen 5x7-Schrift: Kontur, 3D-Tiefe, Goldverlauf (keine Web-Schrift nötig) ----------
function pixelLogoURL(text, p = 12, gap = 3, depth = 2) {
  const n = text.length, step = 5 + gap, gw = n * step - gap, pad = 2, W = (gw + pad * 2) * p, H = (7 + depth + pad * 2) * p;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const M = (cx, cy) => { if (cy < 0 || cy > 6 || cx < 0 || cx >= gw) return false; const i = Math.floor(cx / step), b = cx % step; if (b > 4) return false; return !!(glyphHD(text[i])[cy] & (16 >> b)); };
  const bot = Array.from({ length: gw }, (_, cx) => { for (let cy = 6; cy >= 0; cy--) if (M(cx, cy)) return cy; return -9; });
  const E = (cx, cy) => (cx < 0 || cx >= gw || M(cx, cy) ? 0 : (cy > bot[cx] && cy - bot[cx] <= depth ? cy - bot[cx] : 0));   // Tiefe nur unter dem unteren Rand (Innenräume bleiben frei)
  const U = (cx, cy) => M(cx, cy) || E(cx, cy) > 0;
  const X = cx => (pad + cx) * p, Y = cy => (pad + cy) * p;
  for (let cy = -1; cy <= 7 + depth; cy++) for (let cx = -1; cx <= gw; cx++) {
    if (M(cx, cy)) continue;
    const e = E(cx, cy);
    if (e) { g.fillStyle = e === 1 ? '#8a3a7e' : '#4e1f52'; g.fillRect(X(cx), Y(cy), p, p); continue; }
    if (U(cx - 1, cy) || U(cx + 1, cy) || U(cx, cy - 1) || U(cx, cy + 1)) { g.fillStyle = '#1a0a1e'; g.fillRect(X(cx), Y(cy), p, p); }
  }
  const rows = ['#fffbea', '#ffe9ad', '#ffd88a', '#ffc76a', '#fbb253', '#f39d42', '#e88634'];
  for (let cy = 0; cy < 7; cy++) for (let cx = 0; cx < gw; cx++) if (M(cx, cy)) {
    g.fillStyle = rows[cy]; g.fillRect(X(cx), Y(cy), p, p);
    if (!M(cx, cy - 1)) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(X(cx), Y(cy), p, Math.max(1, Math.round(p / 4))); }
    if (!M(cx - 1, cy)) { g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(X(cx), Y(cy), Math.max(1, Math.round(p / 5)), p); }
  }
  return { url: cv.toDataURL('image/png'), w: W, h: H, cv };
}
let _logoURL = null;
{
  const _st = showTitle;
  showTitle = function () {
    _st.apply(this, arguments);
    const L = $('#title .ttl-logo'); if (!L) return;
    // Pixelgrösse passend zum Bildschirm wählen, damit jeder Logo-Pixel gleich gross und gestochen scharf ist
    const dpr = window.devicePixelRatio || 1, short = Math.min(innerWidth, innerHeight * 1.9), cssW = Math.min(innerWidth * 0.74, 760, short * 0.74);
    const cells = 10 * 8 - 3 + 4, px = Math.max(3, Math.floor(cssW * dpr / cells));
    if (!_logoURL || _logoURL.p !== px) _logoURL = Object.assign(pixelLogoURL('AUTOTYCOON', px), { p: px });
    const u = _logoURL.url, w = Math.round(_logoURL.w / dpr);
    L.classList.add('img-logo');
    L.innerHTML = `<span class="lg-wrap"><img class="lg-img" src="${u}" alt="AutoTycoon" style="width:${w}px"><i class="lg-shine" style="-webkit-mask-image:url('${u}');mask-image:url('${u}')"></i></span><small>BAUEN · TUNEN · RENNEN</small>`;
  };
}

// ---------- 3) Einheitliches Vektor-Symbolset (scharf auf jedem Bildschirm) statt 8x8-Pixelbilder ----------
function gearPath(cx, cy, n, ro, ri, tw) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, h = tw / 2;
    const pts = [[a - h * 1.25, ri], [a - h * 0.7, ro], [a + h * 0.7, ro], [a + h * 1.25, ri]];
    for (const [aa, r] of pts) d += (d ? 'L' : 'M') + (cx + Math.cos(aa) * r).toFixed(2) + ' ' + (cy + Math.sin(aa) * r).toFixed(2);
    const a2 = a + h * 1.25, a3 = (i + 1) / n * Math.PI * 2 - h * 1.25;
    d += `A${ri} ${ri} 0 0 1 ${(cx + Math.cos(a3) * ri).toFixed(2)} ${(cy + Math.sin(a3) * ri).toFixed(2)}`;
    void a2;
  }
  return d + 'Z';
}
const OL = 'stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"';
const SVG_ICONS = {
  money: `<rect x="2" y="6" width="20" height="12" rx="2.2" fill="#34c26f" stroke="#0d3a20" ${OL}/><rect x="4.4" y="8.3" width="15.2" height="7.4" rx="1.2" fill="none" stroke="#a6f4c0" stroke-width="1"/><circle cx="12" cy="12" r="3.2" fill="#a6f4c0"/><path d="M13.1 10.5c-.3-.4-.8-.6-1.4-.5-.7.1-1 .5-1 1 0 1.2 2.6.8 2.6 2 0 .6-.5 1-1.2 1-.6 0-1.2-.2-1.5-.7M12 9.3v5.4" fill="none" stroke="#14572f" stroke-width="1" stroke-linecap="round"/>`,
  level: `<path d="M12 2.5l7.5 3v6.2c0 4.6-3.2 8-7.5 9.8-4.3-1.8-7.5-5.2-7.5-9.8V5.5z" fill="#ffcd75" stroke="#5a3a0a" ${OL}/><path d="M8 13.4l4-3.6 4 3.6M8 16.8l4-3.6 4 3.6" fill="none" stroke="#8a4b08" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 4.3l5.6 2.2" stroke="#fff6d8" stroke-width="1" stroke-linecap="round" opacity=".85"/>`,
  rp: `<path d="M10 3.2v5L5.1 17.1c-.9 1.6.3 3.6 2.1 3.6h9.6c1.8 0 3-2 2.1-3.6L14 8.2v-5z" fill="#e8f6ff" stroke="#0d2a3a" ${OL}/><path d="M7.6 14.4h8.8l2 3.4c.5.9-.1 1.9-1.1 1.9H6.7c-1 0-1.6-1-1.1-1.9z" fill="#3ad0e8"/><path d="M8.8 3.2h6.4" stroke="#0d2a3a" stroke-width="1.6" stroke-linecap="round"/><circle cx="10.6" cy="16.8" r="1" fill="#e8fdff"/><circle cx="13.6" cy="15.7" r=".7" fill="#e8fdff"/>`,
  rep: `<path d="M7 2.5h4l1.6 5-3.2 1.4zM17 2.5h-4l-1.6 5 3.2 1.4z" fill="#e8475f" stroke="#5a1020" stroke-width="1" stroke-linejoin="round"/><circle cx="12" cy="14.5" r="6.6" fill="#ffcd75" stroke="#5a3a0a" ${OL}/><circle cx="12" cy="14.5" r="4.5" fill="none" stroke="#e0a040" stroke-width="1"/><path d="M12 11.4l1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z" fill="#fff3c4"/>`,
  date: `<rect x="3.5" y="5" width="17" height="15.5" rx="2.2" fill="#f4f6fb" stroke="#1a1c2c" ${OL}/><path d="M3.5 7.2c0-1.2 1-2.2 2.2-2.2h12.6c1.2 0 2.2 1 2.2 2.2V10h-17z" fill="#e8475f" stroke="#1a1c2c" stroke-width="1.3"/><path d="M8 3v4M16 3v4" stroke="#1a1c2c" stroke-width="1.7" stroke-linecap="round"/><g fill="#8a93a8"><rect x="6.4" y="12.3" width="2.4" height="2.2" rx=".4"/><rect x="10.8" y="12.3" width="2.4" height="2.2" rx=".4"/><rect x="15.2" y="12.3" width="2.4" height="2.2" rx=".4"/><rect x="6.4" y="16" width="2.4" height="2.2" rx=".4"/></g><rect x="10.8" y="16" width="2.4" height="2.2" rx=".4" fill="#e8475f"/>`,
  home: `<path d="M5.5 10.6V20h13v-9.4" fill="#f4f6fb" stroke="#1a1c2c" ${OL}/><path d="M2.8 11.6L12 3.6l9.2 8" fill="none" stroke="#1a1c2c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.8 11.6L12 3.6l9.2 8" fill="none" stroke="#e8475f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="10" y="13.6" width="4" height="6.4" rx=".8" fill="#5cb8ff" stroke="#1a1c2c" stroke-width="1"/>`,
  car: `<path d="M2.4 15.4v-2.1c0-.9.6-1.6 1.4-1.8l2.9-.8 2.7-3.2c.4-.5 1-.7 1.6-.7h4.5c.7 0 1.3.3 1.7.8l2.4 2.9 1.5.4c.9.2 1.5 1 1.5 1.9v2.6c0 .5-.4.9-.9.9H3.3c-.5 0-.9-.4-.9-.9z" fill="#4f8ef7" stroke="#0d1a3a" ${OL}/><path d="M8.6 10.6l2-2.4c.2-.3.5-.4.9-.4h1.8v2.8zM14.5 7.8h1c.4 0 .7.2.9.4l1.9 2.4h-3.8z" fill="#bfe3ff"/><circle cx="7" cy="16.4" r="2.7" fill="#1a1c2c"/><circle cx="7" cy="16.4" r="1.1" fill="#c8ccd8"/><circle cx="17.3" cy="16.4" r="2.7" fill="#1a1c2c"/><circle cx="17.3" cy="16.4" r="1.1" fill="#c8ccd8"/><path d="M20.4 12.7h.9" stroke="#ffe08a" stroke-width="1.4" stroke-linecap="round"/><path d="M2.8 12.6h1" stroke="#ff4b55" stroke-width="1.4" stroke-linecap="round"/>`,
  engine: `<rect x="4" y="8.5" width="14" height="9.6" rx="1.6" fill="#9aa3b8" stroke="#1a1c2c" ${OL}/><rect x="6.5" y="5" width="9" height="3.5" rx="1" fill="#c8ccd8" stroke="#1a1c2c" stroke-width="1.2"/><path d="M18 11h2.3v4.2H18M4 12H2v3h2" fill="#7a849a" stroke="#1a1c2c" stroke-width="1.2" stroke-linejoin="round"/><path d="M7.5 11.5v3.6M11 11.5v3.6M14.5 11.5v3.6" stroke="#4a5266" stroke-width="1.7" stroke-linecap="round"/><circle cx="11" cy="6.8" r=".9" fill="#e8475f"/>`,
  seat: `<path d="M7.6 4.3c0-1 .8-1.8 1.8-1.8h3.6c1 0 1.8.9 1.8 1.9l-.7 9.3H8.5z" fill="#e8475f" stroke="#3a0d16" ${OL}/><path d="M6.4 14h10.4c1 0 1.8.8 1.8 1.8v1.4c0 .8-.6 1.4-1.4 1.4H7.6c-.8 0-1.5-.6-1.5-1.4z" fill="#c42840" stroke="#3a0d16" ${OL}/><path d="M10 5.5v6.2M12.5 5.5v6.2" stroke="#ff9aa8" stroke-width=".9" stroke-linecap="round"/><path d="M9 18.6l-1 2.6M15.6 18.6l1 2.6" stroke="#1a1c2c" stroke-width="1.7" stroke-linecap="round"/>`,
  list: `<rect x="5" y="4" width="14" height="17" rx="2" fill="#f4f6fb" stroke="#1a1c2c" ${OL}/><rect x="9" y="2.5" width="6" height="3.3" rx="1" fill="#8a93a8" stroke="#1a1c2c" stroke-width="1.1"/><path d="M8.2 10h7.6M8.2 13.5h7.6M8.2 17h5" stroke="#4f8ef7" stroke-width="1.7" stroke-linecap="round"/>`,
  factory: `<path d="M2.5 20.5V11l5 3v-3l5 3v-3l5 3V4.5H21v16z" fill="#ef7d57" stroke="#3a1608" ${OL}/><rect x="5" y="16" width="2.4" height="2.4" fill="#ffe08a"/><rect x="10" y="16" width="2.4" height="2.4" fill="#ffe08a"/><rect x="15" y="16" width="2.4" height="2.4" fill="#ffe08a"/><circle cx="19.2" cy="2.6" r="1.3" fill="#c8ccd8"/>`,
  market: `<rect x="3" y="13" width="4" height="7.5" rx="1" fill="#5cb8ff" stroke="#0d1a3a" stroke-width="1.2"/><rect x="10" y="9.5" width="4" height="11" rx="1" fill="#4f8ef7" stroke="#0d1a3a" stroke-width="1.2"/><rect x="17" y="6.5" width="4" height="14" rx="1" fill="#34c26f" stroke="#0d3a20" stroke-width="1.2"/><path d="M3.5 9.6l6-4.4 4 2.5 6.4-5" fill="none" stroke="#1a1c2c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.5 9.6l6-4.4 4 2.5 6.4-5M17 2.5h3.2v3.1" fill="none" stroke="#ffcd75" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  research: `<path d="M12 2.8c-3.8 0-6.6 2.9-6.6 6.5 0 2.4 1.2 4 2.6 5.3.7.7 1.1 1.5 1.1 2.4v.6h5.8V17c0-.9.4-1.7 1.1-2.4 1.4-1.3 2.6-2.9 2.6-5.3 0-3.6-2.8-6.5-6.6-6.5z" fill="#ffe08a" stroke="#5a3a0a" ${OL}/><path d="M9.3 19.6h5.4M10 21.6h4" stroke="#5a6278" stroke-width="1.7" stroke-linecap="round"/><path d="M9.4 8.4c.3-1.6 1.5-2.7 3-2.9" fill="none" stroke="#fffbe8" stroke-width="1.3" stroke-linecap="round"/>`,
  race: `<defs><clipPath id="f"><path d="M5.6 3.9c3-1.4 5.4 1.2 8.4 0 2.2-.9 3.8-.6 5.6.2v9c-1.8-.8-3.4-1.1-5.6-.2-3 1.2-5.4-1.4-8.4 0z"/></clipPath></defs><path d="M5.6 3.9c3-1.4 5.4 1.2 8.4 0 2.2-.9 3.8-.6 5.6.2v9c-1.8-.8-3.4-1.1-5.6-.2-3 1.2-5.4-1.4-8.4 0z" fill="#f4f6fb"/><g clip-path="url(#f)" fill="#1a1c2c"><rect x="5.6" y="1" width="3.5" height="4.4"/><rect x="12.6" y="1" width="3.5" height="4.4"/><rect x="9.1" y="5.4" width="3.5" height="3.6"/><rect x="16.1" y="5.4" width="3.5" height="3.6"/><rect x="5.6" y="9" width="3.5" height="4.5"/><rect x="12.6" y="9" width="3.5" height="4.5"/></g><path d="M5.6 3.9c3-1.4 5.4 1.2 8.4 0 2.2-.9 3.8-.6 5.6.2v9c-1.8-.8-3.4-1.1-5.6-.2-3 1.2-5.4-1.4-8.4 0z" fill="none" stroke="#1a1c2c" ${OL}/><path d="M5 21.2V3" stroke="#1a1c2c" stroke-width="2" stroke-linecap="round"/>`,
  trophy: `<path d="M7 3.5h10v5.2c0 3-2.2 5.3-5 5.3s-5-2.3-5-5.3z" fill="#ffcd75" stroke="#5a3a0a" ${OL}/><path d="M7 5.5H4.5v1.6c0 1.9 1.3 3.3 3.1 3.6M17 5.5h2.5v1.6c0 1.9-1.3 3.3-3.1 3.6" fill="none" stroke="#5a3a0a" stroke-width="1.3"/><path d="M10.6 14v3.2h2.8V14" fill="#e0a040" stroke="#5a3a0a" stroke-width="1.2"/><rect x="7.5" y="17.2" width="9" height="3.3" rx="1" fill="#8a5a3c" stroke="#3a1a08" stroke-width="1.2"/><path d="M9.3 5.6v3c0 1.4.7 2.5 1.7 3" fill="none" stroke="#fff3c4" stroke-width="1.1" stroke-linecap="round"/>`,
  cup: `<path d="M7 3.5h10v5.2c0 3-2.2 5.3-5 5.3s-5-2.3-5-5.3z" fill="#dfe5f0" stroke="#3a4256" ${OL}/><path d="M7 5.5H4.5v1.6c0 1.9 1.3 3.3 3.1 3.6M17 5.5h2.5v1.6c0 1.9-1.3 3.3-3.1 3.6" fill="none" stroke="#3a4256" stroke-width="1.3"/><path d="M10.6 14v3.2h2.8V14" fill="#a8b2c6" stroke="#3a4256" stroke-width="1.2"/><rect x="7.5" y="17.2" width="9" height="3.3" rx="1" fill="#4f8ef7" stroke="#0d1a3a" stroke-width="1.2"/><path d="M9.3 5.6v3c0 1.4.7 2.5 1.7 3" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`,
  play: `<circle cx="12" cy="12" r="9.2" fill="#34c26f" stroke="#0d3a20" ${OL}/><path d="M10 8l6 4-6 4z" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>`,
  lock: `<path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="#1a1c2c" stroke-width="3.6"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="#b8c0d0" stroke-width="2"/><rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="#ffcd75" stroke="#5a3a0a" ${OL}/><circle cx="12" cy="14.8" r="1.5" fill="#5a3a0a"/><path d="M12 15.6v2.3" stroke="#5a3a0a" stroke-width="1.5" stroke-linecap="round"/>`,
  check: `<circle cx="12" cy="12" r="9.2" fill="#34c26f" stroke="#0d3a20" ${OL}/><path d="M7.6 12.3l3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  box: `<path d="M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4z" fill="#c8915a" stroke="#3a2410" ${OL}/><path d="M3.5 7.5L12 11.5l8.5-4M12 11.5v9" fill="none" stroke="#3a2410" stroke-width="1.2" stroke-linejoin="round"/><path d="M7.8 5.5l8.4 4v3" fill="none" stroke="#f0d0a0" stroke-width="1.5"/>`,
  ad: `<path d="M4 9.5h3.5l8-4.8v14.6l-8-4.8H4c-.8 0-1.4-.6-1.4-1.4v-2.2c0-.8.6-1.4 1.4-1.4z" fill="#ef7d57" stroke="#3a1608" ${OL}/><path d="M6.5 14.5l1.3 5h2.6l-1-4.2" fill="#c8ccd8" stroke="#1a1c2c" stroke-width="1.1" stroke-linejoin="round"/><path d="M18.2 9.2c.9.8 1.3 1.8 1.3 2.8s-.4 2-1.3 2.8M20.4 7c1.4 1.4 2.1 3.1 2.1 5s-.7 3.6-2.1 5" fill="none" stroke="#ffcd75" stroke-width="1.6" stroke-linecap="round"/>`,
  wrench: `<path d="M14.8 3.2a5 5 0 00-4.6 6.9L3.6 16.7a2 2 0 002.8 2.8L13 12.9a5 5 0 006.9-4.6l-2.9 2.1-2.6-.8-.8-2.6z" fill="#d8dde8" stroke="#1a1c2c" ${OL}/><circle cx="5.4" cy="18.4" r=".9" fill="#5a6278"/>`,
  star: `<path d="M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.1l-5.7 3 1.2-6.3-4.6-4.4 6.3-.8z" fill="#ffcd75" stroke="#5a3a0a" ${OL}/><path d="M12 6l1.5 3.1" stroke="#fff3c4" stroke-width="1.2" stroke-linecap="round"/>`,
  fire: `<path d="M12 2.5c.5 3-2.6 4.6-4 7.2-1.6 2.9-.9 6.5 1.8 8.5 1 .8 2.2 1.2 3.4 1.3 4 .2 6.9-3.2 6.4-7.1-.3-2.6-2-4.3-2.6-6.6-.6 1.4-1.5 2.3-2.7 2.8C14.6 6.4 14 4 12 2.5z" fill="#ef7d57" stroke="#3a1608" ${OL}/><path d="M12.6 11.5c-.2 1.6-2.3 2.4-2.3 4.6 0 1.6 1.2 2.8 2.7 2.8s2.8-1.2 2.6-2.9c-.1-1.6-1.4-2.4-1.6-4-.5.5-.9.6-1.4-.5z" fill="#ffe08a"/>`,
  nos: `<rect x="8" y="6.5" width="8" height="15" rx="3" fill="#4f8ef7" stroke="#0d1a3a" ${OL}/><rect x="10" y="3" width="4" height="3.8" rx=".8" fill="#c8ccd8" stroke="#1a1c2c" stroke-width="1.1"/><path d="M14 4.2h3" stroke="#1a1c2c" stroke-width="1.5" stroke-linecap="round"/><rect x="8.7" y="11" width="6.6" height="4" fill="#f4f6fb"/><path d="M10 12.2v1.6l1.2-1.6v1.6M12.4 12.2h.9v1.6h-.9zM15 12.2h-1v.8h1v.8h-1" fill="none" stroke="#c42840" stroke-width=".55"/><path d="M10 8.5v1.5M10 16.5v3" stroke="#bfe3ff" stroke-width="1" stroke-linecap="round" opacity=".8"/>`,
  gem: `<polygon points="5,3 19,3 23,9 12,22 1,9" fill="#5cc6f2" stroke="#0d4f86" ${OL}/><polygon points="5,3 8,9 1,9" fill="#f2feff"/><polygon points="19,3 16,9 23,9" fill="#8fe0ff"/><polygon points="8,9 12,3 16,9" fill="#e0fcff"/><polygon points="1,9 12,22 8,9" fill="#3cb2ee"/><polygon points="23,9 12,22 16,9" fill="#1e7fc4"/><polygon points="8,9 16,9 12,22" fill="#2aa0e0"/><polygon points="5,3 19,3 23,9 12,22 1,9" fill="none" stroke="#0d4f86" ${OL}/>`,
  dyno: `<circle cx="12" cy="13" r="9" fill="#262b44" stroke="#0d0f1a" ${OL}/><path d="M5.6 16.6a7 7 0 0112.8-6" fill="none" stroke="#34c26f" stroke-width="2.1" stroke-linecap="round"/><path d="M18.4 10.6a7 7 0 01.1 6" fill="none" stroke="#e8475f" stroke-width="2.1" stroke-linecap="round"/><path d="M12 13l4.2-4" stroke="#ffcd75" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="13" r="1.7" fill="#c8ccd8"/>`,
  user: `<circle cx="12" cy="8.2" r="4.2" fill="#ffd8b0" stroke="#3a2410" ${OL}/><path d="M4 20.5c.6-4.2 3.8-6.8 8-6.8s7.4 2.6 8 6.8z" fill="#4f8ef7" stroke="#0d1a3a" ${OL}/>`,
  gear: `<path d="${gearPath(12, 12, 8, 10, 7.4, 0.42)}" fill="#b8c0d0" stroke="#1a1c2c" ${OL}/><circle cx="12" cy="12" r="3.2" fill="#262b44" stroke="#1a1c2c" stroke-width="1.2"/>`,
  crown: `<path d="M3 8l4.5 4.2L12 5l4.5 7.2L21 8l-1.8 10.5H4.8z" fill="#ffcd75" stroke="#5a3a0a" ${OL}/><rect x="4.8" y="18.5" width="14.4" height="2.5" rx=".8" fill="#e0a040" stroke="#5a3a0a" stroke-width="1.2"/><circle cx="12" cy="13.5" r="1.4" fill="#e8475f"/><circle cx="7.6" cy="15" r="1" fill="#5cb8ff"/><circle cx="16.4" cy="15" r="1" fill="#5cb8ff"/>`,
  duel: `<path d="M4 4l10 10M20 4L10 14" stroke="#1a1c2c" stroke-width="3.8" stroke-linecap="round"/><path d="M4 4l10 10M20 4L10 14" stroke="#e8edf6" stroke-width="2.2" stroke-linecap="round"/><path d="M12.3 15.7l3.4-3.4M8.3 12.3l3.4 3.4" stroke="#1a1c2c" stroke-width="3.4" stroke-linecap="round"/><path d="M12.3 15.7l3.4-3.4M8.3 12.3l3.4 3.4" stroke="#ffcd75" stroke-width="1.9" stroke-linecap="round"/><path d="M14.6 14.6l2.8 2.8M9.4 14.6l-2.8 2.8" stroke="#8a5a3c" stroke-width="2.2" stroke-linecap="round"/><circle cx="18.3" cy="18.3" r="1.6" fill="#ffcd75" stroke="#5a3a0a" stroke-width=".9"/><circle cx="5.7" cy="18.3" r="1.6" fill="#ffcd75" stroke="#5a3a0a" stroke-width=".9"/>`,
  map: `<path d="M3 5.5l5.5-2 7 2 5.5-2v15l-5.5 2-7-2-5.5 2z" fill="#a6e0a0" stroke="#1a3a1a" ${OL}/><path d="M8.5 3.5v15M15.5 5.5v15" stroke="#1a3a1a" stroke-width="1.1"/><path d="M10.4 9.6c1.5 1 3 .2 4.1 1.6" fill="none" stroke="#e8475f" stroke-width="1.5" stroke-dasharray="1.4 1.2" stroke-linecap="round"/>`,
  magnet: `<path d="M5 4h4.5v8.5a2.5 2.5 0 005 0V4H19v8.5a7 7 0 01-14 0z" fill="#e8475f" stroke="#3a0d16" ${OL}/><path d="M5 4h4.5v3.6H5zM14.5 4H19v3.6h-4.5z" fill="#d8dde8" stroke="#3a0d16" stroke-width="1.1"/>`,
  brain: `<path d="M4.5 4.5h15c1 0 1.8.8 1.8 1.8v8.4c0 1-.8 1.8-1.8 1.8H11l-4.5 3.8v-3.8h-2c-1 0-1.8-.8-1.8-1.8V6.3c0-1 .8-1.8 1.8-1.8z" fill="#c38bff" stroke="#2a0d4a" ${OL}/><path d="M12 6.6l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#fff"/>`,
  bell: `<path d="M12 3c-3.3 0-5.8 2.6-5.8 5.9v3.6L4.4 16c-.4.7.1 1.5.9 1.5h13.4c.8 0 1.3-.8.9-1.5l-1.8-3.5V8.9C17.8 5.6 15.3 3 12 3z" fill="#ffcd75" stroke="#5a3a0a" ${OL}/><path d="M9.8 18.8a2.3 2.3 0 004.4 0" fill="#e0a040" stroke="#5a3a0a" stroke-width="1.2"/><path d="M8.6 8.6c.2-1.5 1.2-2.6 2.6-3" fill="none" stroke="#fff3c4" stroke-width="1.2" stroke-linecap="round"/>`,
  menu: `<path d="M4 7h16M4 12h16M4 17h16" stroke="#1a1c2c" stroke-width="3.6" stroke-linecap="round"/><path d="M4 7h16M4 12h16M4 17h16" stroke="#f4f6fb" stroke-width="2.2" stroke-linecap="round"/>`
};
const _svgIco = {};
{
  const _iu = iconURL;
  iconURL = function (name) {
    const s = SVG_ICONS[name]; if (!s) return _iu(name);
    return _svgIco[name] || (_svgIco[name] = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${s}</svg>`));
  };
  document.head.insertAdjacentHTML('beforeend', `<style>:root{--lock-ico:url("${iconURL('lock')}")}</style>`);
}

// ---------- 4) Klänge: weich, mit kleinem Raumhall statt harter Rechteck-Pieptöne ----------
const UIA = { ac: null, bus: null, noise: null };
function uiBus() {
  const ac = sfxCtx(); if (!ac) return null;
  if (UIA.bus && UIA.ac === ac) return UIA.bus;
  const inp = ac.createGain(), dry = ac.createGain(), comp = ac.createDynamicsCompressor(), out = ac.createGain();
  comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.003; comp.release.value = 0.18; out.gain.value = 0.9;
  const dl = ac.createDelay(0.5), fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain();
  dl.delayTime.value = 0.12; fb.gain.value = 0.25; lp.type = 'lowpass'; lp.frequency.value = 3000; wet.gain.value = 0.2;
  inp.connect(dry); dry.connect(comp); inp.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(comp);
  comp.connect(out); out.connect(ac.destination);
  const n = Math.floor(ac.sampleRate * 0.6), nb = ac.createBuffer(1, n, ac.sampleRate), d = nb.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  UIA.ac = ac; UIA.bus = inp; UIA.noise = nb;
  return inp;
}
function uiTone(f, dur, o = {}) {
  const bus = uiBus(), ac = UIA.ac; if (!bus) return;
  const t0 = ac.currentTime + (o.at || 0), osc = ac.createOscillator(), g = ac.createGain(), v = o.vol || 0.06;
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t0); if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(bus); osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function uiNoise(dur, o = {}) {
  const bus = uiBus(), ac = UIA.ac; if (!bus) return;
  const t0 = ac.currentTime + (o.at || 0), src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = UIA.noise; bp.type = 'bandpass'; bp.Q.value = o.q || 0.8;
  bp.frequency.setValueAtTime(o.f0 || 800, t0); bp.frequency.exponentialRampToValueAtTime(o.f1 || 3000, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(o.vol || 0.05, t0 + dur * (o.peak || 0.35)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bp); bp.connect(g); g.connect(bus); src.start(t0, Math.random() * 0.2); src.stop(t0 + dur + 0.02);
}
const UI_SFX = {
  click: () => { uiTone(1500, 0.05, { vol: 0.08, f2: 950 }); uiNoise(0.025, { vol: 0.025, f0: 4500, f1: 7000, q: 1.2 }); },
  good: () => { uiTone(880, 0.2, { type: 'triangle', vol: 0.05 }); uiTone(1320, 0.3, { vol: 0.045, at: 0.07 }); },
  bad: () => { uiTone(220, 0.24, { type: 'triangle', vol: 0.07, f2: 140 }); uiTone(165, 0.3, { vol: 0.05, at: 0.05, f2: 110 }); },
  cash: () => { [2093, 2637, 3136].forEach((f, i) => uiTone(f, 0.18, { vol: 0.035, at: i * 0.045 })); uiNoise(0.06, { vol: 0.012, f0: 6000, f1: 9000 }); },
  level: () => { [523, 659, 784, 1047].forEach((f, i) => uiTone(f, 0.22, { type: 'triangle', vol: 0.05, at: i * 0.08 })); [1047, 1319, 1568].forEach(f => uiTone(f, 0.9, { vol: 0.03, at: 0.34, a: 0.03 })); },
  goal: () => { [784, 988, 1175].forEach((f, i) => uiTone(f, 0.22, { type: 'triangle', vol: 0.05, at: i * 0.075 })); },
  buy: () => { uiTone(660, 0.09, { type: 'triangle', vol: 0.05 }); uiTone(990, 0.22, { vol: 0.05, at: 0.06 }); UI_SFX.cash(); },
  vs: () => { uiNoise(0.32, { vol: 0.05, f0: 300, f1: 3200, peak: 0.6 }); uiTone(98, 0.5, { vol: 0.12, f2: 46, at: 0.26 }); uiNoise(0.18, { vol: 0.04, f0: 2000, f1: 400, at: 0.26 }); },
  pop: () => { uiTone(520, 0.1, { vol: 0.08, f2: 1300 }); uiNoise(0.08, { vol: 0.045, f0: 2500, f1: 6000 }); },
  win: () => { uiNoise(0.25, { vol: 0.04, f0: 400, f1: 4000 }); [523, 659, 784].forEach((f, i) => uiTone(f, 0.35, { type: 'triangle', vol: 0.05, at: 0.05 + i * 0.06 })); uiTone(1047, 0.9, { vol: 0.04, at: 0.25, a: 0.02 }); },
  lose: () => { uiTone(330, 0.35, { type: 'triangle', vol: 0.05, f2: 220 }); uiTone(247, 0.5, { vol: 0.045, at: 0.18, f2: 165 }); }
};
sfx = function (kind) {
  if (!SFX.on) return;
  try { const f = UI_SFX[kind]; if (f) f(); } catch (e) { /* ohne Ton weiter */ }
};
{
  const _ve = vsEnhance;
  vsEnhance = function (oppId) {
    const fresh = !!$('#modal .prep') && !$('#modal .mbox.still');
    const r = _ve(oppId); if (fresh) sfx('vs'); return r;
  };
  const _cb = confettiBurst;
  confettiBurst = function (host, n) { if (host && !aaaLow()) sfx('pop'); return _cb(host, n); };
}

// ---------- 5) Rennen wie im Kino: Balken in der Zeitlupe, Ruck beim Start, Blitz beim perfekten Schalten, grosses Ergebnis ----------
const cinePulse = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
function raceCine() {
  const R = RACE; if (!R || R.cruise || R.loading) return;
  let C = R._cine;
  if (!C || !C.el.isConnected) {
    const st = $('#race .rstage'); if (!st) return;
    st.insertAdjacentHTML('beforeend', '<div class="cine"><i class="cb t"></i><i class="cb b"></i><i class="cine-fl"></i><i class="cine-edge"></i><div class="cine-txt"></div></div>');
    C = R._cine = { el: st.querySelector('.cine'), cv: $('#racecv'), shifts: 0, launched: false, fin: false, done: false, nos: false, lb: null };
  }
  const lb = !!((R.photo && !R.photoEnd) || (R.done && !R.resultShown));
  if (C.lb !== lb) { C.lb = lb; C.el.classList.toggle('lb', lb); }
  if (!C.launched && R.pv.launched) { C.launched = true; if (!R.p.foul) cinePulse(C.cv, 'kick'); }
  const n = R.p.shifts.length;
  if (n > C.shifts) { C.shifts = n; if (R.p.shifts[n - 1] === 'perfect') cinePulse(C.el.querySelector('.cine-edge'), 'go'); }
  const nos = R.pv.nosT > 0; if (nos && !C.nos) { cinePulse(C.cv, 'nos'); cinePulse(C.el.querySelector('.cine-edge'), 'nos'); } C.nos = nos;
  if (!C.fin && R.p.fin) { C.fin = true; cinePulse(C.el.querySelector('.cine-fl'), 'go'); }
  if (!C.done && R.done) {
    C.done = true;
    const win = typeof playerWins === 'function' && playerWins(), duel = !!R.cfg.duel;
    const t = R.p.foul ? 'FRÜHSTART' : R.p.blown ? 'MOTORSCHADEN' : win ? (duel ? 'RUNDE GEWONNEN' : 'SIEG') : (duel ? 'RUNDE VERLOREN' : 'NIEDERLAGE');
    const tx = C.el.querySelector('.cine-txt');
    tx.innerHTML = `<b>${t}</b>${R.p.et && !R.p.foul ? `<span>${R.p.et.toFixed(3)} s</span>` : ''}`;
    tx.className = 'cine-txt ' + (win ? 'win' : 'lose'); cinePulse(tx, 'show');
    sfx(win ? 'win' : 'lose');
  }
  if (C.done && R.resultShown && !C.hid) { C.hid = true; C.el.querySelector('.cine-txt').classList.remove('show'); }
}
{
  const _dr = drawRace;
  drawRace = function () { const r = _dr.apply(this, arguments); try { raceCine(); } catch (e) { /* Effekte sind Beiwerk */ } return r; };
}

// ---------- 5b) Datenschutz kurz erklärt + Version (im Spiel-Menü unter Extras) ----------
const GAME_VERSION = '1.' + NEWS_VER;
{
  const _gm = ACTIONS.gameMenu;
  ACTIONS.gameMenu = function () {
    const r = _gm.apply(this, arguments);
    const row = [...document.querySelectorAll('#modal .gm-sec .gm-row')].find(x => x.querySelector('[data-act="cinemaNow"]'));
    if (row && !row.querySelector('[data-act="privacyInfo"]')) row.insertAdjacentHTML('beforeend', `<button class="btn sm" data-act="privacyInfo">${ico('lock')} Datenschutz</button><button class="btn sm" data-act="aboutGame">${ico('star')} Über das Spiel</button>`);
    return r;
  };
}
ACTIONS.privacyInfo = () => openModal(`<h2 class="title">${ico('lock', 'big')} Datenschutz – kurz erklärt</h2>
  <div class="card" style="line-height:1.5">
    <p><b>Dein Spielstand bleibt bei dir.</b> AutoTycoon speichert Spielstand, Konten und Einstellungen nur hier in deinem Browser (lokaler Speicher). Konten sind rein lokal – es gibt keinen Spiel-Server, der deine Daten bekommt.</p>
    <p style="margin-top:8px"><b>Keine Werbung, keine Tracker, keine Cookies von Dritten.</b> Beim Start lädt das Spiel nichts von fremden Servern.</p>
    <p style="margin-top:8px"><b>Nur auf deinen Klick:</b> Die 3D-Ansicht lädt einmalig die 3D-Bibliothek Three.js von cdnjs (Cloudflare). Online-Bestenliste und Online-Autoshow öffnen sich als Link in einem neuen Fenster.</p>
    <p style="margin-top:8px"><b>Auslieferung:</b> Die Seite kommt von GitHub Pages; dabei verarbeitet GitHub technisch nötige Verbindungsdaten (z. B. die IP-Adresse).</p>
    <p style="margin-top:8px"><b>Käufe im Shop</b> sind im Moment ein Testmodus – es wird kein echtes Geld abgebucht und es werden keine Zahlungsdaten verarbeitet.</p>
  </div>
  <div class="flex" style="margin-top:10px"><button class="btn gray" data-act="gameMenu">‹ Zurück</button></div>`, true);
ACTIONS.aboutGame = () => openModal(`<h2 class="title">${ico('star', 'big')} Über AutoTycoon</h2>
  <div class="card" style="text-align:center;line-height:1.5">
    <img src="${(_logoURL && _logoURL.url) || pixelLogoURL('AUTOTYCOON', 4).url}" alt="AutoTycoon" style="width:min(100%,380px);image-rendering:pixelated;margin:6px auto 2px;display:block">
    <div class="muted" style="letter-spacing:3px;font-size:12px">BAUEN · TUNEN · RENNEN</div>
    <p style="margin-top:10px">Version <b>${GAME_VERSION}</b> · läuft im Browser, auf dem Handy und offline.</p>
    <p class="hint" style="margin-top:6px">Alle Marken, Autos und Fahrer im Spiel sind frei erfunden. Ähnlichkeiten mit echten Vorbildern sind gewollte Hommagen an Autoklassen, keine echten Produkte.</p>
  </div>
  <div class="flex" style="margin-top:10px"><button class="btn gray" data-act="gameMenu">‹ Zurück</button></div>`, true);

// ---------- 5c) Begrüssung beim Firmengründen: Logo + Startszene statt reinem Textfenster ----------
{
  const _ng = showNewGame;
  showNewGame = function () {
    const r = _ng.apply(this, arguments);
    try {
      const box = $('#modal .mbox'), h = box && box.querySelector('h2.title'); if (!h) return r;
      const m = S && S.models && S.models[0], lg = _logoURL || (_logoURL = Object.assign(pixelLogoURL('AUTOTYCOON', 6), { p: 6 }));
      const art = m ? artImg('ng_' + aaaDH(m), { trk: 'sunset', tod: 'day', cam: 30, cars: [{ d: m, brand: 'PIXEL MOTORS', x: 160, gy: 160, sc: 2, smoke: true }] }, 'ng-art') : '';
      box.classList.add('ng-box');
      h.outerHTML = `<div class="ng-hero">${art}<img class="ng-logo" src="${lg.url}" alt="AutoTycoon"></div><h2 class="title ng-t">Willkommen in der Chefetage!</h2>`;
    } catch (e) { /* Fenster bleibt schlicht */ }
    return r;
  };
}

// ---------- 6) Aussehen dieses Pakets ----------
(() => {
  const st = document.createElement('style'); st.id = 'market-css';
  st.textContent = `
img.ico{image-rendering:auto}
/* eigene Anzeigeschrift statt Web-Pixelschrift (keine Anfrage an fremde Server) */
.hf,.rbtn,#rotate b,.gcard .gplus,.du-badge,.du-mmt,.du-vsx,.du-round,.du-scorebar b,.du-reel,.prep-t,.prep-x{font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif!important;font-weight:900;font-style:italic;letter-spacing:.5px;font-variant-numeric:tabular-nums}
/* Pixel-Logo */
.ttl-logo.img-logo{color:inherit;background:none;-webkit-background-clip:border-box;background-clip:border-box;filter:drop-shadow(0 0 24px rgba(255,170,80,.35));letter-spacing:0;line-height:1;animation:ttlDrop 1s .15s var(--eb) both}
.lg-wrap{position:relative;display:inline-block;line-height:0}
.lg-img{display:block;max-width:92vw;height:auto;image-rendering:pixelated}
.lg-shine{position:absolute;inset:0;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;mix-blend-mode:screen;
  background:linear-gradient(110deg,transparent 42%,rgba(255,255,255,.9) 50%,transparent 58%) 160% 0/260% 100% no-repeat;animation:lgShine 5s 1.6s ease-in-out infinite}
@keyframes lgShine{0%{background-position:160% 0}45%,100%{background-position:-60% 0}}
.ttl-logo.img-logo small{display:block;margin-top:12px;font:800 clamp(10px,1.5vw,15px)/1 system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:7px;color:#73eff7;-webkit-text-fill-color:#73eff7;text-shadow:0 2px 8px rgba(0,0,0,.85)}
/* Begrüssung */
.ng-box{padding-top:0}
.ng-hero{position:relative;margin:0 -16px 10px;border-radius:18px 18px 0 0;overflow:hidden;background:#11141f}
.ng-hero .ng-art{aspect-ratio:2.2/1;object-position:50% 82%}
.ng-hero::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,10,20,.15),rgba(8,10,20,0) 40%,rgba(8,10,20,.85));pointer-events:none}
.ng-logo{position:absolute;left:50%;top:10px;transform:translateX(-50%);width:min(78%,360px);image-rendering:pixelated;z-index:1;filter:drop-shadow(0 4px 10px rgba(0,0,0,.6));animation:ttlDrop .9s .1s var(--eb) both}
.ng-t{margin-top:2px}
/* Kino-Effekte im Rennen */
.cine{position:absolute;inset:0;pointer-events:none;z-index:3}
.cine .cb{position:absolute;left:0;right:0;height:0;background:#000;transition:height .45s var(--eo);z-index:2}
.cine .cb.t{top:0}.cine .cb.b{bottom:0}
.cine.lb .cb{height:9%}
.cine-fl{position:absolute;inset:0;background:#fff;opacity:0}
.cine-fl.go{animation:cineFl .5s ease-out}
@keyframes cineFl{0%{opacity:.5}100%{opacity:0}}
.cine-edge{position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 60px 10px rgba(80,170,255,.85)}
.cine-edge.go{animation:cineEdge .45s ease-out}
.cine-edge.nos{box-shadow:inset 0 0 90px 18px rgba(115,239,247,.75);animation:cineEdge 1.1s ease-out}
@keyframes cineEdge{0%{opacity:1}100%{opacity:0}}
#race .rstage #racecv.kick{animation:camKick .5s cubic-bezier(.2,.8,.2,1)}
@keyframes camKick{0%{transform:none}18%{transform:scale(1.045) translateY(-1%)}100%{transform:none}}
#race .rstage #racecv.nos{animation:camNos 1s ease-out}
@keyframes camNos{20%{transform:scale(1.03)}100%{transform:none}}
.cine-txt{position:absolute;left:0;right:0;top:30%;text-align:center;opacity:0;z-index:3}
.cine-txt b{display:block;font:900 italic clamp(34px,8vw,96px)/1.05 system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:3px;color:transparent;
  background:linear-gradient(180deg,#fffbe6,#ffcd75 50%,#e0782c);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 4px 0 #3a1608) drop-shadow(0 0 26px rgba(255,170,60,.6))}
.cine-txt.lose b{background:linear-gradient(180deg,#ffd6dc,#ff6a7c 50%,#9a1a2c);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 4px 0 #2a0610) drop-shadow(0 0 22px rgba(255,60,80,.5))}
.cine-txt span{display:inline-block;margin-top:8px;padding:4px 14px;border-radius:999px;background:rgba(0,0,0,.55);font:800 clamp(13px,2vw,20px)/1.2 system-ui,-apple-system,sans-serif;color:#fff;font-variant-numeric:tabular-nums;letter-spacing:1px}
.cine-txt.show{animation:cineSlam .55s var(--eb) both}
#race .rstage:has(.cine-txt.show) #rmsg{opacity:0!important}
@keyframes cineSlam{0%{opacity:0;transform:scale(2.4)}60%{opacity:1;transform:scale(.94)}100%{opacity:1;transform:none}}
@media (orientation:landscape) and (max-height:520px){.ttl-logo.img-logo small{margin-top:6px;letter-spacing:4px}}
`;
  document.head.appendChild(st);
})();
