// ===================== AAA-Politur (Dez. 2026) =====================
// Szenenbilder aus echter Spielgrafik für Menüs, VS-Bildschirm vor dem Rennen, glänzende Start-Ampel,
// Ergebnis mit Konfetti, neuer Startbildschirm, Level-Aufstieg mit Freischaltungen, Shop-Grafik und
// Animationen überall. Letztes Modul im Build: erweitert bestehende Funktionen nur über Hüllen.

// ---------- 0) Hilfen ----------
const aaaLow = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);   // nur wer Bewegung im System abgeschaltet hat
function aaaHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
/** Fingerabdruck nur der sichtbaren Design-Felder (Statistiken eines Modells ändern das Bild nicht) */
const AAA_DKEYS = ['caliper', 'body', 'color', 'color2', 'stripe', 'paint', 'rim', 'rimColor', 'tire', 'spoiler', 'lip', 'skirts', 'diffuser', 'ride', 'tint', 'number', 'numStyle', 'sticker', 'kit', 'glow', 'banner', 'wear', 'tireType', 'decal'];
const aaaDH = d => aaaHash(JSON.stringify(AAA_DKEYS.map(k => (d || {})[k] == null ? '' : d[k])));
function hexA(hex, a) { const u = unC(Chex(hex)); return `rgba(${u[0]},${u[1]},${u[2]},${a})`; }
function aaaGfxClass() { document.body.classList.toggle('gfx-low', SET.gfx === 'low'); }
if (typeof gfxSet === 'function') { const _gs = gfxSet; gfxSet = function () { const r = _gs.apply(this, arguments); aaaGfxClass(); return r; }; }
aaaGfxClass();

// ---------- 1) Szenenbilder: Strecke + Autos aus der echten Spielgrafik, gezeichnet wenn der Browser Zeit hat ----------
const ART = { cache: new Map(), specs: new Map(), queue: [], busy: false, fail: new Set(), slot: {} };
const ART_BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
function artGet(key, spec) {
  const u = ART.cache.get(key); if (u) return u;
  if (ART.fail.has(key)) return null;                               // Standbilder kosten nur einmal Zeit – auch bei niedriger Grafik
  if (!ART.specs.has(key)) { ART.specs.set(key, spec); ART.queue.push(key); artPump(); }
  return null;
}
/** Bild-Element: sofort aus dem Speicher, sonst Platzhalter (oder das letzte Bild desselben Platzes) bis es fertig ist */
function artImg(key, spec, cls = '', slot = '') {
  const u = artGet(key, spec), old = !u && slot ? ART.slot[slot] : null;
  return `<img class="art-img ${cls} ${u || old ? 'art-on' : ''}" data-art="${key}"${slot ? ` data-slot="${slot}"` : ''} src="${u || old || ART_BLANK}" alt="">`;
}
function artBg(key, spec, cls = '') {
  const u = artGet(key, spec);
  return `<span class="art-bg ${cls} ${u ? 'art-on' : ''}" data-art="${key}"${u ? ` style="background-image:url('${u}')"` : ''}></span>`;
}
function artPump() {
  if (ART.busy || !ART.queue.length) return;
  ART.busy = true;
  const run = () => {
    const key = ART.queue.shift(), spec = ART.specs.get(key); let url = null;
    try { if (spec) url = artRender(spec); } catch (e) { ART.fail.add(key); console.warn('Szenenbild', key, e); }
    ART.specs.delete(key);
    if (url) { ART.cache.set(key, url); while (ART.cache.size > 70) ART.cache.delete(ART.cache.keys().next().value); artApply(key, url); }
    ART.busy = false;
    if (ART.queue.length) setTimeout(artPump, window.requestIdleCallback ? 20 : 70);   // Safari kennt keine Leerlauf-Planung: mehr Luft zwischen den Bildern
  };
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 180 }); else setTimeout(run, 16);
}
function artApply(key, url) {
  for (const el of document.querySelectorAll(`[data-art="${key}"]`)) {
    if (el.tagName === 'IMG') el.src = url; else el.style.backgroundImage = `url('${url}')`;
    el.classList.add('art-on');
    if (el.dataset.slot) ART.slot[el.dataset.slot] = url;
  }
}
function artRender(sp) {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180;
  const ctx = hdCtx(cv, sp.hd || 2);
  if (sp.kind === 'studio') artStudio(ctx, sp); else artTrack(ctx, sp);
  return cv.toDataURL('image/jpeg', 0.86);
}
/** ein Auto in die Szene: Schatten, Scheinwerferkegel, optional Reifenqualm, Geister-Look und Spiegelung */
function artCar(ctx, c, night) {
  const hd = ctx.canvas._hd || 2, q = Math.min(SET.gfx === 'low' ? 3 : 4, Math.max(2, Math.round(hd * (c.sc || 1.6)))), k = q / hd;   // schwache Geräte: etwas kleiner, dafür schneller
  const s = renderCar(c.d, { sc: q, lights: !!(night || c.lights), brand: c.brand || '', exh: c.exh });
  const x0 = Math.round(c.x - (s.ox + s.L / 2) * k), y0 = Math.round(c.gy - s.gy * k), mid = x0 + (s.ox + s.L / 2) * k;
  if (c.mirror) {                                                    // nasser/glänzender Boden
    ctx.save(); ctx.globalAlpha = c.mirror; ctx.translate(0, c.gy * 2); ctx.scale(1, -1); ctx.drawImage(s.cv, x0, y0, s.W * k, s.H * k); ctx.restore();
  }
  const g = ctx.createRadialGradient(mid, c.gy, 2, mid, c.gy, s.L * k * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(mid - s.L * k * 0.7, c.gy - 6, s.L * k * 1.4, 12);
  if (night || c.lights) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(lightCone('head'), x0 + (s.ox + s.L) * k - 4, c.gy - 20 * k, 70 * k, 32 * k); ctx.restore(); }
  if (c.smoke) artSmoke(ctx, x0 + (s.ox + s.L * 0.2) * k, c.gy, k, typeof c.smoke === 'string' ? c.smoke : '#e8eaf2');
  ctx.save(); if (c.alpha != null) ctx.globalAlpha = c.alpha; if (c.filter) ctx.filter = c.filter;
  ctx.drawImage(s.cv, x0, y0, s.W * k, s.H * k); ctx.restore();
  return { x0, y0, k, s };
}
function artSmoke(ctx, x, gy, k, col) {
  for (let i = 0; i < 10; i++) {
    const r = (5 + i * 2.4) * k, px = x - i * 6.5 * k - 2, py = gy - 3 - i * 2 * k + Math.sin(i * 1.7) * 2;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, hexA(col, (0.46 - i * 0.035).toFixed(3))); g.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = g; ctx.fillRect(px - r, py - r, r * 2, r * 2);
  }
}
function artVignette(ctx, night) {
  const g = ctx.createRadialGradient(160, 100, 70, 160, 100, 220); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${night ? 0.5 : 0.3})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 180);
}
/** Rennstrecken-Kulisse wie auf der Zentrale (gleiche Ebenen wie im Rennen), mit beliebig vielen Autos */
function artTrack(ctx, sp) {
  const trk = TRACKS[sp.trk] ? sp.trk : 'sunset', tod = sp.tod || 'day';
  const key = trk + '|' + tod, BG = _raceBGCache[key] || (_raceBGCache[key] = buildRaceBG(trk, tod));
  const prevBG = _raceBG, prevRW = RW_; RW_ = RW0; _raceBG = BG;
  const T = BG.T, night = !!T.night, TH = THEMES[T.scene], t = sp.t || 2.4, camX = sp.cam != null ? sp.cam : 60;
  const W = x => Math.round((x - camX) * PPM * 2) / 2;
  const safe = f => { try { f(); } catch (e) { /* Kulisse ohne diesen Teil */ } };
  try {
    ctx.fillStyle = `rgb(${T.skyTop.join(',')})`; ctx.fillRect(0, 0, 320, 180);
    ctx.drawImage(BG.sky, 0, 0, 320, 80);
    if (TH && TH.landmark) safe(() => { if (night) ctx.filter = 'brightness(0.4) saturate(0.75)'; TH.landmark(ctx, t); ctx.filter = 'none'; });
    const sl = -((camX * PPM * 0.05) % RW0); for (let x = Math.round(sl); x < 320; x += RW0) ctx.drawImage(BG.skyline, x, 10);
    const sPos = camX * PPM * 0.35, so = -(sPos % 192), sBase = Math.floor(sPos / 192), stF = T.town ? (night ? 1 : 0) : 0;
    for (let x = Math.round(so) - 192, j = -1; x < 320; x += 192, j++) { const V = BG.standsV ? BG.standsV[Math.floor(hash2(sBase + j, 77) * BG.standsV.length)] : BG.stands; ctx.drawImage(V[stF], x, 34); }
    const TW = T.wall; ctx.fillStyle = TW[0]; ctx.fillRect(0, 66, 320, 9); ctx.fillStyle = TW[1]; ctx.fillRect(0, 66, 320, 1); ctx.fillStyle = TW[2]; ctx.fillRect(0, 74, 320, 1);
    const ao = -(((camX * PPM) % 64) + 64) % 64;
    for (let x = Math.round(ao) - 64; x < 320; x += 64) for (let y = 75; y < 168; y += 26) { const hh = Math.min(26, 168 - y); ctx.drawImage(BG.asph, 0, 0, 64, hh, x, y, 64, hh); }
    ctx.fillStyle = '#c8ccd4'; ctx.fillRect(0, 75, 320, 1);
    const ly = sp.line || 104;
    for (let i = Math.floor(camX / 4); i < camX / 4 + 320 / PPM / 4 + 1; i++) { ctx.fillStyle = '#e4e6ec'; ctx.fillRect(W(i * 4), ly, 20, 1); }
    if (night) { ctx.fillStyle = 'rgba(4,6,20,0.42)'; ctx.fillRect(0, 30, 320, 150); }
    if (TH && TH.front) safe(() => { if (night) ctx.filter = 'brightness(0.55) saturate(0.85)'; TH.front(ctx, W, camX, t); ctx.filter = 'none'; });
    ctx.fillStyle = night ? '#2a2c38' : '#8a8e98'; ctx.fillRect(0, 167, 320, 13); ctx.fillStyle = night ? '#3a3e4c' : '#a8acb6'; ctx.fillRect(0, 167, 320, 1);
    for (const c of (sp.cars || []).slice().sort((a, b) => a.gy - b.gy)) safe(() => artCar(ctx, c, night));
    if (sp.wind !== false) {
      ctx.fillStyle = night ? 'rgba(200,220,255,0.2)' : 'rgba(255,255,255,0.3)';
      for (let i = 0; i < 9; i++) { const yy = 86 + hash2(i, 3) * 76, xx = 320 - ((t * 260 + hash2(i, 5) * 400) % 420); ctx.fillRect(Math.round(xx), Math.round(yy), 14 + Math.round(hash2(i, 9) * 22), 1); }
    }
    if (TH && TH.ambient) safe(() => TH.ambient(ctx, camX, t));
    if (sp.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(165, 130, 6, 165, 130, 150); g.addColorStop(0, hexA(sp.glow, 0.42)); g.addColorStop(1, hexA(sp.glow, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 180); ctx.restore(); }
    artVignette(ctx, night);
  } finally { _raceBG = prevBG; RW_ = prevRW; }
}
/** Fotostudio: dunkle Wand, Lichtkegel, glänzender Boden mit Spiegelung */
function artStudio(ctx, sp) {
  const col = sp.tint || '#5d6bd8';
  const g = ctx.createLinearGradient(0, 0, 0, 124); g.addColorStop(0, '#07080f'); g.addColorStop(1, '#1b2036'); ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 124);
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; for (let x = 4; x < 320; x += 14) ctx.fillRect(x, 0, 1, 124);
  const f = ctx.createLinearGradient(0, 124, 0, 180); f.addColorStop(0, '#232842'); f.addColorStop(1, '#07080f'); ctx.fillStyle = f; ctx.fillRect(0, 124, 320, 56);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(0, 124, 320, 1);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const s1 = ctx.createRadialGradient(160, 150, 6, 160, 150, 160); s1.addColorStop(0, hexA(col, 0.42)); s1.addColorStop(1, hexA(col, 0)); ctx.fillStyle = s1; ctx.fillRect(0, 0, 320, 180);
  const cone = ctx.createLinearGradient(0, 0, 0, 150); cone.addColorStop(0, 'rgba(255,255,255,0.18)'); cone.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(136, 0); ctx.lineTo(184, 0); ctx.lineTo(272, 152); ctx.lineTo(48, 152); ctx.closePath(); ctx.fill();
  ctx.restore();
  artCar(ctx, Object.assign({ x: 160, gy: 150, sc: 2, mirror: 0.2 }, sp.car), false);
  const fr = ctx.createLinearGradient(0, 152, 0, 180); fr.addColorStop(0, 'rgba(7,8,15,0.1)'); fr.addColorStop(1, 'rgba(7,8,15,0.92)'); ctx.fillStyle = fr; ctx.fillRect(0, 152, 320, 28);
  artVignette(ctx, true);
}
const studioSpec = (d, brand, tint) => ({ kind: 'studio', tint, car: { d, brand } });
const studioKey = (d, brand, tint) => 'st_' + aaaDH(d) + '_' + aaaHash((brand || '') + (tint || ''));

