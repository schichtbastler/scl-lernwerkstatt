export const KOMBI_A = {
  3: [
    {
      id: '3-4',
      level: 'Aufgabe 4 (Kombi – Analogwert in Prozent & gerundet)',
      prompt:
        'Du kombinierst: Datentypen & Umwandlung in BEIDE Richtungen (L 3) + Zuweisung & Styleguide-Namen (L 1, L 2).\\n' +
        'Ein Füllstandssensor liefert den Analog-Rohwert #rohwert (Int, 0 bis 27648). Rechne ihn in Prozent um: Wandle #rohwert mit INT_TO_REAL in eine Kommazahl um, multipliziere mit #PROZENT_MAX (100.0) und teile durch #ROHWERT_MAX (27648.0). Speichere das Ergebnis in #tempProzent und gib es auf #fuellstandProzent (Real, mit Nachkommastellen) aus. Für die einfache Anzeige am Bedienpanel gibst du den Wert zusätzlich mit REAL_TO_INT gerundet auf #fuellstandGerundet (Int) aus. Schalte außerdem die grüne Lampe #lampeBereit über den Schalter #freigabe.',
      vars: [
        { section: 'Input', name: 'rohwert', type: 'Int', startValue: 10000, ui: 'number' },
        { section: 'Input', name: 'freigabe', type: 'Bool', ui: 'switch' },
        { section: 'Constant', name: 'ROHWERT_MAX', type: 'Real', startValue: 27648.0 },
        { section: 'Constant', name: 'PROZENT_MAX', type: 'Real', startValue: 100.0 },
        { section: 'Temp', name: 'tempProzent', type: 'Real' },
        { section: 'Output', name: 'fuellstandProzent', type: 'Real', ui: 'display' },
        { section: 'Output', name: 'fuellstandGerundet', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'lampeBereit', type: 'Bool', ui: 'lamp-green' }
      ],
      starterCode: `// 1. #rohwert mit INT_TO_REAL umwandeln, * #PROZENT_MAX / #ROHWERT_MAX rechnen und in #tempProzent speichern\n// 2. #tempProzent auf #fuellstandProzent ausgeben\n// 3. #tempProzent mit REAL_TO_INT gerundet auf #fuellstandGerundet ausgeben\n// 4. #lampeBereit über #freigabe schalten\n`,
      hint1: 'Weißt du noch aus Lektion 1 und 2? Links von := steht das Ziel, Temp-Variablen (temp...) sind Zwischenspeicher. Warum überhaupt Real? 10000 * 100 / 27648 = 36,17 % – mit Int wäre schon 10000 * 100 zu groß (Int geht nur bis 32767) und die Nachkommastellen fielen weg. Erst ganz am Ende rundest du für die Anzeige wieder auf eine ganze Zahl.',
      hint2: '#tempProzent := INT_TO_REAL(#rohwert) * #PROZENT_MAX / #ROHWERT_MAX;\n#fuellstandProzent := #tempProzent;\n#fuellstandGerundet := REAL_TO_INT(#tempProzent);\n#lampeBereit := #freigabe;',
      solution: `// Analog-Rohwert (0..27648) als Kommazahl in Prozent umrechnen\n#tempProzent := INT_TO_REAL(#rohwert) * #PROZENT_MAX / #ROHWERT_MAX;\n// Genauer Wert mit Nachkommastellen\n#fuellstandProzent := #tempProzent;\n// Für das Bedienpanel auf eine ganze Zahl runden\n#fuellstandGerundet := REAL_TO_INT(#tempProzent);\n// Bereitschaftslampe direkt schalten\n#lampeBereit := #freigabe;`,
      praise: 'Klasse! Du hast gesehen, wofür man beide Umwandlungen braucht: INT_TO_REAL, damit beim Rechnen keine Nachkommastellen verloren gehen, und REAL_TO_INT, um das Ergebnis am Ende für die Anzeige zu runden.',
      tests: [
        {
          desc: 'Rohwert 10000 → 36,17 % (gerundet 36), 13824 → 50,0 % (gerundet 50); Lampe folgt Freigabe',
          steps: [
            { inputs: { rohwert: 10000, freigabe: true }, cycles: 1, expect: { fuellstandProzent: 36.169, fuellstandGerundet: 36, lampeBereit: true } },
            { inputs: { rohwert: 13824, freigabe: false }, cycles: 1, expect: { fuellstandProzent: 50.0, fuellstandGerundet: 50, lampeBereit: false } }
          ]
        },
        {
          desc: 'Rohwert 20000 → 72,34 % (gerundet 72), 0 → 0 %, 27648 → 100 %',
          steps: [
            { inputs: { rohwert: 20000, freigabe: false }, cycles: 1, expect: { fuellstandProzent: 72.338, fuellstandGerundet: 72, lampeBereit: false } },
            { inputs: { rohwert: 0, freigabe: true }, cycles: 1, expect: { fuellstandProzent: 0.0, fuellstandGerundet: 0, lampeBereit: true } },
            { inputs: { rohwert: 27648, freigabe: true }, cycles: 1, expect: { fuellstandProzent: 100.0, fuellstandGerundet: 100, lampeBereit: true } }
          ]
        }
      ]
    }
  ],

  4: [
    {
      id: '4-4',
      level: 'Aufgabe 4 (Kombi – Zweihand-Presse mit Meldeleuchte)',
      prompt:
        'Du kombinierst: Logik, Selbsthaltung & Öffner (L 4) + Datentyp Bool & saubere Zuweisung (L 3, L 1).\n' +
        'Eine Werkstattpresse startet erst, wenn beide Starttaster (#tasterLinks AND #tasterRechts) gleichzeitig gedrückt werden. Speichere den Zustand in #statPresse (Selbsthaltung) mit Stopp-Öffner #stopp. Schalte #presse ein und zeige über #lampeAus an, wenn die Presse steht (NOT #statPresse).',
      vars: [
        { section: 'Input', name: 'tasterLinks', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'tasterRechts', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stopp', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Static', name: 'statPresse', type: 'Bool' },
        { section: 'Output', name: 'presse', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'lampeAus', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// 1. Zweihand-Start (#tasterLinks AND #tasterRechts) mit Selbsthaltung #statPresse und Öffner #stopp\n// 2. Ausgang #presse zuweisen\n// 3. Meldeleuchte #lampeAus mit NOT #statPresse schalten\n`,
      hint1: 'Weißt du noch aus Lektion 3 und 4? Bool-Signale haben nur TRUE oder FALSE – ein Öffner (#stopp) ist ungedrückt TRUE und wird mit AND angehängt. Bei gemischtem AND/OR immer Klammern setzen!',
      hint2: '#statPresse := ((#tasterLinks AND #tasterRechts) OR #statPresse) AND #stopp;\n#presse := #statPresse;\n#lampeAus := NOT #statPresse;',
      solution: `// Zweihand-Start mit Selbsthaltung und Öffner-Stopp\n#statPresse := ((#tasterLinks AND #tasterRechts) OR #statPresse) AND #stopp;\n// Ausgänge einmal am Ende beschreiben\n#presse := #statPresse;\n#lampeAus := NOT #statPresse;`,
      praise: 'Stark! Zweihand-Start, Selbsthaltung, Öffner-Stopp und invertierte Meldeleuchte sitzen wie aus dem Lehrbuch.',
      tests: [
        {
          desc: 'Einzeltaster startet nicht, Zweihand startet und hält, Stopp schaltet ab',
          steps: [
            { inputs: { tasterLinks: false, tasterRechts: false, stopp: true }, cycles: 1, expect: { presse: false, lampeAus: true } },
            { inputs: { tasterLinks: true, tasterRechts: false, stopp: true }, cycles: 1, expect: { presse: false, lampeAus: true } },
            { inputs: { tasterLinks: true, tasterRechts: true, stopp: true }, cycles: 1, expect: { presse: true, lampeAus: false } },
            { inputs: { tasterLinks: false, tasterRechts: false, stopp: true }, cycles: 1, expect: { presse: true, lampeAus: false } },
            { inputs: { tasterLinks: false, tasterRechts: false, stopp: false }, cycles: 1, expect: { presse: false, lampeAus: true } }
          ]
        },
        {
          desc: 'Nur rechter Taster startet nicht; bei gedrücktem Stopp startet auch Zweihand nicht',
          steps: [
            { inputs: { tasterLinks: false, tasterRechts: true, stopp: true }, cycles: 1, expect: { presse: false, lampeAus: true } },
            { inputs: { tasterLinks: true, tasterRechts: true, stopp: false }, cycles: 1, expect: { presse: false, lampeAus: true } }
          ]
        }
      ]
    }
  ],

  5: [
    {
      id: '5-4',
      level: 'Aufgabe 4 (Kombi – Tank-Befüllung mit Füllstandsgrenze)',
      prompt:
        'Du kombinierst: Vergleichen & Rechnen (L 5) + Selbsthaltung mit Öffner (L 4).\n' +
        'Eine Füllpumpe (#pumpe) läuft über #start, #stopp (Öffner) und #statPumpe in Selbsthaltung. Sobald #fuellstand größer oder gleich #MAX_FUELLSTAND (800 l) ist, schaltet die Pumpe automatisch ab. Berechne #restMenge := #MAX_FUELLSTAND - #fuellstand und schalte #lampeFastVoll ein, wenn #fuellstand größer als #GRENZE_FAST_VOLL (700 l) ist.\n' +
        'Zum Ausprobieren: Starte die Pumpe und schiebe dann den Füllstand-Regler nach oben – die Simulation füllt den Tank nicht von allein. Bei 800 l muss die Pumpe stehen bleiben.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stopp', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 'fuellstand', type: 'Int', startValue: 200, ui: 'slider', min: 0, max: 1000, step: 10 },
        { section: 'Constant', name: 'MAX_FUELLSTAND', type: 'Int', startValue: 800 },
        { section: 'Constant', name: 'GRENZE_FAST_VOLL', type: 'Int', startValue: 700 },
        { section: 'Static', name: 'statPumpe', type: 'Bool' },
        { section: 'Output', name: 'pumpe', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'restMenge', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'lampeFastVoll', type: 'Bool', ui: 'lamp-amber' }
      ],
      starterCode: `// 1. Selbsthaltung #statPumpe mit #start, #stopp und Abschaltung bei #fuellstand >= #MAX_FUELLSTAND\n// 2. #restMenge berechnen\n// 3. #lampeFastVoll bei #fuellstand > #GRENZE_FAST_VOLL schalten\n// 4. #pumpe zuweisen\n`,
      hint1: 'Weißt du noch aus Lektion 4? Bei einer Selbsthaltung hängst du jede Abschaltbedingung mit AND NOT (...) an.',
      hint2: '#statPumpe := (#start OR #statPumpe) AND #stopp AND NOT (#fuellstand >= #MAX_FUELLSTAND);\n#restMenge := #MAX_FUELLSTAND - #fuellstand;\n#lampeFastVoll := #fuellstand > #GRENZE_FAST_VOLL;\n#pumpe := #statPumpe;',
      solution: `// Selbsthaltung mit Öffner-Stopp und Voll-Abschaltung\n#statPumpe := (#start OR #statPumpe) AND #stopp AND NOT (#fuellstand >= #MAX_FUELLSTAND);\n// Restmenge, Vorwarnung und Pumpe ausgeben\n#restMenge := #MAX_FUELLSTAND - #fuellstand;\n#lampeFastVoll := #fuellstand > #GRENZE_FAST_VOLL;\n#pumpe := #statPumpe;`,
      praise: 'Super! Du hast Vergleichsoperatoren, Berechnung und Selbsthaltung sauber zu einer echten Tanksteuerung verbunden.',
      tests: [
        {
          desc: 'Start bei 200 l → läuft, 750 l → Fast-Voll-Lampe an, 800 l → Pumpe schaltet ab',
          steps: [
            { inputs: { start: true, stopp: true, fuellstand: 200 }, cycles: 1, expect: { pumpe: true, restMenge: 600, lampeFastVoll: false } },
            { inputs: { start: false, stopp: true, fuellstand: 700 }, cycles: 1, expect: { pumpe: true, restMenge: 100, lampeFastVoll: false } },
            { inputs: { start: false, stopp: true, fuellstand: 750 }, cycles: 1, expect: { pumpe: true, restMenge: 50, lampeFastVoll: true } },
            { inputs: { start: false, stopp: true, fuellstand: 800 }, cycles: 1, expect: { pumpe: false, restMenge: 0, lampeFastVoll: true } },
            { inputs: { start: false, stopp: true, fuellstand: 500 }, cycles: 1, expect: { pumpe: false, restMenge: 300, lampeFastVoll: false } }
          ]
        },
        {
          desc: 'Öffner-Stopp beendet Befüllung sofort; bei vollem Tank startet Pumpe nicht',
          steps: [
            { inputs: { start: true, stopp: true, fuellstand: 300 }, cycles: 1, expect: { pumpe: true, restMenge: 500 } },
            { inputs: { start: false, stopp: false, fuellstand: 300 }, cycles: 1, expect: { pumpe: false, restMenge: 500 } },
            { inputs: { start: true, stopp: true, fuellstand: 800 }, cycles: 1, expect: { pumpe: false, restMenge: 0, lampeFastVoll: true } }
          ]
        }
      ]
    }
  ],

  6: [
    {
      id: '6-4',
      level: 'Aufgabe 4 (Kombi – Hallenheizung mit Hysterese)',
      prompt:
        'Du kombinierst: IF / ELSIF (L 6) + Vergleiche (L 5) + Logik (L 4).\n' +
        'Eine Heizung (#heizung, Merker #statHeizung) schaltet ein, wenn #temperatur unter #TEMP_EIN (18.0 °C) fällt, und aus, wenn sie über #TEMP_AUS (22.0 °C) steigt. Dazwischen hält sie ihren Zustand. Die Heizung darf aber nur laufen, wenn #freigabe aktiv ist AND NOT #stoerung. Steigt #temperatur über #TEMP_ALARM (30.0 °C), leuchtet #lampeAlarm.',
      vars: [
        { section: 'Input', name: 'temperatur', type: 'Real', startValue: 20.0, ui: 'number' },
        { section: 'Input', name: 'freigabe', type: 'Bool', startValue: true, ui: 'switch' },
        { section: 'Input', name: 'stoerung', type: 'Bool', ui: 'switch' },
        { section: 'Constant', name: 'TEMP_EIN', type: 'Real', startValue: 18.0 },
        { section: 'Constant', name: 'TEMP_AUS', type: 'Real', startValue: 22.0 },
        { section: 'Constant', name: 'TEMP_ALARM', type: 'Real', startValue: 30.0 },
        { section: 'Static', name: 'statHeizung', type: 'Bool' },
        { section: 'Output', name: 'heizung', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'lampeAlarm', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// 1. Ohne #freigabe oder bei #stoerung Heizung ausschalten\n// 2. Sonst mit ELSIF Hysterese (< #TEMP_EIN ein, > #TEMP_AUS aus, dazwischen halten)\n// 3. #heizung und #lampeAlarm (> #TEMP_ALARM) am Ende zuweisen\n`,
      hint1: 'Weißt du noch aus Lektion 4 und 5? Mit NOT #freigabe OR #stoerung erkennst du sofort die Sperre, und ohne ELSE behält eine Static-Variable ihren letzten Wert.',
      hint2: 'IF NOT #freigabe OR #stoerung THEN\n  #statHeizung := FALSE;\nELSIF #temperatur < #TEMP_EIN THEN\n  #statHeizung := TRUE;\nELSIF #temperatur > #TEMP_AUS THEN\n  #statHeizung := FALSE;\nEND_IF;\n#heizung := #statHeizung;\n#lampeAlarm := #temperatur > #TEMP_ALARM;',
      solution: `// Zweipunktregler mit Hysterese und Sicherheitsverriegelung\nIF NOT #freigabe OR #stoerung THEN\n  #statHeizung := FALSE;\nELSIF #temperatur < #TEMP_EIN THEN\n  #statHeizung := TRUE;\nELSIF #temperatur > #TEMP_AUS THEN\n  #statHeizung := FALSE;\nEND_IF;\n// Ausgänge einmal am Ende beschreiben\n#heizung := #statHeizung;\n#lampeAlarm := #temperatur > #TEMP_ALARM;`,
      praise: 'Hervorragend! IF/ELSIF ohne ELSE plus Sicherheitslogik – genau so baut man stabile Zweipunktregler in der Praxis.',
      tests: [
        {
          desc: 'Hysterese: 17 °C ein, bei 20 °C bleibt ein, 23 °C aus, bei 20 °C bleibt aus, 31 °C Alarm',
          steps: [
            { inputs: { temperatur: 17.0, freigabe: true, stoerung: false }, cycles: 1, expect: { heizung: true, lampeAlarm: false } },
            { inputs: { temperatur: 20.0, freigabe: true, stoerung: false }, cycles: 1, expect: { heizung: true, lampeAlarm: false } },
            { inputs: { temperatur: 23.0, freigabe: true, stoerung: false }, cycles: 1, expect: { heizung: false, lampeAlarm: false } },
            { inputs: { temperatur: 20.0, freigabe: true, stoerung: false }, cycles: 1, expect: { heizung: false, lampeAlarm: false } },
            { inputs: { temperatur: 31.0, freigabe: true, stoerung: false }, cycles: 1, expect: { heizung: false, lampeAlarm: true } }
          ]
        },
        {
          desc: 'Freigabe AUS oder Störung EIN schaltet Heizung trotz Kälte sofort ab',
          steps: [
            { inputs: { temperatur: 16.0, freigabe: true, stoerung: false }, cycles: 1, expect: { heizung: true, lampeAlarm: false } },
            { inputs: { temperatur: 16.0, freigabe: false, stoerung: false }, cycles: 1, expect: { heizung: false, lampeAlarm: false } },
            { inputs: { temperatur: 16.0, freigabe: true, stoerung: true }, cycles: 1, expect: { heizung: false, lampeAlarm: false } }
          ]
        }
      ]
    }
  ],

  7: [
    {
      id: '7-4',
      level: 'Aufgabe 4 (Kombi – Pumpen-Betriebsarten mit Automatik)',
      prompt:
        'Du kombinierst: CASE-Auswahl (L 7) + IF-Hysterese & Vergleiche (L 6, L 5).\n' +
        'Steuere eine Pumpe (#pumpe) über #betriebsart: Belege zuerst #tempPumpe und #tempStoerung vor dem CASE mit FALSE vor (Temp-Variablen haben im TIA keinen Speicher). Im CASE: 0 = Aus, 1 = Hand (#tempPumpe folgt #tasterPumpe), 2 = Automatik (#statPumpeAuto schaltet bei #fuellstand < #STAND_EIN (200) ein und bei > #STAND_AUS (600) aus, dazwischen halten), ELSE = Störung (#tempStoerung := TRUE). Weise #pumpe und #lampeStoerung einmal nach dem CASE zu.',
      vars: [
        { section: 'Input', name: 'betriebsart', type: 'Int', startValue: 0, ui: 'number' },
        { section: 'Input', name: 'tasterPumpe', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'fuellstand', type: 'Int', startValue: 400, ui: 'number' },
        { section: 'Constant', name: 'STAND_EIN', type: 'Int', startValue: 200 },
        { section: 'Constant', name: 'STAND_AUS', type: 'Int', startValue: 600 },
        { section: 'Static', name: 'statPumpeAuto', type: 'Bool' },
        { section: 'Temp', name: 'tempPumpe', type: 'Bool' },
        { section: 'Temp', name: 'tempStoerung', type: 'Bool' },
        { section: 'Output', name: 'pumpe', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'lampeStoerung', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// 1. Temp-Variablen #tempPumpe und #tempStoerung vor dem CASE mit FALSE vorbelegen\n// 2. CASE #betriebsart OF (0 = Aus, 1 = Hand, 2 = Automatik-Hysterese, ELSE = Störung)\n// 3. #pumpe und #lampeStoerung einmal nach dem CASE zuweisen\n`,
      hint1: 'Weißt du noch aus Lektion 6 und 2? Belege #tempPumpe := FALSE; und #tempStoerung := FALSE; vor dem CASE vor, da Temp-Variablen im TIA keinen Speicher haben. Die Automatik-Hysterese steht als IF/ELSIF im Zweig 2:.',
      hint2: '#tempPumpe := FALSE;\n#tempStoerung := FALSE;\nCASE #betriebsart OF\n  0: #statPumpeAuto := FALSE;\n  1: #tempPumpe := #tasterPumpe;\n  2:\n    IF #fuellstand < #STAND_EIN THEN\n      #statPumpeAuto := TRUE;\n    ELSIF #fuellstand > #STAND_AUS THEN\n      #statPumpeAuto := FALSE;\n    END_IF;\n    #tempPumpe := #statPumpeAuto;\nELSE\n  #tempStoerung := TRUE;\nEND_CASE;\n#pumpe := #tempPumpe;\n#lampeStoerung := #tempStoerung;',
      solution: `// Temp-Variablen vor dem CASE sauber vorbelegen (Temp hat im TIA keinen Speicher)\n#tempPumpe := FALSE;\n#tempStoerung := FALSE;\n// Betriebsartenwahl mit integrierter Automatik-Hysterese\nCASE #betriebsart OF\n  0: // Aus\n    #statPumpeAuto := FALSE;\n  1: // Handbetrieb\n    #tempPumpe := #tasterPumpe;\n  2: // Automatikbetrieb mit Hysterese\n    IF #fuellstand < #STAND_EIN THEN\n      #statPumpeAuto := TRUE;\n    ELSIF #fuellstand > #STAND_AUS THEN\n      #statPumpeAuto := FALSE;\n    END_IF;\n    #tempPumpe := #statPumpeAuto;\nELSE\n  // Ungültige Betriebsart melden\n  #tempStoerung := TRUE;\nEND_CASE;\n// Ausgänge einmal am Ende beschreiben\n#pumpe := #tempPumpe;\n#lampeStoerung := #tempStoerung;`,
      praise: 'Top! Vorbelegte Temp-Variablen, CASE für Betriebsarten plus IF-Hysterese im Automatikzweig – damit beherrschst du das Herzstück vieler Maschinensteuerungen.',
      tests: [
        {
          desc: 'Aus (0), Hand (1) mit Taster und ungültige Betriebsart (9 → Störung)',
          steps: [
            { inputs: { betriebsart: 0, tasterPumpe: true, fuellstand: 100 }, cycles: 1, expect: { pumpe: false, lampeStoerung: false } },
            { inputs: { betriebsart: 1, tasterPumpe: true, fuellstand: 500 }, cycles: 1, expect: { pumpe: true, lampeStoerung: false } },
            { inputs: { betriebsart: 1, tasterPumpe: false, fuellstand: 500 }, cycles: 1, expect: { pumpe: false, lampeStoerung: false } },
            { inputs: { betriebsart: 9, tasterPumpe: true, fuellstand: 100 }, cycles: 1, expect: { pumpe: false, lampeStoerung: true } }
          ]
        },
        {
          desc: 'Automatik (2): Hysterese zwischen 200 und 600 ohne Störungsmeldung',
          steps: [
            { inputs: { betriebsart: 2, tasterPumpe: false, fuellstand: 150 }, cycles: 1, expect: { pumpe: true, lampeStoerung: false } },
            { inputs: { betriebsart: 2, tasterPumpe: false, fuellstand: 400 }, cycles: 1, expect: { pumpe: true, lampeStoerung: false } },
            { inputs: { betriebsart: 2, tasterPumpe: false, fuellstand: 650 }, cycles: 1, expect: { pumpe: false, lampeStoerung: false } },
            { inputs: { betriebsart: 2, tasterPumpe: false, fuellstand: 400 }, cycles: 1, expect: { pumpe: false, lampeStoerung: false } }
          ]
        }
      ]
    }
  ],

  8: [
    {
      id: '8-4',
      level: 'Aufgabe 4 (Kombi – Förderband mit Anlaufwarnung & Nachlauf)',
      prompt:
        'Du kombinierst: Timer TON & TOF (L 8) + Selbsthaltung mit Öffner (L 4).\n' +
        'Ein Druck auf #start setzt #statBetrieb (Selbsthaltung mit Öffner #stopp). Zuerst ertönt 2 s lang die Anlaufwarnung #hupe (über #instAnlauf, TON), danach läuft #motor an (und #hupe geht aus). Der Kühllüfter #luefter läuft ab Start und über #instNachlauf (TOF) nach dem Stopp noch 3 s nach.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stopp', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Static', name: 'statBetrieb', type: 'Bool' },
        { section: 'Static', name: 'instAnlauf', type: 'TON' },
        { section: 'Static', name: 'instNachlauf', type: 'TOF' },
        { section: 'Output', name: 'hupe', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'motor', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'luefter', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `// 1. Selbsthaltung #statBetrieb mit #start und Öffner #stopp\n// 2. #instAnlauf (TON, T#2s) und #instNachlauf (TOF, T#3s) bedingungslos aufrufen\n// 3. #hupe, #motor und #luefter zuweisen\n`,
      hint1: 'Weißt du noch aus Lektion 4? Die Selbsthaltung (#start OR #statBetrieb) AND #stopp liefert das Eingangssignal für beide Timer. Die Hupe läuft, wenn #statBetrieb TRUE ist AND NOT #instAnlauf.Q.',
      hint2: '#statBetrieb := (#start OR #statBetrieb) AND #stopp;\n#instAnlauf(IN := #statBetrieb, PT := T#2s);\n#instNachlauf(IN := #statBetrieb, PT := T#3s);\n#hupe := #statBetrieb AND NOT #instAnlauf.Q;\n#motor := #instAnlauf.Q;\n#luefter := #instNachlauf.Q;',
      solution: `// Selbsthaltung mit Öffner-Stopp\n#statBetrieb := (#start OR #statBetrieb) AND #stopp;\n// Einschaltverzögerung (Anlauf) und Ausschaltverzögerung (Nachlauf) bedingungslos aufrufen\n#instAnlauf(IN := #statBetrieb, PT := T#2s);\n#instNachlauf(IN := #statBetrieb, PT := T#3s);\n// Ausgänge zuweisen\n#hupe := #statBetrieb AND NOT #instAnlauf.Q;\n#motor := #instAnlauf.Q;\n#luefter := #instNachlauf.Q;`,
      praise: 'Stark! Selbsthaltung, TON-Anlaufwarnung und TOF-Lüfternachlauf arbeiten jetzt perfekt Hand in Hand.',
      tests: [
        {
          desc: 'Start → 2 s Hupe → Motor läuft, Stopp → Motor sofort aus, Lüfter läuft 3 s nach',
          steps: [
            { inputs: { start: false, stopp: true }, cycles: 1, cycleMs: 100, expect: { hupe: false, motor: false, luefter: false } },
            { inputs: { start: true, stopp: true }, cycles: 1, cycleMs: 100, expect: { hupe: true, motor: false, luefter: true } },
            { inputs: { start: false, stopp: true }, cycles: 18, cycleMs: 100, expect: { hupe: true, motor: false, luefter: true } },
            { inputs: { start: false, stopp: true }, cycles: 1, cycleMs: 100, expect: { hupe: false, motor: true, luefter: true } },
            { inputs: { start: false, stopp: false }, cycles: 1, cycleMs: 100, expect: { hupe: false, motor: false, luefter: true } },
            { inputs: { start: false, stopp: true }, cycles: 28, cycleMs: 100, expect: { hupe: false, motor: false, luefter: true } },
            { inputs: { start: false, stopp: true }, cycles: 1, cycleMs: 100, expect: { hupe: false, motor: false, luefter: false } }
          ]
        },
        {
          desc: 'Abbruch während der Anlaufwarnung: Motor startet nicht, Lüfter läuft trotzdem 3 s nach',
          steps: [
            { inputs: { start: true, stopp: true }, cycles: 1, cycleMs: 100, expect: { hupe: true, motor: false, luefter: true } },
            { inputs: { start: false, stopp: true }, cycles: 5, cycleMs: 100, expect: { hupe: true, motor: false, luefter: true } },
            { inputs: { start: false, stopp: false }, cycles: 1, cycleMs: 100, expect: { hupe: false, motor: false, luefter: true } },
            { inputs: { start: false, stopp: true }, cycles: 29, cycleMs: 100, expect: { hupe: false, motor: false, luefter: false } }
          ]
        }
      ]
    }
  ]
};