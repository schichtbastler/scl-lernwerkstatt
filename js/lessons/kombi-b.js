export const KOMBI_B = {
  9: [
    {
      id: '9-4',
      level: 'Aufgabe 4 (Kombi – Zählstation mit Stromstoß & Nachlauf)',
      prompt:
        'Du kombinierst: Zähler CTU & Flanke R_TRIG (L 9) + Timer TOF (L 8) + Logik (L 4).\n' +
        'Ein Druck auf #tasterEinAus schaltet über eine steigende Flanke (#instFlanke, R_TRIG) den Betrieb #statBetrieb um (Stromstoßschalter). Solange #statBetrieb aktiv ist, zählt #instZaehler (CTU) Teile an #sensor bis #MAX_TEILE (3); #reset nullt den Zähler. Der Nachlauf-Timer #instNachlauf (TOF, 1 s) hält #band an, solange #statBetrieb aktiv und die Kiste noch nicht voll ist (#statBetrieb AND NOT #instZaehler.Q). Gib #band, #anzahl und #kisteVoll aus.',
      vars: [
        { section: 'Input', name: 'tasterEinAus', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'sensor', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'reset', type: 'Bool', ui: 'button' },
        { section: 'Constant', name: 'MAX_TEILE', type: 'Int', startValue: 3 },
        { section: 'Static', name: 'statBetrieb', type: 'Bool' },
        { section: 'Static', name: 'instFlanke', type: 'R_TRIG' },
        { section: 'Static', name: 'instZaehler', type: 'CTU' },
        { section: 'Static', name: 'instNachlauf', type: 'TOF' },
        { section: 'Output', name: 'band', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'anzahl', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'kisteVoll', type: 'Bool', ui: 'lamp-amber' }
      ],
      starterCode: `// 1. #instFlanke (R_TRIG) aufrufen und bei #instFlanke.Q den Merker #statBetrieb umschalten\n// 2. #instZaehler (CTU mit CU := #sensor AND #statBetrieb) und #instNachlauf (TOF, T#1s) bedingungslos aufrufen\n// 3. #band, #anzahl und #kisteVoll einmal am Ende zuweisen\n`,
      hint1: 'Weißt du noch aus Lektion 8 und 4? Timer (TOF) und Zähler (CTU) stehen immer außerhalb von IF. Mit #statBetrieb := NOT #statBetrieb; schaltest du den Zustand bei jeder Flanke um.',
      hint2: '#instFlanke(CLK := #tasterEinAus);\nIF #instFlanke.Q THEN\n  #statBetrieb := NOT #statBetrieb;\nEND_IF;\n#instZaehler(CU := #sensor AND #statBetrieb, R := #reset, PV := #MAX_TEILE);\n#instNachlauf(IN := #statBetrieb AND NOT #instZaehler.Q, PT := T#1s);\n#band := #instNachlauf.Q;\n#anzahl := #instZaehler.CV;\n#kisteVoll := #instZaehler.Q;',
      solution: `// Flanke erfassen und Betrieb per Stromstoß umschalten\n#instFlanke(CLK := #tasterEinAus);\nIF #instFlanke.Q THEN\n  #statBetrieb := NOT #statBetrieb;\nEND_IF;\n\n// Zähler und Nachlauf-Timer bedingungslos aufrufen\n#instZaehler(CU := #sensor AND #statBetrieb, R := #reset, PV := #MAX_TEILE);\n#instNachlauf(IN := #statBetrieb AND NOT #instZaehler.Q, PT := T#1s);\n\n// Ausgänge einmal am Ende beschreiben\n#band := #instNachlauf.Q;\n#anzahl := #instZaehler.CV;\n#kisteVoll := #instZaehler.Q;`,
      praise: 'Stark! Flankenerkennung, Vorwärtszähler und Nachlauf-Timer greifen hier wie Zahnräder ineinander.',
      tests: [
        {
          desc: 'Einschalten per Flanke, 3 Teile zählen → Kiste voll, 1 s Nachlauf, Reset startet wieder',
          steps: [
            { inputs: { tasterEinAus: false, sensor: false, reset: false }, cycles: 1, cycleMs: 100, expect: { band: false, anzahl: 0, kisteVoll: false } },
            { inputs: { tasterEinAus: true, sensor: false, reset: false }, cycles: 2, cycleMs: 100, expect: { band: true, anzahl: 0, kisteVoll: false } },
            { inputs: { tasterEinAus: false, sensor: true, reset: false }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 1, kisteVoll: false } },
            { inputs: { tasterEinAus: false, sensor: false, reset: false }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 1 } },
            { inputs: { tasterEinAus: false, sensor: true, reset: false }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 2, kisteVoll: false } },
            { inputs: { tasterEinAus: false, sensor: false, reset: false }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 2 } },
            { inputs: { tasterEinAus: false, sensor: true, reset: false }, cycles: 1, cycleMs: 100, expect: { anzahl: 3, kisteVoll: true, band: true } },
            { inputs: { tasterEinAus: false, sensor: false, reset: false }, cycles: 8, cycleMs: 100, expect: { anzahl: 3, kisteVoll: true, band: true } },
            { inputs: { tasterEinAus: false, sensor: false, reset: false }, cycles: 1, cycleMs: 100, expect: { anzahl: 3, kisteVoll: true, band: false } },
            { inputs: { tasterEinAus: false, sensor: false, reset: true }, cycles: 1, cycleMs: 100, expect: { anzahl: 0, kisteVoll: false, band: true } }
          ]
        },
        {
          desc: 'Zweiter Tastendruck schaltet ab (1 s Nachlauf), im Aus-Zustand zählt der Sensor nicht',
          steps: [
            { inputs: { tasterEinAus: true, sensor: false, reset: false }, cycles: 1, cycleMs: 100, expect: { band: true } },
            { inputs: { tasterEinAus: false, sensor: false, reset: false }, cycles: 1, cycleMs: 100, expect: { band: true } },
            { inputs: { tasterEinAus: true, sensor: true, reset: false }, cycles: 1, cycleMs: 100, expect: { anzahl: 0, band: true } },
            { inputs: { tasterEinAus: false, sensor: true, reset: false }, cycles: 9, cycleMs: 100, expect: { anzahl: 0, band: false } }
          ]
        }
      ]
    }
  ],

  10: [
    {
      id: '10-4',
      level: 'Aufgabe 4 (Kombi – Messwert-Array mit Mittelwert & Grenzwert)',
      prompt:
        'Du kombinierst: FOR-Schleife & Array (L 10) + Datentyp-Umwandlung (L 3) + Vergleiche (L 5).\n' +
        'Speichere die 4 Sensorwerte #wert0 bis #wert3 im Array #statWerte (Array[0..3] of Int). Belege #tempSumme := 0 und #tempFehler := 0 vor der FOR-Schleife vor. Addiere in einer FOR-Schleife (0 bis #MAX_INDEX) alle Werte zu #tempSumme und zähle in #tempFehler, wie viele Werte größer als #GRENZE (50) sind. Berechne #mittelwert als Real (mit INT_TO_REAL und #ANZAHL_WERTE = 4.0) und schalte #alarm ein, sobald #tempFehler > 0 ist.',
      vars: [
        { section: 'Input', name: 'wert0', type: 'Int', startValue: 40, ui: 'number' },
        { section: 'Input', name: 'wert1', type: 'Int', startValue: 45, ui: 'number' },
        { section: 'Input', name: 'wert2', type: 'Int', startValue: 55, ui: 'number' },
        { section: 'Input', name: 'wert3', type: 'Int', startValue: 60, ui: 'number' },
        { section: 'Constant', name: 'MAX_INDEX', type: 'Int', startValue: 3 },
        { section: 'Constant', name: 'GRENZE', type: 'Int', startValue: 50 },
        { section: 'Constant', name: 'ANZAHL_WERTE', type: 'Real', startValue: 4.0 },
        { section: 'Static', name: 'statWerte', type: 'Array[0..3] of Int' },
        { section: 'Temp', name: 'tempI', type: 'Int' },
        { section: 'Temp', name: 'tempSumme', type: 'Int' },
        { section: 'Temp', name: 'tempFehler', type: 'Int' },
        { section: 'Output', name: 'mittelwert', type: 'Real', ui: 'display' },
        { section: 'Output', name: 'fehlerAnzahl', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'alarm', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// 1. #wert0 bis #wert3 in #statWerte[0] bis #statWerte[3] schreiben\n// 2. #tempSumme := 0 und #tempFehler := 0 vor der FOR-Schleife vorbelegen\n// 3. FOR-Schleife von 0 TO #MAX_INDEX: Summe bilden und Werte > #GRENZE zählen\n// 4. #mittelwert (INT_TO_REAL), #fehlerAnzahl und #alarm zuweisen\n`,
      hint1: 'Weißt du noch aus Lektion 3 und 5? Vor der Division durch #ANZAHL_WERTE musst du #tempSumme mit INT_TO_REAL umwandeln, sonst gehen Nachkommastellen verloren. Und Temp-Variablen vor der Schleife immer auf 0 setzen!',
      hint2: '#statWerte[0] := #wert0;\n#statWerte[1] := #wert1;\n#statWerte[2] := #wert2;\n#statWerte[3] := #wert3;\n#tempSumme := 0;\n#tempFehler := 0;\nFOR #tempI := 0 TO #MAX_INDEX DO\n  #tempSumme := #tempSumme + #statWerte[#tempI];\n  IF #statWerte[#tempI] > #GRENZE THEN\n    #tempFehler := #tempFehler + 1;\n  END_IF;\nEND_FOR;\n#mittelwert := INT_TO_REAL(#tempSumme) / #ANZAHL_WERTE;\n#fehlerAnzahl := #tempFehler;\n#alarm := #tempFehler > 0;',
      solution: `// Sensorwerte ins Array übernehmen\n#statWerte[0] := #wert0;\n#statWerte[1] := #wert1;\n#statWerte[2] := #wert2;\n#statWerte[3] := #wert3;\n\n// Temp-Variablen vor der Schleife sauber vorbelegen\n#tempSumme := 0;\n#tempFehler := 0;\n\n// Alle 4 Messwerte summieren und Grenzwertverletzungen zählen\nFOR #tempI := 0 TO #MAX_INDEX DO\n  #tempSumme := #tempSumme + #statWerte[#tempI];\n  IF #statWerte[#tempI] > #GRENZE THEN\n    #tempFehler := #tempFehler + 1;\n  END_IF;\nEND_FOR;\n\n// Ausgänge einmal am Ende zuweisen\n#mittelwert := INT_TO_REAL(#tempSumme) / #ANZAHL_WERTE;\n#fehlerAnzahl := #tempFehler;\n#alarm := #tempFehler > 0;`,
      praise: 'Perfekt! Array, FOR-Schleife, sauber vorbelegte Temp-Variablen und genaue Real-Berechnung in einem Baustein vereint.',
      tests: [
        {
          desc: '40/45/55/60 → Mittelwert 50.0, 2 Fehler, Alarm EIN; danach 20/21/20/21 → 20.5, 0 Fehler',
          steps: [
            { inputs: { wert0: 40, wert1: 45, wert2: 55, wert3: 60 }, cycles: 1, expect: { mittelwert: 50.0, fehlerAnzahl: 2, alarm: true } },
            { inputs: { wert0: 20, wert1: 21, wert2: 20, wert3: 21 }, cycles: 1, expect: { mittelwert: 20.5, fehlerAnzahl: 0, alarm: false } }
          ]
        },
        {
          desc: 'Exakt auf Grenzwert 50 → kein Fehler; ab 51 → 1 Fehler und Alarm',
          steps: [
            { inputs: { wert0: 50, wert1: 50, wert2: 50, wert3: 50 }, cycles: 1, expect: { mittelwert: 50.0, fehlerAnzahl: 0, alarm: false } },
            { inputs: { wert0: 50, wert1: 51, wert2: 50, wert3: 50 }, cycles: 1, expect: { mittelwert: 50.25, fehlerAnzahl: 1, alarm: true } }
          ]
        }
      ]
    }
  ],

  11: [
    {
      id: '11-4',
      level: 'Aufgabe 4 (Kombi – Stanzmaschine mit Schrittkette & Wartungszähler)',
      prompt:
        'Du kombinierst: Schrittkette mit CASE (L 11) + Timer TON (L 8) + Zähler CTU (L 9) + Öffner (L 4).\n' +
        'Programmiere eine Stanz-Schrittkette (#statStep): Schritt 0 wartet auf #start (nur bei #sicherheit UND NOT #instWartung.Q) → Schritt 10: #tempSpanner := TRUE bis #sensorGespannt → Schritt 20: #tempSpanner und #tempStanze := TRUE (1 s mit #instStanzzeit) → Schritt 30: Rückfahrt (0,5 s mit #instRueckzeit, beide aus) → Schritt 0. #instWartung (CTU, PV := #MAX_HUEBE = 2) zählt jeden Schritt 20 (CU := #statStep = 20, Reset #wartungReset). Ist #sicherheit FALSE, springt die Kette vor dem CASE sofort auf 0. Belege #tempSpanner und #tempStanze vor dem CASE mit FALSE vor.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'sicherheit', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 'sensorGespannt', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'wartungReset', type: 'Bool', ui: 'button' },
        { section: 'Constant', name: 'MAX_HUEBE', type: 'Int', startValue: 2 },
        { section: 'Static', name: 'statStep', type: 'Int' },
        { section: 'Static', name: 'instStanzzeit', type: 'TON' },
        { section: 'Static', name: 'instRueckzeit', type: 'TON' },
        { section: 'Static', name: 'instWartung', type: 'CTU' },
        { section: 'Temp', name: 'tempSpanner', type: 'Bool' },
        { section: 'Temp', name: 'tempStanze', type: 'Bool' },
        { section: 'Output', name: 'spanner', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'stanze', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'huebe', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'wartungAktiv', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// 1. #instStanzzeit (1 s), #instRueckzeit (500 ms) und #instWartung (CTU) bedingungslos vor dem CASE aufrufen\n// 2. Sicherheits-Öffner (#sicherheit = FALSE -> #statStep := 0) prüfen\n// 3. #tempSpanner := FALSE und #tempStanze := FALSE vor dem CASE vorbelegen\n// 4. CASE #statStep OF (0 -> 10 -> 20 -> 30 -> 0, inkl. ELSE)\n// 5. #spanner, #stanze, #huebe und #wartungAktiv einmal am Ende zuweisen\n`,
      hint1: 'Weißt du noch aus Lektion 8 und 9? Timer und Zähler gehören bedingungslos vor das CASE (z. B. CU := #statStep = 20). Und vergiss nicht, #tempSpanner und #tempStanze vor dem CASE mit FALSE vorzubelegen.',
      hint2: '#instStanzzeit(IN := #statStep = 20, PT := T#1s);\n#instRueckzeit(IN := #statStep = 30, PT := T#500ms);\n#instWartung(CU := #statStep = 20, R := #wartungReset, PV := #MAX_HUEBE);\nIF NOT #sicherheit THEN\n  #statStep := 0;\nEND_IF;\n#tempSpanner := FALSE;\n#tempStanze := FALSE;\nCASE #statStep OF\n  0: IF #start AND #sicherheit AND NOT #instWartung.Q THEN #statStep := 10; END_IF;\n  10: #tempSpanner := TRUE; IF #sensorGespannt THEN #statStep := 20; END_IF;\n  20: #tempSpanner := TRUE; #tempStanze := TRUE; IF #instStanzzeit.Q THEN #statStep := 30; END_IF;\n  30: IF #instRueckzeit.Q THEN #statStep := 0; END_IF;\nELSE\n  #statStep := 0;\nEND_CASE;\n#spanner := #tempSpanner;\n#stanze := #tempStanze;\n#huebe := #instWartung.CV;\n#wartungAktiv := #instWartung.Q;',
      solution: `// Timer und Wartungszähler bedingungslos vor dem CASE aufrufen\n#instStanzzeit(IN := #statStep = 20, PT := T#1s);\n#instRueckzeit(IN := #statStep = 30, PT := T#500ms);\n#instWartung(CU := #statStep = 20, R := #wartungReset, PV := #MAX_HUEBE);\n\n// Sicherheits-Öffner setzt jederzeit auf Grundstellung\nIF NOT #sicherheit THEN\n  #statStep := 0;\nEND_IF;\n\n// Temp-Variablen vor dem CASE mit FALSE vorbelegen\n#tempSpanner := FALSE;\n#tempStanze := FALSE;\n\nCASE #statStep OF\n  0: // Bereit (gesperrt, wenn Wartung fällig ist)\n    IF #start AND #sicherheit AND NOT #instWartung.Q THEN\n      #statStep := 10;\n    END_IF;\n  10: // Werkstück spannen\n    #tempSpanner := TRUE;\n    IF #sensorGespannt THEN\n      #statStep := 20;\n    END_IF;\n  20: // Stanzen (1 s)\n    #tempSpanner := TRUE;\n    #tempStanze := TRUE;\n    IF #instStanzzeit.Q THEN\n      #statStep := 30;\n    END_IF;\n  30: // Rückfahrt (0,5 s)\n    IF #instRueckzeit.Q THEN\n      #statStep := 0;\n    END_IF;\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// Ausgänge einmal am Ende beschreiben\n#spanner := #tempSpanner;\n#stanze := #tempStanze;\n#huebe := #instWartung.CV;\n#wartungAktiv := #instWartung.Q;`,
      praise: 'Klasse! Schrittkette, Zeitsteuerung, Wartungszähler und Sicherheits-Öffner arbeiten sauber und wartungsfreundlich zusammen.',
      tests: [
        {
          desc: 'Zwei Stanzhübe → Wartungssperre aktiv (Neustart gesperrt) → Reset gibt wieder frei',
          steps: [
            { inputs: { start: true, sicherheit: true, sensorGespannt: false, wartungReset: false }, cycles: 1, cycleMs: 100, expect: { huebe: 0, wartungAktiv: false } },
            { inputs: { start: false, sensorGespannt: false }, cycles: 1, cycleMs: 100, expect: { spanner: true, stanze: false } },
            { inputs: { sensorGespannt: true }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { sensorGespannt: false }, cycles: 1, cycleMs: 100, expect: { spanner: true, stanze: true, huebe: 1, wartungAktiv: false } },
            { inputs: { sensorGespannt: false }, cycles: 8, cycleMs: 100, expect: { spanner: true, stanze: true } },
            { inputs: { sensorGespannt: false }, cycles: 2, cycleMs: 100, expect: { spanner: false, stanze: false } },
            { inputs: { sensorGespannt: false }, cycles: 4, cycleMs: 100, expect: { spanner: false, stanze: false, huebe: 1 } },
            { inputs: { start: true }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { start: false, sensorGespannt: true }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { sensorGespannt: false }, cycles: 1, cycleMs: 100, expect: { stanze: true, huebe: 2, wartungAktiv: true } },
            { inputs: { sensorGespannt: false }, cycles: 15, cycleMs: 100, expect: { spanner: false, stanze: false, huebe: 2, wartungAktiv: true } },
            { inputs: { start: true }, cycles: 2, cycleMs: 100, expect: { spanner: false, stanze: false, wartungAktiv: true } },
            { inputs: { start: false, wartungReset: true }, cycles: 1, cycleMs: 100, expect: { huebe: 0, wartungAktiv: false } }
          ]
        },
        {
          desc: 'Sicherheits-Öffner bricht mitten im Stanzen sofort ab und bleibt in Schritt 0',
          steps: [
            { inputs: { start: true, sicherheit: true, sensorGespannt: false, wartungReset: false }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { start: false, sensorGespannt: true }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { sensorGespannt: false }, cycles: 1, cycleMs: 100, expect: { spanner: true, stanze: true, huebe: 1 } },
            { inputs: { sicherheit: false }, cycles: 1, cycleMs: 100, expect: { spanner: false, stanze: false } },
            { inputs: { sicherheit: true }, cycles: 1, cycleMs: 100, expect: { spanner: false, stanze: false } }
          ]
        }
      ]
    }
  ],

  12: [
    {
      id: '12-4',
      level: 'Aufgabe 4 (Kombi – Förderband mit Hand/Auto-Betrieb & Kistenzähler)',
      prompt:
        'Du kombinierst: Förderband mit CTU & TOF (L 12) + Betriebsarten-CASE (L 7) + Öffner-Stopp (L 4).\n' +
        'Erweitere das Förderband um #betriebsart: 0 = Aus, 1 = Hand (#tempFreigabe folgt #tasterHand, auch bei voller Kiste), 2 = Automatik (Selbsthaltung #statAuto mit #start, Öffner #stopp und Abschaltung bei voller Kiste), ELSE = Störung (#tempStoerung := TRUE). Belege #tempFreigabe und #tempStoerung vor dem CASE mit FALSE vor. Rufe #instZaehler (CTU, #sensor, #reset, PV := #MAX_TEILE = 4) vor dem CASE und #instNachlauf (TOF, IN := #tempFreigabe, PT := T#1s) nach dem CASE bedingungslos auf. Gib #band, #anzahl, #kisteVoll und #lampeStoerung aus.',
      vars: [
        { section: 'Input', name: 'betriebsart', type: 'Int', startValue: 2, ui: 'number' },
        { section: 'Input', name: 'tasterHand', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stopp', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 'sensor', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'reset', type: 'Bool', ui: 'button' },
        { section: 'Constant', name: 'MAX_TEILE', type: 'Int', startValue: 4 },
        { section: 'Static', name: 'statAuto', type: 'Bool' },
        { section: 'Static', name: 'instZaehler', type: 'CTU' },
        { section: 'Static', name: 'instNachlauf', type: 'TOF' },
        { section: 'Temp', name: 'tempFreigabe', type: 'Bool' },
        { section: 'Temp', name: 'tempStoerung', type: 'Bool' },
        { section: 'Output', name: 'band', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'anzahl', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'kisteVoll', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'lampeStoerung', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// 1. #instZaehler (CTU) bedingungslos vor dem CASE aufrufen\n// 2. #tempFreigabe := FALSE und #tempStoerung := FALSE vor dem CASE vorbelegen\n// 3. CASE #betriebsart OF (0 = Aus, 1 = Hand, 2 = Automatik, ELSE = Störung)\n// 4. #instNachlauf (TOF, T#1s) bedingungslos mit IN := #tempFreigabe aufrufen\n// 5. #band, #anzahl, #kisteVoll und #lampeStoerung zuweisen\n`,
      hint1: 'Weißt du noch aus Lektion 7 und 4? Belege #tempFreigabe und #tempStoerung vor dem CASE mit FALSE vor. In Zweig 2 schreibst du die Selbsthaltung (#start OR #statAuto) AND #stopp AND NOT #instZaehler.Q.',
      hint2: '#instZaehler(CU := #sensor, R := #reset, PV := #MAX_TEILE);\n#tempFreigabe := FALSE;\n#tempStoerung := FALSE;\nCASE #betriebsart OF\n  0: #statAuto := FALSE;\n  1: #statAuto := FALSE; #tempFreigabe := #tasterHand;\n  2: #statAuto := (#start OR #statAuto) AND #stopp AND NOT #instZaehler.Q; #tempFreigabe := #statAuto;\nELSE\n  #statAuto := FALSE;\n  #tempStoerung := TRUE;\nEND_CASE;\n#instNachlauf(IN := #tempFreigabe, PT := T#1s);\n#band := #instNachlauf.Q;\n#anzahl := #instZaehler.CV;\n#kisteVoll := #instZaehler.Q;\n#lampeStoerung := #tempStoerung;',
      solution: `// Zähler bedingungslos vor dem CASE aufrufen\n#instZaehler(CU := #sensor, R := #reset, PV := #MAX_TEILE);\n\n// Temp-Variablen vor dem CASE mit FALSE vorbelegen\n#tempFreigabe := FALSE;\n#tempStoerung := FALSE;\n\nCASE #betriebsart OF\n  0: // Aus\n    #statAuto := FALSE;\n  1: // Handbetrieb\n    #statAuto := FALSE;\n    #tempFreigabe := #tasterHand;\n  2: // Automatikbetrieb mit Selbsthaltung und Kiste-voll-Sperre\n    #statAuto := (#start OR #statAuto) AND #stopp AND NOT #instZaehler.Q;\n    #tempFreigabe := #statAuto;\nELSE\n  #statAuto := FALSE;\n  #tempStoerung := TRUE;\nEND_CASE;\n\n// Nachlauf-Timer bedingungslos nach dem CASE aufrufen\n#instNachlauf(IN := #tempFreigabe, PT := T#1s);\n\n// Ausgänge einmal am Ende beschreiben\n#band := #instNachlauf.Q;\n#anzahl := #instZaehler.CV;\n#kisteVoll := #instZaehler.Q;\n#lampeStoerung := #tempStoerung;`,
      praise: 'Hervorragend! Dein Förderband beherrscht jetzt Hand-, Automatik- und Störungsbetrieb inklusive Zähler und Nachlauf.',
      tests: [
        {
          desc: 'Automatik (2): Start → 4 Teile zählen → Kiste voll → 1 s Nachlauf → Band stoppt',
          steps: [
            { inputs: { betriebsart: 2, tasterHand: false, start: true, stopp: true, sensor: false, reset: false }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 0, kisteVoll: false, lampeStoerung: false } },
            { inputs: { start: false, sensor: true }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 1 } },
            { inputs: { sensor: false }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 1 } },
            { inputs: { sensor: true }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 2 } },
            { inputs: { sensor: false }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 2 } },
            { inputs: { sensor: true }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 3 } },
            { inputs: { sensor: false }, cycles: 1, cycleMs: 100, expect: { band: true, anzahl: 3 } },
            { inputs: { sensor: true }, cycles: 1, cycleMs: 100, expect: { anzahl: 4, kisteVoll: true, band: true } },
            { inputs: { sensor: false }, cycles: 8, cycleMs: 100, expect: { anzahl: 4, kisteVoll: true, band: true } },
            { inputs: { sensor: false }, cycles: 1, cycleMs: 100, expect: { anzahl: 4, kisteVoll: true, band: false } }
          ]
        },
        {
          desc: 'Handbetrieb (1) über Taster, Aus (0) stoppt nach Nachlauf, ungültige Wahl (5) meldet Störung',
          steps: [
            { inputs: { betriebsart: 1, tasterHand: true, start: false, stopp: true, sensor: false, reset: false }, cycles: 1, cycleMs: 100, expect: { band: true, lampeStoerung: false } },
            { inputs: { betriebsart: 0, tasterHand: true }, cycles: 10, cycleMs: 100, expect: { band: false, lampeStoerung: false } },
            { inputs: { betriebsart: 5, tasterHand: false }, cycles: 1, cycleMs: 100, expect: { band: false, lampeStoerung: true } }
          ]
        }
      ]
    }
  ],

  13: [
    {
      id: '13-4',
      level: 'Aufgabe 4 (Kombi – Tankstation mit eigenem FC, FB & Grenzwert)',
      prompt:
        'Du kombinierst: Eigene FCs & FBs mit := und => (L 13) + IF & Vergleiche (L 6, L 5) + Temp-Vorbelegung (L 7, L 10).\n' +
        'Rufe den FC "FC_Skalieren" auf, um #rohLiter (Input: liter) in Prozent (Output: prozent => #tempProzent) umzurechnen. Belege #tempAlarm vor dem IF mit FALSE vor und schalte #tempAlarm ein, wenn #tempProzent >= #MAX_PROZENT (90.0) ist. Steuere danach die Pumpe bedingungslos über die Multiinstanz #instPumpe (FB_Pumpe mit Inputs start, stopp und Output laeuft => #tempPumpeEin), sodass sie bei #stopp = FALSE oder #tempAlarm abschaltet. Gib #fuellProzent, #pumpe und #alarm aus.',
      blocks: {
        FC_Skalieren: {
          kind: 'FC',
          vars: [
            { section: 'Input', name: 'liter', type: 'Int' },
            { section: 'Constant', name: 'MAX_LITER', type: 'Real', startValue: 500.0 },
            { section: 'Constant', name: 'FAKTOR_PROZENT', type: 'Real', startValue: 100.0 },
            { section: 'Output', name: 'prozent', type: 'Real' }
          ],
          code: `#prozent := (INT_TO_REAL(#liter) / #MAX_LITER) * #FAKTOR_PROZENT;`
        },
        FB_Pumpe: {
          kind: 'FB',
          vars: [
            { section: 'Input', name: 'start', type: 'Bool' },
            { section: 'Input', name: 'stopp', type: 'Bool' },
            { section: 'Static', name: 'statEin', type: 'Bool' },
            { section: 'Output', name: 'laeuft', type: 'Bool' }
          ],
          code: `#statEin := (#start OR #statEin) AND #stopp;\n#laeuft := #statEin;`
        }
      },
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stopp', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 'rohLiter', type: 'Int', startValue: 250, ui: 'number' },
        { section: 'Constant', name: 'MAX_PROZENT', type: 'Real', startValue: 90.0 },
        { section: 'Static', name: 'instPumpe', type: 'FB_Pumpe' },
        { section: 'Temp', name: 'tempProzent', type: 'Real' },
        { section: 'Temp', name: 'tempPumpeEin', type: 'Bool' },
        { section: 'Temp', name: 'tempAlarm', type: 'Bool' },
        { section: 'Output', name: 'fuellProzent', type: 'Real', ui: 'display' },
        { section: 'Output', name: 'pumpe', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'alarm', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `//=============================================================================\n// Baustein: FB_Tankstation (NF003)\n//=============================================================================\n// 1. "FC_Skalieren"(liter := #rohLiter, prozent => #tempProzent); aufrufen\n// 2. #tempAlarm := FALSE vor dem IF vorbelegen und >= #MAX_PROZENT prüfen\n// 3. #instPumpe bedingungslos mit stopp := #stopp AND NOT #tempAlarm aufrufen\n// 4. #fuellProzent, #pumpe und #alarm zuweisen\n`,
      hint1: 'Weißt du noch aus Lektion 6 und 4? Belege #tempAlarm vor dem IF mit FALSE vor. Den Stopp-Eingang von #instPumpe verknüpfst du mit #stopp AND NOT #tempAlarm.',
      hint2: '"FC_Skalieren"(liter := #rohLiter, prozent => #tempProzent);\n#tempAlarm := FALSE;\nIF #tempProzent >= #MAX_PROZENT THEN\n  #tempAlarm := TRUE;\nEND_IF;\n#instPumpe(start := #start, stopp := #stopp AND NOT #tempAlarm, laeuft => #tempPumpeEin);\n#fuellProzent := #tempProzent;\n#pumpe := #tempPumpeEin;\n#alarm := #tempAlarm;',
      solution: `//=============================================================================\n// Baustein: FB_Tankstation (NF003)\n// Funktion: Füllstand per FC skalieren und Pumpe per Multiinstanz-FB steuern\n//=============================================================================\n// 1. Füllstand in Prozent über FC umrechnen\n"FC_Skalieren"(liter := #rohLiter, prozent => #tempProzent);\n\n// 2. Temp-Alarm vor dem IF mit FALSE vorbelegen und Grenzwert prüfen\n#tempAlarm := FALSE;\nIF #tempProzent >= #MAX_PROZENT THEN\n  #tempAlarm := TRUE;\nEND_IF;\n\n// 3. Pumpe über Multiinstanz-FB bedingungslos aufrufen\n#instPumpe(start := #start, stopp := #stopp AND NOT #tempAlarm, laeuft => #tempPumpeEin);\n\n// 4. Ausgänge einmal am Ende beschreiben\n#fuellProzent := #tempProzent;\n#pumpe := #tempPumpeEin;\n#alarm := #tempAlarm;`,
      praise: 'Stark! Du kombinierst eigene FCs, Multiinstanz-FBs, Grenzwert-Prüfung und saubere Temp-Vorbelegung wie ein erfahrener SPS-Programmierer.',
      tests: [
        {
          desc: '250 l → 50 %, Pumpe startet selbsthaltend; ab 450 l (90 %) → Alarm EIN & Pumpe AUS',
          steps: [
            { inputs: { start: true, stopp: true, rohLiter: 250 }, cycles: 1, expect: { fuellProzent: 50.0, pumpe: true, alarm: false } },
            { inputs: { start: false, stopp: true, rohLiter: 400 }, cycles: 1, expect: { fuellProzent: 80.0, pumpe: true, alarm: false } },
            { inputs: { start: false, stopp: true, rohLiter: 450 }, cycles: 1, expect: { fuellProzent: 90.0, pumpe: false, alarm: true } },
            { inputs: { start: false, stopp: true, rohLiter: 300 }, cycles: 1, expect: { fuellProzent: 60.0, pumpe: false, alarm: false } }
          ]
        },
        {
          desc: 'Öffner-Stopp schaltet Pumpe ab; bei vollem Tank (500 l = 100 %) startet sie nicht',
          steps: [
            { inputs: { start: true, stopp: true, rohLiter: 100 }, cycles: 1, expect: { fuellProzent: 20.0, pumpe: true, alarm: false } },
            { inputs: { start: false, stopp: false, rohLiter: 100 }, cycles: 1, expect: { fuellProzent: 20.0, pumpe: false, alarm: false } },
            { inputs: { start: true, stopp: true, rohLiter: 500 }, cycles: 1, expect: { fuellProzent: 100.0, pumpe: false, alarm: true } }
          ]
        }
      ]
    }
  ],

  15: [
    {
      id: '15-4',
      level: 'Aufgabe 4 (Kombi – Fehlersuche: Abfüllstation mit 3 Fehlern)',
      prompt:
        'Du kombinierst: Fehlersuche (L 15) + Timer TON (L 8) + Flanke R_TRIG (L 9) + Temp-Vorbelegung (L 7, L 10).\n' +
        'Im Startcode der Abfüllstation stecken alle drei Fallen auf einmal: 1) #instFuellzeit (TON, 1 s) steht im IF und klemmt nach dem Abschalten. 2) #statFlaschen zählt ohne #instFlanke (R_TRIG) jeden Zyklus hoch. 3) #ventil wird doppelt beschrieben, sodass #handVentil nicht wirkt. Finde und behebe alle drei Fehler (belege #tempVentil vor dem IF mit FALSE vor und weise #ventil einmal am Ende zu).',
      vars: [
        { section: 'Input', name: 'autoStart', type: 'Bool', ui: 'switch' },
        { section: 'Input', name: 'handVentil', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'sensorFlasche', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'reset', type: 'Bool', ui: 'button' },
        { section: 'Static', name: 'instFuellzeit', type: 'TON' },
        { section: 'Static', name: 'instFlanke', type: 'R_TRIG' },
        { section: 'Static', name: 'statFlaschen', type: 'Int' },
        { section: 'Temp', name: 'tempVentil', type: 'Bool' },
        { section: 'Output', name: 'ventil', type: 'Bool', ui: 'lamp-green' },
        { section: 'Output', name: 'flaschen', type: 'Int', ui: 'counter' }
      ],
      starterCode: `// FEHLER 1: Timer im IF!\nIF #autoStart THEN\n  #instFuellzeit(IN := TRUE, PT := T#1s);\nEND_IF;\n\n// FEHLER 2: Zählt ohne R_TRIG in jedem Zyklus hoch!\nIF #reset THEN\n  #statFlaschen := 0;\nELSIF #sensorFlasche THEN\n  #statFlaschen := #statFlaschen + 1;\nEND_IF;\n\n// FEHLER 3: Ausgang #ventil wird doppelt beschrieben!\n#ventil := #handVentil;\n#ventil := #instFuellzeit.Q;\n#flaschen := #statFlaschen;`,
      hint1: 'Weißt du noch aus Lektion 8, 9 und 10? Ziehe #instFuellzeit aus dem IF heraus, schalte #instFlanke(CLK := #sensorFlasche) vor das Zähl-IF und fasse #handVentil und #instFuellzeit.Q über #tempVentil zusammen.',
      hint2: '#instFuellzeit(IN := #autoStart, PT := T#1s);\n#instFlanke(CLK := #sensorFlasche);\nIF #reset THEN\n  #statFlaschen := 0;\nELSIF #instFlanke.Q THEN\n  #statFlaschen := #statFlaschen + 1;\nEND_IF;\n#tempVentil := FALSE;\nIF #handVentil OR #instFuellzeit.Q THEN\n  #tempVentil := TRUE;\nEND_IF;\n#ventil := #tempVentil;\n#flaschen := #statFlaschen;',
      solution: `// 1. Timer und Flankenerkennung bedingungslos aufrufen\n#instFuellzeit(IN := #autoStart, PT := T#1s);\n#instFlanke(CLK := #sensorFlasche);\n\n// 2. Flaschen nur bei steigender Flanke zählen\nIF #reset THEN\n  #statFlaschen := 0;\nELSIF #instFlanke.Q THEN\n  #statFlaschen := #statFlaschen + 1;\nEND_IF;\n\n// 3. Temp-Variable vor dem IF vorbelegen und Hand/Automatik verknüpfen\n#tempVentil := FALSE;\nIF #handVentil OR #instFuellzeit.Q THEN\n  #tempVentil := TRUE;\nEND_IF;\n\n// 4. Ausgänge einmal am Ende beschreiben\n#ventil := #tempVentil;\n#flaschen := #statFlaschen;`,
      praise: 'Volltreffer! Alle drei typischen SCL-Fallen in einem Rutsch erkannt und sauber behoben.',
      tests: [
        {
          desc: 'TON startet nach 1 s und geht beim Abschalten sofort aus; langes Sensorsignal zählt nur 1 Flasche; Reset nullt',
          steps: [
            { inputs: { autoStart: true, handVentil: false, sensorFlasche: false, reset: false }, cycles: 9, cycleMs: 100, expect: { ventil: false, flaschen: 0 } },
            { inputs: { autoStart: true, handVentil: false, sensorFlasche: true, reset: false }, cycles: 3, cycleMs: 100, expect: { ventil: true, flaschen: 1 } },
            { inputs: { autoStart: false, handVentil: false, sensorFlasche: false, reset: false }, cycles: 1, cycleMs: 100, expect: { ventil: false, flaschen: 1 } },
            { inputs: { autoStart: false, handVentil: false, sensorFlasche: false, reset: true }, cycles: 1, cycleMs: 100, expect: { ventil: false, flaschen: 0 } }
          ]
        },
        {
          desc: 'Hand-Ventil öffnet das Ventil auch bei ausgeschalteter Automatik',
          steps: [
            { inputs: { autoStart: false, handVentil: true, sensorFlasche: false, reset: false }, cycles: 1, cycleMs: 100, expect: { ventil: true } },
            { inputs: { autoStart: false, handVentil: false, sensorFlasche: false, reset: false }, cycles: 1, cycleMs: 100, expect: { ventil: false } }
          ]
        }
      ]
    }
  ],

  16: [
    {
      id: '16-4',
      level: 'Aufgabe 4 (Kombi – Factory I/O „From A to B“ mit Zähler, Nachlauf & REGIONs)',
      prompt:
        'Du kombinierst: Factory I/O Szene „From A to B“ (L 16) + Zähler CTU (L 9) + Timer TOF (L 8) + REGION-Gliederung.\n' +
        'Gliedere deinen Code in zwei REGIONs („Steuerung“ und „Ausgänge“). #instBoxCount (CTU) zählt Kisten am #sensor bis #MAX_BOXES (3), #reset nullt ihn. Ein Druck auf #start setzt #statRun (Selbsthaltung mit Öffner #stop; stoppt automatisch, sobald #instBoxCount.Q TRUE wird). Belege #tempConveyorCmd vor dem IF mit FALSE vor, setze es bei #statRun auf TRUE und rufe #instRunOn (TOF, 1 s) bedingungslos damit auf. Gib #conveyor, #boxCount und #fullLamp in der REGION Ausgänge aus.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stop', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 'sensor', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'reset', type: 'Bool', ui: 'button' },
        { section: 'Constant', name: 'MAX_BOXES', type: 'Int', startValue: 3 },
        { section: 'Static', name: 'statRun', type: 'Bool' },
        { section: 'Static', name: 'instBoxCount', type: 'CTU' },
        { section: 'Static', name: 'instRunOn', type: 'TOF' },
        { section: 'Temp', name: 'tempConveyorCmd', type: 'Bool' },
        { section: 'Output', name: 'conveyor', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'boxCount', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'fullLamp', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `REGION Steuerung\n  // 1. #instBoxCount (CTU) bedingungslos aufrufen\n  // 2. Selbsthaltung #statRun mit #start, #stop und NOT #instBoxCount.Q\n  // 3. #tempConveyorCmd := FALSE vorbelegen, bei #statRun auf TRUE setzen\n  // 4. #instRunOn (TOF, T#1s) bedingungslos aufrufen\nEND_REGION\n\nREGION Ausgänge\n  // 5. #conveyor, #boxCount und #fullLamp einmal zuweisen\nEND_REGION\n`,
      hint1: 'Weißt du noch aus Lektion 8 und 9? Eine REGION zählt nicht als IF – Timer und Zähler dürfen also direkt in REGION Steuerung stehen. Vergiss nicht, #tempConveyorCmd vor dem IF auf FALSE zu setzen.',
      hint2: 'REGION Steuerung\n  #instBoxCount(CU := #sensor, R := #reset, PV := #MAX_BOXES);\n  #statRun := (#start OR #statRun) AND #stop AND NOT #instBoxCount.Q;\n  #tempConveyorCmd := FALSE;\n  IF #statRun THEN\n    #tempConveyorCmd := TRUE;\n  END_IF;\n  #instRunOn(IN := #tempConveyorCmd, PT := T#1s);\nEND_REGION\n\nREGION Ausgänge\n  #conveyor := #instRunOn.Q;\n  #boxCount := #instBoxCount.CV;\n  #fullLamp := #instBoxCount.Q;\nEND_REGION',
      solution: `REGION Steuerung\n  // Kistenzähler bedingungslos aufrufen\n  #instBoxCount(CU := #sensor, R := #reset, PV := #MAX_BOXES);\n\n  // Selbsthaltung mit Öffner-Stopp und Kiste-voll-Sperre\n  #statRun := (#start OR #statRun) AND #stop AND NOT #instBoxCount.Q;\n\n  // Temp-Variable vor dem IF sauber vorbelegen\n  #tempConveyorCmd := FALSE;\n  IF #statRun THEN\n    #tempConveyorCmd := TRUE;\n  END_IF;\n\n  // Nachlauf-Timer (1 s) bedingungslos aufrufen\n  #instRunOn(IN := #tempConveyorCmd, PT := T#1s);\nEND_REGION\n\nREGION Ausgänge\n  // Ausgänge gesammelt zuweisen\n  #conveyor := #instRunOn.Q;\n  #boxCount := #instBoxCount.CV;\n  #fullLamp := #instBoxCount.Q;\nEND_REGION`,
      praise: 'Super! Mit REGION-Struktur, Zähler und Nachlauf ist deine Factory-I/O-Szene direkt bereit für den .scl-Export ins TIA Portal.',
      tests: [
        {
          desc: 'Start → 3 Kisten zählen → Voll-Lampe an → 1 s Nachlauf → Stopp, danach Reset',
          steps: [
            { inputs: { start: true, stop: true, sensor: false, reset: false }, cycles: 1, cycleMs: 100, expect: { conveyor: true, boxCount: 0, fullLamp: false } },
            { inputs: { start: false, sensor: true }, cycles: 1, cycleMs: 100, expect: { conveyor: true, boxCount: 1, fullLamp: false } },
            { inputs: { sensor: false }, cycles: 1, cycleMs: 100, expect: { conveyor: true, boxCount: 1 } },
            { inputs: { sensor: true }, cycles: 1, cycleMs: 100, expect: { conveyor: true, boxCount: 2, fullLamp: false } },
            { inputs: { sensor: false }, cycles: 1, cycleMs: 100, expect: { conveyor: true, boxCount: 2 } },
            { inputs: { sensor: true }, cycles: 1, cycleMs: 100, expect: { boxCount: 3, fullLamp: true, conveyor: true } },
            { inputs: { sensor: false }, cycles: 8, cycleMs: 100, expect: { boxCount: 3, fullLamp: true, conveyor: true } },
            { inputs: { sensor: false }, cycles: 1, cycleMs: 100, expect: { boxCount: 3, fullLamp: true, conveyor: false } },
            { inputs: { sensor: false, reset: true }, cycles: 1, cycleMs: 100, expect: { boxCount: 0, fullLamp: false, conveyor: false } }
          ]
        },
        {
          desc: 'Öffner-Stopp beendet Selbsthaltung, Band läuft 1 s nach und stoppt dann',
          steps: [
            { inputs: { start: true, stop: true, sensor: false, reset: false }, cycles: 1, cycleMs: 100, expect: { conveyor: true } },
            { inputs: { start: false, stop: false }, cycles: 1, cycleMs: 100, expect: { conveyor: true } },
            { inputs: { stop: true }, cycles: 8, cycleMs: 100, expect: { conveyor: true } },
            { inputs: { stop: true }, cycles: 1, cycleMs: 100, expect: { conveyor: false } }
          ]
        }
      ]
    }
  ]
};