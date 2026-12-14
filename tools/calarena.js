// Arena-Autos wieder auf gleiche 1/4-Meilen-Zeit bringen (Spielstart-Forschung)
loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0;
const target = { kobra: 13.23 };
const out = {};
for (const [id, t] of Object.entries(target)) {
  const a = ARENA_CARS.find(x => x.id === id); const d0 = a.engine.disp;
  let lo = 2.5, hi = 4;
  const tt = disp => { _simCache.clear(); return computeCar(a.design, Object.assign({}, a.engine, { disp, ind: 'turbo' })).t14; };
  out.range = [tt(2.5), tt(4)];
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (tt(mid) < t) hi = mid; else lo = mid; }
  const d = +((lo + hi) / 2).toFixed(3); out[id] = { old: d0, new: d, t14: +tt(d).toFixed(3) };
}
return out;
