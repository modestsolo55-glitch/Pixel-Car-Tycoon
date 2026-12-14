/* =============================================================================
   Teil 10zzz: Profi-Paket
   1) Auspuffanlagen mit hörbarem Klang (Serie → Sport → Race → Straight Pipe)
   2) Begrenzer-Stottern, Zündunterbrechung beim Schalten, echte Auspuffflammen
   3) Geist-Rennen mit Zwischenzeiten
   4) Wochen-Events mit Rangliste
   5) Getriebe-Abstimmung mit Zugkraft-Diagramm
   6) Nitro zum Halten mit Füllstand, Spülen an der Linie, Zischen
   ============================================================================= */

// ---------- 1) Auspuff: Klang-Stufen ----------
EXHAUSTS.straight = { name: 'Straight Pipe', mul: 1.08, w: -8, cost: 3000, rel: 1, comfort: -9, tech: 'tun_exhaust' };
// 0 = Serie (gedämpft), 1 = Sport, 2 = Race/Titan, 3 = Straight Pipe (ohne Dämpfer)
const EXH_LVL = { stock: 0, sport: 1, race: 2, titan: 2, straight: 3 };
const EXH_SND = {
  muf:  [1250, 2600, 4600, 9500],     // Dämpfer: obere Grenzfrequenz
  gain: [0.8, 1, 1.08, 1.16],        // Lautstärke
  agg:  [0.72, 1, 1.2, 1.38],         // Verzerrung unter Last
  low:  [0, 2, 4, 6.5],               // Bass-Anhebung (dB)
  pop:  [0.35, 1, 1.5, 2.1]           // Knallen im Schiebebetrieb
};
let _sndExh = 'sport';                // Auswahl im Soundtest (dort gibt es keinen echten Motor)
let EXH_CUR = 1;                      // Auspuff-Stufe des gerade hörbaren eigenen Autos
const exhLvlOf = eng => { const k = eng && eng.exh != null ? eng.exh : _sndExh; return EXH_LVL[k] != null ? EXH_LVL[k] : 1; };
{
  const _mv = makeVoice, _vu = voiceUpdate;
  makeVoice = function (car, eng, vol, pan) {
    const V = _mv(car, eng, vol, pan);
    if (!V || !V.cyc || !V.bite) return V;
    try {
      const X = exhLvlOf(eng);
      V.X = X; V.F = Object.assign({}, V.F, { agg: V.F.agg * EXH_SND.agg[X] });
      // Kette neu: … → Biss → Dämpfer → Bass → Zündunterbrechung (Schalten) → Begrenzer-Stottern → Lautstärke → Ausgang
      const muf = AUD.createBiquadFilter(); muf.type = 'lowpass'; muf.frequency.value = EXH_SND.muf[X]; muf.Q.value = 0.6;
      const low = AUD.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 150; low.gain.value = EXH_SND.low[X];
      const cut = AUD.createGain(); cut.gain.value = 1;
      const chop = AUD.createGain(); chop.gain.value = 1;
      const lvl = AUD.createGain(); lvl.gain.value = EXH_SND.gain[X];
      V.bite.disconnect(); V.bite.connect(muf); muf.connect(low); low.connect(cut); cut.connect(chop); chop.connect(lvl); lvl.connect(V.out);
      // Begrenzer: Zündung wird 15–20 mal pro Sekunde abgeschaltet → hartes „Brrrrap“
      const lfo = AUD.createOscillator(), lfoG = AUD.createGain(); lfo.type = 'square'; lfo.frequency.value = 17; lfoG.gain.value = 0;
      lfo.connect(lfoG); lfoG.connect(chop.gain); lfo.start(); V.nodes.push(lfo);
      V.cut = cut; V.lim = { o: lfo, g: lfoG }; V.muf = muf;
    } catch (e) { /* alte Kette bleibt */ }
    return V;
  };
  voiceUpdate = function (V, veh, thr, mute, now) {
    _vu(V, veh, thr, mute, now);
    if (!V || !V.cyc || !V.lim) return;
    const E = veh.c.E, rpm = veh.rpm || 0, u = rpm / (E.red || 7000), load = clamp(thr, 0, 1);
    const mine = V.vol >= 0.05;                                                         // eigenes Auto (Gegner ist leiser)
    if (mine) EXH_CUR = V.X;
    // Begrenzer
    const lim = (veh.limiterT || 0) > 0.02 || ((veh.limiterT == null || !veh.launched) && u >= 0.955 && load > 0.6);   // im Rennen nur echter Begrenzer
    V.lim.g.gain.setTargetAtTime(lim && !mute ? 0.62 : 0, now, 0.01);
    if (lim) V.lim.o.frequency.setTargetAtTime(15 + Math.random() * 5, now, 0.02);
    // Schalten: Zündung kurz aus
    const sh = (veh.shiftT || 0) > 0;
    V.cut.gain.setTargetAtTime(sh ? 0.28 : 1, now, sh ? 0.008 : 0.03);
    // Ausserhalb des Rennens (Garage, Prüfstand, Soundtest) knallt es hier – im Rennen macht das der Renn-Code
    if (!mine || mute || RACE || E.isEV) { V._lt = load; return; }
    const lt = V._ltX == null ? load : V._ltX; V._ltX = load;
    if (lt > 0.6 && load < 0.25 && u > 0.5) crackle(2 + Math.round(Math.random() * 2), 0.5 + u * 0.3);
    else if (load < 0.2 && u > 0.35 && Math.random() < 0.025 * EXH_SND.pop[V.X]) backfire(0.3 + V.X * 0.12);
    if (lim && Math.random() < 0.05 * EXH_SND.pop[V.X]) backfire(0.35 + V.X * 0.1);
  };
  // Knallen hängt vom Auspuff ab: Serie kaum, Straight Pipe heftig
  const _bf = backfire, _cr = crackle;
  // gemeinsames Knall-Budget: Mindestabstand + höchstens N Knaller pro Sekunde (Serie 1, Sport 3, Race 4, Straight Pipe 5)
  let bfLast = 0, bfWin = [];
  const bfOk = () => {
    const t = performance.now(), X = EXH_CUR;
    if (t - bfLast < 85) return false;
    bfWin = bfWin.filter(x => t - x < 1000);
    if (bfWin.length >= [1, 3, 4, 5][X]) return false;
    bfLast = t; bfWin.push(t); return true;
  };
  backfire = function (power = 0.6) {
    const X = EXH_CUR;
    if (X === 0 && Math.random() < 0.85) return;
    if (!bfOk()) return;
    return _bf(power * [0.6, 1, 1.15, 1.3][X]);
  };
  crackle = function (n = 4, power = 0.6) { return _cr(Math.max(1, Math.round(n * [0.4, 0.75, 1, 1.25][EXH_CUR])), power); };
  const _ps = popSound;
  popSound = function (vol, freq) { if ((freq || 700) >= 250 && !bfOk()) return; return _ps(vol, freq); };   // tiefe „Klonks“ (Schalten, Anlasser) sind keine Knaller
}
// Soundtest: Auspuff wählbar
{
  const _html = soundTestHTML;
  soundTestHTML = function () {
    const h = _html();
    const ex = `<div class="opts" style="margin:4px 0">${[['stock', 'Serie'], ['sport', 'Sport'], ['race', 'Race'], ['straight', 'Straight Pipe']].map(([v, l]) => `<button class="btn sm ${_sndExh === v ? 'sel' : ''}" data-act="sndExh" data-v="${v}">${l}</button>`).join('')}</div>`;
    return h.replace('<div class="opts" style="margin:0">', ex + '<div class="opts" style="margin:0">');
  };
  ACTIONS.sndExh = d => { _sndExh = d.v; if (typeof _setRefresh === 'function') _setRefresh(); };
}
// Tuning: Auspuffanlage als Teil (gilt fürs Rennen; Serienmotor bleibt)
// Lachgas-Kit bis Stufe 3
TUNE_PARTS.nitro.max = 3; TUNE_PARTS.nitro.cost.push(0.2); TUNE_PARTS.nitro.lvl.push(20); TUNE_PARTS.nitro.nos.push('triple');
{ const _tx = TUNE_PARTS.nitro.txt; TUNE_PARTS.nitro.txt = l => l === 2 ? 'NOS Stufe 3 (+80 %)' : _tx(l); }
TUNE_PARTS.exhaust = { name: 'Auspuffanlage', max: 3, cost: [0.025, 0.06, 0.1], lvl: [2, 6, 11], exh: ['sport', 'race', 'straight'], noEV: true,
  txt: l => ['Sportauspuff: +3 %, kerniger Klang', 'Rennauspuff: +6 %, laut, knallt', 'Straight Pipe: +8 %, brutal laut, Flammen'][l] };
{
  const _at = applyTune;
  applyTune = function (d, e, tune) {
    const r = _at(d, e, tune);
    const l = tune ? tune.exhaust | 0 : 0;
    if (l && r.e && r.e.type !== 'ev') { const want = TUNE_PARTS.exhaust.exh[l - 1]; if ((EXH_LVL[want] || 0) >= (EXH_LVL[r.e.exh] || 0)) r.e.exh = want; }
    return r;
  };
}

// ---------- Prüfstand mit echtem Motorklang (statt Pieptönen) ----------
let _dynoSnd = null;
function dynoSoundStop() { if (!_dynoSnd) return; clearInterval(_dynoSnd.iv); const V = _dynoSnd.V; try { V.out.gain.setTargetAtTime(0, AUD.currentTime, 0.08); setTimeout(() => V.nodes.forEach(n => { try { n.stop(); } catch (e) { /* egal */ } }), 400); } catch (e) { /* egal */ } _dynoSnd = null; }
function dynoSound(car, eng) {
  dynoSoundStop();
  if (!SFX.on) return;
  try { AUD = AUD || new (window.AudioContext || window.webkitAudioContext)(); if (AUD.state === 'suspended') AUD.resume(); } catch (e) { return; }
  const E = car.E, V = makeVoice(E, eng, 0.085, 0); if (!V) return;
  if (typeof engineGrit === 'function') engineGrit(V);
  const veh = { c: { E }, rpm: E.idle || 0, limiterT: 0 }, t0 = performance.now(), idle = E.isEV ? 0 : E.idle;
  const iv = setInterval(() => {
    const t = (performance.now() - t0) / 1000;
    let thr;
    if (t < 0.4) { thr = 0.12; veh.rpm = idle; }
    else if (t < 4.6) { const run = clamp((t - 0.4) / 4.2, 0, 1); thr = 1; veh.rpm = idle + (0.15 + 0.85 * run) * (E.red - idle); veh.limiterT = run >= 0.99 ? 0.05 : 0; }
    else if (t < 5.6) { thr = 0.04; veh.limiterT = 0; veh.rpm = lerp(veh.rpm, idle, 0.06); }
    else { dynoSoundStop(); return; }
    voiceUpdate(V, veh, thr, !SFX.on || curTab !== 'tuning', AUD.currentTime);
  }, 25);
  _dynoSnd = { V, iv };
}
{
  const _td = ACTIONS.tdyno;
  ACTIONS.tdyno = d => {
    const on = SFX.on; SFX.on = false;                 // alte Piep-Töne aus
    try { _td(d); } finally { SFX.on = on; }
    const T = tuneTarget(TSEL); if (!T || !DYNO) return;
    const tt = applyTune(T.design, T.engine, T.obj.tune);
    dynoSound(DYNO.car, tt.e);
  };
}

