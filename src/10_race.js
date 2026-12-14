/* =============================================================================
   Teil 10: Drag Race – Seitenansicht mit Parallax, Christmas Tree, Cockpit-HUD,
   Burnout, Kupplung, Schalten, NOS, Rauch & Flammen, KI-Gegner, Ergebnis
   ============================================================================= */
let RW_ = 320; const RW0 = 320, RH_ = 180, HUD_Y = 126, PPM = 18;   // RW_ = sichtbare Szenenbreite (wird beim Cruise-Zoom grösser)   // Canvas-Grösse, HUD-Start, Pixel pro Meter
const LANE_FAR = 91, LANE_NEAR = 121;                   // Boden-y der Spuren
let RACE = null, AUD = null;

/** gefüllter Pixel-Kreis direkt auf Canvas (HD: aus Zwischenspeicher kopiert) */
const _discCache = new Map();
function ctxDisc(ctx, cx, cy, r, col) {
  const M = ctx.getTransform();
  if (M.a >= 2) {
    const rr = Math.round(r * M.a * 4) / 4, RR = Math.ceil(rr), key = col + '|' + rr;
    let c = _discCache.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = RR * 2 + 1;
      const g = c.getContext('2d'); g.fillStyle = col;
      for (let y = -RR; y <= RR; y++) { const w = Math.floor(Math.sqrt(Math.max(0, rr * rr - y * y))); g.fillRect(RR - w, RR + y, w * 2 + 1, 1); }
      if (_discCache.size > 400) _discCache.clear();
      _discCache.set(key, c);
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(c, Math.round(M.a * cx + M.e) - RR, Math.round(M.d * cy + M.f) - RR);
    ctx.restore(); return;
  }
  ctx.fillStyle = col;
  const R = Math.ceil(r);
  for (let y = -R; y <= R; y++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y))); if (w >= 0) ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); }
}

// ---------- Rennstrecken (Tag / Abend / Nacht) ----------
const TRACKS = {
  sunset: { name: 'Sunset Strip', desc: 'Abendrot am Stadtrand', skyTop: [41, 54, 111], skyBot: [239, 125, 87], sun: [250, 44, '#ffcd75', '#fff0b0'], cloud: '#ef9d87',
    hills: '#5d275d', bld: ['#29366f', '#333c57'], win: ['#ffcd75'], wall: ['#94b0c2', '#c8ccd4', '#566c86'], night: false },
  desert: { name: 'Wüsten-Strip', desc: 'Pralle Mittagssonne zwischen Tafelbergen', skyTop: [48, 140, 230], skyBot: [196, 228, 250], sun: [54, 18, '#fff4c8', '#ffffff'], cloud: '#f4f4f4',
    hills: '#c0703a', mesa: true, bld: null, win: null, wall: ['#d8b078', '#f0d8a8', '#9a7048'], night: false },
  night: { name: 'Neon City', desc: 'Nachtrennen unter Flutlicht – mit Scheinwerfern', skyTop: [6, 8, 20], skyBot: [44, 28, 78], moon: true, cloud: null,
    hills: '#14182a', bld: ['#1a1c2c', '#22263a'], win: ['#73eff7', '#c040ff', '#ffcd75', '#ff6ac1'], wall: ['#3a4060', '#5a6488', '#22263a'], night: true, lvl: 3, prizeMul: 1.1 },
  airfield: { name: 'Flugplatz', desc: 'Rennen auf der Startbahn – Jets im Tiefflug', lvl: 5, prizeMul: 1.15, skyTop: [80, 140, 215], skyBot: [210, 226, 238], sun: [280, 20, '#fff4c8', '#ffffff'], cloud: '#f4f4f4',
    hills: '#6a8a5a', scene: 'hangar', plane: true, wall: ['#a8acb8', '#d0d4dc', '#566c86'], asph: [62, 62, 68] },
  samui: { name: 'Koh Samui – Lamai', desc: 'Durch Lamai: Meer, Palmen und bunte Shophouses', lvl: 7, prizeMul: 1.25, skyTop: [50, 140, 225], skyBot: [250, 222, 176], sun: [262, 20, '#fff4c8', '#ffffff'], cloud: '#ffffff',
    hills: '#2f7a4a', scene: 'samui', town: true, wall: ['#e8dcc0', '#fff4dc', '#a89878'], asph: [72, 72, 80], ads: ['LAMAI', 'SAMUI', 'PAD THAI', 'COCONUT', 'BEACH BAR', 'MUAY THAI', 'SCOOTER RENT', 'MANGO SHAKE'] },
  japan: { name: 'Japan – Fuji-Strasse', desc: 'Izakaya, rote Laternen, Kirschblüten und der Fuji', lvl: 9, prizeMul: 1.35, skyTop: [80, 140, 215], skyBot: [250, 214, 222], sun: [60, 18, '#fff4c8', '#ffffff'], cloud: '#ffffff',
    hills: '#2f6a48', scene: 'japan', town: true, wall: ['#d8d0c0', '#f0e8d8', '#8a8070'], asph: [58, 60, 70] },
  vietnam: { name: 'Vietnam – Altstadt', desc: 'Röhrenhäuser, Lampions, Roller und die Halong-Felsen', lvl: 10, prizeMul: 1.35, skyTop: [110, 165, 205], skyBot: [232, 230, 205], sun: [250, 16, '#fff4c8', '#ffffff'], cloud: '#f4f4f4',
    hills: '#4a9a90', scene: 'vietnam', town: true, wall: ['#e8d8a0', '#f8ecc0', '#a89060'], asph: [66, 64, 70] },
  cambodia: { name: 'Kambodscha – Tempelweg', desc: 'Pfahlhäuser, Zuckerpalmen, Tuk-Tuks und Tempeltürme im Abendrot', lvl: 11, prizeMul: 1.4, skyTop: [70, 50, 120], skyBot: [252, 160, 90], sun: [80, 26, '#ffcd75', '#fff0b0'], cloud: '#f0a080',
    hills: '#2f7a42', scene: 'cambodia', town: true, wall: ['#c88a5a', '#e0a878', '#8a5a3a'], asph: [70, 58, 54] },
  china: { name: 'China – Laternenstadt', desc: 'Geschwungene Dächer, rote Laternen, Feuerwerk und die Grosse Mauer', lvl: 13, prizeMul: 1.45, skyTop: [28, 26, 64], skyBot: [196, 86, 90], cloud: '#6a4a6a', lights: true,
    hills: '#3a6a48', scene: 'china', town: true, wall: ['#b02828', '#d84040', '#6a1010'], asph: [50, 48, 56] },
  swiss: { name: 'Schweiz – Bergdorf', desc: 'Chalets mit Geranien, Kühe, Bergsee und Gondelbahn', lvl: 14, prizeMul: 1.45, skyTop: [60, 130, 220], skyBot: [205, 228, 246], sun: [40, 16, '#fff4c8', '#ffffff'], cloud: '#ffffff',
    hills: '#7a8aa4', scene: 'swiss', town: true, wall: ['#e8e4dc', '#ffffff', '#a8a49c'], asph: [64, 66, 74] },
  harbor: { name: 'Hafen im Regen', desc: 'Nasse Fahrbahn: 15 % weniger Grip, aber 30 % mehr Preisgeld', lvl: 8, prizeMul: 1.3, grip: 0.85, skyTop: [36, 42, 58], skyBot: [86, 96, 114], cloud: '#4a5060',
    hills: '#22283a', scene: 'harbor', weather: 'rain', wet: true, lights: true, wall: ['#566c86', '#7a8098', '#333c57'], asph: [36, 38, 48] },
  alpine: { name: 'Alpen-Strip', desc: 'Schnee und Eis: 25 % weniger Grip, 50 % mehr Preisgeld', lvl: 12, prizeMul: 1.5, grip: 0.75, skyTop: [110, 160, 215], skyBot: [214, 228, 242], sun: [60, 20, '#fff4c8', '#ffffff'], cloud: '#f4f4f4',
    hills: '#7a8aa4', scene: 'alps', weather: 'snow', snow: true, wall: ['#e4ecf4', '#ffffff', '#94b0c2'], asph: [66, 70, 82] },
  volcano: { name: 'Vulkan-Ring', desc: 'Glühender Asphalt: Reifen sofort warm, doppeltes Preisgeld', lvl: 18, prizeMul: 2, hot: true, skyTop: [36, 8, 18], skyBot: [196, 70, 40], cloud: '#5a2a2a',
    hills: '#22101a', scene: 'volcano', weather: 'ash', lights: true, wall: ['#3a2a2a', '#6a3a2a', '#1a1010'], asph: [44, 34, 34] }
};
const _raceBGCache = {};
/** Hintergrund-Kulissen der Spezialstrecken (eine Pixelspalte x des 320x30-Streifens) */
function drawScene(p, T, x) {
  const set = (y, c) => p.set(x, y, Chex(c));
  const TH = THEMES[T.scene];
  if (TH && TH.strip) { TH.strip((y, c) => { if (c) p.set(x, y, Chex(c)); }, x); return; }
  if (T.scene === 'samui') { drawSamuiScene(p, T, x); return; }
  if (T.scene === 'hangar') {
    for (let y = 24; y < 30; y++) set(y, T.hills);
    const h = x % 110;                                         // Hangar mit Bogendach
    if (h < 56) { const dx = h - 28, top = 12 + Math.round(dx * dx / 90); for (let y = top; y < 30; y++) set(y, y === top ? '#c8ccd4' : (h > 14 && h < 42 && y > 21) ? (y % 2 ? '#3a3e48' : '#566c86') : '#94a0b0'); }
    if (x >= 76 && x < 82) for (let y = 4; y < 30; y++) set(y, y < 9 ? (x % 2 ? '#73eff7' : '#29366f') : '#d0d4dc');   // Tower
    if (x >= 74 && x < 84) set(3, '#3a3e48');
    if (x === 300) for (let y = 12; y < 30; y++) set(y, '#566c86');                                                       // Windsack
    if (x > 300 && x < 307) set(13 + Math.floor((x - 300) / 4), (x % 2) ? '#ef7d57' : '#f4f4f4');
  } else if (T.scene === 'harbor') {
    for (let y = 26; y < 30; y++) set(y, (y + x) % 7 ? '#2a3a50' : '#4a5a70');                                          // Meer
    const c = x % 120;                                                                                                   // Containerkran
    if (c === 20 || c === 34) for (let y = 4; y < 26; y++) set(y, '#b13e53');
    if (c >= 8 && c <= 60) { set(5, '#b13e53'); if (c % 4 === 0) set(6, '#b13e53'); }
    if (c === 52) for (let y = 6; y < 14; y++) set(y, '#3a3e48');
    const st = x % 50;                                                                                                   // Containerstapel
    if (x % 120 > 62 && st < 44) { const hgt = 2 + Math.floor(hash2(Math.floor(x / 11), 4) * 4); const cols = ['#b13e53', '#3b5dc9', '#38b764', '#ef7d57', '#ffcd75'];
      for (let k = 0; k < hgt; k++) for (let y = 25 - k * 4 - 3; y < 25 - k * 4; y++) set(y, x % 11 === 0 ? '#1a1c2c' : shadeHex(cols[Math.floor(hash2(Math.floor(x / 11), k) * 5)], -0.35)); }
  } else if (T.scene === 'alps') {
    const tri = v => Math.abs(((v % 2) + 2) % 2 - 1);
    const m = Math.round(3 + 14 * tri(x / 55) + 5 * tri(x / 17 + 0.3));                                                 // gezackte Gipfel
    for (let y = m; y < 30; y++) set(y, y < m + 4 + (x % 3) ? '#ffffff' : ((x + y) % 5 ? T.hills : '#6a7890'));
    if (hash2(x, 11) > 0.55) { const th = 3 + Math.floor(hash2(x, 12) * 4); for (let y = 30 - th; y < 30; y++) set(y, y === 30 - th ? '#f4f4f4' : '#1e4a3a'); }   // Tannen
  } else if (T.scene === 'volcano') {
    const dx = x - 200, ad = Math.abs(dx), cone = 5 + Math.round(ad * 0.3);              // Vulkankegel mit Lavaströmen
    for (let y = Math.min(30, cone); y < 30; y++) {
      let c = dx > 0 ? '#2e141c' : '#4a2028';
      if (y < cone + 1) c = '#6a3030';
      const lava1 = Math.round(-2 - (y - 5) * 0.22 + Math.sin(y * 0.7) * 1.2), lava2 = Math.round(3 + (y - 5) * 0.35 + Math.sin(y * 0.5 + 2));
      if ((dx === lava1 || dx === lava2) && y < 27) c = y < 12 ? '#ffcd75' : '#ef7d57';
      set(y, c);
    }
    if (ad < 4) { set(4, '#ffcd75'); set(5, '#ef7d57'); }
    const hl = Math.round(19 + 4 * Math.sin(x * 0.05));
    if (ad > 45) for (let y = hl; y < 30; y++) set(y, '#140a10');
  }
}

