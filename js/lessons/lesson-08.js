export const lesson08 = {
  id: 8,
  title: 'Timer: TON, TOF und TP',
  shortDesc: 'Einschaltverzögerung, Ausschaltverzögerung (Nachlauf) und Impuls als Multiinstanz.',
  theoryHtml: `
    <p>Timer kennst du als Kästen aus KOP/FUP. In SCL legst du den Timer als <strong>Static-Multiinstanz</strong> an (Name beginnt mit <code>inst</code>) und rufst ihn wie eine Anweisung auf:</p>
    <ul>
      <li><strong>TON (Einschaltverzögerung):</strong> <code>Q</code> wird erst TRUE, wenn <code>IN</code> die gesamte Zeit <code>PT</code> lang TRUE war.</li>
      <li><strong>TOF (Ausschaltverzögerung):</strong> <code>Q</code> geht sofort an und bleibt nach dem Abschalten von <code>IN</code> noch die Zeit <code>PT</code> an (Nachlauf!).</li>
      <li><strong>TP (Impuls):</strong> Ein kurzer Impuls an <code>IN</code> schaltet <code>Q</code> für genau die Zeit <code>PT</code> ein.</li>
    </ul>
    <div class="code-sample">// Timer IMMER bedingungslos aufrufen (nie in ein IF sperren!):
#instVerz(IN := #schalter, PT := T#2s);
#lampe := #instVerz.Q;</div>
    <p><strong>Wichtig:</strong> Den Ausgang liest du mit Punkt-Schreibweise aus: <code>#instVerz.Q</code> (Bool) oder <code>#instVerz.ET</code> (abgelaufene Zeit).</p>
  `,
  tasks: [
    {
      id: '8-1',
      level: 'Aufgabe 1 (Lücke füllen – Einschaltverzögerung TON)',
      prompt: 'Der Motor (#motor) darf erst 2 Sekunden (T#2s) nach dem Einschalten von #schalter anlaufen. Ergänze Zeitangabe und Ausgangsabfrage.',
      vars: [
        { section: 'Input', name: 'schalter', type: 'Bool', ui: 'switch' },
        { section: 'Static', name: 'instAnlauf', type: 'TON' },
        { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `#instAnlauf(IN := #schalter, PT := ___);\n#motor := #instAnlauf.___;`,
      hint1: 'Zwei Sekunden schreibt man in SCL als T#2s. Der Ausgang eines Timers heißt Q.',
      hint2: '#instAnlauf(IN := #schalter, PT := T#2s);\n#motor := #instAnlauf.Q;',
      solution: `// Einschaltverzögerung von 2 Sekunden\n#instAnlauf(IN := #schalter, PT := T#2s);\n// Timer-Ausgang Q auf Motor legen\n#motor := #instAnlauf.Q;`,
      praise: 'Richtig! Beobachte im Bedienfeld auch #instAnlauf in der Tabelle – dort siehst du ET hochzählen.',
      tests: [
        {
          desc: 'Nach 1 s noch AUS, nach 2 s EIN',
          steps: [
            { inputs: { schalter: true }, cycles: 10, cycleMs: 100, expect: { motor: false } },
            { inputs: { schalter: true }, cycles: 10, cycleMs: 100, expect: { motor: true } },
            { inputs: { schalter: false }, cycles: 1, cycleMs: 100, expect: { motor: false } }
          ]
        }
      ]
    },
    {
      id: '8-2',
      level: 'Aufgabe 2 (Code ergänzen – Lüfter-Nachlauf mit TOF)',
      prompt: 'Wenn #maschineEin eingeschaltet wird, läuft #luefter sofort an. Wird #maschineEin ausgeschaltet, soll #luefter noch 3 Sekunden (T#3s) nachlaufen.',
      vars: [
        { section: 'Input', name: 'maschineEin', type: 'Bool', ui: 'switch' },
        { section: 'Static', name: 'instNachlauf', type: 'TOF' },
        { section: 'Output', name: 'luefter', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `// Rufe #instNachlauf (TOF) mit T#3s auf und weise #luefter zu\n`,
      hint1: 'Die Syntax ist genau wie bei TON: #instNachlauf(IN := #maschineEin, PT := T#3s);',
      hint2: '#instNachlauf(IN := #maschineEin, PT := T#3s);\n#luefter := #instNachlauf.Q;',
      solution: `// Ausschaltverzögerung für 3 Sekunden Nachlauf\n#instNachlauf(IN := #maschineEin, PT := T#3s);\n#luefter := #instNachlauf.Q;`,
      praise: 'Super! Genau diese TOF-Nachlaufsteuerung brauchen wir später auch für das Förderband im Grundkurs-Projekt (L 12).',
      tests: [
        {
          desc: 'Sofort EIN, nach Abschalten 2 s noch EIN, nach 3 s AUS',
          steps: [
            { inputs: { maschineEin: true }, cycles: 1, cycleMs: 100, expect: { luefter: true } },
            { inputs: { maschineEin: false }, cycles: 20, cycleMs: 100, expect: { luefter: true } },
            { inputs: { maschineEin: false }, cycles: 10, cycleMs: 100, expect: { luefter: false } }
          ]
        }
      ]
    },
    {
      id: '8-3',
      level: 'Aufgabe 3 (Selbst schreiben – Treppenhaus-Impuls mit TP)',
      prompt: 'Ein kurzer Druck auf #taster soll #licht für genau 1 Sekunde (T#1s) einschalten – auch wenn der Taster sofort wieder losgelassen wird. Nutze #instImpuls (TP).',
      vars: [
        { section: 'Input', name: 'taster', type: 'Bool', ui: 'button' },
        { section: 'Static', name: 'instImpuls', type: 'TP' },
        { section: 'Output', name: 'licht', type: 'Bool', ui: 'lamp-amber' }
      ],
      starterCode: ``,
      hint1: 'Rufe #instImpuls mit IN := #taster und PT := T#1s auf.',
      hint2: '#instImpuls(IN := #taster, PT := T#1s);\n#licht := #instImpuls.Q;',
      solution: `// Impuls-Timer hält das Licht exakt 1 Sekunde eingeschaltet\n#instImpuls(IN := #taster, PT := T#1s);\n#licht := #instImpuls.Q;`,
      praise: 'Perfekt! Du beherrschst jetzt alle drei IEC-Timer (TON, TOF, TP) in SCL.',
      tests: [
        {
          desc: 'Kurzer Tasterdruck → Licht 0.6 s noch AN, nach 1.0 s AUS',
          steps: [
            { inputs: { taster: true }, cycles: 1, cycleMs: 100, expect: { licht: true } },
            { inputs: { taster: false }, cycles: 5, cycleMs: 100, expect: { licht: true } },
            { inputs: { taster: false }, cycles: 4, cycleMs: 100, expect: { licht: false } }
          ]
        }
      ]
    }
  ]
};
