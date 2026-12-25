export const lesson12 = {
  id: 12,
  title: 'Grundkurs-Projekt: Förderband-Anlage',
  shortDesc: 'Alles zusammen: Selbsthaltung, Teilezählung, Kiste-voll-Sperre und Band-Nachlauf.',
  theoryHtml: `
    <p>Herzlichen Glückwunsch – du bist beim <strong>Projekt zum Abschluss des Grundkurses</strong> angekommen! Hier verbindest du alle Bausteine aus den Lektionen 1 bis 11 zu einer echten Verpackungsanlage:</p>
    <ul>
      <li><strong>1. Automatik-Freigabe:</strong> Selbsthaltung mit <code>#start</code> (Schließer), <code>#stopp</code> (Öffner) und Sperre, wenn die Kiste voll ist (<code>NOT #instZaehler.Q</code>).</li>
      <li><strong>2. Teilezählung:</strong> <code>#instZaehler</code> (CTU) zählt Teile an <code>#lichtschranke</code> bis <code>#KISTE_MAX</code> (in Aufgabe 2 sind es 3, in Aufgabe 3 dann 5 Stück). Mit <code>#quittieren</code> wird der Zähler genullt.</li>
      <li><strong>3. Nachlauf:</strong> <code>#instNachlauf</code> (TOF, <code>T#2s</code>) hält das <code>#foerderband</code> nach dem Abschalten der Freigabe noch 2 Sekunden in Bewegung, damit das letzte Teil sauber in die Kiste fällt.</li>
    </ul>
  `,
  tasks: [
    {
      id: '12-1',
      level: 'Teilprojekt 1 (Selbsthaltung & Kiste-voll-Sperre)',
      prompt: 'Programmiere die Freigabe #statFreigabe: Ein Druck auf #start schaltet ein, #stopp (Öffner: normal TRUE) oder #kisteVoll schalten sofort aus. Gib #statFreigabe auf #foerderband aus.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stopp', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 'kisteVoll', type: 'Bool', ui: 'switch' },
        { section: 'Static', name: 'statFreigabe', type: 'Bool' },
        { section: 'Output', name: 'foerderband', type: 'Bool', ui: 'conveyor' }
      ],
      starterCode: `// Selbsthaltung mit #start, Öffner #stopp und Sperre NOT #kisteVoll:\n#statFreigabe := ___;\n#foerderband := #statFreigabe;`,
      hint1: 'Verknüpfe (#start OR #statFreigabe) mit AND #stopp AND NOT #kisteVoll.',
      hint2: '#statFreigabe := (#start OR #statFreigabe) AND #stopp AND NOT #kisteVoll;',
      solution: `// Selbsthaltung nur aktiv, solange Stopp nicht gedrückt und Kiste nicht voll ist\n#statFreigabe := (#start OR #statFreigabe) AND #stopp AND NOT #kisteVoll;\n#foerderband := #statFreigabe;`,
      praise: 'Teilprojekt 1 sitzt! Sobald die Kiste voll gemeldet wird, schaltet die Freigabe sicher ab.',
      tests: [
        {
          desc: 'Start → Band läuft, Kiste voll → Band stoppt',
          steps: [
            { inputs: { start: true, stopp: true, kisteVoll: false }, cycles: 1, expect: { foerderband: true } },
            { inputs: { start: false, stopp: true, kisteVoll: false }, cycles: 1, expect: { foerderband: true } },
            { inputs: { start: false, stopp: true, kisteVoll: true }, cycles: 1, expect: { foerderband: false } }
          ]
        }
      ]
    },
    {
      id: '12-2',
      level: 'Teilprojekt 2 (Zähler & 2-Sekunden-Nachlauf ergänzen)',
      prompt: 'Ergänze den Zähler #instZaehler (CTU, PV := #KISTE_MAX) für #lichtschranke und #quittieren sowie den Nachlauf #instNachlauf (TOF, PT := T#2s) für #statFreigabe.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stopp', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 'lichtschranke', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'quittieren', type: 'Bool', ui: 'button' },
        { section: 'Constant', name: 'KISTE_MAX', type: 'Int', startValue: 3 },
        { section: 'Static', name: 'statFreigabe', type: 'Bool' },
        { section: 'Static', name: 'instZaehler', type: 'CTU' },
        { section: 'Static', name: 'instNachlauf', type: 'TOF' },
        { section: 'Output', name: 'foerderband', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'teileAnzahl', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'lampeVoll', type: 'Bool', ui: 'lamp-amber' }
      ],
      starterCode: `// 1. Zähler aufrufen:\n#instZaehler(CU := #lichtschranke, R := #quittieren, PV := #KISTE_MAX);\n\n// 2. Selbsthaltung (stoppt auch, wenn #instZaehler.Q TRUE ist):\n#statFreigabe := (#start OR #statFreigabe) AND #stopp AND NOT #instZaehler.Q;\n\n// 3. Ergänze hier #instNachlauf (TOF mit T#2s) und weise die 3 Ausgänge zu:\n`,
      hint1: 'Rufe #instNachlauf(IN := #statFreigabe, PT := T#2s); auf und setze #foerderband := #instNachlauf.Q;, #teileAnzahl := #instZaehler.CV; sowie #lampeVoll := #instZaehler.Q;.',
      hint2: '#instNachlauf(IN := #statFreigabe, PT := T#2s);\n#foerderband := #instNachlauf.Q;\n#teileAnzahl := #instZaehler.CV;\n#lampeVoll := #instZaehler.Q;',
      solution: `// 1. Teile an der Lichtschranke zählen\n#instZaehler(CU := #lichtschranke, R := #quittieren, PV := #KISTE_MAX);\n\n// 2. Freigabe mit Selbsthaltung und Kiste-voll-Abschaltung\n#statFreigabe := (#start OR #statFreigabe) AND #stopp AND NOT #instZaehler.Q;\n\n// 3. Band-Nachlauf von 2 Sekunden\n#instNachlauf(IN := #statFreigabe, PT := T#2s);\n\n// 4. Ausgänge zuweisen\n#foerderband := #instNachlauf.Q;\n#teileAnzahl := #instZaehler.CV;\n#lampeVoll := #instZaehler.Q;`,
      praise: 'Stark! Du siehst, wie sauber Zähler, Selbsthaltung und Nachlauf-Timer zusammenspielen.',
      tests: [
        {
          desc: 'Start → 3 Teile zählen → Lampe Voll AN, Band läuft 2 s nach und stoppt dann',
          steps: [
            { inputs: { start: true, stopp: true, lichtschranke: false, quittieren: false }, cycles: 1, cycleMs: 100, expect: { foerderband: true } },
            { inputs: { start: false, stopp: true, lichtschranke: true, quittieren: false }, cycles: 1, cycleMs: 100, expect: { teileAnzahl: 1 } },
            { inputs: { start: false, stopp: true, lichtschranke: false, quittieren: false }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { start: false, stopp: true, lichtschranke: true, quittieren: false }, cycles: 1, cycleMs: 100, expect: { teileAnzahl: 2 } },
            { inputs: { start: false, stopp: true, lichtschranke: false, quittieren: false }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { start: false, stopp: true, lichtschranke: true, quittieren: false }, cycles: 1, cycleMs: 100, expect: { teileAnzahl: 3, lampeVoll: true, foerderband: true } },
            { inputs: { start: false, stopp: true, lichtschranke: false, quittieren: false }, cycles: 21, cycleMs: 100, expect: { foerderband: false, lampeVoll: true } }
          ]
        }
      ]
    },
    {
      id: '12-3',
      level: 'Grundkurs-Prüfung (Komplette Anlage selbst programmieren)',
      prompt: 'Schreibe die komplette Steuerung selbst! Bedingungen: 1) Teile an #lichtschranke zählen bis #KISTE_MAX (5), #quittieren setzt zurück. 2) Selbsthaltung mit #start, Öffner #stopp und Sperre bei voller Kiste. 3) #foerderband läuft 2 Sekunden (T#2s) nach. 4) Alle Ausgänge (#foerderband, #teileAnzahl, #lampeVoll) sauber einmal zuweisen.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stopp', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 'lichtschranke', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'quittieren', type: 'Bool', ui: 'button' },
        { section: 'Constant', name: 'KISTE_MAX', type: 'Int', startValue: 5 },
        { section: 'Static', name: 'statFreigabe', type: 'Bool' },
        { section: 'Static', name: 'instZaehler', type: 'CTU' },
        { section: 'Static', name: 'instNachlauf', type: 'TOF' },
        { section: 'Output', name: 'foerderband', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'teileAnzahl', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'lampeVoll', type: 'Bool', ui: 'lamp-amber' }
      ],
      starterCode: ``,
      hint1: 'Nutze exakt die 4 Blöcke aus Teilprojekt 2: 1. #instZaehler, 2. #statFreigabe, 3. #instNachlauf, 4. Ausgänge zuweisen.',
      hint2: '#instZaehler(CU := #lichtschranke, R := #quittieren, PV := #KISTE_MAX);\n#statFreigabe := (#start OR #statFreigabe) AND #stopp AND NOT #instZaehler.Q;\n#instNachlauf(IN := #statFreigabe, PT := T#2s);\n#foerderband := #instNachlauf.Q;\n#teileAnzahl := #instZaehler.CV;\n#lampeVoll := #instZaehler.Q;',
      solution: `// 1. Teilezähler (CTU) bis KISTE_MAX (5 Teile)\n#instZaehler(CU := #lichtschranke, R := #quittieren, PV := #KISTE_MAX);\n\n// 2. Automatik-Freigabe mit Selbsthaltung, Öffner-Stopp und Kiste-voll-Sperre\n#statFreigabe := (#start OR #statFreigabe) AND #stopp AND NOT #instZaehler.Q;\n\n// 3. Förderband-Nachlauf von 2 Sekunden (TOF)\n#instNachlauf(IN := #statFreigabe, PT := T#2s);\n\n// 4. Ausgänge einmalig am Bausteinende beschreiben\n#foerderband := #instNachlauf.Q;\n#teileAnzahl := #instZaehler.CV;\n#lampeVoll := #instZaehler.Q;`,
      praise: 'HERZLICHEN GLÜCKWUNSCH! Du hast den Grundkurs gemeistert und programmierst jetzt selbstständig sauberen SCL-Code! Weiter geht es mit eigenen Bausteinen (L 13).',
      tests: [
        {
          desc: 'Start → 5 Teile zählen → Kiste voll, Nachlauf 2 s, danach Band AUS, Quittieren → 0',
          steps: [
            { inputs: { start: true, stopp: true, lichtschranke: false, quittieren: false }, cycles: 1, cycleMs: 100, expect: { foerderband: true } },
            { inputs: { start: false, stopp: true, lichtschranke: true, quittieren: false }, cycles: 1, cycleMs: 100, expect: { teileAnzahl: 1 } },
            { inputs: { start: false, stopp: true, lichtschranke: false, quittieren: false }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { start: false, stopp: true, lichtschranke: true, quittieren: false }, cycles: 1, cycleMs: 100, expect: { teileAnzahl: 2 } },
            { inputs: { start: false, stopp: true, lichtschranke: false, quittieren: false }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { start: false, stopp: true, lichtschranke: true, quittieren: false }, cycles: 1, cycleMs: 100, expect: { teileAnzahl: 3 } },
            { inputs: { start: false, stopp: true, lichtschranke: false, quittieren: false }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { start: false, stopp: true, lichtschranke: true, quittieren: false }, cycles: 1, cycleMs: 100, expect: { teileAnzahl: 4 } },
            { inputs: { start: false, stopp: true, lichtschranke: false, quittieren: false }, cycles: 1, cycleMs: 100, expect: {} },
            { inputs: { start: false, stopp: true, lichtschranke: true, quittieren: false }, cycles: 1, cycleMs: 100, expect: { teileAnzahl: 5, lampeVoll: true, foerderband: true } },
            { inputs: { start: false, stopp: true, lichtschranke: false, quittieren: false }, cycles: 21, cycleMs: 100, expect: { foerderband: false } },
            { inputs: { start: false, stopp: true, lichtschranke: false, quittieren: true }, cycles: 1, cycleMs: 100, expect: { teileAnzahl: 0, lampeVoll: false } }
          ]
        }
      ]
    }
  ]
};