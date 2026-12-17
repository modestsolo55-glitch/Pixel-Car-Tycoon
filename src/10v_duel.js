/* =============================================================================
   Teil 10v: Duell-Arena – Zufalls-Duell (Best of 3)
   Du wählst ein Arena-Auto. Alle Arena-Autos sind auf der 1/4 Meile gleich
   schnell (13,6 s bei perfektem Fahren), aber jedes hat eine andere Stärke:
   Allrad startet besser und kommt mit Regen klar, Heckantrieb und Elektro haben
   mehr Topspeed (1/2 Meile). Im Dirt-Rennen zählt nur das Können: das Tempo des
   Gegners wird an das eigene Auto angepasst (dtime = gemessene Bot-Zeit relativ).
   Jede Runde werden Rennart und Strecke ausgelost.
   Wer zuerst 2 Runden gewinnt, gewinnt das Duell und Arena-Punkte.
   HINWEIS: Die Gegner sind KI-Fahrer. Echtes Online (Menschen im Internet)
   braucht einen Server – den gibt es bei GitHub Pages nicht.
   ============================================================================= */
ICONS.duel = ['kk....kk', 'kwk..kwk', '.kwkkwk.', '..kwwk..', '..kwwk..', '.kykkyk.', 'kyk..kyk', 'kk....kk'];

const ARENA_CARS = [
  { id: 'floh', name: 'Schotter-Floh', tag: 'Allrad · leicht', good: 'Start, Regen, 1/8 Meile', dtime: 1.03,
    design: oppDesign('small', 'rally', '#f4f4f4', '#3b5dc9', { sticker: 'racing', rim: 'mesh', rimColor: '#f4f4f4', tire: 6, tireType: 'radial', spoiler: 'gt', number: 7, numStyle: 'box' }), engine: oppEngine('i4', 2.05, 'twin', 'alu', 6) },
  { id: 'evo', name: 'Rallye-Limo', tag: 'Allrad · Turbo', good: 'Start, Regen', dtime: 1.02,
    design: oppDesign('family', 'evo', '#f4f4f4', '#d82838', { sticker: 'racing', rim: 'mesh', rimColor: '#d4a640', tire: 6, tireType: 'radial', spoiler: 'gt', lip: 'splitter', number: 12, numStyle: 'box' }), engine: oppEngine('i4', 2.353, 'twin', 'alu', 6) },
  { id: 'hybrid', name: 'Hybrid-GT', tag: 'Hybrid · Allrad', good: 'Start, 1/8 Meile', dtime: 1.02,
    design: oppDesign('super', 'fordgt', '#f4f4f4', '#3b5dc9', { stripe: 'racing', rim: 'dishmesh', tire: 6, tireType: 'radial', spoiler: 'gt', number: 40, numStyle: 'circle' }), engine: oppEngine('hybrid', 2.158, 'none', 'alu', 7) },
  { id: 'kreisel', name: 'Kreisel-Rakete', tag: 'Wankel · Heck · leicht', good: 'Drehzahl, 1/2 Meile', dtime: 1.0,
    design: oppDesign('sport', 'rx7', '#5d275d', '#73eff7', { sticker: 'fade', rim: 'star', rimColor: '#73eff7', tire: 6, tireType: 'radial', spoiler: 'gt', ride: -3 }), engine: oppEngine('rotary', 1.737, 'turbo', 'alu', 6) },
  { id: 'kobra', name: 'Turbo-Kobra', tag: 'Reihen-6 · Heck', good: 'Topspeed, 1/2 Meile', dtime: 1.0,
    design: oppDesign('sport', 'supra', '#ef7d57', '#1a1c2c', { sticker: 'diagonal', rim: 'forged', rimColor: '#1a1c2c', tire: 6, tireType: 'radial', spoiler: 'gt', lip: 'splitter', ride: -3 }), engine: oppEngine('i6', 2.506, 'turbo', 'alu', 6) },
  { id: 'bigblock', name: 'Big Block', tag: 'V8 · Heck', good: 'Topspeed, Sound', dtime: 0.99,
    design: oppDesign('sport', 'muscle60', '#d82838', '#f4f4f4', { stripe: 'racing', rim: 'dishmesh', rimColor: '#c8ccd4', tire: 6, tireType: 'radial', ride: -2 }), engine: oppEngine('v8', 4.043, 'none', 'alu', 5) },
  { id: 'volt', name: 'Volt-Limo', tag: 'Elektro · Heck · 2 Motoren', good: 'Bester Topspeed, kein Schalten', dtime: 0.97,
    design: oppDesign('family', 'e30', '#73eff7', '#1a1c2c', { stripe: 'racing', rim: 'forged', rimColor: '#1a1c2c', tire: 6, tireType: 'radial', lip: 'splitter', ride: -2, glow: '#73eff7' }), engine: Object.assign(oppEngine('ev', 48.958, 'none', 'steel', 6, 'none', 2, 'xlong'), { evAxle: 'rear' }) }   // E-Physik 2026-12: zwei Heckmotoren, lange Übersetzung
];
const arenaCar = id => ARENA_CARS.find(a => a.id === id) || ARENA_CARS[0];
const _arenaStat = {};
/** Werte eines Arena-Autos (einmal berechnet) */
function arenaStats(a) {
  if (_arenaStat[a.id]) return _arenaStat[a.id];
  const c = computeCar(a.design, a.engine);
  const wet = simulateRun(Object.assign({}, c, { grip: Math.max(0.3, c.grip * TRACKS.harbor.grip + (c.tireWet || 0)), launch: (c.launch || 0) * 0.3 })).t14;
  return (_arenaStat[a.id] = { c, ps: Math.round(c.ps), kg: Math.round(c.weight), t14: c.t14, t18: c.t18, half: distTime(c, 'half'), wet, drive: c.drive });
}
const arenaEntry = a => ({ id: 'arena', design: a.design, engine: a.engine, name: a.name, brand: 'ARENA', car: arenaStats(a).c });

