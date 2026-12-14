// Physik-Wächter: läuft bei jedem Upload (tools/release.sh). Bricht ab, wenn sich die Fahrphysik unrealistisch verhält.
loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0;
const fails = [], info = {};
const chk = (ok, what, val) => { if (!ok) fails.push(what + (val != null ? ': ' + JSON.stringify(val) : '')); };
const car = (body, eng, extra = {}) => computeCar(Object.assign(defaultDesign(), { body, cls: BODIES[body].cls, tire: 4 }, extra), eng);
const run = (c, sec, inp, setup) => { const v = new Vehicle(c); v.heat = 0.8; v.launched = true; if (setup) setup(v); const tr = []; for (let i = 0; i < sec * 240; i++) { v.step(1 / 240, typeof inp === 'function' ? inp(v, i) : inp); tr.push(v.v); } return { v, tr }; };
const vRed = (c, g) => c.E.red / (c.E.ratios[g - 1] * c.E.final) * RW * Math.PI / 30;

// 1) Begrenzer: im 1. Gang nicht schneller als die Drehzahlgrenze erlaubt
for (const [n, e] of [['V8', oppEngine('v8', 6.0, 'none', 'alu', 6)], ['Turbo', oppEngine('i4', 2.0, 'turbo', 'alu', 6)], ['EV', oppEngine('ev', 80, 'none', 'alu', 1, 'none', 2)]]) {
  const c = car('coupe', e), g1 = vRed(c, 1);
  const { tr } = run(c, c.E.isEV ? 30 : 8, { thr: 1, clutch: false }, v => { v.rpm = c.E.isEV ? 0 : c.E.idle + 0.5 * (c.E.red - c.E.idle); });
  const vmax = Math.max(...tr); info['limiter_' + n] = [+(vmax * 3.6).toFixed(1), +(g1 * 3.6).toFixed(1)];
  chk(vmax <= g1 * 1.01, 'Begrenzer ' + n + ' – Auto wird im Begrenzer schneller', info['limiter_' + n]);
}

// 2) Motorbremse / Rekuperation beim Gaswegnehmen
{
  const c = car('sedan', oppEngine('v8', 6.0, 'none', 'alu', 6));
  const { v } = run(c, 1, { thr: 0, clutch: false }, x => { x.locked = true; x.gear = 2; x.v = vRed(c, 2) * 0.85; });
  const v0 = vRed(c, 2) * 0.85, dec = v0 - v.v; info.engineBrake_g2 = +dec.toFixed(2);
  chk(dec > 0.6 && dec < 3, 'Motorbremse 2. Gang (m/s²)', dec.toFixed(2));
  const ce = car('sedan', oppEngine('ev', 80, 'none', 'alu', 1, 'none', 2));
  const r = run(ce, 1, { thr: 0, clutch: false }, x => { x.locked = true; x.v = 25; }); const de = 25 - r.v.v; info.evRegen = +de.toFixed(2);
  chk(de > 0.5 && de < 3, 'E-Rekuperation (m/s²)', de.toFixed(2));
}

// 3) Echte Autos (volle Forschung): 0–100 und 1/4 Meile in ±12 %
adminUnlockAll(); _simCache.clear();
const build = (type, ind, ps, n) => {
  const T = ENGINE_TYPES[type]; let lo = type === 'ev' ? 5 : T.dmin, hi = type === 'ev' ? 400 : T.dmax * 1.6;
  const mk = type === 'ev' ? d => Object.assign(oppEngine('ev', d, 'none', 'alu', 1, 'none', n), { evrev: 'hi' }) : d => Object.assign(oppEngine(type, d, ind, 'alu', n), { exh: 'race' });
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (computeEngine(mk(mid)).ps < ps) lo = mid; else hi = mid; }
  return mk((lo + hi) / 2);
};
for (const [n, body, ps, type, ind, k, kg, tire, tt, r100, r14] of [
  ['GolfGTI', 'hatch5', 245, 'i4', 'turbo', 7, 1430, 3, 'sport', 6.3, 14.7], ['MustangGT', 'fastback', 460, 'v8', 'none', 10, 1750, 4, 'sport', 4.4, 12.5],
  ['C8', 'midship', 502, 'v8', 'none', 8, 1530, 5, 'sport', 3.5, 11.2], ['Model3P', 'sedan', 462, 'ev', 'none', 2, 1850, 5, 'sport', 3.3, 11.6],
  ['Plaid', 'sedan', 1020, 'ev', 'none', 3, 2160, 6, 'sport', 2.2, 9.3]]) {
  const d = oppDesign(BODIES[body].cls, body, '#c00', '#fff', { tire, tireType: tt }); const e = build(type, ind, ps, k);
  let c = computeCar(d, e); d.wAdj = kg / c.weight; c = computeCar(d, e);
  info[n] = [+c.t100.toFixed(2), +c.t14.toFixed(2)];
  chk(Math.abs(c.t100 / r100 - 1) < 0.12, n + ' 0-100 (Spiel/echt)', [c.t100.toFixed(2), r100]);
  chk(Math.abs(c.t14 / r14 - 1) < 0.08, n + ' 1/4 Meile (Spiel/echt)', [c.t14.toFixed(2), r14]);
}

// 4) Arena-Autos gleich schnell (ohne Forschung)
S.techs = []; _simCache.clear();
{ const ts = ARENA_CARS.map(a => computeCar(a.design, a.engine).t14); const sp = Math.max(...ts) / Math.min(...ts) - 1; info.arenaSpread = +(sp * 100).toFixed(2);
  chk(sp < 0.012, 'Arena-Autos nicht mehr gleich schnell (Spanne %)', (sp * 100).toFixed(2)); }

return { ok: !fails.length, fails, info };
