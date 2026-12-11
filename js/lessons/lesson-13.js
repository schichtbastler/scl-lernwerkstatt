export const lesson13 = {
  id: 13,
  title: 'Eigene FCs & FBs (NF003, InOut, Instanz-DB)',
  shortDesc: 'Wiederverwendbare Bausteine mit Bausteinkopf, := / =>, InOut und Instanz-DB.',
  theoryHtml: `
    <p>Statt denselben Motor- oder Rechencode zehnmal zu kopieren, packst du ihn im TIA Portal in eigene Bausteine:</p>
    <ul>
      <li><strong>FC (Funktion):</strong> Hat <em>kein</em> eigenes Gedächtnis (kein Static). Ideal für Berechnungen oder einfache Verknüpfungen.</li>
      <li><strong>FB (Funktionsbaustein):</strong> Hat ein eigenes Gedächtnis (Static) – gespeichert in einem <strong>Instanz-DB</strong> (Einzelinstanz <code>instMotor1DB(...)</code> ohne <code>#</code>) oder als <strong>Multiinstanz</strong> (<code>#instMotor1(...)</code> mit <code>#</code> im Static-Bereich eines übergeordneten FB).</li>
      <li><strong>Parameter-Richtung beim Aufruf:</strong> <code>Input</code> und <code>InOut</code> bekommen Werte mit <strong>:=</strong>, <code>Output</code> gibt Werte mit <strong>=&gt;</strong> zurück.</li>
      <li><strong>InOut:</strong> Eine Variable wird hineingereicht, im Baustein verändert und danach wieder zurückgeschrieben (z. B. ein Zählerstand oder eine Struktur).</li>
    </ul>
    <p><strong>Bausteinkopf nach Siemens-Styleguide (Regel NF003):</strong> Jeder Baustein beginnt mit einem kurzen Kommentar-Kopf, damit jeder Kollege sofort weiß, wofür er da ist:</p>
    <div class="code-sample">//=============================================================================
// Baustein: FB_Motor
// Funktion: Motorsteuerung mit Selbsthaltung und Öffner-Stopp
// Autor:    Techniker TE25a | Stand: 2026
//=============================================================================
#instMotor1(start := #startTaster, stopp := #stoppTaster, motor =&gt; #motorAusgang);</div>
  `,
  tasks: [
    {
      id: '13-1',
      level: 'Aufgabe 1 (Lücke füllen – FC aufrufen mit := und =>)',
      prompt: 'Der Baustein FC_Umrechnen wandelt Millimeter (Input: wertMm) in Zentimeter (Output: wertCm) um. Ergänze die richtigen Pfeile := (Eingang) und => (Ausgang).',
      blocks: {
        FC_Umrechnen: {
          kind: 'FC',
          vars: [
            { section: 'Input', name: 'wertMm', type: 'Int' },
            { section: 'Constant', name: 'FAKTOR', type: 'Real', startValue: 0.1 },
            { section: 'Output', name: 'wertCm', type: 'Real' }
          ],
          code: `#wertCm := INT_TO_REAL(#wertMm) * #FAKTOR;`
        }
      },
      vars: [
        { section: 'Input', name: 'laengeMm', type: 'Int', startValue: 150, ui: 'number' },
        { section: 'Output', name: 'laengeCm', type: 'Real', ui: 'display' }
      ],
      starterCode: `// FC_Umrechnen aufrufen: Eingang mit :=, Ausgang mit =>\nFC_Umrechnen(wertMm ___ #laengeMm, wertCm ___ #laengeCm);`,
      hint1: 'Eingänge (Input) bekommen ihren Wert mit :=, Ausgänge (Output) liefern ihr Ergebnis mit =>.',
      hint2: 'FC_Umrechnen(wertMm := #laengeMm, wertCm => #laengeCm);',
      solution: `// FC-Aufruf: Eingang übergeben mit :=, Ausgang abholen mit =>\nFC_Umrechnen(wertMm := #laengeMm, wertCm => #laengeCm);`,
      praise: 'Perfekt! Du siehst sofort an der Pfeilrichtung (:= hinein, => hinaus), wohin die Daten fließen.',
      tests: [
        { desc: '150 mm → 15 cm', steps: [{ inputs: { laengeMm: 150 }, cycles: 1, expect: { laengeCm: 15 } }] },
        { desc: '25 mm → 2.5 cm', steps: [{ inputs: { laengeMm: 25 }, cycles: 1, expect: { laengeCm: 2.5 } }] }
      ]
    },
    {
      id: '13-2',
      level: 'Aufgabe 2 (Code ergänzen – InOut-Parameter mit FC)',
      prompt: 'Der Baustein FC_ZaehlImpuls hat Input "freigabe" und InOut "zaehler". Ist freigabe TRUE, zählt er "zaehler" um 1 hoch und schreibt den neuen Wert zurück. Übergib #statStand an "zaehler".',
      blocks: {
        FC_ZaehlImpuls: {
          kind: 'FC',
          vars: [
            { section: 'Input', name: 'freigabe', type: 'Bool' },
            { section: 'InOut', name: 'zaehler', type: 'Int' }
          ],
          code: `IF #freigabe THEN\n  #zaehler := #zaehler + 1;\nEND_IF;`
        }
      },
      vars: [
        { section: 'Input', name: 'takt', type: 'Bool', ui: 'button' },
        { section: 'Static', name: 'statStand', type: 'Int', startValue: 0 },
        { section: 'Output', name: 'anzeige', type: 'Int', ui: 'counter' }
      ],
      starterCode: `// Übergib #statStand an den InOut-Parameter zaehler (mit :=)\nFC_ZaehlImpuls(freigabe := #takt, ___);\n#anzeige := #statStand;`,
      hint1: 'Auch InOut-Parameter werden im Aufruf mit := angeschlossen: zaehler := #statStand',
      hint2: 'FC_ZaehlImpuls(freigabe := #takt, zaehler := #statStand);',
      solution: `// InOut-Variable #statStand wird im FC gelesen, erhöht und zurückgeschrieben\nFC_ZaehlImpuls(freigabe := #takt, zaehler := #statStand);\n#anzeige := #statStand;`,
      praise: 'Klasse! So kann sogar ein gedächtnisloser FC dauerhaft Werte verändern – weil der Speicher über InOut von außen kommt.',
      tests: [
        {
          desc: '2 Zyklen Takt EIN → Stand 2, danach Takt AUS → Stand bleibt 2',
          steps: [
            { inputs: { takt: true }, cycles: 1, expect: { anzeige: 1 } },
            { inputs: { takt: true }, cycles: 1, expect: { anzeige: 2 } },
            { inputs: { takt: false }, cycles: 1, expect: { anzeige: 2 } }
          ]
        }
      ]
    },
    {
      id: '13-3',
      level: 'Aufgabe 3 (Selbst schreiben – FB als Multiinstanz & Instanz-DB)',
      prompt: 'Steuere zwei unabhängige Förderbänder mit demselben FB_Motor (Inputs: start, stopp; Output: motor): 1) Band 1 über Multiinstanz #instBand1 (mit #), 2) Band 2 über Einzelinstanz-DB instBand2DB (ohne #). Beide nutzen #stoppAlle als Stopp-Öffner.',
      blocks: {
        FB_Motor: {
          kind: 'FB',
          vars: [
            { section: 'Input', name: 'start', type: 'Bool' },
            { section: 'Input', name: 'stopp', type: 'Bool' },
            { section: 'Static', name: 'statLaeuft', type: 'Bool' },
            { section: 'Output', name: 'motor', type: 'Bool' }
          ],
          code: `#statLaeuft := (#start OR #statLaeuft) AND #stopp;\n#motor := #statLaeuft;`
        }
      },
      vars: [
        { section: 'Input', name: 'startBand1', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'startBand2', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stoppAlle', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Static', name: 'instBand1', type: 'FB_Motor' },
        { section: 'InstanceDB', name: 'instBand2DB', type: 'FB_Motor' },
        { section: 'Output', name: 'band1', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'band2', type: 'Bool', ui: 'conveyor' }
      ],
      starterCode: `//=============================================================================\n// Baustein: FB_Anlage (NF003)\n// Funktion: Zwei Bänder über FB_Motor (Multiinstanz + Einzelinstanz-DB)\n//=============================================================================\n`,
      hint1: 'Rufe #instBand1(start := #startBand1, stopp := #stoppAlle, motor => #band1); auf und darunter dasselbe mit instBand2DB (ohne #!).',
      hint2: '#instBand1(start := #startBand1, stopp := #stoppAlle, motor => #band1);\ninstBand2DB(start := #startBand2, stopp := #stoppAlle, motor => #band2);',
      solution: `//=============================================================================\n// Baustein: FB_Anlage (NF003)\n// Funktion: Zwei Bänder über FB_Motor (Multiinstanz + Einzelinstanz-DB)\n//=============================================================================\n// Band 1 als Multiinstanz im Static-Bereich (mit #)\n#instBand1(start := #startBand1, stopp := #stoppAlle, motor => #band1);\n// Band 2 als eigener Instanz-DB (ohne #)\ninstBand2DB(start := #startBand2, stopp := #stoppAlle, motor => #band2);`,
      praise: 'Hervorragend! Jede Instanz hat ihr eigenes Gedächtnis – so steuerst du beliebig viele Motoren mit nur einem sauber getesteten FB.',
      tests: [
        {
          desc: 'Band 1 startet unabhängig von Band 2, danach startet Band 2, Stopp schaltet beide aus',
          steps: [
            { inputs: { startBand1: true, startBand2: false, stoppAlle: true }, cycles: 1, expect: { band1: true, band2: false } },
            { inputs: { startBand1: false, startBand2: false, stoppAlle: true }, cycles: 1, expect: { band1: true, band2: false } },
            { inputs: { startBand1: false, startBand2: true, stoppAlle: true }, cycles: 1, expect: { band1: true, band2: true } },
            { inputs: { startBand1: false, startBand2: false, stoppAlle: false }, cycles: 1, expect: { band1: false, band2: false } }
          ]
        }
      ]
    }
  ]
};