const DUEL_MODES = [
  { id: 'q', name: 'Drag · 1/4 Meile', kind: 'drag', dist: 'quarter', w: 3, hint: 'Der Klassiker – Start, Schalten, alles muss passen.' },
  { id: 'e', name: 'Drag · 1/8 Meile', kind: 'drag', dist: 'eighth', w: 2, hint: 'Kurz und brutal – der Start entscheidet. Allrad im Vorteil.' },
  { id: 'h', name: 'Drag · 1/2 Meile', kind: 'drag', dist: 'half', w: 2, hint: 'Lang – hier zählt Topspeed. Heckantrieb und Elektro im Vorteil.' },
  { id: 'n', name: 'Nacht-Drag', kind: 'drag', dist: 'quarter', tod: 'night', w: 2, hint: 'Im Dunkeln – Augen auf die Ampel!' },
  { id: 'w', name: 'Regen-Drag', kind: 'drag', dist: 'quarter', tracks: ['harbor'], w: 1, hint: 'Nasse Bahn: sanft Gas geben! Allrad im Vorteil.' },
  { id: 'd', name: 'Dirt-Hügelrennen', kind: 'dirt', w: 2, hint: 'Erster bei 1000 m gewinnt – nicht umkippen! Hier zählt nur dein Können.' }
];
const DUEL_DRAG_TRACKS = () => Object.keys(TRACKS).filter(k => k !== 'harbor' && k !== 'alpine');
/** Dirt-Rennen: [mittlere Bot-Zeit für 1000 m mit Arena-Autos (s), Verhältnis Durchschnittstempo/rivalV des Gegners] */
const DUEL_DIRT = { quarry: [47.2, 0.952], dunes: [42.3, 0.956], forest: [60, 0.94] };
/** Tempo des Gegners: Bot-Zeit × eigenes Auto × Können (Können 0.55 → 4 % langsamer, 0.97 → 1.6 % schneller als der Bot) */
const duelDirtV = (trk, me, skill) => { const [t, r] = DUEL_DIRT[trk]; return 1000 / (t * me.dtime * (1.12 - 0.14 * skill)) / r; };
const DUEL_NICKS = ['NeonNico', 'DriftQueen', 'BoostBen', 'LowLina', 'TurboTara', 'RimRaj', 'StanceSam', 'VtecVera', 'GaragenGabi', 'NitroNils', 'ChromeChris', 'PixelPia',
  'KurvenKai', 'AsphaltAnna', 'RedlineRio', 'ZündkerzeZoe', 'Launch_Leo', 'Burnout_Bea', 'Sp33dMax', 'xDriftKingx', 'OktanOli', 'Kolben_Kim', 'GummiGustav', 'NachtFalke',
  'Ampel_Ali', 'Heckflügel_Hanna', 'V8_Vroni', 'Schaltwerk', 'QuarterMilla', 'Felgen_Finn'];
const DUEL_RANKS = [[0, 'Bronze', '#d08850'], [1100, 'Silber', '#c8ccd4'], [1250, 'Gold', '#ffcd75'], [1400, 'Platin', '#73eff7'], [1600, 'Diamant', '#41a6f6'], [1800, 'Legende', '#ff4bd0']];
const duelRank = r => { let k = DUEL_RANKS[0]; for (const x of DUEL_RANKS) if (r >= x[0]) k = x; return { min: k[0], name: k[1], col: k[2], next: (DUEL_RANKS[DUEL_RANKS.indexOf(k) + 1] || [null])[0] }; };
const duelData = () => (S.duel = S.duel || { rating: 1000, w: 0, l: 0, streak: 0, best: 0, rounds: 0, flawless: 0 });
let DUELSEL = null, DUEL = null;

