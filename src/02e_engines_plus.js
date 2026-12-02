/* =============================================================================
   Teil 2e: Motoren-Ausbau
   - neue Motoren: Reihen-3, Reihen-5, V16 (bis 12 Liter)
   - Hybrid-Module für JEDEN Verbrenner (Mild, Voll, Performance, Hyper mit
     3 E-Motoren) – z. B. V16 + Hyper-Hybrid. E-Leistung kommt voll dazu,
     ab Voll-Hybrid mit E-Allrad.
   - E-Antrieb: bis 6 Motoren, 800-Volt (200 kW) und Feststoff-Akku (300 kW,
     leichter), Hochdrehzahl-Motoren (26 000 / 32 000 U/min = mehr Topspeed)
   - Aufladung: Twincharger, E-Turbo (ohne Loch), Quad-Turbo
   - Material: Schmiedeteile, Magnesium · NOS Stufe 3 · bis 10 Gänge
   - Übersetzung „Extra lang“ für Topspeed
   ============================================================================= */
/** Einträge eines Objekts in neuer Reihenfolge (die Knöpfe im Motor-Designer folgen ihr) */
function reorderObj(obj, order) {
  const tmp = Object.assign({}, obj);
  for (const k of Object.keys(obj)) delete obj[k];
  for (const k of order) if (tmp[k]) obj[k] = tmp[k];
  for (const k of Object.keys(tmp)) if (!obj[k]) obj[k] = tmp[k];
}
Object.assign(ENGINE_TYPES, {
  i3:  { name: 'Reihe-3', cyl: 3,  dmin: 0.9, dmax: 1.6,  ppl: 80,  w0: 70,  wpl: 14, red: 6800, cost: 1400,   cpl: 450,  rel: 87, tech: null },
  i5:  { name: 'Reihe-5', cyl: 5,  dmin: 2.0, dmax: 3.0,  ppl: 84,  w0: 115, wpl: 15, red: 7000, cost: 4000,   cpl: 700,  rel: 86, tech: 'eng_i5' },
  v16: { name: 'V16',     cyl: 16, dmin: 8.0, dmax: 12.0, ppl: 102, w0: 320, wpl: 19, red: 8200, cost: 140000, cpl: 9000, rel: 72, tech: 'eng_v16' }
});
ENGINE_TYPES.ev.dmax = 300;                                   // absolute Grenze; im Designer je nach Forschung 120/200/300
reorderObj(ENGINE_TYPES, ['i3', 'i4', 'i5', 'i6', 'rotary', 'flat6', 'v6', 'v8', 'v10', 'v12', 'w16', 'v16', 'hybrid', 'ev']);
ENGINE_TYPES.hybrid.name = 'Klassik-Hybrid 4-Zyl.';
/** Antriebsart eines Motors: Verbrenner, Hybrid (beliebiger Verbrenner + E-Motor) oder Elektro */
const engMode = e => e.type === 'ev' ? 'ev' : e.type === 'hybrid' || (e.hyb && e.hyb !== 'none') ? 'hyb' : 'ice';

// Turbos: lag = wie schnell der Ladedruck kommt (grösser = schneller); ohne lag kein Turboloch
INDUCTIONS.turbo.lag = 2.2; INDUCTIONS.twin.lag = 3.2;
Object.assign(INDUCTIONS, {
  twincharge: { name: 'Twincharger', mul: 1.75, u0: 0.42, w: 30, cost: 6000,  rel: 9,  cons: 1.15, red: -200, tech: 'eng_twincharge' },
  eturbo:     { name: 'E-Turbo',     mul: 1.55, u0: 0.4,  w: 16, cost: 8000,  rel: 5,  cons: 1.03, red: -100, tech: 'eng_eturbo' },
  quad:       { name: 'Quad-Turbo',  mul: 1.95, u0: 0.55, w: 42, cost: 16000, rel: 12, cons: 1.22, red: -300, tech: 'eng_quadturbo', lag: 2.6 }
});
Object.assign(MATERIALS, {
  forged: { name: 'Schmiedeteile', wm: 0.92, cm: 1.6, rel: 5,  red: 1.08, tech: 'eng_forged' },
  mag:    { name: 'Magnesium',     wm: 0.56, cm: 3.0, rel: -1, red: 1.1,  tech: 'eng_mag' }
});
reorderObj(MATERIALS, ['steel', 'alu', 'forged', 'titan', 'mag']);
NOS_TYPES.triple = { name: 'NOS Stufe 3', mul: 0.8, dur: 5, cost: 9000, rel: 12, w: 26, tech: 'tun_nos3' };
RATIOS.xlong = { name: 'Extra lang', final: 2.9, ev: 5.4 };
EV_MOTORS.push(3.0, 3.35);                                    // 5 und 6 E-Motoren

