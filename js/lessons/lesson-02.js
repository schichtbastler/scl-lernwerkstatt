export const lesson02 = {
  id: 2,
  title: 'Namen & Formatierung nach Styleguide',
  shortDesc: 'Saubere Variablennamen nach Siemens-Standard: stat, temp, inst, camelCase.',
  theoryHtml: `
    <p>Wenn eine Anlage in 3 Jahren nachts um 2 Uhr steht, willst du den Code sofort lesen können. Deshalb empfiehlt der <strong>Siemens Programmierstyleguide</strong> klare Namensregeln:</p>
    <ul>
      <li><strong>camelCase:</strong> Klein anfangen, jedes neue Wort groß (z. B. <code>motorEin</code> statt <code>Motor_ein</code>).</li>
      <li><strong>stat...</strong> für <em>Static</em>-Variablen (merken sich Werte über Zyklen, z. B. <code>statBandLaeuft</code>).</li>
      <li><strong>temp...</strong> für <em>Temp</em>-Variablen (Zwischenspeicher nur für einen Zyklus, z. B. <code>tempFreigabe</code>).</li>
      <li><strong>inst...</strong> für Timer- und Zähler-Instanzen (z. B. <code>instNachlauf</code>).</li>
      <li><strong>GROSSBUCHSTABEN</strong> für Konstanten (z. B. <code>MAX_STUECK</code>).</li>
    </ul>
    <p>Außerdem: Schreibe jeden <strong>Ausgang nur einmal</strong> am Ende des Bausteins. Unsere App prüft diese Regeln nach jedem Übersetzen und zeigt dir gelbe Tipps an.</p>
    <div class="code-sample">// Gut lesbar nach Siemens-Styleguide:
#tempFreigabe := #schalterEin;
#statBetrieb := #tempFreigabe;
#lampeBetrieb := #statBetrieb;</div>
  `,
  tasks: [
    {
      id: '2-1',
      level: 'Aufgabe 1 (Lücke füllen)',
      prompt: 'Speichere zuerst #taster in der Temp-Variable #tempSignal und weise danach #lampe diesen Wert zu.',
      vars: [
        { section: 'Input', name: 'taster', type: 'Bool', ui: 'button' },
        { section: 'Temp', name: 'tempSignal', type: 'Bool' },
        { section: 'Output', name: 'lampe', type: 'Bool', ui: 'lamp-green' }
      ],
      starterCode: `#tempSignal := ___;\n#lampe := #tempSignal;`,
      hint1: 'Welcher Eingang soll in #tempSignal zwischengespeichert werden?',
      hint2: 'Ersetze ___ durch #taster',
      solution: `// Eingang in Temp-Variable zwischenspeichern\n#tempSignal := #taster;\n// Ausgang genau einmal beschreiben\n#lampe := #tempSignal;`,
      praise: 'Sauber! Temp-Variablen sind ideale Zwischenspeicher innerhalb eines SPS-Zyklus.',
      tests: [
        { desc: 'Taster AUS → Lampe AUS', steps: [{ inputs: { taster: false }, cycles: 1, expect: { lampe: false } }] },
        { desc: 'Taster EIN → Lampe EIN', steps: [{ inputs: { taster: true }, cycles: 1, expect: { lampe: true } }] }
      ]
    },
    {
      id: '2-2',
      level: 'Aufgabe 2 (Code aufräumen)',
      requireCleanStyle: true,
      prompt: 'Im Code wird #motor doppelt beschrieben – das löst eine gelbe Styleguide-Warnung aus! Nutze #statMotor als Merker und weise #motor nur einmal am Ende zu.',
      vars: [
        { section: 'Input', name: 'schalter', type: 'Bool', ui: 'switch' },
        { section: 'Static', name: 'statMotor', type: 'Bool' },
        { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `// Nicht schön: Ausgang doppelt geschrieben\n#motor := FALSE;\n#motor := #schalter;`,
      hint1: 'Speichere #schalter in #statMotor und schreibe am Ende einmal #motor := #statMotor;',
      hint2: 'Lösche die zwei alten Zeilen und schreibe:\n#statMotor := #schalter;\n#motor := #statMotor;',
      solution: `// Zustand in Static-Variable speichern\n#statMotor := #schalter;\n// Ausgang genau einmal am Ende zuweisen\n#motor := #statMotor;`,
      praise: 'Perfekt! Keine gelbe Warnung mehr – so bleibt dein Code übersichtlich wie im Lehrbuch.',
      tests: [
        { desc: 'Schalter AUS → Motor AUS', steps: [{ inputs: { schalter: false }, cycles: 1, expect: { motor: false } }] },
        { desc: 'Schalter EIN → Motor EIN', steps: [{ inputs: { schalter: true }, cycles: 1, expect: { motor: true } }] }
      ]
    },
    {
      id: '2-3',
      level: 'Aufgabe 3 (Selbst schreiben mit Konstante)',
      prompt: 'Schreibe den Sollwert der Konstante #SOLL_DREHZAHL (1500) auf #drehzahl, wenn #freigabe TRUE ist – sonst 0. Nutze #tempDrehzahl als Zwischenspeicher, damit der Ausgang #drehzahl nur einmal beschrieben wird, und keine "magische Zahl" im Code!',
      vars: [
        { section: 'Input', name: 'freigabe', type: 'Bool', ui: 'switch' },
        { section: 'Constant', name: 'SOLL_DREHZAHL', type: 'Int', startValue: 1500 },
        { section: 'Temp', name: 'tempDrehzahl', type: 'Int' },
        { section: 'Output', name: 'drehzahl', type: 'Int', ui: 'display' }
      ],
      starterCode: `// Tipp: Erst #tempDrehzahl im IF setzen, dann #drehzahl einmal zuweisen\n`,
      hint1: 'Setze #tempDrehzahl im IF-Zweig auf #SOLL_DREHZAHL und im ELSE-Zweig auf 0. Weise am Ende #drehzahl := #tempDrehzahl; zu.',
      hint2: 'IF #freigabe THEN\n  #tempDrehzahl := #SOLL_DREHZAHL;\nELSE\n  #tempDrehzahl := 0;\nEND_IF;\n#drehzahl := #tempDrehzahl;',
      solution: `// Drehzahl anhand der Konstante in Temp-Variable bestimmen\nIF #freigabe THEN\n  #tempDrehzahl := #SOLL_DREHZAHL;\nELSE\n  #tempDrehzahl := 0;\nEND_IF;\n// Ausgang genau einmal am Ende beschreiben\n#drehzahl := #tempDrehzahl;`,
      praise: 'Super! Konstanten in GROSSBUCHSTABEN plus einmalige Ausgangszuweisung – das ist sauberer Siemens-Styleguide.',
      tests: [
        { desc: 'Freigabe AUS → Drehzahl 0', steps: [{ inputs: { freigabe: false }, cycles: 1, expect: { drehzahl: 0 } }] },
        { desc: 'Freigabe EIN → Drehzahl 1500', steps: [{ inputs: { freigabe: true }, cycles: 1, expect: { drehzahl: 1500 } }] }
      ]
    }
  ]
};