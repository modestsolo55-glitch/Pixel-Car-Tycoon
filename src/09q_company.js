/* =============================================================================
   Teil 9q: Mehr Leben in der Firma
   1) Kundenbewertungen: Käufer bewerten deine Modelle (1–5 Sterne) nach
      Qualität, Komfort, Sicherheit, Stil, Leistung und Preis. Der Schnitt
      wirkt auf die Nachfrage (gute Bewertungen = mehr Käufer).
   2) Qualitätsprobleme: schlechte Zuverlässigkeit führt zu Defekten. Du
      entscheidest: freiwilliger Rückruf, Kulanz oder ignorieren – mit Folgen.
   3) Automesse: alle 120 Tage. Stand buchen, Modell zeigen, Presse-Urteile,
      Rangliste gegen die Konkurrenz und der Preis „Auto der Messe“.
   ============================================================================= */
const REV_NAMES = ['Anna', 'Ben', 'Carla', 'Deniz', 'Elif', 'Finn', 'Greta', 'Hannes', 'Ines', 'Jonas', 'Kira', 'Leon', 'Mara', 'Nico', 'Olga', 'Paul', 'Rosa', 'Sami', 'Tara', 'Udo', 'Vera', 'Wim', 'Yara', 'Zoe'];
const REV_CITIES = ['Pixelburg', 'Neonstadt', 'Kolbenhausen', 'Turbingen', 'Schaltdorf', 'Chromheim', 'Felgenau', 'Auspuffstein'];
const REV_POS = {
  rel: ['Läuft und läuft – kein einziger Defekt.', 'Seit Monaten null Probleme.'],
  comfort: ['Bequem wie ein Sofa auf Rädern.', 'Lange Fahrten sind ein Genuss.'],
  safety: ['Ich fühle mich mit den Kindern richtig sicher.', 'Top Sicherheit, das zählt für uns.'],
  style: ['Alle drehen sich nach dem Auto um!', 'Das schönste Auto in unserer Strasse.'],
  value: ['Viel Auto fürs Geld!', 'Preis-Leistung ist unschlagbar.'],
  perf: ['Zieht ab wie eine Rakete!', 'Beim Ampelstart lacht nur noch einer: ich.']
};
const REV_NEG = {
  rel: ['Schon zweimal in der Werkstatt…', 'Ständig leuchtet irgendeine Warnlampe.'],
  comfort: ['Hart wie ein Brett, mein Rücken!', 'Auf langen Strecken eine Qual.'],
  safety: ['Fühlt sich nicht sicher an.', 'Beim Crashtest hätte ich mehr erwartet.'],
  style: ['Sieht leider ziemlich langweilig aus.', 'Optisch eher Hausmannskost.'],
  value: ['Viel zu teuer für das, was man kriegt.', 'Für den Preis erwarte ich mehr.'],
  perf: ['Kommt kaum aus dem Quark.', 'Überholen? Lieber nicht.']
};
/** Teilnoten eines Modells (0..100) – daraus entstehen Sterne und Texte */
function revAspects(m) {
  const c = carOf(m), pr = (m.price || c.value) / c.value, sporty = ['sport', 'super', 'hyper'].includes(c.cls);
  return { rel: c.rel, comfort: c.comfort, safety: c.safety, style: c.style, value: clamp(100 - (pr - 0.8) * 120, 0, 100), perf: sporty ? clamp(c.score.sport, 0, 100) : 50 };
}
/** erwartete Sterne (vor Zufall) */
function revExpected(m) {
  const a = revAspects(m), c = carOf(m), sporty = ['sport', 'super', 'hyper'].includes(c.cls);
  const q = a.rel * 0.32 + a.comfort * 0.16 + a.safety * 0.16 + a.style * 0.18 + (sporty ? a.perf : 50) * 0.18;
  const pr = (m.price || c.value) / c.value;
  return clamp(1.2 + q / 100 * 3.0 + (1.1 - pr) * 2.2 - (m.qual && m.qual.ignoredUntil > S.day ? 1.2 : 0), 1, 5);
}
const revAvg = m => (m.rev && m.rev.n ? m.rev.sum / m.rev.n : 0);
/** Wirkung der Bewertungen auf die Nachfrage (ab 4 Bewertungen) */
function reviewMul(m) { if (!m.rev || m.rev.n < 4) return 1; return clamp(1 + (revAvg(m) - 3.2) * 0.1, 0.8, 1.18); }
const starsTxt = v => '★'.repeat(Math.round(v)) + '☆'.repeat(5 - Math.round(v));
function addReview(m, stars, text) {
  m.rev = m.rev || { n: 0, sum: 0, list: [] };
  m.rev.n++; m.rev.sum += stars;
  m.rev.list.unshift({ d: S.day, s: stars, t: text, who: pick(REV_NAMES) + ' aus ' + pick(REV_CITIES) });
  if (m.rev.list.length > 8) m.rev.list.length = 8;
}
function genReview(m) {
  const a = revAspects(m), stars = clamp(Math.round(revExpected(m) + (Math.random() + Math.random() - 1) * 1.1), 1, 5);
  const keys = Object.keys(a).filter(k => k !== 'perf' || ['sport', 'super', 'hyper'].includes(carOf(m).cls));
  const best = keys.reduce((x, y) => (a[y] > a[x] ? y : x)), worst = keys.reduce((x, y) => (a[y] < a[x] ? y : x));
  let text;
  if (m.qual && m.qual.ignoredUntil > S.day && Math.random() < 0.6) text = 'Der Defekt wurde nie behoben. Nie wieder!';
  else if (stars >= 4) text = pick(REV_POS[best]);
  else if (stars <= 2) text = pick(REV_NEG[worst]);
  else { const n = pick(REV_NEG[worst]); text = 'Ganz okay, aber: ' + n.charAt(0).toLowerCase() + n.slice(1); }
  addReview(m, stars, text);
  if ((stars === 5 || stars === 1) && S.day - (S.revToastDay || -99) > 12 && S.speed <= 2) {
    S.revToastDay = S.day;
    toast(`<div>${ico('star', 'big')}</div><div><b>${starsTxt(stars)} für „${esc(m.name)}“</b><br><i>„${esc(text)}“</i></div>`, stars === 5 ? 'good' : 'bad', 5000);
  }
}
/** aus dayTick: nach Verkäufen bewerten einige Käufer */
function companySale(m, n) { for (let i = 0; i < n; i++) if (Math.random() < 0.35) genReview(m); }

