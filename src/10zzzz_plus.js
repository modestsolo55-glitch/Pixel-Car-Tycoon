/* ===================== AutoTycoon – Plus-Paket (2026-12) =====================
   1) Automatikgetriebe (Wandler) als Motor-Option
   2) Schalt-Protokoll + Ergebnis-Auswertung „Wo ging Zeit verloren?“ mit Tipp
   3) Rennfahr-Coach im ersten Drag Race
   ============================================================================ */

// ---------- 1) Automatikgetriebe ----------
const TRANS = {
  manual: { name: 'Handschaltung', tech: null },
  auto: { name: 'Automatik', tech: null }
};
{
  const _ce = computeEngine;
  computeEngine = function (e) {
    const E = _ce(e);
    if (e && e.trans === 'auto' && !E.isEV) {
      // Wandler: kein Doppelkupplungs-Vorteil, ~0,15–0,19 s pro Schaltung, etwas schwerer und teurer
      E.auto = true;
      E.shiftTime = Math.max(0.15, (0.24 - E.gears * 0.008) * (e.shiftMul || 1));
      E.weight += 18; E.cost += Math.round(1200 * ECON_K); E.cons *= 1.03;
    }
    return E;
  };
}
{
  const _up = Vehicle.prototype.shiftUp;
  Vehicle.prototype.shiftUp = function () {
    const q = _up.call(this);
    if (q && this.c.E.auto) { this.bonusT = 0; this.shiftT = this.c.E.shiftTime; this.lastShift = 'auto'; return 'auto'; }   // kein Perfekt-Bonus
    return q;
  };
}

// ---------- 2) Schalt-Protokoll ----------
{
  const _rs = raceShift;
  raceShift = function (dir) {
    const R = RACE;
    const pre = R && R.pv && R.pv.launched && dir > 0 ? { g: R.pv.gear, u: R.pv.rpm / R.pc.E.red, lim: R.pv.limiterT || 0 } : null;
    const n0 = R ? R.p.shifts.length : 0;
    const r = _rs(dir);
    if (pre && RACE === R && R.p.shifts.length > n0) (R.p.shiftLog = R.p.shiftLog || []).push(Object.assign(pre, { q: R.p.shifts[R.p.shifts.length - 1] }));
    return r;
  };
}
const fmtS = (x, d = 2) => x.toFixed(d).replace('.', ',');