// ---------- 2) Auspuffflammen: echte Flammen statt Pixelstriche ----------
const _flameCache = new Map();
/** Flammen-Sprite: echte Feuerzunge – schmal am Rohr, bauchig, züngelnde Spitzen, Funken. kind 'fire' | 'nos', k = Flacker-Variante */
function flameSprite(len, kind, k) {
  const key = len + kind + k; if (_flameCache.has(key)) return _flameCache.get(key);
  const sc = 6, W = Math.ceil(len + 3), H = Math.max(7, Math.round(len * 0.55)), cv = document.createElement('canvas'); cv.width = W * sc; cv.height = H * sc;
  const g = cv.getContext('2d'); g.scale(sc, sc);
  let seed = len * 131 + k * 977 + (kind === 'nos' ? 7 : 0); const rnd = () => ((seed = (seed * 16807 + 11) % 2147483647) / 2147483647);
  const cy = H / 2, x0 = W - 0.5;                                   // x0 = Rohrende (rechts), Flamme läuft nach links
  const nos = kind === 'nos';
  // eine Zunge: schmal am Rohr, Bauch bei ~35 %, Spitze leicht nach oben gebogen und gewellt
  const tongue = (L, w, bend, cols, wob) => {
    const tipX = x0 - L, tipY = cy - bend * L * 0.18, belly = x0 - L * 0.36;
    const gr = g.createLinearGradient(x0, 0, tipX, 0); cols.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x0, cy - w * 0.18);
    g.quadraticCurveTo(belly + L * 0.12, cy - w * 0.62, belly, cy - w * 0.5);
    g.quadraticCurveTo(x0 - L * 0.7, cy - w * (0.42 + wob * 0.2), tipX + L * 0.12, tipY - w * 0.12);
    g.quadraticCurveTo(tipX - L * 0.04, tipY - w * 0.05, tipX, tipY);
    g.quadraticCurveTo(tipX + L * 0.2, tipY + w * 0.16, x0 - L * 0.72, cy + w * (0.3 + wob * 0.15));
    g.quadraticCurveTo(belly, cy + w * 0.56, belly + L * 0.14, cy + w * 0.46);
    g.quadraticCurveTo(x0 - L * 0.08, cy + w * 0.3, x0, cy + w * 0.18);
    g.closePath(); g.fill();
  };
  const w0 = H * 0.86, wob = () => rnd() - 0.5;
  if (nos) {
    g.globalCompositeOperation = 'lighter';
    tongue(len, w0 * 0.75, wob() * 0.4, [[0, 'rgba(120,170,255,0.75)'], [0.6, 'rgba(60,90,255,0.35)'], [1, 'rgba(40,60,255,0)']], wob());
    tongue(len * 0.8, w0 * 0.48, wob() * 0.3, [[0, 'rgba(220,245,255,0.95)'], [0.5, 'rgba(120,200,255,0.7)'], [1, 'rgba(80,140,255,0)']], wob());
    tongue(len * 0.45, w0 * 0.22, 0, [[0, '#ffffff'], [1, 'rgba(200,240,255,0)']], 0);
    // Schockringe (Mach-Diamanten)
    for (let i = 1; i <= 3; i++) { const x = x0 - len * (0.14 + i * 0.16); g.fillStyle = `rgba(255,255,255,${0.55 - i * 0.12})`; g.beginPath(); g.ellipse(x, cy, 0.7, w0 * (0.16 - i * 0.025), 0, 0, Math.PI * 2); g.fill(); }
  } else {
    // dunkelroter Rand + Rauch, oranger Körper, gelber Kern, weissblau am Rohr
    tongue(len, w0, wob() * 1.2, [[0, 'rgba(255,90,20,0.85)'], [0.55, 'rgba(210,40,10,0.65)'], [0.85, 'rgba(120,20,10,0.35)'], [1, 'rgba(60,20,20,0)']], wob());
    tongue(len * 0.62, w0 * 0.55, wob() * 1.6, [[0, 'rgba(255,120,20,0.0)'], [0.4, 'rgba(255,140,40,0.8)'], [1, 'rgba(255,90,20,0)']], wob());   // zweite Zunge, eigene Richtung
    tongue(len * 0.8, w0 * 0.68, wob() * 0.8, [[0, 'rgba(255,210,90,1)'], [0.6, 'rgba(255,150,40,0.85)'], [1, 'rgba(255,100,20,0)']], wob());
    tongue(len * 0.46, w0 * 0.36, 0, [[0, '#fffbe8'], [0.5, 'rgba(255,240,170,0.95)'], [1, 'rgba(255,220,120,0)']], 0);
    g.fillStyle = 'rgba(140,190,255,0.9)'; g.beginPath(); g.ellipse(x0 - 0.9, cy, 1.1, w0 * 0.14, 0, 0, Math.PI * 2); g.fill();   // blauer Kern direkt am Rohr
    for (let i = 0; i < 4; i++) { const x = x0 - len * (0.5 + rnd() * 0.6), y = cy + (rnd() - 0.6) * w0 * 0.9; g.fillStyle = rnd() > 0.5 ? '#ffe08a' : '#ff9a40'; g.fillRect(x, y, 0.7, 0.7); }   // Funken
  }
  const out = { cv: flamePixelize(cv, W, H, nos), W, H };
  _flameCache.set(key, out); if (_flameCache.size > 160) _flameCache.delete(_flameCache.keys().next().value);
  return out;
}
/** Weiche Flamme → Pixel-Art im Auto-Raster (3 Pixel pro Einheit): feste Feuerfarben, geordnetes Dithering an den Rändern */
const FLAME_PAL = {
  fire: [[96, 18, 14], [168, 34, 16], [226, 70, 20], [255, 122, 32], [255, 176, 56], [255, 222, 110], [255, 246, 200], [255, 255, 255]],
  nos: [[24, 30, 120], [40, 64, 200], [60, 110, 240], [96, 160, 255], [150, 205, 255], [205, 236, 255], [255, 255, 255]]
};
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function flamePixelize(src, W, H, nos) {
  const P = 3, w = Math.round(W * P), h = Math.round(H * P);
  const sm = document.createElement('canvas'); sm.width = w; sm.height = h;
  const g = sm.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(src, 0, 0, w, h);
  const id = g.getImageData(0, 0, w, h), d = id.data, pal = FLAME_PAL[nos ? 'nos' : 'fire'];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, a = d[i + 3] / 255; if (!a) continue;
    const th = (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    if (a < th * 0.9) { d[i + 3] = 0; continue; }                                     // Rand: gerastert ausfransen statt weich ausblenden
    const lum = (d[i] * 0.45 + d[i + 1] * 0.45 + d[i + 2] * 0.1) / 255 * Math.min(1, a * 1.3);
    let k = lum * (pal.length - 1) + (th - 0.5) * 0.9; k = Math.max(0, Math.min(pal.length - 1, Math.round(k)));
    const c = pal[k]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  return sm;
}
/** Flamme am Auspuffende zeichnen (ex/ey = Rohrende, Flamme zeigt nach hinten = links) */
function drawExhaustFlame(ctx, ex, ey, len, kind) {
  if (len < 1) return;
  const L = Math.max(4, Math.round(len)), s = flameSprite(L, kind, Math.floor(Math.random() * 6));
  ctx.save();
  // Lichtschein auf Auto und Strasse
  const gr = ctx.createRadialGradient(ex - L * 0.35, ey, 0, ex - L * 0.35, ey, L * 0.95 + 5);
  gr.addColorStop(0, kind === 'nos' ? 'rgba(90,150,255,0.32)' : 'rgba(255,140,40,0.34)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(ex - L * 1.35 - 5, ey - L - 5, L * 2 + 10, L * 2 + 10);
  ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false;
  const fx = Math.round((ex - s.W + 0.5) * 3) / 3, fy = Math.round((ey - s.H / 2 + 0.3) * 3) / 3;   // aufs Pixelraster der Autos einrasten
  ctx.drawImage(s.cv, fx, fy, s.W, s.H);
  ctx.restore();
}
/** Wie stark/oft ein Auto Flammen spuckt (0..1): E-Auto nie, Serienauspuff nie, sonst Auspuff × Leistung pro Tonne */
function flameK(who, fl) {
  const R = RACE; if (!R) return 0;
  const c = who === 'p' ? R.pc : R.oc; if (!c || c.isEV || c.E.isEV) return 0;
  const X = raceExhLvl(who), ex = [0, 0.45, 0.8, 1][X];
  if (!ex) return 0;
  const pw = c.ps / Math.max(0.5, c.weight / 1000);                       // PS pro Tonne
  const k = clamp(ex * (clamp((pw - 140) / 260, 0, 1) * 0.85 + (c.E.lag ? 0.15 : 0) + (c.E.red > 7800 ? 0.1 : 0)), 0, 1);
  // pro Schaltvorgang einmal würfeln, ob es diesmal knallt
  R._flS = R._flS || {};
  if (fl != null) { const last = R._flS[who + 'v'] || 0; R._flS[who + 'v'] = fl; if (fl > last + 0.005) R._flS[who] = Math.random() < k * 1.1 ? 1 : 0; }
  return k;
}
{
  const _fx = fxExhaust;
  fxExhaust = function (who, kind) {
    const R = RACE; if (!R) return;
    const c = who === 'p' ? R.pc : R.oc; if (c && (c.isEV || c.E.isEV)) return;   // E-Autos: kein Auspuff
    if (kind === 'pop' && flameK(who) < 0.2) return _fx(who, 'puff');               // Serie/schwach: nur ein Rauchwölkchen, keine Funken
    return _fx(who, kind);
  };
}
/** Flammenlänge aus Auspuff-Stufe (Rennen) */
function raceExhLvl(who) { const R = RACE; if (!R) return 1; const e = who === 'p' ? R.cfg.player.engine : R.cfg.opp.engine; return EXH_LVL[(e || {}).exh] != null ? EXH_LVL[e.exh] : 1; }

// ---------- 2b) Begrenzer: Nadel springt, Leistung setzt aus · Nitro zum Halten ----------
{
  const _step = Vehicle.prototype.step;
  Vehicle.prototype.step = function (dt, inp) {
    const c = this.c;
    // Nitro: solange gehalten und Flasche nicht leer (Spieler); Gegner zünden weiter ganz (fireNos)
    if (c.nos && this.nosHold) {
      if (this.nosLeft == null) this.nosLeft = c.nos.dur;
      if (this.launched && this.nosLeft > 0) { this.nosT = Math.max(this.nosT, dt + 0.03); this.nosLeft = Math.max(0, this.nosLeft - dt); this.nosUsed = true; }
    }
    _step.call(this, dt, inp);
    if (this.limiterT > 0 && !c.E.isEV) this.rpm = c.E.red * (0.962 + 0.038 * Math.abs(Math.cos(this.limiterT * 52)));   // Zündung aus/an → Nadel flattert
  };
}
function nosFill(v) { const c = v.c; if (!c.nos) return 0; if (v.nosLeft != null) return clamp(v.nosLeft / c.nos.dur, 0, 1); return v.nosUsed ? clamp(v.nosT / c.nos.dur, 0, 1) : 1; }
/** Zischen beim Öffnen des Nitro-Ventils bzw. beim Spülen an der Linie */
function nosHiss(vol = 0.09, dur = 0.5, purge = false) {
  if (!AUD || (RACE && RACE.muted)) return;
  try {
    const s = AUD.createBufferSource(), f = AUD.createBiquadFilter(), g = AUD.createGain(), now = AUD.currentTime;
    s.buffer = noiseBuffer(); f.type = 'bandpass'; f.Q.value = 0.7;
    f.frequency.setValueAtTime(purge ? 5200 : 3800, now); f.frequency.exponentialRampToValueAtTime(purge ? 2200 : 6000, now + dur);
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + 0.02); g.gain.setValueAtTime(vol * 0.8, now + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    s.connect(f); f.connect(g); g.connect(AUD.destination); s.start(now, Math.random() * 0.4, dur + 0.05);
  } catch (e) { /* egal */ }
}
let _nosPtr = null;
raceNos = function () {
  const R = RACE; if (!R || !R.pc.nos || R.p.fin) return;
  const pv = R.pv;
  if (!pv.launched) {                                                   // an der Linie: Leitung spülen (Show + Geräusch), kostet etwas Füllung
    if (pv.nosLeft == null) pv.nosLeft = R.pc.nos.dur;
    if (pv.nosLeft <= R.pc.nos.dur * 0.5 || (R.purgeT && R.t - R.purgeT < 0.6)) return;
    R.purgeT = R.t; pv.nosLeft -= 0.12; audioStart(); nosHiss(0.1, 0.55, true); nosPurgeFx(R);
    return;
  }
  if (pv.nosHold) return;
  if (pv.nosLeft == null) pv.nosLeft = R.pc.nos.dur;
  if (pv.nosLeft <= 0) { raceMsg('NITRO LEER', '#566c86', 0.8); return; }
  pv.nosHold = true; nosHiss(0.11, 0.35);
  if (!R.nosMsg) { R.nosMsg = true; raceMsg('NITRO!', '#73eff7', 0.9); }
  R.shake = Math.max(R.shake, 2.5);
  const b = $('#rb-nos'); if (b) b.classList.add('on');
};
function raceNosOff() { const R = RACE; if (!R) return; R.pv.nosHold = false; _nosPtr = null; const b = $('#rb-nos'); if (b) b.classList.remove('on'); }
function nosPurgeFx(R) {
  const s = R.sprites && R.sprites.p, v = R.pv; if (!s) return;
  for (let i = 0; i < 9; i++) R.parts.push({ who: 'p', kind: 'puff', v: randi(0, 3), x: v.x - rand(0.2, 0.9), y: -rand(4, 9), vx: rand(1, 6), vy: -rand(18, 42), r: rand(1.2, 2.2), grow: rand(6, 10), life: rand(0.6, 1.1), max: 1.1 });
}
// Maus: halten. Touch: antippen = an, nochmal antippen = aus (der rechte Daumen bleibt auf dem Gas)
let _nosTouch = false;
document.addEventListener('pointerdown', e => {
  if (!(e.target && e.target.closest && e.target.closest('#rb-nos'))) return;
  if (e.pointerType === 'touch' || e.pointerType === 'pen') {
    _nosTouch = true;
    if (RACE && RACE.pv.nosHold) { e.stopImmediatePropagation(); e.preventDefault(); raceNosOff(); return; }
    _nosPtr = null; return;
  }
  _nosTouch = false; _nosPtr = e.pointerId;
}, true);
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, e => { if (_nosPtr != null && e.pointerId === _nosPtr) raceNosOff(); }, true));
// Touch-Nitro geht aus, wenn die Flasche leer ist
{
  const _st = Vehicle.prototype.step;
  Vehicle.prototype.step = function (dt, inp) { _st.call(this, dt, inp); if (this.nosHold && this.nosLeft != null && this.nosLeft <= 0 && RACE && this === RACE.pv) raceNosOff(); };
}
// Während des Rennens keine Einblendungen über dem Bild – sie landen im Postfach (Glocke)
{
  const _t = toast;
  toast = function (html, type, ms) {
    if (RACE && !RACE.resultShown && typeof inboxAdd === 'function') { inboxAdd(html, type, true); return; }
    return _t(html, type, ms);
  };
  const _sr = startRace;
  startRace = function (cfg) { const b = $('#toasts'); if (b) b.innerHTML = ''; return _sr(cfg); };
}
window.addEventListener('keyup', e => { if ((e.key === 'n' || e.key === 'N') && RACE) raceNosOff(); });
window.addEventListener('blur', () => { if (RACE) raceNosOff(); });

