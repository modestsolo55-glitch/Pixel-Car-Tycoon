/* =============================================================================
   Teil 9p: Fotomodus – dein Auto vor einer Strecke deiner Wahl, ohne Anzeigen.
   Strecke und Tageszeit wählbar, Name ein-/ausblenden, speichern oder teilen.
   ============================================================================= */
const PHOTO = { track: null, tod: 'day', text: true, angle: 0.5 };
const photoTracks = () => Object.keys(TRACKS).filter(k => !S || S.level >= (TRACKS[k].lvl || 1));
ACTIONS.dphoto = () => {
  if (!PHOTO.track || !photoTracks().includes(PHOTO.track)) PHOTO.track = photoTracks().includes(RSEL.track) ? RSEL.track : 'sunset';
  photoOpen();
};
function photoOpen() { openModal(photoHTML()); setTimeout(photoDraw, 20); }
function photoHTML() {
  const can = !!(navigator.share && navigator.canShare);
  return `<h2 class="title">${ico('star', 'big')} Fotomodus</h2>
    <canvas id="photocv" width="960" height="540" style="width:100%;image-rendering:pixelated;display:block;background:#000;box-shadow:0 0 0 3px var(--line)"></canvas>
    <div class="lbl">Strecke</div><div class="opts">${photoTracks().map(k => `<button class="btn sm ${k === PHOTO.track ? 'sel' : ''}" data-act="phTrack" data-v="${k}">${esc(TRACKS[k].name)}</button>`).join('')}</div>
    <div class="flex" style="flex-wrap:wrap;gap:6px;margin-top:6px">
      <div class="opts" style="margin:0">${[['day', 'Tag'], ['night', 'Nacht']].map(([v, l]) => `<button class="btn sm ${PHOTO.tod === v ? 'sel' : ''}" data-act="phTod" data-v="${v}">${l}</button>`).join('')}</div>
      <button class="btn sm ${PHOTO.text ? 'green' : 'gray'}" data-act="phText">Name ${PHOTO.text ? 'an' : 'aus'}</button>
      <span class="sp"></span>
      <button class="btn green" data-act="phSave">Speichern</button>
      ${can ? '<button class="btn yellow" data-act="phShare">Teilen</button>' : ''}
      <button class="btn gray" data-act="close">Schliessen</button></div>`;
}
ACTIONS.phTrack = d => { PHOTO.track = d.v; photoOpen(); };
ACTIONS.phTod = d => { PHOTO.tod = d.v; photoOpen(); };
ACTIONS.phText = () => { PHOTO.text = !PHOTO.text; photoOpen(); };

