# SCL Lernwerkstatt

**SCL für das Siemens TIA Portal lernen – direkt im Browser, Schritt für Schritt, ohne SPS und ohne Installation.**

### ▶ [App starten](https://schichtbastler.github.io/scl-lernwerkstatt/)

![Aufgabe in der SCL Lernwerkstatt: links die Erklärung, rechts der SCL-Editor](docs/screenshot-desktop.png)

Die Lernwerkstatt richtet sich an Praktiker aus Elektrotechnik und Automatisierung, die KOP oder FUP kennen und auf SCL umsteigen wollen. Du liest eine kurze Erklärung, schreibst echten SCL-Code, probierst ihn an einer simulierten Anlage aus und lässt ihn automatisch prüfen. In 19 Lektionen warten 71 Aufgaben.

Kostenlos, ohne Anmeldung und ohne Werbung.

> **KI-Hinweis:** Diese Lern-App wurde mit Hilfe von künstlicher Intelligenz (Google Gemini und Anthropic Claude) entwickelt und programmiert. Inhalte, Erklärungen und Beispielcode können Fehler enthalten – vor dem Einsatz an einer realen Anlage immer fachlich prüfen.

## Was die App kann

- **Code ausführen:** Ein eingebauter SCL-Interpreter arbeitet zyklisch wie eine SPS.
- **Anlage bedienen:** Taster, Schalter, Sensoren und Schieberegler steuern Lampen, Motor, Förderband und Tank. Mit „Halten“ bleiben mehrere Taster gleichzeitig gedrückt.
- **Aufgaben prüfen lassen:** Die Meldung nennt den Schritt, die Eingänge und den Ausgang, der nicht stimmt.
- **Hilfe holen:** Zu jeder Aufgabe gibt es zwei Tipps und eine Musterlösung.
- **KOP und FUP vergleichen:** Schaltbilder in ausgewählten Lektionen lassen sich zwischen beiden Ansichten umschalten.
- **Sauber programmieren:** Gelbe Hinweise zeigen Abweichungen vom Siemens-Styleguide für S7-1200/1500.
- **Ins TIA Portal übernehmen:** Dein Code lässt sich als `.scl`-Quelle exportieren, mit Schnittstelle, Datentypen und Hilfsbausteinen.
- **Frei ausprobieren:** Die Spielwiese hat eine eigene Schnittstelle und PLC-Variablentabelle. Das Nachschlagewerk ist durchsuchbar.
- **Offline weiterlernen:** Nach dem ersten Laden läuft die App ohne Internet.

![Virtuelles Bedienfeld und Beobachtungstabelle während der Simulation](docs/screenshot-bedienfeld.png)

## Lektionen

| Nr. | Thema | Aufgaben |
|---:|---|---:|
| 1 | Was ist SCL? Die 4 Grundregeln | 3 |
| 2 | Namen & Formatierung nach Styleguide | 3 |
| 3 | Datentypen & Umwandlung | 4 |
| 4 | Logik (AND, OR, NOT, XOR) & Selbsthaltung | 4 |
| 5 | Vergleiche, Rechnen & Ganzzahl-Division | 4 |
| 6 | IF / ELSIF / ELSE & Werte bleiben stehen | 4 |
| 7 | CASE – Die übersichtliche Mehrfachauswahl | 4 |
| 8 | Timer: TON, TOF und TP | 4 |
| 9 | Zähler (CTU / CTD) & Flanken (R_TRIG / F_TRIG) | 4 |
| 10 | Schleifen, Arrays & Endlosschleifen-Schutz | 4 |
| 11 | Schrittketten mit CASE (wie S7-Graph) | 4 |
| 12 | Grundkurs-Projekt: Förderband-Anlage | 4 |
| 13 | Eigene FCs & FBs (NF003, InOut, Instanz-DB) | 4 |
| 14 | Vom Lernwerkstatt-Code ins TIA Portal | Leitfaden |
| 15 | Fehlersuche: Die 3 häufigsten SCL-Fallen | 4 |
| 16 | Factory I/O Projekt: From A to B & Sortieranlage | 4 |
| 17 | Praxisprojekte aus dem Unterricht (Ampel + Assembler) | 5 |
| 18 | Arrays in der Praxis | 4 |
| 19 | PLC-Datentypen (Strukturen) | 4 |

Die Lektionen 1 bis 12 bilden den Grundkurs. Danach folgen eigene Bausteine, der Weg ins TIA Portal, Fehlersuche, Praxisprojekte, Arrays und PLC-Datentypen.

## Als App installieren

