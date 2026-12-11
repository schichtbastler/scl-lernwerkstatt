export const lesson07 = {
  id: 7,
  title: 'CASE – Die übersichtliche Mehrfachauswahl',
  shortDesc: 'Betriebsarten und Wertebereiche sauber schalten mit Einzelwerten, Listen und Bereichen.',
  theoryHtml: `
    <p>Wenn eine ganze Zahl (<code>Int</code>) viele verschiedene Zustände haben kann (z. B. Betriebsart 0, 1, 2, 3), wird eine lange <code>IF / ELSIF</code>-Kette unübersichtlich. Dafür gibt es <code>CASE ... OF</code>:</p>
    <div class="code-sample">CASE #betriebsart OF
  0:
    #drehzahl := 0;
  1, 2:              // Liste: gilt für 1 ODER 2
    #drehzahl := 500;
  10..19:            // Bereich: gilt von 10 bis 19
    #drehzahl := 1500;
ELSE                 // Styleguide: immer ein ELSE einbauen!
  #drehzahl := 0;
END_CASE;</div>
    <p><strong>Merke:</strong> Ein <code>CASE</code> funktioniert nur mit ganzen Zahlen (<code>Int</code>/<code>DInt</code>). Baue nach Siemens-Styleguide immer einen <code>ELSE</code>-Zweig für unerwartete Werte ein.</p>
  `,
  tasks: [
    {
      id: '7-1',
      level: 'Aufgabe 1 (Lücke füllen – Stufenschalter)',
      prompt: 'Ein Lüfter-Stufenschalter (#stufe) liefert 0, 1 oder 2. Ergänze die fehlenden Wörter OF und ELSE sowie den Fall 2 (Drehzahl 100).',
      vars: [
        { section: 'Input', name: 'stufe', type: 'Int', startValue: 0, ui: 'slider', min: 0, max: 3 },
        { section: 'Constant', name: 'STUFE_1', type: 'Int', startValue: 50 },
        { section: 'Constant', name: 'STUFE_2', type: 'Int', startValue: 100 },
        { section: 'Temp', name: 'tempDrehzahl', type: 'Int' },
        { section: 'Output', name: 'drehzahl', type: 'Int', ui: 'display' }
      ],
      starterCode: `CASE #stufe ___\n  0:\n    #tempDrehzahl := 0;\n  1:\n    #tempDrehzahl := #STUFE_1;\n  2:\n    #tempDrehzahl := ___;\n___\n  #tempDrehzahl := 0;\nEND_CASE;\n#drehzahl := #tempDrehzahl;`,
      hint1: 'Nach CASE #stufe steht OF. Für Stufe 2 nutze #STUFE_2, und für alle anderen Werte ELSE.',
      hint2: 'Zeile 1: OF | Zeile 7: #STUFE_2 | Zeile 8: ELSE',
      solution: `CASE #stufe OF\n  0:\n    #tempDrehzahl := 0;\n  1:\n    #tempDrehzahl := #STUFE_1;\n  2:\n    #tempDrehzahl := #STUFE_2;\nELSE\n  #tempDrehzahl := 0;\nEND_CASE;\n#drehzahl := #tempDrehzahl;`,
      praise: 'Sauber! Das CASE liest sich wie eine übersichtliche Tabelle.',
      tests: [
        { desc: 'Stufe 0 → 0', steps: [{ inputs: { stufe: 0 }, cycles: 1, expect: { drehzahl: 0 } }] },
        { desc: 'Stufe 1 → 50', steps: [{ inputs: { stufe: 1 }, cycles: 1, expect: { drehzahl: 50 } }] },
        { desc: 'Stufe 2 → 100', steps: [{ inputs: { stufe: 2 }, cycles: 1, expect: { drehzahl: 100 } }] },
        { desc: 'Stufe 3 (ungültig) → 0 über ELSE', steps: [{ inputs: { stufe: 3 }, cycles: 1, expect: { drehzahl: 0 } }] }
      ]
    },
    {
      id: '7-2',
      level: 'Aufgabe 2 (Code ergänzen – Fehlercodes mit Listen & Bereichen)',
      prompt: 'Werte #fehlerCode aus: Bei 0 leuchtet #lampeGruen. Bei 1 oder 2 (Liste 1, 2:) leuchtet #lampeGelb. Bei 10 bis 19 (Bereich 10..19:) und im ELSE-Fall leuchtet #lampeRot.',
      vars: [
        { section: 'Input', name: 'fehlerCode', type: 'Int', startValue: 0, ui: 'number' },
        { section: 'Temp', name: 'tempGruen', type: 'Bool' },
        { section: 'Temp', name: 'tempGelb', type: 'Bool' },
        { section: 'Temp', name: 'tempRot', type: 'Bool' },
        { section: 'Output', name: 'lampeGruen', type: 'Bool', ui: 'lamp-green' },
        { section: 'Output', name: 'lampeGelb', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'lampeRot', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: `CASE #fehlerCode OF\n  0:\n    #tempGruen := TRUE;\n  // Ergänze Liste 1, 2 und Bereich 10..19\n\nELSE\n  #tempRot := TRUE;\nEND_CASE;\n#lampeGruen := #tempGruen;\n#lampeGelb := #tempGelb;\n#lampeRot := #tempRot;`,
      hint1: 'Schreibe "1, 2:" für die gelbe Lampe und "10..19:" für die rote Lampe.',
      hint2: '1, 2:\n  #tempGelb := TRUE;\n10..19:\n  #tempRot := TRUE;',
      solution: `CASE #fehlerCode OF\n  0:\n    #tempGruen := TRUE;\n  1, 2:\n    #tempGelb := TRUE;\n  10..19:\n    #tempRot := TRUE;\nELSE\n  #tempRot := TRUE;\nEND_CASE;\n#lampeGruen := #tempGruen;\n#lampeGelb := #tempGelb;\n#lampeRot := #tempRot;`,
      praise: 'Top! Listen (1, 2:) und Bereiche (10..19:) sparen dir viele einzelne Zweige.',
      tests: [
        { desc: 'Code 0 → Grün', steps: [{ inputs: { fehlerCode: 0 }, cycles: 1, expect: { lampeGruen: true, lampeGelb: false, lampeRot: false } }] },
        { desc: 'Code 2 → Gelb', steps: [{ inputs: { fehlerCode: 2 }, cycles: 1, expect: { lampeGruen: false, lampeGelb: true, lampeRot: false } }] },
        { desc: 'Code 15 → Rot', steps: [{ inputs: { fehlerCode: 15 }, cycles: 1, expect: { lampeGruen: false, lampeGelb: false, lampeRot: true } }] }
      ]
    },
    {
      id: '7-3',
      level: 'Aufgabe 3 (Selbst schreiben – Sortierweiche)',
      prompt: 'Ein Scanner meldet die Produktnummer #produktId. Bei 1 soll #bandLinks laufen, bei 2 oder 3 soll #bandRechts laufen. Bei allen anderen Nummern (ELSE) bleiben beide Bänder aus und #fehlerLampe leuchtet.',
      vars: [
        { section: 'Input', name: 'produktId', type: 'Int', startValue: 1, ui: 'number' },
        { section: 'Temp', name: 'tempLinks', type: 'Bool' },
        { section: 'Temp', name: 'tempRechts', type: 'Bool' },
        { section: 'Temp', name: 'tempFehler', type: 'Bool' },
        { section: 'Output', name: 'bandLinks', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'bandRechts', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'fehlerLampe', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: ``,
      hint1: 'Nutze CASE #produktId OF mit den Zweigen 1:, 2, 3: und ELSE.',
      hint2: 'CASE #produktId OF\n  1: #tempLinks := TRUE;\n  2, 3: #tempRechts := TRUE;\nELSE\n  #tempFehler := TRUE;\nEND_CASE;\n#bandLinks := #tempLinks;\n#bandRechts := #tempRechts;\n#fehlerLampe := #tempFehler;',
      solution: `CASE #produktId OF\n  1:\n    #tempLinks := TRUE;\n  2, 3:\n    #tempRechts := TRUE;\nELSE\n  #tempFehler := TRUE;\nEND_CASE;\n#bandLinks := #tempLinks;\n#bandRechts := #tempRechts;\n#fehlerLampe := #tempFehler;`,
      praise: 'Stark! Du steuerst jetzt schon komplette Sortierweichen mit CASE – das ist die Basis für Schrittketten in Lektion 11.',
      tests: [
        { desc: 'ID 1 → Band Links', steps: [{ inputs: { produktId: 1 }, cycles: 1, expect: { bandLinks: true, bandRechts: false, fehlerLampe: false } }] },
        { desc: 'ID 3 → Band Rechts', steps: [{ inputs: { produktId: 3 }, cycles: 1, expect: { bandLinks: false, bandRechts: true, fehlerLampe: false } }] },
        { desc: 'ID 9 → Fehlerlampe', steps: [{ inputs: { produktId: 9 }, cycles: 1, expect: { bandLinks: false, bandRechts: false, fehlerLampe: true } }] }
      ]
    }
  ]
};
