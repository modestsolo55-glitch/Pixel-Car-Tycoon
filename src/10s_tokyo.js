/* =============================================================================
   Teil 10s: Tokio – Neon-Viertel. Wolkenkratzer, Funkturm, Neon-Läden und die
   Stadtautobahn auf Stelzen über der Strasse (mit eigenem Verkehr oben).
   Alle Schilder sind erfundene Zeichen bzw. allgemeine Wörter, keine Marken.
   ============================================================================= */
TRACKS.tokyo = { name: 'Tokio – Neon-Viertel', desc: 'Wolkenkratzer, Neonreklamen und die Stadtautobahn über der Strasse', lvl: 16, prizeMul: 1.6,
  skyTop: [10, 8, 30], skyBot: [96, 34, 118], cloud: '#2a1e44', night: true, lights: true,
  hills: '#141428', scene: 'tokyo', town: true, wall: ['#2a2c3c', '#4a4e66', '#14141c'], asph: [42, 42, 54] };

const TOKYO_NEON = ['#ff4bd0', '#73eff7', '#ffcd75', '#a7f070', '#ff5040', '#c040ff'];

/** Funkturm (rot-weisses Gitter) mit blinkender Spitze, fest am Himmel */
function drawTokyoTower(ctx, t, ox = 0, oy = 0) {
  const night = _raceBG && _raceBG.T.night, cx = 252 + ox, base = 44 + oy, top = -4 + oy;
  for (let y = top + 6; y < base; y++) {
    const f = (y - top) / (base - top), hw = Math.round(1 + f * f * 13), band = Math.floor((y - top) / 5) % 2;
    const col = night ? (band ? '#ff7050' : '#ffe0c0') : (band ? '#e04030' : '#f4f4f4');
    ctx.fillStyle = col; ctx.fillRect(cx - hw, y, 1, 1); ctx.fillRect(cx + hw, y, 1, 1);
    if ((y - top) % 5 === 0) ctx.fillRect(cx - hw, y, hw * 2 + 1, 1);                   // Querstreben
    if ((y - top) % 5 === 2 && hw > 2) { ctx.fillRect(cx - Math.round(hw / 2), y, 1, 1); ctx.fillRect(cx + Math.round(hw / 2), y, 1, 1); }
  }
  ctx.fillStyle = night ? '#ffe0c0' : '#c8ccd4'; ctx.fillRect(cx - 5, top + 18, 11, 4); ctx.fillRect(cx - 4, top + 31, 9, 2);   // Aussichtsdecks
  if (night) { ctx.fillStyle = '#73eff7'; ctx.fillRect(cx - 5, top + 19, 11, 1); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,112,80,0.10)'; ctx.beginPath(); ctx.ellipse(cx, top + 26, 16, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#c8ccd4'; ctx.fillRect(cx, top, 1, 6);
  if (Math.floor(t * 1.5) % 2) { ctx.fillStyle = '#ff3040'; ctx.fillRect(cx - 1, top - 1, 3, 2); }
}

