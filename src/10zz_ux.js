/* =============================================================================
   Teil 10zz: Bedienung wie in einem Spiel
   - Auto-Auswahl mit Bildern statt Textlisten (Tuning, Rennen, Liga, Autoshow, Karriere)
   - Postfach: verpasste Meldungen sammeln (Glocke oben), mit „Hin“-Knopf
   - Berater auf der Zentrale: erkennt, was gerade wichtig ist, und erledigt es mit einem Tipp
   - Garage: Sortieren, Favoriten, „In Produktion geben“ direkt auf der Karte
   ============================================================================= */
ICONS.bell = ['...kk...', '..kyyk..', '.kyyyyk.', '.kyyyyk.', '.kyyyyk.', 'kyyyyyyk', 'kkkkkkkk', '...kk...'];
ICONS.brain = ['.kkkkkk.', 'kccwcwck', 'kcwccwck', 'kccwccck', 'kcwccwck', 'kccwcwck', '.kkkkkk.', '..k..k..'];

// ---------- 1) Auto-Auswahl mit Bildern ----------
/** alle fahrbereiten Autos: eigene Modelle (Favoriten zuerst), Premium, Gebrauchte */
function carPickEntries() {
  const out = [];
  for (const m of modelsSorted()) { const r = raceEntry(m.id); if (r) out.push(Object.assign(r, { tag: m.tune && Object.values(m.tune).some(v => v) ? 'getunt' : '', fav: !!(S.favs || {})[m.id] })); }
  for (const id of (S.premium || [])) { const r = raceEntry(id); if (r) out.push(Object.assign(r, { tag: 'Premium' })); }
  if (S.salvage) for (const o of S.salvage.owned) { if (svBusy(o)) continue; const r = raceEntry(o.id); if (r) out.push(Object.assign(r, { tag: 'Gebraucht' })); }
  return out;
}
function carPickHTML(inp, sel) {
  const list = carPickEntries();
  return `<div class="cpks" data-cpk="${inp}">${list.map(r => `<button class="cpk ${r.id === sel ? 'on' : ''}" data-act="cpick" data-k="${inp}" data-v="${r.id}" title="${esc(r.name)}">
    <img ${carThumbLazy(r.design, r.brand)} alt=""><b>${r.fav ? '<i class="cfav">★</i> ' : ''}${esc(r.name)}</b><small>${psStr(r.car)}${r.tag ? ' · ' + r.tag : ''}</small></button>`).join('')}</div>`;
}
ACTIONS.cpick = d => { const f = INPUTS[d.k]; if (f) f({ value: d.v, dataset: {} }, 'change'); };
function cpkScroll() {
  document.querySelectorAll('.cpks').forEach(b => { const on = b.querySelector('.cpk.on'); if (on && b.scrollWidth > b.clientWidth) b.scrollLeft = Math.max(0, on.offsetLeft - b.offsetLeft - (b.clientWidth - on.clientWidth) / 2); });
}
{ const _rt = renderTab; renderTab = function (keep) { _rt(keep); try { cpkScroll(); } catch (e) { /* egal */ } }; }

// ---------- 2) Garage: Sortieren, Favoriten, Produktion ----------
ACTIONS.gfav = d => { S.favs = S.favs || {}; if (S.favs[d.v]) delete S.favs[d.v]; else S.favs[d.v] = 1; rerender(); };
ACTIONS.gsort = d => { S.gsort = d.v; rerender(); };
/** Produktionslinie auf ein Modell stellen (bezahlte, angefangene Autos werden erstattet) */
function lineSet(L, mid) {
  if (L.paid && L.modelId !== mid) { const om = modelById(L.modelId); if (om) S.money += carOf(om).prodCost; }
  if (L.modelId !== mid) { L.prog = 0; L.paid = false; }
  L.modelId = mid; L.active = true; L.done = 0; if (!L.qty) L.qty = 10;
}
ACTIONS.gprod = d => {
  const m = modelById(d.v); if (!m) return;
  const free = S.factory.lines.find(l => !l.active);
  const go = L => { lineSet(L, m.id); toast(`${ico('factory')} „${esc(m.name)}“ wird jetzt gebaut (Linie ${S.factory.lines.indexOf(L) + 1}).`, 'good'); rerender(); };
  if (free) return go(free);
  const L = S.factory.lines.slice().sort((a, b) => mProfit(modelById(a.modelId) || m) - mProfit(modelById(b.modelId) || m))[0];
  const om = modelById(L.modelId);
  confirmBox(`Alle Linien sind belegt. Linie ${S.factory.lines.indexOf(L) + 1} baut gerade <b>${esc(om ? om.name : '–')}</b>${om ? ` (≈ ${fmtMoney(Math.round(mProfit(om)))} Gewinn/Tag)` : ''}.<br>Auf <b>${esc(m.name)}</b> (≈ ${fmtMoney(Math.round(mProfit(m)))} Gewinn/Tag) umstellen?`, () => go(L), 'Umstellen');
};
const inProd = id => S.factory.lines.some(l => l.active && l.modelId === id);