**PC (Chrome oder Edge):** [App öffnen](https://schichtbastler.github.io/scl-lernwerkstatt/) und rechts in der Adresszeile auf das Installieren-Symbol klicken.

**Android (Chrome):** App öffnen, dann ⋮ → „App installieren“ oder „Zum Startbildschirm hinzufügen“.

**iPhone und iPad (Safari):** App öffnen, dann „Teilen“ → „Zum Home-Bildschirm“.

Neue Versionen lädt die App automatisch, sobald du sie mit Internetverbindung öffnest. Dein Fortschritt bleibt dabei erhalten.

## Fortschritt und Datenschutz

- Dein Lernfortschritt liegt nur in deinem Browser. Löschst du die Browserdaten, ist er weg.
- Mit **„Speichern“** sicherst du ihn als Datei, mit **„Laden“** stellst du ihn wieder her, auch auf einem anderen Gerät.
- Die App hat keine Benutzerkonten und kein Tracking. Gehostet wird sie bei GitHub Pages.
- „Fehler melden“ führt zu einem Google-Formular. Übertragen wird nur, was du dort selbst absendest.

## Fehler oder Idee melden

Am einfachsten geht es in der App über **„Fehler melden“** neben der Aufgabe. Dein Code und die Versionsnummer lassen sich dabei gleich mitgeben. Alternativ kannst du hier ein [Issue](https://github.com/schichtbastler/scl-lernwerkstatt/issues) anlegen.

## Unterstützter SCL-Umfang

| Bereich | Unterstützt |
|---|---|
| Datentypen | `Bool`, `Int`, `DInt`, `Real`, `Time`, eindimensionale Arrays, PLC-Datentypen (auch als Array) |
| Anweisungen | `IF`, `CASE` mit Listen und Bereichen, `FOR`, `WHILE`, `REPEAT`, `EXIT`, `REGION` |
| Zeiten, Zähler, Flanken | `TON`, `TOF`, `TP`, `CTU`, `CTD`, `CTUD`, `R_TRIG`, `F_TRIG` |
| Funktionen | `INT_TO_REAL`, `REAL_TO_INT`, `TRUNC`, `ABS`, `MIN`, `MAX`, `LIMIT`, `NORM_X`, `SCALE_X` |
| Bausteine | eigene FCs und FBs mit `InOut`, Multiinstanz, Instanz-DB, globale PLC-Variablen |

**Noch nicht unterstützt:** verschachtelte Strukturen, Arrays in Strukturen, mehrdimensionale Arrays, Arrays von FBs, Zugriffe wie `"DB".wert`, Konstanten als `CASE`-Marken und Zeichenketten.

Die Simulation dient zum Lernen. Sie ersetzt weder PLCSIM noch den Test an der Anlage.

## Für Entwickler

Die App besteht aus HTML, CSS und JavaScript-Modulen. Sie braucht kein Framework, keinen Build-Schritt und keine Pakete.

```bash
git clone https://github.com/schichtbastler/scl-lernwerkstatt.git
cd scl-lernwerkstatt
python -m http.server 8080
```

Danach `http://localhost:8080` öffnen. Ein Doppelklick auf `index.html` reicht nicht, weil Browser JavaScript-Module nur über einen Webserver laden.

**Tests** (Node.js ab Version 18):

```bash
node --test tests/interpreter.test.js
```

Sie prüfen Interpreter, Styleguide-Prüfung und TIA-Export sowie alle Musterlösungen.

| Pfad | Inhalt |
|---|---|
| `js/scl/` | Lexer, Parser, Laufzeit, Styleguide-Prüfung, TIA-Export |
| `js/ui/` | Editor, Bedienfeld, Beobachtungstabelle, Aufgabenprüfung, Fehlermeldung |
| `js/lessons/` | Lektionen und Kombi-Aufgaben |
| `js/app.js` | Seiten, Navigation, Spielwiese |
| `sw.js` | Offline-Betrieb und Updates |
| `tests/` | automatische Tests |

**Neue Version veröffentlichen:** `APP_VERSION` in `js/app.js` und `CACHE_NAME` in `sw.js` auf dieselbe Nummer erhöhen, neue JavaScript-Dateien in `sw.js` unter `ASSETS` eintragen, Tests ausführen und nach `main` pushen. GitHub Pages aktualisiert die Seite danach automatisch.

## Rechtliches

Keine offizielle Anwendung der Siemens AG. „SIMATIC“ und „TIA Portal“ sind Marken der Siemens AG. „Factory I/O“ ist ein Produkt von Real Games.
