# AutoTycoon – Übergabe für die Weiterentwicklung

Dieses Dokument erklärt einer KI (z. B. ChatGPT/Codex) oder einer Entwicklerin alles, was nötig ist, um AutoTycoon weiterzubauen, ohne etwas kaputt zu machen.

- **Repository:** https://github.com/modestsolo55-glitch/Pixel-Car-Tycoon
- **Live (GitHub Pages):** https://modestsolo55-glitch.github.io/Pixel-Car-Tycoon/
- **Sprache im Spiel:** Deutsch (Schweizer Schreibweise, „ss“ statt „ß“). Code-Kommentare ebenfalls Deutsch.

---

## 1. Was das Spiel ist

Browser-Spiel (Pixel-Art, 2D, eine einzige HTML-Datei): Man gründet eine Autofirma, entwirft Autos und Motoren, baut die Fabrik aus, verkauft und wirbt – und fährt Drag Races, Karriere, Liga, Grand Prix (mit eigenen Rennfahrern), Duell-Arena, Dirt-Track, Cruisen. Läuft offline als PWA, auf dem Handy im Querformat. Kein Server: Spielstände liegen im `localStorage` des Browsers.

## 2. Aufbau – so funktioniert der Code

- **Kein Framework, kein npm, kein Bundler.** Reines JavaScript + Canvas 2D (für den 3D-Showroom three.js r128 vom CDN).
- Die Quellen liegen in `src/`. **`build.sh`** hängt sie in einer **festen Reihenfolge** zu `AutoTycoon.html` zusammen und kopiert das nach `index.html` (Startseite für GitHub Pages). **Immer in `src/` ändern, nie in `AutoTycoon.html`/`index.html`.** Neue Dateien müssen in `build.sh` eingetragen werden.
- Alles läuft in **einem globalen Scope** (ein großes Script). Spätere Dateien erweitern frühere über **Umhüllen (Wrapper)**:
  ```js
  { const _alt = dayTick; dayTick = function () { _alt(); /* Zusatz */ }; }
  ```
  Das geht nur mit Funktionen, die als `function name() {}` deklariert sind. **`const`-Funktionen (z. B. `engKey`) kann man nicht umhüllen** – die muss man direkt in ihrer Datei ändern. Viele Kernfunktionen sind mehrfach umhüllt (z. B. `Vehicle.prototype.step`, `computeEngine`, `startRace`, `raceShift`, `showRaceResult`, `dayTick`) – beim Ändern die ganze Kette im Kopf behalten (Suche nach `const _` + Funktionsname).
- UI: Seiten sind `TABS.<id> = { title, icon, render(el), tick? }`. Klicks laufen über `data-act="name"` → `ACTIONS.name(dataset)`, Eingaben über `data-inp` → `INPUTS.name(el)`. Navigation links: `NAV` (Gruppen mit Unter-Tabs), Freischalt-Level `TAB_LVL`.
- CSS steht komplett in `src/00_head.html`.

### Wichtige globale Objekte

| Name | Inhalt |
|---|---|
| `S` | Spielstand (Geld, Level, Modelle, Motoren, Fabrik, Statistik, Karriere, `S.team` für Grand Prix …) – wird gespeichert |
| `SET` | Einstellungen (Ton, Grafik `gfxMode`/`gfx`, UI-Grösse …), `localStorage` `at_settings` |
| `RACE` | laufendes Rennen (`R.pv`/`R.ov` = Spieler-/Gegner-Fahrzeug, `R.p`/`R.o` = Messwerte) |
| `BODIES`, `CAR_ART`, `REAL_ART`, `LEGEND_ART` | Karosserien und ihre gezeichneten Konturen |
| `ENGINE_TYPES`, `INDUCTIONS`, `MATERIALS`, `CAMS`, `FUELS`, `TRANS` | Motor-Baukasten |
| `OPPONENTS`, `BOSSES`, `ELITE`, `WM`, `ARENA_CARS`, `RIVALS`, `GP_TIERS` | Gegner und Konkurrenz |
| `TECHS`/`TECH` | Forschung; `has(id)` = erforscht, `bonus(key)` = Summe der Effekte |

