/* =============================================================================
   Teil 9n: Karriere – acht Boss-Rivalen, einer pro Strecke, nacheinander zu schlagen.
   Belohnung: Geld, Diamanten, Erfahrung; wer alle schlägt, bekommt den Champion-Gold-Lack.
   ============================================================================= */
const BOSSES = [
  { id: 'b_sam', name: 'Sunset-Sam', brand: 'Nordwerk E-Coupé', track: 'sunset', dist: 'quarter', lvl: 2, react: [0.2, 0.35], skill: 0.55, prize: 8000, gems: 10, xp: 160,
    design: oppDesign('family', 'e30', '#f4f4f4', '#d82838', { sticker: 'racing', rim: 'mesh', rimColor: '#d4a640', tire: 4, ride: -2, spoiler: 'low', number: 12, numStyle: 'box' }), engine: oppEngine('i4', 1.4, 'super', 'alu', 5),
    face: { skin: '#f0c0a0', hair: '#c8a050', style: 'short', shirt: '#d82838', glasses: 'sun' }, hi: 'Der Sonnenuntergang gehört mir. Mal sehen, ob du mithältst.', lose: 'Okay… du bist echt. Die Wüste wartet auf dich.', win: 'Komm wieder, wenn du schalten gelernt hast.' },
  { id: 'b_dana', name: 'Dune Dana', brand: 'Brahma Corsaire', track: 'desert', dist: 'quarter', lvl: 4, react: [0.18, 0.32], skill: 0.62, prize: 18000, gems: 15, xp: 240,
    design: oppDesign('super', 'c6', '#d4a640', '#1a1c2c', { stripe: 'racing', rim: 'forged', rimColor: '#1a1c2c', tire: 5, ride: -2, lip: 'splitter' }), engine: oppEngine('v6', 2.9, 'none', 'alu', 6),
    face: { skin: '#c89070', hair: '#3a2010', style: 'long', shirt: '#d4a640', glasses: false }, hi: 'Sand im Getriebe? Hier draussen gewinnt nur Hubraum.', lose: 'Respekt. In Neon City fährt einer, der ist anders.', win: 'Die Hitze hat dich geschafft, was?' },
  { id: 'b_nico', name: 'Neon Nico', brand: 'Mazu Kreisel', track: 'night', dist: 'quarter', lvl: 6, react: [0.15, 0.28], skill: 0.7, prize: 35000, gems: 20, xp: 320,
    design: oppDesign('sport', 'rx7', '#5d275d', '#73eff7', { sticker: 'fade', rim: 'star', rimColor: '#73eff7', tire: 5, ride: -4, glow: '#73eff7', spoiler: 'gt', kit: 'wide' }), engine: oppEngine('rotary', 1.4, 'super', 'alu', 6),
    face: { skin: '#e0a882', hair: '#73eff7', style: 'slick', shirt: '#5d275d', glasses: 'sun' }, hi: 'Die Nacht ist mein Revier. Der Kreiskolben singt nur für mich.', lose: 'Mein Rotor… Am Flugplatz wartet der Captain.', win: 'Zu langsam für die Neonlichter.' },
  { id: 'b_kurt', name: 'Captain Kurt', brand: 'Falcon GT40', track: 'airfield', dist: 'half', lvl: 8, react: [0.14, 0.26], skill: 0.75, prize: 60000, gems: 25, xp: 420,
    design: oppDesign('super', 'fordgt', '#f4f4f4', '#3b5dc9', { stripe: 'racing', rim: 'dishmesh', tire: 6, ride: -2, spoiler: 'gt', number: 40, numStyle: 'circle' }), engine: oppEngine('v8', 3.5, 'none', 'alu', 6),
    face: { skin: '#f0c0a0', hair: '#94b0c2', style: 'cap', cap: '#3b5dc9', shirt: '#f4f4f4', glasses: 'sun' }, hi: 'Auf der Startbahn hebe ich ab – du bleibst am Boden.', lose: 'Gelandet. Auf Samui fährt Lek, die ist gnadenlos.', win: 'Tower an Rookie: Landeerlaubnis verweigert.' },
  { id: 'b_lek', name: 'Lamai Lek', brand: 'Toyota-Style Turbo', track: 'samui', dist: 'quarter', lvl: 10, react: [0.13, 0.24], skill: 0.8, prize: 90000, gems: 30, xp: 520,
    design: oppDesign('sport', 'supra', '#ef7d57', '#1a1c2c', { sticker: 'diagonal', rim: 'forged', rimColor: '#1a1c2c', tire: 6, ride: -3, spoiler: 'swan', lip: 'carbon' }), engine: oppEngine('i6', 3.9, 'none', 'alu', 6),
    face: { skin: '#c89070', hair: '#1a1c2c', style: 'bob', shirt: '#ef7d57', glasses: false }, hi: 'Willkommen auf der Insel. Hier fährt man schnell oder gar nicht.', lose: 'Gut gefahren! In Japan wartet Yuki – die Beste.', win: 'Geh lieber an den Strand, Tourist.' },
  { id: 'b_yuki', name: 'Yuki Tanaka', brand: 'Nissun R-Spec', track: 'japan', dist: 'quarter', lvl: 12, react: [0.12, 0.22], skill: 0.85, prize: 140000, gems: 35, xp: 640,
    design: oppDesign('sport', 'r34', '#29366f', '#f4f4f4', { sticker: 'sakura', rim: 'mesh', rimColor: '#c8ccd4', tire: 6, ride: -3, spoiler: 'gt', lip: 'splitter' }), engine: oppEngine('i6', 2.8, 'turbo', 'alu', 6),
    face: { skin: '#f0c0a0', hair: '#1a1c2c', style: 'long', shirt: '#29366f', glasses: false }, hi: 'Unter dem Fuji gibt es keine zweite Chance.', lose: 'Sugoi… Fahr in die Schweizer Berge. Gian ist ein Fuchs.', win: 'Übe weiter. Vielleicht nächstes Jahr.' },
  { id: 'b_gian', name: 'Gletscher-Gian', brand: 'Porsch-Art 930', track: 'swiss', dist: 'half', lvl: 14, react: [0.11, 0.2], skill: 0.9, prize: 220000, gems: 45, xp: 800,
    design: oppDesign('sport', 's911', '#2f6a48', '#f4f4f4', { stripe: 'side', rim: 'multi', rimColor: '#c8ccd4', tire: 6, ride: -2, spoiler: 'ducktail' }), engine: oppEngine('flat6', 3.2, 'super', 'alu', 7),
    face: { skin: '#f0c0a0', hair: '#8a5a3c', style: 'short', shirt: '#2f6a48', glasses: false }, hi: 'Grüezi. Am Berg zählt Präzision, nicht Lärm.', lose: 'Uff. Am Vulkan wartet der König. Viel Glück.', win: 'Gemach, gemach. Der Berg ist geduldig.' },
  { id: 'b_viktor', name: 'Vulkan-König Viktor', brand: 'Bugari Hyper', track: 'volcano', dist: 'mile', lvl: 18, react: [0.1, 0.18], skill: 0.95, prize: 500000, gems: 80, xp: 1400, final: true,
    design: oppDesign('hyper', 'chiron', '#1a1c2c', '#d82838', { stripe: 'twotone', rim: 'forged', rimColor: '#d82838', tire: 6, ride: -3, spoiler: 'active', glow: '#d82838' }), engine: oppEngine('w16', 7.0, 'none', 'steel', 7),
    face: { skin: '#c89070', hair: '#1a1c2c', style: 'crown', shirt: '#d82838', glasses: 'sun' }, hi: 'Niemand schlägt den König auf seinem eigenen Vulkan.', lose: 'Unmöglich… Die Krone gehört dir. Fahr sie in Gold.', win: 'Die Lava ist heisser als dein Motor.' }
];
for (const b of BOSSES) OPP_INFO[b.id] = Object.assign({ hi: [b.hi], win: [b.win], lose: [b.lose] }, b.face);

