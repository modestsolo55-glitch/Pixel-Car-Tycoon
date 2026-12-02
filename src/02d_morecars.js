/* =============================================================================
   Teil 2d: Neue Karosserien – 60er-Muscle-Car, Kei-Car, Rallye-Kompakt, 90er-Van
   (Koordinaten wie in Teil 2: x = 0 Heck bis L Front, y = Höhe über Boden)
   ============================================================================= */
Object.assign(BODIES, {
  muscle60: { cls: 'sport', name: '60er Muscle-Car', L: 92, wr: 16, wf: 73, drive: 'RWD', eng: 'front', sharp: true,
    top: [[0, 14.5], [1, 19.5], [3, 21], [9, 21.5], [16, 23.2], [24, 27.2], [31, 29.6], [44, 29.8], [50, 27.6], [55, 23], [61, 22.2], [84, 21.4], [89, 20.2], [92, 15.5]],
    bot: [[0, 7], [3, 5], [89, 5], [92, 7]], belt: 21, glass: [25, 54], pillars: [40], doors: [29, 56],
    head: [86, 15, 5, 4], tail: [0, 16, 3, 4], grille: [87, 8, 4, 6], wing: 5, mirror: 57,
    w: 1480, cd: 0.42, area: 2.15, safety: 38, comfort: 50, prac: 42, style: 74, cost: 9500, tech: 'ch_sport' },
  kei: { cls: 'small', name: 'Kei-Car', L: 52, wr: 9, wf: 43, drive: 'FWD', eng: 'front', sharp: true,
    top: [[0, 13], [0.5, 24], [1.5, 30], [4, 31.5], [33, 31.5], [37, 29.5], [41, 22.5], [46, 19], [50, 16.5], [52, 12]],
    bot: [[0, 6], [2, 4.5], [50, 4.5], [52, 6]], belt: 18.5, glass: [2, 40], pillars: [20], doors: [20, 41],
    head: [47, 13, 4, 3], tail: [0, 15, 2, 6], grille: [48, 7, 4, 3], wing: 2, mirror: 38,
    w: 560, cd: 0.36, area: 2.0, safety: 35, comfort: 36, prac: 56, style: 44, cost: 2900, tech: null },
  rally: { cls: 'small', name: 'Rallye-Kompakt', L: 68, wr: 12, wf: 55, drive: 'AWD', eng: 'front', sharp: true,
    top: [[0, 13.5], [1, 20], [2, 24], [4, 27], [9, 28], [22, 28.5], [33, 28], [37, 26], [42, 21.5], [46, 19.5], [55, 18], [62, 16.5], [65, 14.5], [68, 11.5]],
    bot: [[0, 6.5], [2, 5], [65, 5], [68, 6.5]], belt: 18.5, glass: [3, 44], pillars: [29], doors: [29, 47],
    head: [62, 13.5, 5, 3], tail: [0, 15, 2, 5], grille: [63, 6, 5, 5], wing: 3, mirror: 44,
    w: 1180, cd: 0.34, area: 2.05, safety: 56, comfort: 40, prac: 55, style: 62, cost: 6800, tech: 'ch_hatch5' },
  van90: { cls: 'family', name: '90er-Van', L: 84, wr: 14, wf: 66, drive: 'FWD', eng: 'front', sharp: true,
    top: [[0, 13], [0.5, 24], [1.5, 31], [4, 33], [50, 33], [58, 31], [64, 26], [68, 22], [76, 19], [81, 17], [84, 13]],
    bot: [[0, 6.5], [3, 5], [81, 5], [84, 6.5]], belt: 20, glass: [2, 66], pillars: [18, 38, 54], doors: [20, 40, 58],
    head: [78, 14, 5, 3], tail: [0, 17, 2, 7], grille: [79, 8, 5, 4], wing: 3, mirror: 63,
    w: 1320, cd: 0.36, area: 2.6, safety: 58, comfort: 62, prac: 92, style: 40, cost: 7200, tech: 'ch_wagon' }
});

// ---------- Spezial-Kits: pro Autotyp ein passender Look ----------
KITS.sig = { name: 'Spezial-Kit', w: 8, cost: 5500, style: 14, df: 0.03, tech: 'tun_kit' };
const SIG_STYLE = body => ({
  muscle60: 'drag', c6: 'drag', f100: 'drag', coupe: 'drag', fastback: 'drag', sedan: 'drag',
  rally: 'rally', evo: 'rally', gti: 'rally', hatch3: 'rally', hatch5: 'rally', e30: 'rally', suv: 'rally', offroad: 'rally', suvcoupe: 'rally',
  kei: 'boso', city: 'boso', rx7: 'boso', z240: 'boso', supra: 'boso', r34: 'boso',
  van90: 'van', mpv: 'van', wagon: 'van'
}[body] || 'gt');
const SIG_NAMES = {
  drag: 'Drag-Kit (Hutze + Wheelie-Bar)', rally: 'Rallye-Kit (Schmutzfänger, Dachhutze, Lichtleiste)',
  boso: 'Bosozoku-Kit (Riesenlippe, Takeyari-Auspuff)', van: 'Street-Van-Kit (Dachbox, Streifen)', gt: 'GT-Kit (Kiemen, Dachhutze)'
};
const kitName = (k, body) => k === 'sig' ? SIG_NAMES[SIG_STYLE(body)] : KITS[k].name;