// ---------- Gegner ----------
const _hash = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
function duelFace(nick) {
  const h = _hash(nick), P = (arr, k) => arr[(h >>> k) % arr.length];
  const id = 'duel_' + nick;
  if (!OPP_INFO[id]) OPP_INFO[id] = {
    skin: P(['#f0c0a0', '#e0a882', '#c89070', '#a86c4c', '#7a4c34', '#f4d0b0'], 1), hair: P(['#1a1c2c', '#8a5a3c', '#ffcd75', '#ff6ac1', '#73eff7', '#f4f4f4', '#b13e53', '#38b764'], 4),
    style: P(['short', 'long', 'cap', 'slick', 'bob'], 7), cap: P(['#ef7d57', '#3b5dc9', '#38b764', '#1a1c2c'], 9), shirt: P(['#3b5dc9', '#b13e53', '#38b764', '#5d275d', '#333c57', '#ef7d57'], 11),
    glasses: P([false, false, 'sun', 'round', 'visor'], 13), beard: (h >>> 15) % 5 === 0,
    hi: ['GG – möge der Schnellere gewinnen.', 'Ich hab heute schon drei gewonnen.', 'Na, bereit?', 'Lass sehen, was du kannst!', 'Ich lass dir keine Chance.'],
    win: ['GG! Nächstes Mal vielleicht.', 'Zu langsam am Start!', 'Easy.', 'Das war knapp – aber meins!', 'Übung macht den Meister.'],
    lose: ['Wow, starker Start!', 'GG, du warst besser.', 'Revanche! Sofort!', 'Ich hab verschaltet…', 'Respekt.']
  };
  return id;
}
function duelMakeOpp() {
  const me = duelData().rating;
  const nick = pick(DUEL_NICKS), rating = Math.max(700, Math.round(me + rand(-110, 110)));
  const skill = clamp(0.55 + (rating - 900) / 1300, 0.55, 0.97);
  return { nick, id: duelFace(nick), rating, skill, car: pick(ARENA_CARS).id };
}

// ---------- Lobby ----------
function duelOpen() {
  const D = duelData(), rk = duelRank(D.rating);
  if (!DUELSEL) DUELSEL = ARENA_CARS[0].id;
  const all = ARENA_CARS.map(arenaStats);
  const rng = f => [Math.min(...all.map(f)), Math.max(...all.map(f))];
  const r18 = rng(s => s.t18), rh = rng(s => s.half), rw = rng(s => s.wet);
  const bar = (lab, v, col) => `<div class="du-stat"><span>${lab}</span><b><i style="width:${Math.round(20 + v * 80)}%;background:${col}"></i></b></div>`;
  const cards = ARENA_CARS.map(a => {
    const s = arenaStats(a), sel = a.id === DUELSEL;
    return `<div class="du-car ${sel ? 'sel' : ''}" data-act="duelPick" data-v="${a.id}">
      <div class="du-pic">${artImg(studioKey(a.design, 'ARENA', '#c060ff'), studioSpec(a.design, 'ARENA', '#c060ff'), 'du-art')}</div>
      <div class="du-nm">${esc(a.name)}</div><div class="du-tag">${a.tag} · ${s.ps} PS · ${fmtNum(s.kg)} kg</div>
      ${bar('Start', 1 - (s.t18 - r18[0]) / Math.max(0.01, r18[1] - r18[0]), '#a7f070')}
      ${bar('Topspeed', 1 - (s.half - rh[0]) / Math.max(0.01, rh[1] - rh[0]), '#41a6f6')}
      ${bar('Regen', 1 - (s.wet - rw[0]) / Math.max(0.01, rw[1] - rw[0]), '#73eff7')}
      <div class="du-good">${ico('star')} ${a.good}</div></div>`;
  }).join('');
  const prog = rk.next ? clamp((D.rating - rk.min) / (rk.next - rk.min), 0, 1) : 1;
  openModal(`<div class="duel"><h2 class="title">${ico('duel', 'big')} Duell-Arena <span class="du-sub">Zufalls-Duell · Best of 3</span></h2>
    <div class="du-rankcard" style="--rc:${rk.col}"><div class="du-badge">${rk.name.toUpperCase()}</div>
      <div class="du-rinfo"><b>${D.rating} Arena-Punkte</b><div class="du-rbar"><i style="width:${Math.round(prog * 100)}%"></i></div>
      <small>${rk.next ? (rk.next - D.rating) + ' Punkte bis ' + duelRank(rk.next).name : 'Höchster Rang!'} · ${D.w} Siege / ${D.l} Niederlagen${D.streak > 1 ? ' · ' + D.streak + ' Siege in Folge 🔥' : ''}</small></div></div>
    <div class="du-how"><span>${ico('duel')} <b>Best of 3</b> – wer zuerst 2 Runden gewinnt</span><span>${ico('race')} Rennart &amp; Strecke werden <b>jede Runde ausgelost</b></span><span>${ico('check')} Alle Autos <b>gleich schnell</b> auf der 1/4 Meile – jedes mit eigener Stärke</span></div>
    <div class="lbl">Wähle dein Arena-Auto</div>
    <div class="du-cars">${cards}</div>
    <div class="hint" style="margin:6px 2px">Deine Gegner sind KI-Fahrer mit ähnlich vielen Arena-Punkten. Wer das Duell verlässt, verliert es.</div>
    <div class="flex du-foot"><button class="btn gray" data-act="close">Schliessen</button><span class="sp"></span><button class="btn green big" data-act="duelFind">${ico('duel')} Gegner suchen ›</button></div></div>`);
}
ACTIONS.duelOpen = duelOpen;
ACTIONS.duelPick = d => { DUELSEL = d.v; try { sfx('click'); } catch (e) { /* egal */ } duelOpen(); };