// ---------- 3) Postfach ----------
const inbox = () => (S.inbox = S.inbox || []);
/** Hintergrund-Meldung merken (unread = wurde nicht angezeigt) */
function inboxAdd(html, type, unread) {
  if (!S) return;
  const I = inbox(); const plain = String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain) return;
  if (I.length && I[0].t === plain && I[0].d === S.day) return;
  I.unshift({ d: S.day, t: plain.slice(0, 220), ty: type || '', u: unread ? 1 : 0, go: inboxGo(plain) });
  if (I.length > 40) I.length = 40;
  inboxBadge();
}
function inboxGo(t) {
  if (/Großauftrag|Kampagne|Messe|Konkurrenz|Gegenaktion|Chance/.test(t)) return 'market';
  if (/Bewertung|Sterne|★|Rückruf|Defekt|Kulanz/.test(t)) return 'models';
  if (/Aktie|Börse|Quartal/.test(t)) return 'stock';
  if (/Händlernetz|Markt/.test(t)) return 'markets';
  if (/Erforscht|Forschung/.test(t)) return 'research';
  if (/Produktion|Linie|fertig|Ausbau/.test(t)) return 'factory';
  if (/Erfolg|Ziel|Herausforderung|Entdeckt/.test(t)) return 'goals';
  return 'home';
}
function inboxBadge() { const b = $('#tb-bellc'); if (!b) return; const n = inbox().filter(x => x.u).length; b.textContent = n ? n : ''; b.parentElement.classList.toggle('hot', n > 0); }
ACTIONS.inbox = () => {
  const I = inbox();
  const rows = I.length ? I.map((x, i) => `<div class="ibx ${x.u ? 'new' : ''} ${x.ty}"><div class="ibd">${fmtDate(x.d)}</div><div class="ibt">${esc(x.t)}</div>
    ${x.go && TABS[x.go] && !tabLocked(x.go) ? `<button class="btn sm" data-act="inboxGo" data-v="${i}">Hin ›</button>` : ''}</div>`).join('') : '<div class="hint">Noch keine Meldungen.</div>';
  I.forEach(x => { x.u = 0; }); inboxBadge();
  openModal(`<h2 class="title">${ico('bell', 'big')} Meldungen</h2>
    <div class="hint" style="margin:0 4px 8px">Hier landet alles, was im Hintergrund passiert ist – auch Meldungen, die in der Garage nicht angezeigt wurden.</div>
    <div class="ibxs">${rows}</div>
    <div class="flex" style="margin-top:10px">${I.length ? '<button class="btn gray" data-act="inboxClear">Alle löschen</button>' : ''}<span class="sp"></span><button class="btn green" data-act="close">Schliessen</button></div>`);
};
ACTIONS.inboxGo = d => { const x = inbox()[+d.v]; closeModal(); if (x && x.go) setTab(x.go); };
ACTIONS.inboxClear = () => { S.inbox = []; closeModal(); inboxBadge(); };
{ const _rtb = renderTopbar; renderTopbar = function () { _rtb(); inboxBadge(); }; }