THEMES.tokyo = {
  landmark: (ctx, t, ox, oy) => drawTokyoTower(ctx, t, ox, oy),
  // Wolkenkratzer-Silhouette mit Fenstern und roten Warnlichtern
  strip(set, x) {
    const bi = Math.floor((x + Math.floor(hash2(Math.floor(x / 13), 71) * 6)) / 13), h = 9 + Math.floor(hash2(bi, 72) * 19), top = 30 - h;
    const edge = (x + Math.floor(hash2(Math.floor(x / 13), 71) * 6)) % 13;
    for (let y = top; y < 30; y++) set(y, edge === 0 ? '#2e3250' : hash2(bi, 73) > 0.5 ? '#1c1e34' : '#22243c');
    if (edge > 1 && edge < 12) for (let y = top + 2; y < 29; y += 2) if (x % 2 === 0 && hash2(x * 7 + y, bi) > 0.5) set(y, ['#ffe8a0', '#c8e8ff', '#ffd0f0', '#73eff7'][Math.floor(hash2(x, y + bi) * 4)]);
    if (edge === 6 && h > 20) { set(top - 1, '#3a3e58'); set(top - 2, '#ff3040'); }
    if (edge >= 3 && edge <= 9 && hash2(bi, 74) > 0.7) for (let y = top + 3; y < top + 6; y++) set(y, TOKYO_NEON[Math.floor(hash2(bi, 75) * 6)]);   // Leuchtreklame am Dach
  },
  // Häuserreihe: dunkle Fassaden, Neonschilder hochkant, Läden, Automaten
  tile: fr => pbStreet(fr, (p, x, w, h, i, fr, H) => {
    const top = H - h, wall = ['#262838', '#2e2a3a', '#20263a', '#33303e'][Math.floor(hash2(i, 3) * 4)];
    p.rect(x, top, w, h, Chex(wall)); p.rect(x, top, w, 1, Chex(shadeHex(wall, 0.25)));
    for (let r = top + 3; r < H - 10; r += 4) for (let k = x + 2; k < x + w - 2; k += 3) if (hash2(k * 3 + r, i) > (fr ? 0.35 : 0.6)) p.rect(k, r, 2, 2, Chex(fr ? (hash2(k, r) > 0.7 ? '#ffd0f0' : '#ffe8a0') : '#5a6488'));
    const lit = fr || hash2(i, 9) > 0.7, nc = TOKYO_NEON[Math.floor(hash2(i, 4) * 6)];
    const sx = x + (hash2(i, 5) > 0.5 ? 1 : w - 5);                                      // senkrechtes Neonschild
    p.rect(sx, top + 2, 4, Math.min(16, h - 12), Chex(lit ? nc : shadeHex(nc, -0.5)));
    for (let g = 0; g < Math.floor(Math.min(16, h - 12) / 5); g++) pbGlyph(p, sx - 0, top + 3 + g * 5, i * 11 + g, lit ? '#ffffff' : '#1a1c2c');
    p.rect(x + 1, H - 9, w - 2, 9, Chex(fr ? '#3a2a4a' : '#262838'));                     // Ladenfront
    p.rect(x + 2, H - 8, w - 4, 4, Chex(fr ? (hash2(i, 6) > 0.5 ? '#fff0c8' : '#c8f0ff') : '#4a5270'));
    p.rect(x + 1, H - 10, w - 2, 1, Chex(lit ? TOKYO_NEON[Math.floor(hash2(i, 8) * 6)] : '#3a3e58'));   // Leuchtband über dem Laden
    if (hash2(i, 11) > 0.6) { p.rect(x + w - 6, H - 9, 4, 9, Chex('#e8eef8')); p.rect(x + w - 5, H - 8, 2, 3, Chex(fr ? '#73eff7' : '#41a6f6')); }   // Getränkeautomat
  }, { wMin: 16, wVar: 12, hMin: 22, hVar: 12, back: '#1a1c30' }),
  // Stadtautobahn auf Stelzen: Fahrbahn oben, Pfeiler bis zum Strassenrand
  front(ctx, W, camX) {
    const k0 = Math.floor(camX / 16) - 1, k1 = camX / 16 + RW_ / PPM / 16 + 2;
    for (let k = k0; k < k1; k++) {
      const x = W(k * 16 + 4);
      ctx.fillStyle = '#3e4256'; ctx.fillRect(x, 50, 7, 25); ctx.fillStyle = '#565b74'; ctx.fillRect(x, 50, 2, 25); ctx.fillStyle = '#2a2c3a'; ctx.fillRect(x + 6, 50, 1, 25);
      ctx.fillStyle = '#4a4e64'; ctx.fillRect(x - 5, 49, 17, 3); ctx.fillStyle = '#2a2c3a'; ctx.fillRect(x - 5, 51, 17, 1);   // Pfeilerkopf
      if (hash2(k, 801) > 0.55) { const nc = TOKYO_NEON[Math.floor(hash2(k, 802) * 6)]; ctx.fillStyle = nc; ctx.fillRect(x + 1, 55, 5, 11); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 2, 57, 3, 1); ctx.fillRect(x + 2, 61, 3, 1); }   // Werbetafel am Pfeiler
    }
    ctx.fillStyle = '#3a3e52'; ctx.fillRect(0, 41, RW_, 9);                                       // Fahrbahnplatte
    ctx.fillStyle = '#565b74'; ctx.fillRect(0, 41, RW_, 1); ctx.fillStyle = '#4a4e64'; ctx.fillRect(0, 45, RW_, 1); ctx.fillStyle = '#22242e'; ctx.fillRect(0, 49, RW_, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 50, RW_, 3);                            // Schatten unter der Brücke
    ctx.fillStyle = '#8a90a8'; ctx.fillRect(0, 38, RW_, 1);                                       // Leitplanke
    for (let k = Math.floor(camX / 2) - 1; k < camX / 2 + RW_ / PPM / 2 + 1; k++) { ctx.fillStyle = '#6a7088'; ctx.fillRect(W(k * 2), 38, 1, 3); }
    for (let k = Math.floor(camX / 8) - 1; k < camX / 8 + RW_ / PPM / 8 + 1; k++) {             // Laternen auf der Brücke
      const x = W(k * 8); ctx.fillStyle = '#3a3e48'; ctx.fillRect(x, 29, 1, 9); ctx.fillRect(x, 29, 4, 1); ctx.fillStyle = '#fff0c0'; ctx.fillRect(x + 3, 30, 2, 1);
    }
  },
  // Verkehr oben auf der Stadtautobahn (beide Richtungen) + Leuchten (nach den Filtern, damit sie strahlen)
  ambient(ctx, camX, t) {
    const night = !!(_raceBG && _raceBG.T.night), Wx = x => Math.round((x - camX) * PPM);
    for (let i = 0; i < 9; i++) {
      const dir = i % 2 ? 1 : -1, spd = 14 + hash2(i, 810) * 14, span = 420 / PPM + 20;
      const wx = camX - 10 + ((hash2(i, 811) * span + t * spd * dir - camX * 0.0) % span + span) % span;
      const x = Wx(wx), y = dir > 0 ? 34 : 36, col = ['#f4f4f4', '#b13e53', '#3b5dc9', '#1a1c2c', '#ffcd75', '#38b764'][i % 6], len = i % 4 === 0 ? 16 : 9;
      if (x < -20 || x > RW_ + 20) continue;
      ctx.fillStyle = col; ctx.fillRect(x, y, len, 3); ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x + 1, y + 3, 2, 1); ctx.fillRect(x + len - 3, y + 3, 2, 1);
      ctx.fillStyle = '#9ac8e8'; ctx.fillRect(x + (dir > 0 ? len - 5 : 2), y, 3, 1);
      if (night) {
        ctx.fillStyle = '#ff3040'; ctx.fillRect(dir > 0 ? x : x + len - 1, y + 1, 1, 1);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,240,180,0.35)'; ctx.fillRect(dir > 0 ? x + len : x - 10, y + 1, 10, 2); ctx.restore();
      }
    }
    if (night) {                                                                         // Laternenschein und Neon-Schimmer
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = Math.floor(camX / 8) - 1; k < camX / 8 + RW_ / PPM / 8 + 1; k++) { const x = Wx(k * 8) + 4; ctx.fillStyle = 'rgba(255,220,140,0.12)'; ctx.beginPath(); ctx.arc(x, 31, 6, 0, Math.PI * 2); ctx.fill(); }
      const fl = 0.05 + 0.03 * Math.sin(t * 9) * (Math.sin(t * 2.3) > 0.7 ? 1 : 0);
      ctx.fillStyle = `rgba(255,75,208,${fl.toFixed(3)})`; ctx.fillRect(0, 50, RW_, 25);
      ctx.restore();
    }
  },
  ads: ['RAMEN', 'KARAOKE', 'ARCADE', 'SUSHI', 'MANGA', 'CAPSULE', 'IZAKAYA', 'NEON', 'GYOZA', 'NIGHT BUS']
};
