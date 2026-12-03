/* =============================================================================
   Teil 10z: Geister-Duell gegen Freunde + „Alle Modi“-Übersicht
   GEISTER-DUELL: Nach einem Drag Race lässt sich die eigene Fahrt als Code
   teilen (Auto, Strecke, Distanz, Reaktion und die Position alle 1/30 s).
   Ein Freund fügt den Code ein und fährt gegen genau diese Fahrt – danach
   schickt er seinen eigenen Code zurück. Ohne Server, z. B. per WhatsApp.
   ============================================================================= */
const GDUEL_PREFIX = 'ATGHOST1:';
function b64enc(str) { const by = new TextEncoder().encode(str); let bin = ''; by.forEach(b => { bin += String.fromCharCode(b); }); return btoa(bin); }
function b64dec(b64) { const bin = atob(b64); return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))); }
/** Code einer gerade gefahrenen Strecke (nur gültige Läufe mit Spur) */
function gduelCode(R) {
  const p = R.p; if (!p || p.foul || p.blown || !p.et || p.react == null || !R.gtrace || R.gtrace.length < 10 || R.cruise) return null;
  const xs = R.gtrace.slice(); xs.push(Math.round(R.D * 100) / 100);
  const d10 = xs.map((x, i) => Math.round((x - (i ? xs[i - 1] : 0)) * 10));   // Abstände in 10-cm-Schritten
  const data = { v: 1, who: S.company, car: R.cfg.player.name, design: R.cfg.player.design, engine: R.cfg.player.engine, track: R.cfg.track, dist: R.cfg.dist || 'quarter', tod: R.cfg.tod || 'day',
    react: +p.react.toFixed(3), et: +p.et.toFixed(3), ps: R.pc.ps, d10 };
  return GDUEL_PREFIX + b64enc(JSON.stringify(data));
}
/** Code lesen und prüfen – alles darin ist fremde Eingabe */
function gduelParse(txt) {
  const t = String(txt || '').trim(); if (!t.startsWith(GDUEL_PREFIX)) return null;
  try {
    const d = JSON.parse(b64dec(t.slice(GDUEL_PREFIX.length)));
    if (!d || !TRACKS[d.track] || !DISTS[d.dist] || !Array.isArray(d.d10) || d.d10.length > 12000 || !d.design || !BODIES[d.design.body]) return null;
    let x = 0; const xs = d.d10.map(v => (x += Math.max(0, +v || 0) / 10));
    const eng = Object.assign(defaultEngine(), d.engine || {}); if (!ENGINE_TYPES[eng.type]) eng.type = 'i4';
    const des = Object.assign(defaultDesign(), d.design); des.interior = Object.assign(defaultInterior(), d.design.interior || {});
    return { who: String(d.who || 'Freund').slice(0, 30), car: String(d.car || 'Auto').slice(0, 30), design: des, engine: eng, track: d.track, dist: d.dist, tod: d.tod === 'night' ? 'night' : 'day',
      react: clamp(+d.react || 0.2, 0, 2), et: clamp(+d.et || 30, 1, 300), ps: Math.round(+d.ps || 0), xs };
  } catch (e) { return null; }
}
let GDUEL = null;                                                 // geladener Freundes-Geist
ACTIONS.gduelShare = () => {
  const R = RACE, code = R && R.shareCode; if (!code) return;
  const done = () => toast(`${ico('check')} Geister-Code kopiert! Schick ihn einem Freund – er fährt dann gegen deine Fahrt.`, 'good', 6000);
  if (navigator.share && /Mobi|iPhone|iPad|Android/i.test(navigator.userAgent)) { navigator.share({ title: 'AutoTycoon Geister-Duell', text: code }).catch(() => {}); return; }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done).catch(() => gduelCodeBox(code)); else gduelCodeBox(code);
};
function gduelCodeBox(code) {
  const box = document.createElement('div'); box.className = 'ov'; box.style.position = 'absolute';
  box.innerHTML = `<div class="mbox small"><h2 class="title">${ico('race', 'big')} Geister-Code</h2><div class="hint">Markieren, kopieren und einem Freund schicken.</div>
    <textarea readonly style="width:100%;height:110px;font-size:10px" onclick="this.select()">${esc(code)}</textarea><div class="flex"><span class="sp"></span><button class="btn gray">Fertig</button></div></div>`;
  ($('#race') || document.body).appendChild(box); box.querySelector('button').onclick = () => box.remove();
}
ACTIONS.gduelLoad = () => {
  const G = gduelParse(($('#gduel-code') || {}).value);
  if (!G) { toast('Das ist kein gültiger Geister-Code (er beginnt mit ATGHOST1:).', 'bad'); return; }
  GDUEL = G; toast(`${ico('race')} Geist von <b>${esc(G.who)}</b> geladen: ${esc(G.car)}, ${(G.react + G.et).toFixed(3)} s.`, 'good', 5000); rerender();
};
ACTIONS.gduelClear = () => { GDUEL = null; rerender(); };
ACTIONS.gduelGo = () => {
  const G = GDUEL, m = raceEntry(RSEL.modelId); if (!G || !m) return;
  startRace({ player: { design: m.design, engine: m.engine, name: m.name, brand: m.brand }, opp: { design: G.design, engine: G.engine, name: G.who + ' (Geist)', brand: G.car, react: [G.react, G.react], skill: 1 },
    dist: G.dist, prize: 0, xp: 60, rep: 0, fee: 0, track: G.track, tod: G.tod, gduel: G });
};
/** im Rennen: Gegner folgt exakt der aufgezeichneten Fahrt */
function gduelStep(R, dt) {
  const G = R.cfg.gduel; if (!G || R.greenT == null || R.t < R.greenT) return;
  const ov = R.ov, f = (R.t - R.greenT) * GHOST_HZ, i = Math.floor(f), xs = G.xs;
  const x = i >= xs.length - 1 ? xs[xs.length - 1] + (f - (xs.length - 1)) * 2 : xs[i] + (xs[i + 1] - xs[i]) * (f - i);
  if (R.o.fin) return;
  ov.v = Math.max(0, (x - ov.x) / Math.max(1e-4, dt)); ov.x = x;
}
function gduelPanelHTML() {
  const G = GDUEL;
  return `<div class="panel"><h3>${ico('race')}Geister-Duell gegen Freunde</h3>
    <div class="hint" style="margin-top:0;color:var(--text)">Fahr gegen die echte Fahrt eines Freundes: Er schickt dir seinen <b>Geister-Code</b> (nach jedem Rennen im Ergebnis: „Als Geister-Duell teilen“), du fügst ihn hier ein und fährst gegen ihn – auf seiner Strecke und Distanz.</div>
    ${G ? `<div class="card"><div class="flex"><img src="${carThumbURL(G.design, G.car)}" style="width:110px;image-rendering:pixelated;background:#22263a"><div style="flex:1"><b>${esc(G.who)}</b><div class="hint" style="margin:0">${esc(G.car)}${G.ps ? ' · ' + G.ps + ' PS' : ''} · ${esc(TRACKS[G.track].name)} · ${DISTS[G.dist].short}${G.tod === 'night' ? ' · Nacht' : ''}</div>
      <div><span class="tag y">Zeit ${(G.react + G.et).toFixed(3)} s</span><span class="tag">Reaktion ${G.react.toFixed(3)}</span></div></div></div>
      <div class="flex" style="margin-top:6px"><button class="btn sm gray" data-act="gduelClear">Anderen Code</button><span class="sp"></span><button class="btn green" data-act="gduelGo">Gegen den Geist fahren ›</button></div></div>`
    : `<textarea id="gduel-code" style="width:100%;height:56px;font-size:10px" placeholder="ATGHOST1:…"></textarea><div class="flex"><span class="sp"></span><button class="btn green" data-act="gduelLoad">Code laden</button></div>`}</div>`;
}

