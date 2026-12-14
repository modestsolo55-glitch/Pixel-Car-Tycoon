/* =============================================================================
   Teil 8: Auto-Designer, Interieur-Designer, Motor-Designer
   ============================================================================= */

// ---------- Hilfen für Optionsknöpfe ----------
function setPath(obj, path, v) { const p = path.split('.'); let o = obj; for (let i = 0; i < p.length - 1; i++) o = o[p[i]]; o[p[p.length - 1]] = v; }
function getPath(obj, path) { return path.split('.').reduce((o, k) => (o ? o[k] : undefined), obj); }
/** Knopfreihe: items = [[wert, label, techId, extraLockGrund]] */
function optBtns(act, key, items, cur, type = '') {
  return `<div class="opts">${items.map(([v, label, tech, lockWhy]) => {
    const locked = (tech && !has(tech)) || !!lockWhy;
    const why = lockWhy || (tech ? 'Benötigt Forschung: ' + techLabel(tech) : '');
    const tr = act === 'dset' && typeof DTRY !== 'undefined' && DTRY && DTRY.k === key && String(DTRY.v) === String(v);
    return `<button class="btn sm ${String(cur) === String(v) ? 'sel' : ''} ${tr ? 'try' : ''} ${locked ? 'lock' : ''}" data-act="${act}" data-k="${key}" data-v="${v}" data-t="${type}" ${locked ? `data-why="${esc(why)}" title="${esc(why)}"` : ''}>${label}</button>`;
  }).join('')}</div>`;
}
function swatches(act, key, colors, cur, inpName) {
  return `<div class="opts" style="align-items:center">${colors.map(c => c === 'none'
    ? `<button class="btn sm ${cur === 'none' ? 'sel' : ''}" data-act="${act}" data-k="${key}" data-v="none">Aus</button>`
    : `<button class="sw ${String(cur).toLowerCase() === c.toLowerCase() ? 'on' : ''} ${act === 'dset' && typeof DTRY !== 'undefined' && DTRY && DTRY.k === key && String(DTRY.v).toLowerCase() === c.toLowerCase() ? 'try' : ''}" style="background:${c}" data-act="${act}" data-k="${key}" data-v="${c}" title="${c}"></button>`).join('')}
    ${inpName ? `<input type="color" value="${cur && cur !== 'none' ? cur : '#ffffff'}" data-inp="${inpName}" data-k="${key}" title="Eigene Farbe">` : ''}</div>`;
}
const conv = (v, t) => t === 'n' ? +v : t === 'b' ? v === 'true' : v;
document.head.insertAdjacentHTML('beforeend', `<style>:root{--lock-ico:url(${iconURL('lock')})}</style>`);

// ---------- AUTO-DESIGNER ----------
// Neu: Zuerst ein Auto wählen (oder neu anfangen). Jede Änderung wirkt sofort am Auto,
// bestehende Modelle werden automatisch gespeichert – kein „Übernehmen“, kein „Aktualisieren“ mehr.
let DTAB = 'form', DTRY = null;          // DTRY bleibt nur für alte Aufrufe (immer null)
let GMODE = 'pick';                       // 'pick' = Auto auswählen, 'edit' = bearbeiten
let GORIG = null;                         // Stand beim Öffnen (▲▼-Vergleich und „Alles zurück“)
let DLAST = null;                         // letzte Änderung { k, v, snap, c0 } für „Rückgängig“
let GKEEP = false, GSAVED = 0, GHIST = [], GFUT = [];   // Verlauf für Rückgängig/Wiederholen
function ghPush(e) { GHIST.push(e); if (GHIST.length > 40) GHIST.shift(); GFUT = []; }
const GARAGE_TABS = ['design', 'interior', 'engine', 'tuning'];
const DSYNC_SKIP = new Set(['id', 'stat', 'price', 'created', 'rev', 'qual', 'updDay', 'tune']);   // wird anderswo verwaltet
const TRY_KEYS = ['tireType', 'paint', 'stripe', 'rim', 'spoiler', 'lip', 'skirts', 'diffuser', 'kit', 'glow', 'banner', 'sticker', 'body'];
const TRY_LABEL = { tireType: 'Reifentyp', paint: 'Lackart', stripe: 'Streifen', rim: 'Felgen', spoiler: 'Heckspoiler', lip: 'Frontlippe', skirts: 'Seitenschweller', diffuser: 'Diffusor', kit: 'Bodykit', glow: 'Neon', banner: 'Scheibenbanner', sticker: 'Aufkleber', body: 'Karosserie',
  cls: 'Klasse', color: 'Lackfarbe', color2: 'Zweitfarbe', rimColor: 'Felgenfarbe', caliper: 'Bremssättel', numStyle: 'Nummer', 'interior.seats': 'Sitze', 'interior.seatColor': 'Sitzfarbe', 'interior.steer': 'Lenkrad', 'interior.dash': 'Armaturen', 'interior.ambient': 'Ambiente', 'interior.cage': 'Überrollkäfig', ride: 'Tieferlegung', tint: 'Scheibentönung', tire: 'Reifengrösse', engineId: 'Motor', all: 'Alles zurück', number: 'Startnummer', 'interior.tier': 'Innenraum' };
