/* =============================================================================
   Teil 10m: Cruise-Modus – frei fahren ohne Gegner, Ziel und Zeit.
   Spur wechseln, Verkehr überholen, Automatik oder selbst schalten.
   Nutzt Strecke, Physik, Sound und Zeichnen des Drag Race (RACE.cruise = true).
   ============================================================================= */
const TRAFFIC_IDS = ['hatch3', 'hatch5', 'city', 'sedan', 'wagon', 'mpv', 'suv', 'offroad', 'coupe', 'kei', 'van90'];
const TRAFFIC_COLS = ['#f4f4f4', '#1a1c2c', '#94b0c2', '#b13e53', '#3b5dc9', '#38b764', '#8a8e98', '#ef7d57', '#29366f'];
const trafficAng = k => k / 4 * Math.PI * 2;
// Drei Spuren: 0 = oben (hinten), 1 = Mitte, 2 = unten (vorne). Boden-y je Spur, Trennlinien dazwischen
let CR_LANES = 3, CR_Y0 = 88, CR_DY = 16.5, CR_DIVIDERS = [91, 108], CR_TOP = 75, LANE_NAMES = ['OBEN', 'MITTE', 'UNTEN'];
const CR_LANE_OPTS = [3, 4, 5, 6];
const laneY = f => CR_Y0 + CR_DY * f;
/** Spurzahl setzen: mehr Spuren = breitere Strasse, die Kulisse rückt nach oben */
function crSetLanes(n) {
  CR_LANES = n; const h = { 3: 16.33, 4: 14.5, 5: 13.4, 6: 12.5 }[n] || 16.33;
  CR_TOP = Math.round(124 - h * n); CR_DY = h; CR_Y0 = CR_TOP + h - 3;
  CR_DIVIDERS = Array.from({ length: n - 1 }, (_, i) => Math.round(CR_TOP + h * (i + 1)));
  LANE_NAMES = n === 3 ? ['OBEN', 'MITTE', 'UNTEN'] : Array.from({ length: n }, (_, i) => 'SPUR ' + (i + 1));
}
ACTIONS.crLanes = d => { SET.cruiseLanes = +d.v; saveSettings(); rerender(); };