// ---------- „Alle Modi“: alles zum Spielen auf einen Blick ----------
function playHubTiles() {
  const c = S.career || { beat: [] }, n = list => list.filter(b => c.beat.includes(b.id)).length;
  const W = typeof weeklyNow === 'function' ? weeklyNow() : null, wDone = W && (S.weekly || {})[W.week];
  const D = S.duel, rk = D && typeof duelRank === 'function' ? duelRank(D.rating) : null;
  const dirtBest = S.dirt ? Math.max(0, ...Object.values(S.dirt.best || {})) : 0;
  return [
    { t: 'Drag Race', ic: 'race', col: '#b13e53', act: 'tab', v: 'race', sub: S.stats.best14 ? 'Bestzeit 1/4: ' + S.stats.best14.toFixed(2) + ' s' : 'Gegner herausfordern', badge: '' },
    { t: 'Karriere', ic: 'trophy', col: '#d4a640', act: 'tab', v: 'career', sub: `Runde 1: ${n(BOSSES)}/${BOSSES.length}${c.gold ? ` · Elite ${n(ELITE)}/${ELITE.length}` : ''}${c.phantom ? ` · WM ${n(WM)}/${WM.length}` : ''}`, badge: c.wm ? '🏆' : '' },
    { t: 'Wochen-Event', ic: 'date', col: '#ef7d57', act: 'tab', v: 'race', sub: W ? `${W.name} · ${W.rule}` : '', badge: W && !wDone ? 'NEU' : '✓' },
    { t: 'Duell-Arena', ic: 'duel', col: '#5d275d', act: 'duelOpen', v: '', sub: rk ? `${rk.name} · ${D.rating} Punkte` : 'Zufalls-Duell · Best of 3', badge: '' },
    { t: 'Dirt-Track', ic: 'fire', col: '#8a5a3c', act: 'dirtOpen', v: '', sub: dirtBest ? 'Rekord ' + Math.round(dirtBest) + ' m' : 'Hügel – nicht umkippen!', badge: '' },
    { t: 'Cruisen', ic: 'car', col: '#3b5dc9', act: 'qcruise', v: '', sub: (S.stats.ckm || 0) ? Math.round(S.stats.ckm) + ' km gefahren' : 'Frei fahren mit Verkehr', badge: '' },
    { t: 'Drag-Liga', ic: 'list', col: '#38b764', act: 'tab', v: 'league', sub: 'Saison mit Punkten', badge: '' },
    { t: 'Geister-Duell', ic: 'race', col: '#333c57', act: 'tab', v: 'race', sub: GDUEL ? 'Geist von ' + GDUEL.who + ' bereit' : 'Gegen Freunde per Code', badge: GDUEL ? '!' : '' },
    { t: 'Online-Bestenliste', ic: 'star', col: '#29366f', act: 'tab', v: 'race', sub: 'Zeiten mit Freunden vergleichen', badge: '' }
  ];
}
TABS.play = {
  title: 'Alle Modi', icon: 'play',
  render(el) {
    el.innerHTML = `<h2 class="title">${ico('play', 'big')} Alle Spielmodi</h2>
    <div class="playhub">${playHubTiles().map(T => `<button class="ph-tile" style="--pc:${T.col}" data-act="${T.act}" data-v="${T.v}">
      <span class="ph-ic">${ico(T.ic, 'big')}</span><b>${T.t}</b><small>${esc(T.sub)}</small>${T.badge ? `<span class="ph-badge">${T.badge}</span>` : ''}</button>`).join('')}</div>`;
  }
};
(() => {
  const st = document.createElement('style');
  st.textContent = `.playhub{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}
  .ph-tile{position:relative;display:grid;gap:3px;text-align:left;padding:12px;border:0;cursor:pointer;color:#f4f4f4;font:inherit;background:linear-gradient(135deg,var(--pc),#1a1c2c 140%);box-shadow:inset -3px -3px 0 rgba(0,0,0,.35),0 0 0 2px #0d0f1a;transition:transform .12s}
  .ph-tile:hover{transform:translateY(-2px)} .ph-tile b{font-size:16px} .ph-tile small{color:#dfe6f0;opacity:.85}
  .ph-ic{margin-bottom:2px} .ph-badge{position:absolute;top:6px;right:6px;background:#ffcd75;color:#1a1c2c;font-weight:bold;font-size:11px;padding:2px 6px}`;
  document.head.appendChild(st);
})();

