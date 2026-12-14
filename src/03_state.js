/* =============================================================================
   Teil 3: Spielzustand, Speichern, Werte-Berechnung (Motor/Auto), Fahrphysik
   ============================================================================= */
const SAVE_KEY = 'autotycoon_save_v1';
const DAY_SEC = 3;          // Echtzeit-Sekunden pro Spieltag bei 1x
const RW = 0.32;            // Reifenradius in Metern
let S = null;               // aktueller Spielstand
/** Speicherplatz des angemeldeten Kontos */
const curSaveKey = () => (typeof AUTH_USER !== 'undefined' && AUTH_USER) ? SAVE_KEY + ':' + AUTH_USER : SAVE_KEY;

function defaultInterior() {
  return { tier: 'basic', seats: 'cloth', seatColor: '#2a2a30', steer: 'standard', dash: 'analog', ambient: 'none', cage: false };
}
function defaultDesign() {
  return { id: null, name: 'Piccolo', cls: 'small', body: 'hatch3', engineId: 'e1', color: '#b13e53', color2: '#f4f4f4', stripe: 'none',
    paint: 'gloss', rim: 'steel', rimColor: '#c8ccd4', tire: 1, spoiler: 'none', lip: 'none', skirts: 'none', diffuser: 'none', ride: 0,
    tint: 1, number: 0, numStyle: 'circle', sticker: 'none', kit: 'none', glow: 'none', banner: false, interior: defaultInterior(), price: 0 };
}
function defaultEngine() {
  return { id: null, name: 'Ecoline 1.2', type: 'i4', disp: 1.2, ind: 'none', mat: 'steel', exh: 'stock', nos: 'none', gears: 5, ratio: 'normal', motors: 1 };
}
function newModelStats() { return { prod: 0, sold: 0, rev: 0, cost: 0, recent: [] }; }

/** Neues Spiel anlegen */
function newState(company) {
  const e1 = defaultEngine(); e1.id = 'e1';
  const m1 = defaultDesign(); m1.id = 'm1'; m1.stat = newModelStats(); m1.created = 0;
  const st = {
    v: 1, company: company || 'Pixel Motors', money: 60000, gems: 50, level: 1, xp: 0, rp: 3, rep: 10, day: 0, speed: 1,
    techs: [], engines: [e1], models: [m1],
    draft: null, engDraft: null,
    factory: { stage: 0, lines: [newLine('m1')], speed: 0, wh: 0, qc: 0 },
    stock: { m1: 0 }, campaigns: [], mods: [],
    stats: { sold: 0, produced: 0, races: 0, wins: 0, revenue: 0, best14: 0, best18: 0, react: 0, adsRun: {}, designs: 0, beat: {} },
    ach: [], hist: [], log: [], nextEvent: 20, tutorial: true
  };
  S = st;
  m1.price = Math.round(computeCar(m1).value / 100) * 100;
  st.draft = clone(m1); st.draft.id = null; st.draft.name = 'Neues Modell';
  st.engDraft = clone(e1); st.engDraft.id = null; st.engDraft.name = 'Neuer Motor';
  return st;
}
function newLine(modelId) { return { modelId: modelId || null, qty: 10, done: 0, prog: 0, paid: false, active: false, stall: '' }; }

// ---------- Speichern / Laden ----------
function saveGame() {
  if (!S) return false;
  try { localStorage.setItem(curSaveKey(), JSON.stringify(S)); return true; } catch (e) { return false; }
}
function loadGame() {
  try {
    const raw = localStorage.getItem(curSaveKey());
    if (!raw) return null;
    const st = JSON.parse(raw);
    if (!st || st.v !== 1 || !Array.isArray(st.models)) return null;
    // fehlende Felder ergänzen (robust gegen alte Stände)
    st.models.forEach(m => { m.stat = m.stat || newModelStats(); m.interior = Object.assign(defaultInterior(), m.interior || {}); });
    st.draft = Object.assign(defaultDesign(), st.draft || {}); st.draft.interior = Object.assign(defaultInterior(), st.draft.interior || {});
    st.engDraft = Object.assign(defaultEngine(), st.engDraft || {});
    st.stats = Object.assign({ sold: 0, produced: 0, races: 0, wins: 0, revenue: 0, best14: 0, best18: 0, react: 0, adsRun: {}, designs: 0, beat: {} }, st.stats || {});
    if (st.gems == null) st.gems = 50;
    st.mods = st.mods || []; st.campaigns = st.campaigns || []; st.ach = st.ach || []; st.hist = st.hist || []; st.stock = st.stock || {};
    return st;
  } catch (e) { return null; }
}
function wipeSave() { try { localStorage.removeItem(curSaveKey()); } catch (e) { /* ignorieren */ } }