// ---------- Qualitätsprobleme ----------
const DEFECTS = ['Bremsen', 'Elektrik', 'Getriebe', 'Kühlung', 'Airbag-Sensor', 'Benzinpumpe', 'Lenkung'];
function defectRisk(m) {
  const c = carOf(m), sold60 = m.stat.recent.reduce((a, b) => a + b, 0) * 2;
  return Math.pow(Math.max(0, (64 - c.rel) / 64), 1.4) * 0.012 * (1 - 0.15 * (S.factory.qc || 0)) * Math.min(1, sold60 / 8);
}
const riskLabel = m => { const r = Math.pow(Math.max(0, (64 - carOf(m).rel) / 64), 1.4) * (1 - 0.15 * (S.factory.qc || 0)); return r < 0.02 ? ['gering', 'g'] : r < 0.12 ? ['mittel', 'y'] : ['hoch', 'r']; };
function qualityDay() {
  if (S.pendingDefect && !RACE && (typeof DIRT === 'undefined' || !DIRT) && $('#modal').classList.contains('hidden')) { defectModal(); return; }
  if (S.pendingDefect) return;
  for (const m of S.models) {
    m.qual = m.qual || {};
    if (m.qual.forceAt && S.day >= m.qual.forceAt) { authorityRecall(m); continue; }
    if (S.day - (m.qual.last || -999) < 90) continue;
    if (Math.random() < defectRisk(m)) {
      const sold = Math.min(m.stat.sold, 400), cost = Math.round(sold * carOf(m).prodCost * 0.06 / 100) * 100;
      S.pendingDefect = { id: m.id, part: pick(DEFECTS), cost, affected: Math.max(3, Math.round(sold * rand(0.05, 0.15))) };
      m.qual.last = S.day;
      if (!RACE && $('#modal').classList.contains('hidden')) defectModal();
      return;
    }
  }
}
function defectModal() {
  const P = S.pendingDefect, m = P && modelById(P.id); if (!m) { S.pendingDefect = null; return; }
  P.speed = P.speed != null ? P.speed : S.speed; S.speed = 0; updateTopbar(true);
  const c = P.cost, rel = carOf(m).rel;
  openModal(`<h2 class="title">${ico('wrench', 'big')} Qualitätsproblem: ${esc(m.name)}</h2>
    <div class="hint" style="color:var(--text)">Bei rund <b>${P.affected}</b> verkauften „${esc(m.name)}“ ist die <b>${P.part}</b> fehlerhaft (Zuverlässigkeit ${rel}). Die Presse hat schon davon gehört. Wie reagierst du?</div>
    <div class="cards" style="margin-top:6px">
      <div class="card"><b>Freiwilliger Rückruf</b><div class="hint">Alle Autos werden repariert. Teuer, aber die Kunden vertrauen dir.</div>
        <div><span class="tag r">-${fmtMoney(c)}</span><span class="tag g">+1 Ruf</span><span class="tag y">-10 % Nachfrage, 20 Tage</span></div><button class="btn green" data-act="defectPick" data-v="recall">Rückruf starten</button></div>
      <div class="card"><b>Kulanz nur bei Beschwerden</b><div class="hint">Wer sich meldet, bekommt eine Reparatur. Billiger, aber es spricht sich herum.</div>
        <div><span class="tag r">-${fmtMoney(Math.round(c * 0.3))}</span><span class="tag r">-3 Ruf</span><span class="tag r">-25 % Nachfrage, 30 Tage</span></div><button class="btn yellow" data-act="defectPick" data-v="kulanz">Kulanz</button></div>
      <div class="card"><b>Ignorieren</b><div class="hint">Kostet nichts – vorerst. Wütende Kunden, schlechte Bewertungen, und die Behörde könnte einen Pflicht-Rückruf anordnen.</div>
        <div><span class="tag r">-8 Ruf</span><span class="tag r">-45 % Nachfrage, 45 Tage</span><span class="tag r">Risiko: Behörden-Rückruf</span></div><button class="btn red" data-act="defectPick" data-v="ignore">Ignorieren</button></div>
    </div>
    <div class="hint">Vorbeugen: Zuverlässigkeit erhöhen (Material, weniger Tuning-Risiko) und die Qualitätskontrolle in der Fabrik ausbauen.</div>`);
}
ACTIONS.defectPick = d => {
  const P = S.pendingDefect, m = P && modelById(P.id); if (!m) { closeModal(); return; }
  m.qual = m.qual || {};
  let text = '';
  if (d.v === 'recall') { S.money -= P.cost; finAdd('other', P.cost); addRep(1); S.mods.push({ modelId: m.id, mult: -0.1, until: S.day + 20 }); for (let i = 0; i < 2; i++) addReview(m, 4, 'Rückruf lief vorbildlich, sogar mit Leihwagen.'); text = `Rückruf für den „${esc(m.name)}“ gestartet (${fmtMoney(P.cost)}). Die Kunden loben die Ehrlichkeit.`; S.stats.recalls = (S.stats.recalls || 0) + 1; }
  else if (d.v === 'kulanz') { const k = Math.round(P.cost * 0.3); S.money -= k; finAdd('other', k); addRep(-3); S.mods.push({ modelId: m.id, mult: -0.25, until: S.day + 30 }); addReview(m, 2, 'Musste ewig um eine Reparatur kämpfen.'); text = `Kulanz beim „${esc(m.name)}“ (${fmtMoney(k)}). Manche Kunden sind sauer.`; }
  else { addRep(-8); S.mods.push({ modelId: m.id, mult: -0.45, until: S.day + 45 }); m.qual.ignoredUntil = S.day + 60; for (let i = 0; i < 3; i++) addReview(m, 1, pick(['Defekt ignoriert – Frechheit!', 'Die Firma reagiert nicht auf meine Mails.', 'Gefährlich und niemand kümmert sich.'])); if (Math.random() < 0.5) m.qual.forceAt = S.day + randi(15, 40); text = `Der Defekt beim „${esc(m.name)}“ wird ignoriert. Die Kunden sind wütend.`; }
  S.log.unshift({ day: S.day, title: 'Qualitätsproblem', text }); if (S.log.length > 30) S.log.pop();
  S.speed = P.speed || 1; S.pendingDefect = null; closeModal(); updateTopbar(true); rerender();
  toast(`${ico('wrench')} ${text}`, d.v === 'recall' ? 'good' : 'bad', 6000);
};
function authorityRecall(m) {
  m.qual.forceAt = null;
  const cost = Math.round(Math.min(m.stat.sold, 400) * carOf(m).prodCost * 0.09 / 100) * 100;
  S.money -= cost; finAdd('other', cost); addRep(-5); S.mods.push({ modelId: m.id, mult: -0.3, until: S.day + 30 });
  const text = `Die Verkehrsbehörde ordnet einen Pflicht-Rückruf für den „${esc(m.name)}“ an: <b class="bad">-${fmtMoney(cost)}</b>, -5 Ruf.`;
  S.log.unshift({ day: S.day, title: 'Behörden-Rückruf', text }); if (S.log.length > 30) S.log.pop();
  toast(`<div>${ico('fire', 'big')}</div><div><b>Behörden-Rückruf!</b><br>${text}</div>`, 'bad', 8000);
}

