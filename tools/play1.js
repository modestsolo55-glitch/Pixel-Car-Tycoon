loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0; S.level = 30; S.tutDone = true; SET.skipPrep = true;
const out = {}, wait = ms => new Promise(r => setTimeout(r, ms));
async function drive(R, shiftAt) {
  while (R.loading) await wait(20); cancelAnimationFrame(R.raf); R.manual = true; raceStage();
  for (let f = 0; f < 12000 && !R.resultShown; f++) {
    if (R.phase === 'tree') { R.inp.clutch = true; R.inp.gas = R.pv.rpm < R.pc.E.red * 0.6; }
    if (R.phase === 'race' && R.inp.clutch) { R.inp.clutch = false; R.inp.gas = true; }
    if (R.pv.launched && R.pv.rpm >= R.pc.E.red * shiftAt) raceShift(1);
    for (let i = 0; i < 4; i++) raceStep(1 / 240);
  }
}
RSEL.modelId = S.models[0].id; RSEL.track = 'sunset'; RSEL.dist = 'quarter'; setTab('race');
ACTIONS.rstart({ v: OPPONENTS[0].id }); let R = RACE; await drive(R, 0.95);
out.first = { et: +R.p.et.toFixed(3), react: R.p.react && +R.p.react.toFixed(3), code: !!R.shareCode, len: R.shareCode ? R.shareCode.length : 0, btn: !!document.querySelector('[data-act="gduelShare"]') };
const code = R.shareCode; endRace(true);
const G = gduelParse(code); out.parsed = G && { who: G.who, track: G.track, xs: G.xs.length, total: +(G.react + G.et).toFixed(3) };
GDUEL = G; setTab('race'); out.panel = !!document.querySelector('[data-act="gduelGo"]');
ACTIONS.gduelGo(); R = RACE; await drive(R, 0.80);
out.duel = { p: R.p.fin && +(R.p.fin - R.greenT).toFixed(3), o: R.o.fin && +(R.o.fin - R.greenT).toFixed(3), oEt: R.o.et && +R.o.et.toFixed(3), name: R.cfg.opp.name };
endRace(true);
// Regen unterwegs
RSEL.dist = 'half'; ACTIONS.rstart({ v: OPPONENTS[0].id }); R = RACE; R.rainAt = 50; const g0 = R.pc.grip; await drive(R, 0.95);
out.rain = { raining: !!R.raining, k: +(R.rainK || 0).toFixed(2), grip: [+g0.toFixed(3), +R.pc.grip.toFixed(3)] }; drawRace(); endRace(true);
setTab('play'); out.hub = document.querySelectorAll('.ph-tile').length;
out.badBad = gduelParse('ATGHOST1:xyz') === null && gduelParse('foo') === null;
return out;