// ---------- 3) Geist-Rennen: Zwischenzeiten, Live-Abstand, Hologramm ----------
const GHOST_MARKS = [[18.29, '60 FT'], [100.58, '330 FT'], [201.17, '1/8 MEILE'], [304.8, '1000 FT'], [402.34, '1/4 MEILE']];
/** Zeit (ab Grün), zu der der Geist die Stelle x erreicht hat */
function ghostTimeAt(g, x) {
  const xs = g.xs; if (!xs || !xs.length) return null;
  if (x <= xs[0]) return 0;
  let lo = 0, hi = xs.length - 1;
  if (xs[hi] < x) return g.total != null && x >= xs[hi] - 0.01 ? g.total : null;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] >= x) hi = m; else lo = m; }
  const a = xs[lo], b = xs[hi], f = b > a ? (x - a) / (b - a) : 0;
  return (lo + f) / GHOST_HZ;
}
function ghostMarks(R) { const D = R.D, out = GHOST_MARKS.filter(([m]) => m < D - 1); out.push([D, 'ZIEL']); return out; }
const fmtD = d => (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d).toFixed(3);
{
  const _rec = ghostRecord;
  ghostRecord = function (R) {
    _rec(R);
    const g = R.ghost; if (!g || R.greenT == null || R.t < R.greenT || R.cfg.cruise) return;
    const st = $('#race .rstage'); if (!st) return;
    let gd = $('#gdelta'); if (!gd) { st.insertAdjacentHTML('beforeend', '<div id="gdelta" class="gdelta"></div><div id="gsplit" class="gsplit"></div>'); gd = $('#gdelta'); }
    const pv = R.pv, now = R.t - R.greenT;
    // Zwischenzeiten an den Messpunkten
    R.gSplits = R.gSplits || {};
    if (pv.launched && !R.p.foul) for (const [m, name] of ghostMarks(R)) {
      if (R.gSplits[name] != null || pv.x < m) continue;
      const tg = ghostTimeAt(g, m); if (tg == null) { R.gSplits[name] = NaN; continue; }
      const d = now - tg; R.gSplits[name] = d;
      const sp = $('#gsplit'); if (sp) { sp.innerHTML = `<span>${name}</span><b>${fmtD(d)}</b>`; sp.className = 'gsplit vis ' + (d <= 0 ? 'fast' : 'slow'); void sp.offsetWidth; sp.classList.add('pop'); clearTimeout(sp._t); sp._t = setTimeout(() => sp.classList.remove('vis'), 1700); }
    }
    // Live-Abstand (ca. 10x pro Sekunde)
    if (R.t - (R._gdT || 0) > 0.1) {
      R._gdT = R.t;
      if (pv.launched && !R.p.fin && pv.x > 2) {
        const tg = ghostTimeAt(g, pv.x);
        if (tg != null) { const d = now - tg; gd.innerHTML = `<i>GEIST</i> ${fmtD(d)} s`; gd.className = 'gdelta vis ' + (d <= 0 ? 'fast' : 'slow'); }
      } else if (!pv.launched) { gd.innerHTML = `<i>GEIST</i> Bestzeit ${g.total.toFixed(3)} s`; gd.className = 'gdelta vis'; }
      else if (R.p.fin) gd.classList.remove('vis');
    }
  };
}
// Geist als scharfes, blaues Hologramm (gleiche Auflösung wie die echten Autos)
const _holo = new WeakMap();
function ghostHolo(g, sc) {
  const h = _holo.get(g); if (h && h.sc === sc) return h;
  const s = renderCar(g.design, { angle: 0, brake: false, lights: false, sc });
  const cv = document.createElement('canvas'); cv.width = s.cv.width; cv.height = s.cv.height;
  const c = cv.getContext('2d'); c.drawImage(s.cv, 0, 0);
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(70,190,255,0.5)'; c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = 'rgba(0,10,30,0.35)'; for (let y = 0; y < cv.height; y += 3) c.fillRect(0, y, cv.width, 1);      // Scanlinien
  const out = { cv, s, sc }; _holo.set(g, out); return out;
}
drawGhost = function (ctx, W) {
  const R = RACE, g = R.ghost; if (!g) return;
  const x = ghostX(R), sc = R.q || (SET.gfx !== 'low' ? 3 : 2), H = ghostHolo(g, sc), s = H.s;
  const frontX = W(x), x0 = frontX - (s.ox + s.L), y0 = LANE_NEAR - s.gy;
  if (x0 > RW_ + 10 || x0 + s.W < -10) return;
  ctx.save(); ctx.globalAlpha = 0.42 + Math.sin(R.t * 9) * 0.05; ctx.drawImage(H.cv, x0, y0, s.W, s.H);
  ctx.globalAlpha = 0.25; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(H.cv, x0 + 0.5, y0, s.W, s.H); ctx.restore();
};
/** Ergebnis: Zwischenzeiten gegen den Geist */
function ghostSplitsHTML(R) {
  const g = R.ghost, p = R.p; if (!g || p.foul || p.react == null || !p.et) return '';
  const own = { '60 FT': p.t60, '330 FT': p.t330, '1/8 MEILE': p.t18, '1000 FT': p.t1000, '1/4 MEILE': p.t14, 'ZIEL': p.et };
  const rows = ghostMarks(R).map(([m, name]) => {
    const tp = own[name] != null ? own[name] + p.react : null, tg = ghostTimeAt(g, m);
    if (tp == null || tg == null) return '';
    const d = tp - tg;
    return `<tr><td>${name}</td><td>${tp.toFixed(3)}</td><td>${tg.toFixed(3)}</td><td class="${d <= 0 ? 'good' : 'bad'}">${fmtD(d)}</td></tr>`;
  }).join('');
  return rows ? `<div class="gsplits"><div class="lbl">Gegen deinen Geist (Zeit ab Grün)</div><table><tr><th></th><th>Du</th><th>Geist</th><th>±</th></tr>${rows}</table></div>` : '';
}