/** Auswertung nach dem Rennen: Bestzeit des Autos (perfekter Fahrer) gegen die eigene Zeit, Gründe und ein Tipp */
function rrAnalysisHTML(R) {
  const p = R.p, cfg = R.cfg, E = R.pc.E;
  if (p.blown || !p.et) {
    if (p.foul) return `<div class="rr-ana"><b>Tipp</b><div class="rr-tip">Frühstart: Erst losfahren, wenn die Ampel <b>grün</b> wird – die gelben Lichter zählen herunter.</div></div>`;
    return '';
  }
  const dist = cfg.dist || 'quarter', ideal = distTime(R.pc, dist), oIdeal = distTime(R.oc, dist);
  const lost = Math.max(0, p.et - ideal), log = p.shiftLog || [];
  const limLost = log.reduce((a, s) => a + (s.q === 'late' ? s.lim : 0), 0);
  const early = log.filter(s => s.q === 'early'), late = log.filter(s => s.q === 'late');
  const rows = [];
  if (p.launchQ && p.launchQ !== 'auto') rows.push('Start: ' + { perfect: '<span class="g">perfekt</span>', high: '<span class="y">zu viel Gas</span> (Räder drehen durch)', low: '<span class="y">zu wenig Drehzahl</span>' }[p.launchQ]);
  if (log.length && !E.auto) rows.push('Schaltungen: ' + log.map(s => `${s.g}→${s.g + 1} ${s.q === 'perfect' ? '<span class="g">perfekt</span>' : s.q === 'good' ? 'gut' : s.q === 'early' ? `<span class="y">zu früh (${Math.round(s.u * 100)} %)</span>` : `<span class="r">zu spät (${fmtS(s.lim)} s im Begrenzer)</span>`}`).join(' · '));
  if (E.auto && log.length) rows.push(`Automatik: ${log.length} Schaltungen, je ${fmtS(E.shiftTime)} s`);
  if (p.react != null) rows.push(`Reaktion: ${fmtS(p.react, 3)} s${p.react > 0.2 ? ' <span class="y">(gut wäre unter 0,15 s)</span>' : ''}`);
  // ein Tipp – der wichtigste zuerst
  let tip;
  if (late.length && limLost > 0.15) tip = `Du hängst im Begrenzer fest (zusammen ${fmtS(limLost)} s). Schalte, sobald die Schaltlichter <b>blau</b> werden.`;
  else if (early.length >= 2) tip = `Du schaltest zu früh. Warte, bis die Nadel im <b>grünen Bogen</b> ist (ab ${Math.round(SHIFT_PERFECT * 100)} % der Drehzahl).`;
  else if (p.launchQ === 'low') tip = 'Mehr Drehzahl beim Start: Kupplung + Gas halten, bis die Nadel im <b>grünen Bereich</b> steht.';
  else if (p.launchQ === 'high') tip = R.pc.tireType === 'street' || R.pc.tireType === 'sport' ? 'Zu viel Gas am Start lässt die Räder durchdrehen. Weniger Drehzahl – oder <b>Drag-Reifen</b> in der Rennvorbereitung.' : 'Weniger Drehzahl beim Start, sonst drehen die Räder durch.';
  else if (p.react != null && p.react > 0.25) tip = 'Deine Reaktion kostet Zeit: Kupplung genau loslassen, wenn das <b>dritte gelbe Licht</b> ausgeht.';
  else if (E.auto && lost > 0.2) tip = 'Die Automatik startet nur mit Stall-Drehzahl und schaltet langsamer. Mit <b>Handschaltung</b> (Motor-Designer → Getriebe-Art) holst du mehr heraus, wenn du sauber schaltest.';
  else if (!playerWins() && lost < 0.3 && ideal > oIdeal + 0.02) tip = `Gut gefahren – aber selbst perfekt wärst du hier ${fmtS(ideal - oIdeal)} s langsamer als dein Gegner. Du brauchst ein schnelleres Auto: mehr Leistung (Motor, Tuning), weniger Gewicht oder bessere Reifen.`;
  else if (lost < 0.08) tip = 'Fast perfekt gefahren – viel schneller geht es mit diesem Auto nicht.';
  else tip = 'Achte auf sauberes Schalten im blauen Bereich – dort liegt noch Zeit.';
  return `<div class="rr-ana"><b>Wo ging Zeit verloren?</b>
    <div class="rr-ana-sum">Bestmöglich mit diesem Auto hier: <b>${fmtS(ideal, 3)} s</b> · deine Zeit ${fmtS(p.et, 3)} s → ${lost < 0.03 ? '<span class="g">praktisch nichts verschenkt</span>' : `<span class="${lost > 0.4 ? 'r' : 'y'}">${fmtS(lost)} s verschenkt</span>`}</div>
    ${rows.length ? `<ul>${rows.map(r => `<li>${r}</li>`).join('')}</ul>` : ''}
    <div class="rr-tip">${ico('star')} ${tip}</div></div>`;
}
{
  const _srr = showRaceResult;
  showRaceResult = function () {
    const R = RACE, r = _srr.apply(this, arguments);
    try {
      if (R && !R.cfg.duel) {
        const box = $('#race .rr'), ex = box && box.querySelector('.rr-extra');
        if (ex) ex.insertAdjacentHTML('beforebegin', rrAnalysisHTML(R));
        if (R.coach && S) { S.coachDone = true; coachShow(R, null); }
      }
    } catch (e) { console.error(e); }
    return r;
  };
}

