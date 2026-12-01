/* =============================================================================
   Teil 10r: Cruise-Welt – entlang der Strecke tauchen nacheinander auf:
   Tankstelle, Tuning-Shop (anhalten = Menü), Tunnel, Landstrasse mit Gegenverkehr
   auf der oberen Spur. Dazu ein Tank, der sich beim Fahren leert.
   ============================================================================= */
const CW_KINDS = [['gas', 0.34], ['shop', 0.2], ['tunnel', 0.2], ['country', 0.26]];
const CW_TANK_M = 12000;
const CW_BAY = [1, 8.5];                                   // Halte-Feld: Autofront muss hier stehen (Meter ab Gebäudebeginn)                                    // Reichweite mit vollem Tank (Meter bei Vollgas)

function cruiseWorldInit(R) {
  R.world = { feats: [], nextX: 350 + Math.random() * 250, onc: [], oncT: 2, kmAcc: 0, lastKind: '' };
  R.fuel = 1; R.inTunnel = false; R.shopOpen = false;
}
const cwFeat = (R, kind, x) => R.world && R.world.feats.find(f => f.kind === kind && x >= f.x0 && x <= f.x1);
const cwCountryAt = x => !!(RACE && cwFeat(RACE, 'country', x));

/** nächste Stelle der Strecke planen (immer ein Stück voraus, nie überlappend) */
function cwPlan(R) {
  const W_ = R.world;
  while (W_.nextX < R.pv.x + 900) {
    let kind;
    if (R.fuel < 0.35 && !W_.feats.some(f => f.kind === 'gas' && f.x0 > R.pv.x)) kind = 'gas';          // Tank fast leer: Tankstelle kommt bestimmt
    else { let r = Math.random(), acc = 0; kind = CW_KINDS.find(([, w]) => (acc += w) > r)[0]; if (kind === W_.lastKind) kind = kind === 'gas' ? 'country' : 'gas'; }
    const x0 = W_.nextX, len = kind === 'tunnel' ? 260 + Math.random() * 160 : kind === 'country' ? 700 + Math.random() * 400 : 6;
    const f = { kind, x0, x1: x0 + len, used: false, told: false };
    W_.feats.push(f); W_.lastKind = kind;
    if (R.nextMeet > x0 - 200 && R.nextMeet < f.x1 + 200) R.nextMeet = f.x1 + 400;                         // Treffpunkt nicht in den Tunnel legen
    W_.nextX = f.x1 + 350 + Math.random() * 450;
  }
  W_.feats = W_.feats.filter(f => f.x1 > R.pv.x - 200);
}

function cruiseWorldStep(R, dt) {
  if (!R.world) cruiseWorldInit(R);
  const pv = R.pv, W_ = R.world;
  cwPlan(R);
  // Tank: leert sich mit Strecke und Gas
  const dx = pv.v * dt;
  R.fuel = Math.max(0, R.fuel - dx / CW_TANK_M * (R.inp.gas ? 1 : 0.35));
  if (R.fuel < 0.2 && !R.fuelWarn) { R.fuelWarn = true; raceMsg('TANK FAST LEER! NÄCHSTE TANKSTELLE ANFAHREN', '#ffcd75', 3); popSound(0.08, 600); tipOnce('fuel', 'Tank fast leer: Die nächste <b>Tankstelle</b> kommt bald. Brems und halte im <b>gelben Feld</b> an.'); }
  if (R.fuel > 0.3) R.fuelWarn = false;
  // Kilometer für Ziele und Erfolge
  W_.kmAcc += dx; if (W_.kmAcc >= 1000) { W_.kmAcc -= 1000; cruiseStat('ckm', 1); }
  // Hinweise und Anhalten
  for (const f of W_.feats) {
    const ahead = f.x0 - pv.x;
    if (!f.told && ahead < 260 && ahead > 0) {
      f.told = true;
      if (f.kind === 'gas') raceMsg('TANKSTELLE IN ' + Math.round(ahead / 10) * 10 + ' M: IM GELBEN FELD ANHALTEN', '#ffcd75', 3);
      if (f.kind === 'shop') raceMsg('TUNING-SHOP IN ' + Math.round(ahead / 10) * 10 + ' M: IM BLAUEN FELD ANHALTEN', '#73eff7', 3);
      if (f.kind === 'country') raceMsg('LANDSTRASSE: GEGENVERKEHR AUF DER OBEREN SPUR!', '#ff7b8a', 3);
      if (f.kind === 'tunnel') raceMsg('TUNNEL', '#c8ccd4', 1.5);
    }
    if ((f.kind === 'gas' || f.kind === 'shop') && !f.used) {
      const inBay = pv.x > f.x0 + CW_BAY[0] && pv.x < f.x0 + CW_BAY[1];
      if (inBay && pv.v < 4.5) { f.used = true; cwOpenStop(f.kind); }
      else if (inBay && !f.hint) { f.hint = true; raceMsg('BREMSEN! HIER ANHALTEN', '#ffcd75', 1.2); }
      else if (pv.x > f.x0 + CW_BAY[1] + 2 && !f.miss) { f.miss = true; raceMsg('VORBEI - NÄCHSTES MAL BREMSEN', '#94b0c2', 1.5); }
    }
  }
  R.inTunnel = !!cwFeat(R, 'tunnel', pv.x - 2);
  cruiseWeatherStep(R, dt);
  cwOncoming(R, dt);
}