// ---------- 4) Berater: was ist gerade wichtig? (mit Knopf, der es direkt erledigt) ----------
function adviceList() {
  const A = [], add = (p, icon, t, btn) => A.push({ p, icon, t, btn });
  const best = S.models.slice().sort((a, b) => mProfit(b) - mProfit(a))[0];
  // Konto im Minus
  if (S.money < 0) add(100, 'money', `Dein Konto ist im <b class="bad">Minus</b>. Nimm einen Kredit oder verkaufe mehr.`, ['Zur Bank', 'tab', 'home']);
  // stehende Linien
  S.factory.lines.forEach((L, i) => {
    if (!L.active && best) add(90, 'factory', `Linie ${i + 1} <b>steht still</b>. Am meisten bringt „${esc(best.name)}“ (≈ ${fmtMoney(Math.round(mProfit(best)))}/Tag).`, ['Bauen', 'advBuild', i + '|' + best.id]);
  });
  // neues Modell wird nicht gebaut
  const fresh = S.models.filter(m => S.day - (m.created || 0) < 30 && !inProd(m.id) && !(S.stock[m.id] > 0));
  for (const m of fresh.slice(0, 1)) add(70, 'car', `Dein neues Modell <b>${esc(m.name)}</b> wird noch nirgends gebaut.`, ['In Produktion', 'gprod', m.id]);
  // Lager voll
  if (stockTotal() >= warehouseCap()) add(80, 'box', 'Dein <b>Lager ist voll</b> – die Fabrik steht. Preise senken oder Werbung machen.', ['Werbung', 'tab', 'market']);
  // Preis viel zu hoch
  for (const m of S.models) {
    const c = carOf(m), s30 = (m.stat.recent || []).reduce((a, b) => a + b, 0);
    if ((S.stock[m.id] || 0) > 5 && m.price > c.value * 1.35 && s30 < 3) { add(65, 'money', `„${esc(m.name)}“ ist <b>zu teuer</b> – kaum Käufer.`, ['Besten Preis', 'mbest', m.id]); break; }
  }
  // Motor ohne Prüfstand
  const unk = S.engines.find(e => S.models.some(m => m.engineId === e.id) && !dynoKnown(computeEngine(e).key));
  if (unk) add(55, 'dyno', `Die Leistung von „${esc(unk.name)}“ ist unbekannt – Kunden und Rennen sehen „???“.`, ['Prüfstand', 'dynoRun', unk.id]);
  // Forschung
  if (S.rp > 0 && TECHS.some(t => techState(t) === 'avail')) add(50, 'research', `Du hast <b>${S.rp} Forschungspunkte</b> offen.`, ['Forschen', 'tab', 'research']);
  // Bekanntheit
  if (awareness() < 0.25 && S.money > 3000) add(45, 'ad', `Nur <b>${Math.round(awareness() * 100)} %</b> kennen deine Marke – Werbung bringt sofort mehr Käufer.`, ['Werbung', 'tab', 'market']);
  // Großauftrag-Anfrage
  if (typeof ordersSt === 'function' && ordersSt().offer) add(60, 'trophy', `<b>Großauftrag-Anfrage</b> von ${esc(ordersSt().offer.name)} wartet auf Antwort.`, ['Ansehen', 'tab', 'market']);
  // Geld knapp → Rennen
  if (S.money < 5000 && S.money >= 0) add(40, 'race', 'Wenig Geld? <b>Drag Races</b> bringen schnell Preisgeld.', ['Rennen', 'tab', 'race']);
  if (!S.campaigns.length && S.money > 3000 && S.stats.sold > 0 && awareness() >= 0.25) add(20, 'ad', 'Eine <b>Werbekampagne</b> erhöht die Nachfrage.', ['Werbung', 'tab', 'market']);
  return A.sort((a, b) => b.p - a.p);
}
ACTIONS.advBuild = d => { const [i, mid] = String(d.v).split('|'); const L = S.factory.lines[+i], m = modelById(mid); if (!L || !m) return; lineSet(L, mid); toast(`${ico('factory')} Linie ${+i + 1} baut jetzt „${esc(m.name)}“.`, 'good'); rerender(); };
function advicePanelHTML() {
  const A = adviceList().slice(0, 4);
  if (!A.length) return `<div class="panel adv"><h3>${ico('brain')}Dein Berater</h3><div class="hint" style="color:var(--text)">${ico('check')} Alles läuft rund. Zeit für ein Rennen – oder ein neues Modell?</div></div>`;
  return `<div class="panel adv"><h3>${ico('brain')}Dein Berater</h3>
    ${A.map((a, i) => `<div class="advr ${i === 0 ? 'top' : ''}">${ico(a.icon)}<span>${a.t}</span><button class="btn sm ${i === 0 ? 'green' : ''}" data-act="${a.btn[1]}" data-v="${a.btn[2]}">${a.btn[0]} ›</button></div>`).join('')}</div>`;
}

// ---------- 5) Fabrik: Modell für eine Linie mit Bildern wählen ----------
INPUTS.dirtcar = el => { RSEL.modelId = el.value; if (typeof dirtOpen === 'function') dirtOpen(); };
ACTIONS.lpick = d => {
  const i = +d.v, L = S.factory.lines[i]; if (!L) return;
  const cards = modelsSorted().map(m => {
    const c = carOf(m), pd = Math.round(mProfit(m)), other = S.factory.lines.findIndex((l, j) => j !== i && l.active && l.modelId === m.id);
    return `<button class="cpk ${m.id === L.modelId ? 'on' : ''}" data-act="lset" data-v="${i}|${m.id}" style="flex-basis:auto">
      <img ${carThumbLazy(m, S.company)} alt=""><b>${esc(m.name)}</b><small>${fmtMoney(c.prodCost)} pro Auto · ${buildDays(m).toFixed(1)} Tage</small>
      <small class="${pd >= 0 ? 'good' : 'bad'}">≈ ${fmtMoney(pd)} Gewinn/Tag</small><small>Lager ${S.stock[m.id] || 0}${other >= 0 ? ` · auch auf Linie ${other + 1}` : ''}</small></button>`;
  }).join('');
  openModal(`<h2 class="title">${ico('factory', 'big')} Linie ${i + 1} – welches Modell bauen?</h2>
    <div class="hint" style="margin:0 4px 8px">Sortiert wie in deiner Garage (★ Favoriten zuerst). Der Gewinn pro Tag hängt von Preis und Nachfrage ab.</div>
    <div class="lpgrid">${cards}</div>
    <div class="flex" style="margin-top:10px">${L.modelId ? `<button class="btn gray" data-act="lset" data-v="${i}|">Linie leeren</button>` : ''}<span class="sp"></span><button class="btn" data-act="close">Abbrechen</button></div>`);
};
ACTIONS.lset = d => { const [i, mid] = String(d.v).split('|'); closeModal(); INPUTS.lmodel({ value: mid, dataset: { k: i } }); };