## 3. Dateikarte (`src/`, in Build-Reihenfolge)

| Datei | Inhalt |
|---|---|
| `00_head.html` | HTML-Kopf, gesamtes CSS, Manifest/Icons |
| `01_util.js` | Hilfsfunktionen, `hdCtx` (Canvas-Dichte), Pixel-Icons |
| `02_data.js` | Spieldaten: Klassen, Karosserien, Teile, Reifen, Motoren, Forschung, Kundengruppen (`SEGMENTS`), Fabrikstufen, Gegner |
| `02b_bodies.js` … `02d_morecars.js` | weitere Karosserien (Vorbild-Klassen, Muscle/Kei/Rallye/Van) |
| `02c_carart.js` | Format der gezeichneten Konturen (`CAR_ART`, `artLink`) |
| `02e_engines_plus.js` | Motoren-Ausbau (V16, Hybrid-Kits, E-Drehzahl …) |
| `02f_legends.js` | 23 Legenden (eigene erfundene Marken) |
| `02g_realism.js` | echte Leergewichte, `AERO_K` |
| `02h_realbodies.js` | die 22 Grund-Karosserien als gemessene Konturen (`REAL_ART`) |
| `03_state.js` | Spielstand, `computeEngine`, `computeCar`, **Fahrphysik `Vehicle`**, `simulateRun`, `topSpeed` |
| `04_carsprite.js` | Auto-Renderer (Seitenansicht, Front rechts), Sprite-Cache, Lazy-Vorschaubilder |
| `05_scenes.js`, `05b_enginebay.js`, `05c_garagedeco.js` | Szenen: Garage, Motorraum, Fabrik, Garagen-Deko |
| `06_economy.js` | **Wirtschaft**: Produktion, Nachfrage (`demandBreakdown`), Tageswechsel (`dayTick`), Steuer, Gemeinkosten, Modellalter, Revanche-Preisgeld, Ereignisse, Forschung, Modelle speichern |
| `07_ui_core.js` | Topbar, Navigation, Toasts, Dialoge, Zentrale |
| `08_ui_design.js`, `08b_engines.js` | Auto-/Interieur-/Motor-Designer, Prüfstand, Fertigmotoren, `engKey` |
| `09_ui_mgmt.js` | Modelle, Fabrik, Markt & Werbung, Forschung, Erfolge, Drag-Race-Auswahl, Finanzbuch |
| `09b` Schrottplatz · `09c` Sounds/Kredit/Ziele · `09d` Konkurrenz · `09q` Bewertungen/Qualität/Messe · `09r` Großaufträge · `09s` Weltmärkte/Börse · `09e` Drag-Liga · `09f` Tuning · `09g` **Shop/IAP** · `09h` Konten/Admin · `09j` Menü/Navigation · `09k` Tägliche Ziele · `09n` Karriere · `09o` Aufkleber · `09p` Fotomodus · `09l` Autoshow · `09m` Startbildschirm/Einstellungen/Tutorial |
| `10_race.js` | **Drag Race**: Ablauf, Eingaben, HUD, Zeichnen, Ergebnis |
| `10b` Rennen-Extras/Gesichter · `10d` Wetter · `10e` Distanzen/`distTime` · `10f`/`10h`/`10s` Länder-Kulissen · `10k` Kino · `10m`/`10p`/`10r` Cruisen · `10n` Effekte · `10q` Musik · `10t` Spielgefühl, **News (`NEWS_VER`)**, Grafik-Automatik · `10u` Dirt · `10v` Duell-Arena · `10w` Rennvorbereitung · `10x` Sicherung · `10y` Wochen-Events · `10z` Geister-Duell, „Alle Modi“ · `10c` Motor hochdrehen |
| `11_three.js` | 3D-Showroom (three.js) |
| `10zz_ux.js` | Bedienung, Postfach, Berater, Motorklang-Synthese (`engCycleBuffer`) |
| `10zzz_pro.js` | Auspuff-Sound, Flammen, Nitro halten, Geist, Wochen-Events, Getriebe-Editor, Prüfstände, realistisches Schalten, Nocke/Kraftstoff/E-Modus, Service Worker |
| `10zzzz_plus.js` | Automatikgetriebe, Schalt-Protokoll, Ergebnis-Auswertung, Rennfahr-Coach |
| `10zzzz_team.js` | **Rennteam & Grand Prix** |
| `10zzzzz_aaa.js` | **Grafik-Paket (Dez. 2026):** Szenenbilder `ART`/`artImg`/`artBg` (Strecke oder Fotostudio + Autos, einmal gezeichnet, als JPEG im Speicher, `requestIdleCallback`), Spielmodi-/Schnellstart-Kacheln und Seitenköpfe mit Szenen (`modeArt`, `headArt`), VS-Bildschirm in der Rennvorbereitung (`vsEnhance`, Werte-Balken), leuchtende Start-Ampel (`drawTreeHUD` ersetzt), Ergebnis mit Konfetti (`rrEnhance`, `confettiBurst`), Level-Aufstieg mit Freischaltungen (`showLevelUp` ersetzt, `#lvl2`), Startbildschirm (`drawTitleScene` ersetzt, Menü unten), Shop-Grafik (`shopEnhance`, Edelstein-/Geldschein-SVG), Geld zählt in der Leiste, alle Animationen als CSS am Ende der Datei |
| `10zzzzzz_market.js` | **Marktreife-Paket:** 3D-Bibliothek erst bei Bedarf (`loadThree`, `open3D` umhüllt), eigenes Pixel-Logo (`pixelLogoURL`, keine Web-Schriften), Vektor-Symbolset `SVG_ICONS` (ersetzt `iconURL`, Fallback Pixel-Icons), Klangset `UI_SFX` (ersetzt `sfx`, Raumhall), Kino-Effekte im Rennen (`raceCine` über `drawRace`), Datenschutz-Kurzinfo + „Über das Spiel“ im Spiel-Menü, Begrüssung mit Startszene (`showNewGame` umhüllt) |
| `12_main.js`, `99_tail.html` | Start, Hauptschleife, Autospeichern |