function tryName(k, v) {
  const T = { tireType: TIRE_TYPES, paint: PAINTS, stripe: STRIPES, rim: RIMS, spoiler: SPOILERS, lip: LIPS, skirts: SKIRTS, diffuser: DIFFUSERS, sticker: STICKERS, body: BODIES, cls: CLASSES,
    'interior.seats': SEATS, 'interior.steer': STEER, 'interior.dash': DASHES }[k];
  if (k === 'kit') return kitName(v, S.draft.body);
  if (k === 'ride' || k === 'tint' || k === 'tire') return rangeLabel(k, v);
  if (k === 'engineId') { const e = getEngine(v); return e ? esc(e.name) : '?'; }
  if (k === 'all') return 'Stand beim Öffnen';
  if (k === 'interior.tier') return INT_TIERS[v] ? INT_TIERS[v].name : esc(String(v));
  if (k === 'glow' || k === 'interior.ambient') return v === 'none' ? 'Aus' : `<i class="gsw" style="background:${v}"></i>`;
  if (/color/i.test(k)) return `<i class="gsw" style="background:${v}"></i>`;
  if (k === 'banner' || k === 'interior.cage') return v ? 'An' : 'Aus';
  if (k === 'numStyle') return v === 'box' ? 'Box' : 'Kreis';
  return T && T[v] ? T[v].name : esc(String(v));
}
function tryDesign() { return S.draft; }
function tryBarHTML() { return ''; }
/** Wirkung einer Änderung (vorher → jetzt) als kleine Liste */
function chgDeltas(c0, c1) {
  const known = carKnown(c0) && carKnown(c1);
  const dl = (lbl, a, b, f, lowerBetter) => Math.abs(b - a) < 1e-6 ? '' : `<span class="${(b < a) === lowerBetter ? 'good' : 'bad'}">${lbl} ${f(b - a)}</span>`;
  const sg = n => (n > 0 ? '+' : '') + n;
  return [dl('Stil', c0.style, c1.style, v => sg(Math.round(v)), false), dl('Gewicht', c0.weight, c1.weight, v => sg(Math.round(v)) + ' kg', true),
    known ? dl('1/4 Meile', +c0.t14.toFixed(2), +c1.t14.toFixed(2), v => sg(+v.toFixed(2)) + ' s', true) : '',
    dl('Kosten/Auto', c0.prodCost, c1.prodCost, v => (v > 0 ? '+' : '-') + fmtMoney(Math.abs(v)), true)].filter(Boolean).join('');
}
function lastChangeHTML() {
  if (!DLAST) return `<div class="gchg"><span class="muted">Tippe auf Teile und Farben – sie sind sofort am Auto.</span>${GFUT.length ? `<span class="gub">${undoBtnsHTML('g', GHIST, GFUT)}</span>` : ''}</div>`;
  const out = chgDeltas(DLAST.c0, computeCar(S.draft));
  return `<div class="gchg"><span class="gcl">${TRY_LABEL[DLAST.k] || 'Geändert'}: <b>${tryName(DLAST.k, DLAST.v)}</b></span>
    <span class="tds">${out || '<span class="muted">nur Optik</span>'}</span>
    <span class="gub">${undoBtnsHTML('g', GHIST, GFUT)}</span></div>`;
}
/** Bearbeitetes Modell: Änderungen sofort ins Modell schreiben (nur geänderte Felder) */
function editModel() { return S.draft && S.draft.id ? modelById(S.draft.id) : null; }
function draftSync() {
  if (GMODE !== 'edit') return false;
  const m = editModel(); if (!m) return false;
  if (validateDesign(S.draft)) return false;
  let ch = false;
  for (const k of new Set([...Object.keys(S.draft), ...Object.keys(m)])) {
    if (DSYNC_SKIP.has(k)) continue;
    if (!(k in S.draft)) { delete m[k]; ch = true; continue; }        // z. B. nach „Rückgängig“ wieder ohne dieses Teil
    if (JSON.stringify(S.draft[k]) !== JSON.stringify(m[k])) { m[k] = clone(S.draft[k]); ch = true; }
  }
  if (ch) { m.updDay = S.day; _carCache.delete(m.id); GSAVED = performance.now(); }
  return ch;
}
/** Felder, die anderswo geändert werden (Tuning, Preis …), frisch aus dem Modell holen */
function draftRefresh() { const m = editModel(); if (!m) return; for (const k of DSYNC_SKIP) if (k !== 'id' && k !== 'stat' && k in m) S.draft[k] = clone(m[k]); }
function gbegin() { GMODE = 'edit'; GORIG = clone(S.draft); DLAST = null; GHIST = []; GFUT = []; DTRY = null; if (typeof REVSEL !== 'undefined') REVSEL.design = 'draft'; }
/** Beim Betreten der Garage von aussen: Auswahl zeigen */
function garageEnter(prev) {
  if (GKEEP) { GKEEP = false; return; }
  if (!GARAGE_TABS.includes(prev)) { GMODE = 'pick'; DLAST = null; }
}
function draftIsNew() { return !editModel(); }
function loadModelDraft(m) { S.draft = clone(m); delete S.draft.stat; S.draft.interior = Object.assign(defaultInterior(), S.draft.interior || {}); }
ACTIONS.gedit = d => { const m = modelById(d.v); if (!m) return; loadModelDraft(m); gbegin(); rerender(); $('#content').scrollTop = 0; };
ACTIONS.gcopy = d => {
  const m = modelById(d.v); if (!m) return;
  loadModelDraft(m); for (const k of ['id', 'price', 'created', 'rev', 'qual', 'updDay', 'tune']) delete S.draft[k];
  S.draft.id = null; S.draft.name = String(m.name).slice(0, 21) + ' II';
  gbegin(); rerender(); $('#content').scrollTop = 0;
};
ACTIONS.gnew = () => { const e = S.draft.engineId; S.draft = defaultDesign(); S.draft.name = 'Neues Modell'; S.draft.engineId = e; gbegin(); rerender(); $('#content').scrollTop = 0; };
ACTIONS.gdraft = () => { gbegin(); rerender(); $('#content').scrollTop = 0; };
ACTIONS.gpick = () => { GMODE = 'pick'; DLAST = null; rerender(); $('#content').scrollTop = 0; };
ACTIONS.grevert = () => { if (!GORIG) return; const snap = clone(S.draft), c0 = computeCar(S.draft), id = S.draft.id; S.draft = clone(GORIG); S.draft.id = id; draftRefresh(); DLAST = { k: 'all', v: '', snap, c0 }; ghPush(DLAST); draftSync(); rerender(); };
/** Rückgängig / Wiederholen über viele Schritte */
ACTIONS.dundo = () => {
  const h = GHIST.pop(); if (!h) return;
  GFUT.push(Object.assign({}, h, { snap: clone(S.draft), c0: computeCar(S.draft) }));
  const id = S.draft.id; S.draft = h.snap; S.draft.id = id; DLAST = GHIST[GHIST.length - 1] || null; draftRefresh(); draftSync(); rerender();
};
ACTIONS.gundo = ACTIONS.dundo;
ACTIONS.gredo = () => {
  const h = GFUT.pop(); if (!h) return;
  const e = Object.assign({}, h, { snap: clone(S.draft), c0: computeCar(S.draft) }); GHIST.push(e);
  const id = S.draft.id; S.draft = h.snap; S.draft.id = id; DLAST = e; draftRefresh(); draftSync(); rerender();
};
ACTIONS.dtab = d => { DTAB = d.v; rerender(); };
ACTIONS.dtryOk = () => { };
ACTIONS.dtryNo = () => { };
ACTIONS.dset = d => {
  const v = conv(d.v, d.t);
  if (getPath(S.draft, d.k) === undefined) { const dv = getPath(defaultDesign(), d.k) ?? { tireType: 'street', kit: 'none', glow: 'none' }[d.k]; if (dv !== undefined) setPath(S.draft, d.k, dv); }   // alte Autos: fehlendes Feld = Standard (damit „Rückgängig“ klappt)
  if (String(getPath(S.draft, d.k)) === String(v)) return;
  const snap = clone(S.draft), c0 = computeCar(S.draft);
  setPath(S.draft, d.k, v);
  if (d.k === 'cls') { const b = Object.keys(BODIES).find(id => BODIES[id].cls === v && bodyUnlocked(id)); if (b) S.draft.body = b; }
  DLAST = { k: d.k, v, snap, c0 }; ghPush(DLAST);
  draftSync(); rerender();
};
/** Auswahl: alle eigenen Autos mit Bild – bearbeiten, als Vorlage nehmen oder neu anfangen */
/** Gewinn pro Tag, wenn eine Linie das Modell baut (bzw. so wie es gerade gebaut wird) */
function mProfit(m) {
  const r = modelProfitDay(m); if (r.cap > 0) return r.profit;
  return Math.min(r.dmd, 1 / buildDays(m)) * (m.price - carOf(m).prodCost);
}
/** Modelle in der gewählten Reihenfolge, Favoriten (★) immer zuerst */
const GSORTS = [['new', 'Neueste'], ['fast', 'Schnellste'], ['profit', 'Gewinn'], ['sold', 'Meistverkauft'], ['name', 'A–Z']];
function modelsSorted() {
  const k = S.gsort || 'new', fav = S.favs || {}, t = m => { const c = carOf(m); return carKnown(c) ? c.t14 : 999; };
  const f = { new: (a, b) => (b.created || 0) - (a.created || 0) || S.models.indexOf(b) - S.models.indexOf(a), fast: (a, b) => t(a) - t(b), profit: (a, b) => mProfit(b) - mProfit(a),
    sold: (a, b) => (b.stat.sold || 0) - (a.stat.sold || 0), name: (a, b) => String(a.name).localeCompare(String(b.name)) }[k] || (() => 0);
  return S.models.slice().sort((a, b) => (fav[b.id] ? 1 : 0) - (fav[a.id] ? 1 : 0) || f(a, b));
}
function garagePickHTML(where) {
  const strip = o => JSON.stringify(Object.assign({}, o, { id: 0, name: 0, engineId: 0, interior: 0 }));
  const unsaved = draftIsNew() && S.draft && strip(S.draft) !== strip(defaultDesign());   // nur echte, angefangene Entwürfe
  const fav = S.favs || {};
  const card = m => {
    const car = carOf(m), known = carKnown(car), line = inProd(m.id), st = S.stock[m.id] || 0, pd = Math.round(mProfit(m));
    const stars = m.rev && m.rev.n ? clamp(Math.round(m.rev.sum / m.rev.n), 1, 5) : 0;
    return `<div class="gcard ${fav[m.id] ? 'gfv' : ''}">
      <button class="gstar ${fav[m.id] ? 'on' : ''}" data-act="gfav" data-v="${m.id}" title="${fav[m.id] ? 'Favorit entfernen' : 'Als Favorit nach vorne'}">${fav[m.id] ? '★' : '☆'}</button>
      <button class="gimg" data-act="gedit" data-v="${m.id}" title="Bearbeiten"><img ${carThumbLazy(m, S.company)} alt=""></button>
      <div class="gname">${esc(m.name)}${stars ? ` <span class="gst">${'★'.repeat(stars)}</span>` : ''}</div>
      <div class="gsub">${BODIES[m.body] ? BODIES[m.body].name : ''} · ${CLASSES[m.cls] ? CLASSES[m.cls].name : ''}</div>
      <div class="gsub">${known ? `<b>${car.ps} PS</b> · 1/4 Meile ${car.t14.toFixed(2)} s` : `${fmtNum(car.weight)} kg · PS unbekannt`}</div>
      <div class="gsub">Lager ${st} · ${pd >= 0 ? `<span class="good">≈ ${fmtMoney(pd)}/Tag</span>` : `<span class="bad">${fmtMoney(pd)}/Tag</span>`} · ${line ? '<span class="good">wird gebaut</span>' : '<span class="muted">wird nicht gebaut</span>'}</div>
      <div class="gbtns"><button class="btn green" data-act="gedit" data-v="${m.id}">${ico('wrench')} Bearbeiten</button>
        ${line ? '' : `<button class="btn sm yellow" data-act="gprod" data-v="${m.id}" title="Eine Fabrik-Linie baut dieses Modell">${ico('factory')} Bauen</button>`}
        <button class="btn sm gray" data-act="gcopy" data-v="${m.id}" title="Neues Modell mit diesem Auto als Vorlage">Vorlage</button></div>
    </div>`;
  };
  return `<h2 class="title">${ico(where === 'interior' ? 'seat' : 'car', 'big')} ${where === 'interior' ? 'Innenraum – welches Auto?' : 'Garage – welches Auto?'}</h2>
    <div class="flex gtool"><span class="hint" style="margin:0">Tippe ein Auto an. Änderungen sind sofort am Auto und werden gespeichert.</span><span class="sp"></span>
      ${S.models.length > 2 ? `<span class="lbl" style="margin:0">Sortieren</span><div class="opts">${GSORTS.map(([k, l]) => `<button class="btn sm ${(S.gsort || 'new') === k ? 'sel' : ''}" data-act="gsort" data-v="${k}">${l}</button>`).join('')}</div>` : ''}</div>
    ${typeof legendRowHTML === 'function' && where !== 'interior' ? legendRowHTML() : ''}
    <h3 class="title" style="margin-top:12px">${ico('car')} Deine Autos</h3>
    <div class="gpick">
      <div class="gcard gnew"><button class="gimg gplus" data-act="gnew">+</button>
        <div class="gname">Neues Auto</div><div class="gsub">Von Grund auf neu entwerfen. Fertig entwickeln kostet Geld und bringt viele XP.</div>
        <div class="gbtns"><button class="btn yellow" data-act="gnew">${ico('car')} Neu entwerfen</button></div></div>
      ${unsaved ? `<div class="gcard gdr"><button class="gimg" data-act="gdraft"><img ${carThumbLazy(S.draft, S.company)} alt=""></button>
        <div class="gname">${esc(S.draft.name)} <span class="tag">Entwurf</span></div><div class="gsub">Noch nicht entwickelt – hier geht es weiter.</div>
        <div class="gbtns"><button class="btn" data-act="gdraft">Weitermachen</button></div></div>` : ''}
      ${modelsSorted().map(card).join('')}
    </div>`;
}
INPUTS.dcolor = (el, type) => {
  if (type === 'change') { const snap = clone(S.draft), c0 = computeCar(S.draft); setPath(snap, el.dataset.k, el.dataset.prev || getPath(snap, el.dataset.k)); DLAST = { k: el.dataset.k, v: el.value, snap, c0 }; ghPush(DLAST); }
  else if (!el.dataset.prev) el.dataset.prev = getPath(S.draft, el.dataset.k);
  setPath(S.draft, el.dataset.k, el.value); if (type === 'change') { draftSync(); rerender(); }
};
ACTIONS.dphoto = () => {
  const src = $('#garagecv'); if (!src) return;
  const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height + 54;
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);
  ctx.fillStyle = '#0d0f1a'; ctx.fillRect(0, src.height, cv.width, 54);
  ctx.setTransform(3, 0, 0, 3, 0, src.height);
  const car = computeCar(S.draft), nm = String(S.draft.name || 'Mein Auto').toUpperCase().slice(0, 24);
  cxText(ctx, nm, 6, 3, '#ffcd75', 1);
  cxText(ctx, `${S.company.toUpperCase().slice(0, 16)} · ${carKnown(car) ? car.ps + ' PS · ' + car.t14.toFixed(2) + ' S' : BODIES[S.draft.body].name.toUpperCase()}`, 6, 11, '#94b0c2', 1);
  const a = document.createElement('a'); a.download = 'autotycoon_' + String(S.draft.name || 'auto').replace(/[^a-z0-9_-]+/gi, '_') + '.png';
  a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
  toast(`${ico('star')} Foto gespeichert`, 'good');
};
INPUTS.dname = (el, type) => { S.draft.name = el.value.slice(0, 24); if (draftSync() || type === 'change') { const g = $('#gsaved'); if (g) g.classList.add('flash'); } };
INPUTS.drange = (el, type) => {
  if (!el._snap) { el._snap = clone(S.draft); el._c0 = computeCar(S.draft); }
  setPath(S.draft, el.dataset.k, +el.value);
  if (type === 'change') { DLAST = { k: el.dataset.k, v: +el.value, snap: el._snap, c0: el._c0 }; ghPush(DLAST); el._snap = null; }
  const l = $('#lbl-' + el.dataset.k.replace('.', '_')); if (l) l.textContent = rangeLabel(el.dataset.k, +el.value);
  if (type === 'change') { draftSync(); rerender(); }
};
INPUTS.dengine = el => { const snap = clone(S.draft), c0 = computeCar(S.draft); S.draft.engineId = el.value; DLAST = { k: 'engineId', v: el.value, snap, c0 }; ghPush(DLAST); draftSync(); rerender(); };
INPUTS.dnum = (el, type) => { S.draft.number = clamp(parseInt(el.value, 10) || 0, 0, 99); if (type === 'change') { draftSync(); rerender(); } };
function rangeLabel(k, v) {
  if (k === 'tire') return TIRES[v].inch + ' Zoll';
  if (k === 'ride') return v === 0 ? 'Serie' : v < 0 ? `${-v * 15} mm tiefer` : `${v * 15} mm höher`;
  if (k === 'tint') return ['Klar', 'Leicht', 'Mittel', 'Dunkel', 'Limo'][v];
  return v;
}
function updateDesignLive() {
  const box = $('#dstats'); if (box) box.innerHTML = statsHTML(computeCar(S.draft), null, GORIG ? computeCar(GORIG) : null);
  const dc = $('#devcost'); if (dc) dc.textContent = fmtMoney(devCost(computeCar(S.draft)));
}
ACTIONS.dsave = d => { const m = saveModelFromDraft(d.v === 'new'); if (m) { GMODE = 'edit'; GORIG = clone(S.draft); DLAST = null; GHIST = []; GFUT = []; rerender(); if (d.v === 'new' && typeof nextStepsModal === 'function') nextStepsModal(m); } };
ACTIONS.dreset = () => { ACTIONS.gnew(); };
ACTIONS.d3d = () => open3D(S.draft);
ACTIONS.goto = d => setTab(d.v);