/** Zähler für Tagesaufgaben und Erfolge */
function cruiseStat(k, n = 1) {
  if (!S) return;
  S.stats[k] = (S.stats[k] || 0) + n;
  if (typeof chalEvent === 'function') chalEvent('cruise', { k, n });
  checkAchievements();
}

// ---------- Gegenverkehr auf der Landstrasse ----------
function cwOncoming(R, dt) {
  const pv = R.pv, W_ = R.world, sec = W_.feats.find(f => f.kind === 'country' && pv.x > f.x0 - 160 && pv.x < f.x1 - 40);
  if (sec && !sec.cleared) {                                // gleiche Richtung auf der oberen Spur: weg da (ausserhalb des Bildes)
    sec.cleared = true;
    for (const c of R.traffic) if (c.lane === 0 && c.x > pv.x + 25) { if (!R.traffic.some(o => o.lane === 1 && Math.abs(o.x - c.x) < 14)) c.lane = 1; else c.gone = true; }
    R.traffic = R.traffic.filter(c => !c.gone);
  }
  W_.oncT -= dt;
  if (sec && W_.oncT <= 0 && W_.onc.length < 3 && pv.v > 3 && !(R.street && ['count', 'race'].includes(R.street.st))) {
    const x = Math.min(sec.x1, pv.x + rand(170, 260));
    if (x > pv.x + 120 && !W_.onc.some(o => Math.abs(o.x - x) < 40)) {
      const d = pick(R.tdesigns), s = renderCar(d, { angle: 0 });
      W_.onc.push({ x, v: rand(14, 24), d, len: s.L / PPM });
      for (const c of R.traffic) if (c.lane === 0 && c.x > pv.x + 25 && c.x < x) c.lane = 1;
    }
    W_.oncT = rand(1.4, 3.6);
  }
  for (const o of W_.onc) {
    if (o.crashT != null) { o.crashT -= dt; continue; }
    o.x -= o.v * dt;
    for (const c of R.traffic) if (c.lane === 0 && Math.abs(c.x - o.x) < 3) c.lane = 1;            // Auto der Gegenrichtung weicht aus
    // Frontalcrash mit dir
    const pL = R.sprites.p ? R.sprites.p.L / PPM : 4.5;
    if (Math.abs(R.laneF) < 0.45 && pv.x > o.x && pv.x - pL < o.x + o.len) {
      const fine = clamp(Math.round(S.money * 0.02 / 100) * 100, 500, 10000);
      S.money -= fine; o.crashT = 1.2; o.v = 0;
      pv.v = 0; pv.x = o.x - 0.1; R.shake = 6; R.crashes++;
      raceMsg('FRONTALCRASH! REPARATUR -' + fmtMoney(fine), '#ff4b55', 2.5); popSound(0.3, 160); sfx('bad');
    }
  }
  W_.onc = W_.onc.filter(o => (o.crashT == null || o.crashT > 0) && o.x + o.len > pv.x - 40);
}

