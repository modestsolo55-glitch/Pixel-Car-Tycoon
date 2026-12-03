/* =============================================================================
   Teil 10w: Rennvorbereitung
   Vor einem Drag Race gegen einen Gegner: Strecke & Wetter, geschätzte Zeiten
   (du gegen Gegner), Reifenwahl NUR für dieses Rennen mit Empfehlung, Tipps
   zu Startdrehzahl, Schaltpunkt und Burnout. In den Einstellungen abschaltbar.
   ============================================================================= */
let PREP = null;
/** Perfekt gefahrene Zeit eines Autos mit Reifentyp tt auf Strecke trk über Distanz dist (wie im Rennen: Nässe zählt) */
function prepTime(design, engine, tt, trk, dist, isOpp) {
  const c = computeCar(Object.assign({}, design, tt ? { tireType: tt } : {}), engine), TT = TRACKS[trk] || {};
  let c2 = c;
  if (TT.grip) c2 = isOpp ? Object.assign({}, c, { grip: c.grip * TT.grip }) : Object.assign({}, c, { grip: Math.max(0.3, c.grip * TT.grip + (c.tireWet || 0)), launch: (c.launch || 0) * 0.3 });
  if (dist === 'eighth' || dist === 'quarter' || !DISTS[dist]) { const r = simulateRun(c2); return { t: dist === 'eighth' ? r.t18 : r.t14, car: c }; }
  return { t: distTimeRaw(c2, dist), car: c };
}
const tireUsable = k => { const t = TIRE_TYPES[k]; return t && (!t.tech || has(t.tech)); };