// ---------- Elite-Runde: nach dem Titel kommen alle zurück – stärker und auf neuen Strecken ----------
const ELITE = [
  { id: 'e_sam', base: 'b_sam', track: 'harbor', dist: 'quarter', lvl: 18, react: [0.12, 0.22], skill: 0.85, prize: 150000, gems: 40, xp: 700,
    design: oppDesign('family', 'evo', '#f4f4f4', '#d82838', { sticker: 'racing', rim: 'mesh', rimColor: '#d4a640', tire: 6, ride: -3, spoiler: 'gt', lip: 'splitter', number: 12, numStyle: 'box' }), engine: oppEngine('v6', 3.7, 'twin', 'alu', 6),
    hi: 'Ich hab aufgerüstet. Im Regen fährt keiner wie ich.', win: 'Nass und langsam – wie erwartet.', lose: 'Schon wieder du… Dana wartet oben im Schnee.' },
  { id: 'e_dana', base: 'b_dana', track: 'alpine', dist: 'quarter', lvl: 19, react: [0.11, 0.21], skill: 0.86, prize: 200000, gems: 45, xp: 780,
    design: oppDesign('super', 'c6', '#f4f4f4', '#3b5dc9', { stripe: 'racing', rim: 'forged', rimColor: '#1a1c2c', tire: 6, ride: -2, lip: 'splitter', spoiler: 'gt' }), engine: oppEngine('ev', 100, 'none', 'steel', 6, 'none', 3), brand: 'Brahma Volt-Corsaire',
    hi: 'Vom Sand ins Eis. Hubraum hilft auch hier.', win: 'Kalte Reifen, kalte Niederlage.', lose: 'Du bist eiskalt. Nico ist jetzt in der Laternenstadt.' },
  { id: 'e_nico', base: 'b_nico', track: 'china', dist: 'quarter', lvl: 20, react: [0.1, 0.2], skill: 0.88, prize: 260000, gems: 50, xp: 860,
    design: oppDesign('hyper', 'hyperB', '#1a1c2c', '#ff4bd0', { sticker: 'fade', rim: 'star', rimColor: '#ff4bd0', tire: 6, ride: -4, glow: '#ff4bd0', spoiler: 'gt', kit: 'wide' }), engine: oppEngine('rotary', 2.6, 'turbo', 'steel', 6), brand: 'Mazu Kreisel-Prototyp',
    hi: 'Mein Rotor sitzt jetzt in einem Prototyp. Unter den Laternen gewinne ich.', win: 'Mein Kreiskolben dreht dir davon.', lose: 'Wieder geschlagen. Kurt hat eine Meile Startbahn für dich.' },
  { id: 'e_kurt', base: 'b_kurt', track: 'airfield', dist: 'mile', lvl: 20, react: [0.1, 0.19], skill: 0.88, prize: 320000, gems: 55, xp: 940,
    design: oppDesign('hyper', 'hyperA', '#1a1c2c', '#ffcd75', { stripe: 'racing', rim: 'dishmesh', tire: 6, ride: -3, spoiler: 'active', number: 1, numStyle: 'circle' }), engine: oppEngine('v12', 5.0, 'none', 'steel', 6), brand: 'Falcon Hyper 12',
    hi: 'Diesmal die volle Meile. Genug Platz zum Abheben.', win: 'Nachbrenner an, Rookie aus.', lose: 'Bruchlandung. Lek wartet in Vietnam.' },
  { id: 'e_lek', base: 'b_lek', track: 'vietnam', dist: 'quarter', lvl: 21, react: [0.09, 0.18], skill: 0.9, prize: 400000, gems: 60, xp: 1020,
    design: oppDesign('hyper', 'lmp', '#ffcd75', '#1a1c2c', { sticker: 'diagonal', rim: 'forged', rimColor: '#1a1c2c', tire: 6, ride: -4, spoiler: 'swan', lip: 'carbon', kit: 'wide' }), engine: oppEngine('i6', 3.4, 'twin', 'alu', 6), brand: 'Toyota-Style Le-Mans',
    hi: 'Ein Le-Mans-Renner in der Altstadt. Halt dich fest.', win: 'Die Roller waren schneller als du.', lose: 'Du bist zu gut. Yuki trainiert bei den Tempeln.' },
  { id: 'e_yuki', base: 'b_yuki', track: 'cambodia', dist: 'half', lvl: 22, react: [0.08, 0.17], skill: 0.92, prize: 520000, gems: 70, xp: 1120,
    design: oppDesign('sport', 'r34', '#c8ccd4', '#29366f', { sticker: 'sakura', rim: 'mesh', rimColor: '#29366f', tire: 6, ride: -4, spoiler: 'gt', lip: 'splitter', kit: 'wide' }), engine: oppEngine('v12', 5.8, 'turbo', 'titan', 6),
    hi: 'Ich habe ein Jahr nur geübt. Für diesen Moment.', win: 'Gambatte – beim nächsten Mal.', lose: 'Unglaublich. Gian ist zurück am Berg – im Schnee.' },
  { id: 'e_gian', base: 'b_gian', track: 'swiss', dist: 'quarter', lvl: 23, react: [0.08, 0.16], skill: 0.93, prize: 650000, gems: 80, xp: 1250,
    design: oppDesign('sport', 's911', '#f4f4f4', '#d82838', { stripe: 'side', rim: 'multi', rimColor: '#d82838', tire: 6, ride: -3, spoiler: 'gt', kit: 'wide' }), engine: oppEngine('ev', 120, 'none', 'titan', 7, 'none', 3), brand: 'Porsch-Art E-930',
    hi: 'Präzision und Strom. Kein Lärm, nur Tempo.', win: 'Der Berg hat entschieden.', lose: 'Hut ab. Der König wartet – und er ist wütend.' },
  { id: 'e_viktor', base: 'b_viktor', track: 'volcano', dist: 'mile', lvl: 24, react: [0.07, 0.15], skill: 0.95, prize: 900000, gems: 100, xp: 1600,
    design: oppDesign('hyper', 'chiron', '#d82838', '#1a1c2c', { stripe: 'twotone', rim: 'forged', rimColor: '#1a1c2c', tire: 6, ride: -4, spoiler: 'active', glow: '#ff5040' }), engine: oppEngine('w16', 7.0, 'twin', 'titan', 6),
    hi: 'Du hast mir die Krone genommen. Ich hole sie zurück.', win: 'Die Krone bleibt am Vulkan.', lose: 'Nimm sie… Aber in Tokio fährt einer, den keiner kennt.' },
  { id: 'e_phantom', name: 'Tokio-Phantom', brand: 'Kaze Shadow', track: 'tokyo', tod: 'night', dist: 'mile', lvl: 25, react: [0.06, 0.13], skill: 0.97, prize: 2000000, gems: 200, xp: 2600, final: true,
    design: oppDesign('hyper', 'agera', '#14141c', '#73eff7', { stripe: 'none', rim: 'forged', rimColor: '#14141c', tire: 6, ride: -4, spoiler: 'active', glow: '#73eff7', paint: 'phantom' }), engine: oppEngine('ev', 115, 'none', 'steel', 6, 'none', 4),
    face: { skin: '#e0a882', hair: '#f4f4f4', style: 'slick', shirt: '#14141c', glasses: 'sun' },
    hi: '…', win: 'Niemand sieht mich kommen. Niemand sieht mich gehen.', lose: 'Du hast das Phantom gesehen. Behalte meinen Lack.' }
];
for (const e of ELITE) {
  const b = BOSSES.find(x => x.id === e.base);
  e.design.cls = BODIES[e.design.body].cls;
  if (b) { e.name = e.name || b.name + ' EX'; e.brand = e.brand || b.brand + ' EX'; e.face = e.face || b.face; }
  OPP_INFO[e.id] = Object.assign({ hi: [e.hi], win: [e.win], lose: [e.lose] }, e.face);
}
// ---------- Hypercar-WM: Endgame nach dem Tokio-Phantom – Gegner auf 500–650-km/h-Niveau ----------
const WM = [
  { id: 'w_lux', name: 'Luca „Lux“ Marelli', brand: 'Marelli Fulmine V12-H', track: 'airfield', dist: 'mile', lvl: 26, react: [0.06, 0.12], skill: 0.95, prize: 1500000, gems: 120, xp: 2200,
    face: { skin: '#e0a882', hair: '#1a1c2c', style: 'slick', shirt: '#d82838', glasses: 'sun' },
    design: oppDesign('hyper', 'hyperA', '#d82838', '#f4f4f4', { stripe: 'racing', rim: 'forged', rimColor: '#1a1c2c', tire: 6, tireType: 'slick', ride: -4, spoiler: 'active', paint: 'candy' }), engine: Object.assign(oppEngine('v12', 6.5, 'none', 'titan', 8), { hyb: 'perf' }),
    hi: 'Willkommen in der Weltmeisterschaft. Hier fährt keiner unter 1500 PS.', win: 'Benvenuto… und auf Wiedersehen.', lose: 'Bravo. Die WM hat einen neuen Namen.' },
  { id: 'w_frost', name: 'Ingrid Frost', brand: 'Nordwerk Polar-E', track: 'alpine', dist: 'mile', lvl: 27, react: [0.06, 0.12], skill: 0.95, prize: 1800000, gems: 130, xp: 2400,
    face: { skin: '#f4d0b0', hair: '#f4f4f4', style: 'long', shirt: '#41a6f6', glasses: 'visor' },
    design: oppDesign('hyper', 'agera', '#f4f4f4', '#41a6f6', { stripe: 'none', rim: 'forged', rimColor: '#41a6f6', tire: 6, tireType: 'semi', ride: -4, spoiler: 'active', glow: '#41a6f6', paint: 'pearl' }), engine: Object.assign(oppEngine('ev', 180, 'none', 'alu', 6, 'none', 4), { evrev: 'hi' }),
    hi: 'Schnee, Eis, vier E-Motoren. Viel Glück.', win: 'Zu kalt für dich.', lose: 'Respekt. Auf Eis hab ich noch nie verloren.' },
  { id: 'w_kaiser', name: 'Der Kaiser', brand: 'Bugari Imperatore W16-H', track: 'volcano', dist: 'twomile', lvl: 28, react: [0.05, 0.11], skill: 0.96, prize: 2200000, gems: 140, xp: 2700,
    face: { skin: '#c89070', hair: '#ffcd75', style: 'crown', shirt: '#5d275d', glasses: false, beard: true },
    design: oppDesign('hyper', 'chiron', '#5d275d', '#ffcd75', { stripe: 'twotone', rim: 'forged', rimColor: '#ffcd75', tire: 6, tireType: 'slick', ride: -4, spoiler: 'active', paint: 'chrome' }), engine: Object.assign(oppEngine('w16', 8.0, 'quad', 'titan', 9, 'none', 1, 'long'), { hyb: 'perf' }),
    hi: 'Zwei Meilen. Hier zählt nur, wer oben raus mehr hat.', win: 'Der Kaiser regiert weiter.', lose: 'Nimm den Thron… vorerst.' },
  { id: 'w_neon', name: 'Mika Neon', brand: 'Raijin Kaminari-X', track: 'tokyo', tod: 'night', dist: 'mile', lvl: 29, react: [0.05, 0.1], skill: 0.97, prize: 2600000, gems: 150, xp: 3000,
    face: { skin: '#f0c0a0', hair: '#ff4bd0', style: 'bob', shirt: '#14141c', glasses: 'visor' },
    design: oppDesign('hyper', 'hyperB', '#14141c', '#ff4bd0', { sticker: 'fade', rim: 'star', rimColor: '#ff4bd0', tire: 6, tireType: 'slick', ride: -4, spoiler: 'gt', glow: '#ff4bd0', kit: 'wide' }), engine: Object.assign(oppEngine('rotary', 2.6, 'quad', 'mag', 8), { hyb: 'perf' }),
    hi: 'Drei Rotoren, vier Turbos, ein E-Motor. Leise ist anders.', win: 'Zu langsam für Neon-Tokio.', lose: 'Krass. Du bist schneller als mein Schatten.' },
  { id: 'w_sand', name: 'Omar Sandsturm', brand: 'Desert Falcon V16', track: 'desert', dist: 'twomile', lvl: 30, react: [0.05, 0.1], skill: 0.97, prize: 3000000, gems: 160, xp: 3300,
    face: { skin: '#a86c4c', hair: '#1a1c2c', style: 'short', shirt: '#ffcd75', glasses: 'sun', beard: true },
    design: oppDesign('hyper', 'lmp', '#ffcd75', '#1a1c2c', { sticker: 'diagonal', rim: 'forged', rimColor: '#1a1c2c', tire: 6, tireType: 'slick', ride: -4, spoiler: 'swan', lip: 'carbon', kit: 'wide' }), engine: oppEngine('v16', 10.0, 'twin', 'titan', 9, 'none', 1, 'long'),
    hi: 'In der Wüste gewinnt, wer nicht schmilzt.', win: 'Der Sand hat dich verschluckt.', lose: 'Ein Sturm, der schneller ist als ich…' },
  { id: 'w_hexa', name: 'Dr. Volta', brand: 'Volta Hexa-E', track: 'airfield', dist: 'twomile', lvl: 32, react: [0.05, 0.09], skill: 0.98, prize: 3500000, gems: 170, xp: 3600,
    face: { skin: '#e0a882', hair: '#94b0c2', style: 'short', shirt: '#73eff7', glasses: 'round' },
    design: oppDesign('hyper', 'agera', '#73eff7', '#14141c', { stripe: 'racing', rim: 'forged', rimColor: '#14141c', tire: 6, tireType: 'semi', ride: -4, spoiler: 'active', glow: '#73eff7' }), engine: Object.assign(oppEngine('ev', 240, 'none', 'mag', 6, 'none', 6, 'long'), { evrev: 'ultra' }),
    hi: 'Sechs Motoren. 32 000 Umdrehungen. Rechne selbst.', win: 'Physik ist unbestechlich.', lose: 'Faszinierend. Das widerspricht meinen Berechnungen.' },
  { id: 'w_twins', name: 'Die Rossi-Zwillinge', brand: 'Rossi Gemello V16-H', track: 'japan', dist: 'mile', lvl: 34, react: [0.04, 0.09], skill: 0.98, prize: 4000000, gems: 180, xp: 4000,
    face: { skin: '#f0c0a0', hair: '#b13e53', style: 'cap', cap: '#1a1c2c', shirt: '#b13e53', glasses: 'sun' },
    design: oppDesign('hyper', 'chiron', '#b13e53', '#1a1c2c', { stripe: 'twotone', rim: 'forged', rimColor: '#1a1c2c', tire: 6, tireType: 'slick', ride: -4, spoiler: 'active', glow: '#ff5040' }), engine: Object.assign(oppEngine('v16', 10.0, 'quad', 'mag', 10, 'none', 1, 'long'), { hyb: 'perf' }),
    hi: 'Wir sind zu zweit. Du bist allein.', win: 'Doppelt hält besser.', lose: 'Zwei gegen einen – und trotzdem verloren.' },
  { id: 'w_omega', name: 'Omega', brand: 'Omega Prototyp V16 Hyper-H', track: 'volcano', tod: 'night', dist: 'twomile', lvl: 36, react: [0.04, 0.08], skill: 0.99, prize: 10000000, gems: 400, xp: 6000, final: true,
    face: { skin: '#94b0c2', hair: '#14141c', style: 'slick', shirt: '#14141c', glasses: 'visor' },
    design: oppDesign('hyper', 'lmp', '#14141c', '#f4f4f4', { stripe: 'none', rim: 'forged', rimColor: '#f4f4f4', tire: 6, tireType: 'pro', ride: -4, spoiler: 'swan', lip: 'carbon', kit: 'wide', glow: '#f4f4f4', paint: 'matte' }), engine: Object.assign(oppEngine('v16', 12.0, 'quad', 'mag', 10, 'none', 1, 'xlong'), { hyb: 'hyper' }),
    hi: 'Ich bin das Ende der Liste.', win: 'Das Ende bleibt das Ende.', lose: 'Ein neuer Weltmeister. Der Regenbogen gehört dir.' }
];
for (const w of WM) OPP_INFO[w.id] = Object.assign({ hi: [w.hi], win: [w.win], lose: [w.lose] }, w.face);
const career = () => (S.career = S.career || { beat: [] });
const roundOf = id => (WM.some(e => e.id === id) ? WM : ELITE.some(e => e.id === id) ? ELITE : BOSSES);
let _cround = null;                                          // gewählte Runde im Karriere-Tab
function bossState(i, list = BOSSES) {
  const b = list[i], c = career();
  if (c.beat.includes(b.id)) return 'beat';
  if (list === ELITE && !c.gold) return 'champ';
  if (list === WM && !c.phantom) return 'champ';
  if (i > 0 && !c.beat.includes(list[i - 1].id)) return 'prev';
  if (S.level < b.lvl) return 'lvl';
  return 'open';
}
ACTIONS.cround = d => { _cround = d.v; rerender(); };
ACTIONS.cstart = d => {
  const list = roundOf(d.v), i = list.findIndex(b => b.id === d.v), b = list[i]; if (!b) return;
  const st = bossState(i, list);
  if (st === 'champ') { toast(list === WM ? 'Die Hypercar-WM öffnet sich, wenn du das Tokio-Phantom geschlagen hast.' : 'Die Elite-Runde öffnet sich, wenn du Champion bist.', 'bad'); return; }
  if (st === 'prev') { toast('Schlag zuerst ' + list[i - 1].name + '.', 'bad'); return; }
  if (st === 'lvl') { toast('Dieser Boss wartet ab Level ' + b.lvl + '.', 'bad'); return; }
  const m = raceEntry(RSEL.modelId); if (!m) return;
  startRace({ player: { design: m.design, engine: m.engine, name: m.name, brand: m.brand, blowAt: m.risk && Math.random() < m.risk ? rand(1.2, 7) : null, salvageId: m.salvage ? m.id : null },
    opp: { design: b.design, engine: b.engine, name: b.name, brand: b.brand, react: b.react, skill: b.skill },
    dist: b.dist, prize: st === 'beat' ? Math.round(b.prize * 0.15) : b.prize, xp: st === 'beat' ? Math.round(b.xp * 0.3) : b.xp, rep: list === WM ? 6 : list === ELITE ? 4 : 2, fee: 0, oppId: b.id, track: b.track, tod: b.tod || (b.track === 'night' ? 'night' : null), career: b.id });
};
/** nach dem Rennen: Fortschritt und Belohnungen */
function careerAfterRace(cfg, win) {
  if (!cfg.career) return '';
  const list = roundOf(cfg.career), b = list.find(x => x.id === cfg.career), c = career();
  if (!b) return '';
  if (!win) return `<div class="card"><b>${esc(b.name)} bleibt ungeschlagen.</b><div class="hint">Tipp: Reifen im Burnout warm machen, im grünen Drehzahlbereich starten und bei den blauen Lichtern schalten. Mehr Leistung gibt es in Tuning und Motor-Designer.</div></div>`;
  if (c.beat.includes(b.id)) return `<div class="card good"><b>Revanche gewonnen!</b> ${esc(b.name)} gibt dir Respekt.</div>`;
  c.beat.push(b.id);
  S.gems = (S.gems || 0) + b.gems;
  let extra = '';
  if (b.final && list === BOSSES) { c.gold = true; extra = `<div class="good" style="margin-top:4px">👑 Du bist der <b>Champion</b>! Neuer Lack freigeschaltet: <b>Champion-Gold</b> (Auto-Designer → Lackart).</div><div class="good">Die <b>Elite-Runde</b> ist jetzt offen: alle Bosse kommen stärker zurück.</div>`; }
  if (b.final && list === WM) { c.wm = true; extra = `<div class="good" style="margin-top:4px">🏆 <b>WELTMEISTER!</b> Neuer Lack: <b>Weltmeister-Regenbogen</b> – und der WM-Pokal steht in deiner Garage.</div>`; }
  if (b.final && list === ELITE) { c.phantom = true; extra = `<div class="good" style="margin-top:4px">🌙 Du hast das <b>Tokio-Phantom</b> geschlagen! Neuer Lack: <b>Phantom-Chrom</b>.</div>`; }
  checkAchievements();
  const next = list[list.indexOf(b) + 1];
  return `<div class="card" style="box-shadow:0 0 0 3px var(--yellow)"><b style="color:var(--yellow)">${list === WM ? 'WM-' : list === ELITE ? 'ELITE-' : ''}BOSS BESIEGT: ${esc(b.name)}</b> · +${b.gems} Diamanten${extra}
    ${next ? `<div class="hint">Nächster Rivale: <b>${esc(next.name)}</b> (${esc(TRACKS[next.track].name)}, ab Level ${next.lvl})</div>` : ''}</div>`;
}
TABS.career = {
  title: 'Karriere', icon: 'trophy',
  render(el) {
    const c = career();
    if (!raceEntry(RSEL.modelId)) RSEL.modelId = S.models[0].id;
    const round = _cround || (c.phantom ? 'wm' : c.gold ? 'elite' : 'main'), list = round === 'wm' ? WM : round === 'elite' ? ELITE : BOSSES, n = list.filter(b => c.beat.includes(b.id)).length;
    const nMain = BOSSES.filter(b => c.beat.includes(b.id)).length, nEl = ELITE.filter(b => c.beat.includes(b.id)).length, nWm = WM.filter(b => c.beat.includes(b.id)).length;
    const bar = round === 'wm' ? (n === list.length ? 'WELTMEISTER!' : c.phantom ? 'Acht WM-Gegner auf 500–650-km/h-Niveau – am Ende wartet Omega' : 'Gesperrt: schlag zuerst das Tokio-Phantom')
      : round === 'elite'
      ? (n === list.length ? 'ELITE-CHAMPION!' : c.gold ? 'Neun Elite-Gegner – am Ende wartet das Tokio-Phantom und sein Phantom-Chrom-Lack' : 'Gesperrt: werde zuerst Champion der Runde 1')
      : (n === list.length ? 'CHAMPION! Weiter in der Elite-Runde' : 'Schlag alle acht Rivalen – der letzte schenkt dir den Champion-Gold-Lack');
    el.innerHTML = `<h2 class="title">${ico('trophy', 'big')} Karriere – ${round === 'wm' ? 'Hypercar-WM' : round === 'elite' ? 'Elite-Runde' : 'Runde 1'}: ${n} / ${list.length}</h2>
    <div class="flex" style="margin-bottom:8px">
      <button class="btn ${round === 'main' ? 'yellow' : 'gray'}" data-act="cround" data-v="main">Runde 1 (${nMain}/${BOSSES.length})</button>
      <button class="btn ${round === 'elite' ? 'yellow' : c.gold ? 'gray' : 'lock'}" data-act="cround" data-v="elite">★ Elite (${c.gold ? nEl + '/' + ELITE.length : 'gesperrt'})</button>
      <button class="btn ${round === 'wm' ? 'yellow' : c.phantom ? 'gray' : 'lock'}" data-act="cround" data-v="wm">🏆 Hypercar-WM (${c.phantom ? nWm + '/' + WM.length : 'gesperrt'})</button></div>
    ${round === 'wm' && c.phantom ? `<div class="card" style="box-shadow:0 0 0 3px var(--yellow)"><b>WM-Tipp:</b> Hier fahren Hybrid-V16, Quad-Turbos und Sechs-Motor-E-Autos. Du brauchst Top-Forschung (Motoroptimierung IV/V, Traktionskontrolle, Pro-Slicks) und für die 2-Meilen-Rennen die Übersetzung <b>Extra lang</b>.</div>` : ''}
    ${round === 'elite' && c.gold ? `<div class="card" style="box-shadow:0 0 0 3px var(--cyan, #73eff7)"><b>Tipp für die Elite:</b> Diese Gegner fahren die 1/4 Meile in 12 bis 10 Sekunden. Das schaffst du nur mit <b>Allrad (AWD)</b> oder <b>Elektro</b> – mit Hinterradantrieb drehen die Reifen zu stark durch. Schau im Auto-Designer auf die 1/4-Meilen-Zeit.</div>` : ''}
    <div class="panel"><div class="pbar"><i style="width:${n / list.length * 100}%"></i><em>${bar}</em></div>
      <div class="flex" style="margin-top:6px"><span class="lbl" style="margin:0">Dein Auto</span><select data-inp="rcar" style="flex:1">${raceOptions(RSEL.modelId)}</select></div></div>
    <div class="cards">${list.map((b, i) => {
      const st = bossState(i, list), oc = computeCar(b.design, b.engine), T = TRACKS[b.track];
      const badge = st === 'beat' ? '<span class="tag g">✓ BESIEGT</span>' : st === 'open' ? '<span class="tag y">BEREIT</span>' : st === 'lvl' ? `<span class="tag r">AB LEVEL ${b.lvl}</span>` : '<span class="tag">GESPERRT</span>';
      const hide = st === 'prev' || st === 'champ';
      return `<div class="card ${hide || st === 'lvl' ? 'locked' : ''}" ${b.final ? 'style="box-shadow:0 0 0 3px var(--red)"' : ''}>
        <div class="flex">${faceImg(b.id, 48)}<div style="flex:1"><b style="font-size:16px">${i + 1}. ${esc(b.name)}</b> ${badge}<div class="hint" style="margin:0">${esc(T.name)} · ${distOf(b.dist).short} · ${esc(b.brand)} · ${oc.ps} PS · 1/4 ${oc.t14.toFixed(1)} s</div></div></div>
        <div style="background:#22263a;margin:6px 0"><img ${carThumbLazy(b.design, b.brand)} style="width:100%;image-rendering:pixelated;display:block"></div>
        ${hide ? `<div class="hint">${st === 'champ' ? (list === WM ? 'Öffnet sich nach dem Sieg über das Tokio-Phantom.' : 'Öffnet sich, wenn du Champion der Runde 1 bist.') : 'Schlag zuerst den Boss davor.'}</div>` : `<div class="hint" style="color:var(--text)"><i>„${esc(st === 'beat' ? b.lose : b.hi)}“</i></div>`}
        <div class="flex"><span class="tag g">${fmtMoney(b.prize)}</span><span class="tag y">+${b.gems} 💎</span><span class="tag">${b.xp} XP</span><span class="sp"></span>
          <button class="btn ${st === 'open' ? 'green' : st === 'beat' ? 'gray' : 'lock'}" data-act="cstart" data-v="${b.id}">${st === 'beat' ? 'Revanche' : 'Herausfordern'}</button></div></div>`;
    }).join('')}</div>`;
  }
};