// ---------- Forschung & Boni ----------
const has = id => !id || (S && S.techs.includes(id));
function bonus(key) {
  let v = 0;
  if (!S) return 0;
  for (const id of S.techs) { const t = TECH[id]; if (t && t.fx && t.fx[key]) v += t.fx[key]; }
  return v;
}
/** aktive Ereignis-Modifikatoren aufsummieren */
function modSum(key) {
  if (!S) return 0;
  let v = 0;
  for (const m of S.mods) if (m.until > S.day && m[key]) v += m[key];
  return v;
}
const classUnlocked = cls => has(CLASSES[cls].tech);
const bodyUnlocked = id => has(BODIES[id].tech);
function techLabel(id) { if (String(id).startsWith('shop_')) return 'Shop (Diamanten)'; const t = TECH[id]; return t ? `${t.name} (Lvl ${t.lvl})` : ''; }

// ---------- Motorwerte ----------
const getEngine = id => S.engines.find(e => e.id === id) || S.engines[0];

/** Berechnet alle Kennwerte eines Motors inkl. Drehmomentkurve und Getriebe */
function computeEngine(e) {
  const T = ENGINE_TYPES[e.type] || ENGINE_TYPES.i4;
  const isEV = e.type === 'ev', isHy = e.type === 'hybrid';
  const ind = isEV ? INDUCTIONS.none : (INDUCTIONS[e.ind] || INDUCTIONS.none);
  const mat = MATERIALS[e.mat] || MATERIALS.steel;
  const exh = isEV ? EXHAUSTS.stock : (EXHAUSTS[e.exh] || EXHAUSTS.stock);
  const nos = isEV ? NOS_TYPES.none : (NOS_TYPES[e.nos] || NOS_TYPES.none);
  const HK = (!isEV && !isHy && typeof HYBRID_KITS !== 'undefined' && e.hyb && e.hyb !== 'none' && HYBRID_KITS[e.hyb]) || null;   // Hybrid-Modul am Verbrenner
  const ER = isEV && typeof EV_REV !== 'undefined' ? (EV_REV[e.evrev] || EV_REV.std) : null;               // Drehzahl der E-Motoren
  const motors = clamp(e.motors | 0 || 1, 1, EV_MOTORS.length - 1);
  const disp = clamp(+e.disp || T.dmin, T.dmin, T.dmax);
  const psMul = 1 + bonus('psMul');
  let ps, psE = HK ? HK.kw * 1.36 : 0;
  if (isEV) ps = disp * T.ppl * EV_MOTORS[motors];
  else ps = disp * T.ppl * ind.mul * exh.mul + (isHy ? 90 + disp * 20 : 0);   // Hybrid: E-Motor legt Leistung drauf
  ps = Math.round(ps * psMul * (e.wearMul || 1));          // wearMul: Leistungsverlust bei Gebrauchtwagen
  psE = Math.round(psE * psMul * (e.wearMul || 1));
  const psIce = ps; ps += psE;
  // Gewicht
  let weight = (T.w0 + disp * T.wpl) * (isEV ? 1 : mat.wm) + ind.w + exh.w + nos.w + (HK ? HK.w : 0);
  if (isEV) weight += disp * 5.2 * (has('eng_evsolid') ? 0.6 : 1) + (motors - 1) * 35;         // Batterie + Motoren
  // Drehzahl
  const red = Math.round(isEV ? (ER ? ER.red : T.red) : (T.red + ind.red) * mat.red);
  const idle = isEV ? 0 : 900;
  const u0 = isEV ? 3600 / red : isHy ? 0.4 : ind.u0;            // E-Motor: volle Leistung schon ab ~60 km/h (Eckdrehzahl), darunter riesiges Drehmoment
  // Normierte Drehmomentkurve f(u), u = rpm/red
  // Unter dem Drehmoment-Maximum wie bisher; darüber fällt es so ab, dass die LEISTUNG bei ~90 % der Drehzahlgrenze
  // am grössten ist und bis zum Begrenzer fast oben bleibt – Schalten kurz vor Rot ist damit wirklich optimal.
  const kHi = 1 / (Math.pow(0.9 - u0, 2) + 1.8 * (0.9 - u0));
  const fIce = u => Math.max(0.25, u <= u0 ? 1 - 1.15 * Math.pow(u - u0, 2) / Math.pow(Math.max(u0, 1 - u0), 2) * 0.55 : 1 - kHi * Math.pow(u - u0, 2));
  // Hybrid: der E-Motor füllt den unteren Drehzahlbereich (volles Drehmoment ab Standgas, kein Turboloch)
  const f = isEV ? (u => u < u0 ? 1 : u0 / u) : isHy ? (u => Math.max(fIce(u), u < 0.5 ? 0.92 : 0.92 - (u - 0.5) * 1.2)) : fIce;
  let best = 0, bestU = 0.8;
  for (let u = 0.1; u <= 1.0001; u += 0.01) { const p = f(u) * u; if (p > best) { best = p; bestU = u; } }
  const redRad = red * Math.PI / 30;
  // Verbrenner-Kurve + E-Motor des Hybrid-Moduls (volles Drehmoment unten, darüber konstante Leistung)
  const tqIce = psIce * 735.5 / (best * redRad), tqE = psE * 735.5 / (0.35 * redRad);
  const torque = rpm => { const u = clamp(rpm / red, 0.05, 1.05); return tqIce * f(u) + (psE ? tqE * (u < 0.35 ? 1 : 0.35 / u) : 0); };
  let tqPeak = 0; for (let u = 0.05; u <= 1.0001; u += 0.01) tqPeak = Math.max(tqPeak, torque(u * red));
  // Getriebe
  const ratioSet = RATIOS[e.ratio] || RATIOS.normal;
  let ratios, final;
  const gears = isEV ? 1 : clamp(e.gears | 0, 4, 10);
  if (isEV) { ratios = [1]; final = ratioSet.ev; }
  else {
    final = ratioSet.final;
    const g1 = 3.45, gn = gears >= 9 ? 0.58 : gears >= 7 ? 0.64 : gears >= 6 ? 0.7 : 0.78;
    ratios = []; for (let i = 0; i < gears; i++) ratios.push(g1 * Math.pow(gn / g1, i / (gears - 1)));
  }
  const shiftTime = (has('tun_dct') ? 0.08 : 0.24 - gears * 0.008) * (e.shiftMul || 1);
  // Verbrauch (l/100 km bzw. kWh/100 km bei 1300 kg)
  let cons = isEV ? 13 + ps * 0.009 : (2.2 + disp * 1.9 * ind.cons + psIce * 0.004) * (isHy ? 0.55 : 1) * (HK ? HK.cons : 1);
  // Zuverlässigkeit
  let rel = T.rel - ind.rel + mat.rel - exh.rel - nos.rel - Math.max(0, ps / Math.max(1, disp) - 120) * (isEV ? 0 : 0.05) + bonus('rel') - (HK ? HK.rel : 0);
  rel = clamp(Math.round(rel), 20, 99);
  // Kosten
  let cost = (T.cost + disp * T.cpl) * (isEV ? 1 : mat.cm) + ind.cost + exh.cost + nos.cost + (isEV ? (motors - 1) * 3500 : gears * 250) + (HK ? HK.cost : 0) + (ER ? ER.cost : 0);
  if (isHy) cost += 2500;
  cost *= ECON_K;
  const key = engKey(e);
  return {
    key, ps, nm: Math.round(tqPeak), red, idle, weight: Math.round(weight), cons, rel, cost: Math.round(cost), torque, peakU: bestU,
    isEV, gears, ratios, final, shiftTime, nos: nos.mul ? { mul: nos.mul, dur: nos.dur } : null, type: e.type, cyl: T.cyl, disp,
    ind: isEV ? 'none' : (INDUCTIONS[e.ind] ? e.ind : 'none'), indMul: ind.mul,
    lag: isEV ? 0 : ind.lag || 0, psE, eShare: ps ? psE / ps : 0, hyb: HK ? e.hyb : 'none', hyAwd: !!(HK && HK.awd), motors
  };
}