/** Bild zusammensetzen (320 x 180 Szenenpixel, 3-fach aufgelöst) */
function photoDraw() {
  const cv = $('#photocv'); if (!cv) return;
  const ctx = cv.getContext('2d'); ctx.setTransform(3, 0, 0, 3, 0, 0); ctx.imageSmoothingEnabled = false;
  const prevBG = _raceBG, prevRW = RW_; RW_ = RW0;
  const key = PHOTO.track + '|' + PHOTO.tod, BG = _raceBGCache[key] || (_raceBGCache[key] = buildRaceBG(PHOTO.track, PHOTO.tod));
  _raceBG = BG;
  const T = BG.T, night = !!T.night, TH = THEMES[T.scene], t = 1.7;
  const camX = 40, W = x => Math.round((x - camX) * PPM * 2) / 2;
  const safe = f => { try { f(); } catch (e) { /* Kulisse ohne diesen Teil */ } };
  try {
    ctx.fillStyle = `rgb(${T.skyTop.join(',')})`; ctx.fillRect(0, 0, 320, 180);
    ctx.drawImage(BG.sky, 0, 0, 320, 80);
    if (TH && TH.landmark) safe(() => { if (night) ctx.filter = 'brightness(0.4) saturate(0.75)'; TH.landmark(ctx, t); ctx.filter = 'none'; });
    ctx.drawImage(BG.skyline, 0, 10);
    const V = BG.standsV ? BG.standsV[1] : BG.stands, st = V[T.town ? (night ? 1 : 0) : 0];
    for (let x = -60; x < 320; x += 192) ctx.drawImage(st, x, 34);
    const TW = T.wall; ctx.fillStyle = TW[0]; ctx.fillRect(0, 66, 320, 9); ctx.fillStyle = TW[1]; ctx.fillRect(0, 66, 320, 1); ctx.fillStyle = TW[2]; ctx.fillRect(0, 74, 320, 1);
    for (let x = 0; x < 320; x += 64) for (let y = 75; y < 168; y += 26) { const hh = Math.min(26, 168 - y); ctx.drawImage(BG.asph, 0, 0, 64, hh, x, y, 64, hh); }
    ctx.fillStyle = '#c8ccd4'; ctx.fillRect(0, 75, 320, 1);
    for (let x = 6; x < 320; x += 40) { ctx.fillStyle = '#e4e6ec'; ctx.fillRect(x, 104, 20, 1); }
    ctx.fillStyle = '#e8d44d'; ctx.fillRect(0, 165, 320, 1);
    if (night) { ctx.fillStyle = 'rgba(4,6,20,0.42)'; ctx.fillRect(0, 30, 320, 150); }
    if (TH && TH.front) safe(() => { if (night) ctx.filter = 'brightness(0.55) saturate(0.85)'; TH.front(ctx, W, camX, t); ctx.filter = 'none'; });
    ctx.fillStyle = night ? '#2a2c38' : '#8a8e98'; ctx.fillRect(0, 167, 320, 13); ctx.fillStyle = night ? '#3a3e4c' : '#a8acb6'; ctx.fillRect(0, 167, 320, 1);
    // Auto gross im Vordergrund (doppelte Grösse, ganzzahlig skaliert = scharf)
    const d = Object.assign({}, S.draft), s = renderCar(d, { angle: PHOTO.angle, lights: night }), SC = 2;
    const gy = 160, x0 = Math.round(160 - s.W * SC / 2);
    if (night) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(lightCone('head'), x0 + (s.ox + s.L) * SC - 4, gy - 40, 140, 64); ctx.restore(); }
    const sg = ctx.createRadialGradient(x0 + (s.ox + s.L / 2) * SC, gy, 4, x0 + (s.ox + s.L / 2) * SC, gy, s.L * SC * 0.6);
    sg.addColorStop(0, 'rgba(0,0,0,0.45)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.fillRect(x0, gy - 8, s.W * SC, 14);
    ctx.drawImage(s.cv, x0, gy - s.gy * SC, s.W * SC, s.H * SC);
    if (TH && TH.ambient) safe(() => TH.ambient(ctx, camX, t));
    // Vignette
    const g = ctx.createRadialGradient(160, 100, 70, 160, 100, 220); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${night ? 0.5 : 0.28})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 180);
    if (PHOTO.text) {
      const car = computeCar(S.draft), nm = String(S.draft.name || 'Mein Auto').toUpperCase().slice(0, 24);
      ctx.fillStyle = 'rgba(10,12,20,0.72)'; ctx.fillRect(6, 6, Math.max(textW(nm), 130) + 12, 24);
      cxText(ctx, nm, 12, 10, '#ffcd75', 1);
      cxText(ctx, `${S.company.toUpperCase().slice(0, 16)} - ${carKnown(car) ? car.ps + ' PS - 1/4 ' + car.t14.toFixed(2) + ' S' : BODIES[S.draft.body].name.toUpperCase()}`, 12, 19, '#c8ccd4', 1);
      cxText(ctx, TRACKS[PHOTO.track].name.toUpperCase(), 314, 171, 'rgba(255,255,255,0.7)', 1, 'r');
    }
  } finally { _raceBG = prevBG; RW_ = prevRW; }
}
function photoBlob(cb) { const cv = $('#photocv'); if (cv) cv.toBlob(cb, 'image/png'); }
const photoName = () => 'autotycoon_' + String((S.draft && S.draft.name) || 'auto').replace(/[^a-z0-9_-]+/gi, '_') + '.png';
ACTIONS.phSave = () => photoBlob(b => {
  const a = document.createElement('a'); a.download = photoName(); a.href = URL.createObjectURL(b); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(`${ico('star')} Foto gespeichert`, 'good');
});
ACTIONS.phShare = () => photoBlob(async b => {
  try {
    const f = new File([b], photoName(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'Mein Auto in AutoTycoon' });
    else ACTIONS.phSave();
  } catch (e) { /* abgebrochen */ }
});
