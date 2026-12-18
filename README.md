# SCL Lernwerkstatt (PWA)

Interaktive Lern-App für Siemens TIA Portal SCL – speziell für Praktiker aus Elektrotechnik und Automatisierung.

## KI-Hinweis
Diese Lern-App wurde mit Hilfe von künstlicher Intelligenz (Google Gemini und Anthropic Claude) entwickelt und programmiert. Inhalte, Erklärungen und Beispielcode können Fehler enthalten – vor dem Einsatz an einer realen Anlage immer fachlich prüfen. Keine offizielle Anwendung der Siemens AG; „SIMATIC“ und „TIA Portal“ sind Marken der Siemens AG.

## Aktueller Umfang
- Vollständiger SCL-Interpreter (zyklische SPS-Ausführung, TON/TOF/TP, CTU/CTD/CTUD, R_TRIG/F_TRIG, NORM_X/SCALE_X, LIMIT/MIN/MAX/ABS/TRUNC, eigene FCs & FBs mit InOut, := und =>, Multiinstanz & Instanz-DB, globale PLC-Variablen "...", IF/ELSIF/ELSE, CASE mit Listen & Bereichen, FOR/WHILE/REPEAT/EXIT, REGION/END_REGION, Arrays, PLC-Datentypen (Strukturen, auch als Array), Endlosschleifen-Schutz; TIA-nahe Prüfungen wie Bool-Bedingungen, Groß-/Kleinschreibung egal, REAL_TO_INT mit IEEE-Rundung)
- Direkter TIA-Portal-Export als `.scl`-Quelldatei (inkl. NF003-Bausteinkopf, PLC-Datentypen als TYPE-Block, Hilfsbausteinen und Instanz-DBs)
- Siemens S7-1200/1500 Styleguide-Prüfung (gelbe Hinweise)
- Schaltbilder zu den Lektionen mit Umschalter zwischen KOP und FUP
- Verständliche Testmeldungen (welcher Schritt, welche Eingänge, welcher Ausgang falsch) und „Fehler melden“ direkt aus der App (Google Formular)
- Virtuelles Bedienfeld (Taster, Schalter, Lichtschranke, Schieberegler, Lampen, Motor, animiertes Förderband, Tank, Zähleranzeige)
- Freie Spielwiese mit Bausteinschnittstellen-Editor & globaler PLC-Variablentabelle sowie vollständiges, durchsuchbares Nachschlagewerk
- 19 Lektionen mit 71 Aufgaben und automatischen Tests (inkl. Fehlersuche, Kombi-Aufgaben zum Verbinden mehrerer Themen, Ampel- und Factory-I/O-Assembler-Projekt, Arrays und PLC-Datentypen) + Lektion 14 als Praxis-Leitfaden mit Checkliste für TIA Portal, PLCSIM und Factory I/O
- Lernfortschritt wird im Browser gespeichert und kann als Datei gesichert und wiederhergestellt werden

## 1. Kostenlos auf GitHub Pages veröffentlichen (für HTTPS & App-Installation)
Damit Chrome die App als echte Desktop-/Handy-App installieren kann, braucht sie eine sichere **HTTPS**-Adresse. GitHub Pages stellt das kostenlos bereit.

### Dateien aus Google Drive holen
1. In Google Drive mit der rechten Maustaste auf den Ordner `SCL_Interactiv` → **„Herunterladen“**. Drive erstellt eine ZIP-Datei.
2. Die ZIP-Datei am PC entpacken.

### Repository anlegen und hochladen
1. Kostenloses Konto auf **github.com** erstellen und anmelden.
2. Oben rechts auf **„+“ → „New repository“** klicken.
3. Namen vergeben, z. B. `scl-lernwerkstatt`, auf **Public** lassen und **„Create repository“** klicken.
4. Auf **„uploading an existing file“** klicken.
5. Den entpackten Ordner `SCL_Interactiv` öffnen, **alles darin markieren** (`index.html`, `manifest.json`, `sw.js`, `README.md` sowie die Ordner `css`, `icons`, `js`, `tests`) und ins Browserfenster ziehen.
   **Wichtig:** Nicht den Ordner `SCL_Interactiv` selbst hineinziehen – `index.html` muss im Repository ganz oben liegen, sonst bleibt die Seite leer (Fehler 404).
6. Unten auf **„Commit changes“** klicken.
7. Oben im Menü des Projekts auf **„Settings“** (Einstellungen) klicken, links auf **„Pages“**.
8. Bei **„Source“** die Option **„Deploy from a branch“** wählen, darunter bei **„Branch“** `main` und `/ (root)` einstellen und **„Save“** klicken.
9. Nach ca. 1–2 Minuten erscheint oben deine fertige HTTPS-Adresse (z. B. `https://deinname.github.io/scl-lernwerkstatt/`).

## 2. Als App installieren (Offline-Betrieb)

### Am PC (Google Chrome oder Microsoft Edge)
1. Die GitHub-Pages-Adresse öffnen.
2. Rechts in der Adresszeile auf das **Installieren-Symbol** (Bildschirm mit Pfeil nach unten) → **„Installieren“**.
3. Die „SCL Lernwerkstatt“ startet jetzt in einem eigenen Fenster wie ein echtes Programm und funktioniert nach dem ersten Laden auch **ohne Internet**.

### Am Android-Handy (Google Chrome)
1. Die GitHub-Pages-Adresse in Chrome öffnen.
2. Oben rechts auf das **Drei-Punkte-Menü** → **„App installieren“** (bei manchen Geräten: **„Zum Startbildschirm hinzufügen“**).
3. Die App erscheint mit eigenem Symbol auf dem Startbildschirm.

## 3. Spätere Updates einspielen
1. Im Repository auf **„Add file“ → „Upload files“** klicken.
2. Die geänderten Dateien **mit ihrer Ordnerstruktur** hineinziehen (z. B. den ganzen Ordner `js`) – vorhandene Dateien werden dabei überschrieben.
3. **„Commit changes“** klicken. Nach 1–2 Minuten ist die neue Version online.
4. Die installierte App lädt die neue Version beim nächsten Start mit Internetverbindung automatisch. Der Lernfortschritt bleibt erhalten.

Tipp: Vor größeren Updates den Lernfortschritt in der App oben über die Schaltfläche **„Speichern“** als Datei sichern (wiederherstellen mit **„Laden“**).

## 4. Lokal auf dem PC starten (ohne Internet, optional)
Da moderne Browser Sicherheitsregeln für JavaScript-Module und Offline-Apps haben, starte die App über einen kleinen lokalen Webserver (nicht per Doppelklick auf `index.html`):

### Variante A: Mit VS Code (am einfachsten)
1. Ordner `SCL_Interactiv` in **Visual Studio Code** öffnen.
2. Erweiterung **„Live Server“** installieren.
3. Rechtsklick auf `index.html` → **„Open with Live Server“**.

### Variante B: Über die Eingabeaufforderung (falls Python oder Node installiert ist)
- Mit Python: `python -m http.server 8080`
- Mit Node.js: `npx serve .`
- Danach im Browser öffnen: `http://localhost:8080`

## 5. Interpreter-Tests ausführen (optional, für Entwickler)
Falls Node.js (ab Version 18) installiert ist, im Projektordner ausführen:
```bash
node --test tests/interpreter.test.js
```
Der Test prüft den kompletten Interpreter, REGION-Blöcke, den TIA-Export sowie **alle 71 Aufgaben aus Lektion 1–19** auf bestandene Aufgabentests und 0 Styleguide-Warnungen. Der Ordner `tests` wird für die App selbst nicht benötigt.