// ---------- Automesse ----------
const FAIR_NAMES = ['Pixelburg Motor Show', 'Neon Auto Salon', 'Alpen-Automesse', 'Küsten-Motorshow'];
const FAIR_EVERY = 120;
const BOOTHS = { s: { name: 'Kleiner Stand', mul: 1, bonus: 0 }, m: { name: 'Mittlerer Stand', mul: 3, bonus: 10 }, l: { name: 'Grosser Stand mit Show', mul: 8, bonus: 22 } };
const boothCost = k => Math.round((6000 + S.level * 1800) * ECON_K * BOOTHS[k].mul / 500) * 500;
function fairState() { S.fair = S.fair || { next: Math.max(60, S.day + 45), n: 0, booked: null, last: null }; return S.fair; }
const fairName = () => FAIR_NAMES[fairState().n % FAIR_NAMES.length];
/** Wie sehr begeistert ein Modell auf der Messe? (Stil, beste Kundenwertung, Neuheit, Bewertungen, Stand) */
function fairHype(m, booth) {
  const c = carOf(m), score = Math.max(c.score.family, c.score.sport, c.score.hyper);
  const age = S.day - Math.max(m.created || 0, m.updDay || 0), fresh = age < 120 ? 14 : age < 300 ? 0 : -10;
  const rev = m.rev && m.rev.n >= 4 ? (revAvg(m) - 3) * 5 : 0;
  return c.style * 0.35 + score * 0.4 + fresh + rev + BOOTHS[booth].bonus + S.rep * 0.08;
}
/** Konkurrenz auf der Messe: wächst mit deinen eigenen Autos mit, damit es spannend bleibt */
function rivalHypeBase() {
  let best = 40; for (const m of S.models) { const c = carOf(m); best = Math.max(best, c.style * 0.35 + Math.max(c.score.family, c.score.sport, c.score.hyper) * 0.4); }
  return 36 + best * 0.6 + Math.min(8, S.day / 365 * 3);
}
ACTIONS.fairBook = d => {
  const F = fairState(), [mid, size] = String(d.v).split('|'), m = modelById(mid);
  if (!m || !BOOTHS[size]) return;
  const cost = boothCost(size), prev = F.booked ? boothCost(F.booked.size) : 0;
  if (S.money < cost - prev) { toast('Zu wenig Geld für diesen Stand.', 'bad'); return; }
  S.money -= cost - prev; finAdd('ads', cost - prev); F.booked = { id: mid, size };
  toast(`${ico('star')} ${BOOTHS[size].name} auf der <b>${fairName()}</b> gebucht – mit dem „${esc(m.name)}“.`, 'good', 5000);
  rerender();
};
ACTIONS.fairCancel = () => { const F = fairState(); if (!F.booked) return; S.money += Math.round(boothCost(F.booked.size) * 0.5); F.booked = null; toast('Stand storniert (50 % zurück).', ''); rerender(); };
let FAIRSEL = { id: null, size: 'm' };
ACTIONS.fairPickModel = d => { FAIRSEL.id = d.v; rerender(); };
ACTIONS.fairPickSize = d => { FAIRSEL.size = d.v; rerender(); };
function fairDay() {
  const F = fairState();
  if (S.day === F.next - 30) toast(`${ico('date')} In 30 Tagen ist die <b>${fairName()}</b>! Buche einen Stand unter Firma → Verkauf & Werbung.`, '', 6000);
  if (S.day < F.next) return;
  // Messe findet statt
  const base = rivalHypeBase(), rivals = RIVALS.map(r => ({ name: r.name.split(' ')[0] + ' ' + pick(r.models), who: r.name, hype: base + rand(-10, 12), me: false }));
  let mine = null, entry = null;
  if (F.booked && modelById(F.booked.id)) { mine = modelById(F.booked.id); entry = { name: mine.name, who: S.company, hype: fairHype(mine, F.booked.size) + rand(-8, 8), me: true }; rivals.push(entry); }
  rivals.sort((a, b) => b.hype - a.hype);
  const place = entry ? rivals.indexOf(entry) + 1 : 0;
  let reward = '';
  if (mine) {
    const boost = place === 1 ? 0.8 : place === 2 ? 0.5 : place === 3 ? 0.3 : 0.15, days = place === 1 ? 40 : 30;
    S.mods.push({ modelId: mine.id, mult: boost, until: S.day + days });
    addRep(place === 1 ? 8 : place <= 3 ? 4 : 1); addXP(place === 1 ? 600 : 250);
    if (place === 1) { S.gems = (S.gems || 0) + 20; S.stats.fairWins = (S.stats.fairWins || 0) + 1; }
    reward = `+${Math.round(boost * 100)} % Nachfrage für ${days} Tage · +${place === 1 ? 8 : place <= 3 ? 4 : 1} Ruf${place === 1 ? ' · +20 💎' : ''}`;
  }
  const press = mine ? [0, 1, 2].map(() => {
    const st = clamp(Math.round(entry.hype / 20 + rand(-0.8, 0.8)), 1, 5);
    const q = st >= 4 ? pick(['Das Highlight der Messe.', 'Hier stimmt einfach alles.', 'Ein echter Hingucker – und mehr als das.']) : st === 3 ? pick(['Solide, aber kein Knaller.', 'Gut gemacht, wenig Überraschung.']) : pick(['Da hatten wir mehr erwartet.', 'Auf dieser Messe leider unsichtbar.']);
    return { mag: pick(['PixelMotor', 'Auto-Blitz', 'Turbo Revue', 'Strassenfeger']), st, q };
  }) : [];
  F.last = { day: S.day, name: fairName(), place, model: mine ? mine.name : null, list: rivals.map(r => ({ name: r.name, who: r.who, me: r.me, hype: Math.round(r.hype) })), press, reward };
  F.n++; F.next = S.day + FAIR_EVERY; F.booked = null;
  S.log.unshift({ day: S.day, title: F.last.name, text: mine ? `Dein „${esc(mine.name)}“ wurde ${place === 1 ? '<b>Auto der Messe</b>!' : place + '. von ' + rivals.length}` : 'Du warst nicht dabei.' }); if (S.log.length > 30) S.log.pop();
  if (!RACE && (typeof DIRT === 'undefined' || !DIRT) && $('#modal').classList.contains('hidden')) fairResultModal(); else F.showLast = true;
}
function fairResultModal() {
  const L = fairState().last; if (!L) return; fairState().showLast = false;
  openModal(`<h2 class="title">${ico('star', 'big')} ${esc(L.name)}</h2>
    ${L.model ? `<div class="rr-head ${L.place === 1 ? 'win' : 'lose'}" style="margin-bottom:6px">${L.place === 1 ? 'AUTO DER MESSE!' : L.place + '. PLATZ'}<small>${esc(L.model)} · ${L.reward}</small></div>` : '<div class="hint">Du hattest diesmal keinen Stand. Die Konkurrenz hat die Schlagzeilen.</div>'}
    <table class="t"><tr><th>#</th><th>Auto</th><th>Hersteller</th><th>Begeisterung</th></tr>${L.list.map((r, i) => `<tr style="${r.me ? 'background:rgba(255,205,117,.15)' : ''}"><td>${i + 1}</td><td>${r.me ? '<b>' + esc(r.name) + '</b>' : esc(r.name)}</td><td>${esc(r.who)}</td><td><div class="bar" style="width:90px;display:inline-block;vertical-align:middle"><i style="width:${clamp(r.hype, 0, 100)}%;background:var(--yellow)"></i></div> ${r.hype}</td></tr>`).join('')}</table>
    ${L.press.length ? `<div class="lbl">Presse</div>${L.press.map(p => `<div class="flex" style="gap:6px;margin:2px 0"><b>${p.mag}</b><span style="color:var(--yellow)">${starsTxt(p.st)}</span><i>„${p.q}“</i></div>`).join('')}` : ''}
    <div class="flex" style="margin-top:8px"><span class="sp"></span><button class="btn green" data-act="close">Weiter</button></div>`);
}
function companyDay() {
  try { qualityDay(); } catch (e) { console.warn('Qualität', e); }
  try { fairDay(); } catch (e) { console.warn('Messe', e); }
  if (fairState().showLast && !RACE && $('#modal').classList.contains('hidden')) fairResultModal();
}

