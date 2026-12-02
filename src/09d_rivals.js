/* =============================================================================
   Teil 9d: Konkurrenzfirmen & Marktanteile
   Vier KI-Hersteller entwickeln ihre Autos laufend weiter. Je besser dein Auto
   im Vergleich zum besten Konkurrenten seiner Klasse, desto mehr verkaufst du.
   ============================================================================= */
const RIVALS = [
  { id: 'vortek',    name: 'Vortek Motors',     color: '#ef7d57', focus: { small: 1.12, family: 1.0, suv: 0.9, sport: 0.8, super: 0.55, hyper: 0.4 }, models: ['Pico', 'Strada', 'Terra', 'Furia', 'Saetta', 'Zenith'] },
  { id: 'kessler',   name: 'Kessler AG',        color: '#41a6f6', focus: { small: 0.85, family: 1.15, suv: 1.12, sport: 0.9, super: 0.7, hyper: 0.55 }, models: ['Mini', 'Kombi K5', 'Gelande X', 'Rapido', 'Blitz GT', 'Omega'] },
  { id: 'raijin',    name: 'Raijin Industries', color: '#a7f070', focus: { small: 0.95, family: 0.8, suv: 0.85, sport: 1.2, super: 1.1, hyper: 0.85 }, models: ['Kei', 'Sedan R', 'Yama', 'Kaze', 'Raiden', 'Tenkai'] },
  { id: 'stellmark', name: 'Stellmark',         color: '#c040a0', focus: { small: 0.35, family: 0.6, suv: 0.95, sport: 1.0, super: 1.22, hyper: 1.25 }, models: ['Petit', 'Royale', 'Atlante', 'Lumen', 'Vortice', 'Aeternum'] }
];
// Gesamtmarkt je Klasse (Autos pro Tag, die die Konkurrenz verkauft)
const CLASS_MARKET = { small: 3.5, family: 4.5, suv: 3.5, sport: 1.4, super: 0.35, hyper: 0.07 };
const RIVAL_BASE = { small: 46, family: 46, suv: 46, sport: 48, super: 52, hyper: 56 };

function ensureRivals() {
  if (!S.rivals) {
    S.rivals = {};
    for (const r of RIVALS) { const sc = {}; for (const c of CLASS_ORDER) sc[c] = Math.round(RIVAL_BASE[c] * r.focus[c] + rand(-3, 3)); S.rivals[r.id] = { score: sc, gen: {} }; }
    S.rivalNext = 40;
  }
  return S.rivals;
}
/** bester Konkurrenzwert einer Klasse (wächst mit der Zeit) */
function rivalBest(cls) {
  const R = ensureRivals(), drift = Math.min(25, S.day / 365 * 7);
  let best = 0, who = RIVALS[0];
  for (const r of RIVALS) { const v = Math.min(96, R[r.id].score[cls] + drift * r.focus[cls]); if (v > best) { best = v; who = r; } }
  return { v: best, r: who };
}
/** Nachfrage-Faktor: dein Auto im Vergleich zur besten Konkurrenz */
function rivalFactor(car) {
  const q = Math.max(car.score.family, car.score.sport, car.score.hyper, 1);
  const R = rivalBest(car.cls).v;
  return clamp(2 * Math.pow(q, 3) / (Math.pow(q, 3) + Math.pow(R, 3)), 0.15, 1.8) * (S.rivalFx ? rivalFxMul(car.cls) : 1);
}
/** dein Marktanteil in einer Klasse (aus erwarteter Nachfrage) */
function classShare(cls) {
  let mine = 0;
  for (const m of S.models) if (BODIES[m.body].cls === cls) mine += demandBreakdown(m).total;
  return mine / (mine + CLASS_MARKET[cls] * (0.6 + rivalBest(cls).v / 120));
}
function bestShare() { let b = 0; for (const c of CLASS_ORDER) if (S.models.some(m => BODIES[m.body].cls === c)) b = Math.max(b, classShare(c)); return b; }

