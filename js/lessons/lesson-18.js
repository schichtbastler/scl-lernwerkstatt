export const lesson18 = {
  id: 18,
  title: 'Arrays in der Praxis',
  shortDesc: 'Schieberegister auf dem Förderband, Min/Max/Schnitt mit EXIT und Ringpuffer mit MOD.',
  theoryHtml: `
    <p>Stell dir ein <strong>Array</strong> wie ein Regal mit nummerierten Fächern vor: Statt zehn einzelne Variablen anzulegen, fasst du sie unter einem Namen zusammen – z. B. <code>Array[0..3] of Int</code> (4 Fächer mit den Nummern 0 bis 3).</p>
    <p><strong>Wichtig zu den Grenzen:</strong> Greifst du auf ein Fach außerhalb der Grenzen zu (z. B. Fach 4 oder -1 bei <code>[0..3]</code>), meldet die SPS einen Programmierfehler – je nach Einstellung bis hin zum CPU-STOP. Die Lernwerkstatt zeigt dir den Fehler mit Zeilennummer an. Halte dich deshalb immer an die festen Grenzen!</p>
    <ul>
      <li><strong>Schieberegister (Teileverfolgung in Factory I/O):</strong> Auf einem Förderband wandern Kisten von Station 0 bis Station 3. Pro Takt schiebst du alle Codes eine Position weiter – immer <strong>von hinten nach vorne</strong> mit <code>BY -1</code>, damit kein alter Wert überschrieben wird.</li>
      <li><strong>Auswerten &amp; Suchen:</strong> Mit einer <code>FOR</code>-Schleife berechnest du blitzschnell <code>MIN</code>, <code>MAX</code> und den Durchschnitt über mehrere Messwerte. Suchst du einen Grenzwert-Verstoß, brichst du die Schleife beim ersten Treffer mit <code>EXIT;</code> ab.</li>
      <li><strong>Ringpuffer mit MOD:</strong> Willst du immer die letzten 4 Messwerte merken, schreibst du im Kreis. Der Rest-Operator <code>MOD</code> (Modulo aus Lektion 5) springt nach Fach 3 automatisch zurück auf Fach 0: <code>(3 + 1) MOD 4 = 0</code>.</li>
    </ul>
    <div class="code-sample">// Schieberegister von hinten nach vorne (BY -1):
FOR #tempI := #LETZTER_PLATZ TO 1 BY -1 DO
  #statBand[#tempI] := #statBand[#tempI - 1];
END_FOR;
#statBand[0] := #teileCode;</div>
  `,
  tasks: [
    {
      id: '18-1',
      level: 'Aufgabe 1 (Lücke füllen – Teileverfolgung auf dem Förderband)',
      prompt: 'Ein Förderband hat 4 Plätze (Array[0..3] of Int). Bei jedem Takt (#tasterTakt) sollen alle Teile-Codes um einen Platz nach hinten wandern und der neue #teileCode auf Platz 0 eingetragen werden. Ergänze die zwei Lücken! Zum Ausprobieren: Stelle #teileCode auf 2, tippe #tasterTakt an, stelle #teileCode auf 1 und tippe noch 3-mal – danach erscheint die 2 am #auslaufCode.',
      vars: [
        { section: 'Input', name: 'tasterTakt', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'teileCode', type: 'Int', startValue: 2, ui: 'number' },
        { section: 'Constant', name: 'LETZTER_PLATZ', type: 'Int', startValue: 3 },
        { section: 'Static', name: 'instTakt', type: 'R_TRIG' },
        { section: 'Static', name: 'statBand', type: 'Array[0..3] of Int' },
        { section: 'Temp', name: 'tempI', type: 'Int' },
        { section: 'Output', name: 'einlaufCode', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'auslaufCode', type: 'Int', ui: 'display' }
      ],
      starterCode: `// Ersetze die beiden ___ durch den richtigen Ausdruck
// Flanke des Taktsignals erfassen
#instTakt(CLK := #tasterTakt);
#tempI := 0;

IF #instTakt.Q THEN
  // Von hinten nach vorne weiterschieben
  FOR #tempI := #LETZTER_PLATZ TO 1 BY -1 DO
    #statBand[#tempI] := #statBand[___];
  END_FOR;
  // Neues Teil auf Platz 0 eintragen
  #statBand[0] := ___;
END_IF;

#einlaufCode := #statBand[0];
#auslaufCode := #statBand[#LETZTER_PLATZ];`,
      hint1: 'Jeder Platz #tempI übernimmt den Wert vom vorherigen Platz (#tempI - 1). Auf Platz 0 kommt der aktuelle Eingang #teileCode.',
      hint2: '#statBand[#tempI] := #statBand[#tempI - 1];\n#statBand[0] := #teileCode;',
      solution: `// Flanke des Taktsignals bedingungslos erfassen
#instTakt(CLK := #tasterTakt);
#tempI := 0;

IF #instTakt.Q THEN
  // Von hinten nach vorne schieben, damit kein Wert verloren geht
  FOR #tempI := #LETZTER_PLATZ TO 1 BY -1 DO
    #statBand[#tempI] := #statBand[#tempI - 1];
  END_FOR;
  // Neues Teil am Einlauf (Platz 0) eintragen
  #statBand[0] := #teileCode;
END_IF;

// Einlauf und Auslauf ausgeben
#einlaufCode := #statBand[0];
#auslaufCode := #statBand[#LETZTER_PLATZ];`,
      praise: 'Stark! Genau so verfolgst du in Factory I/O Kisten und Teile über ein ganzes Förderband.',
      tests: [
        {
          desc: 'Code 2 wandert nach 4 Takten bis zum Auslauf (Platz 3)',
          steps: [
            { inputs: { tasterTakt: true, teileCode: 2 }, cycles: 2, expect: { einlaufCode: 2, auslaufCode: 0 } },
            { inputs: { tasterTakt: false, teileCode: 1 }, cycles: 1, expect: { einlaufCode: 2, auslaufCode: 0 } },
            { inputs: { tasterTakt: true, teileCode: 1 }, cycles: 1, expect: { einlaufCode: 1, auslaufCode: 0 } },
            { inputs: { tasterTakt: false, teileCode: 3 }, cycles: 1, expect: {} },
            { inputs: { tasterTakt: true, teileCode: 3 }, cycles: 1, expect: { einlaufCode: 3, auslaufCode: 0 } },
            { inputs: { tasterTakt: false, teileCode: 0 }, cycles: 1, expect: {} },
            { inputs: { tasterTakt: true, teileCode: 0 }, cycles: 1, expect: { einlaufCode: 0, auslaufCode: 2 } }
          ]
        }
      ]
    },
    {
      id: '18-2',
      level: 'Aufgabe 2 (Fehler finden – Schieberichtung korrigieren)',
      prompt: 'Im Startcode steckt ein klassischer Array-Fehler: Beim ersten Takt landet #teileCode sofort auf allen Plätzen gleichzeitig! Probiere es erst mit #teileCode = 5 und einem Klick auf #tasterTakt aus – #auslaufCode springt sofort auf 5. Korrigiere die Schieberichtung und die Reihenfolge.',
      vars: [
        { section: 'Input', name: 'tasterTakt', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'teileCode', type: 'Int', startValue: 5, ui: 'number' },
        { section: 'Constant', name: 'LETZTER_PLATZ', type: 'Int', startValue: 3 },
        { section: 'Static', name: 'instTakt', type: 'R_TRIG' },
        { section: 'Static', name: 'statBand', type: 'Array[0..3] of Int' },
        { section: 'Temp', name: 'tempI', type: 'Int' },
        { section: 'Output', name: 'platz1Code', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'auslaufCode', type: 'Int', ui: 'display' }
      ],
      starterCode: `// FEHLERHAFT: Vorwärts schieben überschreibt alle Plätze mit demselben Wert!
#instTakt(CLK := #tasterTakt);
#tempI := 0;

IF #instTakt.Q THEN
  #statBand[0] := #teileCode;
  FOR #tempI := 1 TO #LETZTER_PLATZ DO
    #statBand[#tempI] := #statBand[#tempI - 1];
  END_FOR;
END_IF;

#platz1Code := #statBand[1];
#auslaufCode := #statBand[#LETZTER_PLATZ];`,
      hint1: 'Zähle die FOR-Schleife rückwärts von #LETZTER_PLATZ bis 1 mit BY -1, und schreibe #statBand[0] := #teileCode; erst NACH der Schleife.',
      hint2: 'FOR #tempI := #LETZTER_PLATZ TO 1 BY -1 DO\n  #statBand[#tempI] := #statBand[#tempI - 1];\nEND_FOR;\n#statBand[0] := #teileCode;',
      solution: `// Flanke des Taktsignals bedingungslos erfassen
#instTakt(CLK := #tasterTakt);
#tempI := 0;

IF #instTakt.Q THEN
  // Erst rückwärts schieben, dann Platz 0 neu belegen
  FOR #tempI := #LETZTER_PLATZ TO 1 BY -1 DO
    #statBand[#tempI] := #statBand[#tempI - 1];
  END_FOR;
  #statBand[0] := #teileCode;
END_IF;

#platz1Code := #statBand[1];
#auslaufCode := #statBand[#LETZTER_PLATZ];`,
      praise: 'Gefunden und sauber repariert! Beim Schieben im Array immer von hinten nach vorne arbeiten.',
      tests: [
        {
          desc: 'Nach 1 Takt ist Auslauf noch 0, nach 2 Takten ist Code 5 auf Platz 1, nach 4 Takten am Auslauf',
          steps: [
            { inputs: { tasterTakt: true, teileCode: 5 }, cycles: 1, expect: { platz1Code: 0, auslaufCode: 0 } },
            { inputs: { tasterTakt: false, teileCode: 1 }, cycles: 1, expect: {} },
            { inputs: { tasterTakt: true, teileCode: 1 }, cycles: 1, expect: { platz1Code: 5, auslaufCode: 0 } },
            { inputs: { tasterTakt: false, teileCode: 0 }, cycles: 1, expect: {} },
            { inputs: { tasterTakt: true, teileCode: 0 }, cycles: 1, expect: { platz1Code: 1, auslaufCode: 0 } },
            { inputs: { tasterTakt: false, teileCode: 0 }, cycles: 1, expect: {} },
            { inputs: { tasterTakt: true, teileCode: 0 }, cycles: 1, expect: { platz1Code: 0, auslaufCode: 5 } }
          ]
        }
      ]
    },
    {
      id: '18-3',
      level: 'Aufgabe 3 (Selbst schreiben – Min, Max, Durchschnitt & Suche mit EXIT)',
      prompt: 'Vier Temperatursensoren (#sensor0 bis #sensor3) sollen in das Temp-Array #tempWerte[0..3] geladen werden. Berechne per FOR-Schleife #minWert, #maxWert und #durchschnitt (Real mit #ANZAHL_REAL). Prüfe in einer zweiten FOR-Schleife mit EXIT, ob mindestens ein Wert >= #GRENZWERT (80) ist (#alarmGrenze). Probiere im Bedienfeld aus, einen Schieberegler über 80 zu ziehen!',
      vars: [
        { section: 'Input', name: 'sensor0', type: 'Int', startValue: 20, ui: 'slider', min: 0, max: 100, step: 1 },
        { section: 'Input', name: 'sensor1', type: 'Int', startValue: 40, ui: 'slider', min: 0, max: 100, step: 1 },
        { section: 'Input', name: 'sensor2', type: 'Int', startValue: 60, ui: 'slider', min: 0, max: 100, step: 1 },
        { section: 'Input', name: 'sensor3', type: 'Int', startValue: 30, ui: 'slider', min: 0, max: 100, step: 1 },
        { section: 'Constant', name: 'LETZTER_INDEX', type: 'Int', startValue: 3 },
        { section: 'Constant', name: 'ANZAHL_REAL', type: 'Real', startValue: 4.0 },
        { section: 'Constant', name: 'GRENZWERT', type: 'Int', startValue: 80 },
        { section: 'Temp', name: 'tempWerte', type: 'Array[0..3] of Int' },
        { section: 'Temp', name: 'tempI', type: 'Int' },
        { section: 'Temp', name: 'tempSumme', type: 'Int' },
        { section: 'Temp', name: 'tempMin', type: 'Int' },
        { section: 'Temp', name: 'tempMax', type: 'Int' },
        { section: 'Temp', name: 'tempDurchschnitt', type: 'Real' },
        { section: 'Temp', name: 'tempAlarm', type: 'Bool' },
        { section: 'Output', name: 'minWert', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'maxWert', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'durchschnitt', type: 'Real', ui: 'display' },
        { section: 'Output', name: 'alarmGrenze', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// 4 Sensoren ins Temp-Array kopieren und auswerten
#tempWerte[0] := #sensor0;
#tempWerte[1] := #sensor1;
#tempWerte[2] := #sensor2;
#tempWerte[3] := #sensor3;
`,
      hint1: 'Belege #tempMin und #tempMax mit #tempWerte[0] sowie #tempSumme := 0 und #tempAlarm := FALSE vor. Nutze MIN/MAX in der FOR-Schleife und INT_TO_REAL(#tempSumme) / #ANZAHL_REAL.',
      hint2: 'FOR #tempI := 0 TO #LETZTER_INDEX DO\n  #tempSumme := #tempSumme + #tempWerte[#tempI];\n  #tempMin := MIN(IN1 := #tempMin, IN2 := #tempWerte[#tempI]);\n  #tempMax := MAX(IN1 := #tempMax, IN2 := #tempWerte[#tempI]);\nEND_FOR;\n#tempDurchschnitt := INT_TO_REAL(#tempSumme) / #ANZAHL_REAL;',
      solution: `// Sensoren ins Temp-Array übernehmen
#tempWerte[0] := #sensor0;
#tempWerte[1] := #sensor1;
#tempWerte[2] := #sensor2;
#tempWerte[3] := #sensor3;

// Temp-Variablen sauber vorbelegen
#tempI := 0;
#tempSumme := 0;
#tempMin := #tempWerte[0];
#tempMax := #tempWerte[0];
#tempDurchschnitt := 0.0;
#tempAlarm := FALSE;

// Summe, Minimum und Maximum per FOR-Schleife ermitteln
FOR #tempI := 0 TO #LETZTER_INDEX DO
  #tempSumme := #tempSumme + #tempWerte[#tempI];
  #tempMin := MIN(IN1 := #tempMin, IN2 := #tempWerte[#tempI]);
  #tempMax := MAX(IN1 := #tempMax, IN2 := #tempWerte[#tempI]);
END_FOR;
#tempDurchschnitt := INT_TO_REAL(#tempSumme) / #ANZAHL_REAL;

// Grenzwert-Suche: beim ersten Treffer mit EXIT abbrechen
FOR #tempI := 0 TO #LETZTER_INDEX DO
  IF #tempWerte[#tempI] >= #GRENZWERT THEN
    #tempAlarm := TRUE;
    EXIT;
  END_IF;
END_FOR;

// Ausgänge jeweils einmal am Ende zuweisen
#minWert := #tempMin;
#maxWert := #tempMax;
#durchschnitt := #tempDurchschnitt;
#alarmGrenze := #tempAlarm;`,
      praise: 'Klasse! So wertest du ganze Sensorfelder kompakt in wenigen Zeilen SCL aus.',
      tests: [
        {
          desc: '20, 40, 60, 30 → Min 20, Max 60, Schnitt 37.5, kein Alarm',
          steps: [{ inputs: { sensor0: 20, sensor1: 40, sensor2: 60, sensor3: 30 }, cycles: 1, expect: { minWert: 20, maxWert: 60, durchschnitt: 37.5, alarmGrenze: false } }]
        },
        {
          desc: '10, 85, 50, 25 → Min 10, Max 85, Schnitt 42.5, Alarm EIN',
          steps: [{ inputs: { sensor0: 10, sensor1: 85, sensor2: 50, sensor3: 25 }, cycles: 1, expect: { minWert: 10, maxWert: 85, durchschnitt: 42.5, alarmGrenze: true } }]
        }
      ]
    },
    {
      id: '18-4',
      level: 'Aufgabe 4 (Kombi – Ringpuffer mit MOD, R_TRIG und TON-Alarm)',
      prompt: 'Speichere bei jedem Takt (#tasterTakt über #instTakt) den #messwert im Ringpuffer #statPuffer[0..3] an Position #statIndex und zähle #statIndex mit MOD (#PUFFER_GROESSE) im Kreis weiter. Mit #tasterReset werden alle 4 Plätze und #statIndex genullt. Berechne den Durchschnitt (#mittelwert). Bleibt #mittelwert >= #ALARM_GRENZE (70.0) für 1 Sekunde (T#1s an #instAlarmVerz), leuchtet #alarmDauer. Probiere es aus: Regler auf 80, 4-mal #tasterTakt drücken und 1 s warten!',
      vars: [
        { section: 'Input', name: 'tasterTakt', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'tasterReset', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'messwert', type: 'Int', startValue: 80, ui: 'slider', min: 0, max: 100, step: 1 },
        { section: 'Constant', name: 'LETZTER_INDEX', type: 'Int', startValue: 3 },
        { section: 'Constant', name: 'PUFFER_GROESSE', type: 'Int', startValue: 4 },
        { section: 'Constant', name: 'PUFFER_REAL', type: 'Real', startValue: 4.0 },
        { section: 'Constant', name: 'ALARM_GRENZE', type: 'Real', startValue: 70.0 },
        { section: 'Static', name: 'instTakt', type: 'R_TRIG' },
        { section: 'Static', name: 'instAlarmVerz', type: 'TON' },
        { section: 'Static', name: 'statPuffer', type: 'Array[0..3] of Int' },
        { section: 'Static', name: 'statIndex', type: 'Int' },
        { section: 'Temp', name: 'tempI', type: 'Int' },
        { section: 'Temp', name: 'tempSumme', type: 'Int' },
        { section: 'Temp', name: 'tempMittel', type: 'Real' },
        { section: 'Output', name: 'schreibIndex', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'mittelwert', type: 'Real', ui: 'display' },
        { section: 'Output', name: 'alarmDauer', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `// Kombiniere R_TRIG, Ringpuffer mit MOD, FOR-Durchschnitt und TON (T#1s)
#instTakt(CLK := #tasterTakt);
#tempI := 0;
#tempSumme := 0;
#tempMittel := 0.0;
`,
      hint1: 'Schreibe im ELSIF #instTakt.Q: #statPuffer[#statIndex] := #messwert; und #statIndex := (#statIndex + 1) MOD #PUFFER_GROESSE;. Rufe #instAlarmVerz(IN := #tempMittel >= #ALARM_GRENZE, PT := T#1s); außerhalb des IF auf.',
      hint2: 'IF #tasterReset THEN\n  FOR #tempI := 0 TO #LETZTER_INDEX DO\n    #statPuffer[#tempI] := 0;\n  END_FOR;\n  #statIndex := 0;\nELSIF #instTakt.Q THEN\n  #statPuffer[#statIndex] := #messwert;\n  #statIndex := (#statIndex + 1) MOD #PUFFER_GROESSE;\nEND_IF;',
      solution: `// Flanke des Taktsignals bedingungslos erfassen
#instTakt(CLK := #tasterTakt);
#tempI := 0;
#tempSumme := 0;
#tempMittel := 0.0;

// Reset oder neuen Messwert im Ringpuffer ablegen
IF #tasterReset THEN
  FOR #tempI := 0 TO #LETZTER_INDEX DO
    #statPuffer[#tempI] := 0;
  END_FOR;
  #statIndex := 0;
ELSIF #instTakt.Q THEN
  #statPuffer[#statIndex] := #messwert;
  #statIndex := (#statIndex + 1) MOD #PUFFER_GROESSE;
END_IF;

// Gleitenden Durchschnitt über alle 4 Plätze berechnen
FOR #tempI := 0 TO #LETZTER_INDEX DO
  #tempSumme := #tempSumme + #statPuffer[#tempI];
END_FOR;
#tempMittel := INT_TO_REAL(#tempSumme) / #PUFFER_REAL;

// Alarm-Verzögerung (1 s) bedingungslos aufrufen
#instAlarmVerz(IN := #tempMittel >= #ALARM_GRENZE, PT := T#1s);

// Ausgänge jeweils einmal am Ende zuweisen
#schreibIndex := #statIndex;
#mittelwert := #tempMittel;
#alarmDauer := #instAlarmVerz.Q;`,
      praise: 'Hervorragend! Du hast Arrays, MOD-Ringpuffer, Flankenauswertung und Timer sauber kombiniert – genau so laufen echte Qualitäts-Überwachungen in der Industrie.',
      tests: [
        {
          desc: '4x 80 füllt Ringpuffer (Index springt auf 0, Schnitt 80), nach 1 s Alarm EIN, 5. Wert 0 überschreibt Platz 0 → Alarm AUS',
          steps: [
            { inputs: { tasterTakt: true, tasterReset: false, messwert: 80 }, cycles: 1, cycleMs: 100, expect: { schreibIndex: 1, mittelwert: 20, alarmDauer: false } },
            { inputs: { tasterTakt: false, tasterReset: false, messwert: 80 }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { tasterTakt: true, tasterReset: false, messwert: 80 }, cycles: 1, cycleMs: 100, expect: { schreibIndex: 2, mittelwert: 40, alarmDauer: false } },
            { inputs: { tasterTakt: false, tasterReset: false, messwert: 80 }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { tasterTakt: true, tasterReset: false, messwert: 80 }, cycles: 1, cycleMs: 100, expect: { schreibIndex: 3, mittelwert: 60, alarmDauer: false } },
            { inputs: { tasterTakt: false, tasterReset: false, messwert: 80 }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { tasterTakt: true, tasterReset: false, messwert: 80 }, cycles: 1, cycleMs: 100, expect: { schreibIndex: 0, mittelwert: 80, alarmDauer: false } },
            { inputs: { tasterTakt: false, tasterReset: false, messwert: 80 }, cycles: 9, cycleMs: 100, expect: { schreibIndex: 0, mittelwert: 80, alarmDauer: true } },
            { inputs: { tasterTakt: true, tasterReset: false, messwert: 0 }, cycles: 1, cycleMs: 100, expect: { schreibIndex: 1, mittelwert: 60, alarmDauer: false } },
            { inputs: { tasterTakt: false, tasterReset: true, messwert: 0 }, cycles: 1, cycleMs: 100, expect: { schreibIndex: 0, mittelwert: 0, alarmDauer: false } }
          ]
        }
      ]
    }
  ]
};