**Nicht im Build** (alte, verworfene Versuche – Weltkarte/freie Fahrt, wurden auf Wunsch entfernt): `10g_world.js`, `10i_roam3d.js`, `10j_openworld.js`. Nicht wieder einbauen, ohne zu fragen.

Außerdem im Wurzelordner: `sw.js` (Offline, Netz zuerst für die Seite, Cache `autotycoon-v2`), `manifest.webmanifest`, `icon-*.png`, `og-image.jpg` (Vorschaubild für geteilte Links, erzeugt mit `tools/ogimage.js`). **Beim Start werden keine fremden Server angefragt** (keine Web-Schriften, Three.js erst beim Öffnen der 3D-Ansicht) – so bleiben, damit die Datenschutz-Kurzinfo im Spiel stimmt. Marktstart (Impressum, Datenschutz, Zahlungen, Stores, Store-Texte): `docs/MARKTSTART.md`. `online/` enthält zwei eigenständige Seiten (Online-Autoshow, Bestenliste).

## 4. Werkzeuge & Tests

**Voraussetzungen:** `sh` (unter Windows Git Bash), Python 3, Google Chrome oder Chromium. Chrome wird automatisch gefunden (`tools/chromefind.py`), sonst Pfad in `CHROME=` setzen. Unter Linux/macOS laufen die Tests mit `--no-sandbox`.

