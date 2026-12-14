// Vergleich mit echten Autos: 0–100 km/h und 1/4 Meile (Werte ohne 1-Fuss-Rollout)
// [Name, Karosserie, PS, Motor(typ|ev), Aufladung, Motoren/Gänge, kg, Reifenzoll-Index, Reifentyp, echt 0-100, echt 1/4]
loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0; S.level = 30; S.money = 1e7; adminUnlockAll();
const ref = [
  ['Leaf', 'hatch5', 150, 'ev', 'none', 1, 1580, 2, 'street', 7.9, 16.0],
  ['Model3P', 'sedan', 462, 'ev', 'none', 2, 1850, 5, 'sport', 3.3, 11.6],
  ['TaycanTS', 'gt', 761, 'ev', 'none', 2, 2300, 6, 'sport', 2.8, 10.5],
  ['Plaid', 'sedan', 1020, 'ev', 'none', 3, 2160, 6, 'sport', 2.1, 9.3],
  ['Nevera', 'hyperA', 1914, 'ev', 'none', 4, 2300, 6, 'semi', 1.97, 8.6],
  ['GolfGTI', 'hatch5', 245, 'i4', 'turbo', 7, 1430, 3, 'sport', 6.3, 14.7],
  ['MustangGT', 'fastback', 460, 'v8', 'none', 10, 1750, 4, 'sport', 4.4, 12.5],
  ['C8', 'midship', 502, 'v8', 'none', 8, 1530, 5, 'sport', 3.5, 11.2],
  ['HuracanRWD', 'midship', 610, 'v10', 'none', 7, 1470, 5, 'sport', 3.3, 11.0],
  ['RS3', 'rally', 400, 'i4', 'turbo', 7, 1575, 4, 'sport', 3.8, 12.0],
  ['Urus', 'suvcoupe', 650, 'v8', 'twin', 8, 2200, 6, 'sport', 3.6, 11.8],
  ['Chiron', 'hyperB', 1500, 'w16', 'twin', 7, 1995, 6, 'semi', 2.4, 9.4]
];
function buildEngine(type, ind, ps, n) {
  const T = ENGINE_TYPES[type]; let lo = type === 'ev' ? 5 : T.dmin, hi = type === 'ev' ? 400 : T.dmax * 1.6;
  const mk = type === 'ev' ? d => Object.assign(oppEngine('ev', d, 'none', 'alu', 1, 'none', n), { evrev: 'hi' }) : d => Object.assign(oppEngine(type, d, ind, 'alu', n), { exh: 'race' });
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (computeEngine(mk(mid)).ps < ps) lo = mid; else hi = mid; }
  return mk((lo + hi) / 2);
}
const rows = ref.map(([n, body, ps, type, ind, k, kg, tire, tt, r100, r14]) => {
  const B = BODIES[body]; const d = oppDesign(B.cls, body, '#c00', '#fff', { tire, tireType: tt });
  const e = buildEngine(type, ind, ps, k); let c = computeCar(d, e); d.wAdj = kg / c.weight; c = computeCar(d, e);
  return n.padEnd(11) + ' ' + c.drive + ' ps ' + c.ps + ' grip ' + c.grip.toFixed(2) + ' | 0-100 ' + c.t100.toFixed(2) + ' / ' + r100 + ' (' + ((c.t100 / r100 - 1) * 100).toFixed(0) + '%) | 1/4 ' + c.t14.toFixed(2) + ' / ' + r14 + ' (' + ((c.t14 / r14 - 1) * 100).toFixed(0) + '%) trap ' + c.trap14.toFixed(0);
});
return rows;