function startCruise() {
  const m = raceEntry(RSEL.modelId); if (!m) return;
  // Verkehr vorab zeichnen (4 Autos × 4 Radstellungen), damit die Fahrt nicht ruckelt
  const tdesigns = [];
  for (let i = 0; i < 6; i++) {
    const id = TRAFFIC_IDS[(i * 3 + randi(0, 8)) % TRAFFIC_IDS.length];
    tdesigns.push(Object.assign(defaultDesign(), { body: id, cls: BODIES[id].cls, color: pick(TRAFFIC_COLS), rim: 'steel', rimColor: '#c8ccd4', tire: 2, stripe: 'none', sticker: 'none', spoiler: 'none', ride: 0 }));
  }
  tdesigns.forEach(d => { for (let k = 0; k < 4; k++) renderCar(d, { angle: trafficAng(k) }); });
  const pl = { design: m.design, engine: m.engine, name: m.name, brand: m.brand };
  startRace({ player: pl, opp: Object.assign({}, pl, { name: '', react: [0.2, 0.3], skill: 1 }), dist: 'mile', prize: 0, xp: 0, rep: 0, fee: 0, own: true, cruise: true, track: RSEL.track, tod: RSEL.tod });
  const R = RACE;
  crSetLanes(CR_LANE_OPTS.includes(SET.cruiseLanes) ? SET.cruiseLanes : 4);
  const l0 = Math.floor(CR_LANES / 2);
  Object.assign(R, { bgDy: CR_TOP - 75, D: 1e9, phase: 'cruise', traffic: [], tdesigns, lane: l0, laneF: l0, pY: laneY(l0), auto: true, vmax: 0, passed: 0, crashes: 0, nosRefill: 0, spawnT: 1 });
  raceMsg('FREIE FAHRT!', '#a7f070', 3);
  cruiseWorldInit(R);
  tipOnce('cruise2', '<b>Cruisen:</b> rechtes Pedal = Gas, linkes = Bremse, SPUR ↑↓ zum Ausweichen, <b>Zoom</b> oben für mehr Übersicht. Behalte den <b>Tank</b> im Blick!', 10000);
  R.pv.x = 0; R.pv.launched = true; R.pv.locked = false; R.ov.x = -1e6;
  R.inp.brake = false;
  const top = $('#race .rpanel .hf'); if (top) top.textContent = `${m.name} · CRUISEN · ${_raceBG.T.name}`;
  const q = $('#rquit'); if (q) { q.textContent = 'Beenden'; q.insertAdjacentHTML('beforebegin', '<button class="btn sm gray" id="cr-zoom">Zoom</button>'); $('#cr-zoom').addEventListener('click', cruiseZoom); }
  R.zoom = CRUISE_ZOOMS.includes(SET.cruiseZoom) ? SET.cruiseZoom : 0.85;
  const ctl = $('#race .rctl'); ctl.classList.add('cr');
  ctl.innerHTML = `<button class="rbtn shift" id="cr-up">SPUR ↑</button><button class="rbtn shift" id="cr-dn">SPUR ↓</button>
    <button class="rbtn clutch" data-hold="brake">BREMSE</button><button class="rbtn gas" data-hold="gas">GAS</button>
    <button class="rbtn shift" id="cr-gd">−</button><button class="rbtn shift" id="cr-gu">+</button>
    <button class="rbtn stage on" id="cr-auto">AUTO</button><button class="rbtn stage" id="cr-horn">HUPE</button><button class="rbtn nos" id="rb-nos">NOS</button>`;
  $$('[data-hold]', ctl).forEach(b => {
    const k = b.dataset.hold;
    const on = e => { e.preventDefault(); RACE.inp[k] = true; b.classList.add('on'); audioStart(); };
    const off = e => { e.preventDefault(); RACE.inp[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  const tap = (id, fn) => $('#' + id).addEventListener('pointerdown', e => { e.preventDefault(); fn(); });
  tap('cr-up', () => cruiseLane(-1)); tap('cr-dn', () => cruiseLane(1));
  tap('cr-gu', () => cruiseShift(1)); tap('cr-gd', () => cruiseShift(-1));
  tap('cr-auto', cruiseAuto); tap('cr-horn', cruiseHorn); tap('rb-nos', raceNos);
  pedalize(ctl);
  if ($('#rb-nos')) $('#rb-nos').disabled = !R.pc.nos;
}
ACTIONS.cruise = () => startCruise();

const CRUISE_ZOOMS = [1, 0.85, 0.72, 0.6];
/** Zoom-Stufe wechseln (100 % → 75 % → 60 % → 50 %) */
function cruiseZoom() {
  const R = RACE; if (!R || !R.cruise) return;
  const i = CRUISE_ZOOMS.indexOf(R.zoom);
  R.zoom = CRUISE_ZOOMS[(i + 1) % CRUISE_ZOOMS.length];
  SET.cruiseZoom = R.zoom; saveSettings();
  raceMsg('ZOOM ' + Math.round(100 / R.zoom * 100) / 100 + 'X WEITER', '#73eff7', 1);
}
/** Warnschilder am Bildrand: nächstes Auto vor dir pro Spur mit Meterangabe, Polizei hinter dir */
function cruiseDrawRadar(ctx, z, camX) {
  const R = RACE, pv = R.pv;
  const pitch = Math.min(13, 55 / Math.max(1, CR_LANES - 1)), boxY = lane => Math.round(110 - pitch * (CR_LANES - 1) + pitch * clamp(Math.round(lane), 0, CR_LANES - 1));          // feste Zeilen je Spur (bei jedem Zoom gut lesbar, unter den Meldungen)
  const cands = R.traffic.map(c => ({ lane: Math.round(c.laneF ?? c.lane), d: c.x - c.len - pv.x, c, tag: '' }));
  if (R.street && R.ov && R.ov.x > -1e5 && R.street.st !== 'race') cands.push({ lane: R.street.lane, d: R.ov.x - (R.sprites.o ? R.sprites.o.L / PPM : 4.5) - pv.x, tag: 'RIVALE ' });
  if (R.world) for (const o of R.world.onc) if (o.crashT == null) cands.push({ lane: 0, d: o.x - pv.x, c: o, tag: 'GEGEN ', onc: true });
  for (let lane = 0; lane < CR_LANES; lane++) {
    const near = cands.filter(o => o.lane === lane && o.d > -1 && o.d < 260).sort((a, b) => a.d - b.d)[0];
    if (!near) continue;
    const d = Math.max(0, Math.round(near.d)), same = Math.abs(R.laneF - lane) < 0.5;
    const danger = near.onc ? same && d < 90 : same && d < 25, warn = near.onc ? d < 170 : same ? d < 60 : d < 25;
    const col = danger ? (Math.floor(R.t * 8) % 2 ? '#ff4b55' : '#ffffff') : warn ? '#ffcd75' : '#a7f070';
    const txt = near.tag + d + ' M', lab = LANE_NAMES[lane], w = textW(txt) + textW(lab) + 26, x = RW0 - w - 3, y = boxY(lane);
    ctx.fillStyle = danger ? 'rgba(120,10,20,0.85)' : 'rgba(13,15,26,0.8)'; ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = col; ctx.fillRect(x, y, 2, 10);
    ctx.beginPath(); ctx.moveTo(x + 6, y + 2); ctx.lineTo(x + 11, y + 5); ctx.lineTo(x + 6, y + 8); ctx.closePath(); ctx.fill();
    cxText(ctx, txt, x + 14, y + 2, col, 1);
    cxText(ctx, lab, x + w - 3, y + 2, same ? '#f4f4f4' : '#6a7a90', 1, 'r');
    // Warnton, wenn du schnell auf ein Auto in deiner Spur zufährst
    if (near.c && danger && (near.onc || pv.v - near.c.v > 3) && !near.c.warned) { near.c.warned = true; popSound(0.08, 1500); setTimeout(() => popSound(0.08, 1500), 120); }
  }
  if (R.police) {
    const d = Math.max(0, Math.round(pv.x - R.police.x)), txt = 'POLIZEI ' + d + ' M', w = textW(txt) + 18, y = boxY(R.police.laneF);
    ctx.fillStyle = 'rgba(13,15,26,0.85)'; ctx.fillRect(3, y, w, 10);
    ctx.fillStyle = Math.floor(R.t * 4) % 2 ? '#41a6f6' : '#ff4b55'; ctx.fillRect(w + 1, y, 2, 10);
    ctx.beginPath(); ctx.moveTo(10, y + 2); ctx.lineTo(5, y + 5); ctx.lineTo(10, y + 8); ctx.closePath(); ctx.fill();
    cxText(ctx, txt, 13, y + 2, '#c8dcff', 1);
  }
}
function cruiseLane(dir) { const R = RACE; if (!R || !R.cruise) return; const n = clamp(R.lane + dir, 0, CR_LANES - 1); if (n !== R.lane) { R.lane = n; popSound(0.05, 1800); const v = R.pv; v.vR = (v.vR || 0) + 2.2; v.vF = (v.vF || 0) + 2.6; } }
function cruiseAuto() {
  const R = RACE; if (!R || !R.cruise || R.pc.E.isEV) return;
  R.auto = !R.auto; const b = $('#cr-auto'); if (b) b.classList.toggle('on', R.auto);
  raceMsg(R.auto ? 'AUTOMATIK' : 'SELBST SCHALTEN', '#73eff7', 1.2);
}
function cruiseShift(dir) {
  const R = RACE; if (!R || !R.cruise || R.pc.E.isEV) return;
  if (R.auto) cruiseAuto();
  raceShift(dir);
}
function cruiseHorn() {
  if (streetAccept()) raceMsg('RENNEN ANGENOMMEN!', '#a7f070', 1);
  if (!AUD || !RACE || RACE.muted) return;
  try {
    const now = AUD.currentTime, g = AUD.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.06, now + 0.02); g.gain.setValueAtTime(0.06, now + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38); g.connect(AUD.destination);
    for (const f of [415, 523]) { const o = AUD.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(now); o.stop(now + 0.4); }
  } catch (e) { /* egal */ }
}
function cruiseKey(e, down) {
  const R = RACE, k = e.key;
  if (R.shopOpen) { if (down && (k === 'Enter' || k === ' ' || k === 'Escape')) { cwBuy('go'); e.preventDefault(); } return; }
  if (k === ' ' || k === 'ArrowRight' || k === 'd' || k === 'D') { R.inp.gas = down; e.preventDefault(); if (down) audioStart(); }
  else if (k === 'ArrowLeft' || k === 'Shift' || k === 'a' || k === 'A') { R.inp.brake = down; e.preventDefault(); }
  else if (!down) return;
  else if (k === 'ArrowUp' || k === 'w' || k === 'W') { cruiseLane(-1); e.preventDefault(); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') { cruiseLane(1); e.preventDefault(); }
  else if (e.repeat) return;
  else if (k === '+' || k === 'e' || k === 'E') cruiseShift(1);
  else if (k === '-' || k === 'q' || k === 'Q') cruiseShift(-1);
  else if (k === 'm' || k === 'M') cruiseAuto();
  else if (k === 'h' || k === 'H') cruiseHorn();
  else if (k === 'z' || k === 'Z') cruiseZoom();
  else if (k === 'n' || k === 'N') raceNos();
  else if (k === 'Escape') endRace(true);
}

function cruiseStep(dt) {
  const R = RACE, pv = R.pv, I = R.inp, E = R.pc.E;
  R.t += dt;
  if (R.msgT > 0) R.msgT -= dt;
  R.shake = Math.max(0, R.shake - dt * 6);
  R.flame.p = Math.max(0, R.flame.p - dt);
  if (R.shopOpen) { I.gas = false; pv.v = 0; }                                           // an Tankstelle/Shop: Auto steht
  pv.step(dt, { thr: throttleStep(R, dt, I.gas && !I.brake && !R.shopOpen ? (R.fuel > 0 ? 1 : 0.25) : 0), clutch: false });
  R.brakeF = clamp((R.brakeF || 0) + (I.brake ? dt * 4 : -dt * 8), 0, 1);                  // Bremsdruck baut sich auf
  if (R.brakeF > 0) pv.v = Math.max(0, pv.v - 9.5 * R.brakeF * dt);
  else if (!I.gas) pv.v = Math.max(0, pv.v - 0.25 * dt);                       // Lager/Reifen – Motorbremse rechnet jetzt Vehicle.step je Gang
  // Automatik: hoch bei hoher Drehzahl, runter wenn der Motor zu tief dreht
  if (R.auto && !E.isEV && pv.shiftT <= 0) {
    if (I.gas && pv.rpm >= E.red * 0.92 && pv.gear < E.ratios.length) { pv.shiftUp(); R.flame.p = 0.1; fxExhaust('p', 'pop'); if (E.ind === 'turbo' || E.ind === 'twin') blowOff(); }
    else if (pv.gear > 1 && pv.rpm < E.red * (I.gas ? 0.42 : 0.28)) { if (pv.shiftDown() && !I.gas && pv.v > 8) downshiftFeel(R); }
  }
  // weicher Spurwechsel
  R.laneV = (R.laneV || 0) + ((R.lane - R.laneF) * 34 - (R.laneV || 0) * 10) * dt;        // Spurwechsel mit Masse (S-Kurve)
  R.laneF = clamp(R.laneF + R.laneV * dt, -0.08, CR_LANES - 1 + 0.08);
  R.pY = laneY(R.laneF);
  R.vmax = Math.max(R.vmax, pv.v * 3.6);
  // NOS füllt sich 20 s nach dem Verbrauch wieder auf
  if (R.pc.nos && pv.nosUsed && pv.nosT <= 0) { R.nosRefill += dt; if (R.nosRefill > 20) { pv.nosUsed = false; R.nosRefill = 0; raceMsg('NOS AUFGEFÜLLT', '#73eff7', 1.2); } }
  cruiseTraffic(dt);
  cruisePlusStep(dt);
  cruiseWorldStep(R, dt);
  speedShake(R);
  suspStep(pv, dt, { idle: pv.v < 0.5 && I.gas ? 0.4 : 0 });
  tireSmokeStep('p', pv, dt);
  fxStep(R, dt);
}

/** Verkehr: langsamere Autos auf beiden Spuren, die man überholen kann */
function cruiseTraffic(dt) {
  const R = RACE, pv = R.pv;
  trafficAI(R, dt);
  for (const c of R.traffic) {                                         // nicht in den Vordermann fahren
    const front = R.traffic.filter(o => o !== c && o.lane === c.lane && o.x > c.x).sort((a, b) => a.x - b.x)[0];
    if (front && front.x - front.len - c.x < 3) c.v = Math.min(c.v, front.v);
    c.x += c.v * dt;
  }
  R.traffic = R.traffic.filter(c => c.x > pv.x - 40 && c.x < pv.x + 300);
  R.spawnT -= dt;
  if (R.traffic.length < CR_LANES * 2 && R.spawnT <= 0 && pv.v > 3 && !(R.street && ['count', 'race'].includes(R.street.st))) {
    let lane = randi(0, CR_LANES - 1); const x = pv.x + rand(30, 70);
    if (lane === 0 && (cwCountryAt(x) || cwCountryAt(x + 80))) lane = randi(1, 2);          // obere Spur der Landstrasse = Gegenverkehr
    // nie alle drei Spuren gleichzeitig zustellen, und nicht in die Spur des Herausforderers
    const blocked = new Set(R.traffic.filter(c => c.lane !== lane && Math.abs(c.x - x) < 22).map(c => c.lane));
    if (!R.traffic.some(c => c.lane === lane && Math.abs(c.x - x) < 18) && blocked.size < CR_LANES - 1 && !(R.street && R.street.lane === lane)) {
      const rk = Math.random(), kind = rk < 0.1 ? 'truck' : rk < 0.16 ? 'bus' : rk < 0.27 ? 'bike' : 'car';
      if (kind === 'car') { const d = pick(R.tdesigns), s = renderCar(d, { angle: 0 }); R.traffic.push({ x, lane, laneF: lane, v: rand(12, 24), d, len: s.L / PPM, passed: false, kind }); }
      else { const B = BIG_KINDS[kind]; R.traffic.push({ x: x + B.len * 0.5, lane, laneF: lane, v: rand(B.v[0], B.v[1]), col: pick(TRAFFIC_COLS), len: B.len, passed: false, kind }); }
    }
    R.spawnT = rand(0.9, 2.8);
  }
  for (const c of R.traffic) {
    const rear = c.x - c.len;
    if (!c.passed && pv.x - (R.sprites.p ? R.sprites.p.L / PPM : 4.5) > c.x) { c.passed = true; R.passed++; cruiseStat('cpass', 1); }
    if (Math.abs((c.laneF ?? c.lane) - R.laneF) > 0.45) continue;
    if (pv.x > rear && pv.x < c.x && pv.v > c.v) {                                 // aufgefahren
      const dv = pv.v - c.v;
      pv.v = Math.max(0, c.v - 1); pv.x = rear - 0.05;
      R.shake = Math.min(5, 1 + dv * 0.3); R.crashes++;
      raceMsg(dv > 8 ? 'CRASH!' : 'ANGESTUPST!', '#ff4b55', 1); popSound(0.25, 260);
    }
  }
}

/** Autos nach Spur sortiert zeichnen (hintere Spur zuerst) */
function cruiseDrawCars(ctx, W, camX, sh) {
  const R = RACE, items = [];
  for (const c of R.traffic) items.push({ y: laneY(c.laneF ?? c.lane), f: () => {
    const k = Math.floor((((c.x / 0.31) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * 4) % 4;
    const lit = !!(_raceBG.T.night || _raceBG.T.lights || R.inTunnel), s = c.kind && c.kind !== 'car' ? bigVehicle(c.kind, c.col, lit) : renderCar(c.d, { angle: trafficAng(k) }), gy = Math.round(laneY(c.laneF ?? c.lane));
    const x0 = W(c.x) - (s.ox + s.L);
    if (x0 > RW_ + 10 || x0 + s.W < -10) return;
    if (_raceBG.T.night) ctx.filter = 'brightness(0.55) saturate(0.8)';
    ctx.drawImage(s.cv, x0, gy - s.gy, s.W, s.H); ctx.filter = 'none';
    if (_raceBG.T.night || _raceBG.T.lights) { ctx.fillStyle = 'rgba(255,60,80,0.8)'; ctx.fillRect(x0 + s.ox - 1, gy - 7, 2, 2); }
    drawBlinker(ctx, c, x0 + s.ox, W(c.x), gy);
  } });
  items.push({ y: R.pY + 0.01, f: () => { drawRaceCar(ctx, 'p', R.pv, W(R.pv.x), Math.round(R.pY * 2) / 2); drawSmoke(ctx, 'p', camX, sh); } });
  cruisePlusCars(items, ctx, W, camX, sh);
  cruiseWorldCars(items, ctx, W);
  items.sort((a, b) => a.y - b.y).forEach(i => i.f());
  cruiseWorldFront(ctx, W);
}