// ---------- 2) Spielmodi und Schnellstart mit echten Szenen statt einfarbiger Kacheln ----------
function artMe() {
  const best = S.models.map(m => ({ m, c: carOf(m) })).sort((a, b) => a.c.t14 - b.c.t14)[0];
  const m = best ? best.m : S.models[0]; if (!m) return null;
  let d = m; try { d = applyTune(m, getEngine(m.engineId), m.tune).d || m; } catch (e) { d = m; }
  return { d, brand: S.company };
}
/** Autos für die Bilder: abwechslungsreich und unabhängig vom Level (es ist nur Deko) */
function artPick(kind, id) {
  const L = kind === 'opp' ? OPPONENTS : kind === 'prem' ? PREMIUM_CARS : kind === 'arena' && typeof ARENA_CARS !== 'undefined' ? ARENA_CARS : OPPONENTS;
  const o = L.find(x => x.id === id) || L[0];
  return { d: o.design, brand: o.brand || (kind === 'prem' ? 'PREMIUM' : o.name || ''), id: o.id };
}
const MODE_IDS = { 'Drag Race': 'drag', Karriere: 'career', 'Grand Prix': 'gp', 'Wochen-Event': 'weekly', 'Duell-Arena': 'duel', 'Dirt-Track': 'dirt', Cruisen: 'cruise', 'Drag-Liga': 'league', 'Geister-Duell': 'ghost', 'Online-Bestenliste': 'board' };
function modeArt(id, me) {
  const near = (c, x, extra) => Object.assign({ d: c.d, brand: c.brand, x, gy: 166, sc: 1.6 }, extra || {});
  const far = (c, x, extra) => Object.assign({ d: c.d, brand: c.brand, x, gy: 124, sc: 1.3 }, extra || {});
  const solo = (c, x, extra) => Object.assign({ d: c.d, brand: c.brand, x, gy: 164, sc: 2 }, extra || {});
  const boss = (typeof BOSSES !== 'undefined' && (BOSSES.find(b => !((S.career || {}).beat || []).includes(b.id)) || BOSSES[BOSSES.length - 1])) || null;
  const ghost = { alpha: 0.5, filter: 'grayscale(1) brightness(1.8) sepia(1) hue-rotate(150deg) saturate(2.6)' };
  const S2 = {
    drag: () => ({ trk: 'sunset', tod: 'day', line: 134, cars: [far(artPick('opp', 'pro'), 200), near(me, 150, { smoke: true })] }),
    career: () => ({ trk: 'night', tod: 'night', glow: '#ffcd75', cars: [boss ? { d: boss.design, brand: boss.brand, x: 170, gy: 164, sc: 2 } : solo(artPick('opp', 'boss'), 170)] }),
    gp: () => ({ trk: 'airfield', tod: 'day', line: 134, cars: [far(artPick('opp', 'fenice'), 120), near(artPick('prem', 'pc_phantom'), 205)] }),
    weekly: () => ({ trk: 'desert', tod: 'day', cars: [solo(artPick('prem', 'pc_storm'), 165, { smoke: '#d8b888' })] }),
    duel: () => ({ trk: 'tokyo', tod: 'night', line: 134, glow: '#c060ff', cars: [far(artPick('arena', 'kreisel'), 195), near(artPick('arena', 'kobra'), 140)] }),
    dirt: () => ({ trk: 'alpine', tod: 'day', cars: [solo(artPick('arena', 'floh'), 165, { smoke: '#b89870' })] }),
    cruise: () => ({ trk: 'samui', tod: 'day', line: 134, cars: [far(artPick('opp', 'street'), 110), near(me, 205)] }),
    league: () => ({ trk: 'harbor', tod: 'day', line: 134, cars: [far(artPick('opp', 'legend'), 185), near(artPick('opp', 'muscle'), 140)] }),
    ghost: () => ({ trk: 'night', tod: 'night', line: 134, cars: [far(me, 190, ghost), near(me, 145)] }),
    board: () => ({ trk: 'japan', tod: 'night', cars: [solo(artPick('prem', 'pc_ronin'), 165)] }),
    garage: () => studioSpec(me.d, me.brand, '#ffb040')
  };
  const spec = (S2[id] || S2.drag)();
  return { key: 'm_' + id + '_' + aaaDH(me.d) + '_' + aaaHash((boss ? boss.id : '') + JSON.stringify((spec.cars || []).map(c => c.brand))), spec };
}
TABS.play.render = function (el) {
  const me = artMe();
  el.innerHTML = `<h2 class="title">${ico('play', 'big')} Alle Spielmodi</h2>
    <div class="playhub">${playHubTiles().map(T => {
      const a = me ? modeArt(MODE_IDS[T.t] || 'drag', me) : null;
      return `<button class="ph-tile" style="--pc:${T.col}" data-act="${T.act}" data-v="${T.v}">${a ? artBg(a.key, a.spec, 'ph-art') : ''}
        <span class="ph-ic">${ico(T.ic, 'big')}</span><span class="ph-txt"><b>${T.t}</b><small>${esc(T.sub)}</small></span>${T.badge ? `<span class="ph-badge">${T.badge}</span>` : ''}</button>`;
    }).join('')}</div>`;
};
{
  const _hh = homeHeroHTML;
  homeHeroHTML = function () {
    const html = _hh(), me = artMe(); if (!me) return html;
    const map = { 'qt-red': 'drag', 'qt-blue': 'cruise', 'qt-yellow': 'career', 'qt-green': 'garage' };
    return html.replace(/<button class="qtile (qt-\w+)"([^>]*)>/g, (all, col) => { const a = modeArt(map[col] || 'drag', me); return all + artBg(a.key, a.spec, 'qt-art'); });
  };
}