// ---------- Autowerte ----------
/** Berechnet sämtliche Werte eines Autodesigns (inkl. simulierter Fahrleistungen) */
function computeCar(d, engOverride) {
  const B = BODIES[d.body] || BODIES.hatch3;
  const eDef = engOverride || getEngine(d.engineId);
  const E = computeEngine(eDef);
  const I = Object.assign(defaultInterior(), d.interior || {});
  const tier = INT_TIERS[I.tier] || INT_TIERS.basic, seat = SEATS[I.seats] || SEATS.cloth, steer = STEER[I.steer] || STEER.standard, dash = DASHES[I.dash] || DASHES.analog;
  const sp = SPOILERS[d.spoiler] || SPOILERS.none, lip = LIPS[d.lip] || LIPS.none, sk = SKIRTS[d.skirts] || SKIRTS.none, df = DIFFUSERS[d.diffuser] || DIFFUSERS.none;
  const rim = RIMS[d.rim] || RIMS.steel, tire = TIRES[clamp(d.tire | 0, 0, 6)], paint = PAINTS[d.paint] || PAINTS.gloss;
  const tt = TIRE_TYPES[d.tireType] || TIRE_TYPES.street;
  const cage = I.cage && has('int_rollcage');
  // Gewicht
  const bodyW = B.w * (1 + bonus('wMul'));
  const kit = KITS[d.kit] || KITS.none, glow = d.glow && d.glow !== 'none';
  const weight = Math.round((bodyW + E.weight + tier.w + seat.w + dash.w + sp.w + lip.w + sk.w + df.w + kit.w + (rim.w + tire.w) * 4 + (cage ? 28 : 0) + (I.ambient !== 'none' ? 2 : 0) + (glow ? 3 : 0)) * (d.wAdj || 1));
  // Aerodynamik
  const cd = Math.max(0.2, (B.cd + sp.cd + lip.cd + sk.cd + df.cd + d.ride * 0.003) * (1 + bonus('cdMul')));
  const cl = sp.df + lip.df + df.df + kit.df;
  // Grip
  // Drag-Radial-Forschung hilft nur mit Drag-Reifen (Radial/Slick), nicht mit Strassenreifen
  const dragTire = tt === TIRE_TYPES.radial || tt === TIRE_TYPES.slick || tt === TIRE_TYPES.pro;
  const grip = 0.92 + tire.grip + tt.grip + bonus('grip') - (!dragTire && has('tun_radials') ? 0.1 : 0) + (-d.ride) * 0.006 + cl * 0.15 + (d.gripAdj || 0) + (E.isEV ? 0.09 : 0);   // E-Motor regelt Schlupf tausendmal pro Sekunde
  // Antrieb & Gewichtsverteilung (statisch angetriebener Anteil)
  // E-Autos (ab Mittelklasse) und Hybride: zusätzlicher E-Motor an der zweiten Achse = Allrad
  const drive = (E.isEV && eDef.evAxle !== 'rear' && ((B.cls !== 'small' && B.cls !== 'family') || (E.motors | 0) >= 2)) || E.type === 'hybrid' || E.hyAwd ? 'AWD' : B.drive;
  const wd = drive === 'AWD' ? 1 : drive === 'FWD' ? 0.62 : (B.eng === 'rear' ? 0.62 : B.eng === 'mid' ? 0.58 : 0.48);
  // Komfort, Sicherheit, Zuverlässigkeit
  const exh = E.isEV ? EXHAUSTS.stock : (EXHAUSTS[eDef.exh] || EXHAUSTS.stock);
  const comfort = clamp(Math.round(B.comfort + tier.comfort + seat.comfort + steer.comfort + dash.comfort + tire.comfort + tt.comfort + d.ride * 2 + exh.comfort
    - (cage ? 10 : 0) + (I.ambient !== 'none' ? 3 : 0) + (E.isEV ? 4 : 0)), 0, 100);
  const safety = clamp(Math.round(B.safety + bonus('safety') + (cage ? 8 : 0) + (weight - 1200) * 0.01), 0, 100);
  const qc = S ? S.factory.qc : 0;
  const rel = clamp(Math.round(E.rel * 0.85 + 8 + qc * 3), 0, 100);
  const style = clamp(Math.round(B.style + paint.style + rim.style + sp.style + (STICKERS[d.sticker] || STICKERS.none).style + (d.stripe !== 'none' ? 3 : 0) + kit.style + tt.style + (glow ? 6 : 0) + (d.banner ? 2 : 0)
    + (lip.df ? 2 : 0) + (sk.w ? 2 : 0) + (-d.ride) * 1.5 + tire.inch * 0.3 - 4), 0, 100);
  const cons = E.cons * Math.pow(weight / 1300, 0.5) * (1 + (cd - 0.3));
  // Produktionskosten
  const costMul = 1 + bonus('costMul') + modSum('cost');
  const partsCost = sp.cost + lip.cost + sk.cost + df.cost + (rim.cost + tire.cost + tt.cost) * 4 + paint.cost + tier.cost + seat.cost + steer.cost + dash.cost
    + (cage ? 2500 : 0) + (I.ambient !== 'none' ? 400 : 0) + (d.stripe !== 'none' ? 250 : 0) + (d.sticker !== 'none' ? 150 : 0) + kit.cost + (glow ? 600 : 0) + (d.banner ? 80 : 0);
  const prodCost = Math.round(((B.cost + partsCost) * ECON_K + E.cost) * costMul);   // E.cost ist schon umgerechnet
  const car = {
    tc: has('tun_tc2') ? 1.01 : has('tun_tc') ? 1.05 : E.isEV ? 1.04 : 1.15, kgps: E.ps ? weight / E.ps : 99,
    B, E, weight, mass: weight + 75, ps: E.ps, nm: E.nm, cd, area: B.area, cl, grip, drive, wd, comfort, safety, rel, style, cons,
    prac: B.prac, prodCost, cls: B.cls, isEV: E.isEV, interior: I, nos: E.nos, launch: tt.launch + (E.isEV ? 0.12 : 0), tireWet: tt.wet, tireType: d.tireType || 'street'
  };
  // Fahrleistungen simulieren
  const perf = simulateRun(car);
  Object.assign(car, perf);
  car.top = topSpeed(car);
  // Kundengruppen-Bewertung
  car.engKey = engKey(eDef);
  car.score = scoreCar(car, d);
  const q = Math.max(car.score.family, car.score.sport, car.score.hyper) / 100;
  // Marktwert: Alltagsautos ~10–50 % über Herstellkosten; bei Sport-/Supersportwagen ist der Aufschlag kleiner als früher
  // (echte Hersteller: 20–50 %), sonst wird man im späten Spiel unrealistisch schnell reich
  const mk = { sport: [1.06, 0.36, 0], super: [1.05, 0.3, 0.08], hyper: [1.05, 0.3, 0.18] }[B.cls] || [1.08, 0.45, 0];
  car.value = Math.round(prodCost * (mk[0] + mk[1] * q + mk[2]));
  return car;
}