| Befehl | Zweck |
|---|---|
| `sh build.sh` | baut `AutoTycoon.html` + `index.html` |
| `python tools/syncheck.py` | Syntaxprüfung aller `src/*.js` – **Ergebnis muss „ALL OK“ sein** (Exit-Code ist immer 0!) |
| `sh tools/release.sh "Nachricht"` | **der einzige Weg zum Hochladen:** baut, Syntax, Gesamttest (`tools/smoke.js`), Physik-Wächter (`tools/physics.js`), dann Commit + Push. Bricht bei jedem Fehler ab. Ohne Nachricht: nur prüfen. |
| `python tools/harness.py NAME test.js [BxH]` | führt ein Testskript im fertigen Spiel in Headless-Chrome aus und gibt `{errs, out}` aus. `GAME=pfad.html` testet einen anderen Build (z. B. `git show HEAD:index.html > tools/.out/head.html`). |
| `sh tools/full.sh [BxH]` | Rundum-Test in 4 Teilen: A alle Autos/Motoren/Gegner, B Strecken, C alle Modi (Karriere, Woche, Liga, Duell, Dirt, Grand Prix, Automatik, Cruisen, Prüfstände), D alle Seiten/Fenster (nichts ragt heraus, Renn-Knöpfe überlappen nicht). Handy quer: `844x390`, `667x375`. |
| `harness.py physics physics.js` | Physik-Wächter: Begrenzer hält Tempo, Motorbremse, echte Autos in Toleranz, Arena gleich schnell |
| `sh tools/bench_run.sh` | Vergleich mit echten Autos (0–100, 1/4 Meile) |
| `harness.py … opps2.js` | alle Gegner-Zeiten über alle Distanzen – vor/nach einer Physik-Änderung vergleichen |
| `harness.py … calarena.js` | Arena-Autos wieder auf gleiche Zeit bringen (Binärsuche) |
| `harness.py balance balance.js` | Wirtschafts-Bot spielt 3 Jahre (dauert ~3 Min., streut stark – mehrmals laufen lassen) |

**Hinweise zum Testen**
- Die Tests laufen mit virtueller Zeit; `requestAnimationFrame` läuft dort kaum. Rennen werden deshalb mit `RACE.manual = true` und `raceStep(1/240)` von Hand gefahren (Vorlage: `tools/smoke.js`, `tools/full.js`).
- Testskripte beginnen mit `loginAs('admin', false); ACTIONS.ngStart();` und meist `SET.skipPrep = true`.
- Die Länder-Strecken vietnam/cambodia/china/swiss rendert Headless-Chrome ohne Grafikkarte extrem langsam (im echten Browser ~2 ms pro Bild) – sie sind im Rundum-Test ausgenommen.
- Der erste Chrome-Start hängt manchmal; `harness.py` wiederholt dann einmal.
- Ausgaben landen in `tools/.out/` (nicht im Git).

## 5. Feste Regeln und Entscheidungen

1. **Keine echten Marken, keine kopierten Grafiken/Sounds.** Alle Marken sind erfunden (Taurino, Cavallini, Libertad, Raijin, Kessler, Vortek, Stellmark …). Echte Autos nur als „Vorbild-Klasse“ für Maße/Proportionen. Referenzfotos dürfen nur lokal angesehen und nachgemessen werden – **nie ins Repository**.
2. **Physik ist an echten Autos kalibriert** (volle Forschung, ohne 1-Fuß-Rollout):

   | Auto-Klasse | Spiel 0–100 / 1/4 | echt |
   |---|---|---|
   | Golf-GTI-Klasse 245 PS | 6,1 s / 14,4 s | 6,3 / 14,7 |
   | Pony-Car V8 460 PS | 4,1 s / 12,1 s | 4,4 / 12,5 |
   | Mittelmotor-V8 502 PS | 3,3 s / 11,1 s | 3,5 / 11,2 |
   | E-Limousine 2 Motoren 462 PS | 3,4 s / 11,6 s | 3,3 / 11,6 |
   | E-Limousine 3 Motoren 1020 PS | 2,3 s / 9,6 s | 2,1–2,4 / 9,3 |

   Begrenzer = Zündabschaltung (Auto hält die Geschwindigkeit), Motorbremse beim Gaswegnehmen, Kupplung hält beim Anfahren die Drehzahl, Trägheit kürzt nur die Motorkraft (nicht die Reifenhaftung). **Nach jeder Physik-Änderung:** `physics.js`, `opps2.js` (Gegner vorher/nachher), ggf. `calarena.js`.