// ---------- Wetterwechsel im Rennen ----------
// Auf langen Distanzen (1/2 Meile und mehr) kann es unterwegs zu regnen beginnen (25 %): weniger Grip für beide,
// Slicks leiden besonders. Nicht in Duellen und Geister-Duellen (die sollen fair bzw. wiederholbar sein).
const RAIN_DISTS = ['half', 'mile', 'twomile'], RAIN_CHANCE = 0.25;
function raceRainSetup(R) {
  const cfg = R.cfg, T = TRACKS[cfg.track] || {};
  if (cfg.cruise || cfg.duel || cfg.gduel || T.weather || T.grip || !RAIN_DISTS.includes(cfg.dist)) return;
  if (Math.random() < RAIN_CHANCE) R.rainAt = R.D * rand(0.25, 0.6);
}
function raceRainStep(R, dt) {
  if (R.cruise || !R.rainAt) return;
  if (!R.raining && R.pv.x >= R.rainAt) { R.raining = true; raceMsg('REGEN SETZT EIN – WENIGER GRIP!', '#73eff7', 2.2); try { thunderSound(0.6); } catch (e) { /* egal */ } }
  if (!R.raining) return;
  R.rainK = Math.min(1, (R.rainK || 0) + dt / 2.5);
  if (R.gripBaseP == null) { R.pc = Object.assign({}, R.pc); R.pv.c = R.pc; R.gripBaseP = R.pc.grip; R.oc = Object.assign({}, R.oc); R.ov.c = R.oc; R.gripBaseO = R.oc.grip; }
  R.pc.grip = Math.max(0.3, R.gripBaseP * (1 - 0.15 * R.rainK) + (R.pc.tireWet || 0) * R.rainK);
  R.oc.grip = Math.max(0.3, R.gripBaseO * (1 - 0.15 * R.rainK) + (R.oc.tireWet || 0) * R.rainK);
}