// ---------- 6) Hinweis-Punkt am Menü „Firma“, wenn dort etwas Wichtiges wartet ----------
function companyAlert() {
  if (!S || !S.models.length) return false;
  if (S.factory.lines.some(l => !l.active || !l.modelId)) return true;          // Linie steht still
  if (stockTotal() >= warehouseCap()) return true;                               // Lager voll
  return !!(typeof ordersSt === 'function' && ordersSt().offer);                   // Großauftrag-Anfrage
}

// ---------- 7) Nach dem Entwickeln: „Was jetzt?“ ----------
function nextStepsModal(m) {
  const c = carOf(m), b = bestPrice(m);
  openModal(`<h2 class="title">${ico('star', 'big')} „${esc(m.name)}“ ist fertig!</h2>
    <div class="flex" style="gap:12px;align-items:center;flex-wrap:wrap"><img src="${carThumbURL(m, S.company)}" style="width:220px;image-rendering:pixelated;background:#22263a;padding:6px">
      <div><div class="hint" style="color:var(--text);margin:0">${carKnown(c) ? `${c.ps} PS · 1/4 Meile ${c.t14.toFixed(2)} s` : 'Leistung noch unbekannt'} · ${fmtMoney(c.prodCost)} pro Auto</div>
      <div class="hint">Bester Verkaufspreis laut Analyse: <b class="good">${fmtMoney(b.price)}</b> (≈ ${fmtMoney(Math.round(b.profit))} Gewinn/Tag)</div></div></div>
    <div class="lbl">Was jetzt?</div>
    <div class="nsteps">
      <button class="btn green big" data-act="nsGo" data-v="prod|${m.id}">${ico('factory')} Bauen + besten Preis setzen</button>
      <button class="btn yellow" data-act="nsGo" data-v="race|${m.id}">${ico('race')} Testrennen</button>
      <button class="btn" data-act="nsGo" data-v="tune|${m.id}">${ico('wrench')} Tunen</button>
      <button class="btn gray" data-act="close">Weiter designen</button>
    </div>`, true);
}
ACTIONS.nsGo = d => {
  const [what, id] = String(d.v).split('|'), m = modelById(id); closeModal(); if (!m) return;
  if (what === 'prod') { m.price = bestPrice(m).price; ACTIONS.gprod({ v: id }); }
  else if (what === 'race') { RSEL.modelId = id; setTab('race'); }
  else if (what === 'tune') { TSEL = id; setTab('tuning'); }
};

// ---------- 8) Legenden im Spiel: Verkehr, Premium-Autos ----------
TRAFFIC_IDS.push('gt6', 'kugel', 'mignon', 'kasten', 'pony', 'brawler', 'dmx', 'classico', 'contessa');
PREMIUM_CARS.push(
  { id: 'pc_dmx', name: 'Chronos DMX Zeitreise', price: 500, desc: 'Edelstahl-Flügeltürer mit Neon-Unterboden – wie aus der Zukunft.',
    design: oppDesign('sport', 'dmx', '#c8ccd4', '#73eff7', { paint: 'satin', rim: 'steel', rimColor: '#c8ccd4', tire: 4, glow: '#73eff7' }), engine: oppEngine('v6', 2.9, 'turbo', 'alu', 5) },
  { id: 'pc_quaranta', name: 'Quaranta Rosso', price: 1300, desc: 'Der Keil-Supersportler mit dem riesigen Heckflügel – Twin-Turbo-V8.',
    design: oppDesign('super', 'quaranta', '#c8202c', '#1a1c2c', { rim: 'star', rimColor: '#d8dce4', tire: 6, ride: -2 }), engine: oppEngine('v8', 3.0, 'twin', 'titan', 6, 'small') },
  { id: 'pc_avventura', name: 'Avventura Verde', price: 1900, desc: 'Allrad-V12-Hypercar mit Y-Lichtern und Perleffekt.',
    design: oppDesign('hyper', 'avventura', '#a7f070', '#1a1c2c', { paint: 'pearl', rim: 'forged', rimColor: '#1a1c2c', tire: 6, ride: -3, lip: 'carbon', diffuser: 'race', tireType: 'semi' }), engine: oppEngine('v12', 6.5, 'none', 'titan', 7, 'small') }
);

