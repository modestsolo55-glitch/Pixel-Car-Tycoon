/* ===================== Rennteam & Grand Prix =====================
   Eigene Rennfahrer anstellen, die mit deinen Autos in der Grand-Prix-Serie fahren.
   5 Teams (du + 4 Konkurrenzmarken) × 2 Fahrer, 8 Rennen pro Saison, Klassen C → B → A.
   Ergebnis = Bestzeit des Autos auf der Strecke + Fahrerkönnen (Reaktion, Start, Schalten, Konstanz) + Zufall.
   ================================================================= */
const GP_TIERS = [
  { id: 'C', name: 'GP-Klasse C', cap: 300, fee: 12000, prize: [90000, 60000, 42000, 30000, 21000, 15000, 10000, 7000, 0, 0], sponsor: [600000, 380000, 220000, 120000, 60000], body: ['coupe', 'hatch5', 'fastback', 'rally'] },
  { id: 'B', name: 'GP-Klasse B', cap: 650, fee: 40000, prize: [380000, 250000, 170000, 120000, 85000, 60000, 40000, 28000, 0, 0], sponsor: [3e6, 1.8e6, 1e6, 5.5e5, 2.5e5], body: ['midship', 'gt', 'fastback', 'coupe'] },
  { id: 'A', name: 'GP-Klasse A – offen', cap: 99999, fee: 150000, prize: [2e6, 1.3e6, 9e5, 6.5e5, 4.5e5, 3.2e5, 2.2e5, 1.5e5, 0, 0], sponsor: [1.6e7, 9e6, 5e6, 2.5e6, 1e6], body: ['hyperA', 'hyperB', 'midship', 'lmp'] }
];
const GP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const GP_ROUNDS = 8, GP_GAP = 12, GP_LVL = 6;
const GP_TRACKS = ['sunset', 'desert', 'airfield', 'night', 'harbor', 'japan', 'alpine', 'tokyo', 'samui', 'volcano', 'swiss', 'china'];
const GP_DISTS = ['quarter', 'eighth', 'quarter', 'half', 'quarter', 'eighth', 'half', 'quarter'];
const GP_FIRST = ['Lena', 'Marco', 'Yuki', 'Sofia', 'Jonas', 'Aylin', 'Kenji', 'Mia', 'Luca', 'Nora', 'Tariq', 'Elif', 'Finn', 'Hana', 'Diego', 'Lea', 'Ravi', 'Ines', 'Oskar', 'Mara', 'Timo', 'Zoe', 'Nico', 'Sina'];
const GP_LAST = ['Brandt', 'Kovač', 'Moreau', 'Tanaka', 'Lindqvist', 'Rossi', 'Novak', 'Keller', 'Okafor', 'Reyes', 'Petrov', 'Haas', 'Silva', 'Berger', 'Yilmaz', 'Varga', 'Sato', 'Ferrer', 'Holm', 'Wagner'];
const GP_FACE = { skin: ['#f0c0a0', '#e0a880', '#c08860', '#8a5a3c', '#f4d0b0'], hair: ['#2a1e14', '#8a5a3c', '#d4a640', '#1a1c2c', '#b13e53', '#c8ccd4'], shirt: ['#3b5dc9', '#b13e53', '#38b764', '#ef7d57', '#5d275d', '#29366f'] };

const gpRnd = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const gpOvr = d => Math.round((d.reac + d.start + d.shift + d.cons) / 4);
const gpSalary = d => Math.round(9000 * Math.exp((gpOvr(d) - 50) / 12) * ECON_K / 1000) * 1000;
const gpTier = () => GP_TIERS[(S.team && S.team.tier) || 0];

