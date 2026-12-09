/* =============================================================================
   Teil 2g: Realismus – Karosserie-Gewichte nach echten Leergewichten
   (Karosserie ohne Motor; mit typischem Motor ergibt sich das echte Leergewicht,
   z. B. Kompaktwagen ~1100 kg, Limousine ~1400 kg, SUV ~1850 kg, Hypercar ~1450–2000 kg)
   ============================================================================= */
const REAL_BODY_W = {
  hatch3: 900, hatch5: 950, city: 760, sedan: 1220, wagon: 1300, mpv: 1450, suv: 1620, offroad: 1750, suvcoupe: 1580,
  coupe: 1230, fastback: 1260, roadster: 1060, wedge: 1180, midship: 1150, gt: 1380, hyperA: 1180, hyperB: 1150, lmp: 980,
  gti: 800, e30: 1050, evo: 1250, f100: 1550, rx7: 1100, z240: 950, supra: 1300, r34: 1350, s911: 1250, c6: 1300, fordgt: 1300,
  agera: 1250, chiron: 1700, muscle60: 1350, kei: 700, rally: 1050, van90: 1350,
  kugel: 700, mignon: 560, kasten: 2100, pony: 1200, brawler: 1400, dmx: 1100, strato: 850, classico: 880, fluegel: 1150,
  contessa: 1250, mirabella: 950, quaranta: 900, rossastra: 1300, avventura: 1350, fenice: 1050, uno: 960
};
for (const [k, w] of Object.entries(REAL_BODY_W)) if (BODIES[k]) BODIES[k].w = w;
// Luftwiderstand inkl. Kühlluft, Räder und Spiegel (echte Autos verlieren bei Tempo mehr als die reine cW-Fläche)
const AERO_K = 1.25;
