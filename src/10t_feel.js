/* =============================================================================
   Teil 10t: Spielgefühl
   - Schalten mit Ruck, Glocke und Serie bei perfektem Gangwechsel
   - Reifenquietschen, Fahrtwind, Echo im Tunnel, Motorklang je Motorart
   - Tempo spüren: Speed-Linien, Leitpfosten, leichtes Rütteln
   - Verkehr: blinkt und wechselt die Spur, dazu Lastwagen, Busse, Motorräder
   - Wetter beim Cruisen: Regen zieht auf (weniger Grip) und hört wieder auf
   - Tipps beim ersten Mal, „Was ist neu“, Grafik passt sich dem Gerät an
   ============================================================================= */

// ---------- Motorklang je Motorart (Wellenformen, Brummen, Filter) ----------
const ENGINE_TONE = {
  i4:     { w: ['sawtooth', 'square', 'sawtooth'], g: [0.5, 0.25, 0.25], lfo: 0.1,  lp: [520, 1700], q: 3, rasp: 0.35 },
  i6:     { w: ['sawtooth', 'triangle', 'sine'],   g: [0.45, 0.3, 0.2],  lfo: 0.08, lp: [440, 1500], q: 2, rasp: 0.25 },
  v6:     { w: ['sawtooth', 'square', 'sawtooth'], g: [0.5, 0.3, 0.15],  lfo: 0.25, lp: [420, 1400], q: 3, rasp: 0.3 },
  v8:     { w: ['sawtooth', 'square', 'triangle'], g: [0.55, 0.42, 0.15], lfo: 0.48, lp: [320, 1150], q: 4, rasp: 0.22, burble: 1 },
  v10:    { w: ['sawtooth', 'sawtooth', 'square'], g: [0.42, 0.25, 0.2], lfo: 0.14, lp: [620, 2300], q: 2, rasp: 0.3 },
  v12:    { w: ['sawtooth', 'sawtooth', 'square'], g: [0.4, 0.25, 0.22], lfo: 0.1,  lp: [680, 2500], q: 2, rasp: 0.2 },
  w16:    { w: ['sawtooth', 'square', 'sine'],     g: [0.55, 0.36, 0.2], lfo: 0.2,  lp: [300, 1050], q: 3, rasp: 0.18, burble: 0.6 },
  rotary: { w: ['square', 'sawtooth', 'square'],   g: [0.5, 0.3, 0.22],  lfo: 0.03, lp: [760, 2600], q: 5, rasp: 0.55 },
  flat6:  { w: ['sawtooth', 'square', 'sawtooth'], g: [0.45, 0.35, 0.25], lfo: 0.32, lp: [520, 2000], q: 6, rasp: 0.5 },
  hybrid: { w: ['sawtooth', 'square', 'sine'],     g: [0.45, 0.25, 0.2], lfo: 0.1,  lp: [500, 1500], q: 3, rasp: 0.2 },
  i3:     { w: ['sawtooth', 'square', 'sawtooth'], g: [0.5, 0.3, 0.2],   lfo: 0.36, lp: [470, 1500], q: 3, rasp: 0.42 },
  i5:     { w: ['sawtooth', 'square', 'triangle'], g: [0.5, 0.33, 0.2],  lfo: 0.22, lp: [460, 1650], q: 3, rasp: 0.34 },
  v16:    { w: ['sawtooth', 'sawtooth', 'square'], g: [0.56, 0.4, 0.26], lfo: 0.12, lp: [360, 1350], q: 3, rasp: 0.2, burble: 0.8 }
};

// ---------- Schalten: Ruck, Klang, Serie ----------
function shiftFeel(R, q) {
  const pv = R.pv;
  pv.vF = (pv.vF || 0) + 3.2; pv.vR = (pv.vR || 0) - 1.6;                        // Zugkraft kurz weg: Nase nickt, dann drückt es wieder
  pv.camOff = (pv.camOff || 0) - 0.25;
  popSound(0.09, 170);                                                           // dumpfes Einrasten
  try { if (navigator.vibrate) navigator.vibrate(q === 'perfect' ? [12, 30, 12] : 10); } catch (e) { /* egal */ }
  if (q === 'perfect') {
    R.pStreak = (R.pStreak || 0) + 1; R.flashT = R.t;
    chime(R.pStreak);
    if (R.pStreak > 1) raceMsg('PERFEKT x' + R.pStreak + '!', '#a7f070', 0.9);
  } else R.pStreak = 0;
}
/** kurze Glocke, wird mit der Serie höher */
function chime(n = 1) {
  if (!AUD || !RACE || RACE.muted) return;
  try {
    const now = AUD.currentTime, base = 880 * Math.pow(2, Math.min(n - 1, 5) / 12);
    [base, base * 1.5].forEach((f, i) => {
      const o = AUD.createOscillator(), g = AUD.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + i * 0.06); g.gain.exponentialRampToValueAtTime(0.05, now + i * 0.06 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.25);
      o.connect(g); g.connect(AUD.destination); o.start(now + i * 0.06); o.stop(now + i * 0.06 + 0.3);
    });
  } catch (e) { /* egal */ }
}

// ---------- Geräusche: Reifen, Wind, Tunnel-Echo ----------
function feelAudioInit(R) {
  if (!AUD || !R.snd || R.snd.feel) return;
  try {
    const mk = (type, f, q) => { const s = AUD.createBufferSource(), fl = AUD.createBiquadFilter(), g = AUD.createGain(); s.buffer = noiseBuffer(); s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(AUD.destination); s.start(); return { s, fl, g }; };
    const sq = mk('bandpass', 2000, 9), wind = mk('lowpass', 500, 0.7);
    const send = AUD.createGain(), dl = AUD.createDelay(0.5), fb = AUD.createGain(), wet = AUD.createGain();
    send.gain.value = 0; dl.delayTime.value = 0.085; fb.gain.value = 0.42; wet.gain.value = 0.8;
    send.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(AUD.destination);
    R.snd.p.out.connect(send); sq.g.connect(send);
    R.snd.feel = { sq, wind, send };
  } catch (e) { R.snd.feel = { broken: true }; }
}
function feelAudioUpdate(R) {
  const F = R.snd && R.snd.feel; if (!F || F.broken) return;
  const now = AUD.currentTime, pv = R.pv, m = R.muted;
  const burn = !pv.launched && R.inp.burnout && R.inp.gas;
  const slip = burn ? 0.9 : pv.slip > 0.12 && pv.v > 0.5 ? pv.slip : 0;
  F.sq.g.gain.setTargetAtTime(m ? 0 : clamp((slip - 0.1) * 1.3, 0, 1) * 0.07, now, 0.04);
  F.sq.fl.frequency.setTargetAtTime(1700 + slip * 700 + Math.sin(R.t * 23) * 120, now, 0.03);
  const kmh = pv.v * 3.6;
  F.wind.g.gain.setTargetAtTime(m ? 0 : Math.min(0.06, Math.pow(kmh / 260, 2) * 0.06), now, 0.2);
  F.wind.fl.frequency.setTargetAtTime(400 + kmh * 6, now, 0.2);
  F.send.gain.setTargetAtTime(R.cruise && R.inTunnel && !m ? 0.55 : 0, now, 0.15);
}