function prepOpen(oppId) {
  const m = raceEntry(RSEL.modelId), o0 = OPPONENTS.find(x => x.id === oppId); if (!m || !o0) return; const o = oppLive(o0);
  const trk = RSEL.track, T = TRACKS[trk], dist = RSEL.dist, D = distOf(dist);
  const cur = m.design.tireType || 'street';
  if (!PREP || PREP.opp !== oppId || PREP.model !== m.id) PREP = { opp: oppId, model: m.id, tire: cur };
  // Zeiten je Reifentyp
  const tires = Object.keys(TIRE_TYPES).filter(tireUsable).map(k => ({ k, t: prepTime(m.design, m.engine, k, trk, dist).t }));
  const best = tires.reduce((a, b) => (b.t < a.t ? b : a), tires[0]);
  const mine = tires.find(x => x.k === PREP.tire) || tires[0];
  const oppT = prepTime(o.design, o.engine, null, trk, dist, true).t;
  const oppReact = (o.react[0] + o.react[1]) / 2, diff = oppT + oppReact - (mine.t + 0.2);   // eigene Reaktion ~0,2 s angenommen
  const known = carKnown(m.car);
  const wet = !!T.grip, hot = !!T.hot, night = RSEL.tod === 'night' || trackIsNight(trk, RSEL.tod);
  const E = m.car.E, lz = launchZone(m.car);
  const rpm = v => fmtNum(Math.round(v / 100) * 100);
  const tips = [];
  if (wet) tips.push(`${ico('nos')}<span><b>Nasse/glatte Bahn</b> (${Math.round((1 - T.grip) * 100)} % weniger Grip): Drag-Slicks verlieren hier viel – sanft Gas geben, nicht voll durchtreten.</span>`);
  if (hot) tips.push(`${ico('fire')}<span><b>Heisse Strecke</b>: Reifen sind schon warm – Burnout kaum nötig.</span>`);
  else tips.push(`${ico('fire')}<span><b>Burnout</b> vor dem Staging wärmt die Reifen: deutlich mehr Grip am Start (Reifen-Anzeige grün).</span>`);
  if (!E.isEV) tips.push(`${ico('race')}<span><b>Start</b> bei ca. ${rpm(lz.c * E.red)} U/min (grüner Bereich am Drehzahlmesser) · <b>Schalten</b> ab ${rpm(SHIFT_PERFECT * E.red)} U/min – wenn alle Lichter blau sind.</span>`);
  else tips.push(`${ico('race')}<span><b>E-Auto</b>: kein Schalten – bei Grün einfach voll Gas.</span>`);
  if (!T.weather && !T.grip && ['half', 'mile', 'twomile'].includes(dist)) tips.push(`${ico('nos')}<span><b>Wetter</b>: Auf dieser langen Distanz kann es unterwegs zu regnen beginnen (etwa jedes 4. Rennen). Drag-Slicks werden dann rutschig.</span>`);
  if (night) tips.push(`${ico('star')}<span><b>Nacht</b>: Augen auf die Ampel, die Reaktionszeit zählt mit.</span>`);
  if (o.nos || (o.engine && o.engine.nos && o.engine.nos !== 'none')) tips.push(`${ico('nos')}<span>Der Gegner hat <b>NOS</b>.</span>`);
  const tireRows = tires.map(x => {
    const T0 = TIRE_TYPES[x.k], sel = x.k === PREP.tire;
    return `<button class="prep-tire ${sel ? 'sel' : ''}" data-act="prepTire" data-v="${x.k}"><b>${T0.name}</b>${x.k === best.k ? '<span class="tag g">BESTE WAHL</span>' : ''}${x.k === cur ? '<span class="tag">montiert</span>' : ''}<span class="sp"></span><span>${known ? x.t.toFixed(2) + ' s' : '?.?? s'}</span></button>`;
  }).join('');
  const verdict = !known ? '<span class="muted">Leistung unbekannt – erst auf den Prüfstand.</span>'
    : diff > 0.15 ? `<span class="good">Du bist klar schneller (+${diff.toFixed(2)} s) – sauber fahren reicht.</span>`
    : diff > -0.1 ? `<span class="warn">Sehr knapp (${diff >= 0 ? '+' : ''}${diff.toFixed(2)} s) – Start und Schalten entscheiden!</span>`
    : `<span class="bad">Der Gegner ist schneller (${diff.toFixed(2)} s). Besser tunen oder perfekt fahren.</span>`;
  openModal(`<div class="prep"><h2 class="title">${ico('race', 'big')} Rennvorbereitung</h2>
    <div class="prep-vs">
      <div><div class="prep-lab">DU</div><img src="${carThumbURL(Object.assign({}, m.design, { tireType: PREP.tire }), m.brand)}" alt=""><b>${esc(m.name)}</b><small>${psStr(m.car)} · ${fmtNum(m.car.weight)} kg</small><div class="prep-t">${known ? mine.t.toFixed(2) + ' s' : '?.?? s'}</div></div>
      <div class="prep-x">VS</div>
      <div><div class="prep-lab">${faceImg(o.id, 22)} ${esc(o.name)}</div><img src="${carThumbURL(o.design, o.brand)}" alt=""><b>${esc(o.brand || '')}</b><small>Reaktion ca. ${oppReact.toFixed(2)} s</small><div class="prep-t">${oppT.toFixed(2)} s</div></div>
    </div>
    <div class="prep-verdict">${verdict}<div class="hint" style="margin:2px 0 0">Geschätzt: perfekt gefahren, deine Reaktion mit 0,20 s angenommen.</div></div>
    <div class="row"><div class="col">
      <div class="lbl">Strecke · ${esc(T.name)} · ${D.short}${night ? ' · Nacht' : ''}</div><div class="hint" style="margin:0 2px 6px">${T.desc}</div>
      <div class="lbl">Reifen für dieses Rennen</div><div class="prep-tires">${tireRows}</div>
      <div class="hint">Gilt nur für dieses Rennen – dein Modell behält seine Reifen.</div>
    </div><div class="col"><div class="lbl">Tipps</div>${tips.map(t => `<div class="prep-tip">${t}</div>`).join('')}</div></div>
    <label class="flex" style="margin:6px 2px;cursor:pointer;font-size:12px"><input type="checkbox" data-inp="prepSkip" ${SET.skipPrep ? 'checked' : ''}> Vorbereitung künftig überspringen (Einstellungen)</label>
    <div class="flex prep-foot"><button class="btn gray" data-act="close">Zurück</button><span class="sp"></span><button class="btn green big" data-act="prepGo">Rennen starten${o.fee ? ' (' + fmtMoney(o.fee) + ')' : ''} ›</button></div></div>`);
}
ACTIONS.prepTire = d => { if (PREP && tireUsable(d.v)) { PREP.tire = d.v; try { sfx('click'); } catch (e) { /* egal */ } prepOpen(PREP.opp); } };
INPUTS.prepSkip = el => { SET.skipPrep = el.checked; saveSettings(); };
/** Rennen gegen Gegner o starten (wie bisher), optional mit Reifen nur für dieses Rennen */
function rstartGo(o, tire) {
  const m = raceEntry(RSEL.modelId); if (!m) return;
  if (S.level < o.lvl) { toast(`Gegner erst ab Level ${o.lvl}.`, 'bad'); return; }
  if (S.money < o.fee) { toast('Zu wenig Geld für das Startgeld.', 'bad'); return; }
  S.money -= o.fee;
  const design = tire && tire !== (m.design.tireType || 'street') ? Object.assign({}, m.design, { tireType: tire }) : m.design;
  if (design !== m.design) S.stats.prepTire = 1;
  startRace({ player: { design, engine: m.engine, name: m.name, brand: m.brand, blowAt: m.risk && Math.random() < m.risk ? rand(1.2, 7) : null, salvageId: m.salvage ? m.id : null }, opp: { design: o.design, engine: o.engine, name: o.name, brand: o.brand, react: o.react, skill: o.skill },
    dist: RSEL.dist, prize: Math.round(o.prize * distOf(RSEL.dist).prize * (TRACKS[RSEL.track].prizeMul || 1)), xp: Math.round(o.xp * (1 + (distOf(RSEL.dist).prize - 1) * 0.5)), rep: o.rep, fee: o.fee, oppId: o.id, track: RSEL.track, tod: RSEL.tod });
}
ACTIONS.prepGo = () => { const o0 = PREP && OPPONENTS.find(x => x.id === PREP.opp); if (!o0) return; const o = oppLive(o0); closeModal(); rstartGo(o, PREP.tire); };
ACTIONS.rstart = d => {
  const m = raceEntry(RSEL.modelId); if (!m) return;
  const o0 = OPPONENTS.find(x => x.id === d.v); if (!o0) return; const o = oppLive(o0);
  if (S.level < o.lvl) { toast(`Gegner erst ab Level ${o.lvl}.`, 'bad'); return; }
  if (S.money < o.fee) { toast('Zu wenig Geld für das Startgeld.', 'bad'); return; }
  if (SET.skipPrep) { rstartGo(o, null); return; }
  PREP = null; prepOpen(o.id);
};