/** Wetter & Effekte der Strecke: Regen, Schnee, Asche, Tiefflieger */
function drawWeather(ctx, camX) {
  const T = _raceBG.T, t = RACE.t;
  { const TH = THEMES[T.scene]; if (TH && TH.ambient) { ctx.save(); ctx.translate(0, RACE.cruise ? RACE.bgDy || 0 : 0); TH.ambient(ctx, camX, t); ctx.restore(); } }
  if (T.plane) {
    const ph = (t % 16) / 16, px = Math.round(RW_ + 40 - ph * (RW_ + 140)), py = 16 + Math.round(Math.sin(ph * 3) * 2);
    ctx.fillStyle = 'rgba(244,244,244,0.5)'; ctx.fillRect(px + 20, py + 1, Math.round(ph * 160), 1);
    ctx.fillStyle = '#c8ccd4'; ctx.fillRect(px, py, 20, 3); ctx.fillStyle = '#94b0c2'; ctx.fillRect(px, py + 2, 20, 1);
    ctx.fillStyle = '#566c86'; ctx.fillRect(px + 8, py + 2, 6, 3); ctx.fillRect(px + 16, py - 4, 3, 4); ctx.fillStyle = '#29366f'; ctx.fillRect(px + 2, py, 3, 1);
  }
  if (T.scene === 'volcano') {                                                        // Rauchsäule über dem Krater
    const vx = Math.round(-((camX * PPM * 0.05) % RW_)) + 200;
    for (let i = 0; i < 10; i++) { const p = ((t * 0.15 + i / 10) % 1); for (const ox of [0, RW_]) { ctx.globalAlpha = 0.55 * (1 - p); ctxDisc(ctx, vx + ox + p * 26 + Math.sin(p * 5 + i) * 3, 14 - p * 16, 2 + p * 6, p < 0.15 ? '#ef7d57' : '#3a2a2e'); } }
    ctx.globalAlpha = 1;
    drawEruption(ctx, camX);
  }
  if (T.weather === 'rain' || RACE.rainK > 0.02) {
    drawRain(ctx, camX);
  } else if (T.weather === 'snow') {
    drawSnowGusts(ctx, camX);
    for (let i = 0; i < 110; i++) {
      const sz = hash2(i, 3) > 0.7 ? 2 : 1;
      const x = ((hash2(i, 1) * RW_ + Math.sin(t * 1.5 + i) * 6 - t * 18 + camX * PPM * (0.2 + sz * 0.3)) % RW_ + RW_) % RW_, y = (hash2(i, 2) * 140 + t * (25 + sz * 15)) % 140 - 10;
      ctx.fillStyle = sz > 1 ? '#ffffff' : '#dfe8f2'; ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
    }
  } else if (T.weather === 'ash') {
    ctx.fillStyle = 'rgba(120,30,10,0.12)'; ctx.fillRect(0, 0, RW_, HUD_Y);
    for (let i = 0; i < 70; i++) {
      const x = ((hash2(i, 1) * RW_ + Math.sin(t + i) * 8 + camX * PPM * 0.4) % RW_ + RW_) % RW_, y = 130 - (hash2(i, 2) * 140 + t * 14) % 140;
      ctx.fillStyle = i % 4 ? 'rgba(120,110,110,0.6)' : (Math.floor(t * 6 + i) % 2 ? '#ffcd75' : '#ef7d57'); ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }
}

/** Tag- bzw. Nachtversion einer Strecke (ohne die Originaldaten zu verändern) */
function trackVariant(id, tod) {
  const T = TRACKS[id] || TRACKS.sunset;
  if (tod === 'night' && !T.night) return Object.assign({}, T, { night: true, lights: true, skyTop: [6, 8, 22], skyBot: shadeRGB(T.skyBot, -0.72).map(v => Math.max(18, v)), sun: null,
    cloud: T.cloud ? '#262a44' : null, bld: T.bld || null, win: T.win || ['#ffcd75', '#ffe8a0', '#73eff7'], wall: T.wall ? T.wall.map(c => shadeHex(c, -0.35)) : T.wall });
  if (tod === 'day' && T.night) return Object.assign({}, T, { night: false, lights: false, skyTop: [80, 140, 215], skyBot: [214, 228, 242], sun: [250, 20, '#fff4c8', '#ffffff'], cloud: '#f4f4f4' });
  return T;
}
const trackIsNight = (id, tod) => trackVariant(id, tod).night;
function buildRaceBG(id, tod) {
  const T = trackVariant(id, tod);
  const sky = new PB(RW_, 80);
  for (let y = 0; y < 80; y++) for (let x = 0; x < RW_; x++) {
    let c = mixRGB(T.skyTop, T.skyBot, Math.pow(y / 80, 1.6));
    if (!T.night && y > 40 && ((x + y) & 1)) c = mixRGB(c, [255, 205, 117], id === 'desert' ? 0.08 : 0.25);
    sky.set(x, y, Crgb(c));
  }
  if (T.night) {
    for (let i = 0; i < 90; i++) { const x = Math.floor(hash2(i, 1) * RW_), y = Math.floor(hash2(i, 2) * 50); sky.set(x, y, Chex(hash2(i, 3) > 0.8 ? '#ffffff' : '#94b0c2')); }
    sky.disc(60, 18, 8, Chex('#f4f4f4')); sky.disc(64, 15, 7, Crgb(T.skyTop));
  } else if (T.sun) { const [sx, sy, c1, c2] = T.sun; sky.disc(sx, sy, 12, Chex(c1)); sky.disc(sx, sy, 9, Chex(c2)); }
  { const TH = THEMES[T.scene]; if (TH && TH.sky) TH.sky(sky); }
  if (T.cloud) for (let i = 0; i < 6; i++) { const cx = 20 + i * 55, cy = 12 + (i * 13) % 22; for (let k = 0; k < 5; k++) sky.disc(cx + k * 5, cy - (k % 2), 4 - (k % 2), Chex(T.cloud)); }
  const skyline = new PB(RW_, 30);
  for (let x = 0; x < RW_; x++) {
    let m = Math.round(14 + 6 * Math.sin(x * 0.03) + 4 * Math.sin(x * 0.11 + 1));
    if (T.mesa) { const b = hash2(Math.floor(x / 40), 9); m = b > 0.5 ? 6 + Math.round(b * 6) : 22; }
    for (let y = m; y < 30; y++) skyline.set(x, y, Chex(T.mesa && y < m + 2 ? shadeHex(T.hills, 0.25) : T.hills));
    if (T.mesa && hash2(x, 5) > 0.97) for (let y = 22; y < 30; y++) skyline.set(x, y, Chex('#38804a'));
    if (T.scene) { drawScene(skyline, T, x); continue; }
    if (!T.bld) continue;
    const b = hash2(Math.floor(x / 9), 3); const bh = Math.round((T.night ? 12 : 8) + b * (T.night ? 18 : 14));
    if (b > 0.45) for (let y = 30 - bh; y < 30; y++) skyline.set(x, y, Chex((x % 9 === 0) ? T.bld[0] : T.bld[1]));
    if (b > 0.45 && (x % 3 === 1)) for (let y = 30 - bh + 2; y < 29; y += 3) if (hash2(x, y) > (T.night ? 0.4 : 0.55)) skyline.set(x, y, Chex(T.win[Math.floor(hash2(x >> 2, y) * T.win.length)]));
  }
  // Tribüne (2 Frames für jubelnde Zuschauer, nachts mit Handy-Blitzen)
  let standsV = null;
  if (T.town && THEMES[T.scene]) { standsV = [0, 1, 2].map(v => { TILE_SEED = v * 53; return [0, 1].map(fr => THEMES[T.scene].tile(fr)); }); TILE_SEED = 0; }
  const stands = standsV ? standsV[0] : [0, 1].map(fr => {
    const p = new PB(192, 34);
    p.rect(0, 0, 192, 2, Chex('#566c86')); p.rect(0, 2, 192, 2, Chex(T.night ? '#c040ff' : '#b13e53'));
    for (let x = 0; x < 192; x += 24) p.rect(x, 0, 2, 34, Chex('#3a3e48'));
    for (let r = 0; r < 6; r++) {
      const y = 6 + r * 4;
      p.rect(0, y + 3, 192, 1, Chex('#22263a'));
      for (let x = 1; x < 192; x += 3) {
        if ((x % 24) < 2) continue;
        const h = hash2(x, r * 7);
        if (h < 0.15) continue;
        const jump = fr && hash2(x, r) > 0.6 ? 1 : 0;
        let shirt = ['#b13e53', '#3b5dc9', '#ffcd75', '#38b764', '#f4f4f4', '#ef7d57', '#73eff7'][Math.floor(h * 7)];
        const skin = T.night ? '#8a6a5a' : '#f0c0a0';
        if (T.night) shirt = shadeHex(shirt, -0.45);
        p.set(x, y - jump, Chex(skin)); p.set(x, y + 1 - jump, Chex(shirt)); p.set(x + 1, y + 1 - jump, Chex(shirt));
        if (jump && h > 0.8) p.set(x - 1, y - 1, Chex(skin));
        if (T.night && fr && hash2(x, r + 40) > 0.97) { p.set(x, y - 2, Chex('#ffffff')); p.set(x - 1, y - 2, Chex('#c8dce8')); p.set(x + 1, y - 2, Chex('#c8dce8')); }
      }
    }
    return p.canvas();
  });
  // Asphalt-Kachel
  const asph = new PB(64, 40), base = T.asph || (T.night ? [34, 36, 50] : id === 'desert' ? [74, 70, 70] : [54, 56, 68]);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 64; x++) asph.set(x, y, Crgb(shadeRGB(base, (hash2(x, y) - 0.5) * 0.18)));
  return { sky: sky.canvas(), skyline: skyline.canvas(), stands, standsV, asph: asph.canvas(), T };
}
let _raceBG = null;

// ---------- Rennen starten ----------
function startRace(cfg) {
  cfg.player.carId = cfg.player.carId || RSEL.modelId;
  const trk = TRACKS[cfg.track] ? cfg.track : 'sunset';
  const bgKey = trk + '|' + (cfg.tod || '');
  _raceBG = _raceBGCache[bgKey] || (_raceBGCache[bgKey] = buildRaceBG(trk, cfg.tod));
  const pc = computeCar(cfg.player.design, cfg.player.engine);
  const oc = computeCar(cfg.opp.design, cfg.opp.engine);
  const TT = TRACKS[trk];
  if (TT.grip) { pc.grip *= TT.grip; oc.grip *= TT.grip; pc.grip = Math.max(0.3, pc.grip + (pc.tireWet || 0)); pc.launch = (pc.launch || 0) * 0.3; if (cfg.duel) { oc.grip = Math.max(0.3, oc.grip + (oc.tireWet || 0)); oc.launch = (oc.launch || 0) * 0.3; } }        // Regen/Schnee: weniger Haftung, Slicks besonders
  const skill = cfg.opp.skill;
  const R = RACE = {
    cfg, pc, oc, pv: new Vehicle(pc), ov: new Vehicle(oc), phase: 'prestage', t: 0, D: distOf(cfg.dist).m,
    inp: { gas: false, clutch: false, burnout: false }, greenT: null, treeT: null, parts: [], msg: 'BREMSE + GAS = BURNOUT · DANN STAGE', msgT: 4, msgC: '#ffcd75', shake: 0,
    p: { launchT: null, t100: null, t18: null, et: null, fin: null, trap: 0, foul: false, shifts: [] },
    o: { launchT: null, t100: null, t18: null, et: null, fin: null, trap: 0, foul: false },
    ai: { react: rand(cfg.opp.react[0], cfg.opp.react[1]), shiftU: clamp(0.92 + (Math.random() - 0.5) * (1 - skill) * 0.25, 0.75, 0.995),
      launchU: clamp((oc.launchU || 0.5) + (Math.random() - 0.5) * (1 - skill) * 0.5, 0.15, 0.9), nosAt: rand(0.3, 1.4 - skill), foul: Math.random() < (1 - skill) * 0.05 },
    flame: { p: 0, o: 0 }, done: false, resultShown: false, muted: (() => { try { return localStorage.getItem('at_mute') === '1'; } catch (e) { return false; } })(),
    sprites: { p: null, o: null }, sx: { p: 0, o: 0 }, marks: { p: new Set(), o: new Set() }
  };
  wearApply(R);
  R.cruise = !!cfg.cruise;
  R.ghost = !cfg.cruise && !cfg.duel && !cfg.gduel && ghostOn() ? ghostOf(cfg) : null;
  R.pv.x = -4; R.ov.x = -4; R.pv.heat = R.ov.heat = TT.hot ? 0.75 : 0.35;
  if (typeof raceRainSetup === 'function') raceRainSetup(R);
  buildRaceDOM();
  audioStart();
  preloadRace(R);
}

/** Alle Radstellungen beider Autos vorab zeichnen, damit das Rennen nicht ruckelt (mit Ladebalken) */
function preloadRace(R) {
  const jobs = [];
  for (const who of ['p', 'o']) for (const br of [true, false]) for (let k = 0; k < 16; k++) jobs.push([who, k / 16 * Math.PI * 2, br]);
  if (R.ghost) jobs.push(['g', 0, false]);
  const total = jobs.length;
  R.loading = true; R.raf = 0;
  const tick = () => {
    if (RACE !== R || R.manual) return;
    const t0 = performance.now();
    while (jobs.length && performance.now() - t0 < 25) { const [who, a, br] = jobs.shift(); if (who === 'g') { renderCar(R.ghost.design, { angle: 0, brake: false, lights: false }); continue; } const [d, o] = raceCarArgs(R, who, a, br); const Ly = carLayers(d, o); carWheelLayer(Ly, Math.round(a / (Math.PI * 2) * 16) % 16); }
    drawLoading(R, 1 - jobs.length / total);
    if (jobs.length) { R.loadTO = setTimeout(tick, 0); return; }
    R.hud = buildHUDLayer(R);
    R.loading = false; R.last = performance.now();
    R.raf = requestAnimationFrame(raceLoop);
  };
  drawLoading(R, 0);
  R.loadTO = setTimeout(tick, 16);
}
function drawLoading(R, f) {
  const cv = $('#racecv'); if (!cv) return;
  const ctx = hdCtx(cv, gfxScale()); R.q = cv._hd;
  ctx.drawImage(_raceBG.sky, 0, 0); ctx.drawImage(_raceBG.skyline, 0, 10);
  ctx.fillStyle = 'rgba(7,8,15,0.72)'; ctx.fillRect(0, 0, RW_, RH_);
  cxText(ctx, _raceBG.T.name.toUpperCase(), RW_ / 2, 62, '#ffcd75', 3, 'c', '#000');
  cxText(ctx, 'STRECKE WIRD GELADEN ' + Math.round(f * 100) + '%', RW_ / 2, 92, '#c8ccd4', 1, 'c');
  ctx.fillStyle = '#0d0f1a'; ctx.fillRect(80, 102, 160, 8);
  ctx.fillStyle = '#333c57'; ctx.fillRect(82, 104, 156, 4);
  ctx.fillStyle = '#a7f070'; ctx.fillRect(82, 104, Math.round(156 * f), 4);
}
/** Argumente für renderCar eines Rennautos (identisch beim Vorladen und Zeichnen → Cache-Treffer) */
function raceCarArgs(R, who, angle, braking) {
  const d = who === 'p' ? R.cfg.player.design : R.cfg.opp.design;
  const eng = who === 'p' ? R.cfg.player.engine : R.cfg.opp.engine;
  const night = !!(_raceBG && (_raceBG.T.night || _raceBG.T.lights)) || !!(R.cruise && R.inTunnel);
  return [d, { angle, brake: braking, lights: night, exh: eng.exh, brand: who === 'p' ? (R.cfg.player.brand || S.company) : R.cfg.opp.brand, sc: R.q || gfxScale() }];
}

