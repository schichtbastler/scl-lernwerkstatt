export const lesson11 = {
  id: 11,
  title: 'Schrittketten mit CASE (wie S7-Graph)',
  shortDesc: 'Ablaufsteuerungen in 10er-Schritten (0, 10, 20, 30) übersichtlich programmieren.',
  theoryHtml: `
    <p>Du kennst <strong>S7-Graph</strong>: Schritte und Transitionen (Weiterschaltbedingungen). In SCL baut man genau dasselbe mit einer <strong>Static-Variable</strong> <code>#statSchritt</code> und <code>CASE</code>:</p>
    <ul>
      <li><strong>10er-Nummern (0, 10, 20, 30):</strong> So kannst du später problemlos einen Zwischenschritt (z. B. 15) einfügen.</li>
      <li><strong>Schritt 0 = Grundstellung:</strong> Warten auf Start.</li>
      <li><strong>Transition im Schritt:</strong> Mit <code>IF &lt;Bedingung&gt; THEN #statSchritt := 20; END_IF;</code> schaltest du weiter.</li>
    </ul>
    <div class="code-sample">CASE #statSchritt OF
  0: // Grundstellung
    IF #start THEN
      #statSchritt := 10;
    END_IF;
  10: // Füllen bis Sensor voll
    #tempVentil := TRUE;
    IF #sensorVoll THEN
      #statSchritt := 0;
    END_IF;
ELSE
  #statSchritt := 0;
END_CASE;</div>
  `,
  tasks: [
    {
      id: '11-1',
      level: 'Aufgabe 1 (Lücke füllen – 2-Schritt-Ablauf)',
      prompt: 'Ablauf: In Schritt 0 wartet die Anlage auf #start und geht in Schritt 10. In Schritt 10 läuft #tempMotor, bis #endposition erreicht ist – dann zurück nach 0. Ergänze die Schrittnummern.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'endposition', type: 'Bool', ui: 'sensor' },
        { section: 'Static', name: 'statSchritt', type: 'Int' },
        { section: 'Temp', name: 'tempMotor', type: 'Bool' },
        { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'aktSchritt', type: 'Int', ui: 'display' }
      ],
      starterCode: `CASE #statSchritt OF\n  0:\n    IF #start THEN\n      #statSchritt := ___;\n    END_IF;\n  10:\n    #tempMotor := TRUE;\n    IF #endposition THEN\n      #statSchritt := ___;\n    END_IF;\nELSE\n  #statSchritt := 0;\nEND_CASE;\n#motor := #tempMotor;\n#aktSchritt := #statSchritt;`,
      hint1: 'Von Schritt 0 geht es nach 10, und nach Erreichen der Endposition wieder zurück nach 0.',
      hint2: 'Erste Lücke: 10, zweite Lücke: 0.',
      solution: `CASE #statSchritt OF\n  0: // Grundstellung\n    IF #start THEN\n      #statSchritt := 10;\n    END_IF;\n  10: // Fahren bis Endposition\n    #tempMotor := TRUE;\n    IF #endposition THEN\n      #statSchritt := 0;\n    END_IF;\nELSE\n  #statSchritt := 0;\nEND_CASE;\n#motor := #tempMotor;\n#aktSchritt := #statSchritt;`,
      praise: 'Perfekt! Genau wie in S7-Graph ist immer nur ein Schritt aktiv und #tempMotor geht in Schritt 0 automatisch wieder aus.',
      tests: [
        {
          desc: 'Start → Schritt 10 (Motor EIN), Endposition → Schritt 0 (Motor AUS)',
          steps: [
            { inputs: { start: false, endposition: false }, cycles: 1, expect: { aktSchritt: 0, motor: false } },
            { inputs: { start: true, endposition: false }, cycles: 1, expect: { aktSchritt: 10 } },
            { inputs: { start: false, endposition: false }, cycles: 1, expect: { aktSchritt: 10, motor: true } },
            { inputs: { start: false, endposition: true }, cycles: 1, expect: { aktSchritt: 0 } },
            { inputs: { start: false, endposition: false }, cycles: 1, expect: { aktSchritt: 0, motor: false } }
          ]
        }
      ]
    },
    {
      id: '11-2',
      level: 'Aufgabe 2 (Code ergänzen – Bohrmaschine mit Rückhub)',
      prompt: 'Ergänze Schritt 20 (Rückhub): In Schritt 0 startet #start → 10. In Schritt 10 fährt #tempBohrerAb bis #unten → 20. In Schritt 20 fährt #tempBohrerAuf, bis #oben erreicht ist → zurück nach 0.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'unten', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'oben', type: 'Bool', startValue: true, ui: 'sensor' },
        { section: 'Static', name: 'statSchritt', type: 'Int' },
        { section: 'Temp', name: 'tempBohrerAb', type: 'Bool' },
        { section: 'Temp', name: 'tempBohrerAuf', type: 'Bool' },
        { section: 'Output', name: 'bohrerAb', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'bohrerAuf', type: 'Bool', ui: 'lamp-green' }
      ],
      starterCode: `CASE #statSchritt OF\n  0:\n    IF #start THEN\n      #statSchritt := 10;\n    END_IF;\n  10:\n    #tempBohrerAb := TRUE;\n    IF #unten THEN\n      #statSchritt := 20;\n    END_IF;\n  // Ergänze hier Schritt 20:\n\nELSE\n  #statSchritt := 0;\nEND_CASE;\n#bohrerAb := #tempBohrerAb;\n#bohrerAuf := #tempBohrerAuf;`,
      hint1: 'Setze in Schritt 20 #tempBohrerAuf := TRUE; und schalte bei IF #oben THEN zurück auf #statSchritt := 0;.',
      hint2: '20:\n  #tempBohrerAuf := TRUE;\n  IF #oben THEN\n    #statSchritt := 0;\n  END_IF;',
      solution: `CASE #statSchritt OF\n  0: // Warten auf Start\n    IF #start THEN\n      #statSchritt := 10;\n    END_IF;\n  10: // Bohrer abwärts\n    #tempBohrerAb := TRUE;\n    IF #unten THEN\n      #statSchritt := 20;\n    END_IF;\n  20: // Bohrer aufwärts in Grundstellung\n    #tempBohrerAuf := TRUE;\n    IF #oben THEN\n      #statSchritt := 0;\n    END_IF;\nELSE\n  #statSchritt := 0;\nEND_CASE;\n#bohrerAb := #tempBohrerAb;\n#bohrerAuf := #tempBohrerAuf;`,
      praise: 'Klasse! Eine komplette Vor-und-Zurück-Schrittkette sauber in SCL umgesetzt.',
      tests: [
        {
          desc: 'Start → Abwärts → Unten → Aufwärts → Oben (Stopp)',
          steps: [
            { inputs: { start: true, unten: false, oben: false }, cycles: 2, expect: { bohrerAb: true, bohrerAuf: false } },
            { inputs: { start: false, unten: true, oben: false }, cycles: 2, expect: { bohrerAb: false, bohrerAuf: true } },
            { inputs: { start: false, unten: false, oben: true }, cycles: 2, expect: { bohrerAb: false, bohrerAuf: false } }
          ]
        }
      ]
    },
    {
      id: '11-3',
      level: 'Aufgabe 3 (Selbst schreiben – Mischtank mit Zeit)',
      prompt: 'Programmiere eine 3-stufige Schrittkette: Schritt 0 wartet auf #start → 10. Schritt 10 öffnet #tempVentil bis #voll → 20. Schritt 20 lässt #tempRuehrer laufen, bis #instMischzeit.Q TRUE ist → 0. Rufe #instMischzeit (TON, PT := T#1s) außerhalb des CASE mit IN := (#statSchritt = 20) auf!',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'voll', type: 'Bool', ui: 'sensor' },
        { section: 'Static', name: 'statSchritt', type: 'Int' },
        { section: 'Static', name: 'instMischzeit', type: 'TON' },
        { section: 'Temp', name: 'tempVentil', type: 'Bool' },
        { section: 'Temp', name: 'tempRuehrer', type: 'Bool' },
        { section: 'Output', name: 'ventil', type: 'Bool', ui: 'lamp-green' },
        { section: 'Output', name: 'ruehrer', type: 'Bool', ui: 'motor' }
      ],
      starterCode: ``,
      hint1: 'Rufe zuerst #instMischzeit(IN := (#statSchritt = 20), PT := T#1s); auf und schreibe dann das CASE für 0, 10, 20 und ELSE.',
      hint2: '#instMischzeit(IN := (#statSchritt = 20), PT := T#1s);\nCASE #statSchritt OF\n  0: IF #start THEN #statSchritt := 10; END_IF;\n  10: #tempVentil := TRUE; IF #voll THEN #statSchritt := 20; END_IF;\n  20: #tempRuehrer := TRUE; IF #instMischzeit.Q THEN #statSchritt := 0; END_IF;\nELSE #statSchritt := 0;\nEND_CASE;\n#ventil := #tempVentil;\n#ruehrer := #tempRuehrer;',
      solution: `// Timer bedingungslos außerhalb des CASE aufrufen!\n#instMischzeit(IN := (#statSchritt = 20), PT := T#1s);\n\nCASE #statSchritt OF\n  0: // Grundstellung\n    IF #start THEN\n      #statSchritt := 10;\n    END_IF;\n  10: // Tank füllen\n    #tempVentil := TRUE;\n    IF #voll THEN\n      #statSchritt := 20;\n    END_IF;\n  20: // 1 Sekunde mischen\n    #tempRuehrer := TRUE;\n    IF #instMischzeit.Q THEN\n      #statSchritt := 0;\n    END_IF;\nELSE\n  #statSchritt := 0;\nEND_CASE;\n\n#ventil := #tempVentil;\n#ruehrer := #tempRuehrer;`,
      praise: 'Meisterhaft! Du kombinierst jetzt Schrittketten mit Timern nach bestem Siemens-Styleguide.',
      tests: [
        {
          desc: 'Start → Ventil (10) → Voll → Rührer 1 s (20) → Grundstellung (0)',
          steps: [
            { inputs: { start: true, voll: false }, cycles: 2, cycleMs: 100, expect: { ventil: true, ruehrer: false } },
            { inputs: { start: false, voll: true }, cycles: 2, cycleMs: 100, expect: { ventil: false, ruehrer: true } },
            { inputs: { start: false, voll: false }, cycles: 10, cycleMs: 100, expect: { ventil: false, ruehrer: false } }
          ]
        }
      ]
    }
  ]
};