// ---------- 9) Garage: „Legende nachbauen“ ----------
function legendRowHTML() {
  const ids = ['zx8', 'gt6', 'contessa', 'quaranta', 'avventura', 'fenice', 'rossastra', 'mirabella', 'uno', 'classico', 'fluegel', 'dmx', 'pony', 'brawler', 'strato', 'kasten', 'kugel', 'mignon'].filter(id => LEGEND_BODIES[id]);
  const n = ids.filter(id => bodyUnlocked(id) && has(CLASSES[BODIES[id].cls].tech)).length;
  return `<h3 class="title" style="margin-top:4px">${ico('trophy')} Legende nachbauen <span class="hint" style="margin:0">${n}/${ids.length} freigeschaltet</span></h3>
    <div class="hint" style="margin:0 4px 8px">Ikonische Autos als eigene Versionen – antippen, und du startest ein neues Modell mit der berühmten Form und dem typischen Look.</div>
    <div class="cpks lgrow">${ids.map(id => {
      const B = BODIES[id], ok = bodyUnlocked(id) && has(CLASSES[B.cls].tech), d = Object.assign(defaultDesign(), { body: id, cls: B.cls }, LEGEND_LOOK[id] || {});
      const why = !bodyUnlocked(id) ? 'Forschung: ' + techLabel(B.tech) : 'Klasse ' + CLASSES[B.cls].name + ' erforschen';
      return `<button class="cpk ${ok ? '' : 'lk'}" data-act="glegend" data-v="${id}" title="${esc(B.name)}${ok ? '' : ' – ' + esc(why)}">
        <img ${carThumbLazy(d, S.company)} alt=""><b>${esc(B.name)}</b><small>${CLASSES[B.cls].name}${ok ? '' : ' · ' + ico('lock') + ' gesperrt'}</small></button>`;
    }).join('')}</div>`;
}
const LEGEND_ENGINE = { gt6: ['v8'], zx8: ['v8'], contessa: ['v12'], mirabella: ['v12'], avventura: ['v12', 'v16'], fenice: ['v12', 'v16'], uno: ['v12'], rossastra: ['v12', 'flat6'], classico: ['v12'],
  quaranta: ['v8'], pony: ['v8'], brawler: ['v8'], kasten: ['v8'], fluegel: ['i6'], dmx: ['v6'], strato: ['v6'], kugel: ['flat6', 'i4'], mignon: ['i4', 'i3'] };
ACTIONS.glegend = d => {
  const B = BODIES[d.v]; if (!B) return;
  if (!bodyUnlocked(d.v) || !has(CLASSES[B.cls].tech)) { toast(`${ico('lock')} „${esc(B.name)}“ braucht ${!bodyUnlocked(d.v) ? 'die Forschung <b>' + techLabel(B.tech) + '</b>' : 'die Klasse <b>' + CLASSES[B.cls].name + '</b>'}.`, 'bad'); return; }
  const e = S.draft.engineId;
  S.draft = Object.assign(defaultDesign(), { body: d.v, cls: B.cls, name: B.name.split(' ').slice(-2).join(' ').slice(0, 24) }, clone(LEGEND_LOOK[d.v] || {}));
  S.draft.engineId = e; S.draft.id = null;
  // passenden Motor aussuchen (stärkster eigener Motor der typischen Bauart), sonst Tipp
  const want = LEGEND_ENGINE[d.v], fit = S.engines.filter(x => want && want.includes(x.type)).sort((a, b) => computeEngine(b).ps - computeEngine(a).ps)[0];
  if (fit) S.draft.engineId = fit.id;
  gbegin(); rerender(); $('#content').scrollTop = 0;
  toast(`${ico('car')} ${esc(B.name)} – jetzt anpassen und „Modell entwickeln“.${fit ? ` Motor: <b>${esc(fit.name)}</b>.` : want ? ` Tipp: Ein <b>${ENGINE_TYPES[want[0]].name}</b> passt dazu (Motor-Designer).` : ''}`, 'good', 4500);
};

// ---------- 10) Gesichter und Sprüche der neuen Legenden-Gegner ----------
Object.assign(OPP_INFO, {
  muscle: { skin: '#e0a882', hair: '#3a2a20', style: 'slick', shirt: '#1a1c2c', glasses: 'sun', beard: true,
    hi: ['Hubraum ist durch nichts zu ersetzen.', 'Hörst du den V8? Das ist Musik.'], win: ['Old School schlägt Hightech.'], lose: ['Na gut… ich bau einen Kompressor drauf.'] },
  contessa: { skin: '#f4d0b0', hair: '#1a1c2c', style: 'long', shirt: '#f4f4f4', glasses: 'sun',
    hi: ['Mein Keil ist älter als du – und schneller.', 'Scherentüren auf, Gegner weg.'], win: ['Stil und Tempo, cara mia.'], lose: ['Mamma mia… das war knapp.'] },
  fenice: { skin: '#d8a880', hair: '#101014', style: 'short', shirt: '#c8202c', glasses: 'visor',
    hi: ['Formel-1-Technik für die Strasse.', 'Der Phönix steigt immer wieder auf.'], win: ['Rosso corsa gewinnt.'], lose: ['Ich komme wieder – stärker.'] }
});