// ---------- Gegnersuche ----------
ACTIONS.duelFind = () => {
  if (RACE || DIRT) return;
  const opp = duelMakeOpp();
  DUEL = { car: DUELSEL || ARENA_CARS[0].id, opp, score: [0, 0], hist: [], used: [], cur: null, pending: false, done: false };
  openModal(`<div class="duel du-mm"><div class="du-mmt">GEGNER WIRD GESUCHT<span class="du-dots3"><i>.</i><i>.</i><i>.</i></span></div>
    <div class="du-radar"><div class="du-sweep"></div></div><div class="du-mmn" id="du-mmn">&nbsp;</div></div>`, true);
  let n = 0;
  const iv = setInterval(() => { const el = $('#du-mmn'); if (!el) { clearInterval(iv); return; } el.textContent = pick(DUEL_NICKS) + ' · ' + Math.round(opp.rating + rand(-200, 200)); if (++n > 14) clearInterval(iv); }, 90);
  setTimeout(() => { clearInterval(iv); if (DUEL && DUEL.opp === opp) duelFound(); }, 1600);
};
function duelFound() {
  const o = DUEL.opp, oc = arenaCar(o.car), me = arenaCar(DUEL.car), rk = duelRank(o.rating), D = duelData();
  try { sfx('good'); } catch (e) { /* egal */ }
  openModal(`<div class="duel du-found"><div class="du-mmt">GEGNER GEFUNDEN!</div>
    <div class="du-vsrow">
      <div class="du-pl"><div class="du-plh">DU</div>${artImg(vsKey('p', 'night', 'night', me.design, 'ARENA'), vsSpec('night', 'night', me.design, 'ARENA', 'p'), 'du-cv du-art', 'duP')}<b>${esc(me.name)}</b><small style="color:${duelRank(D.rating).col}">${duelRank(D.rating).name} · ${D.rating}</small></div>
      <div class="du-vsx">VS</div>
      <div class="du-pl"><div class="du-plh">${faceImg(o.id, 30)} ${esc(o.nick)}</div>${artImg(vsKey('o', 'night', 'night', oc.design, 'ARENA'), vsSpec('night', 'night', oc.design, 'ARENA', 'o'), 'du-cv du-art', 'duO')}<b>${esc(oc.name)}</b><small style="color:${rk.col}">${rk.name} · ${o.rating}</small></div></div>
    <div class="flex rr-quote">${faceImg(o.id, 34)}<i>„${esc(oppQuote(o.id, 'hi'))}“</i></div>
    <div class="flex"><span class="sp"></span><button class="btn green big" data-act="duelIntro">Zur 1. Runde ›</button></div></div>`, true);
}
ACTIONS.duelIntro = () => duelIntro();

