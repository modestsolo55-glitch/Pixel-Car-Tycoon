// Vorschaubild für geteilte Links (WhatsApp, Discord, Facebook …): 1200x630 aus der echten Startszene + Pixel-Logo.
// Aufruf: python tools/harness.py ogimage "$(pwd)/tools/ogimage.js" 1300x900 > tools/.out/og.json  (dann og-image.png speichern)
const W = 1200, H = 630;
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
const sc = document.createElement('canvas'); sc.width = 320; sc.height = 180; const sctx = hdCtx(sc, 4);
drawTitleScene(sctx, 6.2);
g.imageSmoothingEnabled = false;
const k = W / 320, sh = 180 * k;
g.drawImage(sc, 0, 0, sc.width, sc.height, 0, -(sh - H) * 0.62, W, sh);
const v = g.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.45, W * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
g.fillStyle = v; g.fillRect(0, 0, W, H);
const gr = g.createLinearGradient(0, H * 0.5, 0, H); gr.addColorStop(0, 'rgba(5,6,12,0)'); gr.addColorStop(1, 'rgba(5,6,12,0.92)');
g.fillStyle = gr; g.fillRect(0, 0, W, H);
const top = g.createLinearGradient(0, 0, 0, H * 0.4); top.addColorStop(0, 'rgba(5,6,12,0.55)'); top.addColorStop(1, 'rgba(5,6,12,0)');
g.fillStyle = top; g.fillRect(0, 0, W, H * 0.4);
const L = pixelLogoURL('AUTOTYCOON', 10);
g.drawImage(L.cv, Math.round((W - L.w) / 2), 34);
g.textAlign = 'center'; g.fillStyle = '#73eff7'; g.font = '800 22px system-ui, Segoe UI, Arial, sans-serif';
g.save(); g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 8;
const sub = 'BAUEN  ·  TUNEN  ·  RENNEN'; let x0 = W / 2 - g.measureText(sub).width / 2 - (sub.length - 1) * 2.5; g.textAlign = 'left';
for (const ch of sub) { g.fillText(ch, x0, 34 + L.h + 26); x0 += g.measureText(ch).width + 5; }
g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = '900 italic 46px system-ui, Segoe UI, Arial, sans-serif';
g.fillText('Baue deine Autofirma. Gewinne Drag Races.', W / 2, H - 92);
g.fillStyle = '#ffcd75'; g.font = '800 26px system-ui, Segoe UI, Arial, sans-serif';
g.fillText('Kostenlos im Browser spielen – auch offline', W / 2, H - 48);
g.restore();
return { og: cv.toDataURL('image/png'), w: W, h: H };   // als og-image.png speichern und danach (PIL) zu og-image.jpg unter 260 KB umwandeln