// ---------- Branchen-News: Konkurrenz reagiert auf den Markt ----------
// Jede Nachricht kann einen zeitlich begrenzten Effekt auf DEINE Nachfrage in einer Klasse haben
// (S.rivalFx). Preissenkungen und Werbeoffensiven kann man mit einer Gegenaktion kontern.
const RIVAL_NEWS = {
  model:    { w: 30, title: 'Neues Modell',        icon: 'car',     good: false },
  price:    { w: 22, title: 'Preissenkung',        icon: 'money',   good: false, counter: true },
  ads:      { w: 13, title: 'Werbeoffensive',      icon: 'ad',      good: false, counter: true },
  recall:   { w: 11, title: 'Rückruf',             icon: 'wrench',  good: true },
  shortage: { w: 9,  title: 'Lieferengpass',       icon: 'box',     good: true },
  test:     { w: 15, title: 'Vergleichstest',      icon: 'trophy',  good: null }
};
const CLASS_COUNTER = { small: 1, family: 1, suv: 1.1, sport: 1.3, super: 1.8, hyper: 2.6 };
const rivalById = id => RIVALS.find(r => r.id === id) || RIVALS[0];
const rivalFxList = () => (S.rivalFx = S.rivalFx || []);
const rivalFxActive = () => rivalFxList().filter(f => f.until > S.day);
/** Faktor auf deine Nachfrage in einer Klasse durch laufende Konkurrenz-Ereignisse */
function rivalFxMul(cls) {
  let m = 1;
  for (const f of rivalFxActive()) if (f.cls === cls) m *= f.countered ? Math.max(1, f.mul) : f.mul;
  return clamp(m, 0.55, 1.5);
}
/** geschätzter Gewinnverlust bis zum Ende des Effekts (berücksichtigt, ob die Fabrik überhaupt mehr bauen könnte) */
function rivalLossEst(f) {
  if (f.countered || f.mul >= 1) return 0;
  let lost = 0;
  for (const m of S.models) {
    if (BODIES[m.body].cls !== f.cls) continue;
    const r = modelProfitDay(m), margin = (m.price || carOf(m).value) - carOf(m).prodCost;
    const cap = r.cap > 0 ? r.cap : Infinity, base = r.dmd / f.mul;
    lost += Math.max(0, Math.min(base, cap) - Math.min(r.dmd, cap)) * Math.max(0, margin);
  }
  return Math.round(lost * Math.max(0, f.until - S.day));
}
/** Kontern kostet etwa die Hälfte des drohenden Verlusts (mindestens ein kleiner Grundbetrag) */
const rivalCounterCost = f => Math.max(Math.round((1500 + S.level * 150) * CLASS_COUNTER[f.cls] / 100) * 100, Math.round(rivalLossEst(f) * 0.55 / 100) * 100);
const pctTxt = m => (m >= 1 ? '+' : '−') + Math.round(Math.abs(m - 1) * 100) + ' %';
function rivalModelName(r, cls) {
  const st = S.rivals[r.id], g = st.gen[cls] || 1;
  return `${r.name.split(' ')[0]} ${r.models[CLASS_ORDER.indexOf(cls)]} ${['', '', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][Math.min(8, g)]}`.trim();
}
function myBestModel(cls) {
  let best = null, v = 0;
  for (const m of S.models) if (BODIES[m.body].cls === cls) { const sc = maxScore(m); if (sc > v) { v = sc; best = m; } }
  return best ? { m: best, v } : null;
}
/** Nachricht anlegen: Protokoll, Liste, Effekt, Toast */
function rivalNews(kind, r, cls, text, fx) {
  const K = RIVAL_NEWS[kind], mine = S.models.some(m => BODIES[m.body].cls === cls);
  const n = { id: 'rn' + S.day + '_' + Math.floor(Math.random() * 1e4), day: S.day, kind, rid: r.id, cls, text };
  if (fx) { n.fx = Object.assign({ id: n.id, kind, rid: r.id, cls, until: S.day + fx.days }, fx); delete n.fx.days; rivalFxList().push(n.fx); }
  S.rivalNews = S.rivalNews || []; S.rivalNews.unshift(n); if (S.rivalNews.length > 14) S.rivalNews.length = 14;
  S.log.unshift({ day: S.day, title: 'Konkurrenz: ' + K.title, text }); if (S.log.length > 30) S.log.pop();
  const good = K.good === null ? fx && fx.mul > 1 : K.good;
  const eff = fx && mine ? `<br><span class="${fx.mul >= 1 ? 'good' : 'bad'}">${pctTxt(fx.mul)} Nachfrage bei deinen ${CLASSES[cls].name}-Modellen · ${fx.days} Tage</span>` : '';
  const cta = K.counter && mine ? '<br><i>Kontern? Firma → Verkauf &amp; Werbung → Branchen-News</i>' : '';
  toast(`<div>${ico(K.icon, 'big')}</div><div><b>${good ? 'Chance!' : 'Konkurrenz!'}</b> ${K.title}<br>${text}${eff}${cta}</div>`, good ? 'good' : 'bad', 8000);
}
/** Tageswechsel: Konkurrenz bringt Modelle, senkt Preise, macht Werbung – oder patzt */
function rivalsDay() {
  ensureRivals();
  S.rivalFx = rivalFxList().filter(f => f.until > S.day - 1);
  if (S.day < S.rivalNext) return;
  S.rivalNext = S.day + randi(20, 38);
  const r = pick(RIVALS), st = S.rivals[r.id];
  const mineCls = CLASS_ORDER.filter(c => S.models.some(m => BODIES[m.body].cls === c));
  // Konkurrenz zielt bevorzugt auf Klassen, in denen du verkaufst
  const cls = mineCls.length && Math.random() < 0.75 ? pick(mineCls) : pick(CLASS_ORDER);
  const mine = mineCls.includes(cls);
  let tot = 0; for (const k in RIVAL_NEWS) tot += RIVAL_NEWS[k].w;
  let x = Math.random() * tot, kind = 'model';
  for (const k in RIVAL_NEWS) { x -= RIVAL_NEWS[k].w; if (x <= 0) { kind = k; break; } }
  if (kind === 'test' && !mine) kind = 'model';
  const cn = CLASSES[cls].name;
  if (kind === 'model') {
    st.score[cls] = Math.min(94, st.score[cls] + randi(3, 7));
    st.gen[cls] = (st.gen[cls] || 1) + 1;
    rivalNews(kind, r, cls, `${r.name} bringt den neuen <b>${esc(rivalModelName(r, cls))}</b> (${cn}) – Wertung ${Math.round(rivalBest(cls).v)}. Halte deine Modelle aktuell!`, { mul: 0.86, days: 14 });
  } else if (kind === 'price') {
    const cut = randi(10, 22);
    rivalNews(kind, r, cls, `${r.name} senkt die Preise aller ${cn}-Modelle um <b>${cut} %</b>!`, { mul: +(1 - cut / 100 * 1.2).toFixed(2), days: randi(18, 28) });
  } else if (kind === 'ads') {
    rivalNews(kind, r, cls, `${r.name} startet eine riesige Werbeoffensive für den <b>${esc(rivalModelName(r, cls))}</b>.`, { mul: 0.86, days: randi(16, 24) });
  } else if (kind === 'recall') {
    st.score[cls] = Math.max(30, st.score[cls] - 6);
    rivalNews(kind, r, cls, `Grosser Rückruf beim <b>${esc(rivalModelName(r, cls))}</b> von ${r.name}: Die Kunden wechseln zu dir!`, { mul: 1.22, days: 20 });
  } else if (kind === 'shortage') {
    rivalNews(kind, r, cls, `${r.name} hat einen Lieferengpass bei ${cn}-Modellen – lange Wartezeiten beim Händler.`, { mul: 1.15, days: randi(12, 20) });
  } else {
    const me = myBestModel(cls), rv = rivalBest(cls), win = me.v >= rv.v;
    if (win) { addRep(3); S.stats.tests = (S.stats.tests || 0) + 1; }
    rivalNews(kind, r, cls, `Auto-Magazin vergleicht <b>${esc(me.m.name)}</b> (${me.v}) mit dem <b>${esc(rivalModelName(rv.r, cls))}</b> (${Math.round(rv.v)}): ${win ? '<b>Testsieg für dich!</b> +3 Ruf' : `${rv.r.name} gewinnt. Verbessere dein Modell!`}`, win ? { mul: 1.18, days: 20 } : { mul: 0.92, days: 14 });
  }
}
/** Gegenaktion gegen Preissenkung/Werbeoffensive: kostet Geld, hebt den Effekt auf */
ACTIONS.rivalCounter = d => {
  const f = rivalFxActive().find(x => x.id === d.v); if (!f || f.countered) return;
  const cost = rivalCounterCost(f);
  if (S.money < cost) { toast('Zu wenig Geld für die Gegenaktion.', 'bad'); return; }
  S.money -= cost; if (typeof finAdd === 'function') finAdd('ads', cost);
  f.countered = true; f.mul = 1.05; S.stats.counters = (S.stats.counters || 0) + 1; try { checkAchievements(); } catch (e) { /* egal */ }
  toast(`${ico('check')} Gegenaktion läuft: ${f.kind === 'price' ? 'Rabatt-Wochen bei den Händlern' : 'eigene Werbespots'} – die Kunden bleiben bei dir (+5 %).`, 'good', 5000);
  try { sfx('cash'); } catch (e) { /* egal */ }
  updateTopbar(true); rerender();
};
function rivalNewsHTML() {
  const list = S.rivalNews || [], act = rivalFxActive();
  const card = n => {
    const r = rivalById(n.rid), K = RIVAL_NEWS[n.kind], f = act.find(x => x.id === n.id), mine = S.models.some(m => BODIES[m.body].cls === n.cls);
    const tag = f ? `<span class="tag ${f.countered || f.mul >= 1 ? 'g' : 'r'}">${f.countered ? 'gekontert' : pctTxt(f.mul) + ' Nachfrage'} · noch ${f.until - S.day} T.</span>` : '<span class="tag">vorbei</span>';
    const btn = f && K.counter && !f.countered && mine ? `<button class="btn sm yellow" data-act="rivalCounter" data-v="${f.id}">Kontern – ${fmtMoney(rivalCounterCost(f))}</button>` : '';
    return `<div class="rn ${f ? '' : 'old'}" style="--rc:${r.color}"><div class="flex"><span class="tag">${fmtDate(n.day)}</span>${ico(K.icon)}<b>${K.title}</b><span class="tag">${CLASSES[n.cls].name}</span><span class="sp"></span>${mine ? tag : '<span class="muted" style="font-size:11px">betrifft dich nicht</span>'}</div>
      <div class="hint" style="margin:3px 0 0;color:var(--text)">${n.text}</div>${btn ? `<div class="flex" style="margin-top:4px">${btn}<span class="hint" style="margin:0">Ohne Kontern verlierst du ca. <b class="bad">${fmtMoney(rivalLossEst(f))}</b> Gewinn. Kontern hebt den Effekt auf (+5 %).</span></div>` : ''}</div>`;
  };
  return `<div class="panel"><h3>${ico('market')}Branchen-News</h3>
    ${list.length ? list.slice(0, 6).map(card).join('') : '<div class="muted">Noch keine Nachrichten. Die Konkurrenz meldet sich alle paar Wochen.</div>'}
    <div class="hint">Nächste Nachricht in etwa ${Math.max(1, (S.rivalNext || S.day) - S.day)} Tagen. Preissenkungen und Werbeoffensiven kannst du kontern.</div></div>`;
}