// ---------- 4) Wochen-Events: drei Events pro Woche, jeweils mit Rangliste ----------
const WEEKLY_MORE = [
  { id: 'rwd300', name: 'Heckschleuder-Cup', rule: 'Hinterradantrieb, höchstens 300 PS', ok: c => c.drive === 'RWD' && c.ps <= 300, track: 'japan', dist: 'quarter', tod: 'night', body: ['sport', 'z240'], eng: ['i6', 2.6, 'none', 'alu', 5] },
  { id: 'v8', name: 'V8-Nacht', rule: 'Nur V8-Motoren', ok: c => c.E.type === 'v8', track: 'night', dist: 'quarter', tod: 'night', body: ['sport', 'muscle60'], eng: ['v8', 5.0, 'none', 'steel', 5] },
  { id: 'legend', name: 'Legenden-Treffen', rule: 'Nur Legenden (★)', ok: c => !!(c.B && c.B.legend), track: 'sunset', dist: 'half', tod: 'day', body: ['super', 'gt6'], eng: ['v8', 6.2, 'none', 'alu', 6] },
  { id: 'awd', name: 'Allrad-Sprint', rule: 'Nur Allrad', ok: c => c.drive === 'AWD', track: 'harbor', dist: 'eighth', tod: 'night', body: ['sport', 'r34'], eng: ['i6', 2.6, 'twin', 'alu', 6] },
  { id: 'turbo', name: 'Turbo-Tag', rule: 'Nur Turbo-Motoren', ok: c => /turbo|twin|quad/.test(c.E.ind || ''), track: 'tokyo', dist: 'quarter', tod: 'night', body: ['sport', 'supra'], eng: ['i6', 3.0, 'turbo', 'alu', 6] },
  { id: 'heavy', name: 'Schwergewichte', rule: 'Mindestens 1700 kg', ok: c => c.weight >= 1700, track: 'desert', dist: 'quarter', tod: 'day', body: ['suv', 'kasten'], eng: ['v8', 5.5, 'twin', 'steel', 7] },
  { id: 'ps200', name: 'Oldtimer-Sprint', rule: 'Höchstens 200 PS', ok: c => c.ps <= 200, track: 'samui', dist: 'eighth', tod: 'day', body: ['sport', 's911'], eng: ['flat6', 2.4, 'none', 'steel', 5] }
];
const WK_ALL = WEEKLY.concat(WEEKLY_MORE);
const WK_NAMES = ['Kim R.', 'Rico V.', 'Lena M.', 'Taka S.', 'Jonas B.', 'Mira K.', 'Dario F.', 'Yuki T.', 'Sven H.', 'Nadia P.', 'Leo W.', 'Ana C.', 'Max D.', 'Ivo L.', 'Sara N.', 'Tom E.', 'Jin H.', 'Elif Y.', 'Paul Z.', 'Rosa G.', 'Ken O.', 'Lia S.', 'Ben A.', 'Noa F.', 'Emre K.', 'Kai U.', 'Zoe B.', 'Finn R.'];
const WK_CARS = ['GT6', 'Pony GT', 'Brawler', 'Supra-Coupé', 'JDM R', 'Rotary', 'Contessa', 'Kasten G', 'Hot Hatch', 'Le-Mans-GT', 'Klassik-Z', 'DMX', 'Fastback', 'Rallye-Kompakt'];
/** die drei Events dieser Woche (das erste ist das bisherige Wochen-Event) */
function weeklyEvents() {
  const main = weeklyNow(), n = parseInt(main.week.slice(-2), 10) + parseInt(main.week.slice(0, 4), 10) * 53;
  const out = [main]; let k = 0;
  while (out.length < 3 && k < 40) { const W = WK_ALL[(n * 5 + 3 + k * 4) % WK_ALL.length]; k++; if (!out.some(o => o.id === W.id)) out.push(Object.assign({ week: main.week }, W)); }
  return out;
}
const wkSeed = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; };
function wkState(week) { S.wk2 = S.wk2 || {}; const w = S.wk2[week] = S.wk2[week] || { ev: {} }; return w; }
function wkEvState(W) { const w = wkState(W.week), e = w.ev[W.id] = w.ev[W.id] || {}; return e; }
// Gegner pro Event (mit eigenem Motor-Grundtyp) – ersetzt die alte Version mit nur einem Event
weeklyOpp = function (W) {
  const elig = S.models.map(m => raceEntry(m.id)).filter(Boolean).filter(e => W.ok(e.car));
  const key = W.week + '|' + W.id + '|' + S.techs.length + '|' + elig.map(e => e.car.ps + ':' + e.car.weight + ':' + e.car.grip).join(',');
  _wkCache.m = _wkCache.m || new Map();
  if (_wkCache.m.has(key)) return _wkCache.m.get(key);
  const v = weeklyOppRaw(W, elig); _wkCache.m.set(key, v); if (_wkCache.m.size > 12) _wkCache.m.delete(_wkCache.m.keys().next().value); return v;
};
{
  const _raw = weeklyOppRaw;
  weeklyOppRaw = function (W, elig) {
    if (!W.eng) return _raw(W, elig);
    const best = elig.length ? elig.reduce((a, b) => (distTime(b.car, W.dist) < distTime(a.car, W.dist) ? b : a)) : null;
    const target = best ? distTime(best.car, W.dist) * 0.985 : { eighth: 9.5, quarter: 15, half: 24, mile: 38 }[W.dist];
    const d = oppDesign(W.body[0], W.body[1], '#41a6f6', '#f4f4f4', { stripe: 'racing', rim: 'forged', rimColor: '#1a1c2c', tire: 6, tireType: W.track === 'harbor' ? 'sport' : 'radial', ride: -3, spoiler: 'gt', number: 11, numStyle: 'circle' });
    const base = W.eng, T = ENGINE_TYPES[base[0]];
    let lo = T.dmin, hi = T.dmax, e = oppEngine(...base);
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; e = oppEngine(base[0], m, ...base.slice(2)); const t = distTime(computeCar(d, e), W.dist); if (t > target) lo = m; else hi = m; }
    for (let k = 0; k < 20 && !W.ok(computeCar(d, e)); k++) e = Object.assign({}, e, { disp: Math.max(T.dmin, e.disp * 0.92) });
    return { id: 'weekly', name: 'Event-Fahrer Kim', brand: W.name, design: d, engine: e, react: [0.12, 0.2], skill: 0.9, best };
  };
}
/** Basiszeit wird beim ersten Ansehen der Woche festgehalten – die Rangliste bleibt dann die ganze Woche gleich */
function wkBase(W) {
  const st = wkEvState(W); if (st.base) return st.base;
  const elig = S.models.map(m => raceEntry(m.id)).filter(Boolean).filter(e => W.ok(e.car));
  const best = elig.length ? Math.min(...elig.map(e => distTime(e.car, W.dist))) : { eighth: 9.5, quarter: 15, half: 24, mile: 38 }[W.dist];
  st.base = +best.toFixed(3); return st.base;
}
/** Rangliste: 24 KI-Fahrer, Zeiten fest pro Woche und Event */
function wkBoard(W) {
  const base = wkBase(W), rnd = wkSeed(W.week + '|' + W.id), out = [];
  for (let i = 0; i < 24; i++) {
    const f = 0.958 + 0.15 * Math.pow(i / 23, 1.35) + (rnd() - 0.5) * 0.012;
    out.push({ name: WK_NAMES[Math.floor(rnd() * WK_NAMES.length)], car: WK_CARS[Math.floor(rnd() * WK_CARS.length)], t: +(base * f).toFixed(3) });
  }
  const me = wkEvState(W).best;
  if (me) out.push({ name: S.company || 'Du', car: wkEvState(W).car || '', t: me, me: true });
  out.sort((a, b) => a.t - b.t);
  return out;
}
const wkRank = W => { const b = wkBoard(W), i = b.findIndex(r => r.me); return i < 0 ? null : i + 1; };
function wkReward(rank, lvl) {
  if (!rank) return null;
  if (rank === 1) return { m: 60000 + lvl * 6000, g: 40, t: 'Wochensieger' };
  if (rank <= 3) return { m: 30000 + lvl * 3000, g: 20, t: 'Podium' };
  if (rank <= 10) return { m: 12000 + lvl * 1200, g: 8, t: 'Top 10' };
  return { m: 3000 + lvl * 300, g: 0, t: 'Teilnahme' };
}
/** Belohnungen vergangener Wochen auszahlen (einmal) */
function wkPayout() {
  if (!S.wk2) return;
  const cur = weekId();
  for (const [week, w] of Object.entries(S.wk2)) {
    if (week === cur || w.paid) continue;
    w.paid = true;
    let m = 0, g = 0; const lines = [];
    for (const W of WK_ALL) {
      const e = w.ev[W.id]; if (!e || !e.best) continue;
      const rank = wkRank(Object.assign({ week }, W)), r = wkReward(rank, S.level);
      if (r) { m += r.m; g += r.g; lines.push(`${W.name}: Platz ${rank} (${r.t})`); }
    }
    if (m || g) { S.money += m; S.gems = (S.gems || 0) + g; toast(`${ico('date')} <b>Wochen-Rangliste ${week}</b><br>${lines.join('<br>')}<br>+${fmtMoney(m)}${g ? ' · +' + g + ' 💎' : ''}`, 'good', 8000); }
  }
  const keys = Object.keys(S.wk2).sort(); while (keys.length > 6) delete S.wk2[keys.shift()];
}
let WKSEL = 0;
ACTIONS.wkSel = d => { WKSEL = +d.v || 0; rerender(); };
weeklyPanelHTML = function () {
  wkPayout();
  const evs = weeklyEvents(), W = evs[Math.min(WKSEL, evs.length - 1)], st = wkEvState(W), O = weeklyOpp(W);
  const ent = raceEntry(RSEL.modelId), ok = ent && W.ok(ent.car), isMain = W === evs[0], wonMain = !!(S.weekly || {})[W.week];
  const board = wkBoard(W), myI = board.findIndex(r => r.me), rank = myI + 1;
  const tabs = evs.map((E, i) => { const r = wkRank(E); return `<button class="wk-tab ${i === WKSEL ? 'on' : ''}" data-act="wkSel" data-v="${i}"><b>${esc(E.name)}</b><span>${r ? 'Platz ' + r : 'noch nicht gefahren'}</span></button>`; }).join('');
  const row = (r, i) => `<div class="wk-row ${r.me ? 'me' : ''} ${i < 3 ? 'p' + (i + 1) : ''}"><span class="wk-pos">${i + 1}</span><span class="wk-n">${esc(r.name)}${r.car ? ` <small>${esc(r.car)}</small>` : ''}</span><span class="wk-t">${r.t.toFixed(3)} s</span></div>`;
  let rows = board.slice(0, 8).map(row).join('');
  if (myI >= 8) rows += `<div class="wk-gap">···</div>` + row(board[myI], myI);
  const next = myI > 0 ? board[myI - 1] : null, rw = wkReward(rank || 25, S.level);
  const goal = myI < 0 ? `Fahr das Event – deine beste Zeit kommt in die Rangliste.` : myI === 0 ? `Du führst! Halte Platz 1 bis Sonntag.` : `Für Platz ${myI}: ${(board[myI].t - next.t).toFixed(3)} s schneller.`;
  return `<div class="panel weekly wk2"><h3>${ico('date')}Wochen-Events <span class="hint" style="margin:0 0 0 6px;font-weight:normal">${W.week.replace('-W', ' · Woche ')} · noch ${daysLeftInWeek()} Tag(e)</span></h3>
    <div class="wk-tabs">${tabs}</div>
    <div class="flex" style="gap:8px;align-items:flex-start;margin-top:6px"><img src="${carThumbURL(O.design, W.name)}" style="width:118px;image-rendering:pixelated;border-radius:6px;background:linear-gradient(#41a6f6,#a8d8f0 68%,#566c86 68%)">
      <div style="flex:1"><div><span class="tag y">${esc(W.rule)}</span><span class="tag">${esc(TRACKS[W.track].name)} · ${distOf(W.dist).short}${W.tod === 'night' ? ' · Nacht' : ''}</span></div>
      <div class="hint" style="margin:3px 0">${goal}</div>
      <div class="hint" style="margin:0">Belohnung am Wochenende: Platz 1 ${fmtMoney(wkReward(1, S.level).m)} + 40 💎 · Top 3 ${fmtMoney(wkReward(2, S.level).m)} + 20 💎 · Top 10 ${fmtMoney(wkReward(5, S.level).m)} + 8 💎</div>
      ${isMain ? `<div style="margin-top:3px">${wonMain ? '<span class="tag g">✓ Rennen diese Woche gewonnen</span>' : '<span class="tag g">Sieg gegen den Event-Fahrer: +15 💎</span>'}</div>` : ''}</div></div>
    <div class="wk-board">${rows}</div>
    <div class="flex" style="margin-top:6px">${ok ? `<span class="good">Dein Auto passt${st.best ? ` · deine Bestzeit ${st.best.toFixed(3)} s (Platz ${rank}${rw ? ', jetzt: ' + rw.t : ''})` : ''}.</span>` : `<span class="bad">Dein gewähltes Auto passt nicht (${esc(W.rule)}).</span>`}<span class="sp"></span>
      <button class="btn ${ok ? 'green' : 'lock'}" data-act="weeklyGo" data-v="${WKSEL}" data-why="${esc(W.rule)}">${st.best ? 'Nochmal fahren' : 'Event starten'}</button></div></div>`;
};
ACTIONS.weeklyGo = d => {
  const evs = weeklyEvents(), i = Math.min(+((d && d.v) || WKSEL) || 0, evs.length - 1), W = evs[i], ent = raceEntry(RSEL.modelId);
  if (!ent || !W.ok(ent.car)) { toast('Dein Auto passt nicht zur Regel: ' + W.rule, 'bad'); return; }
  wkBase(W);
  const O = weeklyOpp(W), isMain = i === 0, done = isMain ? !!(S.weekly || {})[W.week] : !!wkEvState(W).won;
  startRace({ player: { design: ent.design, engine: ent.engine, name: ent.name, brand: ent.brand }, opp: { design: O.design, engine: O.engine, name: O.name, brand: O.brand, react: O.react, skill: O.skill },
    dist: W.dist, prize: done ? 5000 : (isMain ? 20000 + S.level * 3000 : 12000 + S.level * 2000), xp: done ? 50 : 400, rep: done ? 0 : 3, fee: 0, oppId: 'weekly', track: W.track, tod: W.tod,
    weekly: isMain ? W.week : undefined, wkEv: { week: W.week, id: W.id } });
};
/** nach dem Rennen: Zeit in die Rangliste */
function weeklyResultHTML(R) {
  const k = R.cfg.wkEv, p = R.p; if (!k) return '';
  const W = Object.assign({ week: k.week }, WK_ALL.find(x => x.id === k.id) || {}); if (!W.id) return '';
  const st = wkEvState(W);
  if (playerWins()) st.won = 1;
  if (p.foul || !p.et) return `<div class="hint">Wochen-Rangliste: ungültiger Lauf (Frühstart), keine Zeit.</div>`;
  const before = wkRank(W);
  if (!st.best || p.et < st.best) { st.best = +p.et.toFixed(3); st.car = R.cfg.player.name; }
  const after = wkRank(W);
  const better = before == null || after < before;
  return `<div class="${better ? 'good' : 'hint'}">${ico('date')} Wochen-Rangliste ${esc(W.name)}: ${p.et.toFixed(3)} s → ${better ? `<b>Platz ${after}</b>${before ? ` (vorher ${before})` : ''}` : `Platz bleibt ${after} (Bestzeit ${st.best.toFixed(3)} s)`}</div>`;
}
{
  const _gs = ghostSave;
  ghostSave = function (R) {
    let h = ''; try { h = _gs(R); } catch (e) { h = ''; }
    try { h += ghostSplitsHTML(R) + weeklyResultHTML(R); } catch (e) { /* egal */ }
    return h;
  };
}