/** Kopf im Designer: was bearbeite ich, ist es gespeichert, was kann ich tun */
function garageHeadHTML(car) {
  const ex = editModel(), d = S.draft, err = validateDesign(d);
  const changed = GORIG && JSON.stringify(Object.assign({}, GORIG, { id: 0 })) !== JSON.stringify(Object.assign({}, d, { id: 0, tune: GORIG.tune, price: GORIG.price, rev: GORIG.rev, qual: GORIG.qual, updDay: GORIG.updDay, created: GORIG.created }));
  return `<div class="panel ghead">
    <div class="flex"><button class="btn gray sm" data-act="gpick">← Alle Autos</button>
      <input type="text" maxlength="24" value="${esc(d.name)}" data-inp="dname" style="flex:1;min-width:120px" title="Modellname"></div>
    ${ex ? `<div class="gstate good" id="gsaved">${ico('check')} Wird automatisch gespeichert – „${esc(ex.name)}“ ist in Fabrik, Verkauf und Rennen sofort aktuell.</div>`
      : `<div class="gstate warn">${ico('car')} Neues Auto – noch nicht entwickelt.</div>`}
    ${err ? `<div class="gstate bad">${esc(err)}</div>` : ''}
    <div class="flex" style="margin-top:6px">
      ${ex ? '' : `<button class="btn green big" data-act="dsave" data-v="new">${ico('check')} Modell entwickeln (<span id="devcost">${fmtMoney(devCost(car))}</span>)</button>`}
      ${ex && !inProd(ex.id) ? `<button class="btn sm yellow" data-act="gprod" data-v="${ex.id}" title="Eine Fabrik-Linie baut dieses Modell">${ico('factory')} In Produktion geben</button>` : ''}
      ${ex && changed ? `<button class="btn sm gray" data-act="grevert" title="Zurück zum Stand beim Öffnen">Alles zurück</button>` : ''}
      ${ex ? `<button class="btn sm gray" data-act="dsave" data-v="new" title="Dieses Design zusätzlich als eigenes neues Modell entwickeln">Als neues Modell (${fmtMoney(devCost(car))})</button>` : ''}
      <button class="btn sm yellow" data-act="d3d">3D</button>
      <button class="btn sm" data-act="goto" data-v="interior">${ico('seat')} Innenraum</button>
      <button class="btn sm orange" data-act="dphoto" title="Bild deines Autos als PNG speichern">${ico('star')} Foto</button>
    </div>
  </div>`;
}
TABS.design = {
  title: 'Auto-Designer', icon: 'car',
  render(el) {
    if (GMODE === 'pick') { el.innerHTML = garagePickHTML('design'); return; }
    draftRefresh();
    const d = S.draft;
    if (!S.engines.find(e => e.id === d.engineId)) d.engineId = S.engines[0].id;
    draftSync();
    const car = computeCar(d);
    const B = BODIES[d.body];
    const bodies = Object.keys(BODIES).filter(id => BODIES[id].cls === d.cls);
    el.innerHTML = `
    <div class="row gdes">
      <div class="col gl">
        <div class="panel dark gprev"><canvas id="garagecv" width="200" height="112" class="cv"></canvas>${lastChangeHTML()}</div>
        ${garageHeadHTML(car)}
        ${revPanelHTML('design')}
        ${gdecoPanelHTML()}
        <div class="panel"><h3>${ico('market')}Werte${GORIG && editModel() ? ' <span class="hint" style="margin:0">▲▼ = Änderung seit dem Öffnen</span>' : ''}</h3><div id="dstats">${statsHTML(car, null, GORIG && editModel() ? computeCar(GORIG) : null)}</div></div>
      </div>
      <div class="col gr">
        <div class="subnav dtabs">${[['form', 'car', 'Form'], ['lack', 'star', 'Lack'], ['raeder', 'wrench', 'Räder'], ['aero', 'fire', 'Aero & Kit'], ['extras', 'race', 'Extras']].map(([k, ic, l]) => `<button class="${DTAB === k ? 'on' : ''}" data-act="dtab" data-v="${k}">${ico(ic)}${l}</button>`).join('')}</div>
        ${DTAB === 'form' ? `        <div class="panel"><h3>${ico('car')}Klasse & Karosserie</h3>
          ${optBtns('dset', 'cls', CLASS_ORDER.map(c => [c, CLASSES[c].name, CLASSES[c].tech]), d.cls)}
          <div class="lbl">Karosserie (${CLASSES[d.cls].name})</div>
          ${optBtns('dset', 'body', bodies.map(b => [b, (BODIES[b].legend ? '★ ' : '') + BODIES[b].name, BODIES[b].tech]), d.body)}
          <div class="hint">${B.drive} · Basisgewicht ${B.w} kg · cW ${B.cd} · Platz ${B.prac}</div>
        </div>
        <div class="panel"><h3>${ico('engine')}Motor</h3>
          <select data-inp="dengine" style="width:100%">${S.engines.map(e => { const c = computeEngine(e); return `<option value="${e.id}" ${e.id === d.engineId ? 'selected' : ''}>${esc(e.name)} – ${ENGINE_TYPES[e.type].name}, ${dynoKnown(c.key) ? c.ps + ' PS' : '??? PS'}</option>`; }).join('')}</select>
          <button class="btn sm" data-act="ecar">${ico('wrench')} Diesen Motor bearbeiten</button> <button class="btn sm gray" data-act="goto" data-v="engine">Alle Motoren</button>
        </div>
        <div class="panel"><h3>${ico('car')}Fahrwerk & Scheiben</h3>
          <div class="lbl">Tieferlegung: <span id="lbl-ride">${rangeLabel('ride', d.ride)}</span></div>
          <input type="range" min="${has('tun_airride') ? -5 : -3}" max="2" step="1" value="${d.ride}" data-inp="drange" data-k="ride">
          ${has('tun_airride') ? '<div class="hint">Luftfahrwerk: bis 75 mm tiefer – die Räder verschwinden im Radkasten.</div>' : `<div class="hint">${ico('lock')} Noch tiefer mit ${techLabel('tun_airride')}</div>`}
          <div class="lbl">Scheibentönung: <span id="lbl-tint">${rangeLabel('tint', d.tint)}</span></div>
          <input type="range" min="0" max="4" step="1" value="${d.tint}" data-inp="drange" data-k="tint">
        </div>
` : ''}
        ${DTAB === 'lack' ? `        <div class="panel"><h3>${ico('star')}Lack</h3>
          <div class="lbl">Lackfarbe</div>${swatches('dset', 'color', PAINT_COLORS, d.color, 'dcolor')}
          <div class="lbl">Lackart</div>${optBtns('dset', 'paint', Object.entries(PAINTS).filter(([, p]) => !p.career || (S.career && (p.career === 'wm' ? S.career.wm : p.career === 'elite' ? S.career.phantom : S.career.gold))).map(([k, p]) => [k, p.name, p.tech]), d.paint)}
          <div class="lbl">Streifen / Zweifarbig</div>${optBtns('dset', 'stripe', Object.entries(STRIPES).map(([k, p]) => [k, p.name]), d.stripe)}
          <div class="lbl">Zweitfarbe</div>${swatches('dset', 'color2', PAINT_COLORS, d.color2, 'dcolor')}
        </div>
` : ''}
        ${DTAB === 'raeder' ? `        <div class="panel"><h3>${ico('wrench')}Felgen & Reifen</h3>
          ${optBtns('dset', 'rim', Object.entries(RIMS).map(([k, r]) => [k, r.name, r.tech]), d.rim)}
          <div class="lbl">Felgenfarbe</div>${swatches('dset', 'rimColor', has('shop_neon') ? RIM_COLORS.concat(RIM_COLORS_PRO) : RIM_COLORS, d.rimColor, 'dcolor')}
          ${typeof CALIPERS !== 'undefined' ? `<div class="lbl">Bremssättel</div>${optBtns('dset', 'caliper', Object.entries(CALIPERS).map(([k, t]) => [k, `<i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${t.c};margin-right:4px;vertical-align:-1px"></i>${t.name}`]), d.caliper || 'red')}` : ''}
          <div class="lbl">Reifentyp</div>${optBtns('dset', 'tireType', Object.entries(TIRE_TYPES).map(([k, t]) => [k, t.name, t.tech]), d.tireType || 'street')}
          <div class="hint" style="margin-top:0">${(TIRE_TYPES[d.tireType] || TIRE_TYPES.street).desc}</div>
          <div class="lbl">Reifengrösse: <span id="lbl-tire">${rangeLabel('tire', d.tire)}</span></div>
          <input type="range" min="0" max="6" step="1" value="${d.tire}" data-inp="drange" data-k="tire">
        </div>
` : ''}
        ${DTAB === 'aero' ? `        <div class="panel"><h3>${ico('fire')}Aerodynamik</h3>
          <div class="lbl">Heckspoiler</div>${optBtns('dset', 'spoiler', Object.entries(SPOILERS).map(([k, p]) => [k, p.name, p.tech]), d.spoiler)}
          <div class="lbl">Frontlippe</div>${optBtns('dset', 'lip', Object.entries(LIPS).map(([k, p]) => [k, p.name, p.tech]), d.lip)}
          <div class="lbl">Seitenschweller</div>${optBtns('dset', 'skirts', Object.entries(SKIRTS).map(([k, p]) => [k, p.name, p.tech]), d.skirts)}
          <div class="lbl">Diffusor</div>${optBtns('dset', 'diffuser', Object.entries(DIFFUSERS).map(([k, p]) => [k, p.name, p.tech]), d.diffuser)}
          <div class="lbl">Bodykit</div>${optBtns('dset', 'kit', Object.entries(KITS).map(([k, p]) => [k, kitName(k, d.body), p.tech]), d.kit || 'none')}
        </div>
` : ''}
        ${DTAB === 'extras' ? `        <div class="panel"><h3>${ico('fire')}Neon & Extras</h3>
          <div class="lbl">Neon-Unterbodenbeleuchtung</div>${has('tun_glow') ? swatches('dset', 'glow', has('shop_neon') ? GLOWS.concat(GLOWS_PRO) : GLOWS, d.glow || 'none', null) : `<div class="hint">${ico('lock')} Benötigt ${techLabel('tun_glow')}</div>`}
          <div class="lbl">Scheibenbanner</div>${optBtns('dset', 'banner', [['false', 'Aus'], ['true', 'An (Zweitfarbe)']], String(!!d.banner), 'b')}
          <div class="hint">Street-Style bringt viel Stil – Sportfahrer lieben das!</div>
        </div>
        <div class="panel"><h3>${ico('race')}Startnummer & Aufkleber</h3>
          <div class="flex"><span class="lbl" style="margin:0">Nummer (0 = keine)</span><input type="number" min="0" max="99" value="${d.number}" data-inp="dnum" style="width:80px"></div>
          ${optBtns('dset', 'numStyle', [['circle', 'Kreis'], ['box', 'Box']], d.numStyle)}
          <div class="lbl">Aufkleber</div>${optBtns('dset', 'sticker', Object.entries(STICKERS).map(([k, p]) => [k, p.name]), d.sticker)}
          <div class="lbl">Eigener Aufkleber (Pixel-Editor)</div><div class="opts"><button class="btn sm yellow" data-act="decalEdit">${ico('star')} ${decalOf(d) ? 'Aufkleber bearbeiten' : 'Aufkleber malen'}</button>${decalOf(d) ? '<button class="btn sm gray" data-act="decRemove">Entfernen</button>' : ''}</div>
        </div>
  ` : ''}
      </div>
    </div>`;
  },
  tick(dt, t) { const cv = $('#garagecv'); if (cv && every('garage', REV.on ? 60 : 30)) drawGarage(hdCtx(cv, cv._hd || carQ(cv, 200)), S.draft, t, S.company); }
};

// ---------- INTERIEUR ----------
const TIER_PRESETS = {
  basic:   { seats: ['cloth'], steer: ['standard'], dash: ['analog'], ambient: 'none', cage: false },
  komfort: { seats: ['leather', 'cloth'], steer: ['sport', 'standard'], dash: ['digital', 'analog'], ambient: 'none', cage: false },
  luxus:   { seats: ['premium', 'leather', 'cloth'], steer: ['standard'], dash: ['digital', 'analog'], ambient: '#41a6f6', cage: false },
  race:    { seats: ['carbon', 'sport', 'cloth'], steer: ['race', 'sport', 'standard'], dash: ['carbon', 'digital', 'analog'], ambient: 'none', cage: true }
};
ACTIONS.itier = d => {
  const t = d.v; if (!has(INT_TIERS[t].tech)) return;
  DLAST = { k: 'interior.tier', v: t, snap: clone(S.draft), c0: computeCar(S.draft) }; ghPush(DLAST);
  const P = TIER_PRESETS[t], I = S.draft.interior;
  I.tier = t;
  I.seats = P.seats.find(s => has(SEATS[s].tech));
  I.steer = P.steer.find(s => has(STEER[s].tech));
  I.dash = P.dash.find(s => has(DASHES[s].tech));
  I.ambient = has('int_ambient') ? P.ambient : 'none';
  I.cage = P.cage && has('int_rollcage');
  draftSync(); rerender();
};
TABS.interior = {
  title: 'Interieur', icon: 'seat',
  render(el) {
    if (GMODE === 'pick') { el.innerHTML = garagePickHTML('interior'); return; }
    draftRefresh();
    const d = S.draft, I = d.interior = Object.assign(defaultInterior(), d.interior || {});
    draftSync();
    const car = computeCar(d);
    const tier = INT_TIERS[I.tier];
    const icost = tier.cost + SEATS[I.seats].cost + STEER[I.steer].cost + DASHES[I.dash].cost + (I.cage ? 2500 : 0) + (I.ambient !== 'none' ? 400 : 0);
    const iw = tier.w + SEATS[I.seats].w + DASHES[I.dash].w + (I.cage ? 28 : 0);
    el.innerHTML = `
    <h2 class="title">${ico('seat', 'big')} Interieur – ${esc(d.name)}</h2>
    <div class="row gdes">
      <div class="col gl">
        <div class="panel dark gprev" style="padding:6px"><canvas id="cockpitcv" width="192" height="108" class="cv"></canvas></div>
        <div class="panel"><h3>${ico('market')}Interieur-Werte</h3>
          <div class="stat"><span>Komfort Auto</span>${barHTML(car.comfort, 100)}<span>${car.comfort}</span></div>
          <div class="stat"><span>Gewicht Interieur</span><span></span><span>${iw >= 0 ? '+' : ''}${iw} kg</span></div>
          <div class="stat"><span>Kosten Interieur</span><span></span><span class="bad">${fmtMoney(icost)}</span></div>
          <div class="stat"><span>Gesamtgewicht</span><span></span><span>${fmtNum(car.weight)} kg</span></div>
          <div class="lbl">Wirkung auf Kunden</div>
          ${Object.entries(SEGMENTS).map(([k, g]) => `<div class="stat"><span>${g.name}</span>${barHTML(car.score[k], 100, 'var(--sky)')}<span>${car.score[k]} Pkt</span></div>`).join('')}
          <div class="hint">${tier.desc} Luxus lockt Familien und Hypercar-Käufer, Race-Interieur spart Gewicht und begeistert Sportfahrer.</div>
          <div class="flex"><button class="btn gray sm" data-act="gpick">← Alle Autos</button>${undoBtnsHTML('g', GHIST, GFUT)}<button class="btn" data-act="goto" data-v="design">${ico('car')} Zurück zum Auto-Designer</button>
          ${editModel() ? '' : `<button class="btn green" data-act="dsave" data-v="new">Modell entwickeln (${fmtMoney(devCost(car))})</button>`}</div>
          ${editModel() ? `<div class="gstate good">${ico('check')} Wird automatisch gespeichert.</div>` : `<div class="gstate warn">Neues Auto – noch nicht entwickelt.</div>`}
        </div>
      </div>
      <div class="col gr">
        <div class="panel"><h3>${ico('level')}Interieur-Stufe</h3>
          ${optBtns('itier', 'tier', Object.entries(INT_TIERS).map(([k, t]) => [k, t.name, t.tech]), I.tier)}
          <div class="hint">Die Stufe setzt passende Teile – du kannst sie danach einzeln ändern.</div>
        </div>
        <div class="panel"><h3>${ico('seat')}Sitze</h3>
          ${optBtns('dset', 'interior.seats', Object.entries(SEATS).map(([k, s]) => [k, s.name, s.tech]), I.seats)}
          <div class="lbl">Sitzfarbe</div>${swatches('dset', 'interior.seatColor', SEAT_COLORS, I.seatColor, 'dcolor')}
        </div>
        <div class="panel"><h3>${ico('wrench')}Lenkrad & Armaturen</h3>
          <div class="lbl">Lenkrad</div>${optBtns('dset', 'interior.steer', Object.entries(STEER).map(([k, s]) => [k, s.name, s.tech]), I.steer)}
          <div class="lbl">Armaturenbrett</div>${optBtns('dset', 'interior.dash', Object.entries(DASHES).map(([k, s]) => [k, s.name, s.tech]), I.dash)}
        </div>
        <div class="panel"><h3>${ico('star')}Ambientebeleuchtung</h3>
          ${has('int_ambient') ? swatches('dset', 'interior.ambient', AMBIENTS, I.ambient, null) : `<div class="hint">${ico('lock')} Benötigt Forschung: ${techLabel('int_ambient')}</div>`}
        </div>
        <div class="panel"><h3>${ico('race')}Überrollkäfig</h3>
          ${optBtns('dset', 'interior.cage', [['false', 'Aus'], ['true', 'Eingebaut', 'int_rollcage']], String(I.cage), 'b')}
          <div class="hint">+8 Sicherheit, +28 kg, -10 Komfort. Für echte Racer.</div>
        </div>
      </div>
    </div>`;
  },
  tick(dt, t) { const cv = $('#cockpitcv'); if (cv && every('cockpit', 20)) drawCockpit(hdCtx(cv), S.draft, t); }
};

// ---------- MOTOR-DESIGNER ----------
const maxGears = () => has('tun_gear10') ? 10 : has('tun_gear8') ? 8 : has('tun_gear6') ? 6 : 5;
function fixEngineDraft() {
  const e = S.engDraft, T = ENGINE_TYPES[e.type];
  e.disp = clamp(+e.disp, T.dmin, e.type === 'ev' ? evMaxKw() : T.dmax);
  if (e.type === 'ev') { e.ind = 'none'; e.nos = 'none'; e.exh = 'stock'; e.hyb = 'none'; e.cam = 'stock'; e.fuel = 'std'; e.trans = 'manual'; e.motors = clamp(e.motors | 0 || 1, 1, evMaxMotors()); if (!EV_REV[e.evrev] || (EV_REV[e.evrev].tech && !has(EV_REV[e.evrev].tech))) e.evrev = 'std'; }
  else { e.evrev = 'std'; e.evmode = 'normal'; if (e.type === 'hybrid' || !HYBRID_KITS[e.hyb] || (HYBRID_KITS[e.hyb].tech && !has(HYBRID_KITS[e.hyb].tech))) e.hyb = 'none'; }
  e.gears = clamp(e.gears | 0, 4, maxGears());
}
// Neu wie in der Garage: erst Motor wählen (Karten), dann bearbeiten – gespeicherte Motoren übernehmen
// jede Änderung sofort (gilt für alle Modelle mit diesem Motor), Rückgängig/Wiederholen über viele Schritte.
let EMODE = 'pick', EORIG = null, EHIST = [], EFUT = [], EKEEP = false;
function engEditing() { return S.engDraft && S.engDraft.id ? S.engines.find(x => x.id === S.engDraft.id) : null; }
function eSync() {
  if (EMODE !== 'edit') return;
  const ex = engEditing(); if (!ex || !String(S.engDraft.name || '').trim()) return;
  if (JSON.stringify(ex) !== JSON.stringify(S.engDraft)) { Object.assign(ex, clone(S.engDraft)); _carCache.clear(); }
}
function ebegin() { EMODE = 'edit'; fixEngineDraft(); EORIG = clone(S.engDraft); EHIST = []; EFUT = []; if (typeof REVSEL !== 'undefined') REVSEL.engine = 'draft'; }
function epush(label, snap) { EHIST.push({ snap: snap || clone(S.engDraft), label }); if (EHIST.length > 40) EHIST.shift(); EFUT = []; }
function engineEnter(prev) { if (EKEEP) { EKEEP = false; return; } if (prev !== 'engine') EMODE = 'pick'; }
const ELABEL = { trans: 'Getriebe-Art', cam: 'Nockenwelle', fuel: 'Kraftstoff', evmode: 'Leistungsmodus', type: 'Motortyp', hyb: 'E-Motor', motors: 'E-Motoren', evrev: 'Motor-Drehzahl', ind: 'Aufladung', mat: 'Material', exh: 'Auspuff', nos: 'NOS', ratio: 'Übersetzung', disp: 'Hubraum', gears: 'Gänge', mode: 'Antrieb', name: 'Name' };
/** Antriebsart wählen: Verbrenner / Hybrid (Verbrenner bleibt, E-Motor kommt dazu) / Elektro */
ACTIONS.emode = d => {
  const e = S.engDraft, m = d.v, setType = t => { e.type = t; const T = ENGINE_TYPES[t]; e.disp = t === 'ev' ? 70 : Math.round((T.dmin + (T.dmax - T.dmin) * 0.4) * 10) / 10; };
  if (engMode(e) === m) return;
  epush(ELABEL.mode);
  if (m === 'ev') setType('ev');
  else {
    if (e.type === 'ev' || e.type === 'hybrid') setType('i4');
    e.hyb = m === 'hyb' ? (e.hyb && e.hyb !== 'none' ? e.hyb : 'full') : 'none';
  }
  fixEngineDraft(); eSync(); rerender();
};
ACTIONS.eset = d => {
  const v = conv(d.v, d.t);
  if (String(S.engDraft[d.k]) === String(v)) return;
  epush(ELABEL[d.k] || d.k);
  S.engDraft[d.k] = v;
  if (d.k === 'type') { const T = ENGINE_TYPES[v]; S.engDraft.disp = v === 'ev' ? 70 : Math.round((T.dmin + (T.dmax - T.dmin) * 0.4) * 10) / 10; }
  fixEngineDraft(); eSync(); rerender();
};
INPUTS.ename = (el, type) => { if (type === 'change') epush(ELABEL.name); S.engDraft.name = el.value.slice(0, 24); eSync(); };
INPUTS.erange = (el, type) => {
  if (!el._snap) el._snap = clone(S.engDraft);
  S.engDraft[el.dataset.k] = +el.value;
  const l = $('#lbl-e' + el.dataset.k); if (l) l.textContent = engRangeLabel(el.dataset.k, +el.value);
  if (type === 'change') { epush(ELABEL[el.dataset.k] || el.dataset.k, el._snap); el._snap = null; fixEngineDraft(); eSync(); rerender(); } else updateEngineLive();
};
function engRangeLabel(k, v) {
  if (k === 'disp') return S.engDraft.type === 'ev' ? v + ' kWh Batterie' : (+v).toFixed(1) + ' Liter';
  if (k === 'gears') return v + ' Gänge';
  return v;
}
function updateEngineLive() { const b = $('#estats'); if (b) b.innerHTML = engineStatsHTML(computeEngine(S.engDraft)); drawEngineCurve(); }
ACTIONS.esave = d => { const e = saveEngineFromDraft(d.v === 'new'); if (e) { ebegin(); rerender(); } };
ACTIONS.eload = d => { const e = S.engines.find(x => x.id === d.v); if (e) { S.engDraft = clone(e); ebegin(); rerender(); $('#content').scrollTop = 0; } };
ACTIONS.ecopy = d => { const e = S.engines.find(x => x.id === d.v); if (!e) return; S.engDraft = clone(e); S.engDraft.id = null; S.engDraft.name = String(e.name).slice(0, 21) + ' II'; ebegin(); rerender(); $('#content').scrollTop = 0; };
ACTIONS.edel = d => confirmBox('Motor wirklich löschen?', () => { deleteEngine(d.v); rerender(); });
ACTIONS.epick = () => { EMODE = 'pick'; rerender(); $('#content').scrollTop = 0; };
ACTIONS.eundo = () => { const h = EHIST.pop(); if (!h) return; EFUT.push({ snap: clone(S.engDraft), label: h.label }); const id = S.engDraft.id; S.engDraft = h.snap; S.engDraft.id = id; fixEngineDraft(); eSync(); rerender(); };
ACTIONS.eredo = () => { const h = EFUT.pop(); if (!h) return; EHIST.push({ snap: clone(S.engDraft), label: h.label }); const id = S.engDraft.id; S.engDraft = h.snap; S.engDraft.id = id; fixEngineDraft(); eSync(); rerender(); };
ACTIONS.erevert = () => { if (!EORIG) return; epush('Alles zurück'); const id = S.engDraft.id; S.engDraft = clone(EORIG); S.engDraft.id = id; fixEngineDraft(); eSync(); rerender(); };
/** Motor ins gerade bearbeitete Auto einbauen (oder in den Auto-Designer wechseln) */
ACTIONS.euse = d => {
  const id = d && d.v ? d.v : S.engDraft.id;
  if (!id || !S.engines.find(e => e.id === id)) { toast('Speichere den Motor zuerst.', 'bad'); return; }
  const snap = clone(S.draft), c0 = computeCar(S.draft);
  S.draft.engineId = id; if (typeof DLAST !== 'undefined') { DLAST = { k: 'engineId', v: id, snap, c0 }; if (typeof GHIST !== 'undefined') ghPush(DLAST); }
  if (typeof draftSync === 'function') draftSync();
  toast(`${ico('engine')} Motor eingebaut in „${esc(S.draft.name)}“.`, 'good'); GKEEP = true; setTab('design');
};
ACTIONS.enew = () => { S.engDraft = defaultEngine(); S.engDraft.name = 'Neuer Motor'; ebegin(); rerender(); $('#content').scrollTop = 0; };
/** Aus dem Auto-Designer: direkt den Motor dieses Autos bearbeiten */
ACTIONS.ecar = () => { const e = getEngine(S.draft.engineId); if (e) { S.engDraft = clone(e); ebegin(); } EKEEP = true; setTab('engine'); };

// Vorschaubild eines Motors (Motorraum), wird nach dem Anzeigen nach und nach gezeichnet
const _engThumb = new Map(), _engJobs = new Map(); let _engN = 0, _engT = 0;
function engThumbLazy(e) {
  const key = JSON.stringify(e) + (S.draft && S.draft.color);
  const hit = _engThumb.get(key); if (hit) return `src="${hit}"`;
  const id = 'ez' + (++_engN); _engJobs.set(id, [e, key]);
  if (!_engT) _engT = setTimeout(engThumbRun, 40);
  return `src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-ez="${id}"`;
}
function engThumbRun() {
  _engT = 0; const t0 = performance.now();
  for (const [id, [e, key]] of _engJobs) {
    _engJobs.delete(id);
    let url = _engThumb.get(key);
    if (!url) { try { const cv = document.createElement('canvas'); cv.width = 192; cv.height = 108; drawEngineBay(hdCtx(cv), e, (S.draft && S.draft.color) || '#41a6f6', 0); url = cv.toDataURL(); } catch (er) { url = ''; } _engThumb.set(key, url); if (_engThumb.size > 60) _engThumb.delete(_engThumb.keys().next().value); }
    document.querySelectorAll(`img[data-ez="${id}"]`).forEach(im => { if (url) im.src = url; im.removeAttribute('data-ez'); });
    if (performance.now() - t0 > 30) break;
  }
  if (_engJobs.size) _engT = setTimeout(engThumbRun, 16);
}
function enginePickHTML() {
  const carOn = typeof GMODE !== 'undefined' && GMODE === 'edit' && S.draft;
  const card = x => {
    const cc = computeEngine(x), used = S.models.filter(m => m.engineId === x.id), known = dynoKnown(cc.key);
    const inCar = carOn && S.draft.engineId === x.id;
    return `<div class="gcard ${inCar ? 'gin' : ''}">
      <button class="gimg" data-act="eload" data-v="${x.id}" title="Bearbeiten"><img ${engThumbLazy(x)} alt=""></button>
      <div class="gname">${esc(x.name)} ${inCar ? `<span class="tag">im Auto</span>` : ''}</div>
      <div class="gsub">${engMode(x) === 'ev' ? 'Elektro' : ENGINE_TYPES[x.type].name + (engMode(x) === 'hyb' ? ' + E-Motor' : '')}${x.ind && x.ind !== 'none' && INDUCTIONS[x.ind] ? ' · ' + INDUCTIONS[x.ind].name : ''}</div>
      <div class="gsub">${known ? `<b class="good">${cc.ps} PS</b> · ${cc.nm} Nm` : `<span class="warn">??? PS</span> – noch nicht auf dem Prüfstand`}</div>
      <div class="gsub">${used.length ? `Steckt in: ${used.slice(0, 2).map(m => esc(m.name)).join(', ')}${used.length > 2 ? ` +${used.length - 2}` : ''}` : 'In keinem Modell'}</div>
      <div class="gbtns"><button class="btn green" data-act="eload" data-v="${x.id}">${ico('wrench')} Bearbeiten</button>
        ${carOn && !inCar ? `<button class="btn sm yellow" data-act="euse" data-v="${x.id}" title="In das Auto einbauen, das du gerade in der Garage bearbeitest">In „${esc(String(S.draft.name).slice(0, 12))}“</button>` : ''}
        ${known ? '' : `<button class="btn sm yellow" data-act="dynoRun" data-v="${x.id}">${ico('dyno')} Dyno</button>`}
        <button class="btn sm gray" data-act="ecopy" data-v="${x.id}" title="Neuer Motor mit diesem als Vorlage">Vorlage</button>
        ${used.length ? '' : `<button class="btn sm red" data-act="edel" data-v="${x.id}" title="Löschen">X</button>`}</div>
    </div>`;
  };
  return `<h2 class="title">${ico('engine', 'big')} Motoren – welcher Motor?</h2>
    <div class="hint" style="margin:0 4px 10px">Tippe einen Motor an, um ihn zu bearbeiten. Änderungen gelten sofort für alle Autos mit diesem Motor.${carOn ? ` Mit „In …“ baust du ihn in <b>${esc(S.draft.name)}</b> ein.` : ''}</div>
    <div class="gpick">
      <div class="gcard gnew"><button class="gimg gplus" data-act="enew">+</button>
        <div class="gname">Neuer Motor</div><div class="gsub">Von Grund auf neu bauen – kostenlos, bringt XP.</div>
        <div class="gbtns"><button class="btn yellow" data-act="enew">${ico('engine')} Neu bauen</button></div></div>
      ${S.engines.slice().reverse().map(card).join('')}
    </div>
    <div style="margin-top:14px">${cratePanelHTML()}</div>`;
}
function engineHeadHTML() {
  const ex = engEditing(), used = ex ? S.models.filter(m => m.engineId === ex.id) : [];
  const changed = EORIG && JSON.stringify(EORIG) !== JSON.stringify(S.engDraft);
  const carOn = typeof GMODE !== 'undefined' && GMODE === 'edit' && S.draft;
  return `<div class="panel ghead">
    <div class="flex"><button class="btn gray sm" data-act="epick">← Alle Motoren</button>
      <input type="text" maxlength="24" value="${esc(S.engDraft.name)}" data-inp="ename" style="flex:1;min-width:120px" title="Motorname"></div>
    ${ex ? `<div class="gstate good">${ico('check')} Wird automatisch gespeichert${used.length ? ` – gilt sofort für ${used.length === 1 ? '„' + esc(used[0].name) + '“' : used.length + ' Modelle'}` : ''}.</div>`
      : `<div class="gstate warn">${ico('engine')} Neuer Motor – noch nicht gespeichert.</div>`}
    <div class="flex" style="margin-top:6px">
      ${ex ? '' : `<button class="btn green big" data-act="esave" data-v="new">${ico('check')} Motor speichern</button>`}
      ${undoBtnsHTML('e', EHIST, EFUT)}
      ${ex && changed ? `<button class="btn sm gray" data-act="erevert" title="Zurück zum Stand beim Öffnen">Alles zurück</button>` : ''}
      ${ex ? `<button class="btn sm gray" data-act="esave" data-v="new">Als neuen Motor</button>` : ''}
      ${ex && carOn && S.draft.engineId !== ex.id ? `<button class="btn sm yellow" data-act="euse">In „${esc(String(S.draft.name).slice(0, 14))}“ einbauen</button>` : ''}
    </div>
  </div>`;
}
/** Rückgängig/Wiederholen-Knöpfe (p = 'g' Garage, 'e' Motor) */
function undoBtnsHTML(p, hist, fut) {
  const last = hist[hist.length - 1], next = fut[fut.length - 1];
  return `<button class="btn sm gray" data-act="${p}undo" ${hist.length ? `title="Zurücknehmen: ${esc(last.label || '')}"` : 'disabled title="Noch nichts geändert"'}>↶ Rückgängig${hist.length > 1 ? ` (${hist.length})` : ''}</button>
    <button class="btn sm gray" data-act="${p}redo" ${fut.length ? `title="Wiederholen: ${esc(next.label || '')}"` : 'disabled title="Nichts zum Wiederholen"'}>↷</button>`;
}

function engineStatsHTML(c) {
  const row = (l, v, max, txt, col) => `<div class="stat"><span>${l}</span>${barHTML(v, max, col)}<span>${txt}</span></div>`;
  const known = dynoKnown(c.key);
  return `${known ? row('Leistung', c.ps, 2400, c.ps + ' PS' + (c.psE ? ` <small style="color:var(--sky)">(${c.ps - c.psE} + ${c.psE} E)</small>` : ''), 'var(--orange)') : row('Leistung', 0, 1, '??? PS', 'var(--orange)')}
    ${known ? row('Drehmoment', c.nm, 2600, c.nm + ' Nm', 'var(--orange)') : row('Drehmoment', 0, 1, '??? Nm', 'var(--orange)')}
    ${known ? '' : `<div class="card" style="box-shadow:0 0 0 3px var(--line),inset 0 0 0 2px var(--orange)"><div class="flex"><span>Leistung unbekannt – ab auf den Prüfstand!</span><span class="sp"></span><button class="btn yellow" data-act="dynoRun" data-v="draft">${ico('dyno')} Dyno (${fmtMoney(dynoCost(c))})</button></div></div>`}
    ${row('Drehzahlgrenze', c.red, 32000, fmtNum(c.red) + ' U/min', 'var(--yellow)')}
    ${row('Gewicht', 700 - c.weight, 650, c.weight + ' kg', 'var(--sky)')}
    ${row('Verbrauch', 25 - c.cons, 22, c.cons.toFixed(1) + (c.isEV ? ' kWh' : ' l') + '/100*', 'var(--lime)')}
    ${row('Zuverlässigk.', c.rel, 100, c.rel, 'var(--lime)')}
    <div class="stat"><span>Getriebe</span><span>${c.isEV ? '1-Gang (E-Antrieb)' : c.gears + ' Gänge'}</span><span>Achse ${c.final}</span></div>
    <div class="stat"><span>Schaltzeit</span><span></span><span>${c.shiftTime.toFixed(2)} s</span></div>
    ${c.nos ? `<div class="stat"><span>NOS</span><span>+${Math.round(c.nos.mul * 100)} % für ${c.nos.dur} s</span><span></span></div>` : ''}
    <div class="stat"><span>Kosten</span><span></span><span class="bad">${fmtMoney(c.cost)}</span></div>
    <div class="hint">* Verbrauch bei 1300 kg – im Auto hängt er vom Gewicht ab.</div>`;
}
function drawEngineCurve() {
  const cv = $('#curvecv'); if (!cv) return;
  const ctx = hdCtx(cv), W = cv._lw, H = cv._lh, c = computeEngine(S.engDraft);
  ctx.fillStyle = '#0d0f1a'; ctx.fillRect(0, 0, W, H);
  if (!dynoKnown(c.key)) { cxText(ctx, '? ? ?', W / 2, H / 2 - 8, '#566c86', 3, 'c'); cxText(ctx, 'LEISTUNGSKURVE NACH DEM DYNO', W / 2, H - 10, '#566c86', 1, 'c'); return; }
  for (let x = 0; x < W; x += 16) { ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x, 0, 1, H); }
  let maxP = 0; for (let x = 0; x < W; x++) { const rpm = (x + 1) / W * c.red; maxP = Math.max(maxP, c.torque(rpm) * rpm); }
  for (let x = 0; x < W; x++) {
    const rpm = (x + 1) / W * c.red;
    const tq = c.torque(rpm) / c.nm, p = c.torque(rpm) * rpm / maxP;
    ctx.fillStyle = '#ef7d57'; ctx.fillRect(x, Math.round(H - 6 - tq * (H - 14)), 1, 2);
    ctx.fillStyle = '#ffcd75'; ctx.fillRect(x, Math.round(H - 6 - p * (H - 14)), 1, 2);
  }
  ctx.fillStyle = '#b13e53'; ctx.fillRect(Math.round(W * 0.86), 0, Math.round(W * 0.14), 3);
  cxText(ctx, 'NM', 3, 3, '#ef7d57'); cxText(ctx, 'PS', 16, 3, '#ffcd75');
  cxText(ctx, fmtNum(c.red) + ' U/MIN', W - 3, H - 6, '#94b0c2', 1, 'r');
}
TABS.engine = {
  title: 'Motor-Designer', icon: 'engine',
  render(el) {
    if (EMODE === 'pick') { el.innerHTML = enginePickHTML(); return; }
    fixEngineDraft(); eSync();
    const e = S.engDraft, T = ENGINE_TYPES[e.type], c = computeEngine(e), isEV = e.type === 'ev';
    const mg = maxGears();
    el.innerHTML = `
    <div class="row gdes">
      <div class="col gl">
        <div class="panel dark gprev"><canvas id="enginecv" width="192" height="108" class="cv"></canvas>
          <div class="gchg">${EHIST.length ? `<span class="gcl">Zuletzt: <b>${esc(EHIST[EHIST.length - 1].label)}</b></span>` : '<span class="muted">Tippe rechts auf Teile – der Motor ändert sich sofort.</span>'}</div></div>
        ${engineHeadHTML()}
        ${revPanelHTML('engine')}
        <div class="panel"><h3>${ico('market')}Motorwerte</h3><div id="estats">${engineStatsHTML(c)}</div>
          <div class="lbl">Leistungskurve</div><canvas id="curvecv" width="192" height="56" class="cv"></canvas></div>
      </div>
      <div class="col gr">
        <div class="panel"><h3>${ico('engine')}Motortyp</h3>
          <div class="lbl">Antrieb</div>${optBtns('emode', 'mode', [['ice', 'Verbrenner'], ['hyb', 'Hybrid', 'eng_hybrid'], ['ev', 'Elektro', 'eng_ev']], engMode(e))}
          ${isEV ? '' : `<div class="lbl">${engMode(e) === 'hyb' ? 'Welcher Verbrenner steckt im Hybrid?' : 'Motor'}</div>${optBtns('eset', 'type', Object.entries(ENGINE_TYPES).filter(([k]) => k !== 'ev' && (k !== 'hybrid' || e.type === 'hybrid')).map(([k, t]) => [k, t.name, t.tech]), e.type)}`}
          ${engMode(e) === 'hyb' && e.type !== 'hybrid' ? `<div class="lbl">E-Motor dazu</div>${optBtns('eset', 'hyb', Object.entries(HYBRID_KITS).filter(([k]) => k !== 'none').map(([k, t]) => [k, `${t.name} +${Math.round(t.kw * 1.36)} PS`, t.tech]), e.hyb)}
            <div class="hint">Der E-Motor hilft dem Verbrenner: volle Kraft ab Standgas, kein Turboloch für den E-Anteil${(HYBRID_KITS[e.hyb] || {}).awd ? ' · <b>E-Allrad</b> (E-Achse vorne)' : ' · ohne E-Allrad'}.</div>` : ''}
          <div class="lbl">${isEV ? 'Batterie' : 'Hubraum'}: <span id="lbl-edisp">${engRangeLabel('disp', e.disp)}</span></div>
          <input type="range" min="${T.dmin}" max="${isEV ? evMaxKw() : T.dmax}" step="${isEV ? 5 : 0.1}" value="${e.disp}" data-inp="erange" data-k="disp">
          ${isEV && evMaxKw() < 300 ? `<div class="hint">${ico('lock')} Mehr Leistung pro Motor: ${techLabel(evMaxKw() < 200 ? 'eng_ev800' : 'eng_evsolid')}</div>` : ''}
          ${isEV ? `<div class="lbl">E-Motoren</div>${optBtns('eset', 'motors', [1, 2, 3, 4, 5, 6].map(n => [n, n + ' Motor' + (n > 1 ? 'en' : ''), n > 4 ? 'eng_evmulti2' : n > 2 ? 'eng_evmulti' : null]), e.motors, 'n')}
            <div class="lbl">Motor-Drehzahl (mehr = höhere Endgeschwindigkeit)</div>${optBtns('eset', 'evrev', Object.entries(EV_REV).map(([k, t]) => [k, t.name, t.tech]), e.evrev || 'std')}
            ${typeof EV_MODES !== 'undefined' ? `<div class="lbl">Leistungsmodus</div>${optBtns('eset', 'evmode', Object.entries(EV_MODES).map(([k, t]) => [k, t.name, t.tech]), e.evmode || 'normal')}` : ''}` : ''}
        </div>
        ${isEV ? '' : `<div class="panel"><h3>${ico('fire')}Aufladung & Material</h3>
          <div class="lbl">Aufladung</div>${optBtns('eset', 'ind', Object.entries(INDUCTIONS).map(([k, t]) => [k, t.name, t.tech]), e.ind)}
          <div class="lbl">Material</div>${optBtns('eset', 'mat', Object.entries(MATERIALS).map(([k, t]) => [k, t.name, t.tech]), e.mat)}
          <div class="lbl">Auspuff</div>${optBtns('eset', 'exh', Object.entries(EXHAUSTS).map(([k, t]) => [k, t.name, t.tech]), e.exh)}
          <div class="lbl">NOS-System</div>${optBtns('eset', 'nos', Object.entries(NOS_TYPES).map(([k, t]) => [k, t.name, t.tech]), e.nos)}
          ${typeof CAMS !== 'undefined' ? `<div class="lbl">Nockenwelle</div>${optBtns('eset', 'cam', Object.entries(CAMS).map(([k, t]) => [k, t.name, t.tech]), e.cam || 'stock')}
          <div class="lbl">Kraftstoff</div>${optBtns('eset', 'fuel', Object.entries(FUELS).map(([k, t]) => [k, t.name + (t.tb > 1 ? ` (+${Math.round((((e.ind && e.ind !== 'none') ? t.tb : t.na) - 1) * 100)} %)` : ''), t.tech]), e.fuel || 'std')}
          <div class="hint">Nocke & Kraftstoff: mehr Leistung, aber weniger Zuverlässigkeit und mehr Verbrauch. Turbo/Kompressor profitieren stärker von E85 und Methanol.</div>` : ''}
        </div>`}

        ${isEV ? `<div class="panel"><h3>${ico('wrench')}Material</h3>${optBtns('eset', 'mat', Object.entries(MATERIALS).map(([k, t]) => [k, t.name, t.tech]), e.mat)}<div class="hint">Beim E-Antrieb beeinflusst das Material nur Kosten und Look.</div></div>` : ''}
        <div class="panel"><h3>${ico('wrench')}Getriebe</h3>
          ${isEV ? `<div class="hint">E-Autos haben 1 Gang. Die Endgeschwindigkeit hängt von <b>Übersetzung</b> und <b>Motor-Drehzahl</b> ab: Kurz = ca. ${Math.round(20000 * Math.PI / 30 * 0.32 / RATIOS.short.ev * 3.6 * ((EV_REV[e.evrev] || EV_REV.std).red / 20000))} km/h Grenze, Lang = ${Math.round(20000 * Math.PI / 30 * 0.32 / RATIOS.long.ev * 3.6 * ((EV_REV[e.evrev] || EV_REV.std).red / 20000))}, Extra lang = ${Math.round(20000 * Math.PI / 30 * 0.32 / RATIOS.xlong.ev * 3.6 * ((EV_REV[e.evrev] || EV_REV.std).red / 20000))} km/h.</div>` : `
          <div class="lbl">Gangzahl: <span id="lbl-egears">${engRangeLabel('gears', e.gears)}</span></div>
          <input type="range" min="4" max="${mg}" step="1" value="${e.gears}" data-inp="erange" data-k="gears">
          ${mg < 10 ? `<div class="hint">${ico('lock')} Mehr Gänge: ${techLabel(mg < 6 ? 'tun_gear6' : mg < 8 ? 'tun_gear8' : 'tun_gear10')}</div>` : ''}`}
          ${isEV || typeof TRANS === 'undefined' ? '' : `<div class="lbl">Getriebe-Art</div>${optBtns('eset', 'trans', Object.entries(TRANS).map(([k, t]) => [k, t.name, t.tech]), e.trans || 'manual')}
          <div class="hint">Automatik schaltet im Rennen selbst und startet mit Bremse + Gas statt Kupplung – bequem, aber jede Schaltung dauert länger und es gibt keinen Perfekt-Bonus.</div>`}
          <div class="lbl">Übersetzung</div>${optBtns('eset', 'ratio', Object.entries(RATIOS).map(([k, r]) => [k, r.name]), e.ratio)}
          <div class="hint">Kurz = schnellere Beschleunigung, Lang = höhere Endgeschwindigkeit.</div>
        </div>
      </div>
    </div>`;
    drawEngineCurve();
  },
  tick(dt, t) { const cv = $('#enginecv'); if (cv && every('engine', REV.on ? 40 : 24)) drawEngineBay(hdCtx(cv), revSource('engine') || S.engDraft, revShownDesign('engine').color, t); }
};