// ---------- 11) Zentrale: dein schnellstes Auto fährt durch eine echte Rennstrecken-Kulisse ----------
function heroTrack() {
  const ids = Object.keys(TRACKS).filter(k => S.level >= (TRACKS[k].lvl || 1));
  return ids.length ? ids[(S.day >> 3) % ids.length] : 'harbor';
}
function drawHeroScene(ctx, t, m) {
  if (!m) return;
  const hr = new Date().getHours(), tod = hr >= 19 || hr < 7 ? 'night' : 'day', trk = heroTrack();
  const key = trk + '|' + tod, BG = _raceBGCache[key] || (_raceBGCache[key] = buildRaceBG(trk, tod));
  const prevBG = _raceBG, prevRW = RW_; RW_ = RW0; _raceBG = BG;
  const T = BG.T, night = !!T.night, TH = THEMES[T.scene];
  const v = 16, camX = t * v, W = x => Math.round((x - camX) * PPM * 2) / 2;
  const safe = f => { try { f(); } catch (e) { /* Kulisse ohne diesen Teil */ } };
  try {
    ctx.fillStyle = `rgb(${T.skyTop.join(',')})`; ctx.fillRect(0, 0, 320, 180);
    ctx.drawImage(BG.sky, 0, 0, 320, 80);
    if (TH && TH.landmark) safe(() => { if (night) ctx.filter = 'brightness(0.4) saturate(0.75)'; TH.landmark(ctx, t); ctx.filter = 'none'; });
    const sl = -((camX * PPM * 0.05) % RW0); for (let x = Math.round(sl); x < 320; x += RW0) ctx.drawImage(BG.skyline, x, 10);
    const sPos = camX * PPM * 0.35, so = -(sPos % 192), sBase = Math.floor(sPos / 192), stF = T.town ? (night ? 1 : 0) : Math.abs(Math.floor(t * 4)) % 2;
    for (let x = Math.round(so) - 192, j = -1; x < 320; x += 192, j++) { const V = BG.standsV ? BG.standsV[Math.floor(hash2(sBase + j, 77) * BG.standsV.length)] : BG.stands; ctx.drawImage(V[stF], x, 34); }
    const TW = T.wall; ctx.fillStyle = TW[0]; ctx.fillRect(0, 66, 320, 9); ctx.fillStyle = TW[1]; ctx.fillRect(0, 66, 320, 1); ctx.fillStyle = TW[2]; ctx.fillRect(0, 74, 320, 1);
    const ao = -(((camX * PPM) % 64) + 64) % 64;
    for (let x = Math.round(ao) - 64; x < 320; x += 64) for (let y = 75; y < 168; y += 26) { const hh = Math.min(26, 168 - y); ctx.drawImage(BG.asph, 0, 0, 64, hh, x, y, 64, hh); }
    ctx.fillStyle = '#c8ccd4'; ctx.fillRect(0, 75, 320, 1);
    for (let i = Math.floor(camX / 4); i < camX / 4 + 320 / PPM / 4 + 1; i++) { ctx.fillStyle = '#e4e6ec'; ctx.fillRect(W(i * 4), 104, 20, 1); }
    if (night) { ctx.fillStyle = 'rgba(4,6,20,0.42)'; ctx.fillRect(0, 30, 320, 150); }
    if (TH && TH.front) safe(() => { if (night) ctx.filter = 'brightness(0.55) saturate(0.85)'; TH.front(ctx, W, camX, t); ctx.filter = 'none'; });
    ctx.fillStyle = night ? '#2a2c38' : '#8a8e98'; ctx.fillRect(0, 167, 320, 13); ctx.fillStyle = night ? '#3a3e4c' : '#a8acb6'; ctx.fillRect(0, 167, 320, 1);
    // Auto doppelt gross, in voller Auflösung (1 Sprite-Pixel = 1 Bildpunkt), Räder drehen sich
    const tt = applyTune(m, getEngine(m.engineId), m.tune), eng = tt.e || {};
    const SC = 2, q = (ctx.canvas._hd || 3) * SC, L = carLayers(tt.d, { lights: night, brake: false, exh: eng.exh, brand: S.company, sc: q });
    const k16 = Math.floor(t * v / (L.R / PPM) / (Math.PI * 2) * 16) % 16, bob = Math.sin(t * 9) > 0.92 ? 0.5 : 0;
    const gy = 162, x0 = Math.round(170 - (L.ox + L.L / 2) * SC), y0 = gy - L.gy * SC;
    if (night) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(lightCone('head'), x0 + (L.ox + L.L) * SC - 4, gy - 40, 140, 64); ctx.restore(); }
    const sg = ctx.createRadialGradient(x0 + (L.ox + L.L / 2) * SC, gy, 4, x0 + (L.ox + L.L / 2) * SC, gy, L.L * SC * 0.6);
    sg.addColorStop(0, 'rgba(0,0,0,0.45)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.fillRect(x0, gy - 8, L.W * SC, 14);
    ctx.drawImage(carWheelLayer(L, k16), x0, y0, L.W * SC, L.H * SC);
    ctx.drawImage(L.bodyCv, x0, y0 - bob, L.W * SC, L.H * SC);
    // Fahrtwind: helle Striche ziehen am Auto vorbei
    ctx.fillStyle = night ? 'rgba(200,220,255,0.18)' : 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 7; i++) { const yy = 92 + hash2(i, 3) * 70, xx = 320 - ((t * 260 + hash2(i, 5) * 400) % 420); ctx.fillRect(Math.round(xx), Math.round(yy), 14 + Math.round(hash2(i, 9) * 20), 1); }
    if (TH && TH.ambient) safe(() => TH.ambient(ctx, camX, t));
    const g = ctx.createRadialGradient(160, 100, 70, 160, 100, 220); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${night ? 0.5 : 0.28})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 180);
  } finally { _raceBG = prevBG; RW_ = prevRW; }
}
TABS.home.tick = (dt, t) => {
  const cv = $('#herocv'); if (!cv || !every('hero', SET.gfx === 'low' ? 15 : 30)) return;
  try { drawHeroScene(hdCtx(cv, 3), t, modelById(cv.dataset.m)); } catch (e) { cv.style.display = 'none'; }
};