// Seitenköpfe (Rennen, Garage, Autoshow, Firma, Shop …) bekommen rechts eine passende Szene
function headArt(id) {
  const me = artMe(); if (!me) return null;
  const st = (d, brand, tint) => ({ key: studioKey(d, brand, tint), spec: studioSpec(d, brand, tint) });
  if (id === 'racing') return { key: 'hd_race_' + aaaDH(me.d) + '_' + aaaHash(me.brand || ''), spec: { trk: 'sunset', tod: 'day', line: 112, cars: [{ d: me.d, brand: me.brand, x: 200, gy: 150, sc: 1.6, smoke: true }] } };
  if (id === 'garage') return st(me.d, me.brand, '#ffb040');
  if (id === 'show') return st(me.d, me.brand, '#c060ff');
  if (id === 'company') return st(me.d, me.brand, '#41a6f6');
  if (id === 'shop') { const P = PREMIUM_CARS.find(x => x.id === 'pc_gold') || PREMIUM_CARS[0]; return st(P.design, 'PREMIUM', '#ffcd75'); }
  if (id === 'salvage') { const o = OPPONENTS[0]; return { key: 'hd_salv_' + aaaDH(o.design), spec: { trk: 'harbor', tod: 'day', cars: [{ d: o.design, brand: o.brand, x: 165, gy: 164, sc: 2 }] } }; }
  return null;
}
{
  const _sn = subnavHTML;
  subnavHTML = function () {
    const h = _sn(); if (!h || !S) return h;
    const n = navOf(curTab), a = n && headArt(n.id); if (!a) return h;
    return h.replace('<div class="pagehead">', `<div class="pagehead has-art">${artBg(a.key, a.spec, 'ph-bg')}`);
  };
}

// ---------- 3) Rennvorbereitung als VS-Bildschirm: beide Autos auf der echten Strecke, Werte im Vergleich ----------
function raceTod(trk, tod) { return tod === 'night' || (typeof trackIsNight === 'function' && trackIsNight(trk, tod)) ? 'night' : 'day'; }
const vsKey = (who, trk, tod, d, brand) => 'vs_' + who + '_' + trk + '_' + tod + '_' + aaaDH(d) + '_' + aaaHash(brand || '');
const vsSpec = (trk, tod, d, brand, who) => ({ trk, tod, cam: who === 'p' ? 40 : 95, cars: [{ d, brand, x: 160, gy: 160, sc: 2 }] });
{
  const _po = prepOpen;
  prepOpen = function (oppId) { _po(oppId); try { vsEnhance(oppId); } catch (e) { console.warn('VS-Bildschirm', e); } };
}
function vsEnhance(oppId) {
  const box = $('#modal .prep'); if (!box) return;
  const vs = box.querySelector('.prep-vs'); if (!vs || vs.classList.contains('vs2')) return;
  const m = raceEntry(RSEL.modelId), o0 = OPPONENTS.find(x => x.id === oppId); if (!m || !o0) return;
  const o = oppLive(o0), trk = RSEL.track, tod = raceTod(trk, RSEL.tod);
  const still = !!box.closest('.mbox.still');                 // nur neu aufgebaut (z. B. Reifen gewählt): nicht nochmal einfliegen
  vs.classList.add('vs2'); if (still) vs.classList.add('vs-still');
  const sides = [...vs.children].filter(d => !d.classList.contains('prep-x'));
  const put = (side, d, brand, who) => { const img = side && side.querySelector(':scope > img'); if (img) img.outerHTML = artImg(vsKey(who, trk, tod, d, brand), vsSpec(trk, tod, d, brand, who), 'vs-art', 'vs' + who); };
  put(sides[0], Object.assign({}, m.design, { tireType: PREP.tire }), m.brand, 'p');
  put(sides[1], o.design, o.brand, 'o');
  const oc = computeCar(o.design, o.engine), pc = m.car, kn = carKnown(pc);
  const rows = [['Leistung', kn ? pc.ps : null, oc.ps, v => fmtNum(Math.round(v)) + ' PS', 1], ['Gewicht', pc.weight, oc.weight, v => fmtNum(Math.round(v)) + ' kg', -1],
    ['kg pro PS', kn ? pc.weight / pc.ps : null, oc.weight / oc.ps, v => v.toFixed(2), -1], ['0–100 km/h', kn ? pc.t100 : null, oc.t100, v => v.toFixed(2) + ' s', -1]];
  const bar = (v, a, b, dir) => v == null || !a || !b ? 0 : dir > 0 ? v / Math.max(a, b) : Math.min(a, b) / v;
  vs.insertAdjacentHTML('afterend', `<div class="vs-stats ${still ? 'vs-still' : ''}">${rows.map(([lab, a, b, f, dir]) => {
    const w = a == null ? 0 : (a - b) * dir > 0.0001 ? 1 : (b - a) * dir > 0.0001 ? -1 : 0;
    return `<div class="vsr"><span class="vsv ${w > 0 ? 'win' : ''}">${a == null ? '?' : f(a)}</span><span class="vsb l"><i style="--w:${(bar(a, a, b, dir) * 100).toFixed(1)}%"></i></span><span class="vsl">${lab}</span><span class="vsb r"><i style="--w:${(bar(b, a, b, dir) * 100).toFixed(1)}%"></i></span><span class="vsv ${w < 0 ? 'win' : ''}">${f(b)}</span></div>`;
  }).join('')}</div>`);
}

// ---------- 4) Start-Ampel: weiche, leuchtende Lampen statt Pixelpunkte ----------
drawTreeHUD = function (ctx) {
  const R = RACE;
  if (R.pv.launched && R.t - (R.p.launchT || 0) > 2.5) return;
  const s = treeState(), cx = RW_ / 2, y0 = 3, rt = R.p.react != null || R.o.react != null, w = 46, h = rt ? 75 : 66;
  ctx.save();
  const body = ctx.createLinearGradient(0, y0, 0, y0 + h); body.addColorStop(0, 'rgba(34,38,54,0.94)'); body.addColorStop(1, 'rgba(12,14,22,0.94)');
  ctx.fillStyle = body; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - w / 2, y0 - 1, w, h, 5); else ctx.rect(cx - w / 2, y0 - 1, w, h); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 0.6; ctx.stroke();
  const pole = ctx.createLinearGradient(cx - 1.5, 0, cx + 1.5, 0); pole.addColorStop(0, '#5a5e6c'); pole.addColorStop(0.5, '#c8ccd8'); pole.addColorStop(1, '#4a4e5c');
  ctx.fillStyle = pole; ctx.fillRect(cx - 1.2, y0 + 2, 2.4, 56);
  const lamp = (x, y, r, on, col) => {
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4); g.addColorStop(0, hexA(col, 0.6)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3.4, 0, 7); ctx.fill(); ctx.restore(); }
    const g2 = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    if (on) { g2.addColorStop(0, '#ffffff'); g2.addColorStop(0.4, col); g2.addColorStop(1, shadeHex(col, -0.35)); } else { g2.addColorStop(0, '#4c4e5a'); g2.addColorStop(1, '#14151b'); }
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 0.5; ctx.stroke();
  };
  for (const side of [-1, 1]) {
    const x = cx + side * 11.5, isP = side === 1, v = isP ? R.pv : R.ov, foul = isP ? R.p.foul : R.o.foul;
    const pre = R.phase !== 'prestage' && v.x > -2.5, stg = R.phase === 'tree' || R.phase === 'race' || v.x > -0.3;
    lamp(x - 3.4, y0 + 4.5, 1.5, pre, '#fff0b0'); lamp(x + 3.4, y0 + 4.5, 1.5, pre, '#fff0b0');
    lamp(x - 3.4, y0 + 9.5, 1.5, stg, '#fff0b0'); lamp(x + 3.4, y0 + 9.5, 1.5, stg, '#fff0b0');
    for (let i = 0; i < 3; i++) lamp(x, y0 + 18.5 + i * 8.6, 3.3, s.amber === i + 1, '#ffb43c');
    lamp(x, y0 + 44.5, 3.3, s.green && !foul && R.t >= R.greenT, '#3cf07a');
    lamp(x, y0 + 53.5, 3.3, foul, '#ff3548');
  }
  cxText(ctx, 'KI', cx - 11.5, y0 + 60, '#94b0c2', 1, 'c'); cxText(ctx, 'DU', cx + 11.5, y0 + 60, '#94b0c2', 1, 'c');
  const f3 = r => r == null ? '' : (r < 1 ? r.toFixed(3).slice(1) : r.toFixed(2));
  if (rt) { cxText(ctx, f3(R.o.react), cx - 11.5, y0 + 67, '#ffcd75', 1, 'c'); cxText(ctx, f3(R.p.react), cx + 11.5, y0 + 67, R.p.react != null && R.p.react < 0.2 ? '#a7f070' : '#ffcd75', 1, 'c'); }
  ctx.restore();
};