/** Hybrid-Modul an einem Verbrenner: kw = E-Leistung, awd = E-Achse vorne */
const HYBRID_KITS = {
  none:  { name: 'Kein',                  kw: 0,   w: 0,   cost: 0,     rel: 0, cons: 1,    awd: false, tech: null },
  mild:  { name: 'Mild-Hybrid 48V',       kw: 20,  w: 28,  cost: 1800,  rel: 0, cons: 0.9,  awd: false, tech: 'eng_hybrid' },
  full:  { name: 'Voll-Hybrid',           kw: 95,  w: 90,  cost: 7000,  rel: 2, cons: 0.72, awd: true,  tech: 'eng_hybrid' },
  perf:  { name: 'Performance-Hybrid',    kw: 230, w: 145, cost: 22000, rel: 4, cons: 0.8,  awd: true,  tech: 'eng_perfhybrid' },
  hyper: { name: 'Hyper-Hybrid 3 E-Motoren', kw: 480, w: 230, cost: 60000, rel: 6, cons: 0.85, awd: true, tech: 'eng_hyperhybrid' }
};
/** Drehzahl der E-Motoren: mehr Drehzahl = höhere Endgeschwindigkeit bei gleicher Übersetzung */
const EV_REV = {
  std:   { name: '20 000 U/min', red: 20000, cost: 0,     tech: null },
  hi:    { name: '26 000 U/min', red: 26000, cost: 6000,  tech: 'eng_evhirev' },
  ultra: { name: '32 000 U/min', red: 32000, cost: 18000, tech: 'eng_evultra' }
};
const evMaxKw = () => has('eng_evsolid') ? 300 : has('eng_ev800') ? 200 : 120;
const evMaxMotors = () => has('eng_evmulti2') ? 6 : has('eng_evmulti') ? 4 : 2;