// ---------- Auslosung ----------
function duelDraw() {
  const free = DUEL_MODES.filter(m => !DUEL.used.includes(m.id));
  const pool = free.length ? free : DUEL_MODES;
  let tot = pool.reduce((a, m) => a + m.w, 0), r = Math.random() * tot, mode = pool[0];
  for (const m of pool) { r -= m.w; if (r <= 0) { mode = m; break; } }
  DUEL.used.push(mode.id);
  let track, tod = mode.tod || (Math.random() < 0.3 ? 'night' : 'day');
  if (mode.kind === 'dirt') track = pick(Object.keys(DIRT_TRACKS));
  else track = pick(mode.tracks || DUEL_DRAG_TRACKS());
  return { mode, track, tod };
}
const duelTrackName = c => c.mode.kind === 'dirt' ? DIRT_TRACKS[c.track].name : TRACKS[c.track].name;
function duelIntro() {
  if (!DUEL) return;
  const c = DUEL.cur = duelDraw(), o = DUEL.opp, n = DUEL.hist.length + 1;
  const dec = DUEL.score[0] === 1 && DUEL.score[1] === 1;
  openModal(`<div class="duel du-intro"><div class="du-round">${dec ? 'ENTSCHEIDUNG!' : 'RUNDE ' + n}</div>
    <div class="du-scorebar"><span>DU</span><b>${DUEL.score[0]} : ${DUEL.score[1]}</b><span>${esc(o.nick)}</span></div>
    <div class="du-slot"><div class="du-lab">RENNART</div><div class="du-reel" id="du-r1">???</div><div class="du-lab">STRECKE</div><div class="du-reel" id="du-r2">???</div></div>
    <div class="du-hint" id="du-hint">&nbsp;</div>
    <div class="flex"><span class="sp"></span><button class="btn green big" id="du-go" data-act="duelGo" disabled>Los! ›</button></div></div>`, true);
  const names1 = DUEL_MODES.map(m => m.name), names2 = DUEL_DRAG_TRACKS().map(k => TRACKS[k].name).concat(Object.values(DIRT_TRACKS).map(t => t.name));
  let k = 0;
  const iv = setInterval(() => {
    const a = $('#du-r1'), b = $('#du-r2'); if (!a || !b) { clearInterval(iv); return; }
    k++;
    if (k < 14) a.textContent = pick(names1); else if (k === 14) { a.textContent = c.mode.name; a.classList.add('lock'); try { popSound(0.08, 900); } catch (e) { /* egal */ } }
    if (k < 24) b.textContent = pick(names2); else if (k === 24) {
      b.textContent = duelTrackName(c) + (c.tod === 'night' && c.mode.kind !== 'dirt' ? ' · Nacht' : ''); b.classList.add('lock');
      $('#du-hint').textContent = c.mode.hint; const g = $('#du-go'); if (g) g.disabled = false;
      try { sfx('good'); } catch (e) { /* egal */ }
      clearInterval(iv);
    }
  }, 75);
}

// ---------- Runde fahren ----------
ACTIONS.duelGo = () => {
  if (!DUEL || !DUEL.cur) return;
  const c = DUEL.cur, me = arenaCar(DUEL.car), o = DUEL.opp, oc = arenaCar(o.car), n = DUEL.hist.length + 1;
  closeModal();
  if (c.mode.kind === 'dirt') {
    const v = duelDirtV(c.track, me, o.skill);
    dirtStart(c.track, 'race', { entry: arenaEntry(me), duel: true, rivalV: v, rivalDesign: oc.design, rivalName: o.nick, msg: 'RUNDE ' + n + ' · ERSTER BEI ' + DIRT_GOAL + ' M' });
    return;
  }
  const sk = o.skill;
  startRace({ player: { design: me.design, engine: me.engine, name: me.name, brand: 'ARENA', carId: 'arena' },
    opp: { design: oc.design, engine: oc.engine, name: o.nick, brand: oc.name, react: [0.06 + (1 - sk) * 0.3, 0.16 + (1 - sk) * 0.4], skill: sk },
    dist: c.mode.dist, prize: 0, xp: 0, rep: 0, fee: 0, duel: true, oppId: o.id, track: c.track, tod: c.tod });
};