/** Punkte je Kundengruppe (0..100) */
function scoreCar(c, d) {
  const econ = c.isEV ? clamp(100 - (c.cons - 12) * 3.5, 0, 100) : clamp(100 - (c.cons - 4) * 9, 0, 100);
  const fuelW = 0.25 * (1 + modSum('fuel'));
  const tier = c.interior.tier;
  const fam = (0.3 * c.safety + fuelW * econ + 0.2 * c.comfort + 0.15 * c.rel + 0.12 * c.prac) / (0.77 + fuelW) * 1.05
    + (tier === 'luxus' ? 6 : tier === 'komfort' ? 3 : tier === 'race' ? -12 : 0) - Math.max(0, c.ps - 350) * 0.03;
  const power = clamp(c.ps / 6, 0, 100), accel = clamp((14 - c.t100) / 10.5 * 100, 0, 100), spd = clamp((c.top - 150) / 200 * 100, 0, 100);
  const handling = clamp((c.grip - 0.85) * 220, 0, 100);
  const sport = 0.28 * power + 0.25 * accel + 0.2 * spd + 0.17 * c.style + 0.1 * handling + (tier === 'race' ? 7 : 0) + (c.nos ? 3 : 0);
  const excl = { small: 0, family: 0, suv: 10, sport: 25, super: 65, hyper: 100 }[c.cls];
  const hpow = clamp(c.ps / 15, 0, 100), hacc = clamp((4.2 - c.t100) / 2.2 * 100, 0, 100), hspd = clamp((c.top - 280) / 150 * 100, 0, 100);
  const hyper = 0.27 * hpow + 0.22 * hacc + 0.13 * hspd + 0.15 * c.style + 0.18 * excl + 0.05 * c.comfort + (tier === 'luxus' ? 5 : 0);
  return { family: clamp(Math.round(fam), 0, 100), sport: clamp(Math.round(sport), 0, 100), hyper: clamp(Math.round(hyper), 0, 100) };
}