/** Fahrer erzeugen (Talent je nach Stärke q 0..1) und Gesicht fürs Porträt anmelden */
function gpMakeDriver(seed, q) {
  const r = gpRnd(seed), pick = a => a[Math.floor(r() * a.length)];
  const base = 38 + q * 50, sk = () => clamp(Math.round(base + (r() - 0.5) * 18), 20, 99);
  const age = 19 + Math.floor(r() * 16);
  const d = { id: 'gpd_' + seed, name: pick(GP_FIRST) + ' ' + pick(GP_LAST), age, reac: sk(), start: sk(), shift: sk(), cons: sk(), xp: 0,
    face: { skin: pick(GP_FACE.skin), hair: pick(GP_FACE.hair), style: pick(['short', 'cap', 'long', 'short']), cap: pick(GP_FACE.shirt), shirt: pick(GP_FACE.shirt), glasses: r() < 0.2 } };
  d.pot = clamp(gpOvr(d) + Math.round((age < 24 ? 14 : age < 29 ? 7 : 1) * r()), gpOvr(d), 99);
  gpRegisterFace(d);
  return d;
}
function gpRegisterFace(d) { if (typeof OPP_INFO !== 'undefined' && !OPP_INFO[d.id]) OPP_INFO[d.id] = Object.assign({ hi: [''], win: [''], lose: [''] }, d.face); }

/** Konkurrenz-Auto passend zur Klasse (PS knapp unter der Grenze, in Klasse A frei) */
function gpRivalCar(tier, rivalIdx, season) {
  const T = GP_TIERS[tier], r = gpRnd('car' + tier + '|' + rivalIdx + '|' + season);
  const body = T.body[rivalIdx % T.body.length], B = BODIES[body];
  const types = tier === 0 ? [['i4', 'turbo'], ['v6', 'none'], ['i6', 'turbo'], ['v8', 'none']] : tier === 1 ? [['v8', 'twin'], ['v6', 'twin'], ['v10', 'none'], ['i6', 'twin']] : [['v12', 'twin'], ['v8', 'twin'], ['w16', 'twin'], ['ev', 'none']];
  const [type, ind] = types[rivalIdx % types.length], ET = ENGINE_TYPES[type];
  const target = tier === 2 ? 1150 + r() * 600 + season * 40 : T.cap * (0.74 + r() * 0.2 + Math.min(0.05, season * 0.01));
  const mk = d => type === 'ev' ? oppEngine('ev', d, 'none', 'alu', 1, 'none', 3) : Object.assign(oppEngine(type, d, ind, 'alu', tier === 0 ? 6 : 7), { exh: 'race' });
  let lo = type === 'ev' ? 10 : ET.dmin, hi = type === 'ev' ? 300 : ET.dmax;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (computeEngine(mk(m)).ps < target) lo = m; else hi = m; }
  const R0 = RIVALS[rivalIdx % RIVALS.length];
  return { design: oppDesign(B.cls, body, R0.color, '#f4f4f4', { tire: 5, tireType: tier === 0 ? 'sport' : 'semi', stripe: 'racing', spoiler: tier ? 'gt' : 'low' }), engine: mk(lo) };
}