// ---------- 5) Getriebe-Abstimmung: jeder Gang + Achsantrieb, Zugkraft-Diagramm, Optimierer ----------
const gtOf = id => (S.gtune || {})[id] || null;
{
  const _ce = computeEngine;
  computeEngine = function (e) {
    const E = _ce(e), gt = e && e.gt;
    if (!gt) return E;
    if (E.isEV) { if (gt.fin) E.final = clamp(+gt.fin, 4, 12); }
    else if (gt.r && gt.r.length === E.gears) { E.ratios = gt.r.map(x => clamp(+x, 0.4, 5.5)); E.final = clamp(+gt.fin || E.final, 2.2, 6.2); }
    return E;
  };
  const _re = raceEntry;
  raceEntry = function (id) {
    const r = _re(id), gt = gtOf(id);
    if (!r || !gt) return r;
    r.engine = Object.assign({}, r.engine, { gt }); const car = computeCar(r.design, r.engine);
    if (r.car && r.car.factory) car.factory = true; r.car = car; return r;
  };
  const _tt = tuneTarget;
  tuneTarget = function (id) { const T = _tt(id), gt = gtOf(id); if (T && gt) T.engine = Object.assign({}, T.engine, { gt }); return T; };
}
let GTD = null;                                   // Entwurf im Editor { id, fin, r }
const GT_COL = ['#ff6a3c', '#ffcd75', '#a7f070', '#38e070', '#73eff7', '#41a6f6', '#b48cff', '#ff7bd5', '#f4f4f4', '#94b0c2'];
function gtUnlocked(T) { return T.engine.type === 'ev' ? S.level >= 6 : ((T.obj.tune || {}).gearbox | 0) >= 1; }
/** Auto mit Entwurfs-Übersetzung (schnell: nur Getriebe tauschen, Fahrleistung neu simulieren) */
function gtCar(base, fin, r) {
  const E = Object.assign({}, base.E, { final: fin, ratios: r ? r.slice() : base.E.ratios });
  const car = Object.assign({}, base, { E });
  Object.assign(car, simulateRun(car)); car.top = topSpeed(car); return car;
}
const gtTime = (car, k) => k === 'eighth' ? car.t18 : k === 'quarter' ? car.t14 : distTimeRaw(car, k);
function gtBase(T) { const e = Object.assign({}, T.engine); delete e.gt; const tt = applyTune(T.design, e, T.obj.tune); return computeCar(tt.d, tt.e); }
function gtDraft(T) {
  if (GTD && GTD.id === TSEL) return GTD;
  const tt = applyTune(T.design, T.engine, T.obj.tune), E = computeCar(tt.d, tt.e).E;
  GTD = { id: TSEL, fin: +E.final.toFixed(2), r: E.ratios.map(x => +x.toFixed(2)) }; return GTD;
}
function gtSave() { const D = GTD; if (!D) return; S.gtune = S.gtune || {}; S.gtune[D.id] = { fin: D.fin, r: D.r.slice() }; }
function gtPanelHTML(T) {
  if (!gtUnlocked(T)) return `<div class="panel gtune"><h3>${ico('wrench')}Getriebe abstimmen</h3><div class="hint">${T.engine.type === 'ev' ? 'Ab Level 6.' : 'Baue zuerst das <b>Sportgetriebe</b> (Stufe 1) ein – dann kannst du jeden Gang und den Achsantrieb selbst einstellen.'}</div></div>`;
  const D = gtDraft(T), base = gtBase(T), cur = gtCar(base, D.fin, T.engine.type === 'ev' ? null : D.r), ev = T.engine.type === 'ev';
  const ser = base;                                             // Werks-Übersetzung zum Vergleich
  const cmp = (l, a, b, f, better) => `<div class="stat"><span>${l}</span><span>${f(a)} → <b>${f(b)}</b></span><span class="${Math.abs(a - b) < 1e-3 ? 'muted' : better(b, a) ? 'good' : 'bad'}">${Math.abs(a - b) < 1e-3 ? '' : better(b, a) ? '▲' : '▼'}</span></div>`;
  const sl = (lbl, inp, i, v, mn, mx, col) => `<div class="gt-sl"><span class="gt-l" ${col ? `style="color:${col}"` : ''}>${lbl}</span><input type="range" data-inp="${inp}" data-i="${i}" min="${mn}" max="${mx}" step="0.01" value="${v}"><span class="gt-v" id="gtv-${inp}-${i}">${(+v).toFixed(2)}</span></div>`;
  return `<div class="panel gtune"><h3>${ico('wrench')}Getriebe abstimmen</h3>
    <canvas id="gtcv" width="320" height="150" class="cv gtcv"></canvas>
    <div class="hint" style="margin:2px 0 6px">Oben: Zugkraft je Gang (farbig) gegen Luftwiderstand (grau) – wo die Linie höher liegt, beschleunigst du. Unten: Drehzahl beim Hochschalten am Begrenzer.</div>
    <div class="opts" style="margin:0 0 6px">
      <button class="btn sm" data-act="gtPre" data-v="short">Kurz (Drag)</button><button class="btn sm" data-act="gtPre" data-v="serie">Werk</button><button class="btn sm" data-act="gtPre" data-v="long">Lang (Topspeed)</button>
      <button class="btn sm yellow" data-act="gtOpt" data-v="eighth">Optimal 1/8</button><button class="btn sm yellow" data-act="gtOpt" data-v="quarter">Optimal 1/4</button><button class="btn sm yellow" data-act="gtOpt" data-v="half">Optimal 1/2</button></div>
    ${sl('Achse', 'gtF', 0, D.fin, ev ? 4 : 2.2, ev ? 12 : 6.2)}
    ${ev ? '' : D.r.map((r, i) => sl(i + 1 + '. Gang', 'gtR', i, r, 0.45, 5.2, GT_COL[i % GT_COL.length])).join('')}
    <div class="lbl">Werk → deine Abstimmung</div>
    ${cmp('0–100 km/h', ser.t100, cur.t100, v => v.toFixed(2) + ' s', (a, b) => a < b)}
    ${cmp('1/8 Meile', ser.t18, cur.t18, v => v.toFixed(2) + ' s', (a, b) => a < b)}
    ${cmp('1/4 Meile', ser.t14, cur.t14, v => v.toFixed(2) + ' s', (a, b) => a < b)}
    ${cmp('Vmax', ser.top, cur.top, v => v + ' km/h', (a, b) => a > b)}
    <div class="hint">Änderungen gelten sofort fürs Rennen (nur für dieses Auto). Zu kurz = schnell am Begrenzer, zu lang = träge.</div></div>`;
}
function drawGearChart() {
  const cv = $('#gtcv'); if (!cv) return;
  const T = tuneTarget(TSEL); if (!T || !GTD) return;
  const base = gtBase(T), E0 = base.E, ev = E0.isEV, fin = GTD.fin, rs = ev ? E0.ratios : GTD.r;
  const ctx = hdCtx(cv, 3), W = 320, H = 150; ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = '#0a0c16'; ctx.fillRect(0, 0, W, H);
  const red = E0.red, idle = E0.isEV ? 0 : E0.idle, toKmh = (rpm, r) => rpm / (r * fin) * Math.PI / 30 * RW * 3.6;
  const vmax = Math.max(60, toKmh(red, rs[rs.length - 1]) * 1.05);
  const Ff = (rpm, r) => E0.torque(Math.max(rpm, idle || 1)) * r * fin * 0.88 / RW;
  let fmax = 0; rs.forEach(r => { for (let u = 0.1; u <= 1; u += 0.05) fmax = Math.max(fmax, Ff(u * red, r)); });
  const top = 8, fh = 86, bot = 104, rh = 38, X = k => 22 + k / vmax * (W - 30);
  // Raster
  ctx.strokeStyle = 'rgba(148,176,194,0.12)'; ctx.lineWidth = 0.5;
  for (let k = 0; k <= vmax; k += 50) { ctx.beginPath(); ctx.moveTo(X(k), top); ctx.lineTo(X(k), bot + rh); ctx.stroke(); ctx.fillStyle = '#566c86'; ctx.font = '5px system-ui'; ctx.fillText(k, X(k) - 4, H - 1); }
  ctx.fillStyle = '#94b0c2'; ctx.font = 'bold 5.5px system-ui'; ctx.fillText('ZUGKRAFT', 22, top + 5); ctx.fillText('DREHZAHL', 22, bot + 5); ctx.fillText('km/h', W - 18, H - 1);
  // Luftwiderstand + Rollwiderstand
  ctx.strokeStyle = 'rgba(200,204,212,0.55)'; ctx.setLineDash([2, 2]); ctx.beginPath();
  for (let k = 0; k <= vmax; k += 2) { const v = k / 3.6, f = 0.5 * 1.2 * base.cd * base.area * v * v * AERO_K + 0.013 * base.mass * 9.81, y = top + fh - f / fmax * fh; if (y < top) break; k ? ctx.lineTo(X(k), y) : ctx.moveTo(X(k), y); }
  ctx.stroke(); ctx.setLineDash([]);
  // Zugkraft je Gang
  rs.forEach((r, i) => {
    ctx.strokeStyle = GT_COL[i % GT_COL.length]; ctx.lineWidth = 1.2; ctx.beginPath();
    for (let u = (idle / red) || 0.02; u <= 1.0001; u += 0.02) { const x = X(toKmh(u * red, r)), y = top + fh - Ff(u * red, r) / fmax * fh; u <= ((idle / red) || 0.02) + 1e-6 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
  });
  // Drehzahl-Säge: hochschalten am Begrenzer
  ctx.strokeStyle = 'rgba(255,75,85,0.4)'; ctx.beginPath(); ctx.moveTo(X(0), bot + 6); ctx.lineTo(X(vmax), bot + 6); ctx.stroke();
  let rpm0 = ev ? 0 : idle;
  rs.forEach((r, i) => {
    const k0 = toKmh(rpm0, r), k1 = toKmh(red, r), y = rp => bot + 6 + (1 - rp / red) * (rh - 8);
    ctx.strokeStyle = GT_COL[i % GT_COL.length]; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X(k0), y(rpm0)); ctx.lineTo(X(k1), y(red)); ctx.stroke();
    if (i < rs.length - 1) { const nr = red * rs[i + 1] / r; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(X(k1), y(red)); ctx.lineTo(X(k1), y(nr)); ctx.stroke(); rpm0 = nr; }
    ctx.fillStyle = GT_COL[i % GT_COL.length]; ctx.font = 'bold 5px system-ui'; ctx.fillText(String(i + 1), X(k1) - 2, y(red) - 1.5);
  });
}
INPUTS.gtF = (el, type) => { if (!GTD) return; GTD.fin = +el.value; const l = $('#gtv-gtF-0'); if (l) l.textContent = GTD.fin.toFixed(2); drawGearChart(); if (type === 'change') { gtSave(); rerender(); } };
INPUTS.gtR = (el, type) => {
  if (!GTD) return; const i = +el.dataset.i; GTD.r[i] = +el.value;
  for (let j = i + 1; j < GTD.r.length; j++) GTD.r[j] = Math.min(GTD.r[j], +(GTD.r[j - 1] - 0.05).toFixed(2));     // Gänge bleiben absteigend
  for (let j = i - 1; j >= 0; j--) GTD.r[j] = Math.max(GTD.r[j], +(GTD.r[j + 1] + 0.05).toFixed(2));
  GTD.r.forEach((v, j) => { const l = $('#gtv-gtR-' + j); if (l) l.textContent = v.toFixed(2); const s = $(`[data-inp="gtR"][data-i="${j}"]`); if (s && j !== i) s.value = v; });
  drawGearChart(); if (type === 'change') { gtSave(); rerender(); }
};
ACTIONS.gtPre = d => {
  const T = tuneTarget(TSEL); if (!T) return;
  const base = gtBase(T), E = base.E, n = E.ratios.length;
  if (d.v === 'serie') { if (S.gtune) delete S.gtune[TSEL]; GTD = null; rerender(); toast('Werks-Übersetzung wieder drin.', 'good'); return; }
  const k = d.v === 'short' ? 1.14 : 0.86, sp = d.v === 'short' ? 0.92 : 1.06;
  GTD = { id: TSEL, fin: +clamp(E.final * k, E.isEV ? 4 : 2.2, E.isEV ? 12 : 6.2).toFixed(2), r: E.ratios.map((r, i) => +(r * Math.pow(sp, i / Math.max(1, n - 1))).toFixed(2)) };
  gtSave(); rerender();
};
ACTIONS.gtOpt = d => {
  const T = tuneTarget(TSEL); if (!T) return;
  toast('Rechne die beste Übersetzung aus …', 'good', 1500);
  setTimeout(() => {
    const base = gtBase(T), E = base.E, n = E.ratios.length, k = d.v, ev = E.isEV;
    const gn0 = E.ratios[n - 1];
    const make = (g1, gn) => ev ? E.ratios : Array.from({ length: n }, (_, i) => +(g1 * Math.pow(gn / g1, i / Math.max(1, n - 1))).toFixed(3));
    let best = null;
    const tryIt = (fin, g1, gn) => { const r = make(g1, gn), c = gtCar(base, fin, r), t = gtTime(c, k); if (!best || t < best.t) best = { t, fin, g1, gn }; };
    const fins = []; for (let f = ev ? 4 : 2.4; f <= (ev ? 12 : 6); f += ev ? 0.5 : 0.2) fins.push(+f.toFixed(2));
    const g1s = ev ? [1] : [2.2, 2.6, 3.0, 3.4, 3.8, 4.3], gns = ev ? [1] : [gn0 * 0.85, gn0, gn0 * 1.15];
    for (const f of fins) for (const g1 of g1s) for (const gn of gns) tryIt(f, g1, gn);
    const b0 = best; for (let df = -0.15; df <= 0.151; df += 0.05) for (const dg of ev ? [0] : [-0.2, 0, 0.2]) tryIt(+(b0.fin + df).toFixed(2), b0.g1 + dg, b0.gn);
    GTD = { id: TSEL, fin: +best.fin.toFixed(2), r: ev ? E.ratios.slice() : make(best.g1, best.gn).map(x => +x.toFixed(2)) };
    gtSave(); rerender();
    const was = gtTime(base, k);
    toast(`${ico('wrench')} Optimal für ${distOf(k).short}: ${best.t.toFixed(3)} s (Werk ${was.toFixed(3)} s)`, 'good', 4500);
  }, 30);
};
{
  const R0 = TABS.tuning.render, tick0 = TABS.tuning.tick;
  TABS.tuning.render = function (el) {
    R0.call(this, el);
    const T = tuneTarget(TSEL); if (!T) return;
    if (GTD && GTD.id !== TSEL) GTD = null;
    const cols = el.querySelectorAll('.row > .col'); const right = cols[cols.length - 1];
    if (right) right.insertAdjacentHTML('beforeend', gtPanelHTML(T));
    drawGearChart();
  };
  TABS.tuning.tick = function (dt, t) { tick0.call(this, dt, t); };
}

