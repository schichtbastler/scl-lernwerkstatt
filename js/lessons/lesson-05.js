export const lesson05 = {
  id: 5,
  title: 'Vergleiche, Rechnen & Ganzzahl-Division',
  shortDesc: 'Vergleichsoperatoren (=, <>, <, >), Grundrechenarten, MOD und die Int-Falle.',
  theoryHtml: `
    <p>In SCL rechnest und vergleichst du direkt in einer Zeile – viel kompakter als mit vielen KOP-Bausteinen:</p>
    <ul>
      <li><strong>Vergleiche:</strong> <code>=</code> (gleich), <code>&lt;&gt;</code> (ungleich), <code>&lt;</code>, <code>&gt;</code>, <code>&lt;=</code>, <code>&gt;=</code>. Ergebnis ist immer ein <code>Bool</code> (TRUE/FALSE).</li>
      <li><strong>Rechnen:</strong> <code>+</code> (plus), <code>-</code> (minus), <code>*</code> (mal), <code>/</code> (geteilt) und <code>MOD</code> (<strong>Modulo</strong> = Rest einer Ganzzahl-Division, siehe Kasten unten).</li>
      <li><strong>Wichtige Falle (Ganzzahl-Division):</strong> Wenn beide Zahlen <code>Int</code> sind, schneidet die SPS die Nachkommastelle einfach ab! <code>7 / 2</code> ergibt <code>3</code> (nicht 3.5). Für ein genaues Ergebnis zuerst mit <code>INT_TO_REAL</code> umwandeln.</li>
    </ul>
    <div class="msg-box msg-ok">
      <strong>MOD = Modulo (der Rest beim Teilen)</strong><br>
      Erinnerst du dich an das schriftliche Teilen aus der Schule? „14 geteilt durch 6 = 2, <em>Rest 2</em>“. Genau diesen Rest liefert <code>MOD</code>:<br>
      <code>14 / 6 = 2</code> → 2 volle Kisten &nbsp;|&nbsp; <code>14 MOD 6 = 2</code> → 2 Teile bleiben übrig<br>
      Weitere Beispiele: <code>10 MOD 3 = 1</code>, <code>12 MOD 4 = 0</code> (geht glatt auf), <code>5 MOD 7 = 5</code> (passt nicht einmal rein).<br>
      <strong>Typisch in der Praxis:</strong> <code>#zaehler MOD 3 = 0</code> → jedes 3. Teil ausschleusen &nbsp;·&nbsp; <code>#zahl MOD 2 = 0</code> → Zahl ist gerade.<br>
      In KOP/FUP heißt dieselbe Box ebenfalls <strong>MOD</strong>. MOD funktioniert nur mit Ganzzahlen (Int, DInt).
    </div>
    <div class="code-sample">// Warnlampe ab 80 % Füllstand einschalten
#warnungVoll := #fuellstand &gt;= #GRENZE_VOLL;
#tankAnzeige := #fuellstand;</div>
  `,
  tasks: [
    {
      id: '5-1',
      level: 'Aufgabe 1 (Lücke füllen – Tank-Überwachung)',
      prompt: 'Die rote Warnlampe #alarmVoll soll leuchten, sobald #fuellstand größer oder gleich 85 (#GRENZE_VOLL) ist. Gib #fuellstand außerdem direkt auf #tankAnzeige aus.',
      vars: [
        { section: 'Input', name: 'fuellstand', type: 'Int', startValue: 50, ui: 'slider', min: 0, max: 100 },
        { section: 'Constant', name: 'GRENZE_VOLL', type: 'Int', startValue: 85 },
        { section: 'Output', name: 'tankAnzeige', type: 'Int', ui: 'tank' },
        { section: 'Output', name: 'alarmVoll', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `#tankAnzeige := #fuellstand;\n#alarmVoll := #fuellstand ___ #GRENZE_VOLL;`,
      hint1: 'Welcher Vergleichsoperator bedeutet „größer oder gleich“?',
      hint2: 'Schreibe >= zwischen #fuellstand und #GRENZE_VOLL.',
      solution: `// Füllstand im Tank anzeigen\n#tankAnzeige := #fuellstand;\n// Alarm aktivieren, wenn Grenzwert erreicht oder überschritten\n#alarmVoll := #fuellstand >= #GRENZE_VOLL;`,
      praise: 'Perfekt! Vergleiche liefern direkt TRUE oder FALSE – du brauchst dafür nicht einmal ein IF.',
      tests: [
        { desc: '84 % → kein Alarm', steps: [{ inputs: { fuellstand: 84 }, cycles: 1, expect: { alarmVoll: false, tankAnzeige: 84 } }] },
        { desc: '85 % → Alarm aktiv', steps: [{ inputs: { fuellstand: 85 }, cycles: 1, expect: { alarmVoll: true, tankAnzeige: 85 } }] }
      ]
    },
    {
      id: '5-2',
      level: 'Aufgabe 2 (Code ergänzen – Kisten & Restteile)',
      prompt: 'In eine Kiste passen genau 6 Teile (#PRO_KISTE). Berechne aus #teileGesamt die Anzahl voller Kisten (#volleKisten) und die übrigen Einzelteile (#restTeile mit MOD).',
      vars: [
        { section: 'Input', name: 'teileGesamt', type: 'Int', startValue: 14, ui: 'number' },
        { section: 'Constant', name: 'PRO_KISTE', type: 'Int', startValue: 6 },
        { section: 'Output', name: 'volleKisten', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'restTeile', type: 'Int', ui: 'display' }
      ],
      starterCode: `#volleKisten := #teileGesamt / #PRO_KISTE;\n#restTeile := `,
      hint1: 'MOD heißt Modulo und liefert den Rest beim Teilen – wie „14 geteilt durch 6 = 2 Rest 2“ in der Schule. Die vollen Kisten liefert die normale Division /.',
      hint2: 'Schreibe: #restTeile := #teileGesamt MOD #PRO_KISTE;',
      solution: `// Ganzzahl-Division liefert nur die kompletten Kisten\n#volleKisten := #teileGesamt / #PRO_KISTE;\n// MOD liefert die restlichen Einzelteile\n#restTeile := #teileGesamt MOD #PRO_KISTE;`,
      praise: 'Stark! Genau für solche Aufgaben (Kisten, Paletten, Taktung) sind Ganzzahl-Division und MOD Gold wert.',
      tests: [
        { desc: '14 Teile → 2 Kisten, 2 Rest', steps: [{ inputs: { teileGesamt: 14 }, cycles: 1, expect: { volleKisten: 2, restTeile: 2 } }] },
        { desc: '18 Teile → 3 Kisten, 0 Rest', steps: [{ inputs: { teileGesamt: 18 }, cycles: 1, expect: { volleKisten: 3, restTeile: 0 } }] }
      ]
    },
    {
      id: '5-3',
      level: 'Aufgabe 3 (Selbst schreiben – Mittelwert zweier Sensoren)',
      prompt: 'Zwei Temperatursensoren liefern ganze Zahlen (#sensor1 und #sensor2). Berechne mit Hilfe der Konstante #ANZAHL_SENSOREN (2.0) den exakten Durchschnitt als Kommazahl (#mittelwert, Real) – ohne dass die Nachkommastelle abgeschnitten wird!',
      vars: [
        { section: 'Input', name: 'sensor1', type: 'Int', startValue: 20, ui: 'number' },
        { section: 'Input', name: 'sensor2', type: 'Int', startValue: 21, ui: 'number' },
        { section: 'Constant', name: 'ANZAHL_SENSOREN', type: 'Real', startValue: 2.0 },
        { section: 'Output', name: 'mittelwert', type: 'Real', ui: 'display' }
      ],
      starterCode: ``,
      hint1: 'Addiere zuerst (#sensor1 + #sensor2), wandle das Ergebnis mit INT_TO_REAL um und teile durch #ANZAHL_SENSOREN.',
      hint2: '#mittelwert := INT_TO_REAL(#sensor1 + #sensor2) / #ANZAHL_SENSOREN;',
      solution: `// Summe erst in Real umwandeln, dann durch Konstante #ANZAHL_SENSOREN teilen\n#mittelwert := INT_TO_REAL(#sensor1 + #sensor2) / #ANZAHL_SENSOREN;`,
      praise: 'Ausgezeichnet! Du hast die Ganzzahl-Divisions-Falle souverän und styleguide-konform umgangen.',
      tests: [
        { desc: '20 und 21 → 20.5', steps: [{ inputs: { sensor1: 20, sensor2: 21 }, cycles: 1, expect: { mittelwert: 20.5 } }] },
        { desc: '10 und 15 → 12.5', steps: [{ inputs: { sensor1: 10, sensor2: 15 }, cycles: 1, expect: { mittelwert: 12.5 } }] }
      ]
    }
  ]
};