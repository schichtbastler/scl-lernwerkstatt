export const lesson19 = {
  id: 19,
  title: 'PLC-Datentypen (Strukturen)',
  shortDesc: 'Zusammengehörige Daten bündeln, Strukturen kopieren und Arrays aus Strukturen durchlaufen.',
  theoryHtml: `
    <p>Stell dir einen <strong>PLC-Datentyp (UDT / Struktur)</strong> wie eine Karteikarte mit festen Feldern vor. Statt für jeden Motor drei lose Einzelvariablen anzulegen, bündelst du sie unter einem eigenen Typ in Anführungszeichen – z. B. <code>"typMotor"</code> mit den Feldern <code>laeuft</code> (Bool), <code>drehzahl</code> (Int) und <code>temperatur</code> (Real).</p>
    <ul>
      <li><strong>Feld lesen &amp; schreiben:</strong> Über einen Punkt greifst du direkt auf jedes Feld zu: <code>#statMotor.laeuft := TRUE;</code>.</li>
      <li><strong>Ganze Struktur kopieren:</strong> Haben zwei Variablen denselben PLC-Datentyp, kopiert eine einzige Zeile alle Felder auf einmal: <code>#statAktiv := #statRezeptB;</code>.</li>
      <li><strong>Array aus Strukturen (Factory I/O):</strong> Mit <code>Array[0..2] of "typMotor"</code> verwaltest du beliebig viele gleiche Förderbänder oder Kisten. Eine einzige <code>FOR</code>-Schleife prüft dann alle Antriebe oder schiebt ganze Kisten-Datensätze (Code + Gewicht) auf dem Band weiter!</li>
    </ul>
    <div class="code-sample">// Struktur-Felder beschreiben und im Array auswerten:
#statMotoren[#tempI].laeuft := #freigabe;
IF #statMotoren[2].temperatur &gt;= #MAX_TEMP THEN
  #tempAlarm := TRUE;
END_IF;</div>
  `,
  tasks: [
    {
      id: '19-1',
      level: 'Aufgabe 1 (Lücke füllen – Motor-Struktur befüllen)',
      prompt: 'Die Struktur #statMotor ("typMotor") fasst laeuft, drehzahl und temperatur zusammen. Ergänze die drei Lücken: Übernimm #temperaturIst in #statMotor.temperatur, setze bei #schalterEin ohne Übertemperatur #statMotor.laeuft auf TRUE und #statMotor.drehzahl auf #SOLL_DREHZAHL (1500), und gib #statMotor.drehzahl am Ende aus. Probiere es aus: Schalter EIN und Temperaturregler über 80 ziehen!',
      udts: {
        typMotor: [
          { name: 'laeuft', type: 'Bool' },
          { name: 'drehzahl', type: 'Int', startValue: 0 },
          { name: 'temperatur', type: 'Real', startValue: 20.0 }
        ]
      },
      vars: [
        { section: 'Input', name: 'schalterEin', type: 'Bool', ui: 'switch' },
        { section: 'Input', name: 'temperaturIst', type: 'Real', startValue: 25.0, ui: 'slider', min: 0, max: 120, step: 1 },
        { section: 'Constant', name: 'SOLL_DREHZAHL', type: 'Int', startValue: 1500 },
        { section: 'Constant', name: 'MAX_TEMP', type: 'Real', startValue: 80.0 },
        { section: 'Static', name: 'statMotor', type: '"typMotor"' },
        { section: 'Temp', name: 'tempUebertemp', type: 'Bool' },
        { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'drehzahlAnzeige', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'alarmHeiss', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// Ersetze die drei ___ durch den richtigen Ausdruck
#tempUebertemp := #temperaturIst >= #MAX_TEMP;
#statMotor.___ := #temperaturIst;

IF #schalterEin AND NOT #tempUebertemp THEN
  #statMotor.laeuft := TRUE;
  #statMotor.drehzahl := ___;
ELSE
  #statMotor.laeuft := FALSE;
  #statMotor.drehzahl := 0;
END_IF;

#motor := #statMotor.laeuft;
#drehzahlAnzeige := ___;
#alarmHeiss := #tempUebertemp;`,
      hint1: 'Greife mit dem Punkt-Operator auf die Felder von #statMotor zu: .temperatur, .drehzahl und .laeuft.',
      hint2: '#statMotor.temperatur := #temperaturIst;\n#statMotor.drehzahl := #SOLL_DREHZAHL;\n#drehzahlAnzeige := #statMotor.drehzahl;',
      solution: `// Übertemperatur prüfen und aktuellen Messwert in der Struktur ablegen
#tempUebertemp := #temperaturIst >= #MAX_TEMP;
#statMotor.temperatur := #temperaturIst;

// Motor-Zustand und Drehzahl in der Struktur setzen
IF #schalterEin AND NOT #tempUebertemp THEN
  #statMotor.laeuft := TRUE;
  #statMotor.drehzahl := #SOLL_DREHZAHL;
ELSE
  #statMotor.laeuft := FALSE;
  #statMotor.drehzahl := 0;
END_IF;

// Ausgänge einmal am Ende aus der Struktur ausgeben
#motor := #statMotor.laeuft;
#drehzahlAnzeige := #statMotor.drehzahl;
#alarmHeiss := #tempUebertemp;`,
      praise: 'Super! Alle Daten des Motors liegen jetzt sauber gebündelt in einer einzigen Struktur.',
      tests: [
        {
          desc: 'Schalter EIN & 25 °C → Motor EIN, 1500 U/min, kein Alarm',
          steps: [{ inputs: { schalterEin: true, temperaturIst: 25.0 }, cycles: 1, expect: { motor: true, drehzahlAnzeige: 1500, alarmHeiss: false } }]
        },
        {
          desc: 'Schalter EIN & 85 °C → Übertemperatur stoppt Motor, Drehzahl 0, Alarm EIN',
          steps: [{ inputs: { schalterEin: true, temperaturIst: 85.0 }, cycles: 1, expect: { motor: false, drehzahlAnzeige: 0, alarmHeiss: true } }]
        },
        {
          desc: 'Schalter AUS & 25 °C → Motor AUS, Drehzahl 0, kein Alarm',
          steps: [{ inputs: { schalterEin: false, temperaturIst: 25.0 }, cycles: 1, expect: { motor: false, drehzahlAnzeige: 0, alarmHeiss: false } }]
        }
      ]
    },
    {
      id: '19-2',
      level: 'Aufgabe 2 (Fehler finden – Ganze Struktur umschalten)',
      prompt: 'Die Anlage kennt zwei Rezepte (#statRezeptA = langsam ohne Kühlung, #statRezeptB = schnell mit Kühlung) vom Typ "typRezept". Im Startcode bleibt die Anlage trotz #wahlSchnell = EIN immer langsam! Probiere es mit dem Schalter #wahlSchnell aus und korrigiere die Struktur-Kopie.',
      udts: {
        typRezept: [
          { name: 'drehzahl', type: 'Int', startValue: 0 },
          { name: 'kuehlung', type: 'Bool', startValue: false }
        ]
      },
      vars: [
        { section: 'Input', name: 'wahlSchnell', type: 'Bool', ui: 'switch' },
        { section: 'Constant', name: 'DREHZAHL_LANGSAM', type: 'Int', startValue: 800 },
        { section: 'Constant', name: 'DREHZAHL_SCHNELL', type: 'Int', startValue: 1600 },
        { section: 'Static', name: 'statRezeptA', type: '"typRezept"' },
        { section: 'Static', name: 'statRezeptB', type: '"typRezept"' },
        { section: 'Static', name: 'statAktiv', type: '"typRezept"' },
        { section: 'Output', name: 'drehzahl', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'kuehlungEin', type: 'Bool', ui: 'lamp-green' }
      ],
      starterCode: `// Rezepte mit Sollwerten belegen
#statRezeptA.drehzahl := #DREHZAHL_LANGSAM;
#statRezeptA.kuehlung := FALSE;
#statRezeptB.drehzahl := #DREHZAHL_SCHNELL;
#statRezeptB.kuehlung := TRUE;

// FEHLERHAFT: Beide Zweige kopieren #statRezeptA!
IF #wahlSchnell THEN
  #statAktiv := #statRezeptA;
ELSE
  #statAktiv := #statRezeptA;
END_IF;

#drehzahl := #statAktiv.drehzahl;
#kuehlungEin := #statAktiv.kuehlung;`,
      hint1: 'Schau dir den IF-Zweig genau an: Bei #wahlSchnell muss #statRezeptB komplett nach #statAktiv kopiert werden.',
      hint2: 'IF #wahlSchnell THEN\n  #statAktiv := #statRezeptB;\nELSE\n  #statAktiv := #statRezeptA;\nEND_IF;',
      solution: `// Beide Rezepte mit ihren Sollwerten belegen
#statRezeptA.drehzahl := #DREHZAHL_LANGSAM;
#statRezeptA.kuehlung := FALSE;
#statRezeptB.drehzahl := #DREHZAHL_SCHNELL;
#statRezeptB.kuehlung := TRUE;

// Ganze Struktur in einer Zeile in das aktive Rezept kopieren
IF #wahlSchnell THEN
  #statAktiv := #statRezeptB;
ELSE
  #statAktiv := #statRezeptA;
END_IF;

// Ausgänge aus der aktiven Struktur ausgeben
#drehzahl := #statAktiv.drehzahl;
#kuehlungEin := #statAktiv.kuehlung;`,
      praise: 'Perfekt! Mit einer einzigen Zuweisung kopierst du ganze Rezept-Datensätze mit beliebig vielen Feldern.',
      tests: [
        {
          desc: 'wahlSchnell AUS → Rezept A (800 U/min, Kühlung AUS)',
          steps: [{ inputs: { wahlSchnell: false }, cycles: 1, expect: { drehzahl: 800, kuehlungEin: false } }]
        },
        {
          desc: 'wahlSchnell EIN → Rezept B (1600 U/min, Kühlung EIN)',
          steps: [{ inputs: { wahlSchnell: true }, cycles: 1, expect: { drehzahl: 1600, kuehlungEin: true } }]
        }
      ]
    },
    {
      id: '19-3',
      level: 'Aufgabe 3 (Selbst schreiben – 3 Motoren im Array of Struct prüfen)',
      prompt: 'Drei Förderband-Motoren liegen in #statMotoren (Array[0..2] of "typMotor"). Die drei Temperaturen sind schon eingetragen. Durchlaufe alle 3 Motoren per FOR-Schleife (0 TO #LETZTER_MOTOR): Setze .laeuft auf #freigabe AND (.temperatur < #MAX_TEMP), ermittle die höchste Temperatur (#hoechsteTemp mit MAX) und zähle in #anzahlHeiss alle Motoren mit .temperatur >= #MAX_TEMP (75.0). #sammelAlarm leuchtet, sobald mindestens ein Motor zu heiß ist. Ziehe im Bedienfeld einen oder mehrere Regler über 75!',
      udts: {
        typMotor: [
          { name: 'laeuft', type: 'Bool' },
          { name: 'temperatur', type: 'Real', startValue: 20.0 }
        ]
      },
      vars: [
        { section: 'Input', name: 'freigabe', type: 'Bool', startValue: true, ui: 'switch' },
        { section: 'Input', name: 'tempMotor0', type: 'Real', startValue: 30.0, ui: 'slider', min: 0, max: 120, step: 1 },
        { section: 'Input', name: 'tempMotor1', type: 'Real', startValue: 45.0, ui: 'slider', min: 0, max: 120, step: 1 },
        { section: 'Input', name: 'tempMotor2', type: 'Real', startValue: 35.0, ui: 'slider', min: 0, max: 120, step: 1 },
        { section: 'Constant', name: 'LETZTER_MOTOR', type: 'Int', startValue: 2 },
        { section: 'Constant', name: 'MAX_TEMP', type: 'Real', startValue: 75.0 },
        { section: 'Static', name: 'statMotoren', type: 'Array[0..2] of "typMotor"' },
        { section: 'Temp', name: 'tempI', type: 'Int' },
        { section: 'Temp', name: 'tempHeiss', type: 'Int' },
        { section: 'Temp', name: 'tempMaxTemp', type: 'Real' },
        { section: 'Output', name: 'anzahlHeiss', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'hoechsteTemp', type: 'Real', ui: 'display' },
        { section: 'Output', name: 'sammelAlarm', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// Temperaturen in das Array aus Strukturen übernehmen
#statMotoren[0].temperatur := #tempMotor0;
#statMotoren[1].temperatur := #tempMotor1;
#statMotoren[2].temperatur := #tempMotor2;
#tempI := 0;
#tempHeiss := 0;
#tempMaxTemp := 0.0;
`,
      hint1: 'Greife in der FOR-Schleife mit #statMotoren[#tempI].temperatur und #statMotoren[#tempI].laeuft auf jeden Motor zu. Nutze MAX(IN1 := #tempMaxTemp, IN2 := #statMotoren[#tempI].temperatur).',
      hint2: 'FOR #tempI := 0 TO #LETZTER_MOTOR DO\n  #statMotoren[#tempI].laeuft := #freigabe AND (#statMotoren[#tempI].temperatur < #MAX_TEMP);\n  #tempMaxTemp := MAX(IN1 := #tempMaxTemp, IN2 := #statMotoren[#tempI].temperatur);\n  IF #statMotoren[#tempI].temperatur >= #MAX_TEMP THEN\n    #tempHeiss := #tempHeiss + 1;\n  END_IF;\nEND_FOR;',
      solution: `// Temperaturen in das Array aus Strukturen übernehmen
#statMotoren[0].temperatur := #tempMotor0;
#statMotoren[1].temperatur := #tempMotor1;
#statMotoren[2].temperatur := #tempMotor2;

// Temp-Variablen vor der Schleife vorbelegen
#tempI := 0;
#tempHeiss := 0;
#tempMaxTemp := 0.0;

// Alle 3 Motoren in einer Schleife steuern und überwachen
FOR #tempI := 0 TO #LETZTER_MOTOR DO
  #statMotoren[#tempI].laeuft := #freigabe AND (#statMotoren[#tempI].temperatur < #MAX_TEMP);
  #tempMaxTemp := MAX(IN1 := #tempMaxTemp, IN2 := #statMotoren[#tempI].temperatur);
  IF #statMotoren[#tempI].temperatur >= #MAX_TEMP THEN
    #tempHeiss := #tempHeiss + 1;
  END_IF;
END_FOR;

// Ausgänge jeweils einmal am Ende zuweisen
#anzahlHeiss := #tempHeiss;
#hoechsteTemp := #tempMaxTemp;
#sammelAlarm := #tempHeiss > 0;`,
      praise: 'Stark! Ob 3 Motoren oder 30 – mit Array of Struct und FOR-Schleife bleibt dein Code kurz und übersichtlich.',
      tests: [
        {
          desc: '30, 45, 35 °C → 0 heiß, Max 45 °C, kein Alarm',
          steps: [{ inputs: { freigabe: true, tempMotor0: 30.0, tempMotor1: 45.0, tempMotor2: 35.0 }, cycles: 1, expect: { anzahlHeiss: 0, hoechsteTemp: 45.0, sammelAlarm: false } }]
        },
        {
          desc: '80, 40, 92.5 °C → 2 heiß, Max 92.5 °C, Sammelalarm EIN',
          steps: [{ inputs: { freigabe: true, tempMotor0: 80.0, tempMotor1: 40.0, tempMotor2: 92.5 }, cycles: 1, expect: { anzahlHeiss: 2, hoechsteTemp: 92.5, sammelAlarm: true } }]
        }
      ]
    },
    {
      id: '19-4',
      level: 'Aufgabe 4 (Kombi – Kisten-Schieberegister mit Struktur, R_TRIG & CASE)',
      prompt: 'Ein Factory-I/O-Sortierband hat 3 Plätze (#statBand: Array[0..2] of "typKiste" mit code und gewicht). Bei jedem Takt (#tasterTakt über #instTakt) schiebst du alle Kisten-Strukturen von hinten nach vorne (#statBand[#tempI] := #statBand[#tempI - 1];) und trägst #kistenCode und #kistenGewicht auf Platz 0 ein. Am Auslauf (Platz 2, #LETZTER_PLATZ) schaltet ein CASE auf .code: 1 → #weicheLinks, 2 → #weicheRechts (ELSE beide AUS). Bei .gewicht > #MAX_GEWICHT (20.0) leuchtet #uebergewicht. Probiere es aus: Code 1, Gewicht 25, dann 3-mal #tasterTakt drücken!',
      udts: {
        typKiste: [
          { name: 'code', type: 'Int', startValue: 0 },
          { name: 'gewicht', type: 'Real', startValue: 0.0 }
        ]
      },
      vars: [
        { section: 'Input', name: 'tasterTakt', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'kistenCode', type: 'Int', startValue: 1, ui: 'number' },
        { section: 'Input', name: 'kistenGewicht', type: 'Real', startValue: 25.0, ui: 'slider', min: 0, max: 40, step: 1 },
        { section: 'Constant', name: 'LETZTER_PLATZ', type: 'Int', startValue: 2 },
        { section: 'Constant', name: 'MAX_GEWICHT', type: 'Real', startValue: 20.0 },
        { section: 'Static', name: 'instTakt', type: 'R_TRIG' },
        { section: 'Static', name: 'statBand', type: 'Array[0..2] of "typKiste"' },
        { section: 'Temp', name: 'tempI', type: 'Int' },
        { section: 'Temp', name: 'tempWeicheLinks', type: 'Bool' },
        { section: 'Temp', name: 'tempWeicheRechts', type: 'Bool' },
        { section: 'Output', name: 'auslaufCode', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'weicheLinks', type: 'Bool', ui: 'lamp-green' },
        { section: 'Output', name: 'weicheRechts', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'uebergewicht', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// Flanke erfassen und Temp-Variablen vorbelegen
#instTakt(CLK := #tasterTakt);
#tempI := 0;
#tempWeicheLinks := FALSE;
#tempWeicheRechts := FALSE;
`,
      hint1: 'Schiebe im IF #instTakt.Q mit FOR #tempI := #LETZTER_PLATZ TO 1 BY -1 DO #statBand[#tempI] := #statBand[#tempI - 1]; END_FOR; die komplette Struktur weiter und setze danach Platz 0.',
      hint2: 'CASE #statBand[#LETZTER_PLATZ].code OF\n  1: #tempWeicheLinks := TRUE;\n  2: #tempWeicheRechts := TRUE;\nELSE\n  #tempWeicheLinks := FALSE;\n  #tempWeicheRechts := FALSE;\nEND_CASE;',
      solution: `// Flanke des Taktsignals bedingungslos erfassen
#instTakt(CLK := #tasterTakt);
#tempI := 0;
#tempWeicheLinks := FALSE;
#tempWeicheRechts := FALSE;

// Ganze Kisten-Strukturen von hinten nach vorne weiterschieben
IF #instTakt.Q THEN
  FOR #tempI := #LETZTER_PLATZ TO 1 BY -1 DO
    #statBand[#tempI] := #statBand[#tempI - 1];
  END_FOR;
  #statBand[0].code := #kistenCode;
  #statBand[0].gewicht := #kistenGewicht;
END_IF;

// Weiche am Auslauf nach Kisten-Code ansteuern
CASE #statBand[#LETZTER_PLATZ].code OF
  1:
    #tempWeicheLinks := TRUE;
  2:
    #tempWeicheRechts := TRUE;
ELSE
  #tempWeicheLinks := FALSE;
  #tempWeicheRechts := FALSE;
END_CASE;

// Ausgänge jeweils einmal am Ende zuweisen
#auslaufCode := #statBand[#LETZTER_PLATZ].code;
#weicheLinks := #tempWeicheLinks;
#weicheRechts := #tempWeicheRechts;
#uebergewicht := #statBand[#LETZTER_PLATZ].gewicht > #MAX_GEWICHT;`,
      praise: 'Hervorragend! Code und Gewicht wandern gemeinsam als Paket über das Band – genau so arbeiten echte Fördertechnik-Steuerungen.',
      tests: [
        {
          desc: 'Kiste 1 (25 kg) & Kiste 2 (12 kg) wandern durch das 3-Platz-Band und schalten am Auslauf die richtige Weiche',
          steps: [
            { inputs: { tasterTakt: true, kistenCode: 1, kistenGewicht: 25.0 }, cycles: 1, expect: { auslaufCode: 0, weicheLinks: false, weicheRechts: false, uebergewicht: false } },
            { inputs: { tasterTakt: false, kistenCode: 2, kistenGewicht: 12.0 }, cycles: 1, expect: {} },
            { inputs: { tasterTakt: true, kistenCode: 2, kistenGewicht: 12.0 }, cycles: 1, expect: { auslaufCode: 0, weicheLinks: false, weicheRechts: false, uebergewicht: false } },
            { inputs: { tasterTakt: false, kistenCode: 0, kistenGewicht: 0.0 }, cycles: 1, expect: {} },
            { inputs: { tasterTakt: true, kistenCode: 0, kistenGewicht: 0.0 }, cycles: 1, expect: { auslaufCode: 1, weicheLinks: true, weicheRechts: false, uebergewicht: true } },
            { inputs: { tasterTakt: false, kistenCode: 0, kistenGewicht: 0.0 }, cycles: 1, expect: {} },
            { inputs: { tasterTakt: true, kistenCode: 0, kistenGewicht: 0.0 }, cycles: 1, expect: { auslaufCode: 2, weicheLinks: false, weicheRechts: true, uebergewicht: false } }
          ]
        }
      ]
    }
  ]
};