// ---------- Styles ----------
(() => {
  const st = document.createElement('style');
  st.textContent = `
  #race .gdelta{position:absolute;left:50%;top:3.5%;transform:translateX(-50%);z-index:3;pointer-events:none;opacity:0;transition:opacity .25s;
    font:800 clamp(10px,1.6vw,15px)/1 system-ui,-apple-system,'Segoe UI',sans-serif;color:#e8f6ff;padding:5px 12px;border-radius:999px;
    background:rgba(10,20,40,.62);border:1px solid rgba(115,239,247,.45);box-shadow:0 2px 10px rgba(0,0,0,.35);backdrop-filter:blur(3px);white-space:nowrap;font-variant-numeric:tabular-nums}
  #race .gdelta i{font-style:normal;font-size:.7em;letter-spacing:1.5px;color:#73eff7;margin-right:6px}
  #race .gdelta.vis{opacity:1} #race .gdelta.fast{color:#a7f070;border-color:rgba(167,240,112,.6)} #race .gdelta.slow{color:#ff8a8a;border-color:rgba(255,120,120,.55)}
  #race .gsplit{position:absolute;left:50%;top:13%;transform:translateX(-50%);z-index:3;pointer-events:none;opacity:0;display:flex;gap:10px;align-items:baseline;
    font:800 clamp(12px,2.2vw,22px)/1 system-ui,-apple-system,'Segoe UI',sans-serif;padding:7px 16px;border-radius:10px;background:rgba(8,12,24,.72);white-space:nowrap;font-variant-numeric:tabular-nums;transition:opacity .35s}
  #race .gsplit span{font-size:.55em;letter-spacing:2px;color:#94b0c2} #race .gsplit.vis{opacity:1}
  #race .gsplit.fast b{color:#a7f070;text-shadow:0 0 12px rgba(167,240,112,.6)} #race .gsplit.slow b{color:#ff6a6a;text-shadow:0 0 12px rgba(255,90,90,.55)}
  #race .gsplit.pop{animation:gsPop .35s cubic-bezier(.2,1.6,.4,1)} @keyframes gsPop{0%{transform:translateX(-50%) scale(.6)}100%{transform:translateX(-50%) scale(1)}}
  .gsplits table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;margin:2px 0 6px} .gsplits td,.gsplits th{padding:2px 6px;text-align:right;font-size:12px}
  .gsplits td:first-child{text-align:left;color:var(--muted,#94b0c2)} .gsplits th{color:#94b0c2;font-weight:600}
  #race .rctl .rbtn.nos::after{content:'';position:absolute;left:14%;right:14%;bottom:9%;height:4px;border-radius:3px;
    background:linear-gradient(90deg,#9ff6ff 0,#41a6f6 var(--nf,100%),rgba(255,255,255,.14) var(--nf,100%));box-shadow:0 0 6px rgba(115,239,247,.5)}
  #race .rctl .rbtn.nos.empty{filter:grayscale(.9) brightness(.7)}
  .wk2 .wk-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
  .wk2 .wk-tab{flex:1 1 140px;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:7px 10px;border-radius:10px;cursor:pointer;
    background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);color:inherit;font:inherit;text-align:left}
  .wk2 .wk-tab span{font-size:11px;opacity:.7} .wk2 .wk-tab.on{background:rgba(255,205,117,.14);border-color:var(--yellow,#ffcd75)}
  .wk2 .wk-board{margin-top:6px;border-radius:10px;overflow:hidden;border:1px solid rgba(255,255,255,.08)}
  .wk2 .wk-row{display:flex;gap:8px;align-items:center;padding:4px 10px;font-size:13px;font-variant-numeric:tabular-nums}
  .wk2 .wk-row:nth-child(odd){background:rgba(255,255,255,.03)} .wk2 .wk-row.me{background:rgba(115,239,247,.16);font-weight:800}
  .wk2 .wk-pos{width:22px;text-align:right;opacity:.75} .wk2 .wk-n{flex:1} .wk2 .wk-n small{opacity:.55;font-weight:400;margin-left:4px} .wk2 .wk-t{font-weight:700}
  .wk2 .wk-row.p1 .wk-pos{color:#ffd54a;opacity:1} .wk2 .wk-row.p2 .wk-pos{color:#d8dce4;opacity:1} .wk2 .wk-row.p3 .wk-pos{color:#e0a070;opacity:1}
  .wk2 .wk-gap{text-align:center;opacity:.5;font-size:11px;line-height:1}
  .gtune .gtcv{display:block;width:100%;max-width:560px;height:auto;margin:0 auto;border-radius:8px}
  @media (orientation:landscape) and (max-height:520px){ .gtune .gtcv{max-width:400px} }
  .gtune .gt-sl{display:flex;align-items:center;gap:8px;margin:3px 0} .gtune .gt-sl input{flex:1;accent-color:#ffcd75}
  .gtune .gt-l{width:62px;font-size:12px;font-weight:700} .gtune .gt-v{width:38px;text-align:right;font-variant-numeric:tabular-nums;font-size:12px}`;
  document.head.appendChild(st);
})();

