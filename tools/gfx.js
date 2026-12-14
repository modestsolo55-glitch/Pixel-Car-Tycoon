// Grafik-Automatik: Stufen runter bei Rucklern, wieder hoch, wenn flüssig
loginAs('admin', false); ACTIONS.ngStart(); S.speed = 0;
const out = { mode0: SET.gfxMode, lvl0: SET.gfx };
SET.gfxMode = 'auto'; gfxSet('high');
let t = 1000; const feed = (ms, sec) => { for (let i = 0; i < sec * 1000 / ms; i++) { t += ms; gfxFrame(t, false); } };
feed(16.7, 2); feed(33, 6); out.afterSlow = SET.gfx;
feed(33, 6); out.afterSlow2 = SET.gfx;
feed(16.7, 20); out.goodShort = SET.gfx;
feed(16.7, 40); out.goodLong = SET.gfx;
feed(16.7, 60); out.goodLonger = SET.gfx;
// Hidden/Pause: lange Lücke darf nichts auslösen
t += 5000; feed(16.7, 1); out.gap = SET.gfx;
// Einstellungen
ACTIONS.setGfx({ v: 'mid' }); out.manual = [SET.gfxMode, SET.gfx, gfxScale()];
feed(40, 10); out.manualStays = SET.gfx;
ACTIONS.setGfx({ v: 'auto' }); out.auto = SET.gfxMode;
openModal(settingsHTML(true), true); out.row = [...document.querySelectorAll('[data-act=setGfx]')].map(b => b.textContent + (b.classList.contains('sel') ? '*' : '')).join(' ');
closeModal();
return out;