// ---------- 5) Ergebnis: Autos auf der Strecke, Glanz beim Sieg, Konfetti ----------
{
  const _srr = showRaceResult;
  showRaceResult = function () { const r = _srr.apply(this, arguments); try { rrEnhance(); } catch (e) { console.warn('Ergebnis', e); } return r; };
}
function rrEnhance() {
  const R = RACE; if (!R || !R.cfg || R.cfg.duel) return;
  const box = $('#race .mbox.rr'); if (!box || box.classList.contains('rr-aaa')) return;
  const win = !!box.querySelector('.rr-head.win');
  box.classList.add('rr-aaa', win ? 'rr-w' : 'rr-l');
  const trk = TRACKS[R.cfg.track] ? R.cfg.track : 'sunset', tod = raceTod(trk, R.cfg.tod || RSEL.tod);
  const imgs = box.querySelectorAll('.rr-side > img');
  [[R.cfg.player, 'p'], [R.cfg.opp, 'o']].forEach(([c, who], i) => { if (c && c.design && imgs[i]) imgs[i].outerHTML = artImg(vsKey(who, trk, tod, c.design, c.brand), vsSpec(trk, tod, c.design, c.brand, who), 'rr-art', 'vs' + who); });
  if (win) confettiBurst(box.parentElement || box, 150);
}
/** Konfetti-Explosion über einem Element (eigene Leinwand, verschwindet nach ~3 s) */
function confettiBurst(host, n = 120) {
  if (!host || aaaLow()) return;
  const cv = document.createElement('canvas'); cv.className = 'confetti'; host.appendChild(cv);
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(1, host.clientWidth), H = Math.max(1, host.clientHeight);
  cv.width = W * dpr; cv.height = H * dpr; const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const cols = ['#ffcd75', '#a7f070', '#73eff7', '#ff7b8a', '#ffffff', '#c38bff', '#ffb43c'];
  const P = Array.from({ length: n }, (_, i) => { const left = i % 2 === 0, a = (left ? -1.05 : -2.09) + (Math.random() - 0.5) * 0.7, sp = 380 + Math.random() * 520;
    return { x: left ? W * 0.12 : W * 0.88, y: H * 0.62, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, c: cols[i % cols.length], fl: Math.random() * 6 }; });
  const t0 = performance.now(); let last = t0;
  const step = now => {
    const dt = Math.min(0.05, (now - last) / 1000), age = (now - t0) / 1000; last = now;
    ctx.clearRect(0, 0, W, H); ctx.globalAlpha = Math.max(0, Math.min(1, (3.1 - age) / 0.8));
    for (const p of P) {
      p.vx *= 1 - 1.6 * dt; p.vy = p.vy * (1 - 1.6 * dt) + 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(age * 9 + p.fl)); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    if (age < 3.1 && cv.isConnected) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}

// ---------- 6) Level-Aufstieg: grosse Einblendung mit allem, was neu freigeschaltet ist ----------
function lvlUnlocks(level) {
  const out = [];
  try { for (const [id, l] of Object.entries(TAB_LVL || {})) if (l === level) out.push(TAB_NAME[id] || (TABS[id] && TABS[id].title) || id); } catch (e) { /* egal */ }
  for (const T of Object.values(TRACKS)) if ((T.lvl || 1) === level) out.push('Strecke: ' + T.name);
  try { if (typeof DISTS === 'object') for (const [id, D] of Object.entries(DISTS)) if (D && D.lvl === level) out.push('Distanz: ' + (D.name || D.short || id)); } catch (e) { /* egal */ }
  return [...new Set(out)].slice(0, 5);
}
showLevelUp = function (level, rp) {
  sfx('level');
  toast(`${ico('level')} <b>Level ${level}!</b> +${rp} Forschungspunkte`, 'good', 4000);
  renderNav();
  try { lvlOverlay(level, rp); } catch (e) { console.warn('Level', e); }
};
function lvlOverlay(level, rp) {
  const old = $('#lvl2'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'lvl2';
  const un = lvlUnlocks(level);
  el.innerHTML = `<div class="lv-rays"></div><div class="lv-card"><div class="lv-top">LEVEL UP</div><div class="lv-num">${level}</div>
    <div class="lv-rp">+${rp} Forschungspunkte</div>
    ${un.length ? `<div class="lv-un"><span>Neu freigeschaltet</span>${un.map((u, i) => `<b style="animation-delay:${0.5 + i * 0.12}s">${esc(u)}</b>`).join('')}</div>` : ''}
    <div class="lv-tap">Tippen zum Schliessen</div></div>`;
  document.body.appendChild(el);
  let done = false;
  const close = () => { if (done) return; done = true; el.classList.add('out'); setTimeout(() => el.remove(), 380); };
  el.addEventListener('click', close);
  setTimeout(close, un.length ? 4300 : 3000);
  confettiBurst(el, 120);
}

// ---------- 7) Startbildschirm: Kino-Look mit nasser Strasse, Menü unten, Spielstand-Karte ----------
{
  const _tr = titleRender;
  titleRender = function () {
    _tr();
    const el = $('#title'); if (el) el.classList.toggle('ttl-main', _ttlMode === 'main');
    if (_ttlMode !== 'main') return;
    const u = AUTH_USER && loadAccounts().users[AUTH_USER], real = u && !u.guest, k = AUTH_USER || 'gast';
    let sv = null; try { sv = JSON.parse(localStorage.getItem(saveKeyFor(k)) || 'null'); } catch (e) { sv = null; }
    const has = sv && sv.company, mid = $('#ttl-mid'); if (!mid) return;
    mid.innerHTML = `<div class="ttl-menu">
      <button class="ttl-play" data-act="titlePlay"><span class="tp-ic"></span><span>${has ? 'WEITERSPIELEN' : 'SPIELEN'}</span></button>
      ${has ? `<div class="ttl-save"><span class="ts-n">${esc(sv.company)}</span><span class="ts-c">${ico('level')} Level ${sv.level}</span><span class="ts-c">${ico('money')} ${fmtMoney(sv.money)}</span>${sv.day != null ? `<span class="ts-c">${ico('date')} ${fmtDate(sv.day)}</span>` : ''}</div>`
        : `<div class="ttl-sub">${real ? 'Neues Spiel starten' : 'Ohne Konto als <b>Gast</b> spielen – oder oben rechts anmelden'}</div>`}
      <div class="ttl-row"><button class="btn dark" data-act="titleSettings">${ico('gear')} Einstellungen</button></div></div>`;
  };
  const _tp = ACTIONS.titlePlay;
  ACTIONS.titlePlay = function () {
    const r = _tp.apply(this, arguments);
    const app = $('#app'); if (app && !aaaLow()) { app.classList.remove('app-in'); void app.offsetWidth; app.classList.add('app-in'); setTimeout(() => app.classList.remove('app-in'), 800); }
    return r;
  };
}
drawTitleScene = function (ctx, t) {
  const bg = _raceBGCache['japan|night'] || (_raceBGCache['japan|night'] = buildRaceBG('japan', 'night'));
  ctx.drawImage(bg.sky, 0, 0);
  const TH = THEMES[bg.T.scene]; if (TH && TH.landmark) { ctx.filter = 'brightness(0.45) saturate(0.8)'; TH.landmark(ctx, t); ctx.filter = 'none'; }
  const sl = -((t * 6) % RW_);
  ctx.drawImage(bg.skyline, Math.round(sl), 10); ctx.drawImage(bg.skyline, Math.round(sl) + RW_, 10);
  const so = -((t * 22) % 192); for (let x = Math.round(so) - 192; x < RW_; x += 192) ctx.drawImage(bg.stands[1], x, 34);
  ctx.fillStyle = 'rgba(4,6,20,0.45)'; ctx.fillRect(0, 30, RW_, 50);
  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(0, 66, RW_, 9); ctx.fillStyle = '#333c57'; ctx.fillRect(0, 66, RW_, 1);
  const ao = -((t * 90) % 64); for (let x = Math.round(ao) - 64; x < RW_; x += 64) { ctx.drawImage(bg.asph, x, 75, 64, 20); ctx.drawImage(bg.asph, x, 98, 64, 28); }
  ctx.fillStyle = 'rgba(4,6,24,0.5)'; ctx.fillRect(0, 75, RW_, 51);
  ctx.fillStyle = '#c8ccd4'; ctx.fillRect(0, 95, RW_, 2);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = '#e8d44d'; ctx.fillRect(Math.round(((i * 40 - t * 90) % 480 + 480) % 480 - 80), 124, 18, 1); }
  // nasse Strasse: Laternen spiegeln sich als warme Lichtstreifen
  const lo = -((t * 90) % 110);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let x = Math.round(lo) - 110; x < RW_ + 110; x += 110) { const g = ctx.createLinearGradient(0, 76, 0, 126); g.addColorStop(0, 'rgba(255,214,140,0.16)'); g.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = g; ctx.fillRect(x - 5, 76, 8, 50); }
  ctx.restore();
  if (!_ttlCars) {
    const lg = (body, color, x) => Object.assign(defaultDesign(), { body, cls: BODIES[body].cls, color, rim: 'forged', rimColor: '#d8dce4', tire: 6, paint: 'metallic' }, x || {});
    const ds = [lg('contessa', '#ffcd75', { spoiler: 'gt' }), lg('quaranta', '#c8202c', { rim: 'star' }), lg('avventura', '#a7f070', { paint: 'pearl', rimColor: '#1a1c2c' }),
      PREMIUM_CARS[0].design, lg('rossastra', '#f4f4f4'), Object.assign(defaultDesign(), { body: 'supra', cls: 'sport', color: '#e8e8ec', color2: '#d82838', sticker: 'racing', rim: 'forged', rimColor: '#2a2a30', tire: 6, spoiler: 'gt' })];
    _ttlCars = ds.map((d, i) => ({ d, lane: i % 2, ph: i * 0.37 }));
  }
  for (const c of _ttlCars.slice().sort((a, b) => a.lane - b.lane)) {
    const cyc = ((t * 0.09 + c.ph) % 1), gy = c.lane ? 121 : 91;
    const k = Math.floor(t * 12 + c.ph * 10) % 4;
    const s = renderCar(c.d, { angle: k / 4 * Math.PI * 2, lights: true });
    const x0 = Math.round(-s.W + cyc * (RW_ + s.W * 2));
    ctx.save(); ctx.globalAlpha = 0.17; ctx.translate(0, gy * 2 + 1); ctx.scale(1, -1); ctx.drawImage(s.cv, x0, gy - s.gy, s.W, s.H); ctx.restore();   // Spiegelung
    ctx.drawImage(s.cv, x0, gy - s.gy, s.W, s.H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(lightCone('head'), x0 + s.ox + s.L, gy - 22, 70, 32);
    const rl = ctx.createRadialGradient(x0 + s.ox + 1, gy - 6, 0, x0 + s.ox + 1, gy - 6, 9); rl.addColorStop(0, 'rgba(255,40,60,0.5)'); rl.addColorStop(1, 'rgba(255,40,60,0)'); ctx.fillStyle = rl; ctx.fillRect(x0 + s.ox - 9, gy - 15, 18, 18);
    ctx.restore();
  }
  // Gehweg, Laternen mit Lichthof, Pfützen
  ctx.fillStyle = '#7d828e'; ctx.fillRect(0, 126, RW_, 3); ctx.fillStyle = '#4a4e58'; ctx.fillRect(0, 129, RW_, 1);
  for (let y = 130; y < 180; y++) { const k = (y - 130) / 50; ctx.fillStyle = `rgb(${34 - k * 22 | 0},${36 - k * 22 | 0},${48 - k * 30 | 0})`; ctx.fillRect(0, y, RW_, 1); }
  const po = -((t * 90) % 24); ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = Math.round(po); x < RW_; x += 24) ctx.fillRect(x, 130, 1, 50);
  for (let x = Math.round(lo) - 110; x < RW_ + 110; x += 110) {
    ctx.fillStyle = 'rgba(255,214,140,0.08)'; ctx.beginPath(); ctx.ellipse(x + 2, 150, 24, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2b33'; ctx.fillRect(x, 92, 2, 58); ctx.fillRect(x - 6, 90, 10, 2); ctx.fillStyle = '#fff0c0'; ctx.fillRect(x - 6, 92, 6, 1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const hg = ctx.createRadialGradient(x - 3, 93, 0, x - 3, 93, 14); hg.addColorStop(0, 'rgba(255,220,150,0.45)'); hg.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = hg; ctx.fillRect(x - 17, 79, 28, 28); ctx.restore();
  }
  // leichter Regen
  if (SET.gfx !== 'low') {
    ctx.strokeStyle = 'rgba(190,210,255,0.28)'; ctx.lineWidth = 0.5; ctx.beginPath();
    for (let i = 0; i < 70; i++) { const sp = 150 + hash2(i, 1) * 90, x = ((hash2(i, 2) * 380 - t * 30) % 380 + 380) % 380 - 30, y = ((hash2(i, 3) * 200 + t * sp) % 200) - 10; ctx.moveTo(x, y); ctx.lineTo(x - 1.6, y + 7); }
    ctx.stroke();
  }
};

// ---------- 8) Shop: echte Edelsteine, Geldbündel, Studio-Bilder der Premium-Autos ----------
const GEM_SVG = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 56"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9fbff"/><stop offset="1" stop-color="#2a9be0"/></linearGradient></defs><polygon points="13,3 51,3 62,18 32,54 2,18" fill="url(#a)"/><polygon points="13,3 21,18 2,18" fill="#f2feff"/><polygon points="51,3 43,18 62,18" fill="#8fe0ff"/><polygon points="21,18 32,3 43,18" fill="#e0fcff"/><polygon points="2,18 32,54 21,18" fill="#5cc6f2"/><polygon points="62,18 32,54 43,18" fill="#1e7fc4"/><polygon points="21,18 43,18 32,54" fill="#3cb2ee"/><polygon points="13,3 51,3 62,18 32,54 2,18" fill="none" stroke="#0d4f86" stroke-width="2" stroke-linejoin="round"/><polygon points="17,7 27,7 22,14" fill="#fff" opacity=".85"/></svg>`);
const BILL_SVG = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 32"><rect x="1.5" y="1.5" width="61" height="29" rx="3" fill="#2f9e5a" stroke="#14572f" stroke-width="2"/><rect x="6" y="5.5" width="52" height="21" rx="2" fill="none" stroke="#9ff0b8" stroke-width="1.4"/><circle cx="32" cy="16" r="7.5" fill="#9ff0b8"/><text x="32" y="20.6" font-size="13" font-family="Arial,sans-serif" font-weight="bold" text-anchor="middle" fill="#14572f">$</text></svg>`);
const GEM_PILES = [[[50, 52, 44]], [[38, 56, 36], [62, 48, 42]], [[28, 60, 32], [72, 60, 32], [50, 44, 44]], [[20, 66, 28], [80, 66, 28], [35, 52, 34], [65, 52, 34], [50, 36, 44]], [[14, 70, 26], [86, 70, 26], [30, 62, 30], [70, 62, 30], [40, 46, 34], [60, 46, 34], [50, 30, 46]]];
const gemArtHTML = i => `<div class="gem-art">${(GEM_PILES[Math.min(i, GEM_PILES.length - 1)]).map(([x, y, s], k) => `<img src="${GEM_SVG}" alt="" style="left:${x}%;top:${y}%;width:${s}px;animation-delay:${(k * 0.23).toFixed(2)}s">`).join('')}<i class="spark"></i><i class="spark s2"></i></div>`;
const cashArtHTML = i => `<div class="cash-art">${Array.from({ length: 2 + i * 2 }, (_, k) => `<img src="${BILL_SVG}" alt="" style="bottom:${8 + k * 5}px;transform:translateX(-50%) rotate(${((k % 3) - 1) * 4}deg)">`).join('')}</div>`;
{
  const _sr = TABS.shop.render;
  TABS.shop.render = function (el) { _sr.call(this, el); try { shopEnhance(el); } catch (e) { console.warn('Shop', e); } };
}
function shopEnhance(el) {
  el.querySelectorAll('[data-act="shopPack"]').forEach((b, i) => {
    const card = b.closest('.card'); if (!card) return; card.classList.add('gpk');
    const ic = [...card.children].find(ch => ch.querySelector && ch.querySelector('img.ico')); if (ic) ic.outerHTML = gemArtHTML(i);
    const tag = card.querySelector('.tag.y'); if (tag && /Bester Wert/.test(tag.textContent)) card.classList.add('best'); else if (tag && /Beliebt/.test(tag.textContent)) card.classList.add('pop');
  });
  el.querySelectorAll('[data-act="shopCash"]').forEach((b, i) => {
    const card = b.closest('.card'); if (!card) return; card.classList.add('cpk2');
    const ic = [...card.children].find(ch => ch.querySelector && ch.querySelector('img.ico')); if (ic) ic.outerHTML = cashArtHTML(i);
  });
  const st = el.querySelector('[data-act="shopStarter"]'), sp = st && st.closest('.panel');
  if (sp) {
    sp.classList.add('starter2');
    const P = PREMIUM_CARS.find(x => x.id === STARTER.car), fl = sp.querySelector('.flex');
    if (P && fl) { const star = fl.querySelector(':scope > img.ico'); if (star) star.remove(); fl.insertAdjacentHTML('afterbegin', artImg(studioKey(P.design, 'PREMIUM', '#c060ff'), studioSpec(P.design, 'PREMIUM', '#c060ff'), 'st-art')); }
  }
  el.querySelectorAll('[data-act="shop3d"]').forEach(b => {
    const P = PREMIUM_CARS.find(x => x.id === b.dataset.v), card = b.closest('.card'), pic = card && card.firstElementChild;
    if (!P || !pic || !pic.querySelector('img')) return;
    card.classList.add('prem2'); pic.outerHTML = artImg(studioKey(P.design, 'PREMIUM', '#9a6bff'), studioSpec(P.design, 'PREMIUM', '#9a6bff'), 'prem-art');
  });
  const dg = el.querySelector('[data-act="shopDaily"]'); if (dg) dg.classList.add('glowbtn');
}