/** Ende einer Runde (aus Drag Race oder Dirt-Track): Zwischenstand zeigen */
function duelRoundOver(win, info) {
  if (!DUEL) return;
  const o = DUEL.opp, c = DUEL.cur;
  DUEL.score[win ? 0 : 1]++; DUEL.pending = true;
  duelData().rounds++;
  let detail = '';
  if (info && info.R) {
    // Gewertet wird, wer zuerst im Ziel ist (Reaktion zählt mit) – darum Fahrzeit, Reaktion und Abstand im Ziel zeigen
    const p = info.R.p, q = info.R.o, f = r => r.foul ? 'ROT' : r.blown ? 'DEFEKT' : r.et ? r.et.toFixed(3) + ' s' : '–';
    const sub = r => r.et && !r.foul ? `<small>Reaktion ${r.react != null ? r.react.toFixed(3) + ' s' : '–'}</small>` : '';
    let mg = null; try { mg = finishMargin(info.R); } catch (e) { /* egal */ }
    detail = `<div class="du-times"><div class="${win ? 'w' : ''}"><small>DU</small><b>${f(p)}</b>${sub(p)}</div><div class="${win ? '' : 'w'}"><small>${esc(o.nick)}</small><b>${f(q)}</b>${sub(q)}</div></div>
      ${mg != null && !p.foul && !q.foul ? `<div class="du-margin">Im Ziel ${win ? 'vorne' : 'hinten'} um <b>${Math.abs(mg).toFixed(3)} s</b></div>` : ''}`;
  } else if (info && info.dirt) {
    detail = `<div class="du-times"><div class="w" style="flex:1"><small>${{ win: 'Zuerst im Ziel!', lost: o.nick + ' war zuerst im Ziel', flip: 'Umgekippt', fuel: 'Kein Sprit mehr' }[info.why] || ''}</small><b>${info.dist} m</b></div></div>`;
  }
  DUEL.hist.push({ mode: c.mode.id, name: c.mode.name, track: duelTrackName(c), win });
  const fin = DUEL.score[0] >= 2 || DUEL.score[1] >= 2;
  const dots = [0, 1, 2].map(i => { const h = DUEL.hist[i]; return `<span class="du-dot ${h ? (h.win ? 'w' : 'l') : ''}"></span>`; }).join('');
  try { sfx(win ? 'goal' : 'bad'); } catch (e) { /* egal */ }
  const box = document.createElement('div'); box.className = 'ov'; box.style.position = 'absolute';
  box.innerHTML = `<div class="mbox small rr duel">
    <div class="rr-head ${win ? 'win' : 'lose'}">${win ? 'RUNDE GEWONNEN!' : 'RUNDE VERLOREN'}<small>${esc(c.mode.name)} · ${esc(duelTrackName(c))}</small></div>
    ${detail}
    <div class="du-scorebar"><span>DU</span><b>${DUEL.score[0]} : ${DUEL.score[1]}</b><span>${esc(o.nick)}</span></div>
    <div class="du-dotrow">${dots}</div>
    <div class="flex rr-quote">${faceImg(o.id, 34)}<i>„${esc(oppQuote(o.id, win ? 'lose' : 'win'))}“</i></div>
    <div class="flex rr-btns"><span class="sp"></span><button class="btn green big" id="du-next">${fin ? 'Zum Ergebnis ›' : 'Nächste Runde ›'}</button></div></div>`;
  $('#race').appendChild(box);
  $('#du-next').onclick = () => { if (RACE) endRace(false); else if (DIRT) dirtEnd(false); };
  saveGame();
}
/** nach dem Schliessen von Rennen/Dirt: weiter zur nächsten Runde, zum Ergebnis oder aufgegeben */
function duelAfterEnd(forfeit) {
  if (!DUEL || DUEL.done) return;
  if (forfeit) { DUEL.forfeit = true; DUEL.score[1] = 2; duelFinal(); return; }
  if (!DUEL.pending) return;
  DUEL.pending = false;
  setTimeout(() => { if (!DUEL) return; if (DUEL.score[0] >= 2 || DUEL.score[1] >= 2) duelFinal(); else duelIntro(); }, 60);
}

// ---------- Ergebnis ----------
function duelFinal() {
  const Dd = duelData(), o = DUEL.opp, win = DUEL.score[0] >= 2 && !DUEL.forfeit;
  DUEL.done = true;
  const exp = 1 / (1 + Math.pow(10, (o.rating - Dd.rating) / 400));
  const delta = Math.round(32 * ((win ? 1 : 0) - exp)) + (win && DUEL.score[1] === 0 ? 4 : 0);
  const before = Dd.rating, rkB = duelRank(before);
  Dd.rating = Math.max(0, Dd.rating + delta);
  const rkA = duelRank(Dd.rating);
  let money = 0, xp = 40, gems = 0;
  if (win) {
    Dd.w++; Dd.streak++; Dd.best = Math.max(Dd.best, Dd.streak);
    if (DUEL.score[1] === 0) Dd.flawless++;
    money = Math.round((1500 + S.level * 120) * (DUEL.score[1] === 0 ? 1.25 : 1) * (1 + Math.min(5, Dd.streak - 1) * 0.1));
    xp = 140; gems = DUEL.score[1] === 0 ? 2 : 1;
    S.money += money; S.gems = (S.gems || 0) + gems;
  } else { Dd.l++; Dd.streak = 0; }
  addXP(xp);
  try { checkAchievements(); } catch (e) { /* egal */ }
  saveGame();
  const up = rkA.min > rkB.min, down = rkA.min < rkB.min;
  const pills = [[win ? 'trophy' : 'duel', (delta >= 0 ? '+' : '') + delta + ' Arena-Punkte', delta >= 0 ? 'g' : '']];
  if (money) pills.push(['money', '+' + fmtMoney(money), 'g']);
  pills.push(['level', '+' + xp + ' XP', win ? 'g' : '']);
  if (gems) pills.push(['gem', '+' + gems + ' Diamant' + (gems > 1 ? 'en' : ''), 'y']);
  if (win && Dd.streak > 1) pills.push(['fire', Dd.streak + ' Siege in Folge', 'y']);
  const hist = DUEL.hist.map((h, i) => `<div class="du-hrow ${h.win ? 'w' : 'l'}"><span>R${i + 1}</span><b>${esc(h.name)}</b><small>${esc(h.track)}</small><i>${h.win ? 'SIEG' : 'NIEDERLAGE'}</i></div>`).join('');
  openModal(`<div class="duel du-final"><div class="rr-head ${win ? 'win' : 'lose'}">${win ? 'DUELL GEWONNEN!' : DUEL.forfeit ? 'DUELL AUFGEGEBEN' : 'DUELL VERLOREN'}<small>${DUEL.score[0]} : ${DUEL.score[1]} gegen ${esc(o.nick)}</small></div>
    <div class="du-hist">${hist || '<div class="hint">Keine Runde beendet.</div>'}</div>
    <div class="du-rankcard" style="--rc:${rkA.col}"><div class="du-badge">${rkA.name.toUpperCase()}</div><div class="du-rinfo"><b>${before} → ${Dd.rating} Arena-Punkte</b>
      <small>${up ? '⬆ Aufgestiegen zu ' + rkA.name + '!' : down ? '⬇ Abgestiegen zu ' + rkA.name : rkA.next ? (rkA.next - Dd.rating) + ' Punkte bis ' + duelRank(rkA.next).name : 'Höchster Rang!'}</small></div></div>
    <div class="rr-pills">${pills.map(([ic, t, c], i) => `<span class="rr-pill ${c}" style="animation-delay:${0.2 + i * 0.15}s">${ico(ic)} ${t}</span>`).join('')}</div>
    <div class="flex rr-quote">${faceImg(o.id, 34)}<i>„${esc(oppQuote(o.id, win ? 'lose' : 'win'))}“</i></div>
    <div class="flex"><button class="btn gray" data-act="duelClose">Fertig</button><button class="btn" data-act="duelOpen">Auto wechseln</button><span class="sp"></span><button class="btn green big" data-act="duelFind">${ico('duel')} Nächstes Duell ›</button></div></div>`, true);
  if (up) { try { sfx('goal'); } catch (e) { /* egal */ } }
  updateTopbar(true);
}
ACTIONS.duelClose = () => { DUEL = null; closeModal(); };

