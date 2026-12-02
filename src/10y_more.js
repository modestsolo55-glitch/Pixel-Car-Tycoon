/* =============================================================================
   Teil 10y: Entdecken-Ziele, Wochen-Events, mitwachsende Drag-Gegner
   ============================================================================= */

// ---------- Entdecken: eine Liste, die durch die neuen Spielteile führt ----------
const DISCOVER = [
  { id: 'duel',   t: 'Fahre ein Duell in der Duell-Arena',              p: () => !!(S.duel && S.duel.w + S.duel.l >= 1), act: 'duelOpen', r: 15000 },
  { id: 'dirt',   t: 'Fahre ein Rennen auf dem Dirt-Track',             p: () => !!(S.dirt && S.dirt.runs >= 1), act: 'dirtOpen', r: 12000 },
  { id: 'prep',   t: 'Wähle in der Rennvorbereitung andere Reifen',     p: () => !!S.stats.prepTire, tab: 'race', r: 8000 },
  { id: 'perf',   t: 'Schalte 3-mal perfekt (bei blauen Lichtern)',     p: () => (S.stats.perfShifts || 0) >= 3, tab: 'race', r: 8000 },
  { id: 'rec',    t: 'Fahre eine Bestzeit auf der Bestzeiten-Tafel',    p: () => Object.keys(S.records || {}).length >= 1, tab: 'race', r: 6000 },
  { id: 'cruise', t: 'Fahre 10 km beim Cruisen',                        p: () => (S.stats.ckm || 0) >= 10, act: 'qcruise', r: 10000 },
  { id: 'ads2',   t: 'Starte 2 Werbekampagnen (Vorschau beachten)',      p: () => Object.values(S.stats.adsRun || {}).reduce((a, b) => a + b, 0) >= 2, tab: 'market', r: 10000 },
  { id: 'hyb',    t: 'Baue einen Hybrid-Motor (Motor-Designer → Hybrid)', p: () => S.engines.some(e => e.type === 'hybrid' || (e.hyb && e.hyb !== 'none')), tab: 'engine', r: 25000 },
  { id: 'counter', t: 'Kontere eine Aktion der Konkurrenz',             p: () => (S.stats.counters || 0) >= 1, tab: 'market', r: 20000 },
  { id: 'weekly', t: 'Gewinne ein Wochen-Event',                        p: () => Object.keys(S.weekly || {}).length >= 1, tab: 'race', r: 25000 },
  { id: 'backup', t: 'Sichere deinen Spielstand (Menü → Sicherung)',    p: () => typeof lastBackupDays === 'function' && lastBackupDays() < 1e9, act: 'gameMenu', r: 5000 }
];
function discoverCheck() {
  if (!S) return;
  S.disc = S.disc || [];
  for (const D of DISCOVER) {
    if (S.disc.includes(D.id)) continue;
    let ok = false; try { ok = D.p(); } catch (e) { ok = false; }
    if (!ok) continue;
    S.disc.push(D.id); S.money += D.r; S.gems = (S.gems || 0) + 5;
    toast(`${ico('star', 'big')} <div><b>Entdeckt:</b> ${D.t}<br><span class="good">+${fmtMoney(D.r)} · +5 Diamanten</span></div>`, 'good', 5500);
  }
}
function discoverPanelHTML() {
  S.disc = S.disc || [];
  const n = DISCOVER.filter(D => S.disc.includes(D.id)).length;
  return `<div class="panel"><h3>${ico('star')}Entdecke AutoTycoon (${n}/${DISCOVER.length})</h3>
    <div class="pbar"><i style="width:${n / DISCOVER.length * 100}%"></i><em>${n === DISCOVER.length ? 'Alles entdeckt!' : 'Probier alle Spielteile aus – jedes bringt Geld und Diamanten'}</em></div>
    ${DISCOVER.map(D => { const ok = S.disc.includes(D.id); return `<div class="flex disc ${ok ? 'ok' : ''}"><span>${ok ? '✓' : '○'}</span><span style="flex:1">${D.t}</span><span class="tag ${ok ? 'g' : ''}">${fmtMoney(D.r)}</span>${ok ? '' : `<button class="btn sm" data-act="${D.act || 'tab'}" data-v="${D.tab || ''}">Hin ›</button>`}</div>`; }).join('')}</div>`;
}