function rivalsPanelHTML() {
  ensureRivals();
  const drift = Math.min(25, S.day / 365 * 7);
  const myBest = c => { let b = 0; for (const m of S.models) if (BODIES[m.body].cls === c) b = Math.max(b, maxScore(m)); return b; };
  return `<div class="panel"><h3>${ico('market')}Konkurrenz & Marktanteile</h3><div style="overflow:auto">
    <table class="t"><tr><th>Hersteller</th>${CLASS_ORDER.map(c => `<th>${CLASSES[c].name}</th>`).join('')}</tr>
    <tr><td><b style="color:var(--yellow)">${esc(S.company)}</b></td>${CLASS_ORDER.map(c => { const v = myBest(c), R = rivalBest(c).v; return `<td class="${v ? (v >= R ? 'good' : 'bad') : 'muted'}">${v || '–'}</td>`; }).join('')}</tr>
    ${RIVALS.map(r => `<tr><td><span class="sw" style="width:10px;height:10px;background:${r.color}"></span> ${r.name}</td>${CLASS_ORDER.map(c => `<td>${Math.round(Math.min(96, S.rivals[r.id].score[c] + drift * r.focus[c]))}</td>`).join('')}</tr>`).join('')}
    <tr><td>Dein Marktanteil</td>${CLASS_ORDER.map(c => { const sh = S.models.some(m => BODIES[m.body].cls === c) ? classShare(c) : 0; return `<td><div class="bar" style="width:60px;display:inline-block;vertical-align:middle"><i style="width:${sh * 100}%;background:var(--yellow)"></i></div> ${Math.round(sh * 100)}%</td>`; }).join('')}</tr>
    </table></div>
    <div class="hint">Wertung = beste Kundengruppen-Punkte eines Modells. Ist dein Auto besser als die beste Konkurrenz seiner Klasse (grün), verkaufst du deutlich mehr. Die Konkurrenz entwickelt sich laufend weiter – bring regelmässig neue oder verbesserte Modelle!</div></div>`;
}