// ---------- 7) Prüfstand zum Selbst-Gasgeben: Gaspedal unten rechts, Kurve zeichnet sich beim Hochdrehen ----------
let MD = null;                                     // { key, car, eng, rpm, thr, held, used, V, tq[], pw[], peakPS, peakNM, lim }
const MD_N = 104;
function mdKey() { const T = tuneTarget(TSEL); if (!T) return ''; return TSEL + '|' + JSON.stringify(T.obj.tune || {}) + '|' + JSON.stringify(gtOf(TSEL) || 0); }
function mdStopSound() { if (MD && MD.V) { const V = MD.V; MD.V = null; try { V.out.gain.setTargetAtTime(0, AUD.currentTime, 0.1); setTimeout(() => V.nodes.forEach(n => { try { n.stop(); } catch (e) { /* egal */ } }), 400); } catch (e) { /* egal */ } } }
function mdEnsure() {
  const key = mdKey(); if (!key) return null;
  if (MD && MD.key === key) return MD;
  mdStopSound();
  const T = tuneTarget(TSEL), tt = applyTune(T.design, T.engine, T.obj.tune), car = computeCar(tt.d, tt.e);
  MD = { key, car, eng: tt.e, design: tt.d, rpm: car.E.isEV ? 0 : car.E.idle, thr: 0, held: false, used: false, V: null, tq: new Float32Array(MD_N), pw: new Float32Array(MD_N), peakPS: 0, peakNM: 0, lim: 0 };
  return MD;
}
function mdPress(on) {
  const M = mdEnsure(); if (!M) return;
  M.held = on;
  if (on) {
    M.used = true; DYNO = null;                                       // automatischen Lauf beenden, jetzt fährst du
    if (!M.V && SFX.on) { try { AUD = AUD || new (window.AudioContext || window.webkitAudioContext)(); if (AUD.state === 'suspended') AUD.resume(); M.V = makeVoice(M.car.E, M.eng, 0.085, 0); if (M.V && typeof engineGrit === 'function') engineGrit(M.V); } catch (e) { M.V = null; } }
  }
  const b = $('#dynogas'); if (b) b.classList.toggle('on', on);
}
function mdStep(dt) {
  const M = MD; if (!M || !M.used) return;
  const E = M.car.E, idle = E.isEV ? 0 : E.idle;
  M.thr += ((M.held ? 1 : 0) - M.thr) * clamp(dt * (M.held ? 14 : 20), 0, 1);
  const target = idle + M.thr * (E.red - idle);
  M.rpm = lerp(M.rpm, target, clamp(dt * (target > M.rpm ? (E.isEV ? 2.2 : 1.6) : 2.4), 0, 1));     // unter Last auf den Rollen etwas träger als im Leerlauf
  if (!E.isEV && M.rpm < idle) M.rpm = idle + Math.random() * 15;
  M.lim = 0;
  if (M.held && M.rpm >= E.red * 0.985) { M.lim = 1; M.rpm = E.red * (0.962 + 0.038 * Math.abs(Math.cos(performance.now() / 1000 * 52))); }
  // Messung: nur unter Last (Gas ≥ 90 %) zählt für die Kurve
  if (M.held && M.thr > 0.4 && M.rpm > (E.isEV ? 200 : idle * 1.05)) {
    const i = clamp(Math.round(M.rpm / E.red * (MD_N - 1)), 0, MD_N - 1), tq = E.torque(M.rpm), ps = tq * M.rpm * Math.PI / 30 / 735.5;
    M.tq[i] = Math.max(M.tq[i], tq); M.pw[i] = Math.max(M.pw[i], ps); M.peakPS = Math.max(M.peakPS, ps); M.peakNM = Math.max(M.peakNM, tq);
    if (M.rpm > E.red * 0.95 && !M.marked) { M.marked = true; const T = tuneTarget(TSEL); if (T) { T.obj.dyno = M.car.ps; if (T.engine) dynoMark(engKey(T.engine)); dynoMark(engKey(M.eng)); if (M.car.engKey) dynoMark(M.car.engKey); } }
  }
  if (M.V && AUD) voiceUpdate(M.V, { c: { E }, rpm: M.rpm, limiterT: M.lim ? 0.05 : 0, launched: true }, M.held ? Math.max(0.15, M.thr) : 0.05, !SFX.on || curTab !== 'tuning', AUD.currentTime);
}
function drawDynoManual(ctx, T, t) {
  const M = MD, W = 320, E = M.car.E, u = M.rpm / E.red, active = M.thr > 0.1;
  ctx.drawImage(dynoBackground(), 0, 0);
  const name = (S.company + ' TUNING').toUpperCase().slice(0, 26), on = !(Math.sin(t * 13) > 0.93);
  ctx.save(); ctx.globalAlpha = on ? 0.35 : 0.1; ctx.fillStyle = '#ff4bd0'; ctx.fillRect(W / 2 - textW(name, 2) / 2 - 6, 6, textW(name, 2) + 12, 16); ctx.restore();
  cxText(ctx, name, W / 2, 9, on ? '#ffd0f4' : '#8a4a7a', 2, 'c');
  M.ang = (M.ang || 0) + (M.rpm / E.red) * 0.9;
  const s = renderCar(M.design, { angle: M.ang % (Math.PI * 2), lights: true, exh: M.eng.exh, brand: S.company });
  const shake = Math.round((Math.random() - 0.5) * 2 * u * (active ? 1 : 0.3));
  const K = 1.5, x0 = Math.round(200 - s.W * K / 2), y0 = Math.round(128 - s.gy * K) + shake;
  ctx.fillStyle = '#22263a'; ctx.fillRect(x0 + s.ox * K - 12, 126, s.L * K + 24, 8); ctx.fillStyle = '#ffcd75'; for (let x = x0 + s.ox * K - 12; x < x0 + (s.ox + s.L) * K + 12; x += 8) ctx.fillRect(x, 126, 4, 1);
  for (const w of s.wheels) for (const dx of [-4, 4]) { ctxDisc(ctx, x0 + w.x * K + dx, 130, 3, '#5a5e68'); ctx.fillStyle = '#c8ccd4'; ctx.fillRect(x0 + w.x * K + dx - 1, 129, 1, 1); }
  ctx.drawImage(s.cv, x0, y0, s.W * K, s.H * K);
  // Flammen am Begrenzer bzw. beim Gaswegnehmen (nur starke Autos mit offenem Auspuff)
  const ex = x0 + s.exhaust.x * K, ey = y0 + s.exhaust.y * K, X = EXH_LVL[M.eng.exh] != null ? EXH_LVL[M.eng.exh] : 1, pw = M.car.ps / (M.car.weight / 1000);
  const fk = E.isEV || !X ? 0 : clamp([0, 0.45, 0.8, 1][X] * clamp((pw - 140) / 260, 0, 1) + (E.lag ? 0.15 : 0), 0, 1);
  if (fk > 0 && ((M.lim && Math.random() < 0.3 * fk) || (!M.held && M.rpm > E.red * 0.6 && Math.random() < 0.12 * fk))) drawExhaustFlame(ctx, ex, ey, (3 + 4 * fk * Math.random()) * K, 'fire');
  // Ventilator
  const fx = Math.min(W - 14, x0 + (s.ox + s.L) * K + 18), fy = 104;
  ctxDisc(ctx, fx, fy, 13, '#14151c'); ctxDisc(ctx, fx, fy, 11, '#2a2b33');
  const fa = t * (2 + 23 * u);
  for (let i = 0; i < 5; i++) for (let r = 2; r < 10; r += 0.5) { const a = fa + i * 1.2566 + r * 0.08; ctx.fillStyle = '#5a5e68'; ctx.fillRect(Math.round(fx + Math.cos(a) * r), Math.round(fy + Math.sin(a) * r), 1, 1); }
  ctx.fillStyle = '#3a3e48'; ctx.fillRect(fx - 2, fy + 12, 4, 10);
  // Monitor: gemessene Kurve (nur was du wirklich gefahren bist) + Drehzahl-Zeiger
  const mx = 8, my = 34, mw = 104, mh = 58;
  ctx.fillStyle = '#0d0f1a'; ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4); ctx.fillStyle = '#05060c'; ctx.fillRect(mx, my, mw, mh);
  for (let x = 0; x < mw; x += 13) { ctx.fillStyle = '#14182a'; ctx.fillRect(mx + x, my, 1, mh); }
  const pMax = Math.max(1, M.car.ps * 1.02), tMax = Math.max(1, M.car.nm * 1.02);
  for (let i = 0; i < MD_N; i++) {
    if (M.tq[i]) { ctx.fillStyle = '#ef7d57'; ctx.fillRect(mx + i, Math.round(my + mh - 4 - M.tq[i] / tMax * (mh - 14)), 1, 2); }
    if (M.pw[i]) { ctx.fillStyle = '#ffcd75'; ctx.fillRect(mx + i, Math.round(my + mh - 4 - M.pw[i] / pMax * (mh - 14)), 1, 2); }
  }
  const px = mx + Math.round(clamp(u, 0, 1) * (mw - 1)); ctx.fillStyle = M.lim ? '#ff4b55' : '#73eff7'; ctx.fillRect(px, my, 1, mh);
  const psNow = Math.round(E.torque(Math.max(1, M.rpm)) * M.rpm * Math.PI / 30 / 735.5 * M.thr);
  cxText(ctx, psNow + ' PS', mx + mw - 3, my + 3, '#a7f070', 1, 'r');
  cxText(ctx, Math.round(M.rpm / 10) * 10 + ' U/MIN', mx + 3, my + 3, M.lim ? '#ff4b55' : '#73eff7');
  cxText(ctx, 'NM', mx + 3, my + mh - 9, '#ef7d57'); cxText(ctx, 'PS', mx + 17, my + mh - 9, '#ffcd75');
  // Spitzenwerte
  if (M.peakPS > 0) {
    cxText(ctx, Math.round(M.peakPS) + ' PS', W / 2 + 4, 40, '#ffcd75', 3, 'c', '#000');
    cxText(ctx, Math.round(M.peakNM) + ' NM', W / 2 + 4, 62, '#ef7d57', 2, 'c', '#000');
    if (M.marked) cxText(ctx, 'GEMESSEN BIS ZUM BEGRENZER', W / 2 + 4, 78, '#a7f070', 1, 'c', '#000');
  } else cxText(ctx, 'GAS GEBEN!', W / 2 + 4, 44, '#ffcd75', 2, 'c', '#000');
  if (M.lim) { ctx.fillStyle = 'rgba(255,60,60,' + (0.06 + Math.random() * 0.08).toFixed(2) + ')'; ctx.fillRect(0, 0, W, 150); }
}
{
  const _dd = drawDyno;
  drawDyno = function (ctx, T, t) {
    const autoRun = DYNO && performance.now() - DYNO.t0 < 4300;
    if (!autoRun && MD && MD.used && MD.key === mdKey()) return drawDynoManual(ctx, T, t);
    return _dd(ctx, T, t);
  };
  const _tdy = ACTIONS.tdyno;
  ACTIONS.tdyno = d => { if (MD) { MD.used = false; MD.held = false; mdStopSound(); } _tdy(d); };
  const R0 = TABS.tuning.render, tick0 = TABS.tuning.tick;
  TABS.tuning.render = function (el) {
    R0.call(this, el);
    const cv = $('#dynocv'); if (!cv) return;
    const box = cv.parentElement; box.style.position = 'relative';
    box.insertAdjacentHTML('beforeend', `<button class="dpedal" id="dynogas" aria-label="Gas" title="Gas (halten) – Leertaste"><span>GAS</span></button>`);
    const b = $('#dynogas'); b.style.setProperty('--ped', `url(${pedalURL('gas')})`);
    const on = e => { e.preventDefault(); mdPress(true); }, off = e => { e.preventDefault(); mdPress(false); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
    if (MD && MD.held) b.classList.add('on');
  };
  let last = performance.now();
  TABS.tuning.tick = function (dt, t) { const n = performance.now(), d = clamp((n - last) / 1000, 0, 0.05); last = n; mdStep(d); tick0.call(this, dt, t); };
  // Tab verlassen → Motor aus
  setInterval(() => { if (MD && MD.V && (curTab !== 'tuning' || RACE)) { MD.held = false; mdStopSound(); } }, 300);
  window.addEventListener('keydown', e => { if (e.key === ' ' && curTab === 'tuning' && !RACE && !/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) { e.preventDefault(); if (!e.repeat) mdPress(true); } });
  window.addEventListener('keyup', e => { if (e.key === ' ' && curTab === 'tuning' && MD && MD.held) { e.preventDefault(); mdPress(false); } });
}
(() => {
  const st = document.createElement('style');
  st.textContent = `.dpedal{position:absolute;right:1.5%;bottom:4%;width:9%;height:50%;min-width:44px;border:0;cursor:pointer;touch-action:none;background:var(--ped) center bottom/contain no-repeat;
    filter:drop-shadow(0 6px 8px rgba(0,0,0,.55));transition:transform .06s,filter .06s;-webkit-tap-highlight-color:transparent;padding:0}
  .dpedal span{position:absolute;left:50%;bottom:4%;transform:translateX(-50%);font:800 10px/1 system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:1px;color:#fff;background:rgba(8,10,16,.72);border-radius:8px;padding:3px 6px;pointer-events:none}
  .dpedal.on{transform:perspective(320px) rotateX(26deg) scaleY(.94);filter:brightness(.82) drop-shadow(0 3px 4px rgba(0,0,0,.6))}`;
  document.head.appendChild(st);
})();

// ---------- 8) Motor-Prüfstand (nach dem Entwickeln) ebenfalls selbst fahren: Gas halten bis zum Begrenzer ----------
ACTIONS.dynoRun = d => {
  const e = d.v === 'draft' ? S.engDraft : S.engines.find(x => x.id === d.v); if (!e) return;
  const c = computeEngine(e), cost = dynoCost(c), key = engKey(e);
  if (S.money < cost) { toast('Zu wenig Geld für den Prüfstand.', 'bad'); return; }
  S.money -= cost; updateTopbar(true);
  openModal(`<h2 class="title">${ico('dyno', 'big')} Prüfstand – ${esc(e.name)}</h2>
    <div class="panel dark" style="padding:6px;position:relative"><canvas id="dyncv" width="320" height="150" class="cv"></canvas>
      <button class="dpedal" id="dyngas" aria-label="Gas" title="Gas (halten) – Leertaste"><span>GAS</span></button></div>
    <div class="flex"><span class="hint" id="dynmsg" style="margin:0">Halte das <b>Gaspedal</b> (oder die Leertaste) und dreh den Motor bis zum Begrenzer – loslassen geht jederzeit.</span><span class="sp"></span><button class="btn gray" data-act="close" id="dynclose" disabled>Weiter</button></div>`);
  $('#modal').dataset.onclose = 'dynoStop';
  DYN = { e, c, key, t0: performance.now(), last: performance.now(), raf: 0, done: false, V: null, rpm: 0, thr: 0, held: false, tq: new Float32Array(MD_N), pw: new Float32Array(MD_N), peakPS: 0, peakNM: 0, lim: 0, ang: 0 };
  try { AUD = AUD || new (window.AudioContext || window.webkitAudioContext)(); if (AUD.state === 'suspended') AUD.resume(); DYN.V = makeVoice(c, e, 0.08, 0); if (DYN.V && typeof engineGrit === 'function') engineGrit(DYN.V); } catch (er) { DYN.V = null; }
  const b = $('#dyngas'); b.style.setProperty('--ped', `url(${pedalURL('gas')})`);
  const on = ev => { ev.preventDefault(); if (DYN) { DYN.held = true; b.classList.add('on'); } }, off = ev => { ev.preventDefault(); if (DYN) { DYN.held = false; b.classList.remove('on'); } };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  b.addEventListener('contextmenu', ev => ev.preventDefault());
  DYN.raf = requestAnimationFrame(dynoLoopManual);
};
window.addEventListener('keydown', e => { if (e.key === ' ' && DYN && DYN.rpm != null && $('#dyngas')) { e.preventDefault(); DYN.held = true; $('#dyngas').classList.add('on'); } });
window.addEventListener('keyup', e => { if (e.key === ' ' && DYN && $('#dyngas')) { e.preventDefault(); DYN.held = false; $('#dyngas').classList.remove('on'); } });
function dynoLoopManual() {
  const D = DYN; if (!D) return;
  D.raf = requestAnimationFrame(dynoLoopManual);
  const now = performance.now(), dt = clamp((now - D.last) / 1000, 0, 0.05); D.last = now;
  const t = (now - D.t0) / 1000, c = D.c, idle = c.isEV ? 0 : c.idle, crank = c.isEV ? 0 : 0.7;
  if (t < crank) { D.rpm = 180 + Math.sin(t * 70) * 60; }
  else {
    if (!D.started) { D.started = true; D.rpm = idle * 1.6; }
    D.thr += ((D.held ? 1 : 0) - D.thr) * clamp(dt * (D.held ? 14 : 20), 0, 1);
    const target = idle + D.thr * (c.red - idle);
    D.rpm = lerp(D.rpm, target, clamp(dt * (target > D.rpm ? (c.isEV ? 2.4 : 1.9) : 2.4), 0, 1));
    if (!c.isEV && D.rpm < idle) D.rpm = idle + Math.random() * 15;
    D.lim = 0;
    if (D.held && D.rpm >= c.red * 0.985) { D.lim = 1; D.rpm = c.red * (0.962 + 0.038 * Math.abs(Math.cos(t * 52))); }
    if (D.held && D.thr > 0.4 && D.rpm > (c.isEV ? 200 : idle * 1.05)) {
      const i = clamp(Math.round(D.rpm / c.red * (MD_N - 1)), 0, MD_N - 1), tq = c.torque(D.rpm), ps = tq * D.rpm * Math.PI / 30 / 735.5;
      D.tq[i] = Math.max(D.tq[i], tq); D.pw[i] = Math.max(D.pw[i], ps); D.peakPS = Math.max(D.peakPS, ps); D.peakNM = Math.max(D.peakNM, tq);
    }
    if (!D.done && D.thr > 0.9 && D.rpm >= c.red * 0.95) {
      D.done = true; dynoMark(D.key); sfx('goal');
      const m = $('#dynmsg'); if (m) m.innerHTML = `<b style="font-size:18px">${c.ps} PS</b> bei ${fmtNum(Math.round(c.red * (c.peakU || 0.85) / 100) * 100)} U/min · <b style="font-size:18px">${c.nm} Nm</b> – gemessen! Du kannst weiter Gas geben.`;
      const b = $('#dynclose'); if (b) { b.disabled = false; b.className = 'btn green'; }
    }
  }
  if (D.V && AUD) voiceUpdate(D.V, { c: { E: c }, rpm: Math.max(0, D.rpm), limiterT: D.lim ? 0.05 : 0, launched: true }, t < crank ? 0.4 : D.held ? Math.max(0.15, D.thr) : 0.05, !SFX.on, AUD.currentTime);
  // Bild
  const cv = $('#dyncv'); if (!cv) return;
  const ctx = hdCtx(cv), W = 320, H = 150, u = clamp(D.rpm / c.red, 0, 1);
  ctx.fillStyle = '#0d0f1a'; ctx.fillRect(0, 0, W, H);
  for (let x = 30; x < W - 10; x += 26) { ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x, 10, 1, H - 40); }
  for (let y = 10; y < H - 30; y += 20) { ctx.fillStyle = '#1a1c2c'; ctx.fillRect(30, y, W - 40, 1); }
  D.ang += dt * (2 + u * 40);
  ctx.fillStyle = '#22263a'; ctx.fillRect(0, H - 26, W, 26);
  for (const rx of [70, 230]) { ctxDisc(ctx, rx, H - 14, 9, '#3a3e48'); for (let k = 0; k < 6; k++) { const a = D.ang + k * Math.PI / 3; ctx.fillStyle = '#8a8e98'; ctx.fillRect(rx + Math.cos(a) * 6 - 0.5, H - 14 + Math.sin(a) * 6 - 0.5, 1.5, 1.5); } }
  const X = r => 30 + (r / c.red) * (W - 44), pMax = Math.max(1, c.ps * 1.02), tMax = Math.max(1, c.nm * 1.02);
  for (let i = 0; i < MD_N; i++) {
    const r = i / (MD_N - 1) * c.red;
    if (D.tq[i]) { ctx.fillStyle = '#ef7d57'; ctx.fillRect(X(r), H - 32 - D.tq[i] / tMax * (H - 46), 2.4, 1.4); }
    if (D.pw[i]) { ctx.fillStyle = '#ffcd75'; ctx.fillRect(X(r), H - 32 - D.pw[i] / pMax * (H - 46), 2.4, 1.4); }
  }
  ctx.fillStyle = D.lim ? '#ff4b55' : '#73eff7'; ctx.fillRect(X(D.rpm), 10, 1, H - 40);
  const psNow = Math.round(c.torque(Math.max(1, D.rpm)) * D.rpm * Math.PI / 30 / 735.5 * D.thr);
  cxText(ctx, fmtNum(Math.round(D.rpm / 10) * 10) + ' U/MIN', W - 8, 14, D.lim ? '#ff4b55' : '#94b0c2', 1, 'r');
  cxText(ctx, t < crank ? 'ANLASSEN' : D.done ? 'GEMESSEN' : D.held ? 'VOLLGAS' : 'GAS GEBEN!', 34, 14, D.done ? '#a7f070' : D.held ? '#ef7d57' : '#ffcd75', 1, 'l');
  cxText(ctx, (D.peakPS ? Math.round(D.peakPS) : psNow) + ' PS', W / 2, H - 22, '#ffcd75', 2, 'c', '#000');
  cxText(ctx, 'NM', 34, 24, '#ef7d57'); cxText(ctx, 'PS', 48, 24, '#ffcd75');
  if (D.lim) { ctx.fillStyle = 'rgba(255,60,60,' + (0.06 + Math.random() * 0.08).toFixed(2) + ')'; ctx.fillRect(0, 0, W, H); }
}