// ---------- Mitwachsende Drag-Gegner: nach je 3 Siegen eine Stufe stärker (bis 5) ----------
const OPP_TIER_UP = ['', 'mehr Hubraum', 'grösserer Turbo', 'Leichtbau-Motor', 'NOS', 'Hybrid-Boost'];
function oppTier(o) { return Math.min(5, Math.floor(((S.stats.beat || {})[o.id] || 0) / 3)); }
function oppLive(o) {
  const t = oppTier(o); if (!t) return o;
  const e = Object.assign({}, o.engine), T = ENGINE_TYPES[e.type] || ENGINE_TYPES.i4;
  if (e.type === 'ev') { e.disp = Math.min(T.dmax, e.disp * (1 + 0.18 * t)); if (t >= 3) e.motors = Math.min(4, (e.motors | 0 || 1) + 1); }
  else {
    e.disp = Math.min(T.dmax, e.disp * 1.15);
    if (t >= 2) e.ind = { none: 'turbo', turbo: 'twin', super: 'twincharge', twin: 'quad' }[e.ind] || e.ind;
    if (t >= 3) e.mat = e.mat === 'steel' ? 'alu' : 'titan';
    if (t >= 4) e.nos = 'big';
    if (t >= 5) e.hyb = 'full';
  }
  return Object.assign({}, o, { engine: e, tier: t, name: o.name + ' ' + '★'.repeat(t), prize: Math.round(o.prize * (1 + 0.35 * t)), xp: Math.round(o.xp * (1 + 0.25 * t)),
    skill: Math.min(0.98, o.skill + 0.03 * t), react: [Math.max(0.05, o.react[0] - 0.02 * t), Math.max(0.1, o.react[1] - 0.03 * t)] });
}

