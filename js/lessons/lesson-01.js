import { renderKopSvg } from './kop-svg.js';

export const lesson01 = {
  id: 1,
  title: 'Was ist SCL? Die 4 Grundregeln',
  shortDesc: 'Zuweisung (:=), Semikolon (;), Raute (#) und Kommentare (//).',
  theoryHtml: `
    <p>In <strong>KOP</strong> verbindest du Kontakte und Spulen mit Linien. In <strong>SCL</strong> schreibst du dieselbe Logik einfach als kurze Sätze auf.</p>
    <ul>
      <li><strong>:=</strong> bedeutet „bekommt den Wert von“ (wie eine Spule am Ende eines Netzwerks).</li>
      <li><strong>;</strong> steht am Ende jeder Anweisung (wie ein Punkt am Satzende).</li>
      <li><strong>#</strong> steht vor jeder lokalen Variable aus deiner Bausteinschnittstelle (Input, Output, Static, Temp).</li>
      <li><strong>//</strong> beginnt einen Kommentar – das ist eine Notiz für Menschen, die SPS ignoriert sie.</li>
    </ul>
    <div class="msg-box msg-warn"><strong>Merke:</strong> Links von <code>:=</code> steht das <strong>Ziel</strong> (die „Spule“), rechts die <strong>Quelle</strong> (die „Kontakte“). <code>#lampe := #taster;</code> ist richtig – <code>#taster := #lampe;</code> würde den Taster überschreiben.</div>
    <div class="kop-box">
      <strong>So sieht es in KOP / FUP aus:</strong>
      ${renderKopSvg('simple', { in1: '#taster', out: '#lampe' })}
    </div>
    <strong>So schreibt man es in SCL:</strong>
    <div class="code-sample">// Lampe leuchtet, wenn der Taster gedrückt ist
#lampe := #taster;</div>
  `,
  tasks: [
    {
      id: '1-1',
      level: 'Aufgabe 1 (Lücke füllen)',
      prompt: 'Ergänze das fehlende Zuweisungszeichen und das Semikolon, damit die Lampe leuchtet, wenn der Taster gedrückt wird.',
      vars: [
        { section: 'Input', name: 'taster', type: 'Bool', ui: 'button' },
        { section: 'Output', name: 'lampe', type: 'Bool', ui: 'lamp-green' }
      ],
      starterCode: `// Ergänze := und das Semikolon am Ende\n#lampe ___ #taster`,
      hint1: 'Zwischen #lampe und #taster gehört das Zuweisungszeichen aus Doppelpunkt und Gleichheitszeichen.',
      hint2: 'Schreibe genau: #lampe := #taster;',
      solution: `// Der Ausgang #lampe übernimmt den Zustand von #taster\n#lampe := #taster;`,
      praise: 'Klasse! Du hast deine erste SCL-Zuweisung geschrieben. Merke dir: := weist zu, ; beendet die Zeile.',
      tests: [
        { desc: 'Taster nicht gedrückt → Lampe bleibt aus', steps: [{ inputs: { taster: false }, cycles: 1, expect: { lampe: false } }] },
        { desc: 'Taster gedrückt → Lampe leuchtet', steps: [{ inputs: { taster: true }, cycles: 1, expect: { lampe: true } }] }
      ]
    },
    {
      id: '1-2',
      level: 'Aufgabe 2 (Code ergänzen)',
      prompt: 'Die grüne Lampe wird schon geschaltet. Ergänze eine zweite Zeile, damit auch der Motor (#motor) mit dem Schalter (#hauptschalter) eingeschaltet wird.',
      vars: [
        { section: 'Input', name: 'hauptschalter', type: 'Bool', ui: 'switch' },
        { section: 'Output', name: 'lampeGruen', type: 'Bool', ui: 'lamp-green' },
        { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' }
      ],
      starterCode: `// Grüne Betriebslampe\n#lampeGruen := #hauptschalter;\n\n// Jetzt noch den Motor ergänzen:\n`,
      hint1: 'Die neue Zeile sieht genauso aus wie die Zeile darüber – nur mit #motor links vom :=.',
      hint2: 'Schreibe: #motor := #hauptschalter;',
      solution: `// Grüne Betriebslampe einschalten\n#lampeGruen := #hauptschalter;\n// Motor ebenfalls über den Hauptschalter steuern\n#motor := #hauptschalter;`,
      praise: 'Sehr gut! Die SPS arbeitet deine Zeilen wie Netzwerke einfach von oben nach unten ab.',
      tests: [
        { desc: 'Hauptschalter AUS → Lampe & Motor AUS', steps: [{ inputs: { hauptschalter: false }, cycles: 1, expect: { lampeGruen: false, motor: false } }] },
        { desc: 'Hauptschalter EIN → Lampe & Motor EIN', steps: [{ inputs: { hauptschalter: true }, cycles: 1, expect: { lampeGruen: true, motor: true } }] }
      ]
    },
    {
      id: '1-3',
      level: 'Aufgabe 3 (Selbst schreiben)',
      prompt: 'Schreibe selbst: Der Taster #tasterHupe soll #hupe steuern, und der Schalter #schalterLicht soll #licht steuern. Füge mindestens einen Kommentar mit // hinzu.',
      vars: [
        { section: 'Input', name: 'tasterHupe', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'schalterLicht', type: 'Bool', ui: 'switch' },
        { section: 'Output', name: 'hupe', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'licht', type: 'Bool', ui: 'lamp-green' }
      ],
      starterCode: ``,
      hint1: 'Du brauchst zwei Zuweisungen mit := und ; sowie eine Kommentarzeile mit //.',
      hint2: 'Zeile 1: // Steuerung Hupe und Licht | Zeile 2: #hupe := #tasterHupe; | Zeile 3: #licht := #schalterLicht;',
      solution: `// Hupe über Taster ansteuern\n#hupe := #tasterHupe;\n// Licht über Schalter ansteuern\n#licht := #schalterLicht;`,
      praise: 'Stark! Du beherrschst jetzt die 4 wichtigsten Grundregeln von SCL: #, :=, ; und //.',
      tests: [
        { desc: 'Alles AUS', steps: [{ inputs: { tasterHupe: false, schalterLicht: false }, cycles: 1, expect: { hupe: false, licht: false } }] },
        { desc: 'Nur Hupe drücken', steps: [{ inputs: { tasterHupe: true, schalterLicht: false }, cycles: 1, expect: { hupe: true, licht: false } }] },
        { desc: 'Nur Licht an', steps: [{ inputs: { tasterHupe: false, schalterLicht: true }, cycles: 1, expect: { hupe: false, licht: true } }] }
      ]
    }
  ]
};