// ---------- 3) Rennfahr-Coach (erstes Drag Race) ----------
function coachShow(R, txt, hl) {
  let el = document.getElementById('rcoach');
  if (!txt) { if (el) el.remove(); document.querySelectorAll('.coach-hl').forEach(b => b.classList.remove('coach-hl')); return; }
  if (!el) { el = document.createElement('div'); el.id = 'rcoach'; const st = document.querySelector('#race .rstage') || document.getElementById('race'); if (!st) return; st.appendChild(el); }
  if (el._t !== txt) { el._t = txt; el.innerHTML = txt; }
  const want = hl || [];
  document.querySelectorAll('.coach-hl').forEach(b => { if (!want.some(s => b.matches(s))) b.classList.remove('coach-hl'); });
  want.forEach(s => document.querySelectorAll('#race ' + s).forEach(b => b.classList.add('coach-hl')));
}
function coachStep(R) {
  const pv = R.pv, E = R.pc.E, touch = matchMedia('(pointer: coarse)').matches, auto = !!E.auto;
  const k = (t, key) => touch ? `<b>${t}</b>` : `<b>${t}</b> (Taste ${key})`;
  const hold = auto ? k('BREMSE', 'B') : k('KUPPLUNG', 'Shift'), holdSel = auto ? '.rbtn.brake' : '.rbtn.clutch';
  if (R.phase === 'prestage') return coachShow(R, `${ico('star')} <b>Rennfahr-Coach</b><br>Tippe auf ${k('STAGE', 'S')} – dein Auto rollt an die Startlinie.`, ['#rb-stage']);
  if (!pv.launched) {
    if (R.phase === 'race') return coachShow(R, `<b>GRÜN!</b> Lass ${hold} los – ${k('GAS', 'Leertaste')} bleibt gedrückt!`, [holdSel]);
    if (auto) return coachShow(R, `Halte ${hold} und ${k('GAS', 'Leertaste')} gedrückt. Bei <b>Grün</b> die Bremse loslassen.`, [holdSel, '.rbtn.gas']);
    const u = pv.rpm / E.red, z = launchZone(R.pc);
    return coachShow(R, `Halte ${hold} und ${k('GAS', 'Leertaste')} gedrückt und bring die Nadel in den <b>grünen Bereich</b>${Math.abs(u - z.c) <= z.w ? ' – <span class="g">genau so!</span>' : u > z.c + z.w ? ' – <span class="y">etwas weniger Gas</span>' : ''}. Warte auf Grün.`, [holdSel, '.rbtn.gas']);
  }
  if (E.isEV) return coachShow(R, R.t - R.p.launchT < 4 ? 'E-Autos haben keinen Gang zum Schalten – einfach <b>Gas halten</b>!' : null);
  if (auto) return coachShow(R, R.t - R.p.launchT < 4 ? 'Die <b>Automatik</b> schaltet selbst – einfach Gas halten.' : null);
  const n = R.p.shifts.length;
  if (n >= 3 || R.p.fin) return coachShow(R, null);
  if (pv.rpm / E.red >= SHIFT_PERFECT && pv.gear < E.ratios.length) return coachShow(R, `<b>JETZT HOCHSCHALTEN!</b> ${k('+', 'Pfeil hoch')} drücken`, ['#rb-up']);
  return coachShow(R, n ? `${R.p.shifts[n - 1] === 'perfect' ? '<span class="g">Perfekt!</span> ' : ''}Gas halten – schalte wieder, wenn die Lichter <b>blau</b> werden.` : 'Gas halten! Schalte hoch, wenn die Schaltlichter <b>blau</b> werden.', n ? [] : ['#rb-up']);
}
{
  const _sr = startRace;
  startRace = function (cfg) {
    const r = _sr(cfg), R = RACE;
    if (R && R.cfg === cfg) {
      const ctl = document.querySelector('#race .rctl'); if (ctl) ctl.classList.toggle('auto', !!R.pc.E.auto);
      R.coach = !!(S && !cfg.duel && !cfg.cruise && (S.coachDone === false || (S.coachDone == null && !(S.stats && S.stats.races))));   // nur im allerersten Rennen oder auf Wunsch
    }
    return r;
  };
  const _st = raceStep;
  raceStep = function (dt) { _st(dt); const R = RACE; if (R && R.coach && !R.resultShown) { R._coachT = (R._coachT || 0) + dt; if (R._coachT > 0.05) { R._coachT = 0; coachStep(R); } } };
  const _end = endRace;
  endRace = function (quit, silent) { coachShow(RACE, null); return _end(quit, silent); };
}
ACTIONS.setCoach = () => { if (S) S.coachDone = false; toast(`${ico('star')} Der Rennfahr-Coach begleitet dich im nächsten Drag Race.`, 'good'); };