// ---------- Wochen-Events: jede Kalenderwoche ein Sonder-Rennen mit eigener Regel ----------
const WEEKLY = [
  { id: 'small',  name: 'Kleinwagen-Cup',   rule: 'Nur Kleinwagen',            ok: c => c.cls === 'small',            track: 'night',   dist: 'quarter', tod: 'night', body: ['small', 'gti'] },
  { id: 'ev',     name: 'Strom-Sprint',     rule: 'Nur Elektroautos',          ok: c => c.isEV,                       track: 'tokyo',   dist: 'eighth',  tod: 'night', body: ['super', 'c6'], ev: true },
  { id: 'rain',   name: 'Regen-Meile',      rule: 'Alle Autos – nasse Bahn',   ok: () => true,                        track: 'harbor',  dist: 'mile',    tod: 'day',   body: ['sport', 'supra'] },
  { id: 'light',  name: 'Leichtgewicht',    rule: 'Höchstens 1300 kg',         ok: c => c.weight <= 1300,             track: 'japan',   dist: 'quarter', tod: 'day',   body: ['sport', 'rx7'] },
  { id: 'ps300',  name: 'Fair-Play-300',    rule: 'Höchstens 300 PS',          ok: c => c.ps <= 300,                  track: 'sunset',  dist: 'quarter', tod: 'day',   body: ['family', 'e30'] },
  { id: 'suv',    name: 'SUV-Kräftemessen', rule: 'Nur SUVs',                  ok: c => c.cls === 'suv',              track: 'desert',  dist: 'eighth',  tod: 'day',   body: ['suv', 'f100'] },
  { id: 'hybrid', name: 'Hybrid-Nacht',     rule: 'Nur Hybride',               ok: c => c.E.type === 'hybrid' || c.E.hyb !== 'none' && !!c.E.hyb, track: 'china', dist: 'half', tod: 'night', body: ['sport', 'r34'], hyb: true },
  { id: 'top',    name: 'Topspeed-Tag',     rule: 'Alle Autos – 1/2 Meile',    ok: () => true,                        track: 'airfield', dist: 'half',   tod: 'day',   body: ['super', 'fordgt'] }
];
function weekId() { const d = new Date(), t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), dn = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - dn + 3); const y = t.getUTCFullYear(), f = new Date(Date.UTC(y, 0, 4)); return y + '-W' + String(1 + Math.round(((t - f) / 864e5 - 3 + ((f.getUTCDay() + 6) % 7)) / 7)).padStart(2, '0'); }
function weeklyNow() { const id = weekId(), n = parseInt(id.slice(-2), 10) + parseInt(id.slice(0, 4), 10) * 53; return Object.assign({ week: id }, WEEKLY[n % WEEKLY.length]); }
const daysLeftInWeek = () => 7 - ((new Date().getDay() + 6) % 7);
/** Gegner des Events: gleicher Autotyp, Motor so gewählt, dass er etwa so schnell ist wie dein bestes passendes Auto (perfekt gefahren) */
let _wkCache = { key: '', v: null };
function weeklyOpp(W) {
  const elig = S.models.map(m => raceEntry(m.id)).filter(Boolean).filter(e => W.ok(e.car));
  const key = W.week + '|' + S.techs.length + '|' + elig.map(e => e.car.ps + ':' + e.car.weight + ':' + e.car.grip).join(',');
  if (_wkCache.key === key) return _wkCache.v;
  const v = weeklyOppRaw(W, elig); _wkCache = { key, v }; return v;
}
function weeklyOppRaw(W, elig) {
  const best = elig.length ? elig.reduce((a, b) => (distTime(b.car, W.dist) < distTime(a.car, W.dist) ? b : a)) : null;
  const target = best ? distTime(best.car, W.dist) * 0.985 : { eighth: 9.5, quarter: 15, half: 24, mile: 38 }[W.dist];
  const d = oppDesign(W.body[0], W.body[1], '#ffcd75', '#1a1c2c', { stripe: 'racing', rim: 'forged', rimColor: '#1a1c2c', tire: 6, tireType: W.track === 'harbor' ? 'sport' : 'radial', ride: -3, spoiler: 'gt', number: 7, numStyle: 'circle' });
  const base = W.ev ? ['ev', 60, 'none', 'alu', 6, 'none', 2] : W.hyb ? ['hybrid', 2.0, 'none', 'alu', 7] : W.body[0] === 'small' ? ['i4', 1.4, 'turbo', 'alu', 6] : ['v6', 3.0, 'turbo', 'alu', 6];
  const T = ENGINE_TYPES[base[0]];
  let lo = T.dmin, hi = T.dmax, e = oppEngine(...base);
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; e = oppEngine(base[0], m, ...base.slice(2)); const t = distTime(computeCar(d, e), W.dist); if (t > target) lo = m; else hi = m; }
  // Regel einhalten (Gewicht/PS) – notfalls kleiner
  for (let k = 0; k < 20 && !W.ok(computeCar(d, e)); k++) e = Object.assign({}, e, { disp: Math.max(T.dmin, e.disp * 0.92) });
  return { id: 'weekly', name: 'Event-Fahrer Kim', brand: W.name, design: d, engine: e, react: [0.12, 0.2], skill: 0.9, best };
}
OPP_INFO.weekly = { skin: '#f0c0a0', hair: '#ffcd75', style: 'cap', cap: '#1a1c2c', shirt: '#ffcd75', glasses: 'sun', hi: ['Wochen-Event! Gleiche Regeln für alle.'], win: ['Diese Woche gehört mir!'], lose: ['Glückwunsch – der Wochen-Pokal ist deiner.'] };
function weeklyPanelHTML() {
  const W = weeklyNow(), done = !!(S.weekly || {})[W.week], O = weeklyOpp(W);
  const ent = raceEntry(RSEL.modelId), ok = ent && W.ok(ent.car), reward = 20000 + S.level * 3000;
  return `<div class="panel weekly"><h3>${ico('date')}Wochen-Event: ${W.name}</h3>
    <div class="flex" style="gap:8px"><img src="${carThumbURL(O.design, W.name)}" style="width:120px;image-rendering:pixelated;background:linear-gradient(#41a6f6,#a8d8f0 68%,#566c86 68%)">
      <div style="flex:1"><div><span class="tag y">${W.rule}</span><span class="tag">${esc(TRACKS[W.track].name)} · ${distOf(W.dist).short}${W.tod === 'night' ? ' · Nacht' : ''}</span></div>
      <div class="hint" style="margin:3px 0">Gegner ca. ${distTime(computeCar(O.design, O.engine), W.dist).toFixed(2)} s – genau so schnell wie dein bestes passendes Auto. Noch ${daysLeftInWeek()} Tag(e).</div>
      <div>${done ? '<span class="tag g">✓ Diese Woche gewonnen</span>' : `<span class="tag g">Preis ${fmtMoney(reward)} + 15 💎</span>`}</div></div></div>
    <div class="flex" style="margin-top:6px">${ok ? `<span class="good">Dein Auto passt.</span>` : `<span class="bad">Dein gewähltes Auto passt nicht (${W.rule}).</span>`}<span class="sp"></span>
      <button class="btn ${ok ? 'green' : 'lock'}" data-act="weeklyGo" data-why="${esc(W.rule)}">${done ? 'Nochmal fahren' : 'Event starten'}</button></div></div>`;
}
ACTIONS.weeklyGo = () => {
  const W = weeklyNow(), ent = raceEntry(RSEL.modelId);
  if (!ent || !W.ok(ent.car)) { toast('Dein Auto passt nicht zur Regel: ' + W.rule, 'bad'); return; }
  const O = weeklyOpp(W), done = !!(S.weekly || {})[W.week];
  startRace({ player: { design: ent.design, engine: ent.engine, name: ent.name, brand: ent.brand }, opp: { design: O.design, engine: O.engine, name: O.name, brand: O.brand, react: O.react, skill: O.skill },
    dist: W.dist, prize: done ? 5000 : 20000 + S.level * 3000, xp: done ? 50 : 400, rep: done ? 0 : 3, fee: 0, oppId: 'weekly', track: W.track, tod: W.tod, weekly: W.week });
};

(() => {
  const st = document.createElement('style');
  st.textContent = `.disc{gap:6px;padding:3px 2px;border-bottom:1px solid rgba(255,255,255,.05)}.disc.ok{opacity:.6}.disc.ok span:first-child{color:var(--lime)}
  .panel.weekly{box-shadow:0 0 0 2px var(--yellow) inset}`;
  document.head.appendChild(st);
})();
