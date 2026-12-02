/* =============================================================================
   Teil 10x: Spielstand absichern
   - iPhone/iPad: Safari löscht Webseiten-Daten, wenn die Seite ~7 Tage nicht
     geöffnet wurde. Als App auf dem Home-Bildschirm passiert das nicht → Hinweis.
   - Sicherung als Datei (auf dem Handy über „Teilen“ → „In Dateien sichern“)
     oder als Code zum Kopieren/Einfügen; Erinnerung alle 5 Tage.
   - Browser wird gebeten, den Speicher dauerhaft zu behalten.
   ============================================================================= */
const SAFE_DAYS = 5;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => { try { return !!(navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)); } catch (e) { return false; } };
const safeKey = k => 'at_safe_' + k + ':' + (typeof AUTH_USER !== 'undefined' ? AUTH_USER : '');
const safeGet = k => { try { return localStorage.getItem(safeKey(k)); } catch (e) { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(safeKey(k), v); } catch (e) { /* egal */ } };
const lastBackupDays = () => { const t = +safeGet('backup') || 0; return t ? (Date.now() - t) / 864e5 : Infinity; };
function backupDone() { safeSet('backup', String(Date.now())); }
function backupAgeText() { const d = lastBackupDays(); return d === Infinity ? 'noch nie' : d < 1 ? 'heute' : 'vor ' + Math.floor(d) + ' Tag' + (Math.floor(d) === 1 ? '' : 'en'); }