// ---------- 9) Seitenwechsel, Zahlen und Menü-Animationen ----------
{
  const _rt = renderTab;
  renderTab = function (keep) {
    _rt(keep);
    const c = $('#content'); if (!c) return;
    if (!keep) {
      c.querySelectorAll('.playhub,.qtiles,.cards,.gcards').forEach(g => [...g.children].slice(0, 14).forEach((ch, i) => ch.style.setProperty('--i', i)));
      clearTimeout(c._animT); c._animT = setTimeout(() => c.classList.remove('anim'), 1100);
    }
  };
}
// Geld in der Leiste zählt hoch/runter statt zu springen
let _mAnim = 0, _mShown = null, _mFin = 0;
{
  const _ut = updateTopbar;
  updateTopbar = function (force) {
    const before = _mShown; _ut(force);
    try {
      const m = $('#tb-money'); if (!m || !S || (typeof adminInf === 'function' && adminInf('money'))) return;
      const target = Math.round(S.money);
      if (before == null || aaaLow() || before === target) { _mShown = target; return; }
      cancelAnimationFrame(_mAnim);
      const from = before, t0 = performance.now(), dur = Math.min(700, 250 + Math.log10(1 + Math.abs(target - from)) * 70);
      const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = Math.round(from + (target - from) * e); _mShown = v; m.textContent = fmtMoney(v); if (k < 1) _mAnim = requestAnimationFrame(step); };
      m.textContent = fmtMoney(from); _mAnim = requestAnimationFrame(step);
      clearTimeout(_mFin); _mFin = setTimeout(() => { if (_mShown !== target) { cancelAnimationFrame(_mAnim); _mShown = target; m.textContent = fmtMoney(target); } }, dur + 200);   // falls der Browser keine Bilder zeichnet (Hintergrund-Tab)
    } catch (e) { /* Anzeige bleibt einfach stehen */ }
  };
}