// ---------- 12) Rennen: Fahrtwind-Striche ab 150 km/h (je schneller, desto mehr und länger) ----------
function speedLinesFx(ctx, R) {
  const kmh = R.pv.v * 3.6; if (kmh < 150) return;
  const k = clamp((kmh - 150) / 250, 0, 1), n = Math.round(4 + k * 16), t = R.t;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const sp = 300 + hash2(i, 2) * 300 + k * 500, len = 10 + k * 40 + hash2(i, 4) * 20;
    const x = RW_ + 40 - ((t * sp + hash2(i, 1) * 900) % (RW_ + 120)), y = 8 + hash2(i, 3) * 112;
    ctx.fillStyle = `rgba(220,235,255,${(0.08 + k * 0.16).toFixed(3)})`; ctx.fillRect(Math.round(x), Math.round(y), Math.round(len), 1);
  }
  ctx.restore();
}

// ---------- 13) Realistischer Stil: Kamera-Vignette (Ecken leicht dunkler, wie durch ein Objektiv) ----------
let _gradeCv = null;
function raceGrade(ctx) {
  if (!_gradeCv) {
    _gradeCv = document.createElement('canvas'); _gradeCv.width = 320; _gradeCv.height = 126;
    const g = _gradeCv.getContext('2d'), rg = g.createRadialGradient(160, 70, 60, 160, 70, 210);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(0.7, 'rgba(0,0,0,0.08)'); rg.addColorStop(1, 'rgba(0,0,0,0.38)');
    g.fillStyle = rg; g.fillRect(0, 0, 320, 126);
  }
  ctx.drawImage(_gradeCv, 0, 0, RW_, 126);
}

// ---------- 14) Höhe von Kopfzeile/Menü merken (für die stehende linke Spalte im Designer) ----------
function setChrome() { const c = $('#content'); if (c) document.documentElement.style.setProperty('--chrome', Math.round(c.getBoundingClientRect().top + 18) + 'px'); }
window.addEventListener('resize', () => setTimeout(setChrome, 50));
{ const _rt2 = renderTab; renderTab = function (keep) { _rt2(keep); try { setChrome(); } catch (e) { /* egal */ } }; }