/** Sicherungsdatei: auf dem Handy über das Teilen-Menü (dort „In Dateien sichern“), sonst als Download */
function backupFile() {
  saveGame();
  const data = { game: 'AutoTycoon', format: 1, exported: new Date().toISOString(), user: AUTH_USER, state: S };
  const safe = String(S.company || 'spiel').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 30);
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  const name = `AutoTycoon_${safe}_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
  const text = JSON.stringify(data);
  try {
    const file = new File([text], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && /Mobi|iPhone|iPad|Android/i.test(navigator.userAgent)) {
      navigator.share({ files: [file], title: 'AutoTycoon Sicherung' }).then(() => { backupDone(); toast(`${ico('check')} Sicherung geteilt. Tipp: „In Dateien sichern“ wählen.`, 'good', 6000); }).catch(() => {});
      return;
    }
  } catch (e) { /* weiter mit Download */ }
  const blob = new Blob([text], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  backupDone(); toast(`${ico('check')} Sicherung gespeichert: <b>${esc(name)}</b>`, 'good', 6000);
}
ACTIONS.exportSave = () => backupFile();
ACTIONS.backupFile = () => { backupFile(); if (!$('#modal').classList.contains('hidden') && $('.safe-box')) closeModal(); };
/** Sicherungs-Code: der ganze Spielstand als Text – z. B. in Notizen einfügen */
ACTIONS.copySaveCode = () => {
  saveGame();
  const code = 'ATSAVE1:' + JSON.stringify({ game: 'AutoTycoon', format: 1, exported: new Date().toISOString(), user: AUTH_USER, state: S });
  const done = () => { backupDone(); toast(`${ico('check')} Sicherungs-Code kopiert (${Math.round(code.length / 1024)} KB). Füge ihn z. B. in die Notizen-App ein.`, 'good', 7000); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done).catch(() => showCodeBox(code));
  else showCodeBox(code);
};
function showCodeBox(code) {
  openModal(`<h2 class="title">${ico('box', 'big')} Sicherungs-Code</h2><div class="hint">Alles markieren, kopieren und z. B. in die Notizen-App einfügen.</div>
    <textarea readonly style="width:100%;height:160px;font-size:10px" onclick="this.select()">${esc(code)}</textarea>
    <div class="flex"><span class="sp"></span><button class="btn gray" data-act="close">Fertig</button></div>`, true);
  backupDone();
}
ACTIONS.pasteSaveCode = () => {
  openModal(`<h2 class="title">${ico('box', 'big')} Sicherungs-Code einfügen</h2><div class="hint">Füge hier deinen Sicherungs-Code ein (beginnt mit ATSAVE1:). Dein aktueller Spielstand wird ersetzt.</div>
    <textarea id="safe-code" style="width:100%;height:140px;font-size:10px" placeholder="ATSAVE1:{...}"></textarea>
    <div class="flex"><button class="btn gray" data-act="close">Abbrechen</button><span class="sp"></span><button class="btn green" data-act="pasteSaveGo">Laden</button></div>`, true);
};
ACTIONS.pasteSaveGo = () => {
  const t = (($('#safe-code') || {}).value || '').trim().replace(/^ATSAVE1:/, '');
  const r = t && parseImport(t);
  if (!r) { toast('Dieser Code ist kein gültiger Spielstand.', 'bad'); return; }
  confirmBox(`Spielstand laden?<br><b>${r.info}</b>`, () => applyImport(r.st), 'Laden');
};

// ---------- Hinweise beim Spielstart ----------
function homeScreenHint() {
  openModal(`<div class="safe-box"><h2 class="title">${ico('star', 'big')} Wichtig für iPhone & iPad</h2>
    <div class="hint" style="color:var(--text)">Safari löscht die Daten einer Webseite, wenn du sie etwa <b>7 Tage nicht öffnest</b> – dann wäre dein Spielstand weg.
    Als App auf dem Home-Bildschirm passiert das nicht, und das Spiel startet im Vollbild:</div>
    <ol class="safe-steps"><li>Unten auf das <b>Teilen-Symbol</b> tippen (Quadrat mit Pfeil nach oben)</li><li><b>„Zum Home-Bildschirm“</b> wählen</li><li>Ab jetzt AutoTycoon über das neue <b>App-Symbol</b> starten</li></ol>
    <div class="hint">Wichtig: Die App auf dem Home-Bildschirm hat einen eigenen Speicher. Sichere deinen Spielstand vorher hier und lade ihn in der App über Menü → „Code einfügen“.</div>
    <div class="flex"><button class="btn gray" data-act="safeNoHome">Nicht mehr zeigen</button><button class="btn" data-act="copySaveCode">Code kopieren</button><span class="sp"></span><button class="btn green" data-act="close">Verstanden</button></div></div>`, true);
  safeSet('homeHint', String(Date.now()));
}
ACTIONS.safeNoHome = () => { safeSet('homeHint', '9999999999999'); closeModal(); };
function backupReminder() {
  openModal(`<div class="safe-box"><h2 class="title">${ico('box', 'big')} Zeit für eine Sicherung</h2>
    <div class="hint" style="color:var(--text)">Dein Spielstand ist nur in diesem Browser gespeichert. Letzte Sicherung: <b>${backupAgeText()}</b>.
    Mit einer Sicherung kannst du jederzeit weiterspielen – auch auf einem anderen Gerät.</div>
    <div class="flex" style="flex-wrap:wrap;gap:6px;margin-top:6px"><button class="btn green" data-act="backupFile">${ico('box')} Sicherungsdatei</button><button class="btn" data-act="copySaveCode">Code kopieren</button><span class="sp"></span><button class="btn gray" data-act="safeLater">Später</button></div></div>`, true);
}
ACTIONS.safeLater = () => { safeSet('backupAsk', String(Date.now())); closeModal(); };
function safeCheck() {
  if (!S) return;
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* egal */ }
  if (!$('#modal').classList.contains('hidden') || RACE || (typeof DIRT !== 'undefined' && DIRT) || !S.tutDone) return;
  if (isIOS() && !isStandalone() && Date.now() - (+safeGet('homeHint') || 0) > 3 * 864e5) { homeScreenHint(); return; }
  const asked = (Date.now() - (+safeGet('backupAsk') || 0)) / 864e5;
  if (S.level >= 3 && lastBackupDays() > SAFE_DAYS && asked > 2) backupReminder();
}
// nach dem Laden eines Spielstands einmal prüfen (wenn keine Tour/News offen ist)
setTimeout(function safeLoop() { try { safeCheck(); } catch (e) { /* egal */ } }, 9000);
setInterval(() => { try { safeCheck(); } catch (e) { /* egal */ } }, 30 * 60000);

(() => {
  const st = document.createElement('style');
  st.textContent = `.safe-steps{margin:6px 0 8px 18px;line-height:1.7}.safe-steps b{color:var(--yellow)}`;
  document.head.appendChild(st);
})();