function gpEnsure() {
  if (!S || !S.team) return null;
  const T = S.team;
  T.drivers = T.drivers || []; T.market = T.market || []; T.hist = T.hist || [];
  [...T.drivers, ...T.market, ...Object.values(T.rivalDrv || {}).flat()].forEach(gpRegisterFace);
  return T;
}
function gpNewSeason(T) {
  T.season = (T.season || 0) + 1; T.round = 0; T.next = S.day + GP_GAP; T.drv = {}; T.tm = {}; T.res = []; T.last = null;
  const r = gpRnd('season' + T.season + '|' + S.company);
  T.cal = Array.from({ length: GP_ROUNDS }, (_, i) => ({ track: GP_TRACKS[Math.floor(r() * GP_TRACKS.length)], dist: GP_DISTS[i] }));
  // Konkurrenz: je 2 Fahrer, Stärke steigt mit der Klasse
  T.rivalDrv = {}; T.rivalCar = {};
  RIVALS.forEach((R0, i) => { T.rivalDrv[R0.id] = [0, 1].map(k => gpMakeDriver('riv' + T.tier + '|' + T.season + '|' + i + '|' + k, clamp(0.25 + T.tier * 0.22 + r() * 0.3, 0, 1))); T.rivalCar[R0.id] = gpRivalCar(T.tier, i, T.season); });
  // Fahrermarkt: 6 Fahrer, von günstig bis Star
  T.market = Array.from({ length: 6 }, (_, k) => gpMakeDriver('mkt' + T.season + '|' + S.day + '|' + k, clamp(0.12 + k * 0.16 + T.tier * 0.12 + r() * 0.1, 0, 1)));
}
ACTIONS.gpFound = () => {
  const cost = Math.round(150000 * ECON_K);
  if (S.level < GP_LVL) { toast(`Das Rennteam gibt es ab Level ${GP_LVL}.`, 'bad'); return; }
  if (S.money < cost) { toast('Zu wenig Geld für die Teamgründung (' + fmtMoney(cost) + ').', 'bad'); return; }
  S.money -= cost; finAdd('inv', cost);
  S.team = { tier: 0, season: 0, drivers: [], car: S.models[0].id, titles: 0 };
  gpNewSeason(S.team); gpEnsure();
  toast(`${ico('trophy')} <b>Rennteam gegründet!</b> Stelle zwei Fahrer ein und wähle dein Teamauto.`, 'good', 6000); rerender();
};
ACTIONS.gpHire = d => {
  const T = gpEnsure(); if (!T) return; if (T.drivers.length >= 2) { toast('Dein Team hat schon zwei Fahrer – entlasse zuerst einen.', 'bad'); return; }
  const dr = T.market.find(x => x.id === d.v); if (!dr) return;
  const fee = gpSalary(dr) * 2;
  if (S.money < fee) { toast('Zu wenig Geld für die Unterschrift (' + fmtMoney(fee) + ').', 'bad'); return; }
  S.money -= fee; finAdd('fixed', fee); T.market = T.market.filter(x => x !== dr); T.drivers.push(dr);
  toast(`${ico('check')} <b>${esc(dr.name)}</b> fährt jetzt für ${esc(S.company)}.`, 'good'); rerender();
};
ACTIONS.gpFire = d => {
  const T = gpEnsure(); if (!T) return; const dr = T.drivers.find(x => x.id === d.v); if (!dr) return;
  const pay = gpSalary(dr); S.money -= pay; finAdd('fixed', pay);
  T.drivers = T.drivers.filter(x => x !== dr); toast(`${esc(dr.name)} verlässt das Team (Abfindung ${fmtMoney(pay)}).`, ''); rerender();
};
INPUTS.gpcar = el => { const T = gpEnsure(); if (T) { T.car = el.value; rerender(); } };
const gpCarOk = T => { const e = T && raceEntry(T.car); return e && e.car.ps <= gpTier().cap + 0.5 ? e : null; };