(() => {
  const st = document.createElement('style');
  st.textContent = `
  .prep-vs{display:flex;gap:8px;align-items:center;margin:4px 0}
  .prep-vs>div:not(.prep-x){flex:1;text-align:center;background:#262b44;border:2px solid #333c57;padding:6px;min-width:0}
  .prep-vs img{width:100%;display:block;image-rendering:pixelated;background:linear-gradient(#41a6f6,#a8d8f0 68%,#566c86 68%)}
  .prep-vs b,.prep-vs small{display:block}.prep-vs small{color:#94b0c2}
  .prep-lab{display:flex;gap:6px;justify-content:center;align-items:center;font-weight:bold;min-height:24px}
  .prep-t{font-family:'Press Start 2P',monospace;font-size:13px;color:#ffcd75;margin-top:4px}
  .prep-x{font-family:'Press Start 2P',monospace;color:#ef7d57;font-size:14px}
  .prep-verdict{text-align:center;background:rgba(0,0,0,.2);padding:6px;margin:4px 0 8px;font-weight:bold}
  .prep-tires{display:flex;flex-direction:column;gap:3px}
  .prep-tire{display:flex;gap:6px;align-items:center;background:#262b44;border:2px solid #333c57;color:var(--text);padding:5px 8px;cursor:pointer;font:inherit;text-align:left}
  .prep-tire.sel{border-color:#ffcd75;box-shadow:0 0 0 2px rgba(255,205,117,.3)}
  .prep-tire .sp{flex:1}
  .prep-foot{position:sticky;bottom:-14px;background:linear-gradient(transparent,var(--panel) 35%);padding:10px 0 4px;z-index:2}
  .prep-tip span{flex:1;min-width:0}
  .prep-tip{display:flex;gap:6px;align-items:flex-start;font-size:12px;margin:0 0 5px;padding:4px 6px;background:rgba(0,0,0,.18)}
  `;
  document.head.appendChild(st);
})();
