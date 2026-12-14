/* =============================================================================
   Teil 10u: Dirt-Track – Hügelrennen mit Kipp-Physik
   Das Auto ist ein starrer Körper mit zwei gefederten Rädern auf einer Hügelstrecke.
   Gas = vorwärts (in der Luft: Nase hoch), Bremse = bremsen/rückwärts (in der Luft: Nase runter).
   Dach berührt den Boden = umgekippt. Tank leert sich, Kanister füllen ihn, Münzen bringen Geld.
   Modi: Rennen gegen einen Rivalen bis 1000 m oder freie Fahrt so weit wie möglich.
   ============================================================================= */
const DIRT_PPM = 18, DIRT_GOAL = 1000;
const DIRT_TRACKS = {
  quarry: { name: 'Steinbruch',   lvl: 1, cap: 4.6, amp: 3.2, grow: 1 / 450, freq: 1,    mu: 0.9,  seed: 3, sky: ['#5a8fd8', '#cfe3f5'], hills: '#8a8f9c', ground: [118, 92, 66], top: '#9aa0a8', deco: 'rock', coin: 25, rivalV: 18.5 },
  dunes:  { name: 'Wüstendünen',  lvl: 4, cap: 5.6, amp: 4.2, grow: 1 / 420, freq: 0.75, mu: 0.72, seed: 7, sky: ['#3a8ae0', '#f6e0b0'], hills: '#d8a868', ground: [214, 170, 100], top: '#f0cc88', deco: 'cactus', coin: 40, rivalV: 18 },
  forest: { name: 'Bergwald',     lvl: 8, cap: 4.9, amp: 4.4, grow: 1 / 360, freq: 1.25, mu: 0.85, seed: 11, sky: ['#4a7ac0', '#d8eaf0'], hills: '#3a6a48', ground: [92, 70, 50], top: '#4a9a46', deco: 'tree', coin: 60, rivalV: 18 }
};
let DIRT = null;

// ---------- Strecke ----------
function dirtH(T, x) {
  if (x < 18) return 0;
  const u = x - 18, a = Math.min(T.cap, T.amp * (1 + u * T.grow)) * Math.min(1, u / 40), f = T.freq, s = T.seed;   // Steilheit begrenzt: bleibt fahrbar
  return a * (Math.sin(u * 0.042 * f + s) * 1.0 + Math.sin(u * 0.097 * f + s * 2.3) * 0.42 + Math.sin(u * 0.21 * f + s * 0.7) * 0.16)
    + a * 0.25 * Math.sin(u * 0.013 + s);
}
const dirtSlope = (T, x) => (dirtH(T, x + 0.05) - dirtH(T, x - 0.05)) / 0.1;

// ---------- Start ----------
function dirtOpen() {
  const tr = Object.keys(DIRT_TRACKS);
  if (!raceEntry(RSEL.modelId)) RSEL.modelId = S.models[0].id;
  const best = (S.dirt && S.dirt.best) || {};
  openModal(`<h2 class="title">${ico('race', 'big')} Dirt-Track</h2>
    <div class="hint" style="color:var(--text)">Hügel rauf und runter – aber <b>nicht umkippen</b>! Gas = vorwärts, Bremse = bremsen und rückwärts. In der Luft kippst du mit Gas das Auto nach hinten, mit Bremse nach vorne. Sammle Kanister (Tank) und Münzen (Geld).</div>
    <div class="lbl">Dein Auto</div>${carPickHTML('dirtcar', RSEL.modelId)}
    <div class="cards">${tr.map(k => { const T = DIRT_TRACKS[k], lock = S.level < T.lvl;
      return `<div class="card ${lock ? 'locked' : ''}"><div class="flex"><b>${T.name}</b><span class="sp"></span>${lock ? `<span class="tag r">AB LEVEL ${T.lvl}</span>` : `<span class="tag">Rekord ${Math.round(best[k] || 0)} m</span>`}</div>
        <div class="hint" style="margin:2px 0">${k === 'quarry' ? 'Steinig, mittlere Hügel' : k === 'dunes' ? 'Weicher Sand: weniger Grip, lange Dünen' : 'Steil und wellig – nur für Profis'}</div>
        <div class="flex"><button class="btn sm ${lock ? 'lock' : 'green'}" data-act="dirtGo" data-v="${k}|race" data-why="Ab Level ${T.lvl}">Rennen bis ${DIRT_GOAL} m</button><button class="btn sm ${lock ? 'lock' : ''}" data-act="dirtGo" data-v="${k}|free" data-why="Ab Level ${T.lvl}">Freie Fahrt</button></div></div>`; }).join('')}</div>
    <div class="flex"><span class="sp"></span><button class="btn gray" data-act="close">Schliessen</button></div>`);
}
ACTIONS.dirtOpen = dirtOpen;
ACTIONS.dirtGo = d => {
  const [trk, mode] = String(d.v).split('|'), T = DIRT_TRACKS[trk];
  if (!T || S.level < T.lvl) { toast('Diese Strecke gibt es ab Level ' + (T ? T.lvl : '?') + '.', 'bad'); return; }
  closeModal(); dirtStart(trk, mode);
};

