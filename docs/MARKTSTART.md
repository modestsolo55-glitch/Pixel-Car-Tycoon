# AutoTycoon auf den Markt bringen – Checkliste

Stand: Dezember 2026. Diese Liste zeigt, was am Spiel schon marktreif ist und was **nur du** erledigen kannst
(Konten, Verträge, Angaben zu deiner Person). Die Texte unten sind **Vorlagen ohne Gewähr** – vor dem Verkauf
bitte von einer Fachperson (Treuhand/Anwalt) prüfen lassen, besonders Impressum, Datenschutz und Steuern.

---

## 1. Was schon fertig ist

- Spiel läuft im Browser, auf dem Handy (quer) und **offline** (App-Installation über „Zum Home-Bildschirm“).
- **Keine Werbung, keine Tracker, keine Cookies von Dritten.** Beim Start fragt das Spiel keinen fremden Server an
  (Logo und Schriften sind eingebaut, die 3D-Bibliothek lädt erst beim Öffnen der 3D-Ansicht).
- Spielstand nur lokal im Browser; Sicherung als Datei oder Code.
- Faire Käufe: keine Lootboxen, keine Zufallskäufe, Inhalt und Bonus sind immer sichtbar. Käufe laufen im **Testmodus**.
- Vorschaubild für geteilte Links (`og-image.jpg`), App-Symbole, App-Beschreibung.
- Datenschutz-Kurzinfo und „Über das Spiel“ im Spiel-Menü.
- Automatische Tests (Rundum-Test, Physik-Wächter), Hochladen nur wenn alles grün ist.

---

## 2. Was du erledigen musst (in dieser Reihenfolge)

### Schritt 1 – Name prüfen (kostenlos, 15 Minuten)
„AutoTycoon“ ist ein naheliegender Name – es kann ähnliche Spiele oder eingetragene Marken geben.
Vor Werbung oder Store-Einreichung prüfen:
- Schweiz: <https://www.swissreg.ch> · EU: <https://euipo.europa.eu/eSearch> · USA: <https://tmsearch.uspto.gov>
- Im Google Play Store und Apple App Store nach dem Namen suchen.
Falls es Konflikte gibt: Namen ändern, **bevor** du Geld in Werbung steckst.

### Schritt 2 – Impressum (Pflicht, sobald du Geld verdienst)
In der Schweiz verlangt das UWG bei Online-Angeboten klare Angaben zu Identität und Kontaktadresse inkl. E-Mail;
für Kundschaft in Deutschland gilt zusätzlich die Impressumspflicht nach DDG. Vorlage:

```
Impressum
Verantwortlich: [Vorname Nachname / Firmenname]
Adresse: [Strasse Nr., PLZ Ort, Land]
E-Mail: [deine Kontakt-Adresse]
[falls vorhanden: UID / Handelsregister-Nr.]
```

### Schritt 3 – Datenschutzerklärung (Vorlage, passt zum heutigen Spiel)

```
Datenschutzerklärung für AutoTycoon
Verantwortlich: [Name, Adresse, E-Mail wie im Impressum]

1. Spielstand und Konten: AutoTycoon speichert Spielstand, lokale Konten und Einstellungen ausschliesslich
   im Speicher deines Browsers (localStorage) auf deinem Gerät. Wir erhalten diese Daten nicht.
2. Hosting: Die Seite wird über GitHub Pages (GitHub Inc., USA) ausgeliefert. GitHub verarbeitet dabei
   technisch notwendige Verbindungsdaten wie die IP-Adresse (Server-Logs). Details: GitHub Privacy Statement.
3. 3D-Ansicht: Nur wenn du die 3D-Ansicht öffnest, wird die Bibliothek Three.js von cdnjs (Cloudflare Inc.)
   geladen; dabei wird deine IP-Adresse an Cloudflare übermittelt.
4. Online-Bestenliste / Online-Autoshow: Öffnen sich nur auf deinen Klick als externe Seite; dort gelten deren
   Datenschutzbestimmungen.
5. Keine Cookies von Dritten, keine Analyse- oder Werbedienste.
6. Käufe: [Sobald echte Zahlungen aktiv sind: Zahlungsanbieter nennen, z. B. Stripe/Paddle/Apple/Google,
   welche Daten er verarbeitet, Link zu dessen Datenschutzerklärung.]
7. Deine Rechte: Auskunft, Berichtigung, Löschung – Kontakt über die oben genannte E-Mail.
   Lokale Daten löschst du selbst über die Browser-Einstellungen („Websitedaten löschen“).
Stand: [Datum]
```

### Schritt 4 – Echte Zahlungen anschliessen (braucht dein Konto)
Heute sind Käufe nur simuliert. Für echtes Geld gibt es zwei Wege:

