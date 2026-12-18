export const lesson06 = {
  id: 6,
  title: 'IF / ELSIF / ELSE & Werte bleiben stehen',
  shortDesc: 'Entscheidungen treffen, Setzen/Rücksetzen und der wichtigste Unterschied zu KOP.',
  theoryHtml: `
    <p>Mit <code>IF ... THEN ... END_IF;</code> führt die SPS Befehle nur aus, wenn eine Bedingung stimmt.</p>
    <p><strong>Der wichtigste Unterschied zu KOP:</strong> In KOP geht eine normale Spule <code>-( )-</code> sofort aus, wenn die Bedingung FALSE wird. In SCL gilt bei <code>IF</code> ohne <code>ELSE</code>: <strong>Ein gespeicherter Wert (Static) bleibt stehen!</strong> Das verhält sich genau wie Setzen <code>-(S)-</code> und Rücksetzen <code>-(R)-</code>.</p>
    <div class="code-sample">// Zweipunkt-Regelung (Pumpe mit Hysterese):
IF #fuellstand &lt;= 20 THEN
  #statPumpe := TRUE;   // Setzen bei leerem Tank
ELSIF #fuellstand &gt;= 80 THEN
  #statPumpe := FALSE;  // Rücksetzen bei vollem Tank
END_IF;
#pumpe := #statPumpe;</div>
    <p>Zwischen 21 % und 79 % trifft keine Bedingung zu – deshalb <strong>bleibt #statPumpe einfach auf seinem letzten Zustand stehen</strong>.</p>
  `,
  tasks: [
    {
      id: '6-1',
      level: 'Aufgabe 1 (Lücke füllen – Setzen & Rücksetzen)',
      prompt: 'Ein Druck auf #start setzt #statMotor auf TRUE, ein Druck auf #stopp setzt #statMotor auf FALSE. Ergänze die fehlenden Schlüsselwörter.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stopp', type: 'Bool', ui: 'button' },
        { section: 'Static', name: 'statMotor', type: 'Bool' },
        { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `IF #stopp ___\n  #statMotor := FALSE;\n___ #start THEN\n  #statMotor := TRUE;\nEND_IF;\n#motor := #statMotor;`,
      hint1: 'Nach einer IF-Bedingung steht THEN. Für die zweite Bedingung brauchst du ELSIF.',
      hint2: 'Zeile 1: THEN, Zeile 3: ELSIF',
      solution: `// Stopp hat Vorrang, weil es zuerst geprüft wird\nIF #stopp THEN\n  #statMotor := FALSE;\nELSIF #start THEN\n  #statMotor := TRUE;\nEND_IF;\n// Ausgang einmal am Ende zuweisen\n#motor := #statMotor;`,
      praise: 'Sehr gut! Weil #stopp vor #start geprüft wird, hat Stopp automatisch Vorrang (vorrangig rücksetzend).',
      tests: [
        {
          desc: 'Start setzt Motor, nach Loslassen bleibt er an, Stopp schaltet aus',
          steps: [
            { inputs: { start: true, stopp: false }, cycles: 1, expect: { motor: true } },
            { inputs: { start: false, stopp: false }, cycles: 1, expect: { motor: true } },
            { inputs: { start: false, stopp: true }, cycles: 1, expect: { motor: false } }
          ]
        },
        {
          desc: 'Start und Stopp gleichzeitig → Stopp gewinnt',
          steps: [{ inputs: { start: true, stopp: true }, cycles: 1, expect: { motor: false } }]
        }
      ]
    },
    {
      id: '6-2',
      level: 'Aufgabe 2 (Code ergänzen – Tank-Pumpe mit Hysterese)',
      prompt: 'Die Pumpe (#pumpe) soll einschalten, wenn #fuellstand <= 20 (#MIN_STAND) ist, und erst wieder abschalten, wenn #fuellstand >= 80 (#MAX_STAND) erreicht ist. Dazwischen bleibt der Zustand erhalten!',
      vars: [
        { section: 'Input', name: 'fuellstand', type: 'Int', startValue: 50, ui: 'slider', min: 0, max: 100 },
        { section: 'Constant', name: 'MIN_STAND', type: 'Int', startValue: 20 },
        { section: 'Constant', name: 'MAX_STAND', type: 'Int', startValue: 80 },
        { section: 'Static', name: 'statPumpe', type: 'Bool' },
        { section: 'Output', name: 'tank', type: 'Int', ui: 'tank' },
        { section: 'Output', name: 'pumpe', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `#tank := #fuellstand;\nIF #fuellstand <= #MIN_STAND THEN\n  #statPumpe := TRUE;\n// Ergänze hier ELSIF für MAX_STAND\n\nEND_IF;\n#pumpe := #statPumpe;`,
      hint1: 'Füge ein ELSIF #fuellstand >= #MAX_STAND THEN ein und setze #statPumpe auf FALSE. Nimm >= und nicht nur =, sonst schaltet die Pumpe nur bei genau 80 ab – bei 81 oder 85 liefe sie weiter.',
      hint2: 'ELSIF #fuellstand >= #MAX_STAND THEN\n  #statPumpe := FALSE;',
      solution: `#tank := #fuellstand;\n// Zweipunkt-Regelung ohne Flattern\nIF #fuellstand <= #MIN_STAND THEN\n  #statPumpe := TRUE;\nELSIF #fuellstand >= #MAX_STAND THEN\n  #statPumpe := FALSE;\nEND_IF;\n#pumpe := #statPumpe;`,
      praise: 'Klasse! Im Bereich 21–79 % passiert nichts im IF – genau so baut man eine saubere Hysterese.',
      tests: [
        {
          desc: '15 % (EIN) → 50 % (bleibt EIN) → 85 % (AUS) → 50 % (bleibt AUS)',
          steps: [
            { inputs: { fuellstand: 15 }, cycles: 1, expect: { pumpe: true } },
            { inputs: { fuellstand: 50 }, cycles: 1, expect: { pumpe: true } },
            { inputs: { fuellstand: 85 }, cycles: 1, expect: { pumpe: false } },
            { inputs: { fuellstand: 50 }, cycles: 1, expect: { pumpe: false } }
          ]
        }
      ]
    },
    {
      id: '6-3',
      level: 'Aufgabe 3 (Selbst schreiben – Ampel für Temperatur)',
      prompt: 'Steuere drei Lampen je nach #temperatur: unter 50 °C leuchtet nur #lampeGruen, von 50 bis 79 °C nur #lampeGelb, ab 80 °C nur #lampeRot. Denke daran, die anderen Lampen im jeweiligen Zweig auf FALSE zu setzen!',
      vars: [
        { section: 'Input', name: 'temperatur', type: 'Int', startValue: 30, ui: 'slider', min: 0, max: 120 },
        { section: 'Constant', name: 'WARN_TEMP', type: 'Int', startValue: 50 },
        { section: 'Constant', name: 'ALARM_TEMP', type: 'Int', startValue: 80 },
        { section: 'Temp', name: 'tempGruen', type: 'Bool' },
        { section: 'Temp', name: 'tempGelb', type: 'Bool' },
        { section: 'Temp', name: 'tempRot', type: 'Bool' },
        { section: 'Output', name: 'lampeGruen', type: 'Bool', ui: 'lamp-green' },
        { section: 'Output', name: 'lampeGelb', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'lampeRot', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: ``,
      hint1: 'Setze zuerst alle drei #temp...-Variablen auf FALSE (Temp-Variablen immer vor dem Lesen vorbelegen – so verlangt es der Siemens-Styleguide). Dann setzt du im passenden IF/ELSIF/ELSE-Zweig nur die richtige auf TRUE und weist am Ende die Ausgänge zu.',
      hint2: '#tempGruen := FALSE;\n#tempGelb := FALSE;\n#tempRot := FALSE;\nIF #temperatur >= #ALARM_TEMP THEN\n  #tempRot := TRUE;\nELSIF #temperatur >= #WARN_TEMP THEN\n  #tempGelb := TRUE;\nELSE\n  #tempGruen := TRUE;\nEND_IF;\n#lampeGruen := #tempGruen;\n#lampeGelb := #tempGelb;\n#lampeRot := #tempRot;',
      solution: `// Temp-Variablen vorbelegen\n#tempGruen := FALSE;\n#tempGelb := FALSE;\n#tempRot := FALSE;\n// Höchsten Grenzwert zuerst prüfen\nIF #temperatur >= #ALARM_TEMP THEN\n  #tempRot := TRUE;\nELSIF #temperatur >= #WARN_TEMP THEN\n  #tempGelb := TRUE;\nELSE\n  #tempGruen := TRUE;\nEND_IF;\n// Ausgänge einmal am Ende zuweisen\n#lampeGruen := #tempGruen;\n#lampeGelb := #tempGelb;\n#lampeRot := #tempRot;`,
      praise: 'Hervorragend! Mit Temp-Variablen als Zwischenspeicher vergisst du nie das Rücksetzen und vermeidest Mehrfachzuweisungen.',
      tests: [
        { desc: '30 °C → nur Grün', steps: [{ inputs: { temperatur: 30 }, cycles: 1, expect: { lampeGruen: true, lampeGelb: false, lampeRot: false } }] },
        { desc: '65 °C → nur Gelb', steps: [{ inputs: { temperatur: 65 }, cycles: 1, expect: { lampeGruen: false, lampeGelb: true, lampeRot: false } }] },
        { desc: '95 °C → nur Rot', steps: [{ inputs: { temperatur: 95 }, cycles: 1, expect: { lampeGruen: false, lampeGelb: false, lampeRot: true } }] }
      ]
    }
  ]
};