// ---------- Halt an Tankstelle / Tuning-Shop ----------
function cwOpenStop(kind) {
  const R = RACE; if (!R) return;
  R.shopOpen = kind; R.inp.gas = false; R.inp.brake = false; R.pv.v = 0;
  cruiseStat('stop', 1);
  sfx('click'); cwRenderStop();
}
function cwPrice(id) {
  const R = RACE, L = S.level || 1;
  return { fuel: Math.max(50, Math.round((1 - R.fuel) * 600 / 10) * 10), nos: 800, wash: 300, chip: 1500 + 300 * L, bottle: 2000 + 100 * L, tires: 1200 + 150 * L }[id];
}
function cwRenderStop() {
  const R = RACE; if (!R) return;
  let el = $('#cw-pop');
  if (!R.shopOpen) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'cw-pop'; $('#race').appendChild(el); }
  const gas = R.shopOpen === 'gas', has = !!R.pc.nos;
  const opt = (id, label, info, ok, done) => `<button class="btn ${done ? 'gray' : ok ? 'green' : 'lock'}" data-cw="${id}" ${done || !ok ? 'disabled' : ''}><b>${label}</b><span>${done ? '✓ erledigt' : info}</span></button>`;
  const money = id => S.money >= cwPrice(id);
  const rows = gas ? [
    opt('fuel', 'Volltanken', fmtMoney(cwPrice('fuel')) + ' · Tank ' + Math.round(R.fuel * 100) + ' %', money('fuel'), R.fuel > 0.98),
    has ? opt('nos', 'NOS auffüllen', fmtMoney(cwPrice('nos')), money('nos'), !R.pv.nosUsed) : '',
    opt('wash', 'Waschanlage', fmtMoney(cwPrice('wash')) + ' · +Markenruf', money('wash'), R.washed)
  ] : [
    opt('chip', 'Leistungs-Chip', fmtMoney(cwPrice('chip')) + ' · +10 % Leistung (diese Fahrt)', money('chip'), R.chip),
    opt('bottle', has ? 'NOS-Flasche tauschen' : 'NOS-Flasche einbauen', fmtMoney(has ? cwPrice('nos') : cwPrice('bottle')) + (has ? '' : ' · NOS für diese Fahrt'), S.money >= (has ? cwPrice('nos') : cwPrice('bottle')), has && !R.pv.nosUsed),
    opt('tires', 'Sportreifen', fmtMoney(cwPrice('tires')) + ' · +8 % Grip (diese Fahrt)', money('tires'), R.tires)
  ];
  el.innerHTML = `<div class="cw-box"><div class="cw-h" style="color:${gas ? 'var(--yellow)' : '#73eff7'}">${gas ? '⛽ TANKSTELLE' : '🔧 TUNING-SHOP'}</div>
    <div class="hint" style="margin:0 0 6px">Dein Geld: <b>${fmtMoney(S.money)}</b></div>${rows.join('')}
    <button class="btn yellow" data-cw="go"><b>Weiterfahren</b><span>Enter / Leertaste</span></button></div>`;
  el.querySelectorAll('[data-cw]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cwBuy(b.dataset.cw); }));
}
function cwBuy(id) {
  const R = RACE; if (!R) return;
  if (id === 'go') { R.shopOpen = false; cwRenderStop(); raceMsg('GUTE FAHRT!', '#a7f070', 1); return; }
  const has = !!R.pc.nos, cost = id === 'bottle' && has ? cwPrice('nos') : cwPrice(id);
  if (S.money < cost) { sfx('bad'); return; }
  S.money -= cost; sfx('buy');
  const upd = o => { R.pc = Object.assign({}, R.pc, o); R.pv.c = R.pc; };
  if (id === 'fuel') { R.fuel = 1; raceMsg('VOLLGETANKT', '#a7f070', 1.2); }
  if (id === 'nos' || (id === 'bottle' && has)) { R.pv.nosUsed = false; R.nosRefill = 0; raceMsg('NOS AUFGEFÜLLT', '#73eff7', 1.2); }
  if (id === 'bottle' && !has) { upd({ nos: { mul: 0.3, dur: 4 } }); R.pv.nosUsed = false; const b = $('#rb-nos'); if (b) b.disabled = false; raceMsg('NOS EINGEBAUT – TASTE N', '#73eff7', 1.5); }
  if (id === 'wash') { R.washed = true; addRep(0.3); raceMsg('BLITZBLANK!', '#73eff7', 1.2); }
  if (id === 'chip') { R.chip = true; const tq0 = R.pc.E.torque; upd({ E: Object.assign({}, R.pc.E, { torque: r => tq0(r) * 1.1 }) }); raceMsg('CHIP DRIN: +10 % LEISTUNG', '#ff9bf0', 1.5); }
  if (id === 'tires') { R.tires = true; if (R.gripBase != null) R.gripBase *= 1.08; upd({ grip: R.pc.grip * 1.08 }); R.pv.heat = 0.85; raceMsg('SPORTREIFEN DRAUF', '#a7f070', 1.2); }
  cwRenderStop();
}