const TECHS_PLUS = [
  { id: 'tun_tc',          cat: 'tun', name: 'Traktionskontrolle',    lvl: 9,  cost: 2, req: ['tun_tires'], desc: 'Regelt die Kraft an der Haftgrenze: viel weniger Durchdrehen, starke Autos werden schneller.' },
  { id: 'tun_tc2',         cat: 'tun', name: 'Launch-Control Pro',    lvl: 21, cost: 4, req: ['tun_tc', 'tun_launch'], desc: 'Perfekte Traktion: die Räder drehen fast gar nicht mehr durch.', fx: { grip: 0.04 } },
  { id: 'tun_proslick',    cat: 'tun', name: 'Pro-Slicks',            lvl: 24, cost: 4, req: ['tun_slicks'], desc: 'Rennreifen für über 1000 PS: mehr Grip bei jedem Tempo.' },
  { id: 'eng_i5',          cat: 'eng', name: 'Reihen-Fünfzylinder',   lvl: 6,  cost: 1, req: ['eng_v6'], desc: 'Der Fünfzylinder mit dem typischen Klang.' },
  { id: 'eng_ev800',       cat: 'eng', name: '800-Volt-Technik',      lvl: 15, cost: 3, req: ['eng_ev'], desc: 'E-Motoren bis 200 kW.' },
  { id: 'eng_evhirev',     cat: 'eng', name: 'Hochdrehzahl-E-Motor',  lvl: 16, cost: 3, req: ['eng_ev'], desc: '26 000 U/min: viel höhere Endgeschwindigkeit.' },
  { id: 'eng_forged',      cat: 'eng', name: 'Schmiedeteile',         lvl: 17, cost: 3, req: ['eng_alu'], desc: 'Geschmiedete Kolben und Pleuel: höhere Drehzahl, robuster.' },
  { id: 'eng_twincharge',  cat: 'eng', name: 'Twincharger',           lvl: 18, cost: 3, req: ['eng_super', 'eng_twinturbo'], desc: 'Kompressor + Turbo: +75 % Leistung ohne Turboloch.' },
  { id: 'eng_eturbo',      cat: 'eng', name: 'E-Turbo',               lvl: 20, cost: 4, req: ['eng_twinturbo', 'eng_hybrid'], desc: 'Elektrisch angetriebener Turbo: +55 %, Ladedruck sofort.' },
  { id: 'tun_gear10',      cat: 'tun', name: '10-Gang-Getriebe',      lvl: 20, cost: 3, req: ['tun_gear8'], desc: 'Bis zu 10 Gänge.' },
  { id: 'eng_perfhybrid',  cat: 'eng', name: 'Performance-Hybrid',    lvl: 22, cost: 4, req: ['eng_hybrid'], desc: 'E-Motor mit 230 kW (+313 PS) und E-Allrad.' },
  { id: 'eng_mag',         cat: 'eng', name: 'Magnesium-Motor',       lvl: 22, cost: 4, req: ['eng_titan'], desc: 'Noch leichter als Titan, dreht höher.' },
  { id: 'tun_nos3',        cat: 'tun', name: 'NOS Stufe 3',           lvl: 22, cost: 3, req: ['tun_nos2'], desc: '+80 % Leistung für 5 Sekunden.' },
  { id: 'eng_quadturbo',   cat: 'eng', name: 'Quad-Turbo',            lvl: 24, cost: 5, req: ['eng_twinturbo', 'eng_titan'], desc: 'Vier Turbolader: +95 % Leistung.' },
  { id: 'eng_evultra',     cat: 'eng', name: 'Ultra-E-Motor',         lvl: 25, cost: 4, req: ['eng_evhirev', 'eng_ev800'], desc: '32 000 U/min für extremen Topspeed.' },
  { id: 'eng_evsolid',     cat: 'eng', name: 'Feststoff-Akku',        lvl: 26, cost: 5, req: ['eng_ev800'], desc: 'E-Motoren bis 300 kW, Akku 40 % leichter.' },
  { id: 'eng_evmulti2',    cat: 'eng', name: 'Sechs E-Motoren',       lvl: 27, cost: 5, req: ['eng_evmulti'], desc: 'Fünf und sechs E-Motoren.' },
  { id: 'eng_v16',         cat: 'eng', name: 'V16-Motor',             lvl: 28, cost: 6, req: ['eng_w16'], desc: 'Sechzehn Zylinder in V-Form, bis 12 Liter.' },
  { id: 'eng_tune4',       cat: 'eng', name: 'Motoroptimierung IV',   lvl: 29, cost: 5, req: ['eng_tune3'], desc: '+12 % PS für alle Motoren.', fx: { psMul: 0.12 } },
  { id: 'eng_hyperhybrid', cat: 'eng', name: 'Hyper-Hybrid',          lvl: 30, cost: 6, req: ['eng_perfhybrid', 'eng_evmulti'], desc: 'Drei E-Motoren mit 480 kW (+653 PS) an jedem Verbrenner.' },
  { id: 'eng_tune5',       cat: 'eng', name: 'Motoroptimierung V',    lvl: 35, cost: 6, req: ['eng_tune4'], desc: '+15 % PS für alle Motoren.', fx: { psMul: 0.15 } }
];
for (const t of TECHS_PLUS) { TECHS.push(t); TECH[t.id] = t; }