/** Ein Lauf: Rundenzeit aus Auto-Bestzeit + Fahrer */
function gpRun(car, d, track, dist, r) {
  const TT = TRACKS[track] || {}, c = TT.grip ? Object.assign({}, car, { grip: Math.max(0.3, car.grip * TT.grip + (car.tireWet || 0)), launch: (car.launch || 0) * 0.3 }) : car;
  const base = distTime(c, dist), gauss = () => (r() + r() + r() - 1.5) / 0.87;
  if (r() < 0.03 * (1 - d.cons / 100) + 0.004) return { t: null, dnf: r() < 0.5 ? 'Frühstart' : 'Defekt' };
  const shifts = car.E.isEV || car.E.auto ? 0 : Math.min(car.E.ratios.length - 1, { eighth: 3, quarter: 4, half: 5, mile: 6 }[dist] || 4);
  const react = clamp(0.34 - 0.28 * d.reac / 100 + gauss() * 0.02, 0.03, 0.5);
  const launch = (1 - d.start / 100) * 0.32 * (0.6 + r() * 0.8), shift = shifts * (1 - d.shift / 100) * 0.05 * (0.6 + r() * 0.8);
  const noise = gauss() * (1 - d.cons / 100) * 0.05 * base / 11;
  return { t: react + base + launch + shift + noise, react };
}
function gpRace(T) {
  const cal = T.cal[T.round]; if (!cal) return;
  const r = gpRnd('race' + T.season + '|' + T.round + '|' + S.day), tier = gpTier(), rows = [];
  const me = gpCarOk(T);
  for (const R0 of RIVALS) {
    const cc = T.rivalCar[R0.id], car = computeCar(cc.design, cc.engine);
    T.rivalDrv[R0.id].forEach(d => rows.push(Object.assign({ team: R0.id, tname: R0.name, col: R0.color, d, car: car.ps + ' PS' }, gpRun(car, d, cal.track, cal.dist, r))));
  }
  if (me && T.drivers.length) T.drivers.forEach(d => rows.push(Object.assign({ team: 'me', tname: S.company, col: '#ffcd75', d, car: me.name, me: true }, gpRun(me.car, d, cal.track, cal.dist, r))));
  rows.sort((a, b) => (a.t == null) - (b.t == null) || a.t - b.t);
  let money = 0;
  rows.forEach((x, i) => {
    x.pos = x.t == null ? null : i + 1; x.pts = x.pos ? GP_POINTS[i] || 0 : 0;
    T.drv[x.d.id] = (T.drv[x.d.id] || 0) + x.pts; T.tm[x.team] = (T.tm[x.team] || 0) + x.pts;
    if (x.me) { const pr = x.pos ? Math.round((tier.prize[i] || 0) * ECON_K) : 0; money += pr; x.prize = pr; x.d.xp++; gpDevelop(x.d); }
  });
  const fees = me && T.drivers.length ? Math.round(tier.fee * ECON_K) * T.drivers.length : 0;
  S.money += money - fees; if (fees) finAdd('fixed', fees);
  // Ruf, Bekanntheit, Verkäufe: „Sonntags gewinnen, montags verkaufen“
  const best = rows.find(x => x.me && x.pos);
  if (best) {
    const tm = 1 + T.tier * 0.6;
    if (best.pos <= 3) { addRep((4 - best.pos) * 0.8 * tm); S.aware = clamp((S.aware || 0.2) + 0.01 * (4 - best.pos) * tm, 0, 1); }
    if (best.pos === 1) S.mods.push({ modelId: T.car, mult: 0.25 + T.tier * 0.15, until: S.day + 14, gp: 1 });
  }
  T.last = { round: T.round + 1, track: cal.track, dist: cal.dist, rows: rows.map(x => ({ n: x.d.name, id: x.d.id, team: x.team, tname: x.tname, col: x.col, car: x.car, t: x.t, pos: x.pos, pts: x.pts, dnf: x.dnf, me: !!x.me, prize: x.prize || 0 })), money, fees };
  T.res.push({ round: T.round + 1, track: cal.track, best: best ? best.pos : null });
  T.round++; T.next = S.day + GP_GAP;
  const TN = (TRACKS[cal.track] || {}).name || cal.track;
  inboxAdd(`${ico('trophy')} <b>Grand Prix ${T.round}/${GP_ROUNDS} – ${esc(TN)}:</b> ${best ? `${esc(best.d.name)} auf Platz <b>${best.pos}</b>` : me && T.drivers.length ? 'beide Autos ausgefallen' : 'ohne dein Team (Fahrer oder Teamauto fehlt)'}${money - fees ? ' · ' + (money - fees > 0 ? '+' : '') + fmtMoney(money - fees) : ''}`, best && best.pos <= 3 ? 'good' : '', true);
  if (T.round >= GP_ROUNDS) gpSeasonEnd(T);
}
/** Junge Fahrer lernen dazu, ältere bauen langsam ab */
function gpDevelop(d) {
  for (const k of ['reac', 'start', 'shift', 'cons']) {
    if (d.age < 30 && d[k] < d.pot) d[k] = Math.min(99, d[k] + (Math.random() < 0.35 ? 1 : 0));
    else if (d.age > 34 && Math.random() < 0.15) d[k] = Math.max(20, d[k] - 1);
  }
}
function gpSeasonEnd(T) {
  const order = ['me', ...RIVALS.map(r => r.id)].sort((a, b) => (T.tm[b] || 0) - (T.tm[a] || 0)), pos = order.indexOf('me') + 1;
  const sp = Math.round((gpTier().sponsor[pos - 1] || 0) * ECON_K);
  S.money += sp; if (pos === 1) T.titles = (T.titles || 0) + 1;
  const up = pos === 1 && T.tier < GP_TIERS.length - 1;
  T.hist.push({ season: T.season, tier: gpTier().id, pos, pts: T.tm.me || 0, sp });
  toast(`${ico('trophy', 'big')} <div><b>Grand-Prix-Saison ${T.season} beendet: Platz ${pos} der Teamwertung!</b><br>Sponsorengeld ${fmtMoney(sp)}${up ? `<br>Aufstieg in die <b>${GP_TIERS[T.tier + 1].name}</b>!` : ''}</div>`, pos <= 2 ? 'good' : '', 9000);
  if (up) T.tier++;
  T.drivers.forEach(d => { d.age++; });
  gpNewSeason(T);
}
/** Tageswechsel: Gehälter (alle 30 Tage) und Rennen nach Kalender */
{
  const _dt = dayTick;
  dayTick = function () {
    _dt();
    const T = S && S.team; if (!T) return;
    if (S.day % 30 === 0 && T.drivers && T.drivers.length) { const sal = T.drivers.reduce((a, d) => a + gpSalary(d), 0); S.money -= sal; finAdd('fixed', sal); }
    if (T.cal && S.day >= T.next) { gpEnsure(); gpRace(T); if (curTab === 'gp') rerender(); }
  };
}
ACTIONS.gpNow = () => { const T = gpEnsure(); if (T && S.day >= T.next - GP_GAP + 3) { T.next = S.day; gpRace(T); rerender(); } };

