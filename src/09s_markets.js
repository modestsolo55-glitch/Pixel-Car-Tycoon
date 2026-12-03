/* =============================================================================
   Teil 9s: Weltmärkte und Börse
   WELTMÄRKTE: Händlernetz in Japan, USA, Schweiz und Dubai eröffnen. Jeder
   Markt mag andere Autos (Passung 0–100 %) und bringt dafür zusätzliche Käufer;
   dafür kosten Eröffnung und monatlicher Unterhalt.
   BÖRSE: ab Level 18 und genug Firmenwert an die Börse gehen (30 % Aktien
   verkaufen = viel Geld). Der Kurs folgt Gewinn, Ruf, Bewertungen, Messen,
   Rückrufen; jedes Quartal wollen die Aktionäre Wachstum sehen. Später kann
   man Aktien zurückkaufen.
   ============================================================================= */
const MARKETS = {
  jp: { name: 'Japan',   flag: '🇯🇵', lvl: 8,  open: 60000,  month: 3000,  size: 0.22, likes: 'kleine, sparsame, stilvolle Autos',
    fit: c => ({ small: 1, family: 0.8, suv: 0.4, sport: 0.9, super: 0.5, hyper: 0.4 }[c.cls]) * (0.6 + clamp((9 - c.cons) / 6, 0, 0.6)) * (0.8 + c.style / 250) },
  us: { name: 'USA',     flag: '🇺🇸', lvl: 12, open: 180000, month: 8000,  size: 0.26, likes: 'grosse SUVs, PS und Komfort',
    fit: c => ({ small: 0.3, family: 0.7, suv: 1.1, sport: 1, super: 0.8, hyper: 0.6 }[c.cls]) * (0.7 + clamp(c.ps / 600, 0, 0.6)) * (0.8 + c.comfort / 250) },
  ch: { name: 'Schweiz', flag: '🇨🇭', lvl: 16, open: 320000, month: 12000, size: 0.18, likes: 'Allrad, Sicherheit, Qualität',
    fit: c => ({ small: 0.7, family: 0.9, suv: 1.1, sport: 0.8, super: 0.8, hyper: 0.7 }[c.cls]) * (c.drive === 'AWD' ? 1.25 : 0.8) * (0.6 + (c.safety + c.rel) / 400) },
  ae: { name: 'Dubai',   flag: '🇦🇪', lvl: 22, open: 900000, month: 30000, size: 0.24, likes: 'Supersportwagen und Hypercars, Stil und Luxus',
    fit: c => ({ small: 0.1, family: 0.2, suv: 0.7, sport: 0.8, super: 1.2, hyper: 1.4 }[c.cls]) * (0.7 + c.style / 200) }
};
const mkSt = () => (S.markets = S.markets || {});
const marketFit = (k, car) => clamp(MARKETS[k].fit(car), 0, 1.5);
/** Zusatz-Nachfrage aus allen eröffneten Märkten */
function marketMul(m) {
  const M = mkSt(); let add = 0;
  for (const k in MARKETS) if (M[k]) add += MARKETS[k].size * marketFit(k, carOf(m));
  return 1 + add;
}
ACTIONS.mkOpen = d => {
  const K = MARKETS[d.v]; if (!K || mkSt()[d.v]) return;
  if (S.level < K.lvl) { toast(`Ab Level ${K.lvl}.`, 'bad'); return; }
  if (S.money < K.open) { toast('Zu wenig Geld für das Händlernetz.', 'bad'); return; }
  confirmBox(`Händlernetz in <b>${K.name}</b> eröffnen? Kostet <b>${fmtMoney(K.open)}</b> und danach <b>${fmtMoney(K.month)}</b> pro Monat.`, () => {
    S.money -= K.open; finAdd('inv', K.open); mkSt()[d.v] = { since: S.day };
    addRep(2); addXP(300); toast(`${K.flag} Händlernetz in <b>${K.name}</b> eröffnet!`, 'good', 5000); checkAchievements(); rerender();
  }, 'Eröffnen');
};
ACTIONS.mkClose = d => { const K = MARKETS[d.v]; if (!K || !mkSt()[d.v]) return; confirmBox(`Händlernetz in ${K.name} schliessen? Die Eröffnungskosten sind dann verloren.`, () => { delete mkSt()[d.v]; rerender(); }, 'Schliessen'); };
const marketsMonthly = () => Object.keys(mkSt()).reduce((a, k) => a + (MARKETS[k] ? MARKETS[k].month : 0), 0);
TABS.markets = {
  title: 'Weltmärkte', icon: 'market',
  render(el) {
    const M = mkSt();
    el.innerHTML = `<h2 class="title">${ico('market', 'big')} Weltmärkte</h2>
    <div class="hint" style="margin:0 4px 8px;color:var(--text)">Verkaufe auch im Ausland: Jeder Markt bringt zusätzliche Käufer – aber nur für Autos, die dort gefallen. Die Prozente zeigen, wie gut deine Modelle passen.</div>
    <div class="cards">${Object.entries(MARKETS).map(([k, K]) => { const open = !!M[k], lock = S.level < K.lvl;
      return `<div class="card ${lock ? 'locked' : ''}" ${open ? 'style="box-shadow:0 0 0 3px var(--lime)"' : ''}><div class="flex"><span style="font-size:22px">${K.flag}</span><b style="font-size:17px">${K.name}</b><span class="sp"></span>${open ? '<span class="tag g">GEÖFFNET</span>' : lock ? `<span class="tag r">AB LEVEL ${K.lvl}</span>` : ''}</div>
        <div class="hint" style="margin:2px 0">Mag: ${K.likes} · Marktgrösse bis +${Math.round(K.size * 150)} % Käufer</div>
        ${S.models.map(m => { const f = marketFit(k, carOf(m)); return `<div class="flex" style="gap:6px;font-size:12px"><span style="flex:1">${esc(m.name)}</span><div class="bar" style="width:80px;display:inline-block"><i style="width:${Math.min(100, f / 1.5 * 100)}%;background:${f > 0.9 ? 'var(--lime)' : f > 0.5 ? 'var(--yellow)' : '#ff7b8a'}"></i></div><span>${Math.round(f / 1.5 * 100)} %</span><span class="muted">+${Math.round(K.size * f * 100)} %</span></div>`; }).join('')}
        <div class="flex" style="margin-top:6px"><span class="tag">Eröffnung ${fmtMoney(K.open)}</span><span class="tag r">${fmtMoney(K.month)}/Monat</span><span class="sp"></span>
          ${open ? `<button class="btn sm gray" data-act="mkClose" data-v="${k}">Schliessen</button>` : `<button class="btn ${lock ? 'lock' : 'green'}" data-act="mkOpen" data-v="${k}" data-why="Ab Level ${K.lvl}">Eröffnen</button>`}</div></div>`; }).join('')}</div>
    <div class="hint">Monatliche Kosten aller Märkte: <b>${fmtMoney(marketsMonthly())}</b> (werden mit den Monatskosten abgebucht).</div>`;
  }
};