// ---------- 15) Motorsound mit mehr Tiefe: Grundbrummen, Getriebe-Heulen, Turbo-Abblasen, Auspuff-Knallen im Schiebebetrieb ----------
{
  const _mv = makeVoice;
  makeVoice = function (car, eng, vol, pan) {
    const V = _mv(car, eng, vol, pan);
    if (V.ev || !AUD) return V;
    try {
      const o = AUD.createOscillator(), g = AUD.createGain(); o.type = 'sine'; g.gain.value = 0; o.connect(g); g.connect(V.out); o.start(); V.nodes.push(o); V.sub = { o, g };
      const w = AUD.createOscillator(), wf = AUD.createBiquadFilter(), wg = AUD.createGain(); w.type = 'triangle'; wf.type = 'bandpass'; wf.Q.value = 6; wg.gain.value = 0;
      w.connect(wf); wf.connect(wg); wg.connect(V.out); w.start(); V.nodes.push(w); V.whine = { o: w, f: wf, g: wg };
    } catch (e) { /* ohne Zusatz-Klang */ }
    return V;
  };
  const blowOff = () => {
    try {
      const s = AUD.createBufferSource(), f = AUD.createBiquadFilter(), g = AUD.createGain(), now = AUD.currentTime;
      s.buffer = noiseBuffer(); f.type = 'highpass'; f.frequency.value = 1700; g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.13, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      s.connect(f); f.connect(g); g.connect(AUD.destination); s.start(now); s.stop(now + 0.4);
    } catch (e) { /* egal */ }
  };
  const _vu = voiceUpdate;
  voiceUpdate = function (V, veh, thr, mute, now) {
    _vu(V, veh, thr, mute, now);
    if (V.ev || !V.sub) return;
    const E = veh.c.E, rpm = veh.rpm, u = rpm / E.red, fire = Math.max(18, rpm / 60 * Math.max(2, V.cyl / 2)), v = veh.v || 0;
    V.sub.o.frequency.setTargetAtTime(fire * 0.5, now, 0.03); V.sub.g.gain.setTargetAtTime(0.2 * (0.35 + thr * 0.65), now, 0.06);   // Tiefe
    const wf = 260 + v * 30;
    V.whine.o.frequency.setTargetAtTime(wf, now, 0.05); V.whine.f.frequency.setTargetAtTime(wf, now, 0.05); V.whine.g.gain.setTargetAtTime(Math.min(0.045, v * 0.0011) * (0.45 + thr * 0.55), now, 0.08);
    const lt = V._lt == null ? thr : V._lt; V._lt = thr;
    if (!mute && /turbo|twin|quad|eturbo|twincharge/.test(V.ind) && lt > 0.6 && thr < 0.25 && (veh.boost || 0) > 0.3) blowOff();
    if (!mute && thr < 0.1 && u > 0.55 && Math.random() < 0.05) popSound(0.07 + Math.random() * 0.06, 420 + Math.random() * 520);
  };
}

// ---------- 16) Handy: Vibration (wo das Gerät es kann), automatische Grafikstufe bei Rucklern ----------
const buzz = p => { try { if (navigator.vibrate && SET.vibe !== false) navigator.vibrate(p); } catch (e) { /* egal */ } };
{ const _rs = raceShift; raceShift = function (dir) { const R = RACE, g0 = R && R.pv.gear; const r = _rs(dir); if (R && R.pv.gear !== g0) buzz(R.pv.lastShift === 'perfect' ? [8, 30, 8] : 10); return r; }; }
{ const _rn = raceNos; raceNos = function () { const R = RACE, had = R && R.pv.nosT > 0; const r = _rn(); if (R && !had && R.pv.nosT > 0) buzz([20, 20, 40]); return r; }; }
{ const _rm = raceMsg; raceMsg = function (txt, col, dur) { _rm(txt, col, dur); if (/START|FRÜHSTART|MOTORSCHADEN|SCHALLMAUER/i.test(String(txt))) buzz(/FRÜH|SCHADEN/.test(txt) ? [40, 40, 40] : 25); }; }
{
  const _dr = drawRace; let acc = 0, n = 0, last = 0;
  drawRace = function () {
    const now = performance.now();
    if (RACE && !RACE.manual && last && now - last < 200 && !document.hidden) {
      acc += now - last; n++;
      if (n >= 300) { const avg = acc / n; acc = 0; n = 0;
        if (avg > 27 && SET.gfx !== 'low' && !SET.gfxManual) { SET.gfx = 'low'; saveSettings(); toast(`${ico('check')} Grafik automatisch auf <b>Niedrig</b> gestellt, damit es flüssig läuft (änderbar in den Einstellungen).`, 'good', 5000); } }
    } else { acc = 0; n = 0; }
    last = now; _dr();
  };
}

// ---------- 17) Preise ×1,5 auch für später definierte Geldwerte ----------
for (const K of Object.values(MARKETS)) { K.open = Math.round(K.open * ECON_K); K.month = Math.round(K.month * ECON_K); }
for (const T of LEAGUE_TIERS) { T.prize = Math.round(T.prize * ECON_K); T.sponsor = Math.round(T.sponsor * ECON_K); }
for (const b of BOSSES.concat(typeof WM !== 'undefined' ? WM : [])) { if (b.prize) b.prize = Math.round(b.prize * ECON_K); if (b.fee) b.fee = Math.round(b.fee * ECON_K); }
for (const G of GOALS) if (G.r && G.r.money) G.r.money = Math.round(G.r.money * ECON_K);
if (typeof CRATE_ENGINES !== 'undefined') for (const C of CRATE_ENGINES) if (C.price) C.price = Math.round(C.price * ECON_K);