function dirtStart(trk, mode, opt = {}) {
  const e = opt.entry || raceEntry(RSEL.modelId); if (!e) return;
  const T = DIRT_TRACKS[trk], car = e.car;
  const s = carLayers(e.design, { lights: false, exh: e.engine.exh, brand: e.brand });
  const w0 = s.wheels[0], w1 = s.wheels[1], cxs = (w0.x + w1.x) / 2, cys = w0.y - 0.35 * DIRT_PPM;
  const roofH = Math.max(...s.top) / DIRT_PPM, cHeight = (s.gy - cys) / DIRT_PPM;
  const M = car.mass;
  const B = {
    s, cxs, cys, M, I: M * (Math.pow(s.L / DIRT_PPM, 2) + 1.4 * 1.4) / 12 * 1.1,
    wheels: [w0, w1].map((w, i) => ({ lx: (w.x - cxs) / DIRT_PPM, ly: -(w.y - cys) / DIRT_PPM, r: w.r / DIRT_PPM, front: i === 1, ang: 0, contact: false })),
    roof: [-0.28, 0, 0.22].map(f => ({ lx: f * s.L / DIRT_PPM, ly: roofH - cHeight })),
    bump: [{ lx: (s.ox - cxs) / DIRT_PPM, ly: (w0.y - cys) / -DIRT_PPM + 0.15 }, { lx: (s.ox + s.L - cxs) / DIRT_PPM, ly: (w0.y - cys) / -DIRT_PPM + 0.15 }]
  };
  const P = car.ps * 735.5 * 0.82 * (opt.pmul || 1), drive = car.drive, grip = clamp(car.grip, 0.7, 1.5) * T.mu;
  const y0 = B.wheels[0].r - B.wheels[0].ly + 0.02;
  DIRT = { trk, mode, T, B, P, drive, grip, launch: car.launch || 0, car, e, x: 2, y: y0, a: 0, vx: 0, vy: 0, w: 0, t: 0, fuel: 1, coins: 0, money: 0,
    inp: { gas: false, brake: false }, over: null, overT: 0, taken: new Set(), cans: new Set(), rx: 2, best: ((S.dirt && S.dirt.best) || {})[trk] || 0,
    rivalV: opt.rivalV || T.rivalV, rivalDesign: opt.rivalDesign || null, rivalName: opt.rivalName || 'RIVALE', duel: !!opt.duel,
    flipT: 0, air: 0, airBest: 0, shake: 0, speedPrev: S.speed, raf: 0, last: performance.now(), snd: null, msg: '', msgT: 0, wheelK: 0 };
  S.speed = 0; updateTopbar(true);
  dirtDOM();
  dirtMsg(opt.msg ? opt.msg : mode === 'race' ? 'RENNEN! ERSTER BEI ' + DIRT_GOAL + ' M GEWINNT' : 'SO WEIT WIE MÖGLICH!', '#ffcd75', 2.5);
  DIRT.raf = requestAnimationFrame(dirtLoop);
}
function dirtMsg(t, c = '#ffcd75', d = 1.4) { DIRT.msg = t; DIRT.msgC = c; DIRT.msgT = d; }

