export const lesson15 = {
  id: 15,
  title: 'Fehlersuche: Die 3 häufigsten SCL-Fallen',
  shortDesc: 'Fehlerhaften Code analysieren: Timer im IF, fehlende Flanke und doppelter Ausgang.',
  theoryHtml: `
    <p>In der Praxis verbringst du oft genauso viel Zeit mit <strong>Fehlersuche</strong> wie mit Neuprogrammieren. Diese drei Fehler passieren fast jedem Einsteiger in SCL – erkenne sie sofort:</p>
    <ul>
      <li><strong>1. Timer im IF:</strong> Wird ein Timer in ein <code>IF</code> gesperrt, bekommt er nach dem Abschalten der Bedingung keinen Aufruf mehr – sein Ausgang <code>.Q</code> bleibt einfach eingefroren auf TRUE stehen!</li>
      <li><strong>2. Fehlende Flanke beim Zählen:</strong> <code>IF #sensor THEN #statTeile := #statTeile + 1;</code> zählt in <em>jedem</em> 10-ms-Zyklus hoch, solange das Werkstück im Sensor steht. Lösung: <code>R_TRIG</code> vorschalten.</li>
      <li><strong>3. Ausgang doppelt beschrieben:</strong> In SCL gewinnt immer die <em>letzte</em> Zuweisung im Zyklus. Die erste Zeile wird stillschweigend überschrieben!</li>
    </ul>
    <p><strong>Tipp:</strong> Klicke bei jeder Aufgabe zuerst auf <strong>Übersetzen</strong> oder <strong>Aufgabe prüfen</strong>, um zu sehen, wie sich der Fehler äußert.</p>
  `,
  tasks: [
    {
      id: '15-1',
      level: 'Aufgabe 1 (Fehlersuche – Timer im IF)',
      prompt: 'Der Motor (#motor) soll 2 Sekunden (T#2s) nach #freigabe anlaufen und sofort ausgehen, wenn #freigabe abgeschaltet wird. Im Startcode klemmt der Motor nach dem Abschalten – finde und behebe den Fehler!',
      vars: [
        { section: 'Input', name: 'freigabe', type: 'Bool', ui: 'switch' },
        { section: 'Static', name: 'instVerz', type: 'TON' },
        { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `// FEHLERHAFT: Der Timer wird im IF aufgerufen!\nIF #freigabe THEN\n  #instVerz(IN := TRUE, PT := T#2s);\nEND_IF;\n#motor := #instVerz.Q;`,
      hint1: 'Entferne das IF um #instVerz und übergib #freigabe direkt an den Eingang IN des Timers.',
      hint2: '#instVerz(IN := #freigabe, PT := T#2s);\n#motor := #instVerz.Q;',
      solution: `// Timer IMMER bedingungslos aufrufen und über IN steuern\n#instVerz(IN := #freigabe, PT := T#2s);\n#motor := #instVerz.Q;`,
      praise: 'Gefunden und behoben! Timer, Zähler und Flanken gehören immer außerhalb von IF-Bedingungen.',
      tests: [
        {
          desc: 'Nach 2 s EIN, nach Abschalten von #freigabe sofort wieder AUS',
          steps: [
            { inputs: { freigabe: true }, cycles: 19, cycleMs: 100, expect: { motor: false } },
            { inputs: { freigabe: true }, cycles: 1, cycleMs: 100, expect: { motor: true } },
            { inputs: { freigabe: false }, cycles: 1, cycleMs: 100, expect: { motor: false } }
          ]
        }
      ]
    },
    {
      id: '15-2',
      level: 'Aufgabe 2 (Fehlersuche – Fehlende Flanke beim Zählen)',
      prompt: 'Jedes Teil an #lichtschranke soll #statTeile genau um 1 erhöhen (mit #reset auf 0). Im Startcode rast der Zähler hoch, solange ein Teil im Sensor steht! Nutze #instFlanke (R_TRIG), um den Fehler zu beheben.',
      vars: [
        { section: 'Input', name: 'lichtschranke', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'reset', type: 'Bool', ui: 'button' },
        { section: 'Static', name: 'instFlanke', type: 'R_TRIG' },
        { section: 'Static', name: 'statTeile', type: 'Int' },
        { section: 'Output', name: 'anzahl', type: 'Int', ui: 'counter' }
      ],
      starterCode: `// FEHLERHAFT: Zählt in jedem Zyklus hoch, solange #lichtschranke TRUE ist!\nIF #reset THEN\n  #statTeile := 0;\nELSIF #lichtschranke THEN\n  #statTeile := #statTeile + 1;\nEND_IF;\n#anzahl := #statTeile;`,
      hint1: 'Rufe vor dem IF die Flankenauswertung #instFlanke(CLK := #lichtschranke); auf und prüfe im ELSIF auf #instFlanke.Q.',
      hint2: '#instFlanke(CLK := #lichtschranke);\nIF #reset THEN\n  #statTeile := 0;\nELSIF #instFlanke.Q THEN\n  #statTeile := #statTeile + 1;\nEND_IF;\n#anzahl := #statTeile;',
      solution: `// Steigende Flanke der Lichtschranke vor dem IF erfassen\n#instFlanke(CLK := #lichtschranke);\nIF #reset THEN\n  #statTeile := 0;\nELSIF #instFlanke.Q THEN\n  #statTeile := #statTeile + 1;\nEND_IF;\n#anzahl := #statTeile;`,
      praise: 'Sauber gelöst! Mit R_TRIG zählt ein Werkstück exakt einmal, egal wie langsam es durch die Lichtschranke fährt.',
      tests: [
        {
          desc: 'Langes Sensorsignal zählt nur 1x, zweites Teil zählt auf 2, Reset nullt',
          steps: [
            { inputs: { lichtschranke: true, reset: false }, cycles: 5, expect: { anzahl: 1 } },
            { inputs: { lichtschranke: false, reset: false }, cycles: 2, expect: { anzahl: 1 } },
            { inputs: { lichtschranke: true, reset: false }, cycles: 3, expect: { anzahl: 2 } },
            { inputs: { lichtschranke: false, reset: true }, cycles: 1, expect: { anzahl: 0 } }
          ]
        }
      ]
    },
    {
      id: '15-3',
      level: 'Aufgabe 3 (Fehlersuche – Ausgang doppelt beschrieben)',
      prompt: 'Der Motor (#motor) soll laufen, wenn #handEin ODER #autoEin aktiv ist und KEINE #stoerung ansteht. Im Startcode wird #motor doppelt beschrieben, sodass #handEin wirkungslos ist! Bereinige den Code mit #tempMotor.',
      vars: [
        { section: 'Input', name: 'handEin', type: 'Bool', ui: 'switch' },
        { section: 'Input', name: 'autoEin', type: 'Bool', ui: 'switch' },
        { section: 'Input', name: 'stoerung', type: 'Bool', ui: 'switch' },
        { section: 'Temp', name: 'tempMotor', type: 'Bool' },
        { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `// FEHLERHAFT: Die zweite Zeile überschreibt #motor komplett!\n#motor := #handEin AND NOT #stoerung;\n#motor := #autoEin AND NOT #stoerung;`,
      hint1: 'Fasse #handEin und #autoEin mit OR in Klammern zusammen, speichere das Ergebnis in #tempMotor und weise #motor einmal am Ende zu.',
      hint2: '#tempMotor := (#handEin OR #autoEin) AND NOT #stoerung;\n#motor := #tempMotor;',
      solution: `// Hand- und Automatikbefehl sauber verknüpfen\n#tempMotor := (#handEin OR #autoEin) AND NOT #stoerung;\n// Ausgang genau einmal am Ende beschreiben\n#motor := #tempMotor;`,
      praise: 'Top! Die Regel „Jeder Ausgang nur einmal am Ende“ verhindert genau solche tückischen Überschreibungsfehler.',
      tests: [
        { desc: 'Nur Hand EIN → Motor EIN', steps: [{ inputs: { handEin: true, autoEin: false, stoerung: false }, cycles: 1, expect: { motor: true } }] },
        { desc: 'Nur Auto EIN → Motor EIN', steps: [{ inputs: { handEin: false, autoEin: true, stoerung: false }, cycles: 1, expect: { motor: true } }] },
        { desc: 'Störung aktiv → Motor AUS', steps: [{ inputs: { handEin: true, autoEin: true, stoerung: true }, cycles: 1, expect: { motor: false } }] },
        { desc: 'Alles AUS → Motor AUS', steps: [{ inputs: { handEin: false, autoEin: false, stoerung: false }, cycles: 1, expect: { motor: false } }] }
      ]
    }
  ]
};