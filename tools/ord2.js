loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0; S.tutDone = true;
const m = S.models[0], L = S.factory.lines[0]; L.modelId = m.id; L.active = true; L.mode = 'keep'; L.qty = 3;
const O = ordersSt(); O.offer = { id: 'x', client: 'school', name: 'Fahrschule Test', icon: 'check', text: '', cls: ['small'], n: 5, unit: 20000, days: 30, req: [{ k: 'rel', op: 'min', v: 50 }], expires: S.day + 10 };
ORDSEL = m.id; const m0 = S.money; ACTIONS.orderAccept(); const acc = !!O.active;
let doneDay = null; for (let d = 0; d < 40; d++) { tickProduction(1); dayTick(); if (!O.active && doneDay == null) doneDay = d; try { closeModal(); } catch (e) {} }
// verspäteter Auftrag
O.offer = { id: 'y', client: 'taxi', name: 'Taxi Test', icon: 'car', text: '', cls: ['small'], n: 99, unit: 15000, days: 5, req: [], expires: S.day + 10 }; ORDSEL = m.id; ACTIONS.orderAccept();
for (let d = 0; d < 8; d++) { tickProduction(1); dayTick(); try { closeModal(); } catch (e) {} }
return { acc, doneDay, done: O.done, failed: O.failed, ach: S.ach.includes('orders5') };
