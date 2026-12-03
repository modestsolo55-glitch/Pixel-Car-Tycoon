/* =============================================================================
   Teil 9r: Großaufträge von Firmenkunden
   Alle 25–45 Tage fragt ein Kunde an (Taxi-Firma, Polizei, Autovermietung,
   Fahrschule, Filmstudio, Scheich …) – mit Anforderungen, Stückzahl,
   Festpreis pro Auto und Liefertermin. Du wählst ein passendes Modell; die
   Fabrik liefert fertige Autos zuerst an den Auftrag. Pünktlich = Geld + Ruf,
   zu spät = Strafe. Pro Zeit höchstens ein laufender Auftrag.
   ============================================================================= */
const ORDER_CLIENTS = [
  { id: 'taxi', name: 'Blitz-Taxi AG', icon: 'car', cls: ['family', 'small'], n: [10, 24], pay: 0.95, lvl: 3,
    req: [['cons', 'max', 8.5, 6.5], ['rel', 'min', 70, 82], ['comfort', 'min', 45, 60]], text: 'Wir erneuern unsere Taxi-Flotte. Sparsam und zuverlässig muss es sein.' },
  { id: 'police', name: 'Stadtpolizei', icon: 'fire', cls: ['family', 'sport', 'suv'], n: [6, 14], pay: 1.15, lvl: 8,
    req: [['t100', 'max', 8, 5.5], ['safety', 'min', 60, 75], ['rel', 'min', 68, 80]], text: 'Für die Autobahnpolizei: schnell, sicher und robust.' },
  { id: 'rent', name: 'Rollmobil Vermietung', icon: 'list', cls: ['small', 'family', 'suv'], n: [16, 36], pay: 0.88, lvl: 5,
    req: [['rel', 'min', 74, 86], ['comfort', 'min', 50, 65]], text: 'Viele Autos, wenig Werkstatt: Zuverlässigkeit vor allem.' },
  { id: 'school', name: 'Fahrschule Kupplung', icon: 'check', cls: ['small'], n: [6, 12], pay: 1.0, lvl: 2,
    req: [['safety', 'min', 55, 70], ['cons', 'max', 7, 5.5]], text: 'Sicher und sparsam für unsere Fahrschüler.' },
  { id: 'film', name: 'Pixel Pictures Filmstudio', icon: 'star', cls: ['sport', 'super', 'family', 'suv'], n: [3, 6], pay: 1.6, lvl: 10,
    req: [['style', 'min', 72, 88]], text: 'Für unseren nächsten Actionfilm brauchen wir richtige Hingucker.' },
  { id: 'sheikh', name: 'Scheich Al-Turbo', icon: 'gem', cls: ['super', 'hyper'], n: [1, 2], pay: 1.8, lvl: 18,
    req: [['top', 'min', 330, 420], ['style', 'min', 75, 90]], text: 'Ich möchte das Schnellste, was du bauen kannst. Geld spielt keine Rolle.' },
  { id: 'rally', name: 'Schotter-Rallye-Team', icon: 'race', cls: ['small', 'family'], n: [3, 6], pay: 1.4, lvl: 12,
    req: [['t100', 'max', 6.5, 4.5], ['rel', 'min', 70, 80]], text: 'Rallye-Saison steht an: schnelle, robuste Kompaktwagen gesucht.' }
];
const ORDER_REQ = { cons: ['Verbrauch', ' l/100 km', 1], rel: ['Zuverlässigkeit', '', 0], comfort: ['Komfort', '', 0], safety: ['Sicherheit', '', 0], style: ['Stil', '', 0], t100: ['0–100 km/h', ' s', 1], top: ['Spitze', ' km/h', 0] };
const CLASS_REF_PRICE = { small: 14000, family: 24000, suv: 32000, sport: 60000, super: 220000, hyper: 1500000 };
const ordersSt = () => (S.orders = S.orders || { next: 30, offer: null, active: null, done: 0, failed: 0 });
const reqVal = (car, k) => (k === 'cons' ? car.cons : car[k]);
function reqOK(car, r) { const v = reqVal(car, r.k); return r.op === 'max' ? v <= r.v : v >= r.v; }
function orderFits(O, m) { const c = carOf(m); return O.cls.includes(c.cls) && O.req.every(r => reqOK(c, r)); }
function makeOffer() {
  const pool = ORDER_CLIENTS.filter(C => S.level >= C.lvl && C.cls.some(k => !CLASSES[k].tech || has(CLASSES[k].tech)));
  if (!pool.length) return null;
  const C = pick(pool), hard = clamp((S.level - C.lvl) / 25, 0, 1);
  const cls = C.cls.filter(k => !CLASSES[k].tech || has(CLASSES[k].tech));
  const n = randi(C.n[0], C.n[1]);
  const req = C.req.map(([k, op, easy, tough]) => { const v = easy + (tough - easy) * hard * rand(0.7, 1.1); return { k, op, v: ORDER_REQ[k][2] ? Math.round(v * 10) / 10 : Math.round(v) }; });
  const ref = Math.max(...cls.map(k => CLASS_REF_PRICE[k]));
  const unit = Math.round(ref * C.pay * (1 + Math.min(30, S.level) * 0.01) * rand(0.95, 1.1) / 100) * 100;
  const days = Math.round(n * 2.2 + 14 + rand(0, 10));
  return { id: 'o' + S.day, client: C.id, name: C.name, icon: C.icon, text: C.text, cls, n, unit, days, req, expires: S.day + 12 };
}
function ordersDay() {
  const O = ordersSt();
  if (O.offer && S.day > O.offer.expires) { O.offer = null; }
  if (!O.offer && !O.active && S.day >= O.next) {
    O.offer = makeOffer(); O.next = S.day + randi(25, 45);
    if (O.offer) toast(`<div>${ico(O.offer.icon, 'big')}</div><div><b>Großauftrag-Anfrage!</b><br>${esc(O.offer.name)}: ${O.offer.n} Autos à ${fmtMoney(O.offer.unit)}. Firma → Verkauf & Werbung.</div>`, 'good', 8000);
  }
  const A = O.active; if (!A) return;
  if (A.got >= A.n) return;
  if (S.day > A.due) {
    const pen = Math.round(A.unit * A.n * 0.15);
    S.money -= pen; finAdd('other', pen); addRep(-5); O.failed++;
    const text = `Auftrag von <b>${esc(A.name)}</b> nicht rechtzeitig geliefert (${A.got}/${A.n}). Vertragsstrafe <b class="bad">-${fmtMoney(pen)}</b>, -5 Ruf. Bereits gelieferte Autos wurden bezahlt.`;
    S.log.unshift({ day: S.day, title: 'Auftrag geplatzt', text }); if (S.log.length > 30) S.log.pop();
    toast(`${ico('fire')} ${text}`, 'bad', 8000); O.active = null;
  }
}
/** vor den Verkäufen: fertige Autos des Auftragsmodells gehen zuerst an den Kunden */
function ordersDeliver() {
  const O = ordersSt(), A = O.active; if (!A || A.got >= A.n) return;
  const m = modelById(A.model); if (!m) { O.active = null; return; }
  const k = Math.min(S.stock[m.id] || 0, A.n - A.got); if (!k) return;
  S.stock[m.id] -= k; A.got += k;
  const pay = k * A.unit; S.money += pay; m.stat.sold += k; m.stat.rev += pay; S.stats.sold += k; finAdd('rev', pay);
  if (A.got >= A.n) {
    const early = A.due - S.day, bonus = early >= 7 ? Math.round(A.unit * A.n * 0.1) : 0;
    S.money += bonus; addRep(early >= 0 ? 4 : 2); addXP(200 + A.n * 15); O.done++; S.stats.orders = (S.stats.orders || 0) + 1;
    const text = `Auftrag erfüllt: ${A.n}× „${esc(m.name)}“ an <b>${esc(A.name)}</b> geliefert. ${bonus ? `Früh geliefert – Bonus <b>+${fmtMoney(bonus)}</b>! ` : ''}+4 Ruf.`;
    S.log.unshift({ day: S.day, title: 'Großauftrag erfüllt', text }); if (S.log.length > 30) S.log.pop();
    toast(`<div>${ico('trophy', 'big')}</div><div><b>Großauftrag erfüllt!</b><br>${text}</div>`, 'good', 7000);
    O.active = null; checkAchievements();
  }
}
let ORDSEL = null;
ACTIONS.orderPick = d => { ORDSEL = d.v; rerender(); };
ACTIONS.orderAccept = () => {
  const O = ordersSt(), F = O.offer, m = ORDSEL && modelById(ORDSEL);
  if (!F || !m) return;
  if (!orderFits(F, m)) { toast('Dieses Modell erfüllt nicht alle Anforderungen.', 'bad'); return; }
  O.active = Object.assign({}, F, { model: m.id, got: 0, due: S.day + F.days }); O.offer = null;
  if (!S.factory.lines.some(l => l.active && l.modelId === m.id)) toast(`Tipp: Stell eine Fabrik-Linie auf den „${esc(m.name)}“ um, sonst wird nichts gebaut!`, 'bad', 7000);
  toast(`${ico('check')} Auftrag angenommen: ${F.n}× „${esc(m.name)}“ bis Tag ${O.active.due}.`, 'good', 5000);
  rerender();
};
ACTIONS.orderDecline = () => { ordersSt().offer = null; toast('Anfrage abgelehnt.'); rerender(); };
function ordersPanelHTML() {
  const O = ordersSt(), F = O.offer, A = O.active;
  const reqTxt = r => `${ORDER_REQ[r.k][0]} ${r.op === 'max' ? '≤' : '≥'} ${r.v}${ORDER_REQ[r.k][1]}`;
  let body = '';
  if (A) {
    const m = modelById(A.model), left = A.due - S.day;
    body = `<div class="card" style="box-shadow:0 0 0 2px var(--yellow)"><div class="flex">${ico(A.icon)}<b>${esc(A.name)}</b><span class="sp"></span><span class="tag ${left < 5 ? 'r' : 'y'}">noch ${left} Tage</span></div>
      <div class="hint" style="margin:2px 0">${A.n}× „${esc(m ? m.name : '?')}“ à ${fmtMoney(A.unit)} · Gesamt ${fmtMoney(A.unit * A.n)}</div>
      <div class="pbar"><i style="width:${A.got / A.n * 100}%"></i><em>${A.got} / ${A.n} geliefert</em></div>
      ${m && !S.factory.lines.some(l => l.active && l.modelId === m.id) ? '<div class="bad" style="margin-top:4px">Keine Fabrik-Linie baut dieses Modell!</div>' : ''}</div>`;
  } else if (F) {
    if (!ORDSEL || !modelById(ORDSEL)) ORDSEL = (S.models.find(m => orderFits(F, m)) || S.models[0] || {}).id;
    const m = ORDSEL && modelById(ORDSEL), c = m && carOf(m);
    const margin = c ? F.unit - c.prodCost : 0;
    body = `<div class="card"><div class="flex">${ico(F.icon, 'big')}<div style="flex:1"><b>${esc(F.name)}</b><div class="hint" style="margin:0;color:var(--text)"><i>„${esc(F.text)}“</i></div></div><span class="tag">gilt noch ${F.expires - S.day} T.</span></div>
      <div class="flex" style="flex-wrap:wrap;margin:4px 0"><span class="tag y">${F.n} Autos</span><span class="tag g">${fmtMoney(F.unit)} pro Auto</span><span class="tag">Lieferung in ${F.days} Tagen</span><span class="tag">Klasse: ${F.cls.map(k => CLASSES[k].name).join(' / ')}</span></div>
      <div class="lbl">Dein Modell</div>${S.models.length ? optBtns('orderPick', 'm', S.models.map(x => [x.id, (orderFits(F, x) ? '✓ ' : '') + esc(x.name)]), ORDSEL) : '<div class="muted">Kein Modell vorhanden.</div>'}
      ${c ? `<div style="margin:4px 0">${[`<div class="${F.cls.includes(c.cls) ? 'good' : 'bad'}">${F.cls.includes(c.cls) ? '✓' : '✗'} Klasse ${CLASSES[c.cls].name}</div>`].concat(F.req.map(r => `<div class="${reqOK(c, r) ? 'good' : 'bad'}">${reqOK(c, r) ? '✓' : '✗'} ${reqTxt(r)} <span class="muted">(dein Auto: ${ORDER_REQ[r.k][2] ? reqVal(c, r.k).toFixed(1) : Math.round(reqVal(c, r.k))}${ORDER_REQ[r.k][1]})</span></div>`)).join('')}</div>
        <div class="hint">Gewinn pro Auto: <b class="${margin > 0 ? 'good' : 'bad'}">${fmtMoney(margin)}</b> · gesamt ca. <b class="${margin > 0 ? 'good' : 'bad'}">${fmtMoney(margin * F.n)}</b> (Bonus +10 %, wenn 7 Tage früher fertig)</div>` : ''}
      <div class="flex"><button class="btn gray" data-act="orderDecline">Ablehnen</button><span class="sp"></span><button class="btn ${m && orderFits(F, m) ? 'green' : 'lock'}" data-act="orderAccept" data-why="Modell erfüllt nicht alle Anforderungen">Auftrag annehmen</button></div></div>`;
  } else body = `<div class="muted">Gerade keine Anfrage. Die nächste kommt in etwa ${Math.max(1, O.next - S.day)} Tagen.</div>`;
  return `<div class="panel"><h3>${ico('box')}Großaufträge</h3>${body}
    <div class="hint">Firmenkunden bestellen viele Autos auf einmal zum Festpreis. Erfüllt: ${O.done} · geplatzt: ${O.failed}. Zu spät = 15 % Vertragsstrafe und -5 Ruf.</div></div>`;
}
