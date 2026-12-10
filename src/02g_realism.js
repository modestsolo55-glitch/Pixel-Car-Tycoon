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
  gt6: 1280, zx8: 1420, contessa: 1250, mirabella: 950, quaranta: 900, rossastra: 1300, avventura: 1350, fenice: 1050, uno: 960,
  hachi: 820, raijin: 1150, kaiju: 1480, mamba: 1180, albion: 900
};
for (const [k, w] of Object.entries(REAL_BODY_W)) if (BODIES[k]) BODIES[k].w = w;
// Luftwiderstand inkl. Kühlluft, Räder und Spiegel (echte Autos verlieren bei Tempo mehr als die reine cW-Fläche)
const AERO_K = 1.25;

// ---------- Preise näher an echten Autos (halber Schritt: alles Geld × 1,5) ----------
// Autos, Kundenbudgets, Löhne, Miete, Ausbau, Werbung und Preisgelder steigen gemeinsam – das Gleichgewicht bleibt.
const ECON_K = 1.5;
for (const st of STAGES) { st.cost = Math.round(st.cost * ECON_K); st.rent = Math.round(st.rent * ECON_K); st.lineCost = Math.round(st.lineCost * ECON_K); }
for (const u of Object.values(UPGRADES)) u.base = Math.round(u.base * ECON_K);
for (const sg of Object.values(SEGMENTS)) sg.budget = Math.round(sg.budget * ECON_K);
SEGMENTS.family.desc = 'Sicherheit, Verbrauch, Komfort, Preis · Budget bis ca. $82\'000';
SEGMENTS.sport.desc = 'PS, Beschleunigung, Speed, Stil · Budget bis ca. $390\'000';
SEGMENTS.hyper.desc = 'Leistung, Exklusivität, Luxus · Budget bis ca. $6,8 Mio.';
for (const c of CAMPAIGNS) c.cost = Math.round(c.cost * ECON_K);
for (const o of OPPONENTS) { o.fee = Math.round(o.fee * ECON_K); o.prize = Math.round(o.prize * ECON_K); }