// ---------- Fahrphysik (für Simulation, KI und Drag Race) ----------
class Vehicle {
  constructor(car) { this.c = car; this.reset(); }
  reset() {
    const c = this.c;
    this.v = 0; this.x = 0; this.t = 0; this.gear = 1; this.rpm = c.E.isEV ? 0 : c.E.idle; this.shiftT = 0; this.slip = 0;
    this.nosT = 0; this.nosUsed = false; this.bonusT = 0; this.launched = false; this.locked = false; this.acc = 0;
    this.heat = 0.35; this.limiterT = 0; this.cut = false; this.limHit = false; this.wheelAng = 0; this.spin = 0; this.lastShift = ''; this.boost = 0;
  }
  get ratio() { return this.c.E.ratios[this.gear - 1] * this.c.E.final; }
  rpmFromV() { return this.v / RW * this.ratio * 30 / Math.PI; }
  /** NOS zünden */
  fireNos() { if (this.c.nos && !this.nosUsed) { this.nosUsed = true; this.nosT = this.c.nos.dur; return true; } return false; }
  /** Hochschalten – liefert Bewertung 'perfect' | 'good' | 'early' | 'late' */
  shiftUp() {
    const E = this.c.E;
    if (this.gear >= E.ratios.length || this.shiftT > 0) return null;
    const u = this.rpm / E.red;
    let q = 'good';
    if (this.limiterT > 0.12) q = 'late';
    else if (u >= SHIFT_PERFECT) q = 'perfect';                  // kurz vor der roten Zone (bis in den Begrenzer)
    else if (u < 0.75) q = 'early';
    this.gear++; this.shiftT = E.shiftTime * (q === 'perfect' ? 0.6 : q === 'late' ? 1.6 : 1);
    this.boost *= 0.8;                                             // Schubumluftventil: etwas Ladedruck geht beim Schalten verloren
    if (q === 'perfect') this.bonusT = 1.2;
    this.limiterT = 0; this.cut = false; this.limHit = false; this.lastShift = q;
    return q;
  }
  shiftDown() { if (this.gear > 1 && this.shiftT <= 0) { this.gear--; this.shiftT = this.c.E.shiftTime; this.cut = false; this.limHit = false; this.limiterT = 0; return true; } return false; }
  /** Ein Physikschritt. inp = { thr: 0..1, clutch: bool, burnout: bool } */
  step(dt, inp) {
    const c = this.c, E = c.E, g = 9.81, m = c.mass;
    const thr = clamp(inp.thr || 0, 0, 1);
    this.t += dt;
    if (this.nosT > 0) this.nosT -= dt;
    if (this.bonusT > 0) this.bonusT -= dt;
    const nosMul = this.nosT > 0 ? 1 + c.nos.mul : 1;
    const turbo = !!E.lag;
    const spool = (bt, up) => { this.boost += (bt - this.boost) * clamp(dt * (bt > this.boost ? up : 4), 0, 1); };
    const bonusMul = this.bonusT > 0 ? 1.06 : 1;
    let Fdrive = 0;
    const rpmV = this.rpmFromV();
    const engaged = this.launched && !inp.clutch;
    if (!engaged || this.shiftT > 0) {
      // Kupplung getreten bzw. Schaltvorgang: Motor dreht frei
      if (this.shiftT > 0) {
        this.shiftT -= dt;
        this.rpm = lerp(this.rpm, Math.max(E.idle, rpmV), clamp(dt * 14, 0, 1));
      } else {
        const target = E.isEV ? 0 : E.idle + thr * (E.red - E.idle);
        this.rpm = lerp(this.rpm, target, clamp(dt * (target > this.rpm ? 2.2 : 2.6), 0, 1));   // langsam genug zum Dosieren
        if (this.rpm >= E.red * 0.995 && thr > 0.5) this.rpm = E.red * (0.96 + Math.random() * 0.03); // Begrenzer
      }
      // Turbo an der Linie vorspannen (Two-Step): hohe Drehzahl mit getretener Kupplung baut Teil-Ladedruck auf
      if (turbo) spool(this.shiftT > 0 ? this.boost : (thr > 0.5 && this.rpm / E.red > 0.45 ? 0.55 : 0), 1.5);
      this.slip = inp.burnout && thr > 0.3 ? 1 : Math.max(0, this.slip - dt * 3);
      if (inp.burnout && thr > 0.3) { this.heat = Math.min(1.1, this.heat + dt * 0.22 * thr * (has('tun_radials') ? 1.4 : 1)); this.spin = this.rpm; }
    } else {
      // Kupplung greift
      let eRpm = this.rpm, slipClutch = false;
      if (this.gear === 1 && eRpm > rpmV + 80 && !this.locked && !E.isEV) {
        slipClutch = true;
        // Kupplung schleift: der Fahrer hält die Drehzahl, bis das Auto nachkommt (sie sinkt nur langsam);
        // der Launch-Assistent hält sie fast konstant. Gas weg → Motor fällt schnell ab.
        eRpm = Math.max(rpmV, E.idle * 0.95, eRpm - dt * ((has('tun_launch') ? 250 : 700) + 9000 * (1 - thr)));
        if (eRpm - rpmV < 120) this.locked = true;
      } else { this.locked = true; eRpm = Math.max(rpmV, E.isEV ? 0 : E.idle * 0.95); }
      // Begrenzer wie in echt: ab der Drehzahlgrenze wird die Zündung abgeschaltet (Motor bremst leicht), knapp darunter
      // setzt sie wieder ein → das Auto hält die Geschwindigkeit, statt im Begrenzer weiter zu beschleunigen
      if (eRpm >= E.red) { this.cut = true; this.limHit = true; } else if (eRpm < E.red * 0.993) this.cut = false;
      if (this.limHit && eRpm >= E.red * 0.97) this.limiterT += dt; else { this.limiterT = 0; this.limHit = false; }
      eRpm = Math.min(eRpm, E.red);
      this.rpm = eRpm;
      // Ladedruck baut sich mit Last und Drehzahl verzögert auf (Turboloch); ohne Druck nur Saugerleistung
      if (turbo) spool(thr * clamp((eRpm / E.red - 0.25) / 0.35, 0, 1), E.lag);
      const es = E.eShare || 0, boostMul = turbo ? es + (1 - es) * (1 / E.indMul + (1 - 1 / E.indMul) * this.boost) : 1;   // E-Anteil kennt kein Turboloch
      let tq = this.cut ? -E.torque(E.red) * 0.12 : E.torque(eRpm) * thr * nosMul * bonusMul * boostMul;
      // Gas weg: Motorbremse (Verbrenner, stärker bei hoher Drehzahl) bzw. Rekuperation (E-Auto, schwindet unter ~10 km/h)
      if (!this.cut && thr < 0.05 && !slipClutch) tq = E.isEV ? -E.torque(eRpm) * 0.13 * clamp((this.v - 1) / 2, 0, 1) : -E.torque(E.red) * 0.15 * clamp(eRpm / E.red, 0.15, 1);
      if (slipClutch) tq *= 1 + clamp((eRpm - rpmV) / E.red, 0, 1) * 0.15;  // Schwungmasse gibt beim Einkuppeln etwas Energie ab
      // Antriebsverluste je Antriebsart – E-Antrieb ohne Getriebe und Kupplung verliert deutlich weniger
      Fdrive = tq * this.ratio * (E.isEV ? (c.drive === 'AWD' ? 0.9 : 0.93) : c.drive === 'AWD' ? 0.84 : c.drive === 'FWD' ? 0.9 : 0.88) * (E.auto ? 0.97 : 1) / RW;   // Wandler-Automatik: etwas Schlupf
      // drehende Motor- und Getriebeteile schlucken in kleinen Gängen einen Teil der Kraft – aber nur die Motorkraft,
      // nicht die Haftung der Reifen (sonst wären starke Autos am Start zu langsam)
      Fdrive /= 1 + (E.isEV ? 0.00035 : 0.0012) * this.ratio * this.ratio / 1.03;
    }
    // Traktion
    const transfer = clamp(this.acc / g, 0, 2) * 0.28;
    const wd = c.drive === 'AWD' ? 1 : c.drive === 'FWD' ? clamp(c.wd - transfer, 0.3, 1) : clamp(c.wd + transfer, 0, 0.95);
    const down = 0.5 * 1.2 * c.cl * c.area * this.v * this.v;
    const heatF = this.heat < 0.85 ? 0.82 + 0.25 * this.heat : 1.03 - (this.heat - 0.85) * 0.4;
    const Fmax = (c.grip + (c.launch || 0) * clamp(1 - this.v / 25, 0, 1)) * heatF * (m * g + down) * wd;   // Drag-Reifen: Zusatz-Grip beim Start
    if (c.tc && Fdrive > Fmax * c.tc) Fdrive = Fmax * c.tc;          // Traktionskontrolle regelt die Kraft an der Haftgrenze
    let F = Fdrive;
    if (Fdrive > Fmax) {
      // durchdrehende Reifen haften schlechter; eine Traktionskontrolle hält den Schlupf nahe am Optimum
      const over = (Fdrive - Fmax) / Fmax;
      this.slip = clamp(over, c.tc ? 0.02 : 0.15, 1); F = Fmax * (1 - 0.37 * clamp(over, 0, 1));
      this.heat = Math.min(1.1, this.heat + dt * 0.25 * this.slip);
      if (this.locked) this.rpm = Math.min(E.red, this.rpm + dt * 2500 * this.slip);
    } else this.slip = Math.max(0, this.slip - dt * 4);
    this.heat = Math.max(0.2, this.heat - dt * 0.012);
    const Faero = 0.5 * 1.2 * c.cd * c.area * this.v * this.v * AERO_K;
    const Froll = 0.013 * m * g * (this.v > 0.1 ? 1 : 0);
    const a = this.launched ? (F - Faero - Froll) / (m * 1.03) : 0;   // Räder drehen immer mit
    this.acc = a;
    this.v = Math.max(0, this.v + a * dt);
    this.x += this.v * dt;
    this.wheelAng += (this.v / RW + (this.slip > 0.1 ? this.slip * 40 : 0) + (!this.launched && inp.burnout && thr > 0.3 ? 45 : 0)) * dt;
  }
}

