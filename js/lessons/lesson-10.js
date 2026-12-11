export const lesson10 = {
  id: 10,
  title: 'Schleifen, Arrays & Endlosschleifen-Schutz',
  shortDesc: 'Viele Werte im Array speichern, mit FOR durchlaufen und CPU-STOP vermeiden.',
  theoryHtml: `
    <p>Ein <strong>Array</strong> ist wie eine nummerierte Schubladenleiste unter einem einzigen Namen, z. B. <code>#statMesswerte[0]</code> bis <code>#statMesswerte[4]</code>.</p>
    <p>Mit einer <strong>FOR-Schleife</strong> gehst du alle Schubladen in wenigen Zeilen durch:</p>
    <div class="code-sample">#tempSumme := 0;
FOR #tempI := 0 TO 4 DO
  #tempSumme := #tempSumme + #statMesswerte[#tempI];
END_FOR;</div>
    <p><strong>Achtung Endlosschleife (<code>WHILE</code> / <code>REPEAT</code>):</strong> Eine SPS wartet nicht in einer Schleife auf einen Taster! Läuft eine Schleife zu lange, überschreitet sie die <strong>Zykluszeit</strong> und die CPU geht sofort in <strong>STOP</strong>. Unsere Simulation bricht nach 10.000 Durchläufen ab und warnt dich.</p>
  `,
  tasks: [
    {
      id: '10-1',
      level: 'Aufgabe 1 (Lücke füllen – Array mit FOR füllen)',
      prompt: 'Schreibe in alle 4 Plätze des Arrays #statPuffer[0..3] den aktuellen Eingangswert #vorgabe. Ergänze Startwert, Endwert und Index.',
      vars: [
        { section: 'Input', name: 'vorgabe', type: 'Int', startValue: 42, ui: 'number' },
        { section: 'Static', name: 'statPuffer', type: 'Array[0..3] of Int' },
        { section: 'Temp', name: 'tempI', type: 'Int' },
        { section: 'Output', name: 'letzterWert', type: 'Int', ui: 'display' }
      ],
      starterCode: `FOR #tempI := ___ TO ___ DO\n  #statPuffer[#___] := #vorgabe;\nEND_FOR;\n#letzterWert := #statPuffer[3];`,
      hint1: 'Das Array geht von 0 bis 3. Als Index in den eckigen Klammern nutzt du #tempI.',
      hint2: 'FOR #tempI := 0 TO 3 DO\n  #statPuffer[#tempI] := #vorgabe;\nEND_FOR;',
      solution: `// Alle 4 Array-Felder in einer Schleife beschreiben\nFOR #tempI := 0 TO 3 DO\n  #statPuffer[#tempI] := #vorgabe;\nEND_FOR;\n#letzterWert := #statPuffer[3];`,
      praise: 'Super! Mit FOR und Arrays sparst du dir hunderte einzelne Zuweisungen bei Rezepturen oder Messreihen.',
      tests: [
        { desc: 'Vorgabe 42 → letzterWert = 42', steps: [{ inputs: { vorgabe: 42 }, cycles: 1, expect: { letzterWert: 42 } }] },
        { desc: 'Vorgabe 99 → letzterWert = 99', steps: [{ inputs: { vorgabe: 99 }, cycles: 1, expect: { letzterWert: 99 } }] }
      ]
    },
    {
      id: '10-2',
      level: 'Aufgabe 2 (Code ergänzen – Array aufsummieren)',
      prompt: 'Im Array #statSchichten[1..3] stehen die Stückzahlen von 3 Schichten (10, 20, 30). Addiere alle 3 Werte in #tempSumme zusammen und gib das Ergebnis auf #gesamtStueck aus.',
      vars: [
        { section: 'Input', name: 'schicht1', type: 'Int', startValue: 10, ui: 'number' },
        { section: 'Input', name: 'schicht2', type: 'Int', startValue: 20, ui: 'number' },
        { section: 'Input', name: 'schicht3', type: 'Int', startValue: 30, ui: 'number' },
        { section: 'Static', name: 'statSchichten', type: 'Array[1..3] of Int' },
        { section: 'Temp', name: 'tempI', type: 'Int' },
        { section: 'Temp', name: 'tempSumme', type: 'Int' },
        { section: 'Output', name: 'gesamtStueck', type: 'Int', ui: 'counter' }
      ],
      starterCode: `#statSchichten[1] := #schicht1;\n#statSchichten[2] := #schicht2;\n#statSchichten[3] := #schicht3;\n\n// Summiere #statSchichten[1..3] mit einer FOR-Schleife in #tempSumme:\n\n#gesamtStueck := #tempSumme;`,
      hint1: 'Laufe mit FOR #tempI := 1 TO 3 DO und addiere jeweils #tempSumme := #tempSumme + #statSchichten[#tempI];',
      hint2: '#tempSumme := 0;\nFOR #tempI := 1 TO 3 DO\n  #tempSumme := #tempSumme + #statSchichten[#tempI];\nEND_FOR;',
      solution: `#statSchichten[1] := #schicht1;\n#statSchichten[2] := #schicht2;\n#statSchichten[3] := #schicht3;\n\n// Summe über alle 3 Schichten bilden (Temp-Variable zuerst auf 0 setzen!)\n#tempSumme := 0;\nFOR #tempI := 1 TO 3 DO\n  #tempSumme := #tempSumme + #statSchichten[#tempI];\nEND_FOR;\n#gesamtStueck := #tempSumme;`,
      praise: 'Sehr gut! Da #tempSumme eine Temp-Variable ist, startet sie in jedem Zyklus sauber bei 0.',
      tests: [
        { desc: '10 + 20 + 30 = 60', steps: [{ inputs: { schicht1: 10, schicht2: 20, schicht3: 30 }, cycles: 1, expect: { gesamtStueck: 60 } }] },
        { desc: '5 + 15 + 25 = 45', steps: [{ inputs: { schicht1: 5, schicht2: 15, schicht3: 25 }, cycles: 1, expect: { gesamtStueck: 45 } }] }
      ]
    },
    {
      id: '10-3',
      level: 'Aufgabe 3 (Fehler finden – Endlosschleife reparieren)',
      prompt: 'Achtung: Der folgende WHILE-Code hat eine Endlosschleife und würde die SPS in STOP schicken, weil #tempZaehler nie hochgezählt wird! Repariere den Code so, dass #ergebnis am Ende 5 ist.',
      vars: [
        { section: 'Temp', name: 'tempZaehler', type: 'Int' },
        { section: 'Output', name: 'ergebnis', type: 'Int', ui: 'display' }
      ],
      starterCode: `#tempZaehler := 0;\nWHILE #tempZaehler < 5 DO\n  // Hier fehlt das Hochzählen von #tempZaehler!\nEND_WHILE;\n#ergebnis := #tempZaehler;`,
      hint1: 'Innerhalb der WHILE-Schleife muss #tempZaehler bei jedem Durchlauf um 1 erhöht werden.',
      hint2: 'Füge in der Schleife ein: #tempZaehler := #tempZaehler + 1;',
      solution: `#tempZaehler := 0;\nWHILE #tempZaehler < 5 DO\n  // Zähler erhöhen, damit die Bedingung irgendwann FALSE wird\n  #tempZaehler := #tempZaehler + 1;\nEND_WHILE;\n#ergebnis := #tempZaehler;`,
      praise: 'Gerettet! Keine CPU-STOP-Meldung mehr – du weißt jetzt, worauf man bei Schleifen in einer SPS achten muss.',
      tests: [
        { desc: 'Schleife endet sauber bei 5', steps: [{ inputs: {}, cycles: 1, expect: { ergebnis: 5 } }] }
      ]
    }
  ]
};