| Weg | Wofür | Kosten (ungefähr) | Was du brauchst |
|---|---|---|---|
| **Web-Zahlung** (Stripe oder Paddle) | Spiel im Browser / als Web-App | Stripe ca. 2,9 % + 0.30 pro Kauf; Paddle ca. 5 % + 0.50, übernimmt dafür MWST/EU-Steuern für dich | Konto beim Anbieter, Bankkonto, Impressum, AGB |
| **App-Store-Kauf** (Apple / Google) | Spiel als App im Store | 15 % Gebühr (Programm für kleine Firmen), sonst 30 % | Entwicklerkonto (siehe Schritt 5) |

Wichtig: Damit niemand Diamanten „erschummelt“, braucht es bei echtem Geld eine **kleine Server-Prüfung**
der Käufe (z. B. mit Firebase oder Supabase – kostenloser Einstieg). Das baue ich ein, sobald du das Konto
beim Zahlungsanbieter hast. In Apps verlangen Apple und Google für digitale Güter ihr eigenes Kaufsystem.

### Schritt 5 – In die App-Stores (optional)
- **Google Play:** Entwicklerkonto einmalig 25 USD. Die Web-App wird als „Trusted Web Activity“ verpackt
  (Werkzeug PWABuilder). Einstufung über den IARC-Fragebogen (Hinweis „enthält In-App-Käufe“).
- **Apple App Store:** Entwicklerkonto 99 USD pro Jahr, zum Bauen braucht es einen Mac oder einen
  Cloud-Bau-Dienst. Apple prüft Apps, die nur eine Webseite einpacken, streng – das Spiel bringt aber
  Offline-Modus und eigene App-Funktionen mit.
- Für beide: Datenschutz-Angaben im Store, Altersfreigabe, Screenshots, Store-Texte (unten).

### Schritt 6 – Steuern
- Schweiz: MWST-Pflicht erst ab 100'000 CHF Jahresumsatz weltweit.
- Verkäufe an Privatkunden in der EU: EU-Mehrwertsteuer auf digitale Güter (OSS-Verfahren) – mit Paddle
  oder den App-Stores als „Händler“ übernehmen diese das für dich.

### Schritt 7 – Bekannt machen
- Link teilen: Das Vorschaubild erscheint automatisch (WhatsApp, Discord, X, Facebook).
- Kurze Videos aus dem Spiel (Burnout, Start-Ampel, Fotofinish) für TikTok/Instagram/YouTube Shorts.
- Spiele-Portale für Browserspiele (z. B. itch.io – kostenlos, erlaubt Bezahl-Spiele und Spenden).

---

## 3. Store-Texte (zum Kopieren)

**Kurzbeschreibung (max. 80 Zeichen):**
Baue deine Autofirma, entwirf Autos und gewinne Drag Races – Pixel-Tycoon!

**Lange Beschreibung:**
```
Gründe deine eigene Autofirma – von der kleinen Garage bis zum Hypercar-Konzern!

AUTOS ENTWERFEN
Wähle Karosserie, Lack, Felgen, Spoiler und Bodykit. Entwickle eigene Motoren vom sparsamen Vierzylinder
bis zum V16, mit Turbo, Hybrid oder Elektroantrieb – und miss die Leistung auf dem Prüfstand.

FIRMA FÜHREN
Baue die Fabrik aus, setze Preise, mach Werbung, erobere Weltmärkte, reagiere auf Konkurrenz und
Rückrufe. Jede Entscheidung zählt – die Wirtschaft ist bewusst realistisch.

RENNEN FAHREN
Drag Races mit echter Physik: Burnout, Start-Ampel, perfekt schalten, Nitro. Karriere gegen Bosse,
Drag-Liga, Wochen-Events, Duell-Arena, Dirt-Track und freies Cruisen mit Verkehr.
Stelle Rennfahrer ein und führe dein eigenes Grand-Prix-Team.

14 STRECKEN AUF DER GANZEN WELT
Von Sunset Strip bis Tokio, Koh Samui, Fuji-Strasse und Vulkan-Ring – mit Tag, Nacht und Wetter.

FAIR
Keine Lootboxen, keine Zufallskäufe. Spielt offline. Dein Spielstand bleibt auf deinem Gerät.
```

**Stichwörter (App Store, max. 100 Zeichen):**
autofirma,tycoon,drag race,pixel,autos,tuning,manager,rennen,simulation,fabrik,motor

**Kategorie:** Spiele → Simulation (zweite: Rennen) · **Altersfreigabe:** ab ca. 6 Jahren, „enthält In-App-Käufe“.

---

## 4. Wer was macht

| Aufgabe | Du | Claude/KI |
|---|---|---|
| Namen prüfen, Konten anlegen, Verträge, Angaben zu deiner Person | ✔ | |
| Impressum/Datenschutz ausfüllen und prüfen lassen | ✔ | Vorlagen ✔ |
| Zahlungsanbieter anschliessen, Server-Prüfung der Käufe | Konto ✔ | Einbau ✔ |
| Store-Paket bauen (PWABuilder), Screenshots, Texte | Hochladen ✔ | Vorbereitung ✔ |
| Spiel weiter verbessern, testen, hochladen | Feedback ✔ | ✔ |