// ---------- 10) Aussehen: alle Stile dieses Pakets ----------
(() => {
  const st = document.createElement('style'); st.id = 'aaa-css';
  st.textContent = `
:root{--eo:cubic-bezier(.2,.8,.2,1);--eb:cubic-bezier(.2,1.35,.4,1)}
*{scrollbar-width:thin;scrollbar-color:#3a4366 transparent}
::-webkit-scrollbar{width:9px;height:9px}::-webkit-scrollbar-thumb{background:#323a5c;border-radius:8px;border:2px solid transparent;background-clip:padding-box}::-webkit-scrollbar-track{background:transparent}
/* Szenenbilder */
.art-img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;object-position:50% 80%;background:#11141f}
.art-img:not(.art-on){background:linear-gradient(100deg,#141827 30%,#232a45 50%,#141827 70%) 0 0/300% 100%;animation:artShim 1.2s linear infinite}
.art-img.art-on{animation:artIn .45s ease both}
.art-bg{position:absolute;inset:0;background-size:cover;background-position:center 76%;opacity:0;transition:opacity .5s ease,transform .9s var(--eo);pointer-events:none}
.art-bg.art-on{opacity:1}
@keyframes artShim{from{background-position:100% 0}to{background-position:-100% 0}}
@keyframes artIn{from{opacity:.25}}
img[data-lz]{background:linear-gradient(100deg,rgba(255,255,255,.03) 30%,rgba(255,255,255,.1) 50%,rgba(255,255,255,.03) 70%) 0 0/300% 100%;animation:artShim 1.3s linear infinite;border-radius:8px}
/* Alle Spielmodi */
.playhub{grid-template-columns:repeat(auto-fill,minmax(228px,1fr));gap:12px}
.ph-tile{min-height:136px;overflow:hidden;isolation:isolate;align-content:end;border-radius:16px;padding:12px 14px;background:linear-gradient(135deg,var(--pc),#141726 130%);
  box-shadow:0 0 0 1px rgba(255,255,255,.1),0 10px 24px rgba(0,0,0,.35);transition:transform .2s var(--eo),box-shadow .2s}
.ph-tile .art-bg{z-index:-2;transform:scale(1.3);transform-origin:58% 88%}
.ph-tile::after{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,rgba(8,10,20,0) 38%,rgba(8,10,20,.55) 66%,rgba(8,10,20,.92)),linear-gradient(100deg,color-mix(in srgb,var(--pc) 50%,transparent),transparent 42%)}
.ph-tile::before{content:'';position:absolute;top:0;bottom:0;left:-60%;width:38%;z-index:1;pointer-events:none;background:linear-gradient(105deg,transparent,rgba(255,255,255,.2),transparent);transform:skewX(-18deg);transition:left .7s ease}
.ph-tile:hover{transform:translateY(-3px);box-shadow:0 0 0 2px color-mix(in srgb,var(--pc) 70%,#fff),0 16px 34px rgba(0,0,0,.45)}
.ph-tile:hover::before{left:135%}
.ph-tile:hover .art-bg{transform:scale(1.38)}
.ph-tile:active{transform:translateY(0) scale(.98)}
.ph-ic{position:absolute;top:10px;left:12px;width:36px;height:36px;display:grid;place-items:center;border-radius:11px;background:rgba(10,12,22,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);margin:0}
.ph-txt b{display:block;font-size:18px;font-weight:900;font-style:italic;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.75)}
.ph-txt small{display:block;font-size:12.5px;color:#e6ecf5;text-shadow:0 1px 4px rgba(0,0,0,.9)}
.ph-badge{border-radius:999px;top:10px;right:10px;padding:3px 9px;box-shadow:0 4px 12px rgba(0,0,0,.35);animation:badgePulse 2s ease-in-out infinite}
@keyframes badgePulse{50%{transform:scale(1.08)}}
/* Zentrale: Schnellstart-Kacheln mit Szene */
.qtile{position:relative;overflow:hidden;isolation:isolate;min-height:96px;align-items:flex-end}
@media (min-width:781px) and (min-height:521px){.qtile{min-height:118px}}
.qtile .art-bg{z-index:-2;background-position:60% 80%;transform:scale(1.18);transform-origin:60% 88%}
.qtile::after{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,rgba(8,10,20,0) 40%,rgba(8,10,20,.78)),linear-gradient(100deg,var(--qc,rgba(0,0,0,.4)),transparent 48%)}
.qt-red{--qc:rgba(214,72,94,.6)}.qt-blue{--qc:rgba(79,120,220,.6)}.qt-yellow{--qc:rgba(214,150,30,.6)}.qt-green{--qc:rgba(50,170,100,.6)}
.qtile b{text-shadow:0 2px 6px rgba(0,0,0,.8)}.qtile small{text-shadow:0 1px 4px rgba(0,0,0,.9)}
@media (min-width:781px) and (min-height:521px){.hero-car{min-height:246px}.hero-car .herocv{object-position:50% 66%}}
.qtile:hover .art-bg{transform:scale(1.26)}
/* Seitenköpfe mit Szene */
.pagehead.has-art{position:relative;overflow:hidden;isolation:isolate;min-height:84px}
.pagehead .ph-bg{left:34%;z-index:-1;background-position:50% 82%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 45%);mask-image:linear-gradient(90deg,transparent,#000 45%)}
.pagehead.has-art .ph{max-width:66%}.pagehead.has-art .ph-d{text-shadow:0 1px 4px rgba(0,0,0,.8)}
img.art-img{image-rendering:auto}
.du-pic .du-art{aspect-ratio:2/1;object-position:50% 84%}.du-pl .du-art{aspect-ratio:2/1;object-position:50% 86%;border-radius:10px}
/* VS-Bildschirm */
.prep-vs.vs2{gap:0;align-items:stretch;position:relative}
.prep-vs.vs2>div:not(.prep-x){position:relative;background:#0e111c;border:0;border-radius:14px;overflow:hidden;padding:0 0 8px;min-width:0}
.prep-vs.vs2>div:first-child{box-shadow:0 0 0 1px rgba(92,184,255,.55),0 10px 26px rgba(0,0,0,.4);animation:vsInL .55s var(--eo) both}
.prep-vs.vs2>div:last-child{box-shadow:0 0 0 1px rgba(255,106,124,.55),0 10px 26px rgba(0,0,0,.4);animation:vsInR .55s var(--eo) both}
.prep-vs.vs2 .vs-art{aspect-ratio:2/1;object-position:50% 86%;margin-bottom:6px}
.prep-vs.vs2 .prep-lab{position:absolute;top:0;left:0;right:0;z-index:2;padding:7px 8px 16px;background:linear-gradient(180deg,rgba(6,8,16,.8),transparent);text-shadow:0 2px 6px #000;letter-spacing:1px}
.prep-vs.vs2 .prep-t{font-size:15px}
.prep-vs.vs2 .prep-x{width:58px;height:58px;margin:0 -16px;z-index:3;align-self:center;display:grid;place-items:center;border-radius:50%;color:#fff;font-size:15px;
  background:radial-gradient(circle at 35% 30%,#ffa27a,#d8344a 58%,#6e1222);box-shadow:0 0 0 3px #0d0f1a,0 0 26px rgba(255,80,90,.65);animation:vsPop .55s .3s var(--eb) both}
.vs-stats{display:grid;gap:6px;margin:8px 0 6px;padding:9px 12px;border-radius:12px;background:rgba(0,0,0,.24);box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)}
.vsr{display:grid;grid-template-columns:84px 1fr 96px 1fr 84px;align-items:center;gap:8px;font-size:13px}
.vsl{text-align:center;color:#94b0c2;font-size:11px;letter-spacing:.6px;text-transform:uppercase}
.vsv{font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}.vsr .vsv:first-child{text-align:right}.vsv.win{color:#a7f070}
.vsb{height:7px;border-radius:4px;background:rgba(255,255,255,.07);overflow:hidden;display:flex}.vsb.l{justify-content:flex-end}
.vsb i{display:block;height:100%;width:var(--w);border-radius:4px;animation:vsBar .9s .45s var(--eo) both}
.vsb.l i{background:linear-gradient(270deg,#5cb8ff,#2f6fe0)}.vsb.r i{background:linear-gradient(90deg,#ff6a7c,#c42840)}
.prep-vs.vs-still>div,.prep-vs.vs-still .prep-x,.vs-stats.vs-still i{animation:none!important}
@keyframes vsInL{from{transform:translateX(-46px);opacity:0}}@keyframes vsInR{from{transform:translateX(46px);opacity:0}}
@keyframes vsPop{from{transform:scale(0) rotate(-40deg);opacity:0}}@keyframes vsBar{from{width:0}}
/* Geist-Anzeigen neben (nicht über) der Start-Ampel */
#race .gdelta{left:58.5%;transform:none}
#race .gsplit{left:58.5%;transform:none}
#race .gsplit.pop{animation:gsPop2 .35s cubic-bezier(.2,1.6,.4,1)}
@keyframes gsPop2{0%{transform:scale(.6)}100%{transform:scale(1)}}
/* Ergebnis */
.rr-aaa .rr-side .rr-art{aspect-ratio:2/1;object-position:50% 86%;border-radius:10px;max-width:none;filter:none}
.rr-aaa .rr-head{position:relative;overflow:hidden}
.rr-aaa.rr-w .rr-head::after{content:'';position:absolute;top:0;bottom:0;width:34%;left:-40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.5),transparent);transform:skewX(-20deg);animation:rrShine 1.5s .35s ease-in-out 2}
.rr-aaa.rr-l .rr-head{animation:rrShake .55s .2s both}
@keyframes rrShine{to{left:125%}}
@keyframes rrShake{0%,100%{transform:none}20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(2px)}}
canvas.confetti{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:9}
/* Level-Aufstieg */
#lvl2{position:fixed;inset:0;z-index:95;display:grid;place-items:center;overflow:hidden;cursor:pointer;background:radial-gradient(circle at 50% 45%,rgba(40,30,80,.6),rgba(5,6,12,.86));animation:lvIn .3s ease both}
#lvl2.out{animation:lvOut .38s ease forwards}
.lv-rays{position:absolute;left:50%;top:45%;width:min(130vmin,900px);height:min(130vmin,900px);transform:translate(-50%,-50%);pointer-events:none;
  background:repeating-conic-gradient(from 0deg,rgba(255,205,117,.13) 0 6deg,transparent 6deg 15deg);
  -webkit-mask:radial-gradient(closest-side,#000 18%,transparent 100%);mask:radial-gradient(closest-side,#000 18%,transparent 100%);animation:lvSpin 18s linear infinite}
.lv-card{position:relative;text-align:center;padding:16px 34px 12px;animation:lvPop .6s var(--eb) both}
.lv-top{font-weight:900;font-style:italic;letter-spacing:7px;font-size:22px;color:#ffe9a0;text-shadow:0 0 18px rgba(255,205,117,.75)}
.lv-num{font-weight:900;font-size:min(130px,26vh);line-height:1;color:transparent;background:linear-gradient(180deg,#fffbe6,#ffcd75 45%,#e0782c);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 6px 18px rgba(240,150,40,.55));animation:lvNum .75s .08s var(--eb) both}
.lv-rp{color:#a7f070;font-weight:800;margin-top:2px;text-shadow:0 2px 8px #000}
.lv-un{margin:12px auto 0;display:flex;flex-direction:column;gap:6px;align-items:center}
.lv-un span{font-size:11px;letter-spacing:2.5px;color:#94b0c2;text-transform:uppercase}
.lv-un b{background:rgba(255,255,255,.08);padding:5px 14px;border-radius:999px;color:#fff;box-shadow:inset 0 0 0 1px rgba(255,205,117,.45);animation:fadeUp .4s both}
.lv-tap{margin-top:12px;font-size:11px;color:#94b0c2;opacity:.75}
@keyframes lvIn{from{opacity:0}}@keyframes lvOut{to{opacity:0;transform:scale(1.04)}}
@keyframes lvPop{from{transform:scale(.6);opacity:0}}@keyframes lvNum{from{transform:scale(2.3);opacity:0}}
@keyframes lvSpin{to{transform:translate(-50%,-50%) rotate(360deg)}}
/* Startbildschirm */
#title::before{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(0,0,0,.55))}
#title::after{content:'';position:absolute;left:0;right:0;bottom:0;height:50%;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(5,6,12,0),rgba(5,6,12,.5) 45%,rgba(5,6,12,.9))}
#title.ttl-main .ttl-mid{top:auto;bottom:6%;transform:translateX(-50%);overflow:visible}
.ttl-logo{color:transparent;text-shadow:none;
  background:linear-gradient(110deg,transparent 42%,rgba(255,255,255,.95) 50%,transparent 58%) 160% 0/260% 100% no-repeat,linear-gradient(180deg,#fff7d6 0%,#ffd27e 40%,#ef8a3c 61%,#ffd98f 63%,#ffcd75 100%);
  -webkit-background-clip:text;background-clip:text;filter:drop-shadow(4px 4px 0 #5d275d) drop-shadow(0 0 18px rgba(255,170,80,.45));
  animation:ttlDrop 1s .15s var(--eb) both,ttlShine 5s 1.6s ease-in-out infinite}
.ttl-logo small{color:#73eff7;-webkit-text-fill-color:#73eff7;animation:fadeUp .6s .9s both}
#title:not(.ttl-main) .ttl-logo{opacity:.18;transition:opacity .3s}
@keyframes ttlDrop{from{transform:translateY(-36px) scale(1.18);opacity:0}}
@keyframes ttlShine{0%{background-position:160% 0,0 0}45%,100%{background-position:-60% 0,0 0}}
.ttl-menu{display:flex;flex-direction:column;align-items:center;gap:12px;animation:ttlUp .8s .45s var(--eo) both}
@keyframes ttlUp{from{transform:translateY(28px);opacity:0}}
.ttl-play{display:inline-flex;align-items:center;gap:14px;font-family:inherit;font-weight:900;font-style:italic;font-size:30px;letter-spacing:3px;padding:14px 54px;border-radius:16px;color:#fff;border:0;cursor:pointer;
  background:linear-gradient(180deg,#62e69d,#1d9a52);text-shadow:0 2px 6px rgba(0,0,0,.4);position:relative;overflow:hidden;
  box-shadow:inset 0 0 0 2px rgba(255,255,255,.22),inset 0 -4px 0 rgba(0,0,0,.18),0 12px 32px rgba(31,158,85,.5),0 0 0 1px rgba(0,0,0,.5);animation:ttlBreath 2.6s ease-in-out infinite;transition:transform .15s var(--eo),filter .15s}
.ttl-play::after{content:'';position:absolute;top:0;bottom:0;width:30%;left:-45%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.45),transparent);transform:skewX(-20deg);animation:ttlSweep 3.4s 1.3s ease-in-out infinite;pointer-events:none}
.ttl-play:hover{filter:brightness(1.08);transform:translateY(-2px)}.ttl-play:active{transform:translateY(1px) scale(.98)}
.tp-ic{width:0;height:0;border-style:solid;border-width:11px 0 11px 18px;border-color:transparent transparent transparent #fff;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
@keyframes ttlBreath{50%{box-shadow:inset 0 0 0 2px rgba(255,255,255,.3),inset 0 -4px 0 rgba(0,0,0,.18),0 14px 44px rgba(60,220,130,.75),0 0 0 1px rgba(0,0,0,.5)}}
@keyframes ttlSweep{0%{left:-45%}40%,100%{left:135%}}
.ttl-save{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;padding:8px 14px;border-radius:14px;background:rgba(14,17,30,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),0 10px 24px rgba(0,0,0,.4)}
.ts-n{font-weight:900;font-style:italic;color:#ffcd75;font-size:16px;margin-right:4px}
.ts-c{display:inline-flex;gap:5px;align-items:center;font-size:13px;color:#dfe6f0;padding:2px 9px;border-radius:999px;background:rgba(255,255,255,.07);font-variant-numeric:tabular-nums}
#title.ttl-main .ttl-sub{margin-top:0;padding:6px 14px;border-radius:12px;background:rgba(14,17,30,.6)}
.ttl-row{display:flex;gap:8px;justify-content:center}
#app.app-in{animation:appIn .7s var(--eo) both}
@keyframes appIn{from{opacity:0;transform:scale(1.025);filter:blur(6px)}}
/* Shop */
.gpk,.cpk2{position:relative;overflow:hidden;transition:transform .2s var(--eo),box-shadow .2s}
.gpk:hover,.cpk2:hover,.prem2:hover{transform:translateY(-3px)}
.gpk.pop{box-shadow:0 0 0 2px rgba(92,184,255,.7),0 10px 26px rgba(40,120,220,.3)}
.gpk.best{box-shadow:0 0 0 2px rgba(255,205,117,.9),0 10px 30px rgba(255,180,60,.35);background:linear-gradient(180deg,#3a3420,#252a44 60%)}
.gem-art{position:relative;height:88px;margin:4px 0}
.gem-art img{position:absolute;transform:translate(-50%,-50%);filter:drop-shadow(0 4px 8px rgba(40,160,255,.45));animation:gemBob 3s ease-in-out infinite}
.gem-art .spark{position:absolute;left:62%;top:22%;width:12px;height:12px;background:radial-gradient(circle,#fff 0 18%,transparent 60%);animation:spark 2.2s ease-in-out infinite;pointer-events:none}
.gem-art .spark.s2{left:30%;top:58%;animation-delay:1.1s}
@keyframes gemBob{50%{transform:translate(-50%,calc(-50% - 4px))}}
@keyframes spark{0%,60%,100%{transform:scale(0) rotate(0);opacity:0}75%{transform:scale(1.6) rotate(45deg);opacity:1}}
.cash-art{position:relative;height:84px;margin:4px 0}
.cash-art img{position:absolute;left:50%;width:74px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.4))}
.cpk2:hover .cash-art img{animation:cashUp .5s ease}
@keyframes cashUp{50%{margin-bottom:5px}}
.starter2{position:relative;overflow:hidden;background:linear-gradient(110deg,#4a1f5e,#24306a 60%,#173a5a)!important;box-shadow:0 0 0 2px rgba(195,139,255,.6),0 12px 30px rgba(120,60,200,.35)}
.starter2::after{content:'';position:absolute;top:0;bottom:0;width:26%;left:-40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.16),transparent);transform:skewX(-20deg);animation:ttlSweep 4s 1s ease-in-out infinite;pointer-events:none}
.starter2 .st-art{width:200px;flex:0 0 200px;aspect-ratio:2/1;border-radius:12px;box-shadow:0 0 0 1px rgba(255,255,255,.15)}
.prem2 .prem-art{aspect-ratio:2/1;border-radius:10px;margin-bottom:2px}
.race-me-art{aspect-ratio:2/1;object-position:50% 88%;border-radius:12px;margin-top:6px;box-shadow:0 0 0 1px rgba(255,255,255,.1)}
.model-art{aspect-ratio:2/1;border-radius:10px;object-position:50% 82%}
.prem2{transition:transform .2s var(--eo)}
.glowbtn{animation:glowPulse 1.8s ease-in-out infinite}
@keyframes glowPulse{50%{box-shadow:0 0 0 3px rgba(255,205,117,.35),0 0 24px rgba(255,205,117,.6)}}
/* Forschung: weiches Leuchten statt Blinken */
.tnode{border-radius:10px;transition:transform .18s var(--eo),box-shadow .18s}
.tnode:not(.lock):hover{transform:translateY(-2px)}
.tnode.avail{animation:techGlow 2.2s ease-in-out infinite;background:linear-gradient(180deg,#5a4920,#3e3218)}
@keyframes techGlow{0%,100%{box-shadow:0 0 0 1px rgba(255,205,117,.55)}50%{box-shadow:0 0 0 2px rgba(255,205,117,.95),0 0 18px rgba(255,205,117,.45)}}
/* Knöpfe, Karten, Navigation, Fenster */
.btn{transition:transform .14s var(--eo),filter .14s,box-shadow .14s}
.btn:not(:disabled):not(.lock):hover{transform:translateY(-1px);filter:brightness(1.1)}
.btn:not(:disabled):not(.lock):active{transform:translateY(1px) scale(.97)}
.btn:focus-visible,.ph-tile:focus-visible,.qtile:focus-visible{outline:2px solid #ffcd75;outline-offset:2px}
.btn.green.big:not(.lock){position:relative;overflow:hidden}
.btn.green.big:not(.lock)::before{content:'';position:absolute;top:0;bottom:0;width:26%;left:-45%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.36),transparent);transform:skewX(-20deg);animation:ttlSweep 3.8s 1s ease-in-out infinite;pointer-events:none}
.gcard,.cards>.card{transition:transform .2s var(--eo),box-shadow .2s}
.gcard:hover,.cards>.card:hover{transform:translateY(-2px)}
#content.anim :is(.playhub,.qtiles,.cards,.gcards)>*{animation:fadeUp .4s var(--eo) both;animation-delay:calc(var(--i,0) * 42ms + 70ms)}
#nav button{position:relative;transition:background .15s,transform .15s var(--eo)}
#nav button:not(.on):hover{transform:translateX(3px)}
#nav button.on::before{content:'';position:absolute;left:-6px;top:22%;bottom:22%;width:4px;border-radius:0 4px 4px 0;background:#ffcd75;box-shadow:0 0 10px rgba(255,205,117,.85);animation:navBar .35s var(--eo)}
@keyframes navBar{from{transform:scaleY(0)}}
#tb-xp{transition:width .7s var(--eo)}
.toast{animation:toastIn .42s var(--eb) both;background:rgba(36,42,68,.94)}
.toast.out{animation:toastOut .3s ease-in forwards}
@keyframes toastIn{from{transform:translateX(110%) scale(.92);opacity:0}}
@keyframes toastOut{to{transform:translateX(70%);opacity:0}}
#modal.ov:not(.hidden){animation:ovFade .22s ease both}
body:not(.gfx-low) #modal.ov{backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
@keyframes ovFade{from{background:rgba(8,9,18,0)}}
h2.title{animation:none}
body.gfx-low .ph-tile::before,body.gfx-low .btn::before,body.gfx-low .ttl-play::after,body.gfx-low .starter2::after{display:none}
body.gfx-low .lv-rays,body.gfx-low .gem-art img,body.gfx-low .ph-badge{animation:none}
/* Handy quer */
@media (orientation:landscape) and (max-height:520px){
  .ph-tile{min-height:104px;padding:9px 11px}.ph-txt b{font-size:15px}.ph-ic{width:30px;height:30px;top:7px;left:8px}
  .playhub{grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}
  .qtile{min-height:66px}
  .vsr{grid-template-columns:64px 1fr 74px 1fr 64px;font-size:11px;gap:5px}.vs-stats{padding:6px 8px;gap:4px}
  .prep-vs.vs2 .prep-x{width:44px;height:44px;margin:0 -12px;font-size:12px}
  #title.ttl-main .ttl-mid{bottom:3%}
  .ttl-play{font-size:21px;padding:9px 34px;border-radius:13px;gap:10px}.tp-ic{border-width:8px 0 8px 13px}
  .ttl-save{padding:5px 10px;gap:6px}.ts-n{font-size:14px}.ts-c{font-size:11.5px}
  .ttl-menu{gap:7px}
  .lv-num{font-size:min(96px,30vh)}.lv-top{font-size:17px}
  .starter2 .st-art{width:140px;flex-basis:140px}
  .gem-art,.cash-art{height:64px}
}
@media (max-width:600px){ .vsr{grid-template-columns:58px 1fr 66px 1fr 58px;font-size:11px} .starter2 .st-art{display:none} }
`;
  document.head.appendChild(st);
})();
