// Rundum-Test: alle Autos, alle Strecken & Distanzen, alle Rennmodi, alle Seiten (auch Handy-Grösse)
// Aufruf: sh tools/full.sh [Grösse]  – läuft in vier Teilen (A Daten, B Strecken, C Modi, D Seiten)
loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0; S.level = 30; S.money = 1e9; adminUnlockAll(); SET.skipPrep = true; SET.gfxMode = 'high';
const out = { problems: [] }, P = out.problems;
const bad = (what, info) => { if (P.length < 80) P.push(what + (info != null ? ': ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); };
const step = (n, f) => { try { f(); } catch (e) { bad('EXC ' + n, e.message + ' @ ' + String(e.stack || '').split('\n')[1]); } };
const fin = x => typeof x === 'number' && isFinite(x);
const wait = ms => new Promise(r => setTimeout(r, ms));
const W = innerWidth, H = innerHeight;
out.size = W + 'x' + H; out.part = PART;
const T0 = performance.now();

async function drive(label, maxF = 12000, slick = false) {
  const R = RACE; if (!R) { bad('kein Rennen ' + label); return null; }
  while (R.loading) await wait(20);
  cancelAnimationFrame(R.raf); R.manual = true; raceStage();
  let f = 0;
  for (; f < maxF && !R.resultShown; f++) {
    if (R.phase === 'tree') { R.inp.clutch = true; R.inp.gas = R.pv.rpm < R.pc.E.red * 0.6; }
    if (R.phase === 'race' && R.inp.clutch) { R.inp.clutch = false; R.inp.gas = true; }
    if (R.pv.launched && R.pv.rpm > R.pc.E.red * 0.93 && R.pv.shiftT <= 0) raceShift(1);
    for (let i = 0; i < 4; i++) raceStep(1 / 240);
    if (f % 500 === 0) drawRace();
  }
  const res = { shown: !!R.resultShown, et: R.p.et, pred: typeof distTime === 'function' ? distTime(R.pc, R.cfg.dist || 'quarter') : null };
  if (!res.shown) bad('Rennen nicht beendet ' + label, { f, x: Math.round(R.pv.x) });
  else if (!fin(res.et)) bad('ET fehlt ' + label);
  else if (res.pred && !slick && (res.et < res.pred * 0.97 || res.et > res.pred * 1.25)) bad('ET weit weg von Vorhersage ' + label, [+res.et.toFixed(2), +res.pred.toFixed(2)]);
  endRace(true);
  return res;
}
if (PART === 'A') {
// ---------- A) Alle Karosserien × Motoren: Werte endlich und plausibel, Zeichnen ohne Fehler ----------
const ENGS = { i4: oppEngine('i4', 2.0, 'turbo', 'alu', 6), v8: oppEngine('v8', 6.0, 'twin', 'alu', 7), ev: oppEngine('ev', 80, 'none', 'alu', 1, 'none', 2), w16: oppEngine('w16', 8.0, 'twin', 'titan', 7, 'big') };
let nCars = 0;
for (const id of Object.keys(BODIES)) step('body ' + id, () => {
  const B = BODIES[id];
  for (const [en, e] of Object.entries(ENGS)) {
    const d = Object.assign(defaultDesign(), { body: id, cls: B.cls, tire: 4 });
    const c = computeCar(d, e); nCars++;
    for (const k of ['ps', 'weight', 't100', 't14', 'top', 'value', 'prodCost', 'grip']) if (!fin(c[k]) || c[k] <= 0) bad('Wert ' + id + '/' + en + ' ' + k, c[k]);
    if (c.t14 < 5 || c.t14 > 40) bad('1/4-Zeit unplausibel ' + id + '/' + en, c.t14);
    if (c.t100 > c.t14) bad('0-100 > 1/4 ' + id + '/' + en, [c.t100, c.t14]);
  }
  const cv = renderCar(Object.assign(defaultDesign(), { body: id, cls: B.cls }, (typeof LEGEND_LOOK !== 'undefined' && LEGEND_LOOK[id]) || {}), {});
  if (!cv || !cv.cv || !cv.cv.width || !(cv.W > 10)) bad('Zeichnen ' + id);
});
out.cars = nCars;

// ---------- B) Motor-Baukasten: jede Kombination liefert Leistung ----------
let nEng = 0;
step('engines', () => {
  for (const [type, T] of Object.entries(ENGINE_TYPES)) for (const ind of Object.keys(INDUCTIONS)) for (const mat of Object.keys(MATERIALS)) {
    const disp = type === 'ev' ? 80 : (T.dmin + T.dmax) / 2;
    const e = Object.assign(oppEngine(type, disp, ind, mat, 6), typeof CAMS !== 'undefined' ? {} : {});
    const E = computeEngine(e); nEng++;
    if (!fin(E.ps) || E.ps <= 0 || !fin(E.weight) || !fin(E.cost)) bad('Motor ' + type + '/' + ind + '/' + mat, [E.ps, E.weight]);
    if (!fin(E.torque(E.red * 0.8))) bad('Drehmoment ' + type);
  }
});
out.engines = nEng;

// ---------- C) Alle Gegner ----------
let nOpp = 0;
step('opps', () => {
  for (const [ln, L] of Object.entries({ OPPONENTS, BOSSES, ELITE, WM, ARENA_CARS })) for (const o of L) if (o.design && o.engine) {
    const c = computeCar(o.design, o.engine); nOpp++;
    if (!fin(c.t14) || c.t14 > 30) bad('Gegner ' + ln + ':' + o.id, c.t14);
  }
});
out.opps = nOpp;

}
const m = S.models[0]; Object.assign(m, { body: 'supra', cls: 'sport', tire: 6 }); Object.assign(getEngine(m.engineId), CRATE_ENGINES.find(c => c.id === 'cr_j30').e); _carCache.clear();
RSEL.modelId = m.id;
const ent = raceEntry(m.id);
if (PART === 'B') {
// ---------- D) Rennen fahren: Strecken × Distanzen × Tag/Nacht ----------
const races = [];
// am PC alle Strecken; im Handy-Format (der Testbrowser rechnet dort ohne Grafikkarte sehr langsam) eine Auswahl
const dists = ['eighth', 'quarter', 'half', 'mile'], // Länder-Strecken vietnam/cambodia/china/swiss rendert der Testbrowser ohne Grafikkarte extrem langsam (im echten Browser
// ~2 ms pro Bild) – die werden im eingebauten Browser geprüft, nicht hier.
  allT = Object.keys(TRACKS).filter(t => !['vietnam', 'cambodia', 'china', 'swiss'].includes(t)),
  tracks = innerWidth >= 1000 ? allT : ['sunset', 'harbor', 'japan', 'tokyo'];
for (let i = 0; i < tracks.length; i++) {
  const trk = tracks[i], dist = dists[i % dists.length], tod = i % 3 === 1 ? 'night' : 'day';
  let ok = true;
  try {
    startRace({ player: { design: ent.design, engine: ent.engine, name: ent.name, brand: ent.brand }, opp: { design: OPPONENTS[2].design, engine: OPPONENTS[2].engine, name: 'Test', brand: 'T', react: [0.2, 0.3], skill: 0.7 },
      dist, prize: 0, xp: 0, rep: 0, fee: 0, track: trk, tod });
  } catch (e) { ok = false; bad('Start ' + trk, e.message); }
  if (ok) { const r = await drive(trk + '/' + dist + '/' + tod, 12000, (TRACKS[trk].grip || 1) < 0.95 || !!RACE.rainK); if (r) races.push(trk + ' ' + dist + ' ' + (r.et ? r.et.toFixed(2) : '-')); }
}
out.races = races;

}
if (PART === 'C') {
// ---------- E) Modi über die echten Knöpfe ----------
// Karriere-Boss
step('career', () => { setTab('career'); ACTIONS.cstart({ v: BOSSES[0].id }); });
if (RACE) out.career = await drive('Karriere'); else bad('Karriere startet nicht');
// Wochen-Event
step('weekly', () => { const evs = weeklyEvents(); const i = evs.findIndex(W => W.ok(ent.car)); if (i < 0) { out.weekly = 'kein passendes Event'; return; } ACTIONS.weeklyGo({ v: i }); });
if (RACE) out.weekly = await drive('Wochen-Event');
// Liga
step('league', () => { const L = ensureLeague(); L.next = 0; ACTIONS.lgstart(); });
if (RACE) out.league = await drive('Liga'); else bad('Liga startet nicht');
// Arena-Duell (Drag-Modus)
step('duel find', () => { DUELSEL = 'kobra'; ACTIONS.duelFind(); });
await wait(1800);
step('duel', () => { ACTIONS.duelIntro(); if (!DUEL || !DUEL.cur) { bad('Duell: keine Runde ausgelost'); return; } if (DUEL.cur.mode.kind === 'dirt') { DUEL.cur.mode = DUEL_MODES.find(x => x.kind !== 'dirt'); DUEL.cur.track = 'sunset'; } ACTIONS.duelGo(); });
if (RACE) out.duel = await drive('Duell'); else bad('Duell startet nicht');
// Dirt
step('dirt', () => { const id = Object.keys(DIRT_TRACKS)[0]; ACTIONS.dirtGo({ v: id + '|race' }); });
if (typeof DIRT !== 'undefined' && DIRT) {
  const D = DIRT; cancelAnimationFrame(D.raf);
  let f = 0; for (; f < 20000 && !D.over; f++) { D.inp.gas = true; dirtStep(1 / 240); if (f % 800 === 0) dirtDraw(); }
  out.dirt = { over: !!D.over, f };
  if (!D.over) bad('Dirt nicht beendet', f);
  step('dirt end', () => { if (typeof dirtEnd === 'function') dirtEnd(); else if (typeof dirtResult === 'function') dirtResult(); closeModal(); });
} else bad('Dirt startet nicht');
// Grand Prix: Team gründen, 2 Fahrer, 2 Rennen
step('gp', () => { S.level = Math.max(S.level, GP_LVL); if (!S.team) ACTIONS.gpFound(); const T = S.team; while (T.drivers.length < 2 && T.market.length) ACTIONS.gpHire({ v: T.market[0].id });
  for (let i = 0; i < 26; i++) dayTick(); setTab('gp'); out.gp = { round: T.round, rows: T.last && T.last.rows.length, me: T.last && T.last.rows.filter(x => x.me).map(x => x.pos || x.dnf) }; if (!T.last) bad('Grand Prix: kein Rennen gefahren'); closeModal(); });
// Automatik: Rennen mit Bremse + Gas starten, schaltet selbst
step('auto', () => { const e = Object.assign({}, ent.engine, { trans: 'auto' }); startRace({ player: { design: ent.design, engine: e, name: 'Auto', brand: ent.brand }, opp: { design: OPPONENTS[0].design, engine: OPPONENTS[0].engine, name: 'T', brand: 'T', react: [0.2, 0.3], skill: 0.5 }, dist: 'quarter', prize: 0, xp: 0, rep: 0, fee: 0, track: 'sunset', tod: 'day' }); });
if (RACE) { const R = RACE; while (R.loading) await wait(20); cancelAnimationFrame(R.raf); R.manual = true; raceStage();
  for (let f = 0; f < 12000 && !R.resultShown; f++) { if (R.phase === 'tree') { R.inp.brake = true; R.inp.gas = true; } if (R.phase === 'race' && R.inp.brake) R.inp.brake = false; for (let i = 0; i < 4; i++) raceStep(1 / 240); }
  out.auto = { shown: R.resultShown, shifts: R.p.shifts.length, ana: !!document.querySelector('.rr-ana') }; if (!R.resultShown || !R.p.shifts.length) bad('Automatik-Rennen', out.auto); endRace(true); }
// Cruisen
step('cruise', () => { setTab('race'); ACTIONS.cruise(); });
if (RACE) {
  const R = RACE; while (R.loading) await wait(20); cancelAnimationFrame(R.raf); R.manual = true; R.inp.gas = true;
  for (let f = 0; f < 4000; f++) { for (let i = 0; i < 4; i++) cruiseStep(1 / 240); if (f % 500 === 0) drawRace(); if (R.pv.v < 15) R.inp.gas = true; }
  out.cruise = +(R.pv.x / 1000).toFixed(2); if (!(R.pv.x > 500)) bad('Cruisen fährt nicht', R.pv.x);
  endRace(true);
}
// Prüfstände: Tuning (selbst Gas) und Motor-Designer
step('dyno tuning', () => { setTab('tuning'); ACTIONS.tdyno(); });
step('dyno engine', () => { closeModal(); setTab('engine'); ACTIONS.dynoRun({ v: S.engines[0].id }); if ($('#modal').classList.contains('hidden')) bad('Motor-Prüfstand öffnet nicht'); closeModal(); });

}
if (PART === 'D') {
// ---------- F) Alle Seiten und Fenster: keine Fehler, nichts ragt seitlich heraus ----------
const overflow = () => { const sw = document.documentElement.scrollWidth; return sw > innerWidth + 2 ? sw - innerWidth : 0; };
const inScroller = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const ox = getComputedStyle(p).overflowX; if ((ox === 'auto' || ox === 'scroll' || ox === 'hidden') && p.scrollWidth > p.clientWidth + 2) return true; } return false; };
const wide = el => { const r = el.getBoundingClientRect(); return (r.right > innerWidth + 2 || r.left < -2) && !inScroller(el); };
let nTabs = 0;
for (const t of Object.keys(TABS)) step('tab ' + t, () => {
  if (t === 'world') return;
  setTab(t); nTabs++; if (TABS[t].tick) TABS[t].tick(0.05, 1);
  const o = overflow(); if (o) bad('Seite zu breit ' + t, o + 'px');
  const btn = [...document.querySelectorAll('#main button, #main .btn')].filter(b => b.offsetParent && wide(b)); if (btn.length) bad('Knopf ausserhalb ' + t, btn.slice(0, 3).map(b => b.textContent.trim().slice(0, 20)));
});
out.tabs = nTabs;
const modals = { settings: () => openModal(settingsHTML(true), true), news: () => openModal(newsHTML(), true), inbox: () => ACTIONS.inbox(), menu: () => ACTIONS.gameMenu() };
for (const [n, f] of Object.entries(modals)) step('modal ' + n, () => {
  f(); const box = $('#modal .mbox') || $('#modal > div');
  if ($('#modal').classList.contains('hidden')) bad('Fenster öffnet nicht ' + n);
  else if (box && wide(box)) bad('Fenster zu breit ' + n, Math.round(box.getBoundingClientRect().width));
  closeModal();
});
// Renn-Bedienelemente überlappen nicht (Handy)
step('race hud', () => {
  startRace({ player: { design: ent.design, engine: ent.engine, name: ent.name, brand: ent.brand }, opp: { design: OPPONENTS[0].design, engine: OPPONENTS[0].engine, name: 'T', brand: 'T', react: [0.2, 0.3], skill: 0.5 }, dist: 'quarter', prize: 0, xp: 0, rep: 0, fee: 0, track: 'sunset', tod: 'day' });
});
if (RACE) {
  const R = RACE; while (R.loading) await wait(20); cancelAnimationFrame(R.raf); R.manual = true;
  const els = [...document.querySelectorAll('#race button, #race .rbtn, #race [data-act]')].filter(e => e.offsetParent && e.getBoundingClientRect().width > 4);
  const rs = els.map(e => ({ e, r: e.getBoundingClientRect() }));
  const hits = [];
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i].r, b = rs[j].r, ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ix > 6 && iy > 6 && !rs[i].e.contains(rs[j].e) && !rs[j].e.contains(rs[i].e)) hits.push((rs[i].e.id || rs[i].e.textContent.trim().slice(0, 8)) + '×' + (rs[j].e.id || rs[j].e.textContent.trim().slice(0, 8)));
  }
  if (hits.length) bad('Renn-Knöpfe überlappen', hits.slice(0, 5));
  const off = rs.filter(x => x.r.right > innerWidth + 2 || x.r.bottom > innerHeight + 2).map(x => x.e.id || x.e.textContent.trim().slice(0, 8));
  if (off.length) bad('Renn-Knopf ausserhalb', off.slice(0, 5));
  out.hudButtons = rs.length;
  endRace(true);
}
}
out.sec = +((performance.now() - T0) / 1000).toFixed(1);
document.querySelectorAll('#toasts > *').forEach(e => e.remove());
return out;