// ---------- Aussehen ----------
(() => {
  const st = document.createElement('style');
  st.textContent = `
  .duel .du-sub{font-size:11px;color:var(--muted,#94b0c2);margin-left:6px;font-family:inherit}
  .du-rankcard{display:flex;gap:10px;align-items:center;background:linear-gradient(90deg,color-mix(in srgb,var(--rc) 22%,#1a1c2c),#1a1c2c);border:2px solid var(--rc);padding:8px 10px;margin:6px 0}
  .du-badge{font-family:'Press Start 2P',monospace;font-size:10px;color:#1a1c2c;background:var(--rc);padding:8px 8px;box-shadow:inset -2px -2px 0 rgba(0,0,0,.3);white-space:nowrap}
  .du-rinfo{flex:1;min-width:0}.du-rinfo small{color:#94b0c2;display:block;margin-top:3px}
  .du-rbar{height:6px;background:#0d0f1a;margin-top:4px}.du-rbar i{display:block;height:100%;background:var(--rc)}
  .du-how{display:flex;flex-wrap:wrap;gap:4px 12px;margin:6px 2px;font-size:12px;color:var(--text)}
  .du-how span{display:flex;gap:5px;align-items:center}
  .du-cars{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px;max-height:46vh;overflow:auto;padding:2px}
  .du-car{background:#262b44;border:2px solid #333c57;padding:5px;cursor:pointer;transition:transform .12s,border-color .12s}
  .du-car:hover{transform:translateY(-2px);border-color:#566c86}
  .du-car.sel{border-color:#ffcd75;box-shadow:0 0 0 2px rgba(255,205,117,.35),0 0 14px rgba(255,205,117,.25)}
  .du-pic{background:linear-gradient(#41a6f6,#a8d8f0 68%,#566c86 68%)}
  .du-pic img,.du-cv{width:100%;display:block;image-rendering:pixelated}
  .du-cv{background:linear-gradient(#41a6f6,#a8d8f0 68%,#566c86 68%)}
  .du-nm{font-weight:bold;margin-top:4px;color:#f4f4f4}.du-tag{font-size:11px;color:#94b0c2;margin-bottom:3px}
  .du-stat{display:flex;align-items:center;gap:6px;font-size:11px;color:#94b0c2;margin:2px 0}.du-stat span{width:58px}
  .du-stat b{flex:1;height:6px;background:#0d0f1a;display:block}.du-stat i{display:block;height:100%}
  .du-good{font-size:11px;color:#ffcd75;margin-top:4px;display:flex;gap:4px;align-items:center}
  .du-mm{text-align:center;padding:14px 0}
  .du-mmt{font-family:'Press Start 2P',monospace;font-size:13px;color:#ffcd75;margin:6px 0 12px;text-align:center}
  .du-dots3 i{font-style:normal;animation:duBlink 1s infinite}.du-dots3 i:nth-child(2){animation-delay:.2s}.du-dots3 i:nth-child(3){animation-delay:.4s}
  @keyframes duBlink{0%,100%{opacity:.2}50%{opacity:1}}
  .du-radar{width:120px;height:120px;margin:0 auto;border-radius:50%;border:2px solid #38b764;position:relative;overflow:hidden;background:radial-gradient(#1a3a2a,#0d1a14)}
  .du-radar:before{content:'';position:absolute;inset:28px;border-radius:50%;border:1px solid rgba(56,183,100,.5)}
  .du-sweep{position:absolute;inset:0;background:conic-gradient(rgba(167,240,112,.55),transparent 25%);animation:duSpin 1s linear infinite}
  @keyframes duSpin{to{transform:rotate(360deg)}}
  .du-mmn{margin-top:10px;color:#94b0c2;font-size:12px;min-height:16px}
  .du-vsrow{display:flex;align-items:center;gap:8px}
  .du-pl{flex:1;text-align:center;background:#262b44;border:2px solid #333c57;padding:6px;min-width:0}
  .du-pl b{display:block;margin-top:4px}.du-pl small{display:block}
  .du-plh{display:flex;gap:6px;align-items:center;justify-content:center;font-weight:bold;margin-bottom:4px;min-height:30px}
  .du-vsx,.du-round{font-family:'Press Start 2P',monospace;color:#ef7d57;text-shadow:2px 2px 0 #000}
  .du-vsx{font-size:16px}
  .du-round{font-size:20px;text-align:center;margin:8px 0;animation:duPop .4s ease-out}
  @keyframes duPop{0%{transform:scale(2.2);opacity:0}100%{transform:scale(1);opacity:1}}
  .du-scorebar{display:flex;align-items:center;justify-content:center;gap:12px;margin:6px 0;font-weight:bold}
  .du-scorebar b{font-family:'Press Start 2P',monospace;font-size:18px;color:#f4f4f4;background:#0d0f1a;padding:6px 10px}
  .du-scorebar span{flex:1;text-align:center;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .du-slot{overflow:hidden;padding:3px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 10px;align-items:center;margin:10px 0}
  .du-lab{font-size:10px;color:#94b0c2;letter-spacing:1px}
  .du-reel{background:#0d0f1a;border:2px solid #333c57;padding:9px 10px;font-family:'Press Start 2P',monospace;font-size:11px;color:#94b0c2;min-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
  .du-reel.lock{color:#ffcd75;border-color:#ffcd75;animation:duLock .35s ease-out}
  @keyframes duLock{0%{transform:scale(1.06);background:#3a3420}100%{transform:none;background:#0d0f1a}}
  .du-hint{min-height:18px;color:var(--text);text-align:center;margin:4px 0 8px}
  .du-times{display:flex;gap:6px;margin:6px 0}.du-times div{flex:1;text-align:center;background:#262b44;padding:6px;border:2px solid #333c57}
  .du-times div.w{border-color:#a7f070}.du-times small{display:block;color:#94b0c2}.du-times b{font-size:16px}
  .du-margin{text-align:center;color:#94b0c2;margin:2px 0 4px}.du-margin b{color:#ffcd75}
  .du-dotrow{display:flex;gap:8px;justify-content:center;margin:4px 0 8px}
  .du-dot{width:14px;height:14px;background:#333c57;border:2px solid #0d0f1a}.du-dot.w{background:#a7f070}.du-dot.l{background:#ff4b55}
  .du-hist{margin:6px 0}.du-hrow{display:grid;grid-template-columns:28px 1fr auto;gap:2px 8px;align-items:center;background:#262b44;margin:3px 0;padding:5px 8px;border-left:4px solid #ff4b55}
  .du-hrow.w{border-left-color:#a7f070}.du-hrow small{grid-column:2;color:#94b0c2}.du-hrow i{grid-row:1/3;grid-column:3;font-style:normal;font-weight:bold}
  .du-hrow.w i{color:#a7f070}.du-hrow.l i{color:#ff7b8a}.du-hrow span{grid-row:1/3;color:#94b0c2}
  .du-foot{position:sticky;bottom:-14px;background:linear-gradient(transparent,var(--panel) 35%);padding:10px 0 4px;margin-top:4px;z-index:2}
  @media (max-height:520px){.du-cars{max-height:none;overflow:visible;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}.du-how{display:none}.du-rankcard{padding:4px 8px;margin:2px 0}}
  @media (max-width:560px){.du-cars{grid-template-columns:1fr 1fr}.du-scorebar b{font-size:14px}.du-round{font-size:15px}.du-vsx{font-size:12px}}
  `;
  document.head.appendChild(st);
})();
