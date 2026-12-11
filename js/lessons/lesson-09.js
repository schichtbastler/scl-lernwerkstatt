export const lesson09 = {
  id: 9,
  title: 'Zähler (CTU / CTD) & Flanken (R_TRIG / F_TRIG)',
  shortDesc: 'Teile zählen, Rückwärtszähler und aufsteigende/abfallende Signalflanken erkennen.',
  theoryHtml: `
    <p>In der Automatisierung musst du oft Ereignisse zählen (z. B. Teile an einer Lichtschranke) oder genau den Moment erfassen, in dem ein Taster gedrückt wird:</p>
    <ul>
      <li><strong>CTU (Vorwärtszähler):</strong> Zählt <code>CV</code> bei jeder steigenden Flanke an <code>CU</code> um 1 hoch. Ist <code>CV &gt;= PV</code>, wird <code>Q</code> TRUE. Ein TRUE an <code>R</code> setzt <code>CV</code> auf 0.</li>
      <li><strong>CTD (Rückwärtszähler):</strong> Lädt bei <code>LD</code> den Startwert <code>PV</code> und zählt bei <code>CD</code> herunter. Bei <code>CV &lt;= 0</code> wird <code>Q</code> TRUE.</li>
      <li><strong>R_TRIG / F_TRIG:</strong> Erkennt genau einen Zyklus lang den Wechsel 0→1 (steigende Flanke) bzw. 1→0 (fallende Flanke).</li>
    </ul>
    <div class="code-sample">// Zähler als Static-Instanz (inst...) bedingungslos aufrufen:
#instZaehler(CU := #lichtschranke, R := #quittieren, PV := 5);
#kisteVoll := #instZaehler.Q;
#stueckzahl := #instZaehler.CV;</div>
  `,
  tasks: [
    {
      id: '9-1',
      level: 'Aufgabe 1 (Lücke füllen – Teilezähler CTU)',
      prompt: 'Zähle jedes Teil an #lichtschranke bis zum Sollwert 4 (#SOLL_TEILE). Mit #reset wird genullt. Gib den Zählwert (.CV) auf #anzahl und den Voll-Melder (.Q) auf #voll aus.',
      vars: [
        { section: 'Input', name: 'lichtschranke', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'reset', type: 'Bool', ui: 'button' },
        { section: 'Constant', name: 'SOLL_TEILE', type: 'Int', startValue: 4 },
        { section: 'Static', name: 'instTeile', type: 'CTU' },
        { section: 'Output', name: 'anzahl', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'voll', type: 'Bool', ui: 'lamp-green' }
      ],
      starterCode: `#instTeile(CU := #lichtschranke, R := #reset, PV := #SOLL_TEILE);\n#anzahl := #instTeile.___;\n#voll := #instTeile.___;`,
      hint1: 'Der aktuelle Zählstand heißt CV (Count Value), der Schaltausgang heißt Q.',
      hint2: '#anzahl := #instTeile.CV;\n#voll := #instTeile.Q;',
      solution: `// CTU zählt steigende Flanken an #lichtschranke\n#instTeile(CU := #lichtschranke, R := #reset, PV := #SOLL_TEILE);\n#anzahl := #instTeile.CV;\n#voll := #instTeile.Q;`,
      praise: 'Klasse! Beachte, dass CTU schon eine eigene Flankenerkennung an CU eingebaut hat – ein langes Signal zählt nur einmal.',
      tests: [
        {
          desc: '4 Impulse zählen → anzahl = 4, voll = TRUE, dann Reset → 0',
          steps: [
            { inputs: { lichtschranke: true, reset: false }, cycles: 2, expect: { anzahl: 1, voll: false } },
            { inputs: { lichtschranke: false, reset: false }, cycles: 1, expect: { anzahl: 1 } },
            { inputs: { lichtschranke: true, reset: false }, cycles: 1, expect: { anzahl: 2 } },
            { inputs: { lichtschranke: false, reset: false }, cycles: 1, expect: {} },
            { inputs: { lichtschranke: true, reset: false }, cycles: 1, expect: { anzahl: 3 } },
            { inputs: { lichtschranke: false, reset: false }, cycles: 1, expect: {} },
            { inputs: { lichtschranke: true, reset: false }, cycles: 1, expect: { anzahl: 4, voll: true } },
            { inputs: { lichtschranke: false, reset: true }, cycles: 1, expect: { anzahl: 0, voll: false } }
          ]
        }
      ]
    },
    {
      id: '9-2',
      level: 'Aufgabe 2 (Code ergänzen – Stromstoßschalter mit R_TRIG)',
      prompt: 'Ein Druck auf #taster soll #statLicht umschalten (ein/aus wie ein Stromstoßrelais). Nutze die steigende Flanke #instFlanke (R_TRIG), damit das Licht nicht im 10-ms-Takt flackert!',
      vars: [
        { section: 'Input', name: 'taster', type: 'Bool', ui: 'button' },
        { section: 'Static', name: 'instFlanke', type: 'R_TRIG' },
        { section: 'Static', name: 'statLicht', type: 'Bool' },
        { section: 'Output', name: 'licht', type: 'Bool', ui: 'lamp-amber' }
      ],
      starterCode: `#instFlanke(CLK := #taster);\nIF #instFlanke.Q THEN\n  // Kehre #statLicht mit NOT um:\n  \nEND_IF;\n#licht := #statLicht;`,
      hint1: 'Um eine Bool-Variable umzukehren, weist du ihr NOT #statLicht zu.',
      hint2: '#statLicht := NOT #statLicht;',
      solution: `// Steigende Flanke des Tasters erkennen\n#instFlanke(CLK := #taster);\n// Nur im Moment des Drückens umschalten\nIF #instFlanke.Q THEN\n  #statLicht := NOT #statLicht;\nEND_IF;\n#licht := #statLicht;`,
      praise: 'Stark! Ohne R_TRIG würde #statLicht bei gedrücktem Taster in jedem SPS-Zyklus hin- und herschalten.',
      tests: [
        {
          desc: '1. Druck (auch lang gehalten) → EIN, loslassen → bleibt EIN, 2. Druck → AUS',
          steps: [
            { inputs: { taster: true }, cycles: 5, expect: { licht: true } },
            { inputs: { taster: false }, cycles: 2, expect: { licht: true } },
            { inputs: { taster: true }, cycles: 3, expect: { licht: false } }
          ]
        }
      ]
    },
    {
      id: '9-3',
      level: 'Aufgabe 3 (Selbst schreiben – Magazin-Vorrat mit CTD)',
      prompt: 'Ein Magazin startet mit 3 Werkstücken (#START_VORRAT). Mit #laden (LD) wird es wieder auf 3 gefüllt. Jede Entnahme (#entnahme an CD) zählt um 1 herunter. Wenn das Magazin leer ist (#instMagazin.Q), soll #lampeLeer leuchten.',
      vars: [
        { section: 'Input', name: 'entnahme', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'laden', type: 'Bool', ui: 'button' },
        { section: 'Constant', name: 'START_VORRAT', type: 'Int', startValue: 3 },
        { section: 'Static', name: 'instMagazin', type: 'CTD' },
        { section: 'Output', name: 'restBestand', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'lampeLeer', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: ``,
      hint1: 'Rufe #instMagazin(CD := #entnahme, LD := #laden, PV := #START_VORRAT); auf.',
      hint2: '#instMagazin(CD := #entnahme, LD := #laden, PV := #START_VORRAT);\n#restBestand := #instMagazin.CV;\n#lampeLeer := #instMagazin.Q;',
      solution: `// Rückwärtszähler für Magazinbestand\n#instMagazin(CD := #entnahme, LD := #laden, PV := #START_VORRAT);\n#restBestand := #instMagazin.CV;\n#lampeLeer := #instMagazin.Q;`,
      praise: 'Perfekt! Du kannst jetzt vorwärts und rückwärts zählen sowie exakte Flanken auswerten.',
      tests: [
        {
          desc: 'Laden → 3, 3x Entnahme → 0 & Lampe Leer AN',
          steps: [
            { inputs: { entnahme: false, laden: true }, cycles: 1, expect: { restBestand: 3, lampeLeer: false } },
            { inputs: { entnahme: false, laden: false }, cycles: 1, expect: {} },
            { inputs: { entnahme: true, laden: false }, cycles: 1, expect: { restBestand: 2 } },
            { inputs: { entnahme: false, laden: false }, cycles: 1, expect: {} },
            { inputs: { entnahme: true, laden: false }, cycles: 1, expect: { restBestand: 1 } },
            { inputs: { entnahme: false, laden: false }, cycles: 1, expect: {} },
            { inputs: { entnahme: true, laden: false }, cycles: 1, expect: { restBestand: 0, lampeLeer: true } }
          ]
        }
      ]
    }
  ]
};