// ---------- Börse ----------
const stockSt = () => S.stock2 || null;
/** Firmenwert: Gewinn der letzten 90 Tage hochgerechnet × KGV (Ruf, Bewertungen) + Fabrik + Geld */
function companyValue() {
  const days = (S.fin && S.fin.days || []).slice(-90);
  const profit90 = days.reduce((a, d) => a + (d.rev || 0) - (d.prod || 0) - (d.ads || 0) - (d.fixed || 0) - (d.other || 0), 0);
  const yearly = Math.max(0, profit90) * 365 / Math.max(30, days.length);
  const revAvgAll = S.models.filter(m => m.rev && m.rev.n >= 4); const stars = revAvgAll.length ? revAvgAll.reduce((a, m) => a + m.rev.sum / m.rev.n, 0) / revAvgAll.length : 3;
  const pe = clamp(4 + S.rep / 100 * 3 + (stars - 3) * 1.5, 3, 9);   // Kurs-Gewinn-Verhältnis: Ruf und Bewertungen
  const factory = 150000 * Math.pow(2.2, S.factory.stage) + S.factory.lines.length * 60000;
  return Math.round(yearly * pe + factory + Math.max(0, S.money) * 0.5 + Object.keys(mkSt()).length * 200000);
}
const SHARES = 1000000;
const ipoReady = () => S.level >= 18 && companyValue() >= 8e6 && !stockSt();
ACTIONS.ipoGo = () => {
  if (!ipoReady()) { toast('Für den Börsengang brauchst du Level 18 und einen Firmenwert von 8 Mio.', 'bad'); return; }
  const val = companyValue(), price = Math.round(val / SHARES * 100) / 100, sell = 0.3, cash = Math.round(val * sell * 0.95);
  confirmBox(`<b>${esc(S.company)}</b> an die Börse bringen?<br>Firmenwert ${fmtMoney(val)} · Ausgabekurs <b>$${price.toFixed(2)}</b><br>Du verkaufst 30 % der Aktien und bekommst <b>${fmtMoney(cash)}</b> (nach 5 % Bankgebühr).<br><span class="hint">Danach wollen die Aktionäre jedes Quartal Wachstum sehen.</span>`, () => {
    S.money += cash; finAdd('rev', 0);
    S.stock2 = { ipoDay: S.day, price, own: 1 - sell, hist: [price], q0: quarterRevenue(), nextQ: S.day + 90, mood: 0 };
    addRep(5); addXP(2000); toast(`${ico('trophy')} <b>Börsengang!</b> +${fmtMoney(cash)} – die Aktie startet bei $${price.toFixed(2)}.`, 'good', 7000); checkAchievements(); rerender();
  }, 'An die Börse');
};
function quarterRevenue() { return (S.fin && S.fin.days || []).slice(-90).reduce((a, d) => a + (d.rev || 0), 0); }
function stockDay() {
  const T = stockSt(); if (!T) return;
  const fair = companyValue() / SHARES;
  // Kurs läuft zum fairen Wert, dazu Stimmung (Quartal) und Rauschen
  T.price = Math.max(0.5, T.price + (fair * (1 + T.mood) - T.price) * 0.04 + T.price * (Math.random() - 0.5) * 0.03);
  T.mood *= 0.985;
  T.hist.push(Math.round(T.price * 100) / 100); if (T.hist.length > 200) T.hist.shift();
  if (S.day >= T.nextQ) {
    const q = quarterRevenue(), growth = T.q0 ? (q - T.q0) / T.q0 : 0;
    T.q0 = q; T.nextQ = S.day + 90;
    let text;
    if (growth >= 0.05) { T.mood = Math.min(0.35, T.mood + 0.12); addRep(2); text = `Quartalszahlen stark: Umsatz <b class="good">+${Math.round(growth * 100)} %</b>. Die Aktie steigt, +2 Ruf.`; }
    else if (growth >= -0.03) { text = `Quartalszahlen: Umsatz ${growth >= 0 ? '+' : ''}${Math.round(growth * 100)} %. Die Aktionäre sind zufrieden, mehr aber nicht.`; }
    else { T.mood = Math.max(-0.35, T.mood - 0.15); addRep(-3); text = `Quartalszahlen schwach: Umsatz <b class="bad">${Math.round(growth * 100)} %</b>. Die Aktionäre sind sauer – die Aktie fällt, -3 Ruf.`; }
    S.log.unshift({ day: S.day, title: 'Quartalszahlen', text }); if (S.log.length > 30) S.log.pop();
    toast(`${ico('market')} ${text}`, growth >= 0.05 ? 'good' : growth < -0.03 ? 'bad' : '', 7000);
  }
}
ACTIONS.stockBuy = d => {
  const T = stockSt(); if (!T) return; const pct = +d.v / 100;
  const pctReal = Math.min(pct, 1 - T.own); if (pctReal <= 0) return;
  const cost = Math.round(pctReal * SHARES * T.price * 1.05);
  if (S.money < cost) { toast('Zu wenig Geld für den Rückkauf.', 'bad'); return; }
  S.money -= cost; finAdd('inv', cost); T.own = Math.min(1, T.own + pctReal); T.price *= 1 + pctReal * 0.3;
  toast(`${ico('check')} ${Math.round(pctReal * 100)} % Aktien zurückgekauft (${fmtMoney(cost)}). Dir gehören jetzt ${Math.round(T.own * 100)} %.`, 'good', 5000); rerender();
};
ACTIONS.stockSell = d => {
  const T = stockSt(); if (!T) return; const pct = Math.min(+d.v / 100, T.own - 0.51);
  if (pct <= 0) { toast('Du musst mindestens 51 % behalten, sonst verlierst du die Kontrolle.', 'bad'); return; }
  const cash = Math.round(pct * SHARES * T.price * 0.95);
  S.money += cash; T.own -= pct; T.price *= 1 - pct * 0.25;
  toast(`${ico('money')} ${Math.round(pct * 100)} % Aktien verkauft: +${fmtMoney(cash)}. Dir gehören noch ${Math.round(T.own * 100)} %.`, 'good', 5000); rerender();
};
function drawStockChart(cv, hist) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
  if (hist.length < 2) return;
  const lo = Math.min(...hist), hi = Math.max(...hist), y = v => H - 6 - (v - lo) / Math.max(0.01, hi - lo) * (H - 14);
  c.strokeStyle = 'rgba(148,176,194,0.2)'; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, H * i / 4); c.lineTo(W, H * i / 4); c.stroke(); }
  const up = hist[hist.length - 1] >= hist[0];
  c.beginPath(); hist.forEach((v, i) => { const x = i / (hist.length - 1) * (W - 2) + 1; i ? c.lineTo(x, y(v)) : c.moveTo(x, y(v)); });
  c.strokeStyle = up ? '#a7f070' : '#ff7b8a'; c.lineWidth = 2; c.stroke();
  c.lineTo(W - 1, H); c.lineTo(1, H); c.closePath(); c.fillStyle = up ? 'rgba(167,240,112,0.12)' : 'rgba(255,123,138,0.12)'; c.fill();
  c.fillStyle = '#ffcd75'; c.beginPath(); c.arc(W - 2, y(hist[hist.length - 1]), 3, 0, Math.PI * 2); c.fill();
}
TABS.stock = {
  title: 'Börse', icon: 'market',
  render(el) {
    const T = stockSt(), val = companyValue();
    if (!T) {
      el.innerHTML = `<h2 class="title">${ico('market', 'big')} Börse</h2>
      <div class="panel"><h3>${ico('trophy')}Börsengang</h3>
        <div class="hint" style="color:var(--text)">Bring ${esc(S.company)} an die Börse: Du verkaufst 30 % der Aktien und bekommst auf einen Schlag viel Geld. Danach bewerten die Aktionäre jedes Quartal deinen Umsatz – Wachstum lässt die Aktie steigen, Rückgang macht sie sauer.</div>
        <div class="grid2" style="margin:6px 0"><div>Firmenwert heute</div><div><b>${fmtMoney(val)}</b></div><div>Voraussetzung</div><div>Level 18 und Firmenwert 8 Mio.</div><div>Dein Stand</div><div>Level ${S.level} · ${Math.round(Math.min(1, val / 8e6) * 100)} % des nötigen Werts</div><div>Erlös (30 %)</div><div>ca. ${fmtMoney(Math.round(val * 0.3 * 0.95))}</div></div>
        <div class="pbar"><i style="width:${Math.min(100, val / 8e6 * 100)}%"></i><em>${ipoReady() ? 'Bereit für den Börsengang!' : 'Noch nicht bereit'}</em></div>
        <div class="flex" style="margin-top:6px"><span class="sp"></span><button class="btn ${ipoReady() ? 'green' : 'lock'}" data-act="ipoGo" data-why="Level 18 und 8 Mio. Firmenwert nötig">An die Börse gehen</button></div>
        <div class="hint">Der Firmenwert steigt mit Gewinn, Ruf, guten Bewertungen, Fabrikgrösse und Weltmärkten.</div></div>`;
      return;
    }
    const first = T.hist[0], last = T.price, ch = (last - first) / first;
    el.innerHTML = `<h2 class="title">${ico('market', 'big')} Börse · ${esc(S.company)}</h2>
    <div class="row"><div class="col"><div class="panel"><h3>${ico('market')}Aktienkurs</h3>
      <div class="flex"><b style="font-size:26px">$${last.toFixed(2)}</b><span class="${ch >= 0 ? 'good' : 'bad'}">${ch >= 0 ? '▲' : '▼'} ${Math.round(ch * 100)} % seit Börsengang</span></div>
      <canvas id="stockcv" width="300" height="90" class="cv" style="width:100%;height:auto"></canvas>
      <div class="grid2"><div>Börsenwert</div><div>${fmtMoney(Math.round(last * SHARES))}</div><div>Dein Anteil</div><div>${Math.round(T.own * 100)} % = <b>${fmtMoney(Math.round(last * SHARES * T.own))}</b></div><div>Nächste Quartalszahlen</div><div>in ${T.nextQ - S.day} Tagen</div><div>Umsatz letztes Quartal</div><div>${fmtMoney(T.q0)}</div><div>Stimmung</div><div class="${T.mood >= 0 ? 'good' : 'bad'}">${T.mood > 0.1 ? 'begeistert' : T.mood > -0.1 ? 'neutral' : 'verärgert'}</div></div></div></div>
    <div class="col"><div class="panel"><h3>${ico('money')}Aktien handeln</h3>
      <div class="hint">Zurückkaufen macht dich unabhängiger (der Kurs steigt etwas). Verkaufen bringt Geld, aber mindestens 51 % musst du behalten.</div>
      <div class="flex" style="flex-wrap:wrap;gap:6px">${[5, 10, 20].map(p => `<button class="btn sm ${T.own < 1 ? 'green' : 'lock'}" data-act="stockBuy" data-v="${p}">${p} % zurückkaufen (${fmtMoney(Math.round(Math.min(p / 100, 1 - T.own) * SHARES * T.price * 1.05))})</button>`).join('')}</div>
      <div class="flex" style="flex-wrap:wrap;gap:6px;margin-top:6px">${[5, 10].map(p => `<button class="btn sm yellow" data-act="stockSell" data-v="${p}">${p} % verkaufen (+${fmtMoney(Math.round(p / 100 * SHARES * T.price * 0.95))})</button>`).join('')}</div>
      <div class="hint">Tipp: Kurz vor guten Quartalszahlen steigt der Kurs, nach Rückrufen fällt er.</div></div></div></div>`;
    const cv = $('#stockcv'); if (cv) drawStockChart(cv, T.hist);
  }
};
