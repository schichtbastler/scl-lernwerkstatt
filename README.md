# SCL Lernwerkstatt (PWA)

Interaktive Lern-App für Siemens TIA Portal SCL – speziell für Praktiker aus Elektrotechnik und Automatisierung.

## Aktueller Umfang
- Vollständiger SCL-Interpreter (zyklische SPS-Ausführung, TON/TOF/TP, CTU/CTD/CTUD, R_TRIG/F_TRIG, NORM_X/SCALE_X, LIMIT/MIN/MAX/ABS/TRUNC, eigene FCs & FBs mit InOut, := und =>, Multiinstanz & Instanz-DB, globale PLC-Variablen "...", IF/ELSIF/ELSE, CASE mit Listen & Bereichen, FOR/WHILE/REPEAT/EXIT, Arrays, Endlosschleifen-Schutz)
- Direkter TIA-Portal-Export als `.scl`-Quelldatei (inkl. NF003-Bausteinkopf, Hilfsbausteinen und Instanz-DBs)
- Siemens S7-1200/1500 Styleguide-Prüfung (gelbe Hinweise)
- Virtuelles Bedienfeld (Taster, Schalter, Lichtschranke, Schieberegler, Lampen, Motor, animiertes Förderband, Tank, Zähleranzeige)
- Freie Spielwiese mit Bausteinschnittstellen-Editor & globaler PLC-Variablentabelle (gespeichert in localStorage) sowie vollständiges, durchsuchbares Nachschlagewerk
- Alle 16 Lektionen: 15 Programmier-Lektionen (45 Aufgaben mit automatischen Tests, inkl. Fehlersuche & Factory I/O Projekt) + Lektion 14 als Praxis-Leitfaden mit Checkliste für TIA Portal, PLCSIM und Factory I/O

## 1. Lokal auf dem PC starten

Da moderne Browser Sicherheitsregeln für JavaScript-Module und Offline-Apps haben, starte die App über einen kleinen lokalen Webserver (nicht per Doppelklick auf `index.html`):

### Variante A: Mit VS Code (am einfachsten)
1. Ordner `SCL_Interactiv` in **Visual Studio Code** öffnen.
2. Erweiterung **„Live Server“** installieren.
3. Rechtsklick auf `index.html` → **„Open with Live Server“**.

### Variante B: Über die Eingabeaufforderung (falls Python oder Node installiert ist)
- Mit Python: `python -m http.server 8080`
- Mit Node.js: `npx serve .`
- Danach im Browser öffnen: `http://localhost:8080`

## 2. Interpreter-Tests ausführen (optional)
Falls Node.js (ab Version 18) installiert ist, im Projektordner ausführen:
```bash
node --test tests/interpreter.test.js
```
Der Test prüft den kompletten Interpreter, den TIA-Export sowie **alle 45 Aufgaben aus Lektion 1–16** auf bestandene Aufgabentests und 0 Styleguide-Warnungen.

## 3. Kostenlos auf GitHub Pages veröffentlichen (für HTTPS & App-Installation)
Damit Chrome die App als echte Desktop-/Handy-App installieren kann, braucht sie eine sichere **HTTPS**-Adresse. GitHub Pages stellt das kostenlos bereit:

1. Kostenloses Konto auf **github.com** erstellen und anmelden.
2. Oben rechts auf **„+“ → „New repository“** klicken.
3. Namen vergeben, z. B. `scl-lernwerkstatt`, auf **Public** lassen und **„Create repository“** klicken.
4. Auf **„uploading an existing file“** klicken und alle Dateien und Ordner dieses Projekts hineinziehen. Unten auf **„Commit changes“** klicken.
5. Oben im Menü des Projekts auf **„Settings“** (Einstellungen) klicken.
6. Links auf **„Pages“** klicken.
7. Bei **„Branch“** den Eintrag `main` und `/ (root)` wählen und **„Save“** klicken.
8. Nach ca. 1–2 Minuten erscheint oben deine fertige HTTPS-Adresse (z. B. `https://deinname.github.io/scl-lernwerkstatt/`).

## 4. In Google Chrome als App installieren (Offline-Betrieb)
1. Öffne deine GitHub-Pages-Adresse in **Google Chrome**.
2. Klicke rechts in der Adresszeile auf das **Installieren-Symbol** (Bildschirm mit Pfeil nach unten) → **„Installieren“**.
3. Die „SCL Lernwerkstatt“ startet jetzt in einem eigenen Fenster wie ein echtes Programm und funktioniert nach dem ersten Laden auch **ohne Internet**.