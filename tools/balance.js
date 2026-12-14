// Balance-Bot: spielt YEARS Jahre wie ein vernünftiger Spieler (Aufruf: python tools/harness.py balance balance.js; Ausgabe Monate/Geld/Level)
// Mehrjahres-Balance: ein „vernünftiger Spieler“ als Bot – produziert, setzt Preise, wirbt mit Vorschau,
// forscht, baut Fabrik aus, rüstet Motoren mit Fertigmotoren auf, fährt wöchentlich Rennen, die er gewinnen kann.
loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0;
const YEARS = window.__YEARS || 3, out = { months: [], events: [] };
const ev = t => { if (out.events.length < 60) out.events.push('T' + S.day + ': ' + t); };
const silent = () => document.querySelectorAll('#toasts > *').forEach(e => e.remove());
const prodModels = () => S.models.filter(m => S.factory.lines.some(l => l.active && l.modelId === m.id));
function assignLines() {
  const ranked = S.models.slice().sort((a, b) => bestPrice(b).profit - bestPrice(a).profit);
  S.factory.lines.forEach((L, i) => { const m = ranked[i % ranked.length]; L.modelId = m.id; L.active = true; L.mode = 'keep'; L.qty = 3; });
}
function priceAll() { for (const m of S.models) { const b = bestPrice(m); if (b) m.price = b.price; } }
function doResearch() { let any = true; while (any) { any = false; for (const t of TECHS.slice().sort((a, b) => a.lvl - b.lvl || a.cost - b.cost)) if (techState(t) === 'avail' && research(t.id)) { any = true; ev('Forschung ' + t.name); } } }
function doFactory() {
  const n = nextStageInfo(); if (n && n.ok && S.money > n.st.cost * 2.5) { buyStage(); ev('Fabrikstufe ' + S.factory.stage); }
  const lc = lineCost(); if (S.factory.lines.length < STAGES[S.factory.stage].maxLines && S.money > lc * 3) { if (buyLine()) { ev('Linie ' + S.factory.lines.length); assignLines(); } }
  for (const k of Object.keys(UPGRADES)) { const c = upgradeCost(k); if (S.money > c * 4) buyUpgrade(k); }
}
function doMarkets() { for (const k of Object.keys(MARKETS)) { const K = MARKETS[k]; if (!(S.markets || {})[k] && S.level >= K.lvl && S.money > K.open * 3) { S.money -= K.open; (S.markets = S.markets || {})[k] = { since: S.day }; ev('Markt ' + K.name); } } }
function doOrders() { const O = ordersSt(); if (O.offer) { const fit = S.models.find(x => orderFits(O.offer, x) && O.offer.unit > carOf(x).prodCost * 1.1); if (fit) { ORDSEL = fit.id; ACTIONS.orderAccept(); out.ordersTaken = (out.ordersTaken || 0) + 1; } else ACTIONS.orderDecline(); } }
function doAds() {
  if (S.campaigns.some(c => c.until > S.day)) return;
  const fc = campaignForecasts(); const id = fc._best; if (!id) return;
  const C0 = CAMPAIGNS.find(c => c.id === id); if (S.money > C0.cost * 1.5) { startCampaign(id); out.ads = (out.ads || 0) + 1; }
}
// Motor-Upgrade: besten Fertigmotor (nach Gewinn/Tag) kaufen, wenn er sich in ~60 Tagen bezahlt macht
function newModels() {
  for (const cls of CLASS_ORDER) {
    if (S.models.some(m => BODIES[m.body].cls === cls)) continue;
    const b = Object.keys(BODIES).find(k => BODIES[k].cls === cls && (!BODIES[k].tech || has(BODIES[k].tech)) && !BODIES[k].premium);
    if (!b) continue;
    const d = Object.assign(defaultDesign(), { body: b, cls, name: 'Bot ' + cls, engineId: S.models[0].engineId, tire: 3 });
    S.draft = d; const m = saveModelFromDraft(true);
    if (m) { m.price = bestPrice(m).price; ev('Neues Modell ' + cls + ' (' + b + ')'); assignLines(); }
  }
}
function doEngine() {
  for (const m of prodModels()) doEngineFor(m);
}
function doEngineFor(m) {
  const cur = bestPrice(m).profit;
  let best = null;
  for (const C of CRATE_ENGINES) {
    if (S.level < C.lvl) continue;
    const e = crateFull(C); e.id = '__try'; S.engines.push(e); const keepId = m.engineId; m.engineId = '__try'; _carCache.clear();
    const p = bestPrice(m).profit, price = cratePrice(C);
    m.engineId = keepId; S.engines.pop(); _carCache.clear();
    if (p - cur > 0 && (p - cur) * 60 > price && (!best || p - price / 60 > best.score)) best = { C, score: p - price / 60, price };
  }
  if (best && S.money > best.price * 1.3) {
    S.money -= best.price; const e = crateFull(best.C); e.id = 'e' + S.day + Math.floor(Math.random() * 1e4); S.engines.push(e); dynoMark(engKey(e));
    m.engineId = e.id; _carCache.clear(); ev('Motor ' + best.C.name + ' in ' + m.name);
  }
}
// Rennen: einmal pro Woche gegen den stärksten Gegner, den das beste Auto (perfekt gefahren, +0,15 s Fahrfehler) schlägt
const oppT = {}; for (const o of OPPONENTS) oppT[o.id] = computeCar(o.design, o.engine).t14;
let raceMoney = 0, raceWins = 0;
function doRace() {
  const best = S.models.map(m => carOf(m)).reduce((a, b) => (b.t14 < a.t14 ? b : a));
  const myT = best.t14 + 0.15;
  const can = OPPONENTS.filter(o => S.level >= o.lvl && S.money >= o.fee && oppT[o.id] + 0.05 > myT).sort((a, b) => b.prize * oppPrizeMul(b.id) - a.prize * oppPrizeMul(a.id))[0];
  if (!can) return;
  const pz = Math.round(can.prize * oppPrizeMul(can.id)); oppWinMark(can.id);
  S.money += pz - can.fee; addXP(can.xp); raceMoney += pz - can.fee; raceWins++;
  return best;
}
const bossOK = t14 => BOSSES.filter(b => computeCar(b.design, b.engine).t14 + 0.05 > t14 + 0.15).length;
assignLines(); priceAll();
let lastSold = 0;
for (let d = 0; d < 365 * YEARS; d++) {
  tickProduction(1); dayTick();
  if (d % 7 === 0) { priceAll(); doAds(); doRace(); doMarkets(); }
  doOrders(); if (S.pendingDefect) ACTIONS.defectPick({ v: 'recall' }); try { if (S.fair && S.fair.booked == null && S.fair.next - S.day < 15 && S.models.length) ACTIONS.fairBook({ v: S.models[S.models.length - 1].id + '|m' }); } catch (e) {}
  if (d % 3 === 0) { doResearch(); doFactory(); }
  if (d % 30 === 15) { newModels(); doEngine(); }
  if (d % 30 === 29) {
    const best = S.models.map(m => carOf(m)).reduce((a, b) => (b.t14 < a.t14 ? b : a));
    out.months.push({ mon: (d + 1) / 30 | 0, money: Math.round(S.money), lvl: S.level, techs: S.techs.length, sold30: S.stats.sold - lastSold, aware: Math.round(awareness() * 100), stage: S.factory.stage, lines: S.factory.lines.length, ps: best.ps, t14: +best.t14.toFixed(2), bosses: bossOK(best.t14), rep: Math.round(S.rep) });
    lastSold = S.stats.sold; silent();
  }
}
out.models = S.models.map(m => { const c = carOf(m); return [m.name, c.cls, Math.round(c.ps), m.price, Math.round(c.value), Math.round(c.prodCost), m.stat.sold, Math.round((m.stat.rev - m.stat.cost) / 1e6) + 'M', +demandBreakdown(m).total.toFixed(2)]; });
out.fin = S.fin ? JSON.stringify(S.fin).slice(0, 400) : '';
out.ordersDone = ordersSt().done; out.ordersFailed = ordersSt().failed; out.markets = Object.keys(S.markets || {}); out.fairWins = S.stats.fairWins || 0; out.reviews = S.models.map(m => m.rev ? +(m.rev.sum / m.rev.n).toFixed(2) : null); out.value = companyValue();
out.raceMoney = raceMoney; out.raceWins = raceWins; out.ach = S.ach.length;
out.eliteT = ELITE.map(b => +computeCar(b.design, b.engine).t14.toFixed(2));
out.bossT = BOSSES.map(b => +computeCar(b.design, b.engine).t14.toFixed(2));
silent();
return out;