3. **Wirtschaft bewusst langsam** (Wunsch: Geld und Diamanten sollen im Shop Wert behalten). Bremsen: gestaffelte Unternehmenssteuer (0/30/45 %), Gemeinkosten bis 12 % mit Firmengröße, eigene Modelle teilen sich Käufer (ab dem 3. Modell), Modellalter (−20 %/Jahr, min. 50 %), Revanche-Preisgeld (0,7ⁿ, min. 30 %, Gegner bis Level 5 voll), Supersportler/Hypercars von Hand gebaut, kleinere Aufschläge in Sport/Super/Hyper, teure Großfabriken. Zielwert: perfekter Bot nach 3 Jahren ~75–100 Mio. (vorher 473 Mio.). Der Anfang muss machbar bleiben (Rookie mit dem Startauto schlagbar). **Achtung:** Motorkosten nach PS zu erhöhen macht es schlimmer (Verkaufspreis = Kosten + Aufschlag).
4. **Shop fair:** keine Lootboxen/Zufallskäufe, Etiketten ehrlich („Bester Wert“ = höchster Bonus), Erstkauf doppelt. `IAP.purchase()` läuft im **Testmodus** (kein echtes Geld).
5. **Sichtbare Neuerungen** bekommen einen Eintrag in `newsHTML()` (`src/10t_feel.js`) und `NEWS_VER` wird um 1 erhöht – dann sehen Spieler beim nächsten Start „Neu in AutoTycoon“.
6. Hochladen nur über `tools/release.sh` (Commit-Autor: `modestsolo55-glitch <modestsolo55-glitch@users.noreply.github.com>`).
7. Das Konto `admin`/`admin` ist ein reines Test-Konto im eigenen Browser (kein Server).

## 6. Offene Punkte

- **Echte In-App-Käufe:** braucht Zahlungsanbieter (Stripe, App Store, Google Play) **und** einen kleinen Server, der Käufe prüft und Diamanten gutschreibt (im Browser allein kann jeder Käufe fälschen). Konten muss der Betreiber selbst anlegen.
- **Cloud-Sicherung:** Server mit Spielerkonten (z. B. Firebase oder Supabase); heute Sicherung per Datei oder Code (`10x_safe.js`).
- 7 Grund-Karosserien sind nur nach Maßen gezeichnet (City-Floh, Hyper Haifisch, Le-Mans-Prototyp, Muscle-Car, Kei-Car, Rallye-Kompakt, 90er-Van) – mit guten Seitenansichten nachmessen (Methode unten).
- Nicht auf einem echten iPhone getestet.
- E-Hypercar: Endtempo auf der 1/4 Meile ~8 % zu hoch (echtes Auto ist dort akku-begrenzt).

## 7. Karosserien zeichnen und nachmessen

Format eines Eintrags in `REAL_ART` (`src/02h_realbodies.js`), Einheiten: 20 pro Meter, x = 0 am Heck bis `L` an der Front, y = Höhe über Boden:

```js
midship: { L: 91.4, R: 6.8, wr: 18.4, wf: 71.4, tight: true, wing: 3,
  body:  [['M', x, y], ['L', x, y], ['Q', cx, cy, x, y], …],   // Aussenkontur (geschlossen)
  glass: [ … ],                                                // Seitenscheiben
  head: [[[x, y], …]], tail: [ … ], dark: [ … ],               // Scheinwerfer, Rückleuchten, dunkle Flächen (Lufteinlässe, Diffusor)
  seams: [[[x, y], …]], hi: [ … ], handle: [[x, y]], mirror: [x, y] }
```
`R` = Radradius, `wr`/`wf` = Mitte Hinter-/Vorderrad. `B.L` wird aus `Math.ceil(L)` gesetzt.

**Nachmessen an einem Seitenfoto:** Foto in einer Canvas anzeigen, dann vier x-Anker markieren (Heckende, Mitte Hinterrad, Mitte Vorderrad, Frontende) und zwei y-Anker (Boden, Dachkante). Die Umrechnung Foto → Spiel-Einheiten ist stückweise linear zwischen diesen Ankern (gleicht die Perspektive aus). Die eigene Kontur in Rot darüberzeichnen und so lange anpassen, bis Dach, Frontscheibe, Haube, Heck und Scheiben deckungsgleich sind. Zum Einfügen oder Ersetzen eines Eintrags: `python tools/addart.py <id> < eintrag.js` (Eintrag mit Kommentarzeile `  // ---------- …` davor). Danach `full.sh` Teil A (zeichnet alle Autos).