// ---------- Fehlzündung: tiefer Wumm + scharfer Krack + kurzes Rauschen (klingt wie ein echter Knall aus dem Auspuff) ----------
let _bfCurve = null;
function backfire(power = 0.6) {
  if (!AUD || (RACE && RACE.muted)) return;
  try {
    const now = AUD.currentTime + Math.random() * 0.01, out = AUD.createGain();
    if (!_bfCurve) { const n = 512; _bfCurve = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; _bfCurve[i] = Math.tanh(x * 3.2); } }
    const ws = AUD.createWaveShaper(); ws.curve = _bfCurve; out.gain.value = 0.9; ws.connect(out); out.connect(AUD.destination);
    const v = clamp(power, 0.1, 1.2);
    const o = AUD.createOscillator(), og = AUD.createGain();                                   // Wumm
    o.type = 'sine'; o.frequency.setValueAtTime(95 + Math.random() * 20, now); o.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    og.gain.setValueAtTime(0.0001, now); og.gain.exponentialRampToValueAtTime(0.32 * v, now + 0.006); og.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    o.connect(og); og.connect(ws); o.start(now); o.stop(now + 0.18);
    const s = AUD.createBufferSource(), bp = AUD.createBiquadFilter(), sg = AUD.createGain();   // Krack
    s.buffer = noiseBuffer(); bp.type = 'bandpass'; bp.frequency.value = 900 + Math.random() * 900; bp.Q.value = 0.9;
    sg.gain.setValueAtTime(0.0001, now); sg.gain.exponentialRampToValueAtTime(0.5 * v, now + 0.002); sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    s.connect(bp); bp.connect(sg); sg.connect(ws); s.start(now, Math.random() * 0.8, 0.08);
    const s2 = AUD.createBufferSource(), lp = AUD.createBiquadFilter(), g2 = AUD.createGain();  // Rauschen danach
    s2.buffer = noiseBuffer(); lp.type = 'lowpass'; lp.frequency.value = 520; g2.gain.setValueAtTime(0.18 * v, now + 0.01); g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    s2.connect(lp); lp.connect(g2); g2.connect(ws); s2.start(now, Math.random() * 0.8, 0.22);
  } catch (e) { /* egal */ }
}
/** mehrere Knaller hintereinander (Blubbern beim Gaswegnehmen) */
function crackle(n = 4, power = 0.6) { for (let i = 0; i < n; i++) setTimeout(() => backfire(power * (0.55 + Math.random() * 0.6)), 40 + i * (60 + Math.random() * 90)); }
/** Runterschalten: Zwischengas (Drehzahl schnellt hoch) und danach Knaller mit Flammen */
function downshiftFeel(R) {
  if (!R || R.pc.E.isEV) return;
  R.blipUntil = R.t + 0.24;
  setTimeout(() => { if (RACE === R) { crackle(2 + (Math.random() < 0.5 ? 1 : 0), 0.7); fxExhaust('p', 'pop'); R.flame.p = 0.12; } }, 150);
  try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* egal */ }
}

// ---------- Tempo spüren ----------
function drawSpeedFx(ctx, W, camX) {
  const R = RACE, kmh = R.pv.v * 3.6, low = SET.gfx === 'low';
  if (R.cruise) {                                                                  // Leitpfosten vorne und hinten an der Strasse
    for (let k = Math.floor(camX / 25) - 1; k < camX / 25 + RW_ / PPM / 25 + 1; k++) {
      const x = W(k * 25 + 7), y = CR_TOP - 7;
      ctx.fillStyle = '#e8eaf0'; ctx.fillRect(x, y, 1.5, 7); ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x, y + 1, 1.5, 1.5); ctx.fillStyle = '#ffb030'; ctx.fillRect(x, y + 1.5, 1.5, 0.5);
    }
  }
  if (low || kmh < 110) return;
  const a = clamp((kmh - 110) / 160, 0, 1), n = Math.round(6 + a * 20), len = 14 + kmh / 7;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const sp = 0.6 + hash2(i, 501) * 0.8, y = 6 + hash2(i, 502) * (HUD_Y - 14);
    const x = RW_ + 40 - ((R.t * kmh * 4.5 * sp + hash2(i, 503) * (RW_ + 80)) % (RW_ + 80));
    ctx.fillStyle = `rgba(230,240,255,${(0.05 + a * 0.13 * sp).toFixed(3)})`; ctx.fillRect(Math.round(x), Math.round(y), Math.round(len * sp), 0.5);
  }
  ctx.restore();
}
function drawSpeedFxFront(ctx, W, camX) {
  const R = RACE;
  if (R.cruise) for (let k = Math.floor(camX / 25) - 1; k < camX / 25 + RW_ / PPM / 25 + 1; k++) {   // vordere Leitpfosten (laufen schneller vorbei)
    const x = W(k * 25 + 19), y = 118;
    ctx.fillStyle = '#f4f4f8'; ctx.fillRect(x, y, 2, 8); ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x, y + 1, 2, 2); ctx.fillStyle = '#ff4b30'; ctx.fillRect(x, y + 2, 2, 0.5);
  }
  sonicFx(ctx);
  if (R.flashT != null && R.t - R.flashT < 0.3) {                               // grüner Rand beim perfekten Schalten
    const a = 1 - (R.t - R.flashT) / 0.3;
    ctx.strokeStyle = `rgba(167,240,112,${(a * 0.7).toFixed(3)})`; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, RW_ - 3, HUD_Y - 3);
  }
}
/** leichtes Rütteln bei hohem Tempo (nur wenn Kamerawackeln an) */
function speedShake(R) { const kmh = R.pv.v * 3.6; if (SET.shake && kmh > 260) R.shake = Math.max(R.shake, (kmh - 260) / 420); }   // erst bei sehr hohem Tempo und sanft (vorher wirkte das Zittern wie Ruckeln)

// ---------- Verkehr: Spurwechsel mit Blinker ----------
function trafficAI(R, dt) {
  const pv = R.pv;
  for (const c of R.traffic) {
    if (c.laneF == null) c.laneF = c.lane;
    if (c.blink > 0) {
      c.blink -= dt;
      if (c.blink <= 0) {
        const busy = R.traffic.some(o => o !== c && (o.lane === c.want || Math.round(o.laneF) === c.want) && o.x > c.x - c.len - 5 && o.x - o.len < c.x + 6);
        const pBusy = Math.abs(R.laneF - c.want) < 0.6 && pv.x > c.x - c.len - 4 && pv.x - 4.5 < c.x + 4;
        if (!busy && !pBusy && !(c.want === 0 && cwCountryAt(c.x))) c.lane = c.want;
        c.want = null;
      }
    } else if (c.kind !== 'bus' && c.x > pv.x - 10) {
      const front = R.traffic.find(o => o !== c && o.lane === c.lane && o.x > c.x && o.x - o.len - c.x < 14 && o.v < c.v);
      if (Math.random() < dt * (front ? 0.7 : 0.09) && Math.abs(c.laneF - c.lane) < 0.05) {
        const opts = [c.lane - 1, c.lane + 1].filter(l => l >= 0 && l < CR_LANES && !(l === 0 && cwCountryAt(c.x + 40)));
        if (opts.length) { c.want = pick(opts); c.blink = 1.4; }
      }
    }
    c.laneF += clamp(c.lane - c.laneF, -dt * 1.1, dt * 1.1);
  }
}
/** Blinker (orange, blinkt) am Heck und an der Front */
function drawBlinker(ctx, c, x0, frontX, gy) {
  if (!(c.blink > 0) || Math.floor(c.blink * 3.2) % 2) return;
  ctx.fillStyle = '#ffb020'; ctx.fillRect(x0 + 1, gy - 8, 2, 2); ctx.fillRect(frontX - 3, gy - 8, 2, 2);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,170,40,0.35)'; ctx.beginPath(); ctx.arc(x0 + 2, gy - 7, 4, 0, Math.PI * 2); ctx.arc(frontX - 2, gy - 7, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

