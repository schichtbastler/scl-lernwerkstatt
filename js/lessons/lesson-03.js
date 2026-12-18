export const lesson03 = {
  id: 3,
  title: 'Datentypen & Umwandlung',
  shortDesc: 'Bool, Int, DInt, Real, Time sowie INT_TO_REAL und REAL_TO_INT.',
  theoryHtml: `
    <p>Wie in KOP und FUP muss die SPS wissen, welche Art von Wert in einer Variable steckt:</p>
    <ul>
      <li><strong>Bool:</strong> Nur <code>TRUE</code> (1 / Ein) oder <code>FALSE</code> (0 / Aus).</li>
      <li><strong>Int:</strong> Ganze Zahl von -32.768 bis 32.767 (z. B. Stückzahl).</li>
      <li><strong>DInt:</strong> Große ganze Zahl (z. B. Millimeter oder Gesamtstückzahl).</li>
      <li><strong>Real:</strong> Kommazahl mit <strong>Punkt</strong> statt Komma! Beispiel: <code>2.5</code> (nicht 2,5!).</li>
      <li><strong>Time:</strong> Zeitdauer mit <code>T#</code> davor, z. B. <code>T#2s</code> oder <code>T#500ms</code>.</li>
    </ul>
    <p><strong>Umwandeln:</strong> Wenn du eine ganze Zahl (<code>Int</code>) sauber in eine Kommazahl (<code>Real</code>) umwandeln willst, schreibst du <code>INT_TO_REAL(#wert)</code>. Andersherum rundet <code>REAL_TO_INT(#komma)</code>.</p>
    <div class="code-sample">#tempReal := INT_TO_REAL(#stueck) * #FAKTOR;
#gewichtGanz := REAL_TO_INT(#tempReal);</div>
  `,
  tasks: [
    {
      id: '3-1',
      level: 'Aufgabe 1 (Lücke füllen)',
      prompt: 'Ein Paket wiegt 2.5 kg (gespeichert in der Konstante #PAKET_GEWICHT). Wandle #anzahl (Int) in Real um und berechne #gesamtKg.',
      vars: [
        { section: 'Input', name: 'anzahl', type: 'Int', startValue: 3, ui: 'number' },
        { section: 'Constant', name: 'PAKET_GEWICHT', type: 'Real', startValue: 2.5 },
        { section: 'Output', name: 'gesamtKg', type: 'Real', ui: 'display' }
      ],
      starterCode: `#gesamtKg := ___(#anzahl) * #PAKET_GEWICHT;`,
      hint1: 'Du willst von Int nach Real umwandeln.',
      hint2: 'Der Funktionsname heißt INT_TO_REAL.',
      solution: `// Int in Real umwandeln und mit der Konstante #PAKET_GEWICHT multiplizieren\n#gesamtKg := INT_TO_REAL(#anzahl) * #PAKET_GEWICHT;`,
      praise: 'Richtig! Mit INT_TO_REAL und der Konstante #PAKET_GEWICHT rechnest du exakt und ohne magische Zahlen.',
      tests: [
        { desc: '3 Pakete → 7.5 kg', steps: [{ inputs: { anzahl: 3 }, cycles: 1, expect: { gesamtKg: 7.5 } }] },
        { desc: '4 Pakete → 10 kg', steps: [{ inputs: { anzahl: 4 }, cycles: 1, expect: { gesamtKg: 10 } }] }
      ]
    },
    {
      id: '3-2',
      level: 'Aufgabe 2 (Code ergänzen)',
      prompt: 'Berechne aus #temperaturReal (Real) den gerundeten Ganzzahl-Wert für #anzeigeInt (Int).',
      vars: [
        { section: 'Input', name: 'temperaturReal', type: 'Real', startValue: 23.6, ui: 'number' },
        { section: 'Output', name: 'anzeigeInt', type: 'Int', ui: 'display' }
      ],
      starterCode: `// Runde die Kommazahl auf eine ganze Zahl\n#anzeigeInt := `,
      hint1: 'Die Umwandlung von Real nach Int heißt REAL_TO_INT(...).',
      hint2: 'Schreibe: #anzeigeInt := REAL_TO_INT(#temperaturReal);',
      solution: `// Kommazahl auf ganze Zahl runden\n#anzeigeInt := REAL_TO_INT(#temperaturReal);`,
      praise: 'Perfekt! REAL_TO_INT rundet auf die nächste ganze Zahl – genau bei ,5 wie im TIA Portal zur geraden Zahl (2.5 → 2, 3.5 → 4).',
      tests: [
        { desc: '23.6 → 24', steps: [{ inputs: { temperaturReal: 23.6 }, cycles: 1, expect: { anzeigeInt: 24 } }] },
        { desc: '18.2 → 18', steps: [{ inputs: { temperaturReal: 18.2 }, cycles: 1, expect: { anzeigeInt: 18 } }] }
      ]
    },
    {
      id: '3-3',
      level: 'Aufgabe 3 (Selbst schreiben)',
      prompt: 'Rechne eine Zeit in Sekunden (#sekunden, Int) mit der Konstante #SEK_PRO_MIN (60.0) in Minuten als Kommazahl (#minuten, Real) um. Beispiel: 90 Sekunden = 1.5 Minuten.',
      vars: [
        { section: 'Input', name: 'sekunden', type: 'Int', startValue: 90, ui: 'number' },
        { section: 'Constant', name: 'SEK_PRO_MIN', type: 'Real', startValue: 60.0 },
        { section: 'Output', name: 'minuten', type: 'Real', ui: 'display' }
      ],
      starterCode: ``,
      hint1: 'Wandle #sekunden mit INT_TO_REAL um und teile dann durch #SEK_PRO_MIN.',
      hint2: '#minuten := INT_TO_REAL(#sekunden) / #SEK_PRO_MIN;',
      solution: `// Sekunden in Real umwandeln und durch Konstante #SEK_PRO_MIN teilen\n#minuten := INT_TO_REAL(#sekunden) / #SEK_PRO_MIN;`,
      praise: 'Klasse! Ohne INT_TO_REAL hätte die SPS bei 90 / 60 einfach die Nachkommastelle abgeschnitten.',
      tests: [
        { desc: '90 s → 1.5 min', steps: [{ inputs: { sekunden: 90 }, cycles: 1, expect: { minuten: 1.5 } }] },
        { desc: '30 s → 0.5 min', steps: [{ inputs: { sekunden: 30 }, cycles: 1, expect: { minuten: 0.5 } }] }
      ]
    }
  ]
};