// ---------- Anzeige ----------
function fairPanelHTML() {
  const F = fairState(), left = F.next - S.day;
  if (!S.models.length) return '';
  if (!FAIRSEL.id || !modelById(FAIRSEL.id)) FAIRSEL.id = (F.booked && F.booked.id) || S.models[0].id;
  const m = modelById(FAIRSEL.id), hype = Math.round(fairHype(m, FAIRSEL.size)), rivalH = Math.round(rivalHypeBase() + 1);
  return `<div class="panel"><h3>${ico('star')}Automesse: ${fairName()}</h3>
    <div class="flex"><span class="tag y">in ${left} Tag${left === 1 ? '' : 'en'}</span>${F.booked ? `<span class="tag g">Gebucht: ${BOOTHS[F.booked.size].name} · „${esc((modelById(F.booked.id) || {}).name || '?')}“</span>` : '<span class="tag">noch kein Stand</span>'}</div>
    <div class="hint">Zeig ein Modell der Presse und den Kunden. Wer am meisten begeistert, wird <b>Auto der Messe</b> (+80 % Nachfrage, Ruf, Diamanten). Zählt: Stil, Kundenwertung, Neuheit (neue Modelle!), Bewertungen, Stand.</div>
    <div class="lbl">Modell</div>${optBtns('fairPickModel', 'm', S.models.map(x => [x.id, esc(x.name)]), FAIRSEL.id)}
    <div class="lbl">Stand</div>${optBtns('fairPickSize', 's', Object.entries(BOOTHS).map(([k, b]) => [k, b.name + ' · ' + fmtMoney(boothCost(k))]), FAIRSEL.size)}
    <div class="flex" style="margin-top:6px"><span>Erwartete Begeisterung: <b class="${hype >= rivalH + 8 ? 'good' : hype >= rivalH - 5 ? 'warn' : 'bad'}">${hype}</b> <span class="muted">(Konkurrenz ca. ${rivalH - 10}–${rivalH + 12})</span></span><span class="sp"></span>
      ${F.booked ? '<button class="btn sm gray" data-act="fairCancel">Stornieren</button>' : ''}<button class="btn green" data-act="fairBook" data-v="${FAIRSEL.id}|${FAIRSEL.size}">${F.booked ? 'Stand ändern' : 'Stand buchen'}</button></div>
    ${F.last ? `<div class="hint" style="margin-top:6px">Letzte Messe: ${esc(F.last.name)} – ${F.last.model ? (F.last.place === 1 ? '🏆 Auto der Messe' : F.last.place + '. Platz') + ' mit „' + esc(F.last.model) + '“' : 'nicht dabei'} · <a href="#" data-act="fairShowLast">Ergebnis ansehen</a></div>` : ''}</div>`;
}
ACTIONS.fairShowLast = () => fairResultModal();
function reviewsPanelHTML() {
  const ms = S.models.filter(m => m.rev && m.rev.n);
  return `<div class="panel"><h3>${ico('star')}Kundenstimmen</h3>
    ${ms.length ? ms.map(m => { const av = revAvg(m), rk = riskLabel(m), mul = reviewMul(m);
      return `<div class="card"><div class="flex"><b>${esc(m.name)}</b><span style="color:var(--yellow)">${starsTxt(av)}</span><span class="muted">${av.toFixed(1)} · ${m.rev.n} Bewertungen</span><span class="sp"></span><span class="tag ${mul >= 1 ? 'g' : 'r'}">${m.rev.n >= 4 ? (mul >= 1 ? '+' : '') + Math.round((mul - 1) * 100) + ' % Nachfrage' : 'zu wenige Bewertungen'}</span><span class="tag ${rk[1]}">Defekt-Risiko ${rk[0]}</span></div>
        ${m.rev.list.slice(0, 3).map(r => `<div class="hint" style="margin:2px 0;color:var(--text)"><span style="color:var(--yellow)">${starsTxt(r.s)}</span> <i>„${esc(r.t)}“</i> <span class="muted">– ${esc(r.who)}</span></div>`).join('')}</div>`; }).join('')
      : '<div class="muted">Noch keine Bewertungen – verkaufe deine ersten Autos.</div>'}
    <div class="hint">Gute Bewertungen bringen bis zu +18 % Nachfrage, schlechte kosten bis zu -20 %. Wichtig: fairer Preis, Zuverlässigkeit, Komfort, Sicherheit, Stil (bei Sportwagen auch Leistung).</div></div>`;
}