/** Automatische Fahrt (perfekter Fahrer) für 0–100, 1/8 und 1/4 Meile */
const _simCache = new Map();
/** Rennsimulation (teuer) – Ergebnis pro Fahrzeug-Kennwerten zwischenspeichern */
function simulateRun(car, launchU, opt = {}) {
  const E = car.E, key = [car.ps, car.nm, car.weight, car.mass, car.cd, car.area, car.cl, car.grip, car.drive, car.wd, car.tc, E.red, E.idle, E.peakU, E.type, E.disp, E.ratios.join(','), E.final, E.shiftTime, E.ind, car.nos ? car.nos.mul + ':' + car.nos.dur : 0,
    launchU, opt.heat, opt.nos, has('tun_radials') ? 1 : 0, car.launch || 0, E.auto ? 'A' : '', has('tun_launch') ? 'L' : ''].join('|');
  const hit = _simCache.get(key); if (hit) return hit;
  const res = simulateRunRaw(car, launchU, opt);
  if (_simCache.size > 600) _simCache.delete(_simCache.keys().next().value);
  _simCache.set(key, res);
  return res;
}
function simulateRunRaw(car, launchU, opt = {}) {
  const E = car.E;
  const tries = launchU != null ? [launchU] : E.isEV ? [0] : [0.3, 0.42, 0.55, 0.7];
  let best = null;
  for (const lu of tries) {
    const v = new Vehicle(car); v.heat = opt.heat != null ? opt.heat : 0.8; v.boost = E.lag ? 0.55 : 0;
    v.rpm = E.isEV ? 0 : E.idle + lu * (E.red - E.idle); v.launched = true;
    let t100 = 0, t18 = 0, t14 = 0, trap18 = 0, trap14 = 0;
    const dt = 1 / 120;
    for (let i = 0; i < 120 * 45; i++) {
      if (opt.nos && v.t > 0.3) v.fireNos();
      v.step(dt, { thr: v.slip > 0.3 ? 0.8 : 1, clutch: false });            // guter Fahrer: Gas leicht lupfen, wenn die Reifen durchdrehen
      if (!E.isEV && v.rpm >= E.red * 0.95 && v.shiftT <= 0 && v.gear < E.ratios.length) v.shiftUp();
      if (!t100 && v.v >= 27.78) t100 = v.t;
      if (!t18 && v.x >= 201.17) { t18 = v.t; trap18 = v.v * 3.6; }
      if (!t14 && v.x >= 402.34) { t14 = v.t; trap14 = v.v * 3.6; }
      if (t14 && t100) break;
    }
    const r = { t100: t100 || 45, t18: t18 || 45, t14: t14 || 45, trap18, trap14, launchU: lu };
    if (!best || r.t14 < best.t14) best = r;
  }
  return best;
}

