// Gegner-Zeiten (1/4 Meile) bei Spielstart-Forschung und bei voller Forschung
loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0;
const lists = { OPP: OPPONENTS, BOSS: BOSSES, ELITE, WM, ARENA: ARENA_CARS };
const run = () => { const r = {}; _simCache.clear(); for (const [ln, L] of Object.entries(lists)) for (const o of L) if (o.design && o.engine) { const c = computeCar(o.design, o.engine); r[ln + ':' + o.id] = +c.t14.toFixed(3); } return r; };
const early = run();
adminUnlockAll(); const full = run();
return { early, full };