// ---------- Lastwagen, Busse, Motorräder (Pixelbilder, 3-fach aufgelöst) ----------
const BIG_KINDS = { truck: { len: 7.6, v: [10, 17] }, bus: { len: 10, v: [10, 16] }, bike: { len: 2.1, v: [18, 30] } };
const _bigCache = {};
function bigVehicle(kind, col, night) {
  const key = kind + col + (night ? 'n' : ''); if (_bigCache[key]) return _bigCache[key];
  const SC = 3, L = Math.round(BIG_KINDS[kind].len * PPM), H = kind === 'bike' ? 24 : kind === 'truck' ? 42 : 40, gyOff = 1;
  const cv = document.createElement('canvas'); cv.width = (L + 4) * SC; cv.height = (H + 2) * SC;
  const g = cv.getContext('2d'); g.scale(SC, SC);
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const base = H, dark = shadeHex(col, -0.35), light = shadeHex(col, 0.25);
  const wheel = (cx, rr) => { g.fillStyle = '#14141a'; g.beginPath(); g.arc(cx, base - rr, rr, 0, Math.PI * 2); g.fill(); g.fillStyle = '#8a90a0'; g.beginPath(); g.arc(cx, base - rr, rr * 0.45, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3a3e48'; g.fillRect(cx - 0.5, base - rr - 0.5, 1, 1); };
  if (kind === 'truck') {
    r(0, 4, 98, 28, '#e8eaf0'); r(0, 4, 98, 1, '#ffffff'); r(0, 31, 98, 1, '#a8acb8');                       // Koffer
    r(4, 10, 90, 8, col); r(4, 18, 90, 1, dark);                                                             // Firmenstreifen
    for (let x = 6; x < 92; x += 7) r(x, 22, 1, 8, '#c8ccd4');
    r(0, 32, L - 2, 4, '#2a2b33');                                                                           // Rahmen
    r(100, 12, 32, 24, col); r(100, 12, 32, 1, light); r(124, 15, 9, 9, '#9ac8e8'); r(124, 15, 9, 1, '#d8f0ff');   // Kabine + Scheibe
    r(103, 15, 15, 9, '#9ac8e8'); r(110, 15, 1, 20, dark); r(126, 28, 6, 3, '#d0d4dc'); r(130, 26, 3, 3, night ? '#fff8d0' : '#e8e4c0');
    r(0, 26, 2, 3, '#d82838'); r(98, 6, 2, 30, '#3a3e48');
    wheel(16, 6); wheel(30, 6); wheel(118, 6);
  } else if (kind === 'bus') {
    r(1, 6, L - 2, 30, col); r(1, 6, L - 2, 1, light); r(1, 33, L - 2, 3, dark);
    r(4, 10, L - 12, 10, '#22263a'); for (let x = 4; x < L - 10; x += 16) { r(x + 1, 11, 13, 8, night ? '#ffe8a0' : '#9ac8e8'); r(x + 1, 11, 13, 1, night ? '#fff4c8' : '#d8f0ff'); }
    r(L - 9, 9, 7, 14, '#9ac8e8'); r(L - 24, 22, 10, 13, '#22263a'); r(L - 23, 23, 8, 11, '#9ac8e8');     // Frontscheibe, Tür
    r(L - 30, 7, 26, 3, '#1a1c2c'); r(L - 29, 8, 24, 1, '#ffb030');                                       // Zielanzeige
    r(1, 26, 2, 4, '#d82838'); r(L - 3, 28, 2, 3, night ? '#fff8d0' : '#e8e4c0');
    wheel(28, 6); wheel(L - 34, 6);
  } else {
    r(8, 13, 16, 3, col); r(10, 11, 8, 2, light);                                                         // Tank / Verkleidung
    r(4, 16, 22, 2, '#2a2b33'); r(26, 9, 6, 8, col); r(30, 9, 3, 3, '#9ac8e8');                          // Rahmen, Front
    r(13, 4, 6, 7, '#22263a'); r(16, 0, 6, 5, col); r(20, 1, 2, 2, '#9ac8e8');                            // Fahrer + Helm
    r(19, 8, 7, 2, '#22263a'); r(12, 11, 3, 6, '#22263a');
    r(1, 14, 2, 2, '#d82838'); r(32, 12, 2, 2, night ? '#fff8d0' : '#e8e4c0');
    wheel(6, 5); wheel(31, 5);
  }
  return (_bigCache[key] = { cv, W: L + 4, H: H + 2, ox: 0, L, gy: H - gyOff + 1 });
}

// ---------- Wetter beim Cruisen ----------
function cruiseWeatherStep(R, dt) {
  const T = _raceBG.T;
  if (T.weather) { R.rainK = 0; return; }                                         // Strecken mit festem Wetter (Hafen, Alpen, Vulkan)
  const Wx = R.wx || (R.wx = { rain: false, next: R.t + 70 + Math.random() * 90 });
  if (R.t > Wx.next) {
    Wx.rain = !Wx.rain; Wx.next = R.t + (Wx.rain ? 40 + Math.random() * 50 : 90 + Math.random() * 120);
    raceMsg(Wx.rain ? 'ES REGNET - WENIGER GRIP!' : 'DER REGEN HÖRT AUF', Wx.rain ? '#73eff7' : '#ffcd75', 2.2);
  }
  R.rainK = clamp((R.rainK || 0) + (Wx.rain ? dt / 7 : -dt / 9), 0, 1);
  if (R.gripBase == null) { R.pc = Object.assign({}, R.pc); R.pv.c = R.pc; R.gripBase = R.pc.grip; }
  R.pc.grip = Math.max(0.3, R.gripBase * (1 - 0.18 * R.rainK) + (R.pc.tireWet || 0) * R.rainK);   // Slicks im Regen: deutlich weniger Grip
}
/** nasse Fahrbahn: dunkler, mit Spiegelstreifen */
function drawCruiseWet(ctx, W, camX) {
  const R = RACE, k = R.rainK || 0; if (k < 0.02) return;
  ctx.fillStyle = `rgba(20,30,55,${(0.22 * k).toFixed(3)})`; ctx.fillRect(0, CR_TOP, RW_, 124 - CR_TOP);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = Math.floor(camX / 9) - 1; i < camX / 9 + RW_ / PPM / 9 + 1; i++) {
    const x = W(i * 9 + hash2(i, 61) * 4), y = CR_TOP + 3 + hash2(i, 62) * (118 - CR_TOP);
    ctx.fillStyle = `rgba(170,200,240,${(0.12 * k).toFixed(3)})`; ctx.fillRect(x, Math.round(y), 10 + hash2(i, 63) * 18, 0.5);
  }
  ctx.restore();
}

// ---------- Tipps und „Was ist neu“ ----------
function tipOnce(id, html, ms = 9000) {
  if (!S) return; S.tips = S.tips || {}; if (S.tips[id]) return; S.tips[id] = 1;
  toast(`${ico('star', 'big')} <div>${html}</div>`, 'good', ms);
}
const NEWS_VER = 31;
function newsHTML() {
  const li = (t, d) => `<div class="card"><b>${t}</b><div class="hint" style="margin:0;color:var(--text)">${d}</div></div>`;
  return `<h2 class="title">${ico('star', 'big')} Neu in AutoTycoon</h2>
    ${li('Grosses Grafik-Update', 'Neuer Startbildschirm mit nasser Strasse und Spielstand-Karte. Alle Spielmodi, die Zentrale und die Seitenköpfe zeigen echte Szenen mit Autos statt einfarbiger Kacheln. Vor jedem Rennen ein VS-Bildschirm mit beiden Autos auf der Strecke und Werte-Vergleich. Leuchtende Start-Ampel, Konfetti beim Sieg, grosser Level-Aufstieg mit allem, was neu freigeschaltet ist. Shop mit echten Edelsteinen und Premium-Autos im Fotostudio. Dazu weiche Animationen bei Seitenwechseln, Knöpfen, Meldungen und beim Geld.')}
    ${li('Grand Prix mit eigenem Rennteam', 'Rennen → Grand Prix (ab Level 6): Stelle zwei Rennfahrer ein (Reaktion, Start, Schalten, Konstanz – junge Talente werden besser), wähle dein Teamauto und fahre gegen die vier Konkurrenzmarken. 8 Rennen pro Saison, Punkte, Preisgeld, Sponsoren und Aufstieg von Klasse C (bis 300 PS) über B (bis 650 PS) in die offene Klasse A. Siege bringen Ruf und mehr Verkäufe.')}
    ${li('Wirtschaft realistischer', 'Man wird nicht mehr in drei Jahren hunderte Millionen reich: Unternehmenssteuer (gestaffelt, kleine Firmen zahlen nichts), Vertrieb & Garantie wachsen mit der Firma, eigene Modelle teilen sich Käufer, Modelle altern (neue verkaufen sich besser), Supersportler werden von Hand gebaut und haben realistischere Gewinnspannen, Grossfabriken kosten mehr. Gegner zahlen bei wiederholten Siegen innerhalb von 30 Tagen weniger Preisgeld (Einstiegsgegner immer voll). Rookie Rudi ist jetzt mit dem Startauto schlagbar.')}
    ${li('Automatikgetriebe, Coach & Auswertung', 'Neu im Motor-Designer: Getriebe-Art Automatik – schaltet selbst, Start mit Bremse + Gas. Nach jedem Rennen zeigt die Auswertung, wo du Zeit verloren hast (Start, jede Schaltung, Begrenzer, Reaktion) mit einem konkreten Tipp. Im ersten Rennen erklärt ein Rennfahr-Coach Schritt für Schritt (Einstellungen → nochmals zeigen). Anfahren: Die Kupplung hält jetzt die Drehzahl, statt den Motor abzuwürgen.')}
    ${li('Shop', 'Geld kaufen in drei Grössen (wächst mit deinem Level), Bonus in Prozent bei jedem Diamanten-Paket, erster Kauf doppelt. Keine Lootboxen – du siehst immer genau, was du bekommst.')}
    ${li('Begrenzer und Motorbremse wie in echt', 'Im Begrenzer wurde das Auto bisher weiter schneller, obwohl die Nadel am Anschlag stand. Jetzt schaltet der Begrenzer die Zündung ab wie bei einem echten Motor: Das Auto hält die Geschwindigkeit, bis du hochschaltest – bleibst du hängen, erscheint einmal pro Gang „HOCHSCHALTEN!“. Neu ist auch die Motorbremse beim Gaswegnehmen (in kleinen Gängen stärker) und beim E-Auto die Rekuperation.')}
    ${li('Start wie in echt', 'Starke Autos waren am Start zu langsam: Die Physik hat die drehenden Motorteile auch dann abgezogen, wenn die Reifen schon am Limit waren. Das ist korrigiert, dazu regelt die Traktionskontrolle feiner und der E-Antrieb verliert weniger Kraft. Mit voller Forschung im Vergleich zu echten Autos: Mittelmotor-V8 mit 500 PS 3,3 s auf 100 (echt 3,5), E-Limousine mit 3 Motoren und 1000 PS 2,3 s (echt 2,1–2,4), Viertelmeile meist auf 1–5 % genau. Die Forschung „Drag-Radials“ gibt ihren Grip jetzt nur noch mit Drag-Reifen. Die Arena-Autos sind wieder gleich schnell.')}
    ${li('Grafik passt sich an', 'Einstellungen → Grafik: Auto (Standard), Hoch, Mittel, Niedrig. Auto schaltet bei Rucklern eine Stufe runter und nach längerer flüssiger Zeit wieder hoch.')}
    ${li('Aufgeräumtes Spiel-Menü', 'Oben Weiterspielen, Speichern, Einstellungen. Darunter die Sicherung als eigener Block, ganz unten getrennt Neues Spiel und Abmelden. Ton und Kino-Schalter gibt es nur noch in den Einstellungen.')}
    ${li('Vier Autos nach Foto', 'Kleinwagen-Dreitürer, Mittelmotor-Sportwagen, Hypercar „Klinge“ und der 80er-Keil sind an echten Seitenfotos nachgemessen: Frontscheibe, Haube, Heck und Lufteinlässe sitzen jetzt richtig.')}
    ${li('Alle Grundmodelle neu', 'Die 22 Grund-Karosserien (Hatch, City-Floh, Limousine, Kombi, Van, SUV, Geländewagen, SUV-Coupé, Coupé, Fastback, Roadster, Keil, Mittelmotor, Gran Turismo, beide Hypercars, Le-Mans-Prototyp, Muscle-Car, Kei-Car, Rallye-Kompakt, 90er-Van) sind neu gezeichnet – mit echten Massen und Proportionen nach realen Vorbildern, über Seitenfotos abgeglichen. Keine Spielzeug-Kästen mehr.')}
    ${li('Offline spielen', 'Nach einem Besuch mit Internet läuft das Spiel jetzt komplett offline – auch als App auf dem Home-Bildschirm (mit eigenem App-Symbol). Updates kommen automatisch, sobald wieder Internet da ist.')}
    ${li('Realistisches Schalten', 'Beim Hochschalten fällt die Drehzahl so schnell wie bei einem echten Motor (grosse Motoren langsamer), beim Einkuppeln gibt es einen Schaltruck. Runterschalten dreht mit Zwischengas hoch – und wenn der kleinere Gang den Motor überdrehen würde, verweigert das Getriebe (Motorschutz).')}
    ${li('E-Autos wie in echt', 'Volles Drehmoment bis ca. 50 km/h, feine Schlupfregelung, Zwei-Motor-E-Autos haben Allrad. Getestet gegen echte Werte: kleines E-Auto 7,8 s auf 100 (echt 7,9), Taycan-Klasse 2,9 s (echt 2,8). Gegner wurden angepasst, damit sie gleich stark bleiben.')}
    ${li('Neue Motor-Optionen', 'Nockenwelle (Sport/Renn – mit bulligem Leerlauf), Kraftstoff (Super Plus, E85, Rennbenzin, Methanol – Turbos profitieren am meisten) und für E-Autos der Leistungsmodus bis Ludicrous. Der stärkste Motor kommt jetzt auf über 2300 PS.')}
    ${li('Bremsen', 'Bremsscheiben mit Bohrungen und Glanz, Bremssättel in 7 Farben wählbar (Designer → Felgen).')}
    ${li('Motorklang lebendiger', 'Weniger Fehlzündungen: alle Knaller teilen sich ein Budget (Serie ~1, Sport ~3, Race ~4, Straight Pipe ~5 pro Sekunde), das Blubbern klingt nach dem Gaswegnehmen aus. Dafür klingt der Motor rauer und aggressiver und weniger künstlich: jeder Arbeitszyklus ist leicht anders, dazu Knurren unter Last.')}
    ${li('Motor-Prüfstand zum Selbstfahren', 'Auch der Prüfstand nach dem Entwickeln eines Motors hat jetzt ein Gaspedal (oder Leertaste): halten = hochdrehen, loslassen = Leerlauf. Sobald du einmal bis zum Begrenzer drehst, ist der Motor gemessen.')}
    ${li('Prüfstand: selbst Gas geben', 'In der Tuning-Werkstatt gibt es jetzt ein Gaspedal unten rechts (oder Leertaste): drücken = hochdrehen bis zum Begrenzer, loslassen = zurück in den Leerlauf. Die Leistungskurve zeichnet sich dabei so weit, wie du gedreht hast – mit echtem Motorklang.')}
    ${li('Libertad ZX8 neu', 'Der ZX8 wurde nach deiner Vorlage neu vermessen und gezeichnet: Dachlinie, Fenster, grosser Seiteneinlass, flache Front, Heck mit kleinem Flügel – jetzt in Silber.')}
    ${li('Auspuff im Tuning', 'Neues Tuningteil Auspuffanlage: Sport, Rennauspuff oder Straight Pipe – man hört den Unterschied (Serie gedämpft, Straight Pipe brutal laut). Der Prüfstand spielt jetzt den echten Motorklang. Im Soundtest kannst du den Auspuff wählen.')}
    ${li('Begrenzer & Flammen', 'Am Begrenzer stottert der Motor hart und die Nadel flattert, beim Schalten setzt die Zündung kurz aus. Kleine Pixel-Flammen gibt es nur bei starken Autos mit offenem Auspuff – nicht beim Serienauspuff und nie bei E-Autos.')}
    ${li('Geist-Rennen', 'Dein Geist fährt als blaues Hologramm mit. Oben siehst du live, wie weit du vorne oder hinten bist, an jedem Messpunkt die Zwischenzeit (grün schneller, rot langsamer) und im Ergebnis die ganze Tabelle.')}
    ${li('Wochen-Events mit Rangliste', 'Jede Woche drei Events mit eigenen Regeln (z. B. Heckschleuder bis 300 PS, nur V8, nur Legenden) und einer Rangliste mit 24 Fahrern. Am Wochenende gibt es Geld und Diamanten für Platz 1, Top 3 und Top 10.')}
    ${li('Getriebe abstimmen', 'Mit Sportgetriebe kannst du in der Tuning-Werkstatt jeden Gang und den Achsantrieb einstellen – mit Zugkraft-Diagramm, Drehzahl-Säge und Knopf „Optimal“ für 1/8, 1/4 oder 1/2 Meile.')}
    ${li('Nitro neu', 'Nitro hat jetzt eine Flasche mit Füllstand: halten (Taste N) bzw. am Handy antippen zum Ein- und Ausschalten. An der Linie kannst du die Leitung spülen. Lachgas-Kit jetzt bis Stufe 3.')}
    ${li('Fünf neue Legenden', 'Kaze Hachi 86, Raijin NS1, Kaiju GT-R 35, Outlaw Mamba GTS (V10 mit Seitenrohren) und Albion LM1 – nach echten Massen gezeichnet.')}
    ${li('Handy', 'NOS-Knopf überdeckt nichts mehr, keine Einblendungen mehr über dem Rennbild (landen im Postfach), Ladedruck-Anzeige nicht mehr über den Zahlen.')}
    ${li('Neuer Motorklang', 'Motoren klingen jetzt aus echten Zündpulsen statt Synthesizer-Tönen: jeder Zylinder ein eigener Auspuffstoss mit Resonanz. Der V8 blubbert mit echter ungleichmässiger Zündfolge über zwei Zylinderbänke und unruhigem Leerlauf, unter Last wird er rau und aggressiv, im Schiebebetrieb knallt er. Jeder Motortyp hat seinen eigenen Charakter.')}
    ${li('Zwei neue Legenden', '<b>Libertad GT6</b> – der V8-Frontmotor-Sportwagen mit Targa-Dach (Form der 6. Generation des amerikanischen Klassikers), und <b>Libertad ZX8</b> – das Mittelmotor-Hypercar mit riesigem Seiteneinlass, Carbon und Heckflügel. Garage → Legende nachbauen (ganz vorne).')}
    ${li('Neuer Look überall', 'Menüs, Knöpfe, Karten und Fenster im modernen Stil mit klarer Schrift. Im Designer bleibt die linke Seite stehen, nur die Teile-Auswahl scrollt.')}
    ${li('Rennen: Meldungen & Ergebnis', 'Meldungen wie „PERFEKTER START“ erscheinen als saubere Einblendung. Das Ergebnis zeigt dich und den Gegner Wert für Wert (Reaktion, 1/8, Ziel, Endtempo), Geld und XP zählen hoch.')}
    ${li('Satterer Motorsound', 'Tiefes Grundbrummen, Getriebe-Heulen, Turbo-„Pssht“ beim Gaswegnehmen und Auspuff-Knallen im Schiebebetrieb.')}
    ${li('Preise näher an echten Autos', 'Autos, Kundenbudgets, Löhne, Miete, Ausbau, Werbung und Preisgelder sind 1,5-mal so hoch – das Spiel bleibt gleich fair.')}
    ${li('Neues Renn-Cockpit', 'Alles im Bild: Drehzahlmesser und Tacho unten in der Mitte, Kupplung und Bremse unten links, Gas unten rechts, + und − neben den Instrumenten (Seite in den Einstellungen wählbar). STAGE gibt es nur bis zum Staging. Burnout = Bremse halten + Gas. Menü (≡) oben rechts.')}
    ${li('Echte Fahrphysik', 'Gewichte, Höchstgeschwindigkeiten und Beschleunigung wie bei echten Autos: Ein Kompakter mit 125 PS wiegt ~1050 kg und braucht ~9 s auf 100. Ein GTI, eine Supra, ein 911 oder ein Aventador mit echten Daten fahren im Spiel fast exakt ihre echten Viertelmeilen-Zeiten. ESP ist jetzt serienmässig (Forschung macht es besser).')}
    ${li('Grafikstil „Realistisch“', 'Autos mit weichen Lack-Verläufen statt Pixelstufen, geglätteten Kanten, weichen Schatten und Objektiv-Vignette im Rennen.')}
    ${li('Lebendige Zentrale', 'Dein schnellstes Auto fährt jetzt auf der Startseite durch eine echte Rennstrecken-Kulisse – mit drehenden Rädern und Fahrtwind, nachts mit Scheinwerfern.')}
    ${li('Schönere Fabrik & Innenraum', 'Fabrik mit Bergen, Stadt, Sonne, Bäumen und einem Autotransporter, der deine Autos abholt. Im Innenraum: Mittelkonsole mit Schalthebel, Startknopf und Getränkehaltern.')}
    ${li('Fahrtwind im Rennen', 'Ab 150 km/h ziehen helle Windstriche vorbei – je schneller, desto mehr.')}
    ${li('16 Legenden', 'Ikonische Autos als eigene Versionen (wie bei GTA): Taurino Contessa, Avventura und Mirabella, Cavallini Quaranta, Rossastra, Fenice und Classico 62, Solaris Uno, Sternwerk 300 Flügeltür und Kasten G, Chronos DMX, Prairie Pony GT, Outlaw Brawler, Stratosfera, Kugelwagen und Mignon. Garage → „Legende nachbauen“, drei Legenden-Forschungen.')}
    ${li('Legenden auf der Strasse', 'Neue Drag-Gegner Muscle Max, Contessa Carla und Fenice Fabio, Legenden im Stadtverkehr und als Premium-Autos im Shop. Die Garage zeigt dein Auto jetzt grösser.')}
    ${li('Schönere Autos', 'Weichere Karosserie-Linien, echtes Studiolicht im Lack (Himmel oben, Horizontlinie, dunkler unten) und Glanzpunkte. Garage, Rennen, Tuning und Autoshow zeigen die Autos jetzt in voller Pixeldichte.')}
    ${li('Motoren wie die Garage', 'Garage → Motor: alle Motoren als Karten mit Bild. Bearbeiten speichert sofort, Rückgängig/Wiederholen über viele Schritte, „In … einbauen“ mit einem Tipp.')}
    ${li('Autos mit Bild wählen', 'Tuning, Drag Race, Karriere, Liga, Autoshow, Dirt-Track, Offene Welt und Fabrik-Linien: Auto antippen statt aus einer Liste suchen.')}
    ${li('Berater & Postfach', 'Auf der Zentrale sagt dir dein Berater, was gerade am wichtigsten ist – und erledigt es mit einem Knopf. Die Glocke oben sammelt alle Meldungen, auch verpasste.')}
    ${li('Favoriten & Sortieren', 'In der Garage: ★ pinnt Lieblingsautos nach vorne, sortieren nach Neueste, Schnellste, Gewinn, Meistverkauft oder A–Z. „Bauen“ gibt ein Auto direkt in Produktion.')}
    ${li('Großaufträge', 'Taxi-Firmen, Polizei, Vermietungen, Filmstudios und Scheichs bestellen viele Autos auf einmal – mit Anforderungen und Liefertermin. Firma → Verkauf & Werbung.')}
    ${li('Weltmärkte & Börse', 'Neue Seiten unter Firma: Händlernetze in Japan, USA, Schweiz und Dubai (jeder Markt mag andere Autos) und der Börsengang mit Aktienkurs und Quartalszahlen.')}
    ${li('Geister-Duell gegen Freunde', 'Nach jedem Rennen: „Als Geister-Duell teilen“. Dein Freund fügt den Code ein und fährt gegen deine echte Fahrt.')}
    ${li('Alle Modi & Wetterwechsel', 'Rennen → Alle Modi zeigt jeden Spielmodus mit Fortschritt. Auf langen Distanzen kann es mitten im Rennen zu regnen beginnen.')}
    ${li('Kundenbewertungen', 'Käufer bewerten deine Autos mit 1–5 Sternen (Preis, Qualität, Komfort, Sicherheit, Stil, Leistung). Gute Bewertungen = mehr Nachfrage. Siehe Modelle und Verkauf & Werbung.')}
    ${li('Qualitätsprobleme', 'Wenig zuverlässige Autos bekommen Defekte. Du entscheidest: Rückruf, Kulanz oder ignorieren – mit Folgen für Geld, Ruf und Bewertungen.')}
    ${li('Automesse', 'Alle 120 Tage: Stand buchen, Modell zeigen, Presse-Urteile – und vielleicht „Auto der Messe“ (+80 % Nachfrage). Neue Modelle begeistern am meisten.')}
    ${li('Hypercar-WM', 'Nach dem Tokio-Phantom wartet die Weltmeisterschaft: 8 Gegner mit Hybrid-V16 und Sechs-Motor-E-Autos. Belohnung: Weltmeister-Regenbogen-Lack und WM-Pokal in der Garage.')}
    ${li('Wochen-Events & stärkere Gegner', 'Jede Woche ein Sonder-Rennen mit eigener Regel (z. B. nur Kleinwagen). Drag-Gegner rüsten nach je 3 Niederlagen auf (★) – mit mehr Preisgeld.')}
    ${li('Online-Bestenliste', 'Rennen → Bestzeiten → Code kopieren und auf der Online-Bestenliste mit Freunden vergleichen.')}
    ${li('Spielstand sichern', 'Menü: Sicherungsdatei oder Sicherungs-Code. Auf dem iPhone: Spiel zum Home-Bildschirm hinzufügen, sonst kann Safari den Spielstand nach 7 Tagen ohne Besuch löschen!')}
    ${li('Entdecken-Liste', 'Ziele → Entdecke AutoTycoon: alle Spielteile ausprobieren und dafür Geld und Diamanten bekommen.')}
    ${li('Rennvorbereitung', 'Vor jedem Drag Race: Strecke und Wetter, deine Zeit gegen die des Gegners, Reifenwahl nur für dieses Rennen mit Empfehlung und Tipps.')}
    ${li('2 Meilen & Druckwelle', 'Neue Distanz „2 Meilen – Topspeed“ ab Level 25. Wer mit dem schnellsten Auto 600 km/h schafft, erlebt die Druckwelle.')}
    ${li('Werbe-Vorschau & Bestzeiten', 'Jede Kampagne zeigt vorher, was sie bringt (★ Empfohlen). Rennen → Bestzeiten je Strecke. Neu: Leistungsgewicht in kg/PS.')}
    ${li('Kunden haben ein Budget', 'Familien zahlen bis ca. $55 000, Sportfahrer bis ca. $260 000 – ein Kleinwagen mit V16 für 1 Mio. verkauft sich kaum. Passende Motoren je Klasse wählen!')}
    ${li('Perfekt schalten = kurz vor Rot', 'Der grüne Bogen am Drehzahlmesser zeigt den Perfekt-Bereich direkt vor der roten Zone; wenn alle Schaltlichter blau leuchten: HOCH! Motoren haben jetzt ihre beste Leistung kurz vor der Drehzahlgrenze.')}
    ${li('Hybrid mit jedem Motor', 'Motor-Designer → Antrieb „Hybrid“: wähle den Verbrenner (Reihe-3 bis V16) und die E-Motor-Stufe dazu.')}
    ${li('Mehr Grip', 'Neu: Traktionskontrolle, Launch-Control Pro und Pro-Slicks – starke Autos drehen weniger durch und sind viel schneller.')}
    ${li('Riesiger Motoren-Ausbau', 'V16 bis 12 Liter, Reihen-3 und Reihen-5, Hybrid-Module für JEDEN Motor (bis +653 PS mit E-Allrad), E-Autos mit bis zu 6 Motoren, 300 kW und 32 000 U/min (über 500 km/h), Twincharger, E-Turbo, Quad-Turbo, Magnesium, NOS Stufe 3, 10 Gänge – und 9 neue Fertigmotoren.')}
    ${li('Branchen-News', 'Die Konkurrenz bringt neue Modelle, senkt Preise oder macht Werbung – du kannst kontern. Firma → Verkauf & Werbung.')}
    ${li('Duell-Arena (Best of 3)', 'Neu im Menü: Wähle ein Arena-Auto, ein Gegner wird gesucht und jede Runde werden Rennart und Strecke ausgelost – Drag, Nacht, Regen oder Dirt. Alle Autos sind gleich schnell, jedes hat eine andere Stärke. Steig auf von Bronze bis Legende!')}
    ${li('Dirt-Track', 'Hügel rauf und runter, nicht umkippen! Rennen gegen einen Rivalen oder freie Fahrt mit Münzen und Sprüngen.')}
    ${li('Motorsound & Knall', 'Kräftigerer Sound je Motorart, Fehlzündungen beim Runterschalten und Gaswegnehmen, sichtbare Auspuffanlagen.')}
    ${li('Werbung ist jetzt Pflicht', 'Neu: <b>Bekanntheit</b>. Ohne Werbung kennt kaum jemand deine Marke und du verkaufst wenig. Firma → Verkauf & Werbung.')}
    ${li('Reifentypen', 'Strasse, Sport, Semi-Slick, Drag-Radial und Drag-Slick – mehr Start-Grip, aber schlechter im Regen. Garage → Räder.')}
    ${li('Hybrid stärker', 'Hybride haben jetzt E-Allrad und volles Drehmoment ab Standgas.')}
    ${li('Garage & Tuning neu', 'Reiter im Designer, Teile zuerst anprobieren, neue Einbau-Ansicht in der Tuning-Werkstatt.')}
    ${li('4 neue Autos', '60er Muscle-Car, Kei-Car, Rallye-Kompakt und 90er-Van – im Auto-Designer.')}
    ${li('Spezial-Kits', 'Bodykit „Spezial-Kit“ passt sich dem Auto an: Drag, Rallye, Bosozoku, Street-Van oder GT.')}
    ${li('Fotomodus', 'Garage → Foto: dein Auto gross vor einer Strecke deiner Wahl, Tag oder Nacht – speichern oder teilen.')}
    ${li('Motorsound testen', 'Einstellungen → jede Motorart anhören, als Sauger, Turbo oder Kompressor.')}
    ${li('Neue Pedale', 'Gas rechts, Bremse/Kupplung links. + und − in den Einstellungen links oder rechts.')}
    ${li('Mehr Spuren beim Cruisen', 'Wähle 3 bis 6 Spuren unter Rennen → Cruisen.')}
    ${li('Cruise-Welt', 'Tankstellen und Tuning-Shops zum Anhalten, Tunnel, Landstrasse mit Gegenverkehr, Regen, Lastwagen, Busse und Motorräder, die blinken und die Spur wechseln.')}
    ${li('Elite-Runde', 'Nach dem Karriere-Titel warten 9 stärkere Gegner – am Ende das Tokio-Phantom.')}
    ${li('Neue Strecke: Tokio', 'Neon, Funkturm und Stadtautobahn (ab Level 16).')}
    ${li('Mehr Gefühl', 'Schaltruck, Glocke bei perfektem Schalten, Reifenquietschen, Fahrtwind, Echo im Tunnel und eigener Klang für jede Motorart.')}
    <div class="flex" style="margin-top:8px"><span class="sp"></span><button class="btn green" data-act="close">Los geht's!</button></div>`;
}
function newsMaybe() {
  if (!S) return;
  if (!S.tutDone) { S.newsSeen = NEWS_VER; return; }
  if (S.newsSeen === NEWS_VER) return;
  S.newsSeen = NEWS_VER; setTimeout(() => openModal(newsHTML(), true), 900);
}

// ---------- Grafik passt sich an (Auto): Stufe runter bei Rucklern, wieder hoch, wenn es lange flüssig läuft ----------
const GFX_MON = { last: 0, acc: 0, n: 0, t0: 0, good: 0, cool: 0, fails: {} };
/** Stufe setzen und die Renn-Leinwand in der neuen Dichte neu anlegen */
function gfxSet(level) {
  SET.gfx = GFX_LEVELS.includes(level) ? level : 'high'; saveSettings();
  const cv = document.getElementById('racecv');
  if (cv && cv._hd && cv._hd !== gfxScale()) { cv.width = cv._lw; cv.height = cv._lh; delete cv._hd; }
}
/** Bildzeiten messen (Rennen, Cruisen, Dirt). Nur im Auto-Modus und nur, wenn das Spiel sichtbar ist. */
function gfxFrame(now, manual) {
  const M = GFX_MON;
  if (SET.gfxMode !== 'auto' || document.hidden || manual) { M.last = 0; return; }
  const d = M.last ? now - M.last : 0; M.last = now;
  if (!(d > 0 && d < 200)) { M.acc = 0; M.n = 0; M.t0 = now; return; }       // Pause oder Tab-Wechsel: neu messen
  M.acc += d; M.n++;
  if (now - M.t0 < 4000 || M.n < 60) return;
  const avg = M.acc / M.n, i = GFX_LEVELS.indexOf(SET.gfx);
  M.acc = 0; M.n = 0; M.t0 = now;
  if (avg > 24 && i > 0) {                                                       // unter ~42 Bildern pro Sekunde: eine Stufe runter
    M.fails[SET.gfx] = (M.fails[SET.gfx] || 0) + 1; gfxSet(GFX_LEVELS[i - 1]); M.good = 0; M.cool = now;
  } else if (avg < 17.5 && i < 2 && now - M.cool > 30000 && (M.fails[GFX_LEVELS[i + 1]] || 0) < 2) {
    if (++M.good >= 3) { gfxSet(GFX_LEVELS[i + 1]); M.good = 0; }           // 12 s am Stück flüssig: eine Stufe hoch
  } else M.good = 0;
}
function perfTrack(R, now) { gfxFrame(now, R.manual); }

// ---------- Soundtest in den Einstellungen: Motor anhören (Leerlauf, Gasstoss, Knallen, zweiter Stoss) ----------
let _sndTest = null, _sndInd = 'none';
function soundTestStop() {
  if (!_sndTest) return;
  clearInterval(_sndTest.iv);
  try { _sndTest.V.out.gain.setTargetAtTime(0, AUD.currentTime, 0.05); const V = _sndTest.V; setTimeout(() => V.nodes.forEach(n => { try { n.stop(); } catch (e) { /* egal */ } }), 300); } catch (e) { /* egal */ }
  _sndTest = null;
}
function soundTest(type) {
  try { AUD = AUD || new (window.AudioContext || window.webkitAudioContext)(); if (AUD.state === 'suspended') AUD.resume(); } catch (e) { return; }
  soundTestStop();
  const T = ENGINE_TYPES[type]; if (!T) return;
  const isEV = type === 'ev', red = T.red, idle = isEV ? 0 : 850, ind = isEV ? 'none' : _sndInd;
  const V = makeVoice({ isEV, cyl: T.cyl || 4, type }, { ind }, 0.1, 0); engineGrit(V);
  const veh = { c: { E: { red } }, rpm: idle }, t0 = performance.now();
  // Ablauf (Sekunden): Leerlauf → Gasstoss → kurz am Begrenzer → Gas weg (Knallen) → zweiter kurzer Stoss → Leerlauf
  const keys = [[0, idle, 0.1], [0.5, idle, 1], [1.25, red * 0.93, 1], [1.55, red * 0.97, 1], [1.6, red * 0.95, 0.05], [2.6, idle * 1.3, 0.05], [2.9, idle, 0.3], [3.05, red * 0.6, 1], [3.35, red * 0.62, 0.05], [4.2, idle, 0.1], [4.8, idle, 0.1]];
  let popped = false, popped2 = false;
  const iv = setInterval(() => {
    const t = (performance.now() - t0) / 1000;
    let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
    const [ta, ra, thr] = keys[i], [tb, rb] = keys[i + 1], u = clamp((t - ta) / Math.max(0.01, tb - ta), 0, 1);
    veh.rpm = ra + (rb - ra) * (thr > 0.5 ? 1 - Math.pow(1 - u, 2) : u);
    if (t > 1.25 && t < 1.6) veh.rpm *= 1 + (Math.random() - 0.5) * 0.02;                  // Begrenzer flattert
    voiceUpdate(V, veh, thr, false, AUD.currentTime);
    if (!isEV && !popped && t > 1.62) { popped = true; crackle(5, 0.8); if (ind === 'turbo' || ind === 'twin') testBlowOff(); }
    if (!isEV && !popped2 && t > 3.4) { popped2 = true; crackle(3, 0.65); }
    if (t > 4.8) soundTestStop();
  }, 25);
  _sndTest = { V, iv };
}
function testPop(vol, freq) { try { const s = AUD.createBufferSource(), f = AUD.createBiquadFilter(), g = AUD.createGain(), now = AUD.currentTime; s.buffer = noiseBuffer(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12); s.connect(f); f.connect(g); g.connect(AUD.destination); s.start(now, Math.random() * 0.5, 0.15); } catch (e) { /* egal */ } }
function testBlowOff() { try { const s = AUD.createBufferSource(), f = AUD.createBiquadFilter(), g = AUD.createGain(), now = AUD.currentTime; s.buffer = noiseBuffer(); f.type = 'highpass'; f.frequency.setValueAtTime(2600, now); f.frequency.exponentialRampToValueAtTime(900, now + 0.35); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.07, now + 0.03); g.gain.exponentialRampToValueAtTime(0.001, now + 0.4); s.connect(f); f.connect(g); g.connect(AUD.destination); s.start(now, Math.random() * 0.5, 0.45); } catch (e) { /* egal */ } }
ACTIONS.sndTest = d => soundTest(d.v);
ACTIONS.sndInd = d => { _sndInd = d.v; _setRefresh(); };
function soundTestHTML() {
  const order = ['i3', 'i4', 'i5', 'i6', 'v6', 'v8', 'v10', 'v12', 'w16', 'v16', 'rotary', 'flat6', 'hybrid', 'ev'].filter(k => ENGINE_TYPES[k]);
  return `<div class="card"><b>Motorsound testen</b><div class="hint" style="margin:0">Leerlauf, Gasstoss bis zum Begrenzer, Gas weg (Knallen), zweiter kurzer Stoss</div>
    <div class="opts" style="margin:6px 0 4px">${[['none', 'Sauger'], ['turbo', 'Turbo'], ['twin', 'Twin-Turbo'], ['super', 'Kompressor']].map(([v, l]) => `<button class="btn sm ${_sndInd === v ? 'sel' : ''}" data-act="sndInd" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="opts" style="margin:0">${order.map(k => `<button class="btn sm yellow" data-act="sndTest" data-v="${k}">▶ ${ENGINE_TYPES[k].name}</button>`).join('')}</div></div>`;
}

// ---------- Überschall-Effekt (Druckwelle) ab 600 km/h – nur für die allerschnellsten Autos ----------
// Echte Schallmauer wäre ~1235 km/h – so schnell wird kein Auto. Als Belohnung für die schnellsten Autos gibt es
// beim ersten Überschreiten von 600 km/h einen Dampfkegel, eine Druckwelle, einen Knall und Wackeln.
const SONIC_STEPS = [600];
function sonicBoom(big) {
  if (!AUD || !RACE || RACE.muted) return;
  try {
    const now = AUD.currentTime, out = AUD.createGain(); out.gain.value = big ? 0.55 : 0.42; out.connect(AUD.destination);
    for (const [dt, v] of [[0, 1], [0.13, 0.75]]) {                       // „Ba-Bumm“: zwei Stösse wie eine N-Welle
      const s = AUD.createBufferSource(), lp = AUD.createBiquadFilter(), g = AUD.createGain();
      s.buffer = noiseBuffer(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, now + dt); lp.frequency.exponentialRampToValueAtTime(90, now + dt + 0.5);
      g.gain.setValueAtTime(0.0001, now + dt); g.gain.exponentialRampToValueAtTime(v, now + dt + 0.008); g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.7);
      s.connect(lp); lp.connect(g); g.connect(out); s.start(now + dt, Math.random() * 0.5, 0.8);
      const o = AUD.createOscillator(), og = AUD.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(70, now + dt); o.frequency.exponentialRampToValueAtTime(28, now + dt + 0.5);
      og.gain.setValueAtTime(0.0001, now + dt); og.gain.exponentialRampToValueAtTime(v * 0.9, now + dt + 0.01); og.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.6);
      o.connect(og); og.connect(out); o.start(now + dt); o.stop(now + dt + 0.65);
    }
  } catch (e) { /* egal */ }
}
function sonicFx(ctx) {
  const R = RACE, P = R.pScr; if (!P) return;
  const kmh = R.pv.v * 3.6;
  R.sonic = R.sonic || {};
  for (const th of SONIC_STEPS) if (kmh >= th && R.sonic[th] == null) {
    R.sonic[th] = R.t; R.sonicLast = th; R.sonicX = R.pv.x;          // Weltposition der Bugspitze beim Durchbrechen
    sonicBoom(true); R.shake = Math.max(R.shake || 0, 7);
    raceMsg('600 KM/H – DRUCKWELLE!!', '#73eff7', 1.8);
    try { if (navigator.vibrate) navigator.vibrate([40, 30, 60]); } catch (e) { /* egal */ }
  }
  const th = R.sonicLast; if (th == null) return;
  const age = R.t - R.sonic[th]; if (age > 1.6) return;
  // Wie beim Kampfjet: eine Dampfhülle legt sich um das Auto und reisst nach hinten ab;
  // dazu ein senkrechter Ring („Portal“) an der Stelle, wo das Auto durchgebrochen ist – er bleibt stehen, das Auto fährt hindurch.
  const L = P.L, H = Math.max(10, P.h), cy = P.gy - H * 0.5;
  ctx.save();
  if (age < 0.12) { ctx.fillStyle = `rgba(235,248,255,${(0.22 * (1 - age / 0.12)).toFixed(3)})`; ctx.fillRect(0, 0, RW_, HUD_Y); }
  // Portal: senkrechte Ellipse, weitet sich und verblasst; weicher Schein durch mehrere Striche
  const px = P.fx + 4 - age * 230, pa = Math.max(0, 1 - age / 1.3);   // gleitet sichtbar am Auto entlang nach hinten (echt wäre es in 0,05 s aus dem Bild)
  if (pa > 0 && px > -40 && px < RW_ + 40) {
    const ry = H * (0.95 + age * 1.1), rx = 3 + age * 7;
    for (const [w, a] of [[6, 0.12], [3, 0.3], [1.2, 0.85]]) {
      ctx.strokeStyle = `rgba(230,246,255,${(a * pa).toFixed(3)})`; ctx.lineWidth = w;
      ctx.beginPath(); ctx.ellipse(px, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    }
    const g = ctx.createRadialGradient(px, cy, 0, px, cy, ry);
    g.addColorStop(0, `rgba(200,235,255,${(0.18 * pa).toFixed(3)})`); g.addColorStop(1, 'rgba(200,235,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, cy, rx * 0.9, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Dampfhülle: erst eng um das Auto (Glocke ab Wagenmitte nach hinten offen), dann löst sie sich und bleibt zurück
  const hold = 0.3, drift = Math.max(0, age - hold), fade = age < 0.08 ? age / 0.08 : Math.max(0, 1 - drift / 1.1);
  if (fade > 0 && SET.gfx !== 'low') {
    const back = drift * 150;                                         // fällt zurück (das Auto fährt ihr davon)
    const tipX = P.fx - L * 0.22 - back, endX = tipX - L * (0.95 + drift * 0.8), hh = H * (0.85 + drift * 0.9);
    const gr = ctx.createLinearGradient(tipX, 0, endX, 0);
    gr.addColorStop(0, `rgba(255,255,255,${(0.9 * fade).toFixed(3)})`); gr.addColorStop(0.45, `rgba(232,244,255,${(0.6 * fade).toFixed(3)})`); gr.addColorStop(1, 'rgba(215,232,255,0)');
    ctx.fillStyle = gr; ctx.beginPath();
    ctx.moveTo(tipX, cy);
    ctx.bezierCurveTo(tipX - L * 0.08, cy - hh * 0.55, endX + L * 0.25, cy - hh * 0.8, endX, cy - hh * 0.75);
    ctx.lineTo(endX, cy + hh * 0.5);
    ctx.bezierCurveTo(endX + L * 0.25, cy + hh * 0.55, tipX - L * 0.08, cy + hh * 0.4, tipX, cy);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${(0.8 * fade).toFixed(3)})`; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(tipX, cy); ctx.bezierCurveTo(tipX - L * 0.08, cy - hh * 0.55, endX + L * 0.25, cy - hh * 0.8, endX + L * 0.15, cy - hh * 0.78); ctx.stroke();
    for (let i = 0; i < 16; i++) {                                   // abreissende Nebelfetzen
      const fy = cy - hh * 0.6 + hash2(i, 77) * hh * 1.1, fx = tipX - L * 0.3 - ((age * 220 + hash2(i, 78) * 140) % (L * 1.6));
      ctx.fillStyle = `rgba(255,255,255,${(0.4 * fade * hash2(i, 79)).toFixed(3)})`; ctx.fillRect(Math.round(fx), Math.round(fy), 5 + hash2(i, 80) * 12, 0.7);
    }
  }
  ctx.restore();
}
