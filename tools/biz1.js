loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0; S.tutDone = true; S.level = 20; S.money = 3e6; adminUnlockAll();
const out = { orders: [], why: [] };
const m = S.models[0], L = S.factory.lines[0]; L.modelId = m.id; L.active = true; L.mode = 'keep'; L.qty = 3;
for (const k of Object.keys(MARKETS)) { S.markets = S.markets || {}; S.markets[k] = { since: 0 }; }
out.mult = +marketMul(m).toFixed(2); out.monthly = marketsMonthly();
for (let d = 0; d < 240; d++) {
  const O = ordersSt();
  if (O.offer) { const fit = S.models.find(x => orderFits(O.offer, x)); out.orders.push([O.offer.name, O.offer.n, O.offer.unit, !!fit]); const c = carOf(m); out.why.push(O.offer.cls.join('/') + ' ' + O.offer.req.map(r => r.k + (r.op === 'max' ? '<=' : '>=') + r.v + '(' + (+reqVal(c, r.k)).toFixed(1) + ')').join(' ') + ' cls=' + c.cls); if (fit) { ORDSEL = fit.id; L.modelId = fit.id; ACTIONS.orderAccept(); } else ACTIONS.orderDecline(); }
  tickProduction(1); dayTick(); if (S.pendingDefect) ACTIONS.defectPick({ v: 'recall' }); try { closeModal(); } catch (e) {}
  document.querySelectorAll('#toasts > *').forEach(e => e.remove());
}
const O = ordersSt(); out.done = O.done; out.failed = O.failed; out.active = O.active && [O.active.got, O.active.n];
out.value = companyValue(); out.ipoReady = ipoReady();
S.level = 20; if (out.value < 8e6) { S.money += 3e7; } const v2 = companyValue(); out.value2 = v2;
setTab('stock'); out.ipoBtn = !!document.querySelector('[data-act="ipoGo"]'); ACTIONS.ipoGo(); ACTIONS._confirmYes();
out.ipo = S.stock2 && { price: S.stock2.price, own: S.stock2.own };
for (let d = 0; d < 100; d++) { tickProduction(1); dayTick(); try { closeModal(); } catch (e) {} document.querySelectorAll('#toasts > *').forEach(e => e.remove()); }
out.after = S.stock2 && { price: +S.stock2.price.toFixed(2), mood: +S.stock2.mood.toFixed(2), hist: S.stock2.hist.length };
setTab('stock'); out.chart = !!$('#stockcv'); setTab('markets'); out.mkCards = document.querySelectorAll('[data-act="mkOpen"],[data-act="mkClose"]').length; setTab('market'); out.ordPanel = /Großaufträge/.test(document.body.innerHTML);
return out;