// ---------- Pedale (echte Alu-Pedale mit Gummistreifen) + Seite der Schaltknöpfe ----------
const _pedalCache = {};
/** Pedal als Bild in hoher Auflösung: Halterarm, gebürstetes Aluminium, Gummistreifen, Bohrungen, farbige Leuchtkante */
function pedalURL(kind) {
  if (_pedalCache[kind]) return _pedalCache[kind];
  const gas = kind === 'gas', W = gas ? 120 : 160, H = gas ? 280 : 190;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const acc = { gas: '#3ee07a', brake: '#ff3b4e', clutch: '#3ea8ff' }[kind];
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const top = gas ? 46 : 34, px = 8, pw = W - 16, ph = H - top - 8;
  // Halterarm
  const ag = g.createLinearGradient(W / 2 - 9, 0, W / 2 + 9, 0); ag.addColorStop(0, '#16181e'); ag.addColorStop(0.5, '#4a4f5c'); ag.addColorStop(1, '#16181e');
  g.fillStyle = ag; rr(W / 2 - 9, 0, 18, top + 14, 6); g.fill();
  // Schatten unter der Platte
  g.fillStyle = 'rgba(0,0,0,0.45)'; rr(px + 3, top + 6, pw, ph, 16); g.fill();
  // Platte: gebürstetes Aluminium
  const pg = g.createLinearGradient(0, top, W, top + ph); pg.addColorStop(0, '#eef1f5'); pg.addColorStop(0.35, '#a9b0ba'); pg.addColorStop(0.6, '#d3d8df'); pg.addColorStop(1, '#6f7682');
  g.fillStyle = pg; rr(px, top, pw, ph, 16); g.fill();
  g.save(); rr(px, top, pw, ph, 16); g.clip();
  for (let y = top; y < top + ph; y += 2) { g.fillStyle = `rgba(255,255,255,${(0.04 + 0.05 * Math.abs(Math.sin(y * 1.7))).toFixed(3)})`; g.fillRect(px, y, pw, 1); }
  // Gummistreifen mit Lichtkante, dazwischen Bohrungen
  const n = gas ? 7 : 4, m = 14, sh = gas ? 16 : 18, gap = (ph - 2 * m - n * sh) / (n - 1);
  for (let i = 0; i < n; i++) {
    const y = top + m + i * (sh + gap);
    g.fillStyle = '#121318'; rr(px + 12, y, pw - 24, sh, sh / 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.16)'; rr(px + 14, y + 2, pw - 28, 3, 1.5); g.fill();
    if (i < n - 1) for (let k = 0; k < (gas ? 2 : 3); k++) {
      const hx = px + pw * (gas ? (k + 1) / 3 : (k + 1) / 4), hy = y + sh + gap / 2;
      g.fillStyle = '#2a2d36'; g.beginPath(); g.arc(hx, hy, 3.6, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(hx + 0.8, hy + 1.2, 1.6, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
  // Rand: dunkle Kontur + helle Innenkante
  g.lineWidth = 3; g.strokeStyle = 'rgba(10,12,18,0.85)'; rr(px, top, pw, ph, 16); g.stroke();
  g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,0.55)'; rr(px + 3, top + 3, pw - 6, ph - 6, 13); g.stroke();
  // Leuchtkante unten in der Pedalfarbe
  g.shadowColor = acc; g.shadowBlur = 10; g.fillStyle = acc; rr(px + 18, top + ph - 9, pw - 36, 4, 2); g.fill(); g.shadowBlur = 0;
  return (_pedalCache[kind] = c.toDataURL());
}
/** Pedal-Optik auf die Halte-Knöpfe legen und + / − auf die gewählte Seite setzen */
function pedalize(ctl) {
  if (!ctl) return;
  ctl.classList.toggle('pl', SET.shiftPlus !== 'right');
  ctl.querySelectorAll('[data-hold=gas],[data-hold=brake],[data-hold=clutch]').forEach(b => {
    const k = b.dataset.hold; b.classList.add('pedal', 'ped-' + k); b.style.setProperty('--ped', `url(${pedalURL(k)})`);
    const label = b.textContent.trim(); b.setAttribute('aria-label', label); b.title = label;
    b.innerHTML = `<span>${label}</span>`;
    b.addEventListener('pointerdown', () => { try { if (navigator.vibrate) navigator.vibrate(6); } catch (e) { /* egal */ } });
  });
}
/** Gaspedal weich nachführen: schnell rein, noch schneller raus (fühlt sich an wie ein echtes Pedal) */
function throttleStep(R, dt, want) {
  const t = R.thrF || 0;
  R.thrF = t + (want - t) * clamp(dt * (want > t ? 18 : 26), 0, 1);
  if (want > 0 && R.thrF > want * 0.98) R.thrF = want;
  return R.thrF;
}

function buildRaceDOM() {
  const R = RACE;
  let el = $('#race'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'race';
  const D = distOf(R.cfg.dist).short.toUpperCase();
  const quote = R.cfg.oppId && OPP_INFO[R.cfg.oppId] ? `<div class="rquote" id="rquote">${faceImg(R.cfg.oppId, 28)}<span>„${esc(oppQuote(R.cfg.oppId, 'hi'))}“</span></div>` : '';
  el.innerHTML = `
    <div class="rstage">
      <canvas id="racecv" width="${RW_}" height="${RH_}"></canvas>
      <div class="rmsg" id="rmsg"></div>
      <button class="rmenu" id="rmenu" title="Menü">≡</button>
      <div class="rpanel hidden" id="rpanel"><div class="hf">${esc(R.cfg.player.name)} vs ${esc(R.cfg.opp.name)} · ${D}</div>
        <button class="btn sm gray" id="rmute">${R.muted ? 'Ton an' : 'Ton aus'}</button><button class="btn sm red" id="rquit">Aufgeben</button></div>
      ${quote}
      <div class="rctl">
        <button class="rbtn stage" id="rb-stage">STAGE ›</button>
        <button class="rbtn clutch" data-hold="clutch">KUPPLUNG</button>
        <button class="rbtn brake" data-hold="brake">BREMSE</button>
        <button class="rbtn gas" data-hold="gas">GAS</button>
        <button class="rbtn shift" id="rb-down">−</button>
        <button class="rbtn shift" id="rb-up">+</button>
        ${R.pc.nos ? '<button class="rbtn nos" id="rb-nos">NOS</button>' : ''}
      </div>
    </div>`;
  document.body.appendChild(el);
  // Halte-Knöpfe (Maus & Touch)
  $$('[data-hold]', el).forEach(b => {
    const k = b.dataset.hold;
    const on = e => { e.preventDefault(); RACE.inp[k] = true; b.classList.add('on'); audioStart(); };
    const off = e => { e.preventDefault(); RACE.inp[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  $('#rb-stage').addEventListener('click', raceStage);
  $('#rb-up').addEventListener('pointerdown', e => { e.preventDefault(); raceShift(1); });
  $('#rb-down').addEventListener('pointerdown', e => { e.preventDefault(); raceShift(-1); });
  if ($('#rb-nos')) $('#rb-nos').addEventListener('pointerdown', e => { e.preventDefault(); raceNos(); });
  $('#rquit').addEventListener('click', () => endRace(true));
  $('#rmenu').addEventListener('click', () => $('#rpanel').classList.toggle('hidden'));
  $('#rmute').addEventListener('click', e => { RACE.muted = !RACE.muted; try { localStorage.setItem('at_mute', RACE.muted ? '1' : '0'); } catch (er) { /* egal */ } e.target.textContent = RACE.muted ? 'Ton an' : 'Ton aus'; });
  pedalize($('#race .rctl'));
}

// ---------- Tastatur ----------
const RACE_KEYS = { ' ': 'gas', Shift: 'clutch', b: 'brake', B: 'brake', ArrowLeft: 'brake' };
window.addEventListener('keydown', e => {
  if (!RACE || RACE.resultShown) return;
  if (RACE.cruise) { cruiseKey(e, true); return; }
  if (RACE_KEYS[e.key]) { RACE.inp[RACE_KEYS[e.key]] = true; e.preventDefault(); audioStart(); }
  else if (e.key === 'ArrowUp' || e.key === '+') { if (!e.repeat) raceShift(1); e.preventDefault(); }
  else if (e.key === 'ArrowDown' || e.key === '-') { if (!e.repeat) raceShift(-1); e.preventDefault(); }
  else if (e.key === 'n' || e.key === 'N') raceNos();
  else if (e.key === 's' || e.key === 'S') raceStage();
  else if (e.key === 'Escape') endRace(true);
});
window.addEventListener('keyup', e => { if (RACE && RACE.cruise) { cruiseKey(e, false); return; } if (RACE && RACE_KEYS[e.key]) { RACE.inp[RACE_KEYS[e.key]] = false; e.preventDefault(); } });

function raceMsg(txt, col = '#ffcd75', dur = 1.2) { RACE.msg = txt; RACE.msgC = col; RACE.msgT = dur; RACE._msgSeq = (RACE._msgSeq || 0) + 1; }
/** Meldung als saubere Einblendung über dem Bild (moderne Schrift, kurze Animation) statt Pixeltext im Bild */
function raceMsgDOM(R) {
  const el = $('#rmsg'); if (!el) return;
  const show = R.msgT > 0 && R.msg;
  if (show && el._seq !== R._msgSeq) {
    el._seq = R._msgSeq; el.textContent = String(R.msg).replace(/ - /g, ' · ');
    el.style.setProperty('--mc', R.msgC || '#ffcd75'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }
  el.classList.toggle('vis', !!show);
}
function raceStage() {
  const R = RACE; if (!R || R.phase !== 'prestage') return;
  R.phase = 'staging'; R.stageT = R.t; R.inp.burnout = false;
  const sb = $('#rb-stage'); if (sb) sb.classList.add('gone'); const rq = $('#rquote'); if (rq) rq.classList.add('gone');
  raceMsg(R.pc.E.auto ? 'BREMSE + GAS HALTEN · BEI GRÜN BREMSE LOS' : 'KUPPLUNG + GAS: NADEL INS GRÜNE!', '#73eff7', 3);
}
function raceShift(dir) {
  const R = RACE; if (!R || !R.pv.launched || R.p.fin) return;
  if (dir > 0) {
    const q = R.pv.shiftUp();
    if (!q) return;
    R.flame.p = 0.14; R.shake = Math.max(R.shake, 1); if (!R.pc.E.isEV) backfire(0.75); fxExhaust('p', 'pop');
    if (R.pc.E.lag) blowOff();
    R.p.shifts.push(q);
    const M = { perfect: ['PERFEKT!', '#a7f070'], good: ['GUT', '#73eff7'], early: ['ZU FRÜH', '#ffcd75'], late: ['ZU SPÄT!', '#ef7d57'] }[q];
    if (M) raceMsg(M[0], M[1], 0.8);
    shiftFeel(R, q);
  } else if (R.pv.shiftDown()) { R.pv.vR = (R.pv.vR || 0) - 1.2; downshiftFeel(R); }
}
function raceNos() {
  const R = RACE; if (!R || !R.pv.launched || R.p.fin) return;
  if (R.pv.fireNos()) { raceMsg('NOS!!!', '#73eff7', 1); R.shake = 3; }
}

// ---------- Hauptschleife ----------
function raceLoop(now) {
  const R = RACE; if (!R) return;
  RW_ = RW0;
  perfTrack(R, now);
  R.raf = requestAnimationFrame(raceLoop);                 // zuerst neu anmelden: ein Fehler darf das Rennen nie einfrieren
  // Zeitschritt nie negativ (der Zeitstempel des ersten Bildes kann vor R.last liegen) und höchstens 50 ms
  const dt = clamp((now - R.last) / 1000, 0, 0.05) * photoFactor(R); R.last = Math.max(R.last, now);
  try {
    const steps = Math.max(1, Math.round(dt / (1 / 240)));
    for (let i = 0; i < steps; i++) (R.cruise ? cruiseStep : raceStep)(dt / steps);
    drawRace();
    audioUpdate();
  } catch (e) { if (!R.errLogged) { R.errLogged = true; console.error('Rennen:', e); } }
}

function raceStep(dt) {
  const R = RACE, pv = R.pv, ov = R.ov;
  R.t += dt;
  if (R.msgT > 0) R.msgT -= dt;
  R.shake = Math.max(0, R.shake - dt * 6);
  R.flame.p = Math.max(0, R.flame.p - dt); R.flame.o = Math.max(0, R.flame.o - dt);
  const pre = !pv.launched;
  // --- Phasen ---
  if (R.phase === 'staging') {
    const k = clamp((R.t - R.stageT) / 1.4, 0, 1);
    pv.x = ov.x = lerp(-4, 0, k);
    if (k >= 1) { R.phase = 'tree'; R.treeT = R.t + rand(0.9, 1.7); R.greenT = R.treeT + 1.5; }
  }
  if (R.phase === 'tree' && R.t >= R.greenT) R.phase = 'race';
  // --- Spieler ---
  const I = R.inp; I.burnout = !!I.brake;                              // echt: Burnout = Bremse halten + Gas
  const thr = throttleStep(R, dt, I.gas && !(pv.launched && I.brake) ? 1 : 0);
  if (!pv.launched) {
    const canLaunch = R.phase === 'tree' || R.phase === 'race';
    const hold = R.pc.E.auto ? I.brake : I.clutch;                   // Automatik: Bremse hält das Auto statt Kupplung
    if (canLaunch && I.gas && !hold) {
      pv.launched = true; pv.locked = false; R.p.launchT = R.t;
      if (R.t < R.greenT) { R.p.foul = true; raceMsg('FRÜHSTART! ROT!', '#ff4b55', 3); }
      else {
        R.p.react = R.t - R.greenT;
        // Startdrehzahl bewerten (grüner Bereich auf dem Drehzahlmesser)
        if (R.pc.E.auto) { raceMsg('START!', '#a7f070', 1); R.p.launchQ = 'auto'; }
        else if (!R.pc.E.isEV) {
          const z = launchZone(R.pc), u = pv.rpm / R.pc.E.red;
          if (Math.abs(u - z.c) <= z.w) { raceMsg('PERFEKTER START!', '#a7f070', 1.2); pv.bonusT = 1.0; R.p.launchQ = 'perfect'; }
          else if (u > z.c) { raceMsg('ZU VIEL GAS!', '#ef7d57', 1.2); R.p.launchQ = 'high'; }
          else { raceMsg('ZU WENIG DREHZAHL', '#ffcd75', 1.2); R.p.launchQ = 'low'; }
        }
      }
      R.shake = 2;
    }
    pv.step(dt, { thr, clutch: true, burnout: R.phase === 'prestage' && I.burnout });
    if (R.pc.E.auto && !pv.launched && R.phase !== 'prestage') pv.rpm = Math.min(pv.rpm, R.pc.E.idle + 0.38 * (R.pc.E.red - R.pc.E.idle));   // Wandler: Drehzahl bleibt beim Bremsen auf Stall
    if (R.phase === 'prestage' && I.burnout && I.gas) emitSmoke('p', 2);
  } else {
    const pb = R.cfg.player.blowAt;
    if (pb && !R.p.blown && R.t - R.p.launchT > pb) { R.p.blown = true; R.p.blowT = R.t; R.shake = 4; raceMsg('MOTORSCHADEN!', '#ff4b55', 3.5); }
    if (R.p.blown && !R.p.fin) { pv.step(dt, { thr: 0, clutch: true }); pv.v = Math.max(0, pv.v - 2.5 * dt); if (Math.random() < 0.5) emitSmoke('p', 2, true); }
    else if (R.p.fin) { pv.step(dt, { thr: 0, clutch: true }); pv.v = Math.max(0, pv.v - (chuteOpen(R.p) ? 13 : 7) * dt); }
    else {
      pv.step(dt, { thr, clutch: I.clutch });
      if (pv.limiterT > 0 && pv.gear < R.pc.E.ratios.length) {                                  // Begrenzer im letzten Gang zählt nicht
        R.p.limT = (R.p.limT || 0) + dt;
        if (pv.limiterT > 0.3 && R.limHint !== pv.gear && !R.pc.E.auto) { R.limHint = pv.gear; raceMsg('HOCHSCHALTEN!', '#ff4b55', 0.8); }   // einmal pro Gang
      }
      if (R.pc.E.auto && !R.p.fin && pv.shiftT <= 0 && pv.gear < R.pc.E.ratios.length && pv.rpm >= R.pc.E.red * 0.95) raceShift(1);   // Automatik schaltet selbst
    }
    if (I.brake && pv.v > 0) pv.v = Math.max(0, pv.v - (R.p.fin ? 4 : 9.5) * dt);                       // Bremse: ~1 g Verzögerung
    tireSmokeStep('p', pv, dt);
  }
  // --- KI ---
  const ai = R.ai;
  if (!ov.launched) {
    const burn = R.phase === 'prestage' && R.t > 0.6 && R.t < 3.2;
    const revTo = R.phase === 'tree' || R.phase === 'race' ? ai.launchU : 0;
    ov.step(dt, { thr: burn ? 1 : revTo ? (ov.rpm < oc_idle(ov) + revTo * (ov.c.E.red - oc_idle(ov)) ? 1 : 0.2) : 0, clutch: true, burnout: burn });
    if (burn) emitSmoke('o', 2);
    const go = R.phase === 'race' && R.t >= R.greenT + ai.react;
    const foulGo = R.phase === 'tree' && ai.foul && R.t >= R.greenT - 0.25;
    if (go || foulGo) { ov.launched = true; ov.locked = false; R.o.launchT = R.t; if (foulGo) R.o.foul = true; else R.o.react = R.t - R.greenT; }
  } else {
    if (R.o.fin) { ov.step(dt, { thr: 0, clutch: true }); ov.v = Math.max(0, ov.v - (chuteOpen(R.o) ? 13 : 7) * dt); }
    else {
      ov.step(dt, { thr: ov.slip > 0.3 ? 0.8 : 1, clutch: false });
      if (!ov.c.E.isEV && ov.rpm >= ov.c.E.red * ai.shiftU && ov.shiftT <= 0 && ov.gear < ov.c.E.ratios.length) { ov.shiftUp(); R.flame.o = 0.14; fxExhaust('o', 'pop'); }
      if (ov.c.nos && !ov.nosUsed && R.t - R.o.launchT > ai.nosAt) ov.fireNos();
    }
    tireSmokeStep('o', ov, dt);
  }
  if (R.cfg.gduel && typeof gduelStep === 'function') gduelStep(R, dt);
  if (typeof raceRainStep === 'function') raceRainStep(R, dt);   // Freundes-Geist fährt seine aufgezeichnete Fahrt
  ghostRecord(R);
  suspStep(pv, dt, { idle: !pv.launched && pv.rpm > pv.c.E.red * 0.5 ? pv.rpm / pv.c.E.red : 0 }); suspStep(ov, dt, { idle: !ov.launched && ov.rpm > ov.c.E.red * 0.5 ? 0.6 : 0 });
  for (const who of ['p', 'o']) {                                  // Gummi auf der Bahn, wo die Reifen durchdrehen
    const v = who === 'p' ? pv : ov, s = R.sprites[who];
    const spin = v.slip > 0.2 || (!v.launched && R.phase === 'prestage' && (who === 'p' ? I.burnout && I.gas : R.t > 0.6 && R.t < 3.2));
    if (spin && s && R.marks[who].size < 4000) R.marks[who].add(Math.round((v.x + (s.wheels[0].x - (s.ox + s.L)) / PPM) * 6));
  }
  // --- Messpunkte ---
  for (const [v, rec] of [[pv, R.p], [ov, R.o]]) {
    if (!v.launched || rec.fin) continue;
    const el = R.t - rec.launchT;
    if (!rec.t100 && v.v >= 27.78) rec.t100 = el;
    if (!rec.t60 && v.x >= 18.29) rec.t60 = el;                     // 60 ft
    if (!rec.t330 && v.x >= 100.58) rec.t330 = el;                  // 330 ft
    if (!rec.t18 && v.x >= 201.17) { rec.t18 = el; rec.v18 = v.v * 3.6; }
    if (!rec.t1000 && v.x >= 304.8) rec.t1000 = el;                 // 1000 ft
    if (!rec.t14 && v.x >= 402.34) { rec.t14 = el; rec.v14 = v.v * 3.6; }
    if (v.x >= R.D) { rec.et = el; rec.fin = R.t; rec.trap = v.v * 3.6; if (rec.trap > 230) rec.chuteT = R.t + 0.35; }
  }
  if (R.p.fin && !R.p.announced) { R.p.announced = true; const win = playerWins(); raceMsg(win ? 'SIEG!' : 'NIEDERLAGE', win ? '#a7f070' : '#ff4b55', 5); if (win) R.fwT = 3; }
  speedShake(R);
  // Partikel
  if (R.fwT > 0) { R.fwT -= dt; if (Math.random() < dt * 3.5) fxFirework(); }
  fxStep(R, dt);
  // Ende?
  const pDone = R.p.fin || (R.p.foul && R.t - R.p.launchT > 2.5) || (R.p.blown && R.t - R.p.blowT > 2.5);
  const oDone = R.o.fin || R.o.foul || R.t - R.greenT > 120;
  if (!R.done && R.phase === 'race' && pDone && (oDone || (R.p.fin && R.t - R.p.fin > 3.5))) { R.done = true; R.doneT = R.t; }
  if (R.done && !R.resultShown && R.t - R.doneT > 1.2) showRaceResult();
}
const oc_idle = v => v.c.E.isEV ? 0 : v.c.E.idle;
/** optimaler Startdrehzahl-Bereich (Anteil der Drehzahlgrenze) */
function launchZone(car) {
  const E = car.E, c = (E.idle + (car.launchU || 0.5) * (E.red - E.idle)) / E.red;
  return { c, w: has('tun_launch') ? 0.13 : 0.08 };
}
function playerWins() {
  const R = RACE;
  if (R.p.blown && !R.p.fin) return false;
  if (R.p.foul && !R.o.foul) return false;
  if (R.o.foul && !R.p.foul) return true;
  if (R.p.foul && R.o.foul) return false;
  if (R.p.fin && !R.o.fin) return true;
  if (!R.p.fin) return false;
  return R.p.fin <= R.o.fin;
}

/** Reifenqualm nur bei echtem Durchdrehen: stark und anhaltend, bei Tempo verschwindet er */
function tireSmokeStep(who, v, dt) {
  v.spinT = v.slip > 0.55 ? (v.spinT || 0) + dt : Math.max(0, (v.spinT || 0) - dt * 3);
  if (v.spinT < 0.2) return;
  const a = clamp((v.slip - 0.55) / 0.45, 0, 1) * clamp(1 - v.v / 16, 0, 1);
  if (a > 0.05) emitSmoke(who, a * 1.6);
}
function emitSmoke(who, amount, black) {
  const R = RACE, v = who === 'p' ? R.pv : R.ov, s = R.sprites[who];
  if (!s || Math.random() > 0.5 * amount) return;
  const wr = s.wheels[0];
  const relX = (wr.x - (s.ox + s.L)) / PPM;               // Hinterrad relativ zur Front (m)
  // schwarzer Rauch aus dem Motorraum (Motorschaden)
  if (black) { R.parts.push({ who, x: v.x - s.L / PPM * 0.15, y: -rand(10, 16), vx: -rand(1, 3) - v.v * 0.3, vy: -rand(3, 8), r: rand(2, 4), life: rand(1, 2), max: 2, col: '#2a2b33' }); return; }
  void relX; fxTireSmoke(who, amount);
}

// ---------- Zeichnen ----------
function drawRace() {
  const R = RACE, cv = $('#racecv'); if (!cv) return;
  const ctx = hdCtx(cv, gfxScale()); R.q = cv._hd;   // Autos werden in genau dieser Dichte gezeichnet (scharf, nichts geht verloren)
  const pv = R.pv, ov = R.ov;
  // Cruise-Zoom: mehr Strasse sichtbar (Szene wird verkleinert, Cockpit bleibt gleich)
  const z = R.cruise ? (R.zoom || 1) : 1;
  RW_ = Math.round(RW0 / z);
  // Kamera hängt beim Beschleunigen etwas nach und holt auf (Masse spürbar), beim Bremsen umgekehrt
  const camX = pv.x - (R.cruise ? RW_ * 0.34 : 170) / PPM - (pv.camOff || 0);
  const sh = R.shake > 0 && SET.shake ? Math.round((Math.random() - 0.5) * R.shake * 2) : 0;
  const shy = R.shake > 0 && SET.shake ? Math.round((Math.random() - 0.5) * R.shake) : 0;
  const W = (x) => Math.round((x - camX) * PPM * 2) / 2 + sh;      // halbe Pixel = 1 Bildschirmpixel → ruhiges Scrollen      // Welt -> Bildschirm
  ctx.save();
  if (z !== 1) {                                                        // Zoom um die Strassenunterkante
    ctx.beginPath(); ctx.rect(0, 0, RW0, HUD_Y); ctx.clip();
    ctx.fillStyle = `rgb(${_raceBG.T.skyTop.join(',')})`; ctx.fillRect(0, 0, RW0, HUD_Y);
    ctx.translate(0, HUD_Y); ctx.scale(z, z); ctx.translate(0, -HUD_Y);
  }
  ctx.translate(0, shy);
  const bgDy = R.cruise ? (R.bgDy || 0) : 0;
  ctx.save(); ctx.translate(0, bgDy);                                   // mehr Spuren: Kulisse rückt nach oben
  // Himmel & Parallax
  ctx.drawImage(_raceBG.sky, 0, 0, RW_, 80);
  drawFxSky(ctx, camX, R.t);
  { const TH = THEMES[_raceBG.T.scene]; if (TH && TH.landmark) { if (_raceBG.T.night) ctx.filter = 'brightness(0.4) saturate(0.75)'; TH.landmark(ctx, R.t); ctx.filter = 'none'; } }
  const sl = -((camX * PPM * 0.05) % RW0);
  for (let x = Math.round(sl); x < RW_; x += RW0) ctx.drawImage(_raceBG.skyline, x, 10);
  const stF = _raceBG.T.town ? (_raceBG.T.night ? 1 : 0) : Math.abs(Math.floor(R.t * 4)) % 2, sPos = camX * PPM * 0.35;
  const so = -(sPos % 192), sBase = Math.floor(sPos / 192);
  for (let x = Math.round(so) - 192, j = -1; x < RW_; x += 192, j++) { const V = _raceBG.standsV ? _raceBG.standsV[Math.floor(hash2(sBase + j, 77) * _raceBG.standsV.length)] : _raceBG.stands; ctx.drawImage(V[stF], x, 34); }
  // Mauer mit Werbebannern
  const TW = _raceBG.T.wall, NIGHT = _raceBG.T.night;
  ctx.fillStyle = TW[0]; ctx.fillRect(0, 66, RW_, 9); ctx.fillStyle = TW[1]; ctx.fillRect(0, 66, RW_, 1); ctx.fillStyle = TW[2]; ctx.fillRect(0, 74, RW_, 1);
  const ads = (_raceBG.T.ads || (THEMES[_raceBG.T.scene] || {}).ads || ['PIXELOIL', 'TURBOX', 'NITRO COLA', 'GRIPMAX', 'VOLTWERK']).concat([S.company.toUpperCase().slice(0, 12)]);
  for (let i = Math.floor(camX / 30) - 1; i < camX / 30 + RW_ / PPM / 30 + 1; i++) {
    const x = W(i * 30); const txt = ads[((i % ads.length) + ads.length) % ads.length];
    const w = textW(txt) + 8; const col = ['#b13e53', '#3b5dc9', '#38b764', '#29366f', '#ef7d57', '#5d275d'][((i % 6) + 6) % 6];
    ctx.fillStyle = col; ctx.fillRect(x, 67, w, 7); cxText(ctx, txt, x + 4, 68, '#f4f4f4');
    if (NIGHT) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x - 1, 66, w + 2, 9); }
  }
  // Distanztafeln
  if (!R.cruise) for (let m = 0; m <= R.D; m += R.D > 500 ? 100 : 50) { if (m === 0) continue; const x = W(m); if (x < -20 || x > RW_ + 20) continue; ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x - 9, 58, 19, 8); cxText(ctx, m + 'M', x, 59, '#ffcd75', 1, 'c'); ctx.fillStyle = '#566c86'; ctx.fillRect(x, 66, 1, 2); }
  // Reifenstapel hinten
  for (let i = Math.floor(camX / 14); i < camX / 14 + RW_ / PPM / 14 + 1; i++) { const x = W(i * 14 + 6); for (let k = 0; k < 3; k++) { ctx.fillStyle = '#1e1e24'; ctx.fillRect(x, 72 - k * 3, 10, 3); ctx.fillStyle = k === 1 ? '#f4f4f4' : '#3a3a44'; ctx.fillRect(x, 72 - k * 3, 10, 1); } }
  ctx.restore();
  // Fahrbahn
  const ao = -(((camX * PPM) % 64) + 64) % 64;
  if (R.cruise) {                                                       // Landstrasse: 3–6 Spuren, gestrichelte Trennlinien
    for (let x = Math.round(ao) + sh - 64; x < RW_; x += 64) for (let y = CR_TOP; y < 126; y += 26) { const hh = Math.min(26, 126 - y); ctx.drawImage(_raceBG.asph, 0, 0, 64, hh, x, y, 64, hh); }
    ctx.fillStyle = '#c8ccd4'; ctx.fillRect(0, CR_TOP, RW_, 1); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, CR_TOP + 1, RW_, 1);
    for (const ly of CR_DIVIDERS) for (let i = Math.floor(camX / 6) - 1; i < camX / 6 + RW_ / PPM / 6 + 1; i++) {
      const x = W(i * 6); ctx.fillStyle = '#e4e6ec'; ctx.fillRect(x, ly, 3 * PPM, 1); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, ly + 1, 3 * PPM, 1);
    }
  } else {
    for (let x = Math.round(ao) + sh - 64; x < RW_; x += 64) { ctx.drawImage(_raceBG.asph, x, 75, 64, 20); ctx.drawImage(_raceBG.asph, x, 98, 64, 28); }
    ctx.fillStyle = '#c8ccd4'; ctx.fillRect(0, 95, RW_, 2); ctx.fillStyle = '#7a8090'; ctx.fillRect(0, 97, RW_, 1);
  }
  for (let i = Math.floor(camX / 4); i < camX / 4 + RW_ / PPM / 4 + 1; i++) { ctx.fillStyle = '#e8d44d'; ctx.fillRect(W(i * 4), 124, 18, 1); }
  // Burnout-Box (nass) und Startlinie
  if (!R.cruise) { ctx.fillStyle = 'rgba(20,30,50,0.45)'; ctx.fillRect(W(-16), 75, 11 * PPM, 20); ctx.fillRect(W(-16), 98, 11 * PPM, 26);
  ctx.fillStyle = '#f4f4f4'; ctx.fillRect(W(0), 75, 2, 20); ctx.fillRect(W(0), 98, 2, 26); }
  // Ziel
  const fx = W(R.D);
  for (let y = 75; y < 124; y += 2) for (let k = 0; k < 3; k++) { if (y >= 95 && y < 98) continue; ctx.fillStyle = ((y >> 1) + k) % 2 ? '#f4f4f4' : '#1a1c2c'; ctx.fillRect(fx + k * 2, y, 2, 2); }
  // Christmas-Tree-Pfosten an der Startlinie
  if (!R.cruise) { const x = W(0) - 6; ctx.fillStyle = '#2a2b33'; ctx.fillRect(x, 62, 3, 34); ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x - 3, 58, 9, 10); const lit = treeState(); ctx.fillStyle = lit.green ? '#38b764' : lit.red ? '#ff4b55' : lit.amber ? '#ffcd75' : '#333'; ctx.fillRect(x - 1, 60, 5, 5); }
  // Nacht: Szene abdunkeln, Flutlichtmasten mit Lichtkegeln
  if (NIGHT) {
    ctx.fillStyle = 'rgba(4,6,20,0.42)'; ctx.fillRect(0, 30 + bgDy, RW_, 96 - bgDy);
    ctx.save(); ctx.translate(0, bgDy);
    for (let i = Math.floor(camX / 40) - 1; i < camX / 40 + RW_ / PPM / 40 + 1; i++) {
      const x = W(i * 40 + 20);
      ctx.fillStyle = '#3a3e48'; ctx.fillRect(x, 26, 2, 40); ctx.fillStyle = '#fff8d0'; ctx.fillRect(x - 3, 24, 8, 2);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(lightCone('flood'), x + 1 - 30, 26, 60, 100); ctx.restore();
    }
    ctx.restore();
  }
  if (_raceBG.T.wet || (!R.cruise && (R.rainK || 0) > 0.3)) drawWetRoad(ctx, W, camX);
  if (R.cruise) drawCruiseWet(ctx, W, camX);
  { const TH = THEMES[_raceBG.T.scene]; if (TH && TH.front) { ctx.save(); ctx.translate(0, bgDy); if (NIGHT) ctx.filter = 'brightness(0.55) saturate(0.85)'; TH.front(ctx, W, camX, R.t); ctx.filter = 'none'; ctx.restore(); } }
  if (!R.cruise) { drawRubber(ctx, W, camX); drawScoreboard(ctx, W(R.D + 70)); } else cruiseDrawScenery(ctx, W);
  drawSpeedFx(ctx, W, camX);
  // Autos
  if (R.cruise) cruiseDrawCars(ctx, W, camX, sh);
  else {
    drawRaceCar(ctx, 'o', ov, W(ov.x), LANE_FAR);
    drawSmoke(ctx, 'o', camX, sh);
    if (R.ghost) drawGhost(ctx, W);
    drawRaceCar(ctx, 'p', pv, W(pv.x), LANE_NEAR);
    drawSmoke(ctx, 'p', camX, sh);
  }
  drawSpray(ctx);
  // Reifenstapel vorne (beim Cruisen: Leitpfosten)
  drawSpeedFxFront(ctx, W, camX);
  if (!R.cruise) for (let i = Math.floor(camX / 20); i < camX / 20 + RW_ / PPM / 20 + 1; i++) { const x = W(i * 20 + 11); for (let k = 0; k < 2; k++) { ctx.fillStyle = '#1e1e24'; ctx.fillRect(x, 123 - k * 2, 12, 2); ctx.fillStyle = k ? '#b13e53' : '#3a3a44'; ctx.fillRect(x, 123 - k * 2, 12, 1); } }
  if (_raceBG.T.snow) { ctx.fillStyle = '#f4f8fc'; ctx.fillRect(0, 124, RW_, 2); for (let x = 0; x < RW_; x += 3) ctx.fillRect(x, 123 - (((x + Math.round(camX * PPM)) >> 2) % 2), 2, 1); ctx.fillRect(0, 63, RW_, 3); }
  // Zielbogen
  if (fx > -30 && fx < RW_ + 30) {
    ctx.fillStyle = '#566c86'; ctx.fillRect(fx - 2, 44, 3, 32); ctx.fillRect(fx + 8, 44, 3, 82);
    for (let x = 0; x < 14; x++) for (let y = 0; y < 2; y++) { ctx.fillStyle = (x + y) % 2 ? '#f4f4f4' : '#1a1c2c'; ctx.fillRect(fx - 4 + x * 2 - 4, 40 + y * 2, 2, 2); }
    cxText(ctx, 'ZIEL', fx + 4, 33, '#ffcd75', 1, 'c', '#000');
  }
  // Gegner-Abstand, wenn ausserhalb
  const gap = ov.x - pv.x;
  if (!R.cruise && Math.abs(gap) > 7 && pv.launched) cxText(ctx, (gap > 0 ? '>> ' : '<< ') + Math.abs(gap).toFixed(1) + 'M', gap > 0 ? RW_ - 4 : 4, 80, gap > 0 ? '#ff7b8a' : '#a7f070', 1, gap > 0 ? 'r' : 'l', '#000');
  drawWeather(ctx, camX);
  if (R.cruise) cruiseWorldTop(ctx, W);
  drawFxLights(ctx, W, camX, R.t);
  drawFxFlare(ctx);
  if (typeof speedLinesFx === 'function' && SET.gfx !== 'low') speedLinesFx(ctx, R);
  if (typeof raceGrade === 'function' && carStyle() === 'real' && SET.gfx !== 'low') raceGrade(ctx);
  ctx.restore();
  RW_ = RW0;
  if (R.cruise) { cruiseDrawOverlay(ctx); cruiseDrawRadar(ctx, z, camX); }
  if (!R.cruise) drawTreeHUD(ctx);
  drawHUD(ctx);
  // Meldungen
  raceMsgDOM(R);
}

function drawRaceCar(ctx, who, v, frontX, groundY) {
  const R = RACE;
  const a = (((v.wheelAng % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
  const k16 = Math.floor(a / (Math.PI * 2) * 16) % 16;
  const braking = !!(R.cruise ? (who === 'p' && R.inp.brake) : (!v.launched || (who === 'p' ? R.p.fin || R.inp.brake : R.o.fin)));
  const [d, opt] = raceCarArgs(R, who, k16 / 16 * Math.PI * 2, braking);
  const night = opt.lights;
  const s = carLayers(d, opt);
  R.sprites[who] = s;
  const x0 = frontX - (s.ox + s.L), y0 = groundY - s.gy;
  if (who === 'p') R.pScr = { fx: frontX, gy: groundY, L: s.L, h: Math.max(...s.top) };
  if (x0 > RW_ + 10 || x0 + s.W < -10) return;
  drawChute(ctx, who === 'p' ? R.p : R.o, v, x0 + s.ox, groundY);
  // Räder (bei hohem Tempo verwischt, damit sie nicht „rückwärts“ flackern)
  const spin = (v.v / RW + (v.slip > 0.1 ? v.slip * 40 : 0)) / 60;             // Radumdrehung pro Bild
  ctx.drawImage(carWheelLayer(s, k16), x0, y0, s.W, s.H);
  if (spin > 0.18 && SET.gfx !== 'low') { ctx.globalAlpha = 0.5; ctx.drawImage(carWheelLayer(s, (k16 + 1) % 16), x0, y0, s.W, s.H); if (spin > 0.45) { ctx.globalAlpha = 0.33; ctx.drawImage(carWheelLayer(s, (k16 + 2) % 16), x0, y0, s.W, s.H); } ctx.globalAlpha = 1; }
  // Karosserie federt: hinten/vorne getrennt (in Streifen gezeichnet → leichtes Nicken)
  drawBodySprung(ctx, s, v, x0, y0, night);
  if (braking && v.v > 0.5 && (R.cruise || (who === 'p' ? R.p.fin : R.o.fin))) {                       // Bremslicht-Schein
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gx = x0 + s.ox, gyy = groundY - s.tailY - (v.zR || 0);
    const g = ctx.createRadialGradient(gx, gyy, 0, gx, gyy, 12); g.addColorStop(0, 'rgba(255,40,60,0.55)'); g.addColorStop(1, 'rgba(255,40,60,0)'); ctx.fillStyle = g; ctx.fillRect(gx - 12, gyy - 12, 24, 24); ctx.restore();
  }
  sprayEmit(R, who, v, s, x0, y0);
  // Spiegelung auf nasser Fahrbahn
  if (_raceBG.T.wet) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, groundY, RW_, who === 'p' ? 126 - groundY : 95 - groundY); ctx.clip();
    ctx.globalAlpha = 0.25; ctx.translate(0, groundY * 2); ctx.scale(1, -1); ctx.drawImage(s.cv, x0, y0, s.W, s.H); ctx.restore();
  }
  // Scheinwerferkegel bei Nacht
  if (night) {
    const hx = frontX, hy = y0 + s.gy - Math.round(BODIES[d.body].head[1] + (d.ride | 0) + 1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(lightCone('head'), hx, hy - 16, 70, 32); ctx.restore();
    fxLightPool(ctx, hx + 34, groundY - 1, 38, 5, '255,244,200', 0.24);                    // Lichtpfütze auf der Strasse
  }
  // Abgasflammen (Schalten) & NOS
  const ex = x0 + s.exhaust.x, ey = y0 + s.exhaust.y + (v.zR || 0);
  const fl = who === 'p' ? R.flame.p : R.flame.o;
  const fk = typeof flameK === 'function' ? flameK(who, fl) : 1;                         // 0 = nie (E-Auto, Serienauspuff, wenig Leistung) … 1 = starker Motor mit offenem Auspuff
  if (fk > 0 && ((fl > 0 && R._flS[who]) || (v.limiterT > 0.05 && Math.random() < 0.22 * fk))) {
    const len = fl > 0 ? 3 + 5.5 * fk * Math.min(1, fl / 0.1) : 2.5 + 3 * fk * Math.random();
    if (typeof drawExhaustFlame === 'function') drawExhaustFlame(ctx, ex, ey, len, 'fire');
  }
  if (v.nosT > 0) {
    if (typeof drawExhaustFlame === 'function') drawExhaustFlame(ctx, ex, ey, 6 + Math.random() * 3, 'nos');
    // Geschwindigkeitslinien
    if (who === 'p') for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(244,244,244,0.5)'; ctx.fillRect(Math.round(Math.random() * RW_), 60 + Math.round(Math.random() * 60), 14, 1); }
  }
  // Fahrtwind-Linien ab hohem Tempo (dezent)
  if (who === 'p' && v.v > 45 && !v.nosT && SET.gfx !== 'low') { const n = Math.min(5, (v.v - 45) / 10); for (let i = 0; i < n; i++) { ctx.fillStyle = 'rgba(244,244,244,0.18)'; ctx.fillRect(Math.round(Math.random() * RW_), 50 + Math.round(Math.random() * 74), 10 + Math.round(v.v / 8), 1); } }
}

/** Federung pro Auto: Feder-Dämpfer hinten und vorne, angeregt von Beschleunigung, Bremsen, Schalten und Fahrbahn */
function suspStep(v, dt, extra) {
  if (v.zR == null) { v.zR = v.zF = v.vR = v.vF = 0; v.aS = 0; v.pv = v.v; }
  const aRaw = dt > 0 ? (v.v - v.pv) / dt : 0; v.pv = v.v;
  v.aS += (clamp(aRaw, -14, 14) - v.aS) * clamp(dt * 10, 0, 1);                   // geglättete Längsbeschleunigung
  const A = v.aS;
  // Gas: hinten geht in die Knie, vorne kaum hoch · Bremsen: vorne taucht ein, hinten kommt etwas hoch
  const tR = A >= 0 ? clamp(A * 0.2, 0, 1.4) : clamp(A * 0.06, -0.7, 0);
  const tF = A >= 0 ? clamp(-A * 0.04, -0.4, 0) : clamp(-A * 0.17, 0, 1.6);
  const K = 85, C = 8.5;
  v.vR += (K * (tR - v.zR) - C * v.vR) * dt; v.zR += v.vR * dt;
  v.vF += (K * (tF - v.zF) - C * v.vF) * dt; v.zF += v.vF * dt;
  // Fahrbahn: feine Unebenheiten ab Tempo, Motor schüttelt im Stand
  if (extra && extra.idle) { const n = extra.idle * 14 * dt; v.vR += (Math.random() - 0.5) * n; v.vF += (Math.random() - 0.5) * n; }   // nur Motorschütteln im Stand
  v.zR = clamp(v.zR, -1.4, 2.2); v.zF = clamp(v.zF, -1.2, 2.5);
  // Kamera-Trägheit (Meter): eilt beim Beschleunigen nach, beim Bremsen vor
  const camT = clamp(A * 0.16, -1.3, 1.2);
  v.camOff = (v.camOff || 0) + (camT - (v.camOff || 0)) * clamp(dt * 1.3, 0, 1);
}
/** Karosserie in senkrechten Streifen zeichnen – jeder Streifen um die Federung hinten/vorne verschoben; dazu wandernde Lack-Spiegelung */
let _bodyFx = null;
function drawBodySprung(ctx, s, v, x0, y0, night) {
  const cv = s.bodyCv, Q = s.k, wr = s.wheels[0].x, wf = s.wheels[1].x;
  if (SET.gfx === 'low') { ctx.drawImage(cv, x0, y0 + Math.round(((v.zR || 0) + (v.zF || 0))) / 2, s.W, s.H); return; }   // Grafik niedrig: ohne Spiegelung und Nicken
  // Spiegelung: heller Streifen gleitet über den Lack. Einmal in 16 Stufen vorbereitet und danach nur kopiert (früher jedes Bild
  // neu berechnet – kostete viel Zeit). Tempo der Spiegelung begrenzt: bei hoher Geschwindigkeit flackerte sie sonst.
  const now = performance.now(), fdt = clamp((now - (v._shT || now)) / 1000, 0, 0.05); v._shT = now;
  v._sh = ((v._sh || 0) + Math.min(v.v || 0, 18) * fdt * PPM * (night ? 1.4 : 0.8)) % 1e6;
  const fx = bodySheen(s, Math.floor(((v._sh / (s.W * 1.6)) % 1) * 16), night);
  // Karosserie als EIN Stück neigen (Scherung): hinten um zR, vorne um zF verschoben – keine Stufen mehr
  const hq = (z, prev) => { const q = Math.round(z * 3) / 3; return prev != null && Math.abs(z - prev) < 0.25 ? prev : q; };   // feine Stufen + Hysterese gegen Flimmern
  v.qR = hq(v.zR || 0, v.qR); v.qF = hq(v.zF || 0, v.qF);
  const sl = (v.qF - v.qR) / Math.max(1, wf - wr), dy0 = v.qR - sl * wr;
  ctx.save(); ctx.translate(x0, y0 + dy0); ctx.transform(1, sl, 0, 1, 0, 0); ctx.drawImage(fx, 0, 0, s.W, s.H); ctx.restore();
}

const _sheenCache = new Map(); let _sheenUid = 0;
/** Karosserie mit Spiegelungs-Streifen in Stufe ph (0..15) – zwischengespeichert, höchstens 40 Bilder insgesamt */
function bodySheen(s, ph, night) {
  const id = s._uid || (s._uid = ++_sheenUid), key = id + '|' + ph + '|' + (night ? 1 : 0);
  let fx = _sheenCache.get(key);
  if (fx) { _sheenCache.delete(key); _sheenCache.set(key, fx); return fx; }
  const cv = s.bodyCv; fx = document.createElement('canvas'); fx.width = cv.width; fx.height = cv.height;
  const c = fx.getContext('2d'); c.drawImage(cv, 0, 0); c.globalCompositeOperation = 'source-atop';
  const per = fx.width * 1.6, x = ph / 16 * per - fx.width * 0.3, g = c.createLinearGradient(x, 0, x + fx.height * 0.9, fx.height), al = night ? 0.22 : 0.13;
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, `rgba(255,255,255,${al})`); g.addColorStop(0.55, `rgba(255,255,255,${al})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, fx.width, fx.height);
  _sheenCache.set(key, fx); while (_sheenCache.size > 40) _sheenCache.delete(_sheenCache.keys().next().value);
  return fx;
}
/** Lichtkegel (Flutlicht / Scheinwerfer) – einmal gezeichnet, dann nur kopiert */
const _coneCache = {};
function lightCone(kind) {
  if (_coneCache[kind]) return _coneCache[kind];
  const cv = document.createElement('canvas');
  if (kind === 'flood') {
    cv.width = 60; cv.height = 100; const ctx = hdCtx(cv); ctx.fillStyle = 'rgba(255,240,190,0.07)';
    for (let y = 0; y < 100; y++) { const w = 4 + y * 0.55; ctx.fillRect(Math.round(30 - w / 2), y, Math.round(w), 1); }
  } else {
    cv.width = 70; cv.height = 32; const ctx = hdCtx(cv);
    for (let i = 0; i < 70; i++) { const h = 1 + i * 0.22; ctx.fillStyle = 'rgba(255,244,200,' + (0.22 * (1 - i / 70)).toFixed(3) + ')'; ctx.fillRect(i, Math.round(16 - h / 2 + i * 0.12), 1, Math.round(h)); }
  }
  return (_coneCache[kind] = cv);
}


/** Zustand der Startampel */
function treeState() {
  const R = RACE, t = R.t;
  const s = { pre: R.phase !== 'prestage' && (R.phase !== 'staging' || R.pv.x > -2.5), stage: R.phase === 'tree' || R.phase === 'race' || (R.phase === 'staging' && R.pv.x > -0.3), amber: 0, green: false, red: R.p.foul };
  if (R.treeT != null) { s.amber = t >= R.treeT + 1.0 ? 3 : t >= R.treeT + 0.5 ? 2 : t >= R.treeT ? 1 : 0; s.green = t >= R.greenT && !R.p.foul; }
  if (R.greenT && t > R.greenT + 0.6 && R.pv.launched) s.amber = 0;
  return s;
}
function drawTreeHUD(ctx) {
  const R = RACE;
  if (R.pv.launched && R.t - (R.p.launchT || 0) > 2.5) return;
  const s = treeState(), cx = RW_ / 2, y0 = 4;
  ctx.fillStyle = 'rgba(13,15,26,0.85)'; ctx.fillRect(cx - 17, y0 - 2, 34, R.p.react != null || R.o.react != null ? 72 : 64);
  const rt = r => r == null ? '' : (r < 1 ? r.toFixed(3).slice(1) : r.toFixed(2));
  cxText(ctx, rt(R.o.react), cx - 9, y0 + 62, '#ffcd75', 1, 'c'); cxText(ctx, rt(R.p.react), cx + 9, y0 + 62, R.p.react != null && R.p.react < 0.2 ? '#a7f070' : '#ffcd75', 1, 'c');
  ctx.fillStyle = '#2a2b33'; ctx.fillRect(cx - 1, y0, 2, 52);
  const lamp = (x, y, on, col, r = 3) => { if (on) { ctx.globalAlpha = 0.35; ctxDisc(ctx, x, y, r + 2, col); ctx.globalAlpha = 1; } ctxDisc(ctx, x, y, r, on ? col : '#33343f'); if (on) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 1, 1); } };
  for (const side of [-1, 1]) {
    const x = cx + side * 9;
    const isP = side === 1;
    const v = isP ? R.pv : R.ov;
    const pre = R.phase !== 'prestage' && v.x > -2.5, stg = R.phase === 'tree' || R.phase === 'race' || v.x > -0.3;
    lamp(x - 3, y0 + 3, pre, '#fff0b0', 1.5); lamp(x + 3, y0 + 3, pre, '#fff0b0', 1.5);
    lamp(x - 3, y0 + 8, stg, '#fff0b0', 1.5); lamp(x + 3, y0 + 8, stg, '#fff0b0', 1.5);
    for (let i = 0; i < 3; i++) lamp(x, y0 + 17 + i * 8, s.amber === i + 1, '#ffcd75');
    const foul = isP ? R.p.foul : R.o.foul;
    lamp(x, y0 + 41, s.green && !foul && R.t >= R.greenT, '#38e070');
    lamp(x, y0 + 49, foul, '#ff3040');
  }
  cxText(ctx, 'KI', cx - 9, y0 + 55, '#94b0c2', 1, 'c');
  cxText(ctx, 'DU', cx + 9, y0 + 55, '#94b0c2', 1, 'c');
}

const G_A0 = Math.PI * 0.8, G_A1 = Math.PI * 2.2;          // Skalenbereich der Rundinstrumente
// Instrumente sitzen IM Bild, unten in der Mitte (wie im Cockpit-Overlay eines Rennspiels)
const HUD_RPM = { x: 133, r: 25 }, HUD_SPD = { x: 187, r: 25 }, HUD_CY = 152;
/** Statische Instrumenten-Ebene (Zifferblätter mit Chromring, Skalen) – einmal pro Rennen gezeichnet */
function buildHUDLayer(R) {
  const c = R.pc, E = c.E, y0 = HUD_Y, cy = HUD_CY;
  const cv = document.createElement('canvas'); cv.width = RW_; cv.height = RH_ - y0;
  const ctx = hdCtx(cv, 3); ctx.translate(0, -y0);
  const face = (cx, r, max, redFrom, ticks, lab, label) => {
    // Chromring mit Schatten, dann dunkles Zifferblatt mit leichtem Verlauf
    ctxDisc(ctx, cx, cy + 1.5, r + 3, 'rgba(0,0,0,0.45)');
    const g = ctx.createLinearGradient(cx, cy - r - 3, cx, cy + r + 3); g.addColorStop(0, '#e8ecf2'); g.addColorStop(0.5, '#7a808c'); g.addColorStop(1, '#2a2e38');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r + 2.5, 0, Math.PI * 2); ctx.fill();
    const f = ctx.createRadialGradient(cx, cy - r * 0.4, 2, cx, cy, r); f.addColorStop(0, '#2a2e3c'); f.addColorStop(1, '#08090f');
    ctx.fillStyle = f; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.lineCap = 'butt';
    ctx.strokeStyle = '#c0283a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r - 2, G_A0 + (G_A1 - G_A0) * Math.min(1, redFrom / max), G_A1); ctx.stroke();
    for (let i = 0; i <= ticks * 2; i++) {
      const fr = i / (ticks * 2), a = G_A0 + (G_A1 - G_A0) * fr, big = i % 2 === 0;
      ctx.strokeStyle = fr * max >= redFrom ? '#ff5a64' : '#f0f2f6'; ctx.lineWidth = big ? 1 : 0.5;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - (big ? 5 : 3.5)), cy + Math.sin(a) * (r - (big ? 5 : 3.5))); ctx.lineTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5)); ctx.stroke();
      const t = big ? lab(i / 2) : '';
      if (t) cxText(ctx, t, cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10) - 1.75, fr * max >= redFrom ? '#ff8a92' : '#d8dce4', 1, 'c');
    }
    ctx.restore();
    cxText(ctx, label, cx, cy + 17, '#7a8498', 1, 'c');
    // Glasreflex oben links
    ctx.save(); ctx.globalAlpha = 0.08; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx - r * 0.3, cy - r * 0.45, r * 0.55, r * 0.28, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  };
  const redK = E.red / 1000, gMax = Math.ceil(redK + 0.5), stepR = gMax > 10 ? 2 : 1;
  face(HUD_RPM.x, HUD_RPM.r, gMax, redK, gMax, i => i % stepR ? '' : String(i), 'RPM');
  const maxK = Math.max(200, Math.ceil((c.top + 20) / 50) * 50);
  const every = maxK >= 400 ? 4 : 2;
  face(HUD_SPD.x, HUD_SPD.r, maxK, maxK * 2, 10, i => i % every ? '' : String(Math.round(maxK * i / 10)), 'KM/H');
  // Gang-Anzeige zwischen den Instrumenten
  ctx.fillStyle = '#0a0b12'; ctx.fillRect(150, 163, 20, 15); ctx.strokeStyle = '#4a5064'; ctx.lineWidth = 1; ctx.strokeRect(150.5, 163.5, 19, 14);
  return { cv, gMax, redK, maxK };
}

/** Nadel eines Rundinstruments (glatte Linie) */
function hudNeedle(ctx, cx, cy, r, f, col) {
  const a = G_A0 + (G_A1 - G_A0) * clamp(f, 0, 1.03), ca = Math.cos(a), sa = Math.sin(a);
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - ca * 3 + 0.5, cy - sa * 3 + 0.5); ctx.lineTo(cx + ca * (r - 3) + 0.5, cy + sa * (r - 3) + 0.5); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx - ca * 3, cy - sa * 3); ctx.lineTo(cx + ca * (r - 3), cy + sa * (r - 3)); ctx.stroke();
  ctx.restore();
  ctxDisc(ctx, cx, cy, 2.5, '#c8ccd4'); ctxDisc(ctx, cx, cy, 1, '#566c86');
}

/** Vordergrund unter der Fahrbahn: Randstreifen und Bankett laufen mit (statt einer Anzeige-Leiste) */
function drawRaceForeground(ctx, R) {
  const y0 = HUD_Y, camX = R.pv.x - (R.cruise ? RW0 * 0.34 : 170) / PPM - (R.pv.camOff || 0);
  const ao = -(((camX * PPM) % 64) + 64) % 64;
  for (let x = Math.round(ao) - 64; x < RW0; x += 64) { ctx.drawImage(_raceBG.asph, x, y0, 64, 26); ctx.drawImage(_raceBG.asph, x, y0 + 26, 64, 28); }
  ctx.fillStyle = 'rgba(6,8,14,0.5)'; ctx.fillRect(0, y0, RW0, RH_ - y0);
  for (let i = Math.floor(camX / 2) - 1; i < camX / 2 + RW0 / PPM / 2 + 1; i++) {          // rot-weisser Randstein
    const x = Math.round((i * 2 - camX) * PPM * 2) / 2; ctx.fillStyle = i % 2 ? '#d8dce4' : '#b8283a'; ctx.fillRect(x, y0, 2 * PPM, 3);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, y0 + 3, RW0, 2);
  if (_raceBG.T.night) { ctx.fillStyle = 'rgba(4,6,20,0.35)'; ctx.fillRect(0, y0, RW0, RH_ - y0); }
}

/** Cockpit-Anzeigen im Bild: Drehzahlmesser, Tacho, Gang, Schaltlichter (+ NOS, Zeit, Reifen nur wenn sinnvoll) */
function drawHUD(ctx) {
  const R = RACE, v = R.pv, c = R.pc, E = c.E;
  const y0 = HUD_Y, cy = HUD_CY;
  drawRaceForeground(ctx, R);
  if (!R.hud) R.hud = buildHUDLayer(R);
  const H = R.hud;
  ctx.drawImage(H.cv, 0, y0, RW_, RH_ - y0);
  const dt = clamp(R.t - (R.hudT == null ? R.t : R.hudT), 0, 0.1); R.hudT = R.t;
  const k = 1 - Math.exp(-dt * 24);
  R.rpmD = R.rpmD == null ? v.rpm : lerp(R.rpmD, v.rpm, k);
  R.kmhD = R.kmhD == null ? v.v * 3.6 : lerp(R.kmhD, v.v * 3.6, k);
  const rpm = R.rpmD, kmh = R.kmhD, u = rpm / E.red;
  const sc = H.redK / H.gMax;
  if (!v.launched && !E.isEV) {                                                       // grüner Startbereich
    const z = launchZone(c);
    ctx.save(); ctx.strokeStyle = '#38e070'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.arc(HUD_RPM.x, cy, HUD_RPM.r - 6.5, G_A0 + (G_A1 - G_A0) * (z.c - z.w) * sc, G_A0 + (G_A1 - G_A0) * (z.c + z.w) * sc); ctx.stroke(); ctx.restore();
  }
  if (v.launched && !E.isEV && v.gear < E.ratios.length) {                           // Perfekt-Schaltbereich
    ctx.save(); ctx.strokeStyle = u >= SHIFT_PERFECT ? '#a7f070' : '#2f8a48'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.arc(HUD_RPM.x, cy, HUD_RPM.r - 6.5, G_A0 + (G_A1 - G_A0) * SHIFT_PERFECT * sc, G_A0 + (G_A1 - G_A0) * sc); ctx.stroke(); ctx.restore();
  }
  hudNeedle(ctx, HUD_RPM.x, cy, HUD_RPM.r, rpm / 1000 / H.gMax, '#ff6a3c');
  hudNeedle(ctx, HUD_SPD.x, cy, HUD_SPD.r, kmh / H.maxK, '#ff6a3c');
  const lim = v.limiterT > 0.05, zone = v.launched && !E.isEV && u >= SHIFT_PERFECT && v.gear < E.ratios.length;
  // Zahlen in den Instrumenten
  cxText(ctx, String(Math.round(rpm / 10) * 10), HUD_RPM.x, cy + 9, lim ? '#ff4b55' : zone ? '#a7f070' : '#e8ecf2', 1, 'c');
  cxText(ctx, String(Math.round(kmh)), HUD_SPD.x, cy + 9, '#73eff7', 1, 'c');
  if (E.lag) cxText(ctx, (v.boost * (E.indMul - 1) * 2.2).toFixed(1) + ' BAR', 124, y0 - 6, v.boost > 0.5 ? '#73eff7' : '#94b0c2', 1, 'r', '#000');   // links neben den Schaltlichtern
  // Schaltlichter über den Instrumenten
  for (let i = 0; i < 10; i++) {
    const on = u >= 0.7 + i * (SHIFT_PERFECT - 0.7) / 10;
    const col = zone ? '#41a6f6' : i < 4 ? '#38e070' : i < 7 ? '#ffcd75' : '#ff4b55';
    const blink = (lim || u > 0.995) && Math.floor(R.t * 16) % 2;
    ctxDisc(ctx, 128 + i * 7.1, y0 - 3, 2.2, on && !blink ? (lim ? '#ff4b55' : col) : 'rgba(20,22,32,0.85)');
  }
  // Gang
  if (zone && Math.floor(R.t * 8) % 2) { ctx.fillStyle = '#1e4a2a'; ctx.fillRect(151, 164, 18, 13); }
  cxText(ctx, E.isEV ? 'D' : (v.launched ? String(v.gear) : 'N'), 160, 166, v.shiftT > 0 ? '#566c86' : zone ? '#a7f070' : '#ffcd75', 2, 'c');
  // Zeit (Drag Race) bzw. Strecke (Cruisen) oben rechts über dem Tacho
  const el = v.launched ? R.t - R.p.launchT : 0;
  if (R.cruise) cxText(ctx, (v.x / 1000).toFixed(1) + ' KM' + (R.auto ? ' AUTO' : ''), 216, y0 + 4, '#a7f070', 1, 'l', '#000');
  else if (v.launched || R.p.et) cxText(ctx, (R.p.et || el).toFixed(2) + ' S', 216, y0 + 4, '#a7f070', 1, 'l', '#000');
  // NOS nur, wenn eingebaut
  if (c.nos) {
    const fill = typeof nosFill === 'function' ? nosFill(v) : v.nosUsed ? clamp(v.nosT / c.nos.dur, 0, 1) : 1;
    { const nb = $('#rb-nos'); if (nb && nb._f !== Math.round(fill * 40)) { nb._f = Math.round(fill * 40); nb.style.setProperty('--nf', (fill * 100).toFixed(0) + '%'); nb.classList.toggle('empty', fill <= 0); } }
    ctx.fillStyle = '#05060c'; ctx.fillRect(216, y0 + 13, 26, 5);
    ctx.fillStyle = v.nosT > 0 ? (Math.floor(R.t * 10) % 2 ? '#73eff7' : '#3b5dc9') : '#3b5dc9'; ctx.fillRect(217, y0 + 14, Math.round(fill * 24), 3);
    cxText(ctx, 'NOS', 245, y0 + 13, fill > 0 ? '#73eff7' : '#566c86', 1, 'l');
  }
  // Reifentemperatur nur vor dem Start (Burnout)
  if (!v.launched && !R.cruise) {
    ctx.fillStyle = '#05060c'; ctx.fillRect(78, y0 + 4, 30, 5);
    for (let i = 0; i < 14; i++) { const f = i / 14; if (f > v.heat / 1.1) break; ctx.fillStyle = f < 0.55 ? '#3b5dc9' : f < 0.82 ? '#38b764' : '#b13e53'; ctx.fillRect(79 + i * 2, y0 + 5, 1.5, 3); }
    cxText(ctx, 'REIFEN', 76, y0 + 4, v.heat > 0.6 && v.heat < 0.92 ? '#a7f070' : '#94b0c2', 1, 'r', '#000');
  }
}

// ---------- Ergebnis ----------
function showRaceResult() {
  const R = RACE; R.resultShown = true;
  if (R.cfg.duel && typeof duelRoundOver === 'function') { S.stats.races++; return duelRoundOver(playerWins(), { R }); }
  const win = playerWins(), cfg = R.cfg;
  const p = R.p, o = R.o;
  let reward = '';
  S.stats.races++;
  if (win) {
    S.stats.wins++;
    if (cfg.oppId) { S.stats.beat = S.stats.beat || {}; S.stats.beat[cfg.oppId] = (S.stats.beat[cfg.oppId] || 0) + 1; if (OPPONENTS.some(x => x.id === cfg.oppId) && !cfg.weekly) oppWinMark(cfg.oppId); }
    S.money += cfg.prize; addXP(cfg.xp); if (cfg.rep) addRep(cfg.rep);
    if (cfg.weekly && !(S.weekly || {})[cfg.weekly]) { S.weekly = S.weekly || {}; S.weekly[cfg.weekly] = 1; S.gems = (S.gems || 0) + 15; toast(`${ico('date')} <b>Wochen-Event gewonnen!</b> +15 Diamanten`, 'good', 5000); }
    reward = `${cfg.prize ? `<div class="good">+${fmtMoney(cfg.prize)}</div>` : ''}<div class="good">+${cfg.xp} XP${cfg.rep ? ` · +${cfg.rep} Ruf` : ''}</div>`;
  } else { addXP(Math.round(cfg.xp * 0.25)); reward = `<div class="muted">+${Math.round(cfg.xp * 0.25)} XP fürs Mitmachen</div>`; }
  if (!p.foul && p.et) {
    if (cfg.dist === 'quarter' && (!S.stats.best14 || p.et < S.stats.best14)) S.stats.best14 = p.et;
    if (p.t18 && (!S.stats.best18 || p.t18 < S.stats.best18)) S.stats.best18 = p.t18;
    if (p.react != null && (!S.stats.react || p.react < S.stats.react)) S.stats.react = p.react;
  }
  if (p.blown && cfg.player.salvageId && S.salvage) {
    const o = S.salvage.owned.find(x => x.id === cfg.player.salvageId);
    if (o) { o.cond = Math.max(5, o.cond - 15); svSyncWear(o); }
  }
  const leagueTxt = cfg.league ? leagueAfterRace(cfg, p, o) : '';
  const careerTxt = careerAfterRace(cfg, win);
  const ghostTxt = ghostSave(R), wearTxt = wearAfter(R), mg = finishMargin(R);
  // Bestzeiten-Tafel je Strecke und Distanz
  let newRec = false;
  if (!p.foul && !p.blown && p.et && !cfg.cruise) {
    S.records = S.records || {}; const rk = cfg.track + '|' + (cfg.dist || 'quarter'), old = S.records[rk];
    if (!old || p.et < old.et) { S.records[rk] = { et: +p.et.toFixed(3), trap: Math.round(p.trap || 0), car: cfg.player.name || '', ps: R.pc.ps, day: S.day, prev: old ? old.et : null }; newRec = true; }
  }
  { const pf = p.shifts.filter(s => s === 'perfect').length; S.stats.perfShifts = (S.stats.perfShifts || 0) + pf; if (p.shifts.length >= 5 && pf === p.shifts.length && !p.foul) S.stats.perfAll = 1; }
  if (typeof chalEvent === 'function') chalEvent('race', { win, R });
  checkAchievements();
  const fmt = v => v != null ? v.toFixed(3) + ' s' : '–';
  const perf = p.shifts.filter(s => s === 'perfect').length;
  const box = document.createElement('div');
  box.className = 'ov';
  box.style.position = 'absolute';
  // Ergebnis: grosser Sieger, beide Autos nebeneinander, Belohnungen nacheinander eingeblendet, Zeitzettel zum Aufklappen
  const side = (who, isP) => {
    const rec = isP ? p : o, c = isP ? cfg.player : cfg.opp, won = isP ? win : !win;
    const t = rec.foul ? 'ROT' : rec.blown ? 'DEFEKT' : rec.et ? rec.et.toFixed(3) + ' s' : '–';
    return `<div class="rr-side ${won ? 'win' : ''}">
      <div class="rr-who">${isP ? 'DU' : cfg.oppId && OPP_INFO[cfg.oppId] ? faceImg(cfg.oppId, 22) : ''} ${esc(isP ? c.name : c.name || 'Gegner')}${won ? ' ' + ico('trophy') : ''}</div>
      <img src="${carThumbURL(c.design, c.brand)}" alt="">
      <div class="rr-et">${t}</div>
      <div class="rr-sub">${rec.trap ? Math.round(rec.trap) + ' km/h im Ziel' : ''}${rec.react != null && !rec.foul ? ' · R/T ' + rec.react.toFixed(3) : ''}</div></div>`;
  };
  const pills = [];
  if (newRec) pills.push(['trophy', 'Neue Bestzeit auf dieser Strecke!', 'g']);
  if (win) { if (cfg.prize) pills.push(['money', `+<b data-count="${cfg.prize}" data-money="1">${fmtMoney(cfg.prize)}</b>`, 'g']); pills.push(['level', `+<b data-count="${cfg.xp}">${cfg.xp}</b> XP`, 'g']); if (cfg.rep) pills.push(['rep', '+' + cfg.rep + ' Ruf', 'g']); }
  else pills.push(['level', '+' + Math.round(cfg.xp * 0.25) + ' XP fürs Mitmachen', '']);
  if (p.launchQ && p.launchQ !== 'auto') pills.push(['race', 'Start: ' + ({ perfect: 'perfekt', high: 'zu viel Gas', low: 'zu wenig Drehzahl' })[p.launchQ], p.launchQ === 'perfect' ? 'g' : 'y']);
  if (p.shifts.length) pills.push(R.pc.E.auto ? ['star', `Automatik: ${p.shifts.length} Schaltungen`, ''] : ['star', `Perfekt geschaltet: ${perf} / ${p.shifts.length}`, perf === p.shifts.length ? 'g' : '']);
  if (p.t100) pills.push(['date', '0–100: ' + p.t100.toFixed(2) + ' s', '']);
  box.innerHTML = `<div class="mbox small rr">
    <div class="rr-head ${win ? 'win' : 'lose'}">${win ? 'SIEG!' : 'NIEDERLAGE'}${mg != null && !p.foul && !o.foul ? `<small>${win ? 'vorne' : 'hinten'} um ${Math.abs(mg).toFixed(3)} s${R.photo ? ' · FOTOFINISH' : ''}</small>` : ''}</div>
    ${p.blown ? '<div class="bad" style="margin:4px;text-align:center">💥 MOTORSCHADEN – ausgeschieden! Der Wagen hat 15 % Zustand verloren.</div>' : ''}
    <div class="rr-vs">${side('p', true)}<div class="rr-x">VS</div>${side('o', false)}</div>
    ${rrCompareHTML(R)}
    <div class="rr-pills">${pills.map(([ic, txt, c], i) => `<span class="rr-pill ${c}" style="animation-delay:${0.25 + i * 0.18}s">${ico(ic)} ${txt}</span>`).join('')}</div>
    ${cfg.oppId && OPP_INFO[cfg.oppId] ? `<div class="flex rr-quote">${faceImg(cfg.oppId, 34)}<i>„${esc(oppQuote(cfg.oppId, win ? 'lose' : 'win'))}“</i></div>` : ''}
    <div class="rr-extra">${ghostTxt}${wearTxt}</div>${leagueTxt}${careerTxt}
    <details class="rr-slip"><summary>Zeitzettel anzeigen</summary>${timeslipHTML(R, win, mg)}</details>
    ${(R.shareCode = typeof gduelCode === 'function' ? gduelCode(R) : null) ? `<div class="flex" style="justify-content:center;margin:4px 0"><button class="btn yellow" data-act="gduelShare">${ico('race')} Als Geister-Duell teilen</button></div>` : ''}
    <div class="flex rr-btns"><button class="btn green big ${cfg.league ? 'hidden' : ''}" id="rr-again">Nochmal${cfg.fee ? ' (' + fmtMoney(cfg.fee) + ')' : ''}</button><span class="sp"></span><button class="btn gray big" id="rr-back">Weiter</button></div></div>`;
  $('#race').appendChild(box);
  rrCountUp(box);
  $('#rr-back').onclick = () => endRace(false);
  $('#rr-again').onclick = () => {
    if (S.money < cfg.fee) { toast('Zu wenig Geld für das Startgeld.', 'bad'); return; }
    S.money -= cfg.fee; const c2 = cfg; endRace(false, true); startRace(c2);
  };
  saveGame();
}

function endRace(quit, silent) {
  const R = RACE; if (!R) return;
  if (typeof sirenOn === 'function') sirenOn(false);
  cancelAnimationFrame(R.raf); clearTimeout(R.loadTO);
  if (R.cruise) { const km = R.pv.x / 1000; if (km >= 0.5) addXP(Math.min(150, Math.round(km * 12))); toast(`${ico('car')} Cruise beendet: ${km.toFixed(1)} km · Spitze ${Math.round(R.vmax || 0)} km/h · ${R.passed || 0} überholt${R.crashes ? ' · ' + R.crashes + '× angestossen' : ''}`, 'good', 5000); }
  else if (quit && !R.resultShown && !R.cfg.duel) { S.stats.races++; toast('Rennen aufgegeben.', 'bad'); }
  audioStop();
  RACE = null;
  const el = $('#race'); if (el) el.remove();
  if (!silent) { updateTopbar(true); if (curTab === 'race') rerender(); }
  if (R.cfg.duel && !silent && typeof duelAfterEnd === 'function') duelAfterEnd(!!quit && !R.resultShown);
}

// ---------- Dragstrip-Details: Gummi, Anzeigetafel, Bremsschirm, Zeitzettel ----------
/** Gummi auf der Bahn: dunkle Startzone (viele Starts vorher) + eigene Spuren dieses Rennens */
function drawRubber(ctx, W, camX) {
  const R = RACE;
  for (const gy of [LANE_FAR, LANE_NEAR]) {
    const x0 = W(-16), x1 = W(160);
    if (x1 < 0 || x0 > RW_) continue;
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(8,8,10,0.7)'); g.addColorStop(0.15, 'rgba(8,8,10,0.55)'); g.addColorStop(1, 'rgba(8,8,10,0)');
    ctx.fillStyle = g; ctx.fillRect(Math.max(0, x0), gy - 4, Math.min(RW_, x1) - Math.max(0, x0), 4);
  }
  ctx.fillStyle = 'rgba(6,6,8,0.6)';
  for (const who of ['p', 'o']) {
    const gy = who === 'p' ? LANE_NEAR : LANE_FAR;
    for (const k of R.marks[who]) { const x = W(k / 6); if (x >= -2 && x <= RW_ + 2) ctx.fillRect(x, gy - 2, 2, 2); }
  }
  void camX;
}
/** Anzeigetafel hinter dem Ziel: Zeit und Geschwindigkeit je Bahn, Siegerlampe */
function drawScoreboard(ctx, x) {
  const R = RACE;
  if (x < -80 || x > RW_ + 10) return;
  ctx.fillStyle = '#3a3e48'; ctx.fillRect(x + 6, 44, 3, 22); ctx.fillRect(x + 62, 44, 3, 22);
  ctx.fillStyle = '#0b0c12'; ctx.fillRect(x, 18, 72, 28); ctx.fillStyle = '#566c86'; ctx.fillRect(x, 18, 72, 1); ctx.fillRect(x, 45, 72, 1);
  const both = (R.p.fin || R.p.foul || R.p.blown) && (R.o.fin || R.o.foul);
  const win = both ? playerWins() : null;
  const row = (rec, y, name, isP) => {
    cxText(ctx, name, x + 3, y, '#94b0c2', 1);
    if (rec.foul) { cxText(ctx, 'ROT', x + 40, y, '#ff4b55', 1, 'c'); return; }
    if (rec.et) { cxText(ctx, rec.et.toFixed(3), x + 44, y, '#ffcd75', 1, 'r'); cxText(ctx, String(Math.round(rec.trap)), x + 62, y, '#ff7b8a', 1, 'r'); }
    const lit = win != null && (isP ? win : !win);
    ctxDisc(ctx, x + 67, y + 2, 2, lit ? '#fff0a0' : '#2a2b33');
  };
  row(R.o, 22, 'KI', false); row(R.p, 33, 'DU', true);
}
const chuteOpen = rec => rec.chuteT != null && RACE && RACE.t >= rec.chuteT;
/** Bremsschirm hinter schnellen Autos (ab 230 km/h im Ziel) */
function drawChute(ctx, rec, v, rearX, groundY) {
  const R = RACE;
  if (!chuteOpen(rec) || v.v < 0.5) return;
  const k = clamp((R.t - rec.chuteT) / 0.45, 0, 1), ax = rearX, ay = groundY - 9;
  const cx = ax - 10 - 22 * k, cy = ay - 4 + Math.round(Math.sin(R.t * 18) * 0.6), rr = 2 + 7 * k;
  ctx.fillStyle = '#2a2b33';
  for (let i = 0; i <= 12; i++) { const t = i / 12; ctx.fillRect(Math.round(lerp(ax, cx + 2, t)), Math.round(lerp(ay, cy - rr * 0.7, t)), 1, 1); ctx.fillRect(Math.round(lerp(ax, cx + 2, t)), Math.round(lerp(ay, cy + rr * 0.7, t)), 1, 1); }
  for (let y = -rr; y <= rr; y++) {
    const w = Math.round(Math.sqrt(Math.max(0, rr * rr - y * y)) * 0.8) + 1;
    ctx.fillStyle = (Math.floor((y + rr) / 2) % 2) ? '#f4f4f4' : '#d82838';
    ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w + 1, 1);
  }
}
/** Zeitzettel wie an echten Dragstrips */
/** Vergleich Du gegen Gegner: pro Wert ein Balken, der bessere Wert leuchtet */
function rrCompareHTML(R) {
  const p = R.p, o = R.o, D = R.D, rows = [];
  const add = (label, a, b, unit, lowerBetter, dec) => { if (a == null || b == null || !isFinite(a) || !isFinite(b)) return; rows.push({ label, a, b, unit, lowerBetter, dec }); };
  if (!p.foul && !o.foul) add('Reaktion', p.react, o.react, 's', true, 3);
  if (D >= 201) add('1/8 Meile', p.t18, o.t18, 's', true, 2);
  add(D >= 402 ? (D > 403 ? distOf(R.cfg.dist).short : '1/4 Meile') : 'Ziel', p.et, o.et, 's', true, 3);
  add('Endtempo', p.trap, o.trap, 'km/h', false, 0);
  if (!rows.length) return '';
  return `<div class="rr-cmp"><div class="rr-cmph"><span>DU</span><span></span><span>GEGNER</span></div>${rows.map(r => {
    const pw = r.lowerBetter ? r.a <= r.b : r.a >= r.b, mx = Math.max(r.a, r.b) || 1;
    const fa = r.lowerBetter ? Math.min(r.a, r.b) / r.a : r.a / mx, fb = r.lowerBetter ? Math.min(r.a, r.b) / r.b : r.b / mx;
    const v = x => x.toFixed(r.dec) + (r.unit === 's' ? ' s' : ' ' + r.unit);
    return `<div class="rr-row"><div class="rr-bar l ${pw ? 'best' : ''}"><i style="width:${Math.round(fa * 100)}%"></i><b>${v(r.a)}</b></div>
      <div class="rr-lab">${r.label}</div><div class="rr-bar r ${!pw ? 'best' : ''}"><i style="width:${Math.round(fb * 100)}%"></i><b>${v(r.b)}</b></div></div>`;
  }).join('')}</div>`;
}
/** Belohnungen zählen hoch */
function rrCountUp(root) {
  root.querySelectorAll('[data-count]').forEach((el, i) => {
    const end = +el.dataset.count, money = !!el.dataset.money, t0 = performance.now() + 350 + i * 180, dur = 900;
    const tick = now => { const u = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - u, 3), v = Math.round(end * e);
      el.textContent = money ? fmtMoney(v) : String(v); if (u < 1 && el.isConnected) requestAnimationFrame(tick); };
    el.textContent = money ? fmtMoney(0) : '0'; requestAnimationFrame(tick);
  });
}
function timeslipHTML(R, win, mg) {
  const p = R.p, o = R.o, D = R.D;
  const f3 = v => v != null ? v.toFixed(3) : '—', kmh = v => v ? Math.round(v) + '' : '—';
  const rows = [['R/T', o.foul ? 'ROT' : f3(o.react), p.foul ? 'ROT' : f3(p.react)], ['18 m (60 ft)', f3(o.t60), f3(p.t60)], ['100 m (330 ft)', f3(o.t330), f3(p.t330)]];
  if (D >= 201) rows.push(['1/8 MEILE', f3(o.t18), f3(p.t18)], ['1/8 KM/H', kmh(o.v18), kmh(p.v18)]);
  if (D >= 402) rows.push(['305 m (1000 ft)', f3(o.t1000), f3(p.t1000)], ['1/4 MEILE', f3(o.t14), f3(p.t14)], ['1/4 KM/H', kmh(o.v14), kmh(p.v14)]);
  if (D > 403) rows.push([distOf(R.cfg.dist).short.toUpperCase(), f3(o.et), f3(p.et)], ['ZIEL KM/H', kmh(o.trap), kmh(p.trap)]);
  const tr = rows.map(([a, b, c]) => `<tr><td style="text-align:left;padding:1px 6px">${a}</td><td style="text-align:right;padding:1px 6px">${b}</td><td style="text-align:right;padding:1px 6px;font-weight:bold">${c}</td></tr>`).join('');
  const day = S ? S.day : 1;
  return `<div style="background:#f3efe2;color:#1d1d22;font:13px/1.35 'Courier New',monospace;margin:6px 4px;padding:8px 6px;border-top:2px dashed #9a9488;border-bottom:2px dashed #9a9488;box-shadow:0 3px 8px rgba(0,0,0,.35)">
    <div style="text-align:center;font-weight:bold;letter-spacing:1px">${esc(_raceBG.T.name.toUpperCase())}</div>
    <div style="text-align:center;font-size:11px;margin-bottom:4px">ZEITZETTEL · TAG ${day} · ${distOf(R.cfg.dist).short.toUpperCase()}</div>
    <table style="width:100%;border-collapse:collapse"><tr style="border-bottom:1px solid #9a9488"><th style="text-align:left;padding:1px 6px"></th><th style="text-align:right;padding:1px 6px">LINKS</th><th style="text-align:right;padding:1px 6px">RECHTS</th></tr>
    <tr><td style="padding:1px 6px;font-size:11px"></td><td style="text-align:right;padding:1px 6px;font-size:11px">${esc(R.cfg.opp.name).slice(0, 14)}</td><td style="text-align:right;padding:1px 6px;font-size:11px">${esc(R.cfg.player.name).slice(0, 14)}</td></tr>
    ${tr}</table>
    <div style="text-align:center;margin-top:4px;font-weight:bold">${win ? '◄ SIEG: RECHTE BAHN ►' : '◄ SIEG: LINKE BAHN ►'}${mg != null ? ` · ${Math.abs(mg).toFixed(3)} s${R.photo ? ' FOTOFINISH' : ''}` : ''}</div></div>`;
}

// ---------- Bestzeiten-Tafel ----------
/** Deine Rekorde je Distanz (schnellste zuerst) und je Strecke */
function recordsHTML() {
  const R = S.records || {}, keys = Object.keys(R);
  if (!keys.length) return `<details class="panel fold"><summary><h3>${ico('trophy')}Bestzeiten</h3></summary><div class="muted">Noch keine Zeiten – fahr ein Rennen!</div></details>`;
  const rows = Object.keys(DISTS).map(dk => {
    const list = keys.filter(k => k.split('|')[1] === dk).map(k => Object.assign({ trk: k.split('|')[0] }, R[k])).sort((a, b) => a.et - b.et);
    if (!list.length) return '';
    return `<tr><th colspan="5" style="text-align:left;color:var(--yellow)">${DISTS[dk].short}</th></tr>` + list.map((r, i) => `<tr class="${i === 0 ? 'good' : ''}"><td>${i === 0 ? ico('trophy') + ' ' : ''}${esc((TRACKS[r.trk] || {}).name || r.trk)}</td><td><b>${r.et.toFixed(3)} s</b></td><td>${r.trap} km/h</td><td>${esc(r.car)}${r.ps ? ` <span class="muted">${r.ps} PS</span>` : ''}</td><td class="muted">${fmtDate(r.day)}</td></tr>`).join('');
  }).join('');
  return `<details class="panel fold" open><summary><h3>${ico('trophy')}Bestzeiten</h3></summary><div style="overflow:auto"><table class="t">${rows}</table></div>
    <div class="hint">Deine schnellste Zeit je Strecke und Distanz (ohne Reaktionszeit). Neue Rekorde siehst du im Ergebnis.</div>
    <div class="flex" style="flex-wrap:wrap;gap:6px"><button class="btn sm green" data-act="boardCopy">Code für Online-Bestenliste kopieren</button><a class="btn sm yellow" href="${ONLINE_BOARD_URL}" target="_blank" rel="noopener">Online-Bestenliste öffnen ›</a></div></details>`;
}
// ---------- Online-Bestenliste (Webseite, gemeinsame Rangliste) ----------
const ONLINE_BOARD_URL = 'https://claude.ai/artifact/MPVeXyszpKNEotziQhjm94';
/** Code mit allen Bestzeiten (Streckenname lesbar), Arena-Punkten und WM-Titel */
function boardCode() {
  const recs = Object.entries(S.records || {}).map(([k, r]) => { const [trk, dist] = k.split('|'); return { track: (TRACKS[trk] || {}).name || trk, dist, et: r.et, trap: r.trap, car: r.car, ps: r.ps || 0 }; });
  const data = { v: 1, company: S.company, records: recs, arena: S.duel ? S.duel.rating : 0, wm: !!(S.career && S.career.wm) };
  const bytes = new TextEncoder().encode(JSON.stringify(data)); let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
  return 'ATREC1:' + btoa(bin);
}
ACTIONS.boardCopy = () => {
  if (!Object.keys(S.records || {}).length) { toast('Fahr zuerst ein Rennen – dann gibt es Bestzeiten zum Teilen.', 'bad'); return; }
  const code = boardCode(), done = () => toast(`${ico('check')} Code kopiert! Öffne die Online-Bestenliste und füge ihn dort ein.`, 'good', 6000);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done).catch(() => boardCodeBox(code)); else boardCodeBox(code);
};
function boardCodeBox(code) {
  openModal(`<h2 class="title">${ico('trophy', 'big')} Code für die Bestenliste</h2><div class="hint">Markieren, kopieren und auf der Online-Bestenliste einfügen.</div>
    <textarea readonly style="width:100%;height:110px;font-size:10px" onclick="this.select()">${esc(code)}</textarea>
    <div class="flex"><a class="btn yellow" href="${ONLINE_BOARD_URL}" target="_blank" rel="noopener">Online-Bestenliste öffnen</a><span class="sp"></span><button class="btn gray" data-act="close">Fertig</button></div>`, true);
}