// ---------- Seite „Grand Prix“ ----------
const gpBar = (v, col) => `<span class="gp-bar"><i style="width:${v}%;background:${col}"></i></span>`;
function gpDriverCard(d, mode) {
  const sal = gpSalary(d);
  return `<div class="gp-drv">
    <div class="gp-dh">${faceImg(d.id, 40)}<div><b>${esc(d.name)}</b><small>${d.age} J. · Stärke <b>${gpOvr(d)}</b>${d.pot > gpOvr(d) + 2 ? ` · Talent ${d.pot}` : ''}</small></div><span class="sp"></span><span class="gp-ovr">${gpOvr(d)}</span></div>
    <div class="gp-sk"><span>Reaktion</span>${gpBar(d.reac, '#73eff7')}<span>Start</span>${gpBar(d.start, '#a7f070')}<span>Schalten</span>${gpBar(d.shift, '#ffcd75')}<span>Konstanz</span>${gpBar(d.cons, '#ef7d57')}</div>
    <div class="flex" style="margin-top:6px"><small class="muted">${fmtMoney(sal)} / Monat</small><span class="sp"></span>
    ${mode === 'hire' ? `<button class="btn sm green" data-act="gpHire" data-v="${d.id}">Anstellen (${fmtMoney(sal * 2)})</button>` : `<button class="btn sm gray" data-act="gpFire" data-v="${d.id}">Entlassen</button>`}</div></div>`;
}
function gpReplay() {
  const T = gpEnsure(), L = T && T.last, cv = $('#gpcv'); if (!L || !cv) return;
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, rows = L.rows.slice().sort((a, b) => (a.pos || 99) - (b.pos || 99));
  const tmax = Math.max(...rows.filter(x => x.t).map(x => x.t)), lane = (H - 10) / rows.length, t0 = performance.now();
  cancelAnimationFrame(cv._raf);
  const draw = now => {
    if (!cv.isConnected) return;
    const t = (now - t0) / 1000 * (tmax / 4.5);
    ctx.fillStyle = '#10131f'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#ffffff22'; ctx.fillRect(W - 40, 0, 3, H);
    rows.forEach((x, i) => {
      const y = 5 + i * lane, f = x.t ? clamp(Math.pow(clamp(t / x.t, 0, 1), 1.6), 0, 1) : clamp(t / tmax, 0, 0.3);
      ctx.fillStyle = '#ffffff10'; ctx.fillRect(0, y + lane - 2, W, 1);
      const px = 110 + f * (W - 160);
      ctx.fillStyle = x.col; ctx.fillRect(px - 16, y + lane * 0.25, 22, lane * 0.5); ctx.fillStyle = '#000a'; ctx.fillRect(px - 12, y + lane * 0.62, 5, lane * 0.2); ctx.fillRect(px - 1, y + lane * 0.62, 5, lane * 0.2);
      ctx.fillStyle = x.me ? '#ffcd75' : '#c8ccd4'; ctx.font = (x.me ? 'bold ' : '') + '11px system-ui'; ctx.fillText(x.n.split(' ')[1] || x.n, 4, y + lane * 0.62);
      if (x.t && t >= x.t) { ctx.fillStyle = '#a7f070'; ctx.fillText('P' + x.pos, W - 34, y + lane * 0.62); }
      if (!x.t && t > tmax * 0.3) { ctx.fillStyle = '#ff7b7b'; ctx.fillText('DNF', W - 34, y + lane * 0.62); }
    });
    if (t < tmax + 0.5) cv._raf = requestAnimationFrame(draw);
  };
  cv._raf = requestAnimationFrame(draw);
}
TABS.gp = {
  title: 'Grand Prix', icon: 'trophy',
  render(el) {
    const T = gpEnsure();
    if (!T) {
      const cost = Math.round(150000 * ECON_K);
      el.innerHTML = `<h2 class="title">${ico('trophy', 'big')} Grand Prix – dein Rennteam</h2>
        <div class="panel"><p style="margin:0 0 8px;line-height:1.5">Gründe ein Werks-Rennteam: Du stellst <b>zwei Rennfahrer</b> ein, sie fahren mit deinem Auto in der <b>Grand-Prix-Serie</b> gegen die vier Konkurrenzmarken – alle ${GP_GAP} Tage ein Rennen, ${GP_ROUNDS} pro Saison.
        Siege bringen Preisgeld, Sponsoren, Ruf und mehr Verkäufe. Fahrer kosten aber Gehalt, und jedes Rennen Startgeld. Wer die Saison gewinnt, steigt auf: Klasse C (bis 300 PS) → B (bis 650 PS) → A (offen).</p>
        <button class="btn green big" data-act="gpFound" ${S.level < GP_LVL ? 'disabled' : ''}>${ico('trophy')} Team gründen (${fmtMoney(cost)})</button>${S.level < GP_LVL ? ` <span class="hint">ab Level ${GP_LVL}</span>` : ''}</div>`;
      return;
    }
    const tier = gpTier(), cal = T.cal[T.round], me = raceEntry(T.car), ok = gpCarOk(T);
    const order = ['me', ...RIVALS.map(r => r.id)].sort((a, b) => (T.tm[b] || 0) - (T.tm[a] || 0));
    const tName = id => id === 'me' ? S.company : (RIVALS.find(r => r.id === id) || {}).name;
    const drvAll = [...T.drivers.map(d => [d, 'me']), ...RIVALS.flatMap(R0 => T.rivalDrv[R0.id].map(d => [d, R0.id]))].sort((a, b) => (T.drv[b[0].id] || 0) - (T.drv[a[0].id] || 0));
    const L = T.last, dl = d => (DISTS[d] || {}).name || d;
    const sal = T.drivers.reduce((a, d) => a + gpSalary(d), 0);
    el.innerHTML = `<h2 class="title">${ico('trophy', 'big')} Grand Prix – ${tier.name}</h2>
      <div class="gp-head panel"><div><b>Saison ${T.season}</b> · Rennen ${Math.min(T.round + 1, GP_ROUNDS)} / ${GP_ROUNDS}${T.titles ? ` · ${T.titles}× Meister` : ''}</div>
        <div>${cal ? `Nächstes Rennen: <b>${esc((TRACKS[cal.track] || {}).name || cal.track)}</b> · ${esc(dl(cal.dist))} · in <b>${Math.max(0, T.next - S.day)}</b> Tagen` : ''}</div>
        <div class="muted">Startgeld ${fmtMoney(Math.round(tier.fee * ECON_K))} pro Auto · Gehälter ${fmtMoney(sal)} / Monat${tier.cap < 9999 ? ` · PS-Grenze <b>${tier.cap}</b>` : ''}</div>
        ${cal && S.day >= T.next - GP_GAP + 3 ? `<button class="btn sm yellow" data-act="gpNow">Rennen jetzt fahren</button>` : ''}</div>
      <div class="gp-grid">
        <div class="panel"><h3>${ico('user')}Deine Fahrer (${T.drivers.length}/2)</h3>${T.drivers.map(d => gpDriverCard(d, 'fire')).join('') || '<div class="hint">Noch keine Fahrer – stelle unten welche ein.</div>'}</div>
        <div class="panel"><h3>${ico('car')}Teamauto</h3>${carPickHTML('gpcar', T.car)}
          <div class="hint" style="color:var(--text)">${me ? `${esc(me.name)}: ${psStr(me.car)} · Bestzeit 1/4 ${me.car.t14.toFixed(2)} s` : ''}${!ok && me ? ` <span class="bad">– zu stark für diese Klasse (max. ${tier.cap} PS)</span>` : ''}</div></div>
      </div>
      ${L ? `<div class="panel"><h3>${ico('race')}Letztes Rennen: ${esc((TRACKS[L.track] || {}).name || L.track)} · ${esc(dl(L.dist))}</h3>
        <canvas id="gpcv" width="640" height="${L.rows.length * 24 + 10}" style="width:100%;max-width:640px;display:block;border-radius:8px"></canvas>
        <table class="gp-tab"><tr><th>Pos</th><th>Fahrer</th><th>Team</th><th>Auto</th><th>Zeit</th><th>Pkt</th></tr>
        ${L.rows.slice().sort((a, b) => (a.pos || 99) - (b.pos || 99)).map(x => `<tr class="${x.me ? 'me' : ''}"><td>${x.pos || '–'}</td><td>${esc(x.n)}</td><td><i class="gp-dot" style="background:${x.col}"></i>${esc(x.tname)}</td><td>${esc(x.car)}</td><td>${x.t ? x.t.toFixed(3) + ' s' : '<span class="bad">' + x.dnf + '</span>'}</td><td>${x.pts || ''}</td></tr>`).join('')}</table>
        ${L.money || L.fees ? `<div class="hint">Preisgeld ${fmtMoney(L.money)} · Startgeld −${fmtMoney(L.fees)}</div>` : ''}
        <button class="btn sm" data-act="gpReplay">Nochmal ansehen</button></div>` : ''}
      <div class="gp-grid">
        <div class="panel"><h3>${ico('trophy')}Teamwertung</h3><table class="gp-tab">${order.map((id, i) => `<tr class="${id === 'me' ? 'me' : ''}"><td>${i + 1}.</td><td>${esc(tName(id))}</td><td>${T.tm[id] || 0} Pkt</td></tr>`).join('')}</table>
          <div class="hint">Sponsoren am Saisonende: Platz 1 ${fmtMoney(Math.round(tier.sponsor[0] * ECON_K))}, Platz 2 ${fmtMoney(Math.round(tier.sponsor[1] * ECON_K))} …${T.tier < 2 ? ' · Meister steigt auf' : ''}</div></div>
        <div class="panel"><h3>${ico('star')}Fahrerwertung</h3><table class="gp-tab">${drvAll.slice(0, 10).map(([d, tm], i) => `<tr class="${tm === 'me' ? 'me' : ''}"><td>${i + 1}.</td><td>${esc(d.name)}</td><td>${T.drv[d.id] || 0} Pkt</td></tr>`).join('')}</table></div>
      </div>
      <div class="panel"><h3>${ico('user')}Fahrermarkt</h3><div class="hint" style="margin-top:0">Unterschrift = 2 Monatsgehälter. Junge Fahrer mit Talent werden mit jedem Rennen besser.</div>
        <div class="gp-mkt">${T.market.map(d => gpDriverCard(d, 'hire')).join('')}</div></div>
      ${T.hist.length ? `<div class="panel"><h3>${ico('list')}Frühere Saisons</h3>${T.hist.slice(-5).reverse().map(h => `<div>Saison ${h.season} · Klasse ${h.tier}: Platz ${h.pos} (${h.pts} Pkt) · Sponsoren ${fmtMoney(h.sp)}</div>`).join('')}</div>` : ''}`;
    setTimeout(gpReplay, 60);
  }
};
ACTIONS.gpReplay = () => gpReplay();
// Navigation: als Unter-Seite von „Rennen“, Kachel in „Alle Modi“
{
  const N = NAV.find(n => n.id === 'racing'); if (N && !N.tabs.includes('gp')) { N.tabs.push('gp'); N.sub.push('Grand Prix'); }
  TAB_LVL.gp = GP_LVL; TAB_NAME.gp = 'Grand Prix'; PAGE_DESC.gp = 'Dein Werks-Rennteam: Fahrer anstellen, Teamauto wählen und in der Grand-Prix-Serie um Punkte, Preisgeld und Sponsoren fahren.';
  const _pt = playHubTiles;
  playHubTiles = function () {
    const t = _pt(), T = S.team;
    t.splice(2, 0, { t: 'Grand Prix', ic: 'trophy', col: '#c8202c', act: 'tab', v: 'gp', sub: T ? `${gpTier().name} · Rennen ${Math.min(T.round + 1, GP_ROUNDS)}/${GP_ROUNDS}` : 'Rennteam gründen', badge: !T && S.level >= GP_LVL ? 'NEU' : '' });
    return t;
  };
}
