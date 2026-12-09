// Sammeltest: alle Seiten, Drag Race, Cruisen (Welt, Verkehr), Karriere, Foto, Anprobe, Tuning, Wirtschaft
loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0; S.level = 30; S.money = 1e7; adminUnlockAll(); SET.skipPrep = true;
const out = {}, errs = [];
const step = (n, f) => { try { f(); } catch (e) { errs.push(n + ': ' + e.message); } };
// alle Seiten
let tabs = 0; for (const t of Object.keys(TABS)) step('tab ' + t, () => { if (t === 'world') return; setTab(t); tabs++; if (TABS[t].tick) TABS[t].tick(0.05, 1); });
out.tabs = tabs;
// Designer-Reiter + Anprobe
step('design', () => { setTab('home'); setTab('design'); out.pick = !!$('.gpick'); ACTIONS.gedit({ v: S.models[0].id }); for (const k of ['form', 'lack', 'raeder', 'aero', 'extras']) ACTIONS.dtab({ v: k }); ACTIONS.dtab({ v: 'raeder' }); ACTIONS.dset({ k: 'tireType', v: 'slick' }); out.tryBar = !!$('.gchg .btn'); out.tireApplied = S.models[0].tireType; ACTIONS.dundo(); out.undo = S.models[0].tireType !== 'slick'; ACTIONS.dset({ k: 'tireType', v: 'slick' }); setTab('interior'); ACTIONS.gpick(); ACTIONS.gnew(); setTab('design'); out.newHead = !!$('[data-act=dsave][data-v=new]'); ACTIONS.gpick(); });
// Bedienung: Motor-Karten, Rückgängig, Berater, Postfach, Bild-Auswahl, Fabrik-Auswahl
step('ux', () => { setTab('home'); setTab('engine'); out.epick = !!$('.gpick'); ACTIONS.eload({ v: S.engines[0].id }); const ex0 = S.engines[0].exh; ACTIONS.eset({ k: 'exh', v: ex0 === 'sport' ? 'stock' : 'sport' }); ACTIONS.eundo(); out.eundo = S.engines[0].exh === ex0;
  setTab('home'); out.adv = !!$('.adv'); _toastBg = true; toast('Test-Meldung'); _toastBg = false; ACTIONS.inbox(); out.inbox = document.querySelectorAll('.ibx').length; closeModal();
  setTab('tuning'); out.cpk = document.querySelectorAll('.cpk').length; ACTIONS.lpick({ v: 0 }); out.lpick = document.querySelectorAll('.lpgrid .cpk').length; closeModal(); ACTIONS.gfav({ v: S.models[0].id }); });
// Legenden: alle zeichnen, eine nachbauen, Gegner vorhanden
step('legends', () => { let n = 0; for (const id of Object.keys(LEGEND_BODIES)) { renderCar(Object.assign(defaultDesign(), { body: id, cls: BODIES[id].cls }, LEGEND_LOOK[id] || {}), {}); n++; } out.legends = n;
  setTab('home'); setTab('design'); ACTIONS.glegend({ v: 'contessa' }); out.legendDraft = S.draft.body + '/' + (validateDesign(S.draft) || 'ok'); out.legendOpps = OPPONENTS.filter(o => ['muscle', 'contessa', 'fenice'].includes(o.id)).length; ACTIONS.gpick(); });
// Startseite mit fahrendem Auto, Fabrik, Innenraum zeichnen
step('scenes', () => { setTab('home'); const hc = $('#herocv'); if (hc) drawHeroScene(hdCtx(hc, 3), 2.5, modelById(hc.dataset.m)); out.hero = !!hc;
  setTab('factory'); TABS.factory.tick(0.05, 3); setTab('interior'); if (TABS.interior.tick) TABS.interior.tick(0.05, 3); out.scenes = true; });
// Tuning einbauen
step('tuning', () => { setTab('tuning'); ACTIONS.tpick({ v: 'chip' }); ACTIONS.tbuy({ v: 'chip' }); out.tuned = (S.models[0].tune || {}).chip; });
// Drag Race bis ins Ziel
const m = S.models[0]; Object.assign(m, { body: 'supra', cls: 'sport', tire: 6 }); Object.assign(getEngine(m.engineId), CRATE_ENGINES.find(c => c.id === 'cr_j30').e); _carCache.clear();
RSEL.modelId = m.id; RSEL.track = 'harbor'; ACTIONS.rstart({ v: 'street' });
let R = RACE; while (R.loading) await new Promise(r => setTimeout(r, 20)); cancelAnimationFrame(R.raf); R.manual = true; raceStage();
for (let f = 0; f < 8000 && !R.resultShown; f++) {
  if (R.phase === 'tree') { R.inp.clutch = true; R.inp.gas = R.pv.rpm < R.pc.E.red * 0.6; }
  if (R.phase === 'race' && R.inp.clutch) { R.inp.clutch = false; R.inp.gas = true; }
  if (R.pv.launched && R.pv.rpm > R.pc.E.red * 0.92) raceShift(1);
  if (R.pv.launched && f === 600) raceShift(-1);
  for (let i = 0; i < 4; i++) raceStep(1 / 240);
  if (f % 300 === 0) drawRace();
}
out.race = { shown: R.resultShown, et: R.p.et && +R.p.et.toFixed(2), result: !!$('.rr') };
endRace(true);
// Cruisen mit Welt
SET.cruiseLanes = 4; RSEL.track = 'tokyo'; RSEL.tod = 'night'; setTab('race'); ACTIONS.cruise();
R = RACE; while (R.loading) await new Promise(r => setTimeout(r, 20)); cancelAnimationFrame(R.raf); R.manual = true; R.nextOffer = 0; R.inp.gas = true;
R.world.feats = [{ kind: 'tunnel', x0: 200, x1: 500, told: true }, { kind: 'country', x0: 600, x1: 1300, told: true }]; R.world.nextX = 1500;
for (let f = 0; f < 6000; f++) { for (let i = 0; i < 4; i++) cruiseStep(1 / 240); if (f % 400 === 0) drawRace(); if (R.pv.v < 15) R.inp.gas = true; }
out.cruise = { km: +(R.pv.x / 1000).toFixed(2), traffic: R.traffic.length, street: R.street && R.street.st, crashes: R.crashes };
endRace(true);
// Karriere-Boss
step('career', () => { setTab('career'); out.career = document.querySelectorAll('[data-act="cstart"]').length; });
// Foto
step('photo', () => { ACTIONS.dphoto(); photoDraw(); out.photo = !!$('#photocv'); closeModal(); });
// Wirtschaft 60 Tage mit Werbung
step('eco', () => { const L = S.factory.lines[0]; L.modelId = S.models[0].id; L.active = true; L.mode = 'keep'; L.qty = 999; startCampaign('flyer'); for (let d = 0; d < 60; d++) { tickProduction(1); dayTick(); } out.aware = Math.round(awareness() * 100); });
out.errs = errs;
document.querySelectorAll('#toasts > *').forEach(e => e.remove());
return out;