// ---------- 9) Realistisches Schalten ----------
// Hochschalten: Kupplung offen → Motor fällt mit seiner Trägheit ab (grosse Motoren langsamer). Einkuppeln: Restdifferenz
// geht über die Kupplung → Schaltruck nach vorn (Motor noch zu schnell) oder hinten (schon zu langsam).
// Runterschalten: Zwischengas mit echter Hochdrehgeschwindigkeit; Motorschutz verweigert, wenn der kleinere Gang überdrehen würde.
{
  const _up = Vehicle.prototype.shiftUp, _dn = Vehicle.prototype.shiftDown, _st = Vehicle.prototype.step;
  Vehicle.prototype.shiftUp = function () { const r0 = this.rpm, q = _up.call(this); if (q && !this.c.E.isEV) { this.shPh = 'up'; this.shRpm = r0; } return q; };
  Vehicle.prototype.shiftDown = function () {
    const E = this.c.E; if (this.gear <= 1 || this.shiftT > 0) return false;
    const rNew = this.v / RW * E.ratios[this.gear - 2] * E.final * 30 / Math.PI;
    if (rNew > E.red * 1.02) { if (RACE && this === RACE.pv) raceMsg('ZU SCHNELL ZUM RUNTERSCHALTEN', '#ef7d57', 0.9); return false; }
    const ok = _dn.call(this); if (ok && !E.isEV) { this.shPh = 'down'; this.shRpm = this.rpm; } return ok;
  };
  Vehicle.prototype.step = function (dt, inp) {
    const E = this.c.E, before = this.rpm, wasShift = this.shiftT > 0 && !!this.shPh;
    _st.call(this, dt, inp);
    if (E.isEV || !this.launched) return;
    const rpmV = this.rpmFromV();
    if (wasShift) {
      if (this.shiftT > 0) {
        if (this.shPh === 'up') { const fall = clamp(14000 - (E.disp || 2) * 1300, 6000, 12500); this.rpm = Math.max(E.idle, rpmV * 0.9, before - fall * dt); }
        else this.rpm = Math.min(Math.max(before, rpmV), before + 16000 * dt);                                       // Zwischengas
      } else { this.engDiff = clamp((before - rpmV) / E.red, -0.3, 0.3); this.engT = 0.14; this.engRpm = before; this.shPh = null; this.vR = (this.vR || 0) - this.engDiff * 5; }
    }
    if (this.engT > 0) {
      const k = Math.min(dt, this.engT) / 0.14;
      this.v = Math.max(0, this.v + this.engDiff * 0.6 * k);                                                         // Schwungmasse gibt Energie ab bzw. nimmt sie auf
      this.engT -= dt;
      if (this.engRpm) this.rpm = rpmV + (this.engRpm - rpmV) * clamp(this.engT / 0.14, 0, 1);                      // Kupplung schleift kurz: Drehzahl gleitet statt zu springen
    }
  };
}

// ---------- 10) Offline: Service Worker anmelden (nur über http/https, nicht als lokale Datei) ----------
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* ohne SW läuft das Spiel trotzdem */ }); });
}

// ---------- 11) Neue Motor-Optionen: Nockenwelle, Kraftstoff, E-Leistungsmodus ----------
const CAMS = {
  stock: { name: 'Serie', mul: 1, red: 0, u0: 0, rel: 0, cost: 0, lope: 0, tech: null },
  sport: { name: 'Sport-Nocke +6 %', mul: 1.06, red: 300, u0: 0.04, rel: -2, cost: 900, lope: 0.5, tech: 'eng_cam' },
  race: { name: 'Renn-Nocke +13 %', mul: 1.13, red: 700, u0: 0.09, rel: -6, cost: 2600, lope: 1.3, tech: 'eng_cam2' }
};
// na = Sauger, tb = Turbo/Kompressor (Klopffestigkeit erlaubt mehr Ladedruck)
const FUELS = {
  std: { name: 'Super 95', na: 1, tb: 1, cons: 1, rel: 0, cost: 0, tech: null },
  plus: { name: 'Super Plus 98', na: 1.02, tb: 1.04, cons: 1, rel: 0, cost: 150, tech: null },
  e85: { name: 'E85', na: 1.04, tb: 1.12, cons: 1.32, rel: -1, cost: 600, tech: 'eng_fuel' },
  race: { name: 'Rennbenzin', na: 1.06, tb: 1.1, cons: 1.05, rel: -2, cost: 1800, tech: 'eng_fuel' },
  meth: { name: 'Methanol', na: 1.1, tb: 1.22, cons: 2.1, rel: -8, cost: 4000, tech: 'eng_fuel2' }
};
const EV_MODES = {
  normal: { name: 'Normal', mul: 1, rel: 0, cost: 0, tech: null },
  sport: { name: 'Sport+ +8 %', mul: 1.08, rel: -1, cost: 1500, tech: 'eng_ev' },
  ludicrous: { name: 'Ludicrous +18 %', mul: 1.18, rel: -4, cost: 7000, tech: 'eng_evmode' }
};
for (const t of [
  { id: 'eng_cam', cat: 'eng', name: 'Sport-Nockenwelle', lvl: 7, cost: 2, req: [], desc: 'Schärfere Nocken: +6 % Leistung oben herum, +300 U/min, unruhiger Leerlauf.' },
  { id: 'eng_cam2', cat: 'eng', name: 'Renn-Nockenwelle', lvl: 15, cost: 3, req: ['eng_cam'], desc: '+13 % Leistung, +700 U/min, bulliger Leerlauf – weniger Drehmoment unten.' },
  { id: 'eng_fuel', cat: 'eng', name: 'Spezialkraftstoffe', lvl: 11, cost: 2, req: [], desc: 'E85 und Rennbenzin: besonders Turbos und Kompressoren legen kräftig zu.' },
  { id: 'eng_fuel2', cat: 'eng', name: 'Methanol', lvl: 21, cost: 3, req: ['eng_fuel'], desc: 'Methanol: bis +22 % mit Aufladung – doppelter Verbrauch, belastet den Motor.' },
  { id: 'eng_evmode', cat: 'eng', name: 'E-Ludicrous-Modus', lvl: 22, cost: 4, req: ['eng_ev'], desc: 'E-Autos: +18 % Leistung im Ludicrous-Modus.' }
]) { if (!TECH[t.id]) { TECHS.push(t); TECH[t.id] = t; } }
{
  const _ce = computeEngine;
  computeEngine = function (e) {
    if (!e) return _ce(e);
    const isEV = e.type === 'ev';
    if (isEV) {
      const M = EV_MODES[e.evmode] || EV_MODES.normal;
      if (M === EV_MODES.normal) return _ce(e);
      const E = _ce(Object.assign({}, e, { wearMul: (e.wearMul || 1) * M.mul }));
      E.rel = clamp(E.rel + M.rel, 20, 99); E.cost += Math.round(M.cost * ECON_K); E.evmode = e.evmode; return E;
    }
    const C = CAMS[e.cam] || CAMS.stock, F = FUELS[e.fuel] || FUELS.std;
    if (C === CAMS.stock && F === FUELS.std) return _ce(e);
    const T = ENGINE_TYPES[e.type] || ENGINE_TYPES.i4, I = INDUCTIONS[e.ind] || INDUCTIONS.none, charged = e.ind && e.ind !== 'none';
    const r0 = T.red, u00 = I.u0;
    T.red = r0 + C.red; I.u0 = Math.min(0.8, u00 + C.u0);                         // Nocke verschiebt Drehzahlband und Begrenzer nach oben
    let E;
    try { E = _ce(Object.assign({}, e, { wearMul: (e.wearMul || 1) * C.mul * (charged ? F.tb : F.na) })); } finally { T.red = r0; I.u0 = u00; }
    E.rel = clamp(E.rel + C.rel + F.rel, 20, 99); E.cons *= F.cons; E.cost += Math.round((C.cost + F.cost) * ECON_K);
    E.cam = e.cam || 'stock'; E.fuel = e.fuel || 'std';
    return E;
  };
}
// Motorklang: scharfe Nocke = unruhiger Leerlauf (auch bei Nicht-V8), Renn-Nocke etwas rauer
{
  const _mv = makeVoice, _vu = voiceUpdate;
  makeVoice = function (car, eng, vol, pan) { const V = _mv(car, eng, vol, pan); if (V && V.cyc) { V.cam = (eng && eng.cam) || 'stock'; if (V.cam === 'race') V.F = Object.assign({}, V.F, { agg: V.F.agg * 1.1 }); } return V; };
  voiceUpdate = function (V, veh, thr, mute, now) {
    _vu(V, veh, thr, mute, now);
    if (!V || !V.cyc || !V.src) return;
    const C = CAMS[V.cam] || CAMS.stock, E = veh.c.E, rpm = Math.max(E.idle ? E.idle * 0.6 : 300, veh.rpm || 0), u = rpm / (E.red || 7000);
    if (!C.lope || u > 0.32) return;
    const k = C.lope * (1 - u / 0.32), t = now * (V.type === 'v8' ? 2.1 : 2.6) + (V._lph || (V._lph = Math.random() * 9));
    const wob = 1 + (Math.sin(t * 6.283) * 0.6 + (Math.random() - 0.5) * 0.8) * 0.045 * k;       // Leerlauf „galoppiert“
    V.src.playbackRate.setTargetAtTime(rpm / ENG_BASE_RPM * wob, now, 0.03);
  };
}
