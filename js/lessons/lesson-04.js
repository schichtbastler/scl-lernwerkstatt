import { renderKopSvg } from './kop-svg.js';

export const lesson04 = {
  id: 4,
  title: 'Logik (AND, OR, NOT, XOR) & Selbsthaltung',
  shortDesc: 'Reihenschaltung, Parallelschaltung, Öffner und die klassische Motorschaltung.',
  theoryHtml: `
    <p>Alles, was du aus KOP kennst, gibt es als einfaches englisches Wort in SCL:</p>
    <ul>
      <li><strong>AND</strong> = Reihenschaltung (beide Kontakte müssen geschlossen sein).</li>
      <li><strong>OR</strong> = Parallelschaltung (mindestens ein Kontakt geschlossen).</li>
      <li><strong>NOT</strong> = Öffner / Negation (kehrt TRUE und FALSE um).</li>
      <li><strong>XOR</strong> = Entweder-Oder (genau einer der beiden ist TRUE).</li>
    </ul>
    <div class="kop-box">
      <strong>Selbsthaltung in KOP / FUP (Stopp als Öffner verdrahtet = TRUE im Ruhezustand):</strong>
      ${renderKopSvg('latch', { in1: '#start', in2: '#statMotor', stop: '#stopp', out: '#motor' })}
    </div>
    <strong>Genau dieselbe Selbsthaltung in SCL (Klammern nicht vergessen!):</strong>
    <div class="code-sample">#statMotor := (#start OR #statMotor) AND #stopp;
#motor := #statMotor;</div>
    <p><strong>Wichtig:</strong> <code>AND</code> bindet stärker als <code>OR</code> (wie Punkt vor Strich). Setze bei gemischten Verknüpfungen immer Klammern!</p>
  `,
  tasks: [
    {
      id: '4-1',
      level: 'Aufgabe 1 (Lücke füllen – Zweihand-Bedienung)',
      prompt: 'Die Presse (#presse) darf nur starten, wenn BEIDE Taster (#tasterLinks und #tasterRechts) gedrückt sind.',
      vars: [
        { section: 'Input', name: 'tasterLinks', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'tasterRechts', type: 'Bool', ui: 'button' },
        { section: 'Output', name: 'presse', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `#presse := #tasterLinks ___ #tasterRechts;`,
      hint1: 'Beide Kontakte in Reihe – welches Logikwort passt?',
      hint2: 'Ersetze ___ durch AND.',
      solution: `// Reihenschaltung (UND-Verknüpfung)\n#presse := #tasterLinks AND #tasterRechts;`,
      praise: 'Sitzt! AND entspricht genau zwei Schließern in Reihe.',
      tests: [
        { desc: 'Nur links gedrückt → Presse AUS', steps: [{ inputs: { tasterLinks: true, tasterRechts: false }, cycles: 1, expect: { presse: false } }] },
        { desc: 'Beide gedrückt → Presse EIN', steps: [{ inputs: { tasterLinks: true, tasterRechts: true }, cycles: 1, expect: { presse: true } }] }
      ]
    },
    {
      id: '4-2',
      level: 'Aufgabe 2 (Code ergänzen – Störung mit Öffner)',
      prompt: 'Der Lüfter (#luefter) soll laufen, wenn #ein TRUE ist UND keine Störung vorliegt (#stoerung ist FALSE).',
      vars: [
        { section: 'Input', name: 'ein', type: 'Bool', ui: 'switch' },
        { section: 'Input', name: 'stoerung', type: 'Bool', ui: 'switch' },
        { section: 'Output', name: 'luefter', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `#luefter := #ein AND ___ #stoerung;`,
      hint1: 'Wie drehst du das Signal #stoerung um (wie ein Öffner-Kontakt)?',
      hint2: 'Schreibe NOT vor #stoerung: #luefter := #ein AND NOT #stoerung;',
      solution: `// Lüfter läuft bei Freigabe und wenn keine Störung ansteht\n#luefter := #ein AND NOT #stoerung;`,
      praise: 'Sehr gut! NOT #stoerung ist genau der durchgestrichene Kontakt -|/|- aus KOP.',
      tests: [
        { desc: 'Ein & keine Störung → Lüfter EIN', steps: [{ inputs: { ein: true, stoerung: false }, cycles: 1, expect: { luefter: true } }] },
        { desc: 'Ein & Störung aktiv → Lüfter AUS', steps: [{ inputs: { ein: true, stoerung: true }, cycles: 1, expect: { luefter: false } }] }
      ]
    },
    {
      id: '4-3',
      level: 'Aufgabe 3 (Selbst schreiben – Selbsthaltung)',
      prompt: 'Programmiere eine Selbsthaltung mit #statMotor! Ein Druck auf #start (Schließer) startet #motor. Er läuft weiter, wenn #start losgelassen wird. Erst wenn #stopp (Öffner: normal TRUE, gedrückt FALSE) gedrückt wird, stoppt der Motor.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stopp', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Static', name: 'statMotor', type: 'Bool' },
        { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' }
      ],
      starterCode: ``,
      hint1: 'Schreibe zuerst die Selbsthaltung in #statMotor mit (#start OR #statMotor) AND #stopp.',
      hint2: '#statMotor := (#start OR #statMotor) AND #stopp;\n#motor := #statMotor;',
      solution: `// Selbsthaltung mit vorrangigem Stopp (drahtbruchsicherer Öffner)\n#statMotor := (#start OR #statMotor) AND #stopp;\n// Ausgang am Ende zuweisen\n#motor := #statMotor;`,
      praise: 'Hervorragend! Du hast den Klassiker der Elektrotechnik sauber in SCL umgesetzt – inklusive Drahtbruchsicherheit.',
      tests: [
        {
          desc: 'Start drücken, loslassen (läuft weiter), Stopp drücken (geht aus)',
          steps: [
            { inputs: { start: false, stopp: true }, cycles: 1, expect: { motor: false } },
            { inputs: { start: true, stopp: true }, cycles: 1, expect: { motor: true } },
            { inputs: { start: false, stopp: true }, cycles: 1, expect: { motor: true } },
            { inputs: { start: false, stopp: false }, cycles: 1, expect: { motor: false } }
          ]
        },
        {
          desc: 'Start und Stopp gleichzeitig drücken → Stopp hat Vorrang',
          steps: [{ inputs: { start: true, stopp: false }, cycles: 1, expect: { motor: false } }]
        }
      ]
    }
  ]
};