function dirtDOM() {
  let el = $('#race'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'race'; el.className = 'dirtmode';
  el.innerHTML = `<div class="rstage"><canvas id="racecv" width="320" height="180"></canvas>
    <button class="rmenu" id="rmenu" title="Menü">≡</button>
    <div class="rpanel hidden" id="rpanel"><div class="hf">${esc(DIRT.e.name)} · DIRT-TRACK · ${DIRT.T.name.toUpperCase()}</div><button class="btn sm red" id="dq">Beenden</button></div>
    <div class="rctl cr dirtctl"><button class="rbtn clutch" data-hold="brake">BREMSE</button><button class="rbtn gas" data-hold="gas">GAS</button></div></div>`;
  document.body.appendChild(el);
  $$('[data-hold]', el).forEach(b => {
    const k = b.dataset.hold;
    const on = e => { e.preventDefault(); if (DIRT) DIRT.inp[k] = true; b.classList.add('on'); dirtAudio(); };
    const off = e => { e.preventDefault(); if (DIRT) DIRT.inp[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  pedalize($('.dirtctl', el));
  $('#dq').addEventListener('click', () => dirtEnd(true));
  $('#rmenu').addEventListener('click', () => $('#rpanel').classList.toggle('hidden'));
}
function dirtKey(e, down) {
  if (!DIRT) return false;
  const k = e.key;
  if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === ' ') { DIRT.inp.gas = down; if (down) dirtAudio(); e.preventDefault(); return true; }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') { DIRT.inp.brake = down; e.preventDefault(); return true; }
  if (k === 'Escape' && down) { dirtEnd(true); return true; }
  return false;
}
window.addEventListener('keydown', e => { if (DIRT && dirtKey(e, true)) e.stopImmediatePropagation(); }, true);
window.addEventListener('keyup', e => { if (DIRT && dirtKey(e, false)) e.stopImmediatePropagation(); }, true);

// ---------- Physik ----------
function dirtStep(dt) {
  const D = DIRT, B = D.B, T = D.T, g = 9.81, I = D.inp;
  D.t += dt; if (D.msgT > 0) D.msgT -= dt; D.shake = Math.max(0, D.shake - dt * 5);
  const ca = Math.cos(D.a), sa = Math.sin(D.a);
  let fx = 0, fy = -B.M * g, tq = 0, grounded = 0;
  const kSpring = B.M * g / (2 * 0.09), cDamp = 2 * Math.sqrt(kSpring * B.M / 2) * 0.55;
  const fuelOk = D.fuel > 0 && !D.over;
  const gas = I.gas && fuelOk, brake = I.brake && fuelOk;
  const speed = D.vx * ca + D.vy * sa;                                         // Tempo entlang der Fahrzeugachse
  for (const W of B.wheels) {
    const rx = W.lx * ca - W.ly * sa, ry = W.lx * sa + W.ly * ca;           // Radmitte relativ zum Schwerpunkt
    const px = D.x + rx, py = D.y + ry, h = dirtH(T, px), sl = dirtSlope(T, px);
    const nl = Math.hypot(-sl, 1), nx = -sl / nl, ny = 1 / nl, tx = 1 / nl, ty = sl / nl;
    const dist = (py - h) * ny, pen = W.r - dist;
    W.contact = pen > 0;
    if (!W.contact) continue;
    grounded++;
    const cx = rx - nx * W.r, cy = ry - ny * W.r;                             // Kontaktpunkt relativ zum Schwerpunkt
    const vpx = D.vx - D.w * cy, vpy = D.vy + D.w * cx, vn = vpx * nx + vpy * ny, vt = vpx * tx + vpy * ty;
    const Fn = Math.max(0, kSpring * Math.min(pen, 0.35) - cDamp * vn);
    const driven = D.drive === 'AWD' || (D.drive === 'FWD' ? W.front : !W.front);
    let Ft = -vt * 30;                                                       // Rollwiderstand
    const share = D.drive === 'AWD' ? 0.5 : 1, mu = D.grip * (1 + D.launch * clamp(1 - Math.abs(vt) / 8, 0, 1));
    if (gas && driven) Ft += Math.min(D.P / Math.max(3, Math.abs(vt)), B.M * g * 1.6) * share;
    if (brake) { if (vt > 0.6) Ft -= B.M * g * 0.9 * 0.5; else if (driven) Ft -= Math.min(D.P * 0.35 / Math.max(3, Math.abs(vt)), B.M * g * 0.6) * share; }
    Ft = clamp(Ft, -mu * Fn, mu * Fn);
    const Fx = nx * Fn + tx * Ft, Fy = ny * Fn + ty * Ft;
    fx += Fx; fy += Fy; tq += cx * Fy - cy * Fx;
    W.ang += vt / W.r * dt;
  }
  // Stossstangen schleifen am Boden (kein Antrieb)
  for (const Pt of B.bump) {
    const rx = Pt.lx * ca - Pt.ly * sa, ry = Pt.lx * sa + Pt.ly * ca, h = dirtH(T, D.x + rx), pen = h - (D.y + ry);
    if (pen <= 0) continue;
    const vpx = D.vx - D.w * ry, vpy = D.vy + D.w * rx, Fn = Math.max(0, kSpring * 2 * Math.min(pen, 0.3) - cDamp * vpy), Ft = clamp(-vpx * 400, -Fn * 0.8, Fn * 0.8);
    fx += Ft; fy += Fn; tq += rx * Fn - ry * Ft; D.shake = Math.max(D.shake, 0.6);
  }
  // Luftwiderstand
  const v2 = D.vx * D.vx + D.vy * D.vy, drag = 0.5 * 1.2 * (D.car.cd || 0.35) * 2.1 * v2, vl = Math.sqrt(v2) || 1;
  fx -= drag * D.vx / vl; fy -= drag * D.vy / vl;
  // in der Luft: mit Gas/Bremse drehen
  if (!grounded) { D.air += dt; if (gas) tq += B.I * 4.2; if (brake) tq -= B.I * 4.2; tq -= D.w * B.I * 0.8; }
  else { if (D.air > 1.2 && !D.over) { const bonus = Math.round(D.air * 10) * D.T.coin / 5; D.money += bonus; dirtMsg('SPRUNG ' + D.air.toFixed(1) + ' S! +' + fmtMoney(bonus), '#73eff7', 1.4); } D.airBest = Math.max(D.airBest, D.air); D.air = 0; }
  D.vx += fx / B.M * dt; D.vy += fy / B.M * dt; D.w += tq / B.I * dt;
  D.w = clamp(D.w, -9, 9);
  D.x += D.vx * dt; D.y += D.vy * dt; D.a += D.w * dt;
  // Dach berührt den Boden = umgekippt
  if (!D.over) for (const Pt of B.roof) {
    const rx = Pt.lx * ca - Pt.ly * sa, ry = Pt.lx * sa + Pt.ly * ca;
    if (D.y + ry < dirtH(T, D.x + rx) + 0.05) { dirtOver('flip'); break; }
  }
  // auf dem Rücken liegen geblieben
  if (!D.over && Math.cos(D.a) < -0.2 && grounded === 0 && Math.abs(D.vy) < 0.5) { D.flipT += dt; if (D.flipT > 0.8) dirtOver('flip'); } else D.flipT = 0;
  // Tank
  if (fuelOk) D.fuel = Math.max(0, D.fuel - dt * (gas ? 1 / 42 : 1 / 260));
  if (D.fuel <= 0 && !D.over) { if (!D.fuelWarn) { D.fuelWarn = true; dirtMsg('TANK LEER!', '#ff4b55', 2); } if (Math.abs(speed) < 0.3) { D.emptyT = (D.emptyT || 0) + dt; if (D.emptyT > 1.5) dirtOver('fuel'); } }
  // Kanister alle 230 m, Münzen in Gruppen
  const ci = Math.round((D.x - 120) / 230);
  if (ci >= 0 && !D.cans.has(ci) && Math.abs(D.x - (120 + ci * 230)) < 1.6) { D.cans.add(ci); D.fuel = 1; D.fuelWarn = false; dirtMsg('VOLLGETANKT', '#a7f070', 1); try { sfx('good'); } catch (e) { /* egal */ } }
  for (const cx of dirtCoinsNear(D.x)) if (!D.taken.has(cx) && Math.abs(D.x - cx) < 1.1 && Math.abs(D.y - (dirtH(T, cx) + 1.4)) < 1.8) { D.taken.add(cx); D.coins++; D.money += D.T.coin; try { popSound(0.05, 1800); } catch (e) { /* egal */ } }
  // Rivale (Rennen)
  if (D.mode === 'race' && !D.over) {
    const slR = dirtSlope(T, D.rx), vr = clamp(D.rivalV * (1 - 0.45 * Math.max(0, slR)) * (1 + 0.15 * Math.max(0, -slR)) * (D.t < 2 ? D.t / 2 : 1), 4, 26);
    D.rx += vr * dt;
    if (D.rx >= DIRT_GOAL && !D.over) dirtOver('lost');
  }
  if (!D.over && D.mode === 'race' && D.x >= DIRT_GOAL) dirtOver('win');
  if (!D.over && D.x > D.best + 0.5 && D.best > 50 && !D.recordSaid && D.mode === 'free') { D.recordSaid = true; dirtMsg('NEUER REKORD!', '#a7f070', 1.6); }
  if (D.over) D.overT += dt;
}
function dirtCoinsNear(x) { const out = []; const g0 = Math.floor((x - 60) / 75); for (let g = g0; g <= g0 + 2; g++) { if (g < 1) continue; const c0 = g * 75; for (let i = 0; i < 5; i++) out.push(c0 + i * 1.6); } return out; }
function dirtOver(why) {
  const D = DIRT; if (D.over) return;
  D.over = why; D.overT = 0;
  if (why === 'flip') { dirtMsg('UMGEKIPPT!', '#ff4b55', 3); D.shake = 4; try { backfire(0.9); sfx('bad'); } catch (e) { /* egal */ } }
  if (why === 'fuel') dirtMsg('KEIN SPRIT MEHR', '#ff4b55', 3);
  if (why === 'win') { dirtMsg('SIEG!', '#a7f070', 3); try { sfx('goal'); } catch (e) { /* egal */ } }
  if (why === 'lost') dirtMsg((D.duel ? D.rivalName.toUpperCase() : 'DER RIVALE') + ' WAR SCHNELLER', '#ff4b55', 3);
}

// ---------- Ton ----------
function dirtAudio() {
  const D = DIRT; if (!D || D.snd) return;
  try {
    AUD = AUD || new (window.AudioContext || window.webkitAudioContext)(); if (AUD.state === 'suspended') AUD.resume();
    D.snd = makeVoice(D.car.E, D.e.engine, 0.07, 0); engineGrit(D.snd);
  } catch (e) { D.snd = null; }
}
function dirtAudioUpdate() {
  const D = DIRT; if (!D || !D.snd || !AUD) return;
  const E = D.car.E, sp = Math.hypot(D.vx, D.vy), spin = D.B.wheels.some(w => !w.contact) && D.inp.gas ? 0.25 : 0;
  const u = clamp(((sp * 3.6) % 45) / 45 * 0.75 + 0.2 + spin, 0.12, 1), gas = D.inp.gas && !D.over && D.fuel > 0;
  const rpm = E.isEV ? sp * 120 : E.idle + (gas ? u : u * 0.6) * (E.red - E.idle);
  voiceUpdate(D.snd, { c: { E }, rpm }, gas ? 1 : 0.15, raceMuted(), AUD.currentTime);
  if (D.lastGas && !gas && rpm > E.red * 0.6 && !E.isEV) crackle(3, 0.5);
  D.lastGas = gas;
}
function dirtAudioStop() { const D = DIRT; if (!D || !D.snd) return; try { D.snd.out.gain.value = 0; D.snd.nodes.forEach(n => n.stop()); } catch (e) { /* egal */ } D.snd = null; }

// ---------- Zeichnen ----------
function dirtDraw() {
  const D = DIRT, cv = $('#racecv'); if (!cv) return;
  const ctx = hdCtx(cv, gfxScale()), T = D.T, P = DIRT_PPM, W0 = 320, H0 = 180;
  const sh = D.shake > 0 && SET.shake ? (Math.random() - 0.5) * D.shake * 2 : 0;
  const camX = D.x + 3.2 + clamp(D.vx * 0.12, -1, 3), camY = D.y * 0.6 + dirtH(T, camX) * 0.4 + 1.2;
  const SX = x => (x - camX) * P + 135 + sh, SY = y => 112 - (y - camY) * P;
  // Himmel und zwei Hügel-Ebenen
  const g = ctx.createLinearGradient(0, 0, 0, H0); g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W0, H0);
  ctx.fillStyle = 'rgba(255,250,230,0.85)'; ctx.beginPath(); ctx.arc(200, 30, 10, 0, Math.PI * 2); ctx.fill();
  for (const [par, col, amp, base] of [[0.12, shadeHex(T.hills, 0.25), 14, 86], [0.3, T.hills, 20, 104]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H0);
    for (let sx = 0; sx <= W0; sx += 4) { const wx = sx / P + camX * par; ctx.lineTo(sx, base - amp * (0.6 * Math.sin(wx * 0.35 + T.seed) + 0.4 * Math.sin(wx * 0.9 + T.seed * 2))); }
    ctx.lineTo(W0, H0); ctx.closePath(); ctx.fill();
  }
  // Boden: Füllung mit Schichten, oben Oberfläche
  const x0 = camX - 140 / P, x1 = camX + 200 / P, base = Crgb(T.ground);
  ctx.fillStyle = cssOf(base); ctx.beginPath(); ctx.moveTo(0, H0);
  for (let sx = 0; sx <= W0; sx += 2) ctx.lineTo(sx, SY(dirtH(T, camX + (sx - 135) / P)));
  ctx.lineTo(W0, H0); ctx.closePath(); ctx.fill();
  for (let sx = 0; sx <= W0; sx += 2) {
    const wx = camX + (sx - 135 - sh) / P, y = SY(dirtH(T, wx));
    ctx.fillStyle = T.top; ctx.fillRect(sx, y, 2, 3); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(sx, y + 3, 2, 2);
    for (let k = 0; k < 4; k++) { const yy = y + 8 + k * 9 + hash2(Math.floor(wx * 2), k) * 6; if (yy < H0) { ctx.fillStyle = `rgba(0,0,0,${0.08 + k * 0.03})`; ctx.fillRect(sx, yy, 2, 1); } }
  }
  // Deko: Steine, Kakteen, Bäume (im Hintergrund am Boden)
  for (let i = Math.floor(x0 / 9); i < x1 / 9; i++) {
    if (hash2(i, 41) < 0.55) continue;
    const wx = i * 9 + hash2(i, 42) * 6, sx = SX(wx), sy = SY(dirtH(T, wx));
    if (T.deco === 'rock') { ctx.fillStyle = '#6a6e78'; ctx.fillRect(sx - 3, sy - 3, 7, 3); ctx.fillStyle = '#8a8e98'; ctx.fillRect(sx - 2, sy - 4, 4, 1); }
    else if (T.deco === 'cactus') { ctx.fillStyle = '#3a8a46'; ctx.fillRect(sx, sy - 12, 3, 12); ctx.fillRect(sx - 3, sy - 8, 3, 2); ctx.fillRect(sx - 3, sy - 10, 2, 2); ctx.fillRect(sx + 3, sy - 6, 3, 2); ctx.fillRect(sx + 4, sy - 9, 2, 3); }
    else { ctx.fillStyle = '#4a3020'; ctx.fillRect(sx, sy - 6, 2, 6); for (let k = 0; k < 12; k++) { const w = Math.round(k * 0.5); ctx.fillStyle = k % 3 ? '#1e5a3a' : '#2a7048'; ctx.fillRect(sx + 1 - w, sy - 20 + k, w * 2 + 1, 1); } }
  }
  // Ziel, Kanister, Münzen
  if (D.mode === 'race') { const fx = SX(DIRT_GOAL); if (fx > -10 && fx < W0 + 10) { const fy = SY(dirtH(T, DIRT_GOAL)); ctx.fillStyle = '#3a3e48'; ctx.fillRect(fx, fy - 30, 2, 30); for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { ctx.fillStyle = (k + j) % 2 ? '#f4f4f4' : '#1a1c2c'; ctx.fillRect(fx + 2 + k * 3, fy - 30 + j * 3, 3, 3); } cxText(ctx, 'ZIEL', fx + 8, fy - 38, '#ffcd75', 1, 'c', '#000'); } }
  for (let ci = Math.max(0, Math.floor((x0 - 120) / 230)); 120 + ci * 230 < x1; ci++) {
    if (D.cans.has(ci)) continue;
    const wx = 120 + ci * 230, sx = SX(wx), sy = SY(dirtH(T, wx) + 0.9), bob = Math.sin(D.t * 4) * 1.5;
    ctx.fillStyle = '#d82838'; ctx.fillRect(sx - 4, sy - 6 + bob, 8, 10); ctx.fillStyle = '#ff7b8a'; ctx.fillRect(sx - 4, sy - 6 + bob, 8, 2); ctx.fillStyle = '#3a3e48'; ctx.fillRect(sx - 1, sy - 9 + bob, 3, 3);
    cxText(ctx, 'F', sx, sy - 3 + bob, '#ffffff', 1, 'c');
  }
  for (const cx of dirtCoinsNear(camX)) {
    if (D.taken.has(cx)) continue; const sx = SX(cx); if (sx < -6 || sx > W0 + 6) continue;
    const sy = SY(dirtH(T, cx) + 1.4), wv = Math.abs(Math.cos(D.t * 5 + cx)) * 3 + 1;
    ctx.fillStyle = '#c88a20'; ctx.fillRect(sx - wv / 2 - 0.5, sy - 3, wv + 1, 6); ctx.fillStyle = '#ffd860'; ctx.fillRect(sx - wv / 2, sy - 2.5, wv, 5);
  }
  // Rivale als Geist
  if (D.mode === 'race') {
    const rs = dirtRivalSprite(), rsx = SX(D.rx), ang = Math.atan(dirtSlope(T, D.rx));
    if (rsx > -60 && rsx < W0 + 60) { ctx.save(); ctx.globalAlpha = 0.55; ctx.translate(rsx, SY(dirtH(T, D.rx))); ctx.rotate(-ang); ctx.drawImage(rs.cv, -(rs.ox + rs.L / 2), -rs.gy, rs.W, rs.H); ctx.restore(); }
  }
  // Auto
  const B = D.B, s = B.s, k16 = Math.floor((((-B.wheels[0].ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 16) % 16;
  ctx.save(); ctx.translate(SX(D.x), SY(D.y)); ctx.rotate(-D.a);
  ctx.drawImage(carWheelLayer(s, k16), -B.cxs, -B.cys, s.W, s.H); ctx.drawImage(s.bodyCv, -B.cxs, -B.cys, s.W, s.H);
  ctx.restore();
  // Staub hinter den Antriebsrädern
  if (D.inp.gas && D.B.wheels.some(w => w.contact) && SET.gfx !== 'low') { const w = D.B.wheels[0]; const wx = D.x + w.lx * Math.cos(D.a) - w.ly * Math.sin(D.a); for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(${T.ground.join(',')},${(0.35 - i * 0.1).toFixed(2)})`; ctx.beginPath(); ctx.arc(SX(wx) - 6 - i * 5 - Math.random() * 3, SY(dirtH(T, wx)) - 2 - i * 2, 2 + i * 1.5, 0, Math.PI * 2); ctx.fill(); } }
  // Anzeigen
  const dist = Math.max(0, D.x - 2);
  ctx.fillStyle = 'rgba(13,15,26,0.78)'; ctx.fillRect(4, 4, 120, 26);
  cxText(ctx, Math.round(dist) + ' M' + (D.mode === 'race' ? ' / ' + DIRT_GOAL : ''), 8, 7, '#ffcd75', 1);
  cxText(ctx, Math.round(Math.hypot(D.vx, D.vy) * 3.6) + ' KM/H  ' + fmtMoney(D.money), 8, 17, '#c8ccd4', 1);
  ctx.fillStyle = 'rgba(13,15,26,0.78)'; ctx.fillRect(W0 - 74, 4, 70, 12); cxText(ctx, 'TANK', W0 - 71, 7, D.fuel < 0.2 ? '#ff4b55' : '#94b0c2', 1);
  ctx.fillStyle = '#22263a'; ctx.fillRect(W0 - 48, 7, 40, 6); ctx.fillStyle = D.fuel < 0.2 ? (Math.floor(D.t * 4) % 2 ? '#ff4b55' : '#ffcd75') : '#a7f070'; ctx.fillRect(W0 - 48, 7, Math.round(40 * D.fuel), 6);
  if (D.mode === 'race') { const gap = Math.round(D.x - D.rx); cxText(ctx, gap >= 0 ? 'VORNE +' + gap + ' M' : (D.duel ? D.rivalName.toUpperCase().slice(0, 12) : 'RIVALE') + ' ' + -gap + ' M VORNE', W0 - 4, 20, gap >= 0 ? '#a7f070' : '#ff7b8a', 1, 'r', '#000'); }
  else if (D.best > 0) cxText(ctx, 'REKORD ' + Math.round(D.best) + ' M', W0 - 4, 20, '#94b0c2', 1, 'r', '#000');
  // Fortschrittsbalken
  ctx.fillStyle = 'rgba(13,15,26,0.7)'; ctx.fillRect(60, H0 - 10, 200, 5);
  const span = D.mode === 'race' ? DIRT_GOAL : Math.max(D.best, dist, 200);
  ctx.fillStyle = '#a7f070'; ctx.fillRect(60, H0 - 10, Math.round(200 * clamp(dist / span, 0, 1)), 5);
  if (D.mode === 'race') { ctx.fillStyle = '#ff7b8a'; ctx.fillRect(60 + Math.round(200 * clamp((D.rx - 2) / span, 0, 1)), H0 - 12, 2, 9); }
  else if (D.best > 0) { ctx.fillStyle = '#ffcd75'; ctx.fillRect(60 + Math.round(200 * clamp(D.best / span, 0, 1)), H0 - 12, 2, 9); }
  // Neigungsanzeige: warnt, bevor das Auto kippt
  const tilt = Math.abs(((D.a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
  if (tilt > 0.9 && !D.over) cxText(ctx, 'ACHTUNG – KIPPT!', W0 / 2, 40, Math.floor(D.t * 6) % 2 ? '#ff4b55' : '#ffffff', 1, 'c', '#000');
  if (D.msgT > 0 && D.msg) cxText(ctx, D.msg, W0 / 2, 52, D.msgC, D.msg.length > 14 ? 1 : 2, 'c', '#000');
}
let _dirtRival = null;
function dirtRivalSprite() {
  if (DIRT && DIRT.rivalDesign) return DIRT._rs || (DIRT._rs = renderCar(Object.assign({}, DIRT.rivalDesign, { tireType: 'semi' }), { angle: 0 }));
  if (_dirtRival) return _dirtRival;
  const o = OPPONENTS[Math.min(OPPONENTS.length - 1, 2)];
  return (_dirtRival = renderCar(Object.assign({}, o.design, { tireType: 'semi' }), { angle: 0 }));
}

// ---------- Schleife & Ende ----------
function dirtLoop(now) {
  const D = DIRT; if (!D) return;
  const dt = clamp((now - D.last) / 1000, 0, 0.05); D.last = now;
  for (let i = 0; i < 4; i++) dirtStep(dt / 4);
  dirtDraw(); dirtAudioUpdate(); gfxFrame(now, D.manual);
  if (D.over && D.overT > 1.4 && !D.resultShown) dirtResult();
  D.raf = requestAnimationFrame(dirtLoop);
}
function dirtResult() {
  const D = DIRT; D.resultShown = true;
  if (D.duel && typeof duelRoundOver === 'function') { S.dirt = S.dirt || { best: {}, wins: 0, runs: 0 }; S.dirt.runs++; return duelRoundOver(D.over === 'win', { dirt: true, why: D.over, dist: Math.round(D.x - 2), gap: Math.round(D.x - D.rx) }); }
  const dist = Math.max(0, Math.round(D.x - 2)), win = D.over === 'win';
  S.dirt = S.dirt || { best: {}, wins: 0, runs: 0 }; S.dirt.runs++;
  const rec = dist > (S.dirt.best[D.trk] || 0); if (rec) S.dirt.best[D.trk] = dist;
  let money = D.money + (win ? 2500 * (1 + Object.keys(DIRT_TRACKS).indexOf(D.trk)) : 0);
  if (win) S.dirt.wins++;
  const xp = Math.round(dist / 8) + (win ? 120 : 0);
  S.money += money; addXP(xp); finAdd && finAdd('rev', 0);
  try { if (typeof chalEvent === 'function') chalEvent('cruise', { k: 'dirt', n: 1 }); checkAchievements(); } catch (e) { /* egal */ }
  const why = { flip: 'Umgekippt', fuel: 'Kein Sprit mehr', win: 'Ziel erreicht – vor dem Rivalen!', lost: 'Der Rivale war zuerst im Ziel', quit: 'Beendet' }[D.over] || '';
  const box = document.createElement('div'); box.className = 'ov'; box.style.position = 'absolute';
  box.innerHTML = `<div class="mbox small rr">
    <div class="rr-head ${win || (D.mode === 'free' && rec) ? 'win' : 'lose'}">${win ? 'SIEG!' : D.mode === 'free' ? Math.round(dist) + ' M' : 'VERLOREN'}<small>${why}</small></div>
    <div class="rr-pills">${[['race', dist + ' m gefahren', ''], ['money', '+' + fmtMoney(money), 'g'], ['level', '+' + xp + ' XP', 'g'], ['star', D.coins + ' Münzen', 'y'], rec ? ['trophy', 'Neuer Rekord!', 'g'] : null, D.airBest > 1 ? ['fire', 'Längster Sprung ' + D.airBest.toFixed(1) + ' s', ''] : null].filter(Boolean).map(([ic, t, c], i) => `<span class="rr-pill ${c}" style="animation-delay:${0.2 + i * 0.15}s">${ico(ic)} ${t}</span>`).join('')}</div>
    <div class="flex rr-btns"><button class="btn green big" id="dagain">Nochmal</button><span class="sp"></span><button class="btn gray big" id="dback">Weiter</button></div></div>`;
  $('#race').appendChild(box);
  $('#dagain').onclick = () => { const t = D.trk, m = D.mode; dirtEnd(false); dirtStart(t, m); };
  $('#dback').onclick = () => dirtEnd(false);
  saveGame();
}
function dirtEnd(quit) {
  const D = DIRT; if (!D) return;
  if (quit && D.duel && !D.resultShown) { D.resultShown = true; D.forfeit = true; }
  if (quit && !D.resultShown && !D.over) { D.over = 'quit'; dirtResult(); return; }
  cancelAnimationFrame(D.raf); dirtAudioStop();
  S.speed = D.speedPrev; DIRT = null;
  const el = $('#race'); if (el) el.remove();
  updateTopbar(true); rerender();
  if (D.duel && typeof duelAfterEnd === 'function') duelAfterEnd(!!D.forfeit);
}