/** Höchstgeschwindigkeit: grösstes v, bei dem Antriebskraft ≥ Widerstand */
function topSpeed(car) {
  const E = car.E, m = car.mass;
  let top = 0;
  for (let kmh = 20; kmh <= 720; kmh += 1) {
    const v = kmh / 3.6;
    let fAvail = 0;
    for (const r of E.ratios) {
      const rpm = v / RW * r * E.final * 30 / Math.PI;
      if (rpm > E.red) continue;
      fAvail = Math.max(fAvail, E.torque(Math.max(rpm, E.idle)) * r * E.final * 0.88 / RW);
    }
    const fRes = 0.5 * 1.2 * car.cd * car.area * v * v * AERO_K + 0.013 * m * 9.81 + 0.5 * 1.2 * car.cl * car.area * v * v * 0.08;
    if (fAvail >= fRes) top = kmh; else if (top) break;
  }
  return top;
}

/** Werte eines gespeicherten Modells (gecacht, solange sich Forschung/QK nicht ändern) */
const _carCache = new Map();
function carOf(m) {
  const eng = getEngine(m.engineId);
  // Verkaufszahlen, Bewertungen und Qualitätsakten ändern das Auto nicht – nicht in den Cache-Schlüssel
  const key = JSON.stringify([m, eng, S.techs.length, S.factory.qc, S.mods.filter(x => x.until > S.day && (x.cost || x.fuel)).length], (k, v) => (k === 'stat' || k === 'rev' || k === 'qual' ? undefined : v));
  let c = _carCache.get(m.id);
  if (c && c.key === key) return c.car;
  const car = computeCar(m);
  _carCache.set(m.id, { key, car });
  return car;
}

// ---------- XP / Level ----------
const xpNeed = l => Math.round(80 * Math.pow(l, 1.5));
const rpGain = l => 2 + Math.floor(l / 5);
function addXP(n) {
  if (!S || n <= 0) return;
  if (S.boost && S.boost.xpUntil > S.day) n *= 2;
  n *= prestigeMul();          // Shop-Booster: doppelte XP
  S.xp += Math.round(n);
  let ups = 0;
  while (S.xp >= xpNeed(S.level)) { S.xp -= xpNeed(S.level); S.level++; const g = rpGain(S.level); S.rp += g; ups += g; }
  if (ups) { showLevelUp(S.level, ups); checkAchievements(); unlockNotice(); }
}
function addRep(n) {
  if (n > 0) n *= (1 + bonus('repGain')) * Math.max(0.12, 1 - S.rep / 100 * 0.88);   // je höher der Ruf, desto schwerer wird es
  S.rep = clamp(S.rep + n, 0, 100);
}