// ---------- Zeichnen ----------
/** hinter den Autos: Gebäude, Schilder, Tunnelröhre, Markierungen */
function cruiseWorldBack(ctx, W, camX) {
  const R = RACE; if (!R.world) return;
  const night = _raceBG.T.night;
  for (const f of R.world.feats) {
    const a = W(f.x0), b = W(f.x1);
    if (b < -140 || a > RW_ + 140) continue;
    if (f.kind === 'gas' || f.kind === 'shop') cwDrawBay(ctx, W, f, R);
    ctx.save(); ctx.translate(0, R.bgDy || 0);
    if (f.kind === 'gas') cwDrawGas(ctx, a, night, R.t);
    else if (f.kind === 'shop') cwDrawShop(ctx, a, night, R.t);
    else if (f.kind === 'tunnel') cwDrawTunnelBack(ctx, W, f, night);
    ctx.restore();
    if (f.kind === 'tunnel') continue;
    else if (f.kind === 'country') cwDrawCountry(ctx, W, f, camX);
  }
}
function cwDrawBay(ctx, W, f, R) {
  if (f.used) return;
  const pl = R.sprites.p ? R.sprites.p.L / PPM : 4.5, x0 = W(f.x0 + CW_BAY[0] - pl), x1 = W(f.x0 + CW_BAY[1]);
  const gas = f.kind === 'gas', rgb = gas ? '255,205,117' : '115,239,247', pulse = 0.12 + 0.06 * Math.sin(R.t * 5);
  const yt = CR_TOP + 2, hh = 124 - yt;
  ctx.fillStyle = `rgba(${rgb},${pulse.toFixed(3)})`; ctx.fillRect(x0, yt, x1 - x0, hh);
  ctx.fillStyle = `rgba(${rgb},0.85)`;
  for (let x = x0; x < x1; x += 6) { ctx.fillRect(x, yt, 3, 1); ctx.fillRect(x, 123, 3, 1); }
  ctx.fillRect(x0, yt, 1, hh); ctx.fillRect(x1 - 1, yt, 1, hh);
  cxText(ctx, gas ? 'TANKEN' : 'TUNING', (x0 + x1) / 2, Math.round((yt + 124) / 2) - 3, gas ? '#ffcd75' : '#73eff7', 1, 'c', '#000');
}
function cwSignPost(ctx, x, top, w, h, bg, fg, txt) {
  ctx.fillStyle = '#3a3e48'; ctx.fillRect(x + Math.floor(w / 2), top + h, 2, 75 - top - h);
  ctx.fillStyle = bg; ctx.fillRect(x, top, w, h); ctx.fillStyle = fg; ctx.fillRect(x, top, w, 1); ctx.fillRect(x, top + h - 1, w, 1);
  cxText(ctx, txt, x + w / 2 + 1, top + Math.floor(h / 2) - 2, fg, 1, 'c');
}
function cwDrawGas(ctx, x, night, t) {
  if (night) ctx.filter = 'brightness(0.7)';
  ctx.fillStyle = '#6a6e7a'; ctx.fillRect(x - 8, 64, 112, 11); ctx.fillStyle = '#7a7e8a'; ctx.fillRect(x - 8, 64, 112, 1);   // Vorplatz
  ctx.fillStyle = '#e4e6ec'; ctx.fillRect(x + 50, 46, 44, 29); ctx.fillStyle = night ? '#ffe8a0' : '#9ac8e8'; ctx.fillRect(x + 54, 54, 36, 10);   // Shop mit Fenster
  ctx.fillStyle = '#3a3e48'; ctx.fillRect(x + 66, 64, 8, 11);
  ctx.fillStyle = '#c8ccd4'; ctx.fillRect(x + 4, 42, 3, 33); ctx.fillRect(x + 40, 42, 3, 33);                    // Dach über den Säulen
  ctx.fillStyle = '#f4f4f4'; ctx.fillRect(x - 4, 36, 56, 6); ctx.fillStyle = '#d82838'; ctx.fillRect(x - 4, 39, 56, 2);
  for (const px of [x + 14, x + 28]) { ctx.fillStyle = '#d82838'; ctx.fillRect(px, 62, 6, 13); ctx.fillStyle = '#1a1c2c'; ctx.fillRect(px + 1, 64, 4, 3); ctx.fillStyle = '#73eff7'; ctx.fillRect(px + 2, 65, 2, 1); ctx.fillStyle = '#1a1c2c'; ctx.fillRect(px + 6, 66, 1, 6); }
  ctx.filter = 'none';
  ctx.fillStyle = '#3a3e48'; ctx.fillRect(x + 103, 30, 2, 45);                                                      // Preismast
  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x + 94, 18, 20, 16); ctx.fillStyle = '#d82838'; ctx.fillRect(x + 94, 18, 20, 5);
  cxText(ctx, 'GAS', x + 104, 18, '#ffffff', 1, 'c'); cxText(ctx, '1.89', x + 104, 26, night && Math.floor(t * 2) % 4 ? '#ffcd75' : '#ffe8a0', 1, 'c');
  if (night) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,250,220,0.16)'; ctx.fillRect(x - 2, 42, 52, 33); ctx.restore(); }
}
function cwDrawShop(ctx, x, night, t) {
  if (night) ctx.filter = 'brightness(0.7)';
  ctx.fillStyle = '#5a5e6a'; ctx.fillRect(x - 6, 66, 120, 9);
  ctx.fillStyle = '#3a3e52'; ctx.fillRect(x, 38, 96, 37); ctx.fillStyle = '#4a4e64'; ctx.fillRect(x, 38, 96, 2);
  for (const dx of [6, 50]) { ctx.fillStyle = '#566c86'; ctx.fillRect(x + dx, 50, 40, 25); for (let y = 52; y < 75; y += 3) { ctx.fillStyle = '#4a5a70'; ctx.fillRect(x + dx, y, 40, 1); } }   // Rolltore
  ctx.fillStyle = night ? '#fff0c8' : '#9ac8e8'; ctx.fillRect(x + 50, 50, 40, 9);                                     // offenes Tor mit Licht
  ctx.fillStyle = '#ffcd75'; ctx.fillRect(x + 58, 66, 24, 2); ctx.fillStyle = '#3a3e48'; ctx.fillRect(x + 60, 68, 2, 7); ctx.fillRect(x + 78, 68, 2, 7);   // Hebebühne
  for (let k = 0; k < 4; k++) { ctx.fillStyle = '#1e1e24'; ctx.fillRect(x + 98, 72 - k * 3, 9, 3); ctx.fillStyle = '#3a3a44'; ctx.fillRect(x + 98, 72 - k * 3, 9, 1); }   // Reifenstapel
  ctx.filter = 'none';
  const lit = !night || Math.floor(t * 3) % 7;
  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x + 18, 28, 60, 10); cxText(ctx, 'TUNING', x + 48, 30, lit ? '#73eff7' : '#2a4a5a', 1, 'c');
  ctx.fillStyle = lit ? '#ff4bd0' : '#5a2a4a'; ctx.fillRect(x + 18, 37, 60, 1);
  if (night && lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(115,239,247,0.12)'; ctx.fillRect(x + 12, 24, 72, 18); ctx.restore(); }
}
function cwHill(ctx, sx, dir, night) {
  for (let dx = 0; dx < 60; dx++) {
    const top = Math.round(8 + dx * dx * 0.016 + dx * 0.25), x = sx + dir * dx;
    if (x < -2 || x > RW_ + 2) continue;
    ctx.fillStyle = night ? '#1a3a28' : '#2f6a48'; ctx.fillRect(x, top, 1, 66 - top);
    ctx.fillStyle = night ? '#24503a' : '#4a8a5a'; ctx.fillRect(x, top, 1, 2);
  }
}
function cwDrawTunnelBack(ctx, W, f, night) {
  const a = Math.max(-4, W(f.x0)), b = Math.min(RW_ + 4, W(f.x1));
  cwHill(ctx, W(f.x0), -1, night); cwHill(ctx, W(f.x1), 1, night);
  if (b <= a) return;
  ctx.fillStyle = night ? '#1a3a28' : '#2f6a48'; ctx.fillRect(a, -30, b - a, 38);                                       // Berg über der Röhre
  ctx.fillStyle = '#26282f'; ctx.fillRect(a, 8, b - a, 14);                                                             // Decke
  ctx.fillStyle = '#3a3d48'; ctx.fillRect(a, 22, b - a, 53);                                                            // Wand
  ctx.fillStyle = '#33363f'; for (let y = 28; y < 70; y += 6) ctx.fillRect(a, y, b - a, 1);
  ctx.fillStyle = '#4a4d58'; ctx.fillRect(a, 70, b - a, 5);                                                            // Notgehweg
  for (let k = Math.ceil(f.x0 / 4); k * 4 < f.x1; k++) { const x = W(k * 4); if (x < a - 4 || x > b) continue; ctx.fillStyle = '#ffb050'; ctx.fillRect(x, 24, 4, 1); ctx.fillStyle = '#7a5a30'; ctx.fillRect(x, 25, 4, 1); }
  for (let k = Math.ceil(f.x0 / 60); k * 60 < f.x1; k++) { const x = W(k * 60); if (x < a || x > b - 8) continue; ctx.fillStyle = '#38b764'; ctx.fillRect(x, 50, 8, 5); ctx.fillStyle = '#f4f4f4'; ctx.fillRect(x + 2, 51, 2, 3); }   // Notausgang
  for (const px of [W(f.x0), W(f.x1)]) { ctx.fillStyle = '#7a7e8a'; ctx.fillRect(px - 3, 4, 6, 71); ctx.fillStyle = '#9a9eaa'; ctx.fillRect(px - 3, 4, 6, 2); }   // Portale
}
function cwDrawCountry(ctx, W, f, camX) {
  const a = Math.max(0, W(f.x0)), b = Math.min(RW_, W(f.x1));
  if (b > a) {
    for (let i = Math.floor(camX / 6) - 1; i < camX / 6 + RW_ / PPM / 6 + 1; i++) {                                       // gelbe Mittellinie
      const x = W(i * 6); if (x + 3 * PPM < a || x > b) continue;
      ctx.fillStyle = '#ffcd75'; ctx.fillRect(Math.max(a, x), CR_DIVIDERS[0], Math.min(b, x + 3 * PPM) - Math.max(a, x), 1);
    }
    for (let k = Math.ceil(f.x0 / 30); k * 30 < f.x1; k++) {                                                               // Pfeile auf der Gegenspur
      const x = W(k * 30); if (x < a || x > b - 10) continue;
      const ay = Math.round(laneY(0)) - 4; ctx.fillStyle = 'rgba(240,240,240,0.55)'; ctx.fillRect(x + 3, ay, 7, 1); ctx.fillRect(x + 1, ay - 1, 2, 3); ctx.fillRect(x, ay, 1, 1); ctx.fillRect(x + 2, ay - 2, 1, 1); ctx.fillRect(x + 2, ay + 2, 1, 1);
    }
  }
  ctx.save(); ctx.translate(0, RACE.bgDy || 0);
  const s0 = W(f.x0 - 20), s1 = W(f.x1);
  if (s0 > -30 && s0 < RW_ + 10) { cwSignPost(ctx, s0, 40, 22, 12, '#f4f4f4', '#d82838', '! !'); cxText(ctx, 'GEGENVERKEHR', s0 + 12, 32, '#ffcd75', 1, 'c', '#000'); }
  if (s1 > -30 && s1 < RW_ + 10) { cwSignPost(ctx, s1, 44, 24, 10, '#f4f4f4', '#566c86', 'ENDE'); }
  ctx.restore();
}
/** Gegenverkehr in die Spur-Sortierung einreihen (gespiegelt, fährt nach links) */
function cruiseWorldCars(items, ctx, W) {
  const R = RACE; if (!R.world) return;
  const lights = !!(_raceBG.T.night || _raceBG.T.lights || R.inTunnel);
  for (const o of R.world.onc) items.push({ y: laneY(0) - 0.02, f: () => {
    const k = Math.floor((((o.x / 0.31) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * 4) % 4;
    const s = renderCar(o.d, { angle: trafficAng(k) }), fx = W(o.x), gy = Math.round(laneY(0));
    if (fx > RW_ + 10 || fx + s.W < -10) return;
    ctx.save(); if (o.crashT != null) ctx.globalAlpha = clamp(o.crashT / 0.6, 0, 1);
    if (_raceBG.T.night && !R.inTunnel) ctx.filter = 'brightness(0.55) saturate(0.8)';
    ctx.translate(fx, 0); ctx.scale(-1, 1); ctx.drawImage(s.cv, -(s.ox + s.L), gy - s.gy, s.W, s.H); ctx.restore();
    if (lights) { ctx.fillStyle = '#fff8d0'; ctx.fillRect(fx, gy - 7, 2, 2); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(fx, 0, fx - 40, 0); g.addColorStop(0, 'rgba(255,245,200,0.45)'); g.addColorStop(1, 'rgba(255,245,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(fx, gy - 7); ctx.lineTo(fx - 40, gy - 12); ctx.lineTo(fx - 40, gy + 1); ctx.closePath(); ctx.fill(); ctx.restore(); }
  } });
}
/** über den Autos: Tunnel-Dunkelheit mit vorbeiziehenden Lampen */
function cruiseWorldFront(ctx, W) {
  const R = RACE; if (!R.world) return;
  for (const f of R.world.feats) {
    if (f.kind !== 'tunnel') continue;
    const a = Math.max(0, W(f.x0)), b = Math.min(RW_, W(f.x1));
    if (b <= a) continue;
    const dy = R.bgDy || 0, ry = Math.round((CR_TOP + 124) / 2);
    ctx.fillStyle = 'rgba(4,4,14,0.4)'; ctx.fillRect(a, 22 + dy, b - a, 104 - dy);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = Math.ceil(f.x0 / 4); k * 4 < f.x1; k++) {
      const x = W(k * 4) + 2; if (x < a - 30 || x > b + 30) continue;
      const g = ctx.createRadialGradient(x, 26 + dy, 0, x, 26 + dy, 22); g.addColorStop(0, 'rgba(255,180,90,0.22)'); g.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 22, 24 + dy, 44, 24);
      const gr = ctx.createRadialGradient(x, ry, 0, x, ry, 34); gr.addColorStop(0, 'rgba(255,170,80,0.07)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = gr; ctx.fillRect(x - 34, ry - 34, 68, 68);
    }
    ctx.restore();
  }
}
/** nach dem Wetter: Berg und Decke über dem Tunnel (verdeckt Regen und den Verkehr oben) */
function cruiseWorldTop(ctx, W) {
  const R = RACE; if (!R.world) return;
  const night = _raceBG.T.night;
  for (const f of R.world.feats) {
    if (f.kind !== 'tunnel') continue;
    const a = Math.max(-4, W(f.x0)), b = Math.min(RW_ + 4, W(f.x1));
    if (b <= a) continue;
    ctx.save(); ctx.translate(0, R.bgDy || 0); ctx.fillStyle = night ? '#1a3a28' : '#2f6a48'; ctx.fillRect(a, -30, b - a, 38);
    ctx.fillStyle = night ? '#24503a' : '#4a8a5a'; ctx.fillRect(a, 0, b - a, 2);
    ctx.fillStyle = '#26282f'; ctx.fillRect(a, 8, b - a, 14); ctx.fillStyle = '#1c1d22'; ctx.fillRect(a, 21, b - a, 1);
    for (const px of [W(f.x0), W(f.x1)]) if (px > -4 && px < RW_ + 4) { ctx.fillStyle = '#7a7e8a'; ctx.fillRect(px - 3, 4, 6, 18); ctx.fillStyle = '#9a9eaa'; ctx.fillRect(px - 3, 4, 6, 2); }
    ctx.restore();
  }
}
/** Tankanzeige oben links */
function cruiseWorldOverlay(ctx) {
  const R = RACE; if (R.fuel == null) return;
  const low = R.fuel < 0.2, col = low ? (Math.floor(R.t * 4) % 2 ? '#ff4b55' : '#ffcd75') : R.fuel < 0.4 ? '#ffcd75' : '#a7f070', y = 22;
  ctx.fillStyle = 'rgba(13,15,26,0.75)'; ctx.fillRect(3, y - 1, 66, 8);
  cxText(ctx, 'TANK', 5, y, low ? col : '#94b0c2', 1);
  ctx.fillStyle = '#22263a'; ctx.fillRect(27, y + 1, 40, 4); ctx.fillStyle = col; ctx.fillRect(27, y + 1, Math.round(40 * R.fuel), 4);
}
