export const lesson17 = {
  id: 17,
  title: 'Praxisprojekte aus dem Unterricht (Ampel + Assembler)',
  shortDesc: 'Komplette Schrittketten wie in S7-Graph: Fußgängerampel und Factory-I/O-Assembler.',
  theoryHtml: `
    <p>In dieser Lektion setzt du zwei komplette Anlagen aus dem Unterricht in sauberem SCL um: eine <strong>Fußgängerampel</strong> und den <strong>Assembler</strong> aus Factory I/O.</p>

    <h3>S7-Graph ↔ SCL auf einen Blick</h3>
    <p>Wenn du S7-Graph kennst, erkennst du die Struktur in SCL sofort wieder:</p>
    <table>
      <thead>
        <tr><th>S7-Graph</th><th>SCL</th><th>Beispiel</th></tr>
      </thead>
      <tbody>
        <tr><td><strong>Schritt</strong></td><td><code>CASE</code>-Zweig</td><td><code>10:</code></td></tr>
        <tr><td><strong>Transition</strong></td><td><code>IF</code> im Schritt</td><td><code>IF #instZeitRot.Q THEN #statStep := 20; END_IF;</code></td></tr>
        <tr><td><strong>Aktion</strong></td><td>Ausgangszuweisung <em>nach</em> dem <code>CASE</code></td><td><code>#h0AutoRot := (#statStep = 10) OR (#statStep = 20);</code></td></tr>
      </tbody>
    </table>

    <h3>Wichtige Praxis-Regeln</h3>
    <ul>
      <li><strong>Öffner (NC) sind drahtbruchsicher:</strong> Im Ruhezustand liefern <code>#s0Aus</code>, <code>#s2Stop</code> und <code>#s0NotAus</code> immer <code>TRUE</code>. Gedrückt oder bei Drahtbruch werden sie <code>FALSE</code> → Abfrage immer mit <code>IF NOT #s0Aus THEN ...</code> (siehe auch <strong>Lektion 15</strong>).</li>
      <li><strong>Deutsche Ampelphasen:</strong> Vor <em>GRÜN</em> schaltet die Autoampel immer kurz auf <strong>ROT + GELB</strong>.</li>
      <li><strong>„Bewegungs“-Sensoren (Factory I/O „Moving X/Z“):</strong> Der Sensor ist <code>TRUE</code>, solange die Achse fährt. Direkt nach dem Einschalten des Zylinders ist er aber noch <code>FALSE</code>! Deshalb lautet die Transition immer: <strong>Mindestzeit abgelaufen (<code>TON</code>) UND <code>NOT</code> Bewegung</strong>. Sonst springt die Schrittkette sofort weiter.</li>
      <li><strong>Timer &amp; Flanken immer bedingungslos aufrufen:</strong> Alle <code>TON</code>- und <code>R_TRIG</code>-Instanzen stehen außerhalb von <code>IF</code> und <code>CASE</code>, und jeder Ausgang wird gesammelt einmal <em>nach</em> dem <code>CASE</code> zugewiesen.</li>
    </ul>

    <div class="msg-box msg-warn">
      <strong>Hinweis zum Assembler:</strong> Die Aufgaben 17.3 bis 17.5 bilden eine <em>vereinfachte Lernversion</em>. Prüfe vor dem Einsatz an der echten Factory-I/O-Szene immer den genauen Ablauf und die Sensorbedeutungen deiner Szene.
    </div>

    <h3>Zuordnungstabelle Assembler (App ↔ TIA Portal)</h3>
    <p>Im TIA Portal stehen Namen mit Klammern oder Bindestrich in Anführungszeichen, z. B. <code>"S0_Not_Aus(NC)"</code>. Übertragung wie in <strong>Lektion 16</strong>: als <code>.scl</code> exportieren, FB im <strong>OB1</strong> aufrufen und Ein-/Ausgänge mit diesen PLC-Variablen verschalten.</p>
    <table>
      <thead>
        <tr><th>App-Name</th><th>TIA-Variable</th><th>Adresse</th></tr>
      </thead>
      <tbody>
        <tr><td><code>#s0NotAus</code></td><td><code>"S0_Not_Aus(NC)"</code></td><td><code>%E0.0</code></td></tr>
        <tr><td><code>#s1Start</code></td><td><code>"S1_Start(NO)"</code></td><td><code>%E0.1</code></td></tr>
        <tr><td><code>#s2Stop</code></td><td><code>"S2_Stop(NC)"</code></td><td><code>%E0.2</code></td></tr>
        <tr><td><code>#s4Hand</code> / <code>#s4Auto</code></td><td><code>"S4_Hand(0)"</code> / <code>"S4_Auto(1)"</code></td><td><code>%E0.4</code> / <code>%E0.5</code></td></tr>
        <tr><td><code>#b0UnterteilPlatziert</code></td><td><code>"B0_Lichttaster_Unterteil_platziert"</code></td><td><code>%E0.6</code></td></tr>
        <tr><td><code>#b1OberteilPlatziert</code></td><td><code>"B1_Lichttaster_Oberteil_platziert"</code></td><td><code>%E0.7</code></td></tr>
        <tr><td><code>#b2FertigesTeil</code></td><td><code>"B2_Lichttaster_fertiges_Teil"</code></td><td><code>%E1.0</code></td></tr>
        <tr><td><code>#b3BewegungX</code> / <code>#b4BewegungZ</code></td><td><code>"B3_Bewegung_X-Achse(Vor/Zurück)"</code> / <code>"B4_Bewegung_Z-Achse(Hoch/Runter)"</code></td><td><code>%E1.1</code> / <code>%E1.2</code></td></tr>
        <tr><td><code>#b5TeilErkannt</code></td><td><code>"B5_Teil_erkannt"</code></td><td><code>%E1.3</code></td></tr>
        <tr><td><code>#b6UnterteilEingespannt</code></td><td><code>"B6_Unterteil_eingespannt"</code></td><td><code>%E1.4</code></td></tr>
        <tr><td><code>#b7OberteilEingespannt</code></td><td><code>"B7_Oberteil_eingespannt"</code></td><td><code>%E1.5</code></td></tr>
        <tr><td><code>#q0BandUnterteil</code></td><td><code>"Q0_Band_Unterteil"</code></td><td><code>%A0.0</code></td></tr>
        <tr><td><code>#q1BandOberteil</code></td><td><code>"Q1_Band_Oberteil"</code></td><td><code>%A0.1</code></td></tr>
        <tr><td><code>#q2ZylinderZ</code> / <code>#q3ZylinderX</code></td><td><code>"Q2_Zylinder_Z-Achse(Hoch/Runter)"</code> / <code>"Q3_Zylinder_X-Achse(Vor/Zurück)"</code></td><td><code>%A0.2</code> / <code>%A0.3</code></td></tr>
        <tr><td><code>#q4Sauger</code></td><td><code>"Q4_Sauger"</code></td><td><code>%A0.4</code></td></tr>
        <tr><td><code>#q5KlammerUnterteil</code> / <code>#q6KlammerOberteil</code></td><td><code>"Q5_Klammer_Unterteil"</code> / <code>"Q6_Klammer_Oberteil"</code></td><td><code>%A0.5</code> / <code>%A0.6</code></td></tr>
        <tr><td><code>#p1Start</code> / <code>#p2Stop</code></td><td><code>"P1_Start"</code> / <code>"P2_Stop"</code></td><td><code>%A1.1</code> / <code>%A1.2</code></td></tr>
        <tr><td><code>#p4Teile</code> (Int)</td><td><code>"P4_Teile"</code></td><td><code>%AW30</code></td></tr>
      </tbody>
    </table>
    <p><small>Hinweis: Weitere Signale der Szene wie <code>Q7</code>/<code>Q8</code> (Klammer heben), <code>B8</code>/<code>B9</code>, <code>S3</code> und <code>Bedienung_Neues_…</code> werden in dieser vereinfachten Lernversion nicht verwendet.</small></p>
  `,
  tasks: [
    {
      id: '17-1',
      level: 'Aufgabe 1 (Ampel – Grundablauf)',
      prompt: 'Programmiere den Grundablauf der Ampel mit CASE #statStep: Schritt 0 = alles aus. Bei #s3Start → Schritt 10 „alle ROT“ (2 s mit #instZeitRot) → Schritt 20 „Auto ROT+GELB“ (1 s mit #instZeitRotGelb) → Schritt 30 „Auto GRÜN“ (bleibt). Fußgänger haben in 10, 20 und 30 ROT. Ist der Öffner #s0Aus = FALSE, springt die Kette vor dem CASE sofort auf Schritt 0. Weise alle Ausgänge gesammelt nach dem CASE zu.',
      vars: [
        { section: 'Input', name: 's3Start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 's0Aus', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Static', name: 'statStep', type: 'Int' },
        { section: 'Static', name: 'instZeitRot', type: 'TON' },
        { section: 'Static', name: 'instZeitRotGelb', type: 'TON' },
        { section: 'Output', name: 'h0AutoRot', type: 'Bool', ui: 'lamp-red' },
        { section: 'Output', name: 'h1AutoGelb', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'h2AutoGruen', type: 'Bool', ui: 'lamp-green' },
        { section: 'Output', name: 'h3FussRot', type: 'Bool', ui: 'lamp-red' },
        { section: 'Output', name: 'h4FussGruen', type: 'Bool', ui: 'lamp-green' }
      ],
      starterCode: `// Timer bedingungslos vor dem CASE aufrufen\n#instZeitRot(IN := #statStep = 10, PT := T#2s);\n// TODO: #instZeitRotGelb (1 s) für Schritt 20 aufrufen\n\n// TODO: Öffner #s0Aus vor dem CASE auswerten (IF NOT #s0Aus THEN ...)\n\nCASE #statStep OF\n  0: // Aus\n    IF #s3Start AND #s0Aus THEN\n      #statStep := 10;\n    END_IF;\n  10: // Alle ROT (2 s)\n    IF #instZeitRot.Q THEN\n      #statStep := 20;\n    END_IF;\n  // TODO: Schritt 20 (Auto ROT+GELB -> 30) und Schritt 30 (Auto GRÜN)\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// TODO: Alle 5 Lampen gesammelt nach dem CASE zuweisen\n#h0AutoRot := #statStep = 10;\n`,
      hint1: 'Rufe #instZeitRotGelb(IN := #statStep = 20, PT := T#1s); vor dem CASE auf. Setze bei IF NOT #s0Aus THEN #statStep := 0; END_IF;. In Schritt 20 wechselst du bei #instZeitRotGelb.Q nach 30.',
      hint2: '#h0AutoRot := (#statStep = 10) OR (#statStep = 20);\n#h1AutoGelb := #statStep = 20;\n#h2AutoGruen := #statStep = 30;\n#h3FussRot := (#statStep = 10) OR (#statStep = 20) OR (#statStep = 30);\n#h4FussGruen := FALSE;',
      solution: `// Timer bedingungslos vor der Schrittkette aufrufen\n#instZeitRot(IN := #statStep = 10, PT := T#2s);\n#instZeitRotGelb(IN := #statStep = 20, PT := T#1s);\n\n// Aus-Taster (Öffner) setzt jederzeit auf Schritt 0\nIF NOT #s0Aus THEN\n  #statStep := 0;\nEND_IF;\n\nCASE #statStep OF\n  0: // Anlage aus\n    IF #s3Start AND #s0Aus THEN\n      #statStep := 10;\n    END_IF;\n  10: // Alle ROT (2 s)\n    IF #instZeitRot.Q THEN\n      #statStep := 20;\n    END_IF;\n  20: // Auto ROT+GELB (1 s)\n    IF #instZeitRotGelb.Q THEN\n      #statStep := 30;\n    END_IF;\n  30: // Auto GRÜN (bleibt)\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// Ausgänge gesammelt nach dem CASE zuweisen\n#h0AutoRot := (#statStep = 10) OR (#statStep = 20);\n#h1AutoGelb := #statStep = 20;\n#h2AutoGruen := #statStep = 30;\n#h3FussRot := (#statStep = 10) OR (#statStep = 20) OR (#statStep = 30);\n#h4FussGruen := FALSE;`,
      praise: 'Sauber! Die Ampel startet sauber über Alle-ROT und ROT+GELB auf Auto-GRÜN – und der Öffner schaltet jederzeit sicher ab.',
      tests: [
        {
          desc: 'Start-Ablauf: 0 (aus) → 10 (alle ROT, 2 s) → 20 (Auto ROT+GELB, 1 s) → 30 (Auto GRÜN)',
          steps: [
            { inputs: { s3Start: false, s0Aus: true }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: false, h1AutoGelb: false, h2AutoGruen: false, h3FussRot: false, h4FussGruen: false } },
            { inputs: { s3Start: true, s0Aus: true }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: false, h2AutoGruen: false, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true }, cycles: 19, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: false, h2AutoGruen: false, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: true, h2AutoGruen: false, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true }, cycles: 9, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: true, h2AutoGruen: false, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: false, h1AutoGelb: false, h2AutoGruen: true, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true }, cycles: 10, cycleMs: 100, expect: { h0AutoRot: false, h1AutoGelb: false, h2AutoGruen: true, h3FussRot: true, h4FussGruen: false } }
          ]
        },
        {
          desc: 'Stopp über Öffner s0Aus aus Schritt 30 und aus Schritt 20',
          steps: [
            { inputs: { s3Start: true, s0Aus: true }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: true } },
            { inputs: { s3Start: false, s0Aus: true }, cycles: 30, cycleMs: 100, expect: { h2AutoGruen: true, h3FussRot: true } },
            { inputs: { s3Start: false, s0Aus: false }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: false, h1AutoGelb: false, h2AutoGruen: false, h3FussRot: false, h4FussGruen: false } },
            { inputs: { s3Start: true, s0Aus: true }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: true } },
            { inputs: { s3Start: false, s0Aus: true }, cycles: 20, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: true } },
            { inputs: { s3Start: false, s0Aus: false }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: false, h1AutoGelb: false, h2AutoGruen: false, h3FussRot: false, h4FussGruen: false } }
          ]
        }
      ]
    },
    {
      id: '17-2',
      level: 'Aufgabe 2 (Ampel – Fußgänger-Anforderung)',
      prompt: 'Erweitere Aufgabe 17.1 um den Fußgänger-Taster #s1Anforderung (gespeichert in #statAnforderung, auch bei kurzem Druck). In Schritt 30 bei #statAnforderung → 40 Auto GELB (2 s) → 50 alle ROT (1 s) → 60 Fußgänger GRÜN, Auto ROT (5 s; #statAnforderung beim Eintritt in 60 löschen) → 70 alle ROT (2 s) → 80 Auto ROT+GELB (1 s) → 30. #s0Aus setzt jederzeit auf 0 und löscht #statAnforderung.',
      vars: [
        { section: 'Input', name: 's3Start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 's0Aus', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 's1Anforderung', type: 'Bool', ui: 'button' },
        { section: 'Static', name: 'statStep', type: 'Int' },
        { section: 'Static', name: 'statAnforderung', type: 'Bool' },
        { section: 'Static', name: 'instZeitRot', type: 'TON' },
        { section: 'Static', name: 'instZeitRotGelb', type: 'TON' },
        { section: 'Static', name: 'instZeitGelb', type: 'TON' },
        { section: 'Static', name: 'instZeitRotKurz', type: 'TON' },
        { section: 'Static', name: 'instZeitFussGruen', type: 'TON' },
        { section: 'Output', name: 'h0AutoRot', type: 'Bool', ui: 'lamp-red' },
        { section: 'Output', name: 'h1AutoGelb', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'h2AutoGruen', type: 'Bool', ui: 'lamp-green' },
        { section: 'Output', name: 'h3FussRot', type: 'Bool', ui: 'lamp-red' },
        { section: 'Output', name: 'h4FussGruen', type: 'Bool', ui: 'lamp-green' }
      ],
      starterCode: `// Timer bedingungslos vor der Schrittkette aufrufen\n// TODO: #instZeitRot auch für Schritt 70, #instZeitRotGelb auch für Schritt 80 nutzen\n// TODO: #instZeitGelb (40, 2 s), #instZeitRotKurz (50, 1 s), #instZeitFussGruen (60, 5 s) aufrufen\n#instZeitRot(IN := #statStep = 10, PT := T#2s);\n#instZeitRotGelb(IN := #statStep = 20, PT := T#1s);\n\n// Aus-Taster (Öffner) setzt jederzeit auf Schritt 0\n// TODO: #statAnforderung bei #s1Anforderung speichern und bei NOT #s0Aus löschen\nIF NOT #s0Aus THEN\n  #statStep := 0;\nEND_IF;\n\nCASE #statStep OF\n  0: // Anlage aus\n    IF #s3Start AND #s0Aus THEN\n      #statStep := 10;\n    END_IF;\n  10: // Alle ROT (2 s)\n    IF #instZeitRot.Q THEN\n      #statStep := 20;\n    END_IF;\n  20: // Auto ROT+GELB (1 s)\n    IF #instZeitRotGelb.Q THEN\n      #statStep := 30;\n    END_IF;\n  30: // Auto GRÜN – TODO: bei #statAnforderung nach 40 wechseln\n  // TODO: Schritte 40, 50 (beim Wechsel in 60 #statAnforderung löschen), 60, 70, 80 ergänzen\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// Ausgänge gesammelt nach dem CASE zuweisen (TODO: um Schritte 40–80 erweitern)\n#h0AutoRot := (#statStep = 10) OR (#statStep = 20);\n#h1AutoGelb := #statStep = 20;\n#h2AutoGruen := #statStep = 30;\n#h3FussRot := (#statStep = 10) OR (#statStep = 20) OR (#statStep = 30);\n#h4FussGruen := FALSE;`,
      hint1: 'Speichere die Anforderung vor dem CASE mit ELSIF #s1Anforderung AND (#statStep <> 0) AND (#statStep <> 60) THEN #statAnforderung := TRUE;. In Schritt 50 beim Übergang nach 60 setzt du #statAnforderung := FALSE;.',
      hint2: 'Schritte 10 & 70 (2 s) teilen sich #instZeitRot, Schritte 20 & 80 (1 s) teilen sich #instZeitRotGelb. #h4FussGruen := #statStep = 60; und #h3FussRot gilt für 10, 20, 30, 40, 50, 70, 80.',
      solution: `// Timer bedingungslos vor der Schrittkette aufrufen\n#instZeitRot(IN := (#statStep = 10) OR (#statStep = 70), PT := T#2s);\n#instZeitRotGelb(IN := (#statStep = 20) OR (#statStep = 80), PT := T#1s);\n#instZeitGelb(IN := #statStep = 40, PT := T#2s);\n#instZeitRotKurz(IN := #statStep = 50, PT := T#1s);\n#instZeitFussGruen(IN := #statStep = 60, PT := T#5s);\n\n// Aus-Taster (Öffner) und Speichern der Fußgänger-Anforderung\nIF NOT #s0Aus THEN\n  #statStep := 0;\n  #statAnforderung := FALSE;\nELSIF #s1Anforderung AND (#statStep <> 0) AND (#statStep <> 60) THEN\n  #statAnforderung := TRUE;\nEND_IF;\n\nCASE #statStep OF\n  0: // Anlage aus\n    IF #s3Start AND #s0Aus THEN\n      #statStep := 10;\n    END_IF;\n  10: // Alle ROT (2 s)\n    IF #instZeitRot.Q THEN\n      #statStep := 20;\n    END_IF;\n  20: // Auto ROT+GELB (1 s)\n    IF #instZeitRotGelb.Q THEN\n      #statStep := 30;\n    END_IF;\n  30: // Auto GRÜN (warten auf Fußgänger-Anforderung)\n    IF #statAnforderung THEN\n      #statStep := 40;\n    END_IF;\n  40: // Auto GELB (2 s)\n    IF #instZeitGelb.Q THEN\n      #statStep := 50;\n    END_IF;\n  50: // Alle ROT vor Fußgänger-Grün (1 s)\n    IF #instZeitRotKurz.Q THEN\n      #statAnforderung := FALSE;\n      #statStep := 60;\n    END_IF;\n  60: // Fußgänger GRÜN, Auto ROT (5 s)\n    IF #instZeitFussGruen.Q THEN\n      #statStep := 70;\n    END_IF;\n  70: // Alle ROT nach Fußgänger-Grün (2 s)\n    IF #instZeitRot.Q THEN\n      #statStep := 80;\n    END_IF;\n  80: // Auto ROT+GELB zurück auf Auto-Grün (1 s)\n    IF #instZeitRotGelb.Q THEN\n      #statStep := 30;\n    END_IF;\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// Ausgänge gesammelt nach dem CASE zuweisen\n#h0AutoRot := (#statStep = 10) OR (#statStep = 20) OR (#statStep = 50) OR (#statStep = 60) OR (#statStep = 70) OR (#statStep = 80);\n#h1AutoGelb := (#statStep = 20) OR (#statStep = 40) OR (#statStep = 80);\n#h2AutoGruen := #statStep = 30;\n#h3FussRot := (#statStep = 10) OR (#statStep = 20) OR (#statStep = 30) OR (#statStep = 40) OR (#statStep = 50) OR (#statStep = 70) OR (#statStep = 80);\n#h4FussGruen := #statStep = 60;`,
      praise: 'Klasse! Die komplette Fußgängerampel mit Speicherfunktion und allen Sicherheits-Rotphasen läuft fehlerfrei.',
      tests: [
        {
          desc: 'Kompletter Fußgänger-Umlauf (30 → 40 → 50 → 60 → 70 → 80 → 30) mit allen Lampen',
          steps: [
            { inputs: { s3Start: true, s0Aus: true, s1Anforderung: false }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: true, h3FussRot: true } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 30, cycleMs: 100, expect: { h2AutoGruen: true, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: true }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: false, h1AutoGelb: true, h2AutoGruen: false, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 20, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: false, h2AutoGruen: false, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 10, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: false, h2AutoGruen: false, h3FussRot: false, h4FussGruen: true } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 50, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: false, h2AutoGruen: false, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 20, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: true, h2AutoGruen: false, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 10, cycleMs: 100, expect: { h0AutoRot: false, h1AutoGelb: false, h2AutoGruen: true, h3FussRot: true, h4FussGruen: false } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 10, cycleMs: 100, expect: { h0AutoRot: false, h1AutoGelb: false, h2AutoGruen: true, h3FussRot: true, h4FussGruen: false } }
          ]
        },
        {
          desc: 'Kurzer Tastendruck (1 Zyklus in Schritt 20) wird gespeichert und löst in Schritt 30 aus',
          steps: [
            { inputs: { s3Start: true, s0Aus: true, s1Anforderung: false }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: true } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 20, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: true } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: true }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: true, h1AutoGelb: true } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 9, cycleMs: 100, expect: { h2AutoGruen: true, h3FussRot: true } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 1, cycleMs: 100, expect: { h1AutoGelb: true, h2AutoGruen: false, h3FussRot: true } }
          ]
        },
        {
          desc: 'Ohne Anforderung bleibt Auto-GRÜN dauerhaft an',
          steps: [
            { inputs: { s3Start: true, s0Aus: true, s1Anforderung: false }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: true } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 60, cycleMs: 100, expect: { h0AutoRot: false, h1AutoGelb: false, h2AutoGruen: true, h3FussRot: true, h4FussGruen: false } }
          ]
        },
        {
          desc: 's0Aus während Fußgänger-GRÜN schaltet sofort alle Lampen aus',
          steps: [
            { inputs: { s3Start: true, s0Aus: true, s1Anforderung: false }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: true } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 30, cycleMs: 100, expect: { h2AutoGruen: true } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: true }, cycles: 1, cycleMs: 100, expect: { h1AutoGelb: true } },
            { inputs: { s3Start: false, s0Aus: true, s1Anforderung: false }, cycles: 30, cycleMs: 100, expect: { h0AutoRot: true, h4FussGruen: true } },
            { inputs: { s3Start: false, s0Aus: false, s1Anforderung: false }, cycles: 1, cycleMs: 100, expect: { h0AutoRot: false, h1AutoGelb: false, h2AutoGruen: false, h3FussRot: false, h4FussGruen: false } }
          ]
        }
      ]
    },
    {
      id: '17-3',
      level: 'Aufgabe 3 (Assembler – Zuführen & Einspannen)',
      prompt: 'Starte den Assembler in Schritt 0 mit #s1Start → Schritt 10: #q0BandUnterteil läuft bis #b0UnterteilPlatziert, #q1BandOberteil läuft bis #b1OberteilPlatziert (jedes Band stoppt einzeln). Sind beide platziert → Schritt 20: beide Klammern (#q5KlammerUnterteil, #q6KlammerOberteil) schließen bis #b6UnterteilEingespannt UND #b7OberteilEingespannt → Schritt 30 (Platzhalter-Schritt, Klammern bleiben zu).',
      vars: [
        { section: 'Input', name: 's1Start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'b0UnterteilPlatziert', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b1OberteilPlatziert', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b6UnterteilEingespannt', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b7OberteilEingespannt', type: 'Bool', ui: 'sensor' },
        { section: 'Static', name: 'statStep', type: 'Int' },
        { section: 'Output', name: 'q0BandUnterteil', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'q1BandOberteil', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'q5KlammerUnterteil', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'q6KlammerOberteil', type: 'Bool', ui: 'lamp-amber' }
      ],
      starterCode: `CASE #statStep OF\n  0: // Warten auf Start\n    IF #s1Start THEN\n      #statStep := 10;\n    END_IF;\n  // TODO: Schritt 10 (beide Teile platziert -> 20), Schritt 20 (beide eingespannt -> 30), Schritt 30\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// TODO: Bänder (einzeln abschaltbar!) und Klammern nach dem CASE zuweisen\n#q0BandUnterteil := #statStep = 10;\n`,
      hint1: 'Ein Band stoppt einzeln mit (#statStep = 10) AND NOT #b0UnterteilPlatziert. Der Schrittwechsel 10 → 20 passiert erst, wenn beide Sensoren TRUE sind.',
      hint2: '#q0BandUnterteil := (#statStep = 10) AND NOT #b0UnterteilPlatziert;\n#q1BandOberteil := (#statStep = 10) AND NOT #b1OberteilPlatziert;\n#q5KlammerUnterteil := (#statStep = 20) OR (#statStep = 30);\n#q6KlammerOberteil := (#statStep = 20) OR (#statStep = 30);',
      solution: `CASE #statStep OF\n  0: // Warten auf Start\n    IF #s1Start THEN\n      #statStep := 10;\n    END_IF;\n  10: // Beide Bänder zuführen bis Unterteil und Oberteil platziert sind\n    IF #b0UnterteilPlatziert AND #b1OberteilPlatziert THEN\n      #statStep := 20;\n    END_IF;\n  20: // Beide Teile einspannen\n    IF #b6UnterteilEingespannt AND #b7OberteilEingespannt THEN\n      #statStep := 30;\n    END_IF;\n  30: // Bereit für den Roboter (Fortsetzung in Aufgabe 17.4)\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// Ausgänge gesammelt nach dem CASE zuweisen\n#q0BandUnterteil := (#statStep = 10) AND NOT #b0UnterteilPlatziert;\n#q1BandOberteil := (#statStep = 10) AND NOT #b1OberteilPlatziert;\n#q5KlammerUnterteil := (#statStep = 20) OR (#statStep = 30);\n#q6KlammerOberteil := (#statStep = 20) OR (#statStep = 30);`,
      praise: 'Sehr gut! Beide Zuführbänder stoppen unabhängig voneinander genau am Anschlag, und erst danach spannen die Klammern ein.',
      tests: [
        {
          desc: 'Start → beide Bänder laufen, Unterteil stoppt einzeln, dann Oberteil → Klammern zu → Schritt 30',
          steps: [
            { inputs: { s1Start: false, b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, expect: { q0BandUnterteil: false, q1BandOberteil: false, q5KlammerUnterteil: false, q6KlammerOberteil: false } },
            { inputs: { s1Start: true, b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, expect: { q0BandUnterteil: true, q1BandOberteil: true, q5KlammerUnterteil: false, q6KlammerOberteil: false } },
            { inputs: { s1Start: false, b0UnterteilPlatziert: true, b1OberteilPlatziert: false, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, expect: { q0BandUnterteil: false, q1BandOberteil: true, q5KlammerUnterteil: false, q6KlammerOberteil: false } },
            { inputs: { s1Start: false, b0UnterteilPlatziert: true, b1OberteilPlatziert: true, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, expect: { q0BandUnterteil: false, q1BandOberteil: false, q5KlammerUnterteil: true, q6KlammerOberteil: true } },
            { inputs: { s1Start: false, b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b6UnterteilEingespannt: true, b7OberteilEingespannt: false }, cycles: 1, expect: { q5KlammerUnterteil: true, q6KlammerOberteil: true } },
            { inputs: { s1Start: false, b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b6UnterteilEingespannt: true, b7OberteilEingespannt: true }, cycles: 1, expect: { q0BandUnterteil: false, q1BandOberteil: false, q5KlammerUnterteil: true, q6KlammerOberteil: true } }
          ]
        },
        {
          desc: 'Oberteil zuerst platziert → nur Unterteil-Band läuft weiter',
          steps: [
            { inputs: { s1Start: true, b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, expect: { q0BandUnterteil: true, q1BandOberteil: true } },
            { inputs: { s1Start: false, b0UnterteilPlatziert: false, b1OberteilPlatziert: true, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, expect: { q0BandUnterteil: true, q1BandOberteil: false, q5KlammerUnterteil: false, q6KlammerOberteil: false } }
          ]
        }
      ]
    },
    {
      id: '17-4',
      level: 'Aufgabe 4 (Assembler – Roboter setzt auf & Abtransport)',
      prompt: 'Erweitere 17.3 mit Mindestzeit-Timern (0,5 s: #instZeit40 bis #instZeit90): 30 Z runter (#q2ZylinderZ) bis #b5TeilErkannt → 40 Sauger an (#q4Sauger), Klammer Oberteil auf, Z bleibt unten (0,5 s) → 50 Z hoch (0,5 s UND NOT #b4BewegungZ) → 60 X vor (#q3ZylinderX; 0,5 s UND NOT #b3BewegungX) → 70 Z runter (0,5 s UND NOT #b4BewegungZ) → 80 Sauger aus (0,5 s) → 90 Z hoch & X zurück (0,5 s UND NOT #b3BewegungX UND NOT #b4BewegungZ) → 100 Klammer Unterteil auf, #q0BandUnterteil an bis #b2FertigesTeil → #statTeile + 1 → 10. Gib #p4Teile := #statTeile aus.',
      vars: [
        { section: 'Input', name: 's1Start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'b0UnterteilPlatziert', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b1OberteilPlatziert', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b2FertigesTeil', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b3BewegungX', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b4BewegungZ', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b5TeilErkannt', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b6UnterteilEingespannt', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b7OberteilEingespannt', type: 'Bool', ui: 'sensor' },
        { section: 'Static', name: 'statStep', type: 'Int' },
        { section: 'Static', name: 'statTeile', type: 'Int' },
        { section: 'Static', name: 'instZeit40', type: 'TON' },
        { section: 'Static', name: 'instZeit50', type: 'TON' },
        { section: 'Static', name: 'instZeit60', type: 'TON' },
        { section: 'Static', name: 'instZeit70', type: 'TON' },
        { section: 'Static', name: 'instZeit80', type: 'TON' },
        { section: 'Static', name: 'instZeit90', type: 'TON' },
        { section: 'Output', name: 'q0BandUnterteil', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'q1BandOberteil', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'q2ZylinderZ', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'q3ZylinderX', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'q4Sauger', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'q5KlammerUnterteil', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'q6KlammerOberteil', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'p4Teile', type: 'Int', ui: 'counter' }
      ],
      starterCode: `// TODO: Mindestzeit-Timer #instZeit40 bis #instZeit90 (je T#500ms) vor dem CASE aufrufen\n\nCASE #statStep OF\n  0: // Warten auf Start\n    IF #s1Start THEN\n      #statStep := 10;\n    END_IF;\n  10: // Beide Bänder zuführen bis Unterteil und Oberteil platziert sind\n    IF #b0UnterteilPlatziert AND #b1OberteilPlatziert THEN\n      #statStep := 20;\n    END_IF;\n  20: // Beide Teile einspannen\n    IF #b6UnterteilEingespannt AND #b7OberteilEingespannt THEN\n      #statStep := 30;\n    END_IF;\n  30: // TODO: Z runter bis #b5TeilErkannt -> 40, danach Schritte 40 bis 100 ergänzen\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// Ausgänge gesammelt nach dem CASE zuweisen (TODO: q2, q3, q4, p4Teile und q0/q5 erweitern)\n#q0BandUnterteil := (#statStep = 10) AND NOT #b0UnterteilPlatziert;\n#q1BandOberteil := (#statStep = 10) AND NOT #b1OberteilPlatziert;\n#q5KlammerUnterteil := (#statStep = 20) OR (#statStep = 30);\n#q6KlammerOberteil := (#statStep = 20) OR (#statStep = 30);`,
      hint1: 'Rufe #instZeit40 bis #instZeit90 vor dem CASE jeweils mit IN := #statStep = 40 (usw.) und PT := T#500ms auf. In den Bewegungsschritten 50/60/70/90 prüfst du #instZeitXX.Q AND NOT #b4BewegungZ (bzw. #b3BewegungX).',
      hint2: 'Ausgänge nach dem CASE: #q2ZylinderZ in 30, 40, 70, 80; #q3ZylinderX in 60, 70, 80; #q4Sauger in 40, 50, 60, 70; #q5KlammerUnterteil := (#statStep >= 20) AND (#statStep <= 90); #q0BandUnterteil in 10 (NOT b0) oder 100; #p4Teile := #statTeile;',
      solution: `// Mindestzeit-Timer je Schritt (0,5 s) bedingungslos vor dem CASE aufrufen\n#instZeit40(IN := #statStep = 40, PT := T#500ms);\n#instZeit50(IN := #statStep = 50, PT := T#500ms);\n#instZeit60(IN := #statStep = 60, PT := T#500ms);\n#instZeit70(IN := #statStep = 70, PT := T#500ms);\n#instZeit80(IN := #statStep = 80, PT := T#500ms);\n#instZeit90(IN := #statStep = 90, PT := T#500ms);\n\nCASE #statStep OF\n  0: // Warten auf Start\n    IF #s1Start THEN\n      #statStep := 10;\n    END_IF;\n  10: // Beide Bänder zuführen bis Unterteil und Oberteil platziert sind\n    IF #b0UnterteilPlatziert AND #b1OberteilPlatziert THEN\n      #statStep := 20;\n    END_IF;\n  20: // Beide Teile einspannen\n    IF #b6UnterteilEingespannt AND #b7OberteilEingespannt THEN\n      #statStep := 30;\n    END_IF;\n  30: // Z-Achse runter zum Oberteil\n    IF #b5TeilErkannt THEN\n      #statStep := 40;\n    END_IF;\n  40: // Sauger an, Klammer Oberteil auf, Z bleibt unten (0,5 s)\n    IF #instZeit40.Q THEN\n      #statStep := 50;\n    END_IF;\n  50: // Z-Achse hoch (Mindestzeit UND keine Z-Bewegung)\n    IF #instZeit50.Q AND NOT #b4BewegungZ THEN\n      #statStep := 60;\n    END_IF;\n  60: // X-Achse vor zum Unterteil (Mindestzeit UND keine X-Bewegung)\n    IF #instZeit60.Q AND NOT #b3BewegungX THEN\n      #statStep := 70;\n    END_IF;\n  70: // Z-Achse runter zum Aufsetzen (Mindestzeit UND keine Z-Bewegung)\n    IF #instZeit70.Q AND NOT #b4BewegungZ THEN\n      #statStep := 80;\n    END_IF;\n  80: // Sauger aus (0,5 s)\n    IF #instZeit80.Q THEN\n      #statStep := 90;\n    END_IF;\n  90: // Z-Achse hoch und X-Achse zurück (Mindestzeit UND keine X/Z-Bewegung)\n    IF #instZeit90.Q AND NOT #b3BewegungX AND NOT #b4BewegungZ THEN\n      #statStep := 100;\n    END_IF;\n  100: // Klammer Unterteil auf, fertiges Teil abtransportieren und zählen\n    IF #b2FertigesTeil THEN\n      #statTeile := #statTeile + 1;\n      #statStep := 10;\n    END_IF;\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// Ausgänge gesammelt nach dem CASE zuweisen\n#q0BandUnterteil := ((#statStep = 10) AND NOT #b0UnterteilPlatziert) OR (#statStep = 100);\n#q1BandOberteil := (#statStep = 10) AND NOT #b1OberteilPlatziert;\n#q2ZylinderZ := (#statStep = 30) OR (#statStep = 40) OR (#statStep = 70) OR (#statStep = 80);\n#q3ZylinderX := (#statStep = 60) OR (#statStep = 70) OR (#statStep = 80);\n#q4Sauger := (#statStep = 40) OR (#statStep = 50) OR (#statStep = 60) OR (#statStep = 70);\n#q5KlammerUnterteil := (#statStep >= 20) AND (#statStep <= 90);\n#q6KlammerOberteil := (#statStep = 20) OR (#statStep = 30);\n#p4Teile := #statTeile;`,
      praise: 'Stark! Der komplette Montagezyklus mit Sauger, Achsen-Mindestzeiten und Stückzähler läuft reibungslos durch.',
      tests: [
        {
          desc: 'Kompletter Montage-Durchlauf (0 → 100 → 10) inklusive Zähler p4Teile = 1',
          steps: [
            { inputs: { s1Start: true, b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b2FertigesTeil: false, b3BewegungX: false, b4BewegungZ: false, b5TeilErkannt: false, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, cycleMs: 100, expect: { q0BandUnterteil: true, q1BandOberteil: true, p4Teile: 0 } },
            { inputs: { s1Start: false, b0UnterteilPlatziert: true, b1OberteilPlatziert: true }, cycles: 1, cycleMs: 100, expect: { q0BandUnterteil: false, q1BandOberteil: false, q5KlammerUnterteil: true, q6KlammerOberteil: true } },
            { inputs: { b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b6UnterteilEingespannt: true, b7OberteilEingespannt: true }, cycles: 1, cycleMs: 100, expect: { q2ZylinderZ: true, q5KlammerUnterteil: true, q6KlammerOberteil: true } },
            { inputs: { b6UnterteilEingespannt: false, b7OberteilEingespannt: false, b5TeilErkannt: true }, cycles: 1, cycleMs: 100, expect: { q2ZylinderZ: true, q4Sauger: true, q5KlammerUnterteil: true, q6KlammerOberteil: false } },
            { inputs: { b5TeilErkannt: false }, cycles: 5, cycleMs: 100, expect: { q2ZylinderZ: false, q3ZylinderX: false, q4Sauger: true, q5KlammerUnterteil: true } },
            { inputs: { b4BewegungZ: false }, cycles: 5, cycleMs: 100, expect: { q2ZylinderZ: false, q3ZylinderX: true, q4Sauger: true, q5KlammerUnterteil: true } },
            { inputs: { b3BewegungX: false }, cycles: 5, cycleMs: 100, expect: { q2ZylinderZ: true, q3ZylinderX: true, q4Sauger: true, q5KlammerUnterteil: true } },
            { inputs: { b4BewegungZ: false }, cycles: 5, cycleMs: 100, expect: { q2ZylinderZ: true, q3ZylinderX: true, q4Sauger: false, q5KlammerUnterteil: true } },
            { inputs: { b4BewegungZ: false }, cycles: 5, cycleMs: 100, expect: { q2ZylinderZ: false, q3ZylinderX: false, q4Sauger: false, q5KlammerUnterteil: true } },
            { inputs: { b3BewegungX: false, b4BewegungZ: false }, cycles: 5, cycleMs: 100, expect: { q0BandUnterteil: true, q5KlammerUnterteil: false, p4Teile: 0 } },
            { inputs: { b2FertigesTeil: true }, cycles: 1, cycleMs: 100, expect: { p4Teile: 1, q0BandUnterteil: true, q1BandOberteil: true } }
          ]
        },
        {
          desc: 'Schritt 50 schaltet NICHT vor Ablauf der 0,5 s Mindestzeit weiter (und wartet bei b4BewegungZ)',
          steps: [
            { inputs: { s1Start: true, b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b2FertigesTeil: false, b3BewegungX: false, b4BewegungZ: false, b5TeilErkannt: false, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, cycleMs: 100, expect: { q0BandUnterteil: true } },
            { inputs: { s1Start: false, b0UnterteilPlatziert: true, b1OberteilPlatziert: true }, cycles: 1, cycleMs: 100, expect: { q5KlammerUnterteil: true } },
            { inputs: { b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b6UnterteilEingespannt: true, b7OberteilEingespannt: true }, cycles: 1, cycleMs: 100, expect: { q2ZylinderZ: true } },
            { inputs: { b6UnterteilEingespannt: false, b7OberteilEingespannt: false, b5TeilErkannt: true }, cycles: 1, cycleMs: 100, expect: { q4Sauger: true } },
            { inputs: { b5TeilErkannt: false, b4BewegungZ: false }, cycles: 5, cycleMs: 100, expect: { q2ZylinderZ: false, q3ZylinderX: false, q4Sauger: true } },
            { inputs: { b4BewegungZ: false }, cycles: 4, cycleMs: 100, expect: { q3ZylinderX: false, q4Sauger: true } },
            { inputs: { b4BewegungZ: true }, cycles: 2, cycleMs: 100, expect: { q3ZylinderX: false, q4Sauger: true } },
            { inputs: { b4BewegungZ: false }, cycles: 1, cycleMs: 100, expect: { q3ZylinderX: true, q4Sauger: true } }
          ]
        }
      ]
    },
    {
      id: '17-5',
      level: 'Aufgabe 5 (Assembler – Hand/Auto, Stopp, Not-Aus)',
      prompt: 'Vervollständige den Assembler um Betriebsarten und Sicherheit: 1) #statBetrieb wird in Schritt 0 durch #s1Start gesetzt (mit #s4Auto oder #s4Hand) und durch Öffner #s2Stop gelöscht – bei Stopp läuft die Kette das laufende Teil bis Schritt 100 zu Ende und bleibt dann in 0 stehen. 2) Im Handbetrieb (#s4Hand) braucht jede Transition zusätzlich eine steigende Flanke von #s1Start (#instStartFlanke außerhalb des CASE, z. B. #tempWeiter := #s4Auto OR (#s4Hand AND #instStartFlanke.Q)). 3) Öffner #s0NotAus = FALSE setzt vor dem CASE sofort #statStep := 0 und #statBetrieb := FALSE. 4) #p1Start := #statBetrieb; #p2Stop := NOT #statBetrieb;.',
      vars: [
        { section: 'Input', name: 's0NotAus', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 's1Start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 's2Stop', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 's4Hand', type: 'Bool', ui: 'switch' },
        { section: 'Input', name: 's4Auto', type: 'Bool', startValue: true, ui: 'switch' },
        { section: 'Input', name: 'b0UnterteilPlatziert', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b1OberteilPlatziert', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b2FertigesTeil', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b3BewegungX', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b4BewegungZ', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b5TeilErkannt', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b6UnterteilEingespannt', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'b7OberteilEingespannt', type: 'Bool', ui: 'sensor' },
        { section: 'Static', name: 'statStep', type: 'Int' },
        { section: 'Static', name: 'statBetrieb', type: 'Bool' },
        { section: 'Static', name: 'statTeile', type: 'Int' },
        { section: 'Static', name: 'instStartFlanke', type: 'R_TRIG' },
        { section: 'Static', name: 'instZeit40', type: 'TON' },
        { section: 'Static', name: 'instZeit50', type: 'TON' },
        { section: 'Static', name: 'instZeit60', type: 'TON' },
        { section: 'Static', name: 'instZeit70', type: 'TON' },
        { section: 'Static', name: 'instZeit80', type: 'TON' },
        { section: 'Static', name: 'instZeit90', type: 'TON' },
        { section: 'Temp', name: 'tempWeiter', type: 'Bool' },
        { section: 'Output', name: 'q0BandUnterteil', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'q1BandOberteil', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'q2ZylinderZ', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'q3ZylinderX', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'q4Sauger', type: 'Bool', ui: 'motor' },
        { section: 'Output', name: 'q5KlammerUnterteil', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'q6KlammerOberteil', type: 'Bool', ui: 'lamp-amber' },
        { section: 'Output', name: 'p1Start', type: 'Bool', ui: 'lamp-green' },
        { section: 'Output', name: 'p2Stop', type: 'Bool', ui: 'lamp-red' },
        { section: 'Output', name: 'p4Teile', type: 'Int', ui: 'counter' }
      ],
      starterCode: `// TODO: #instStartFlanke(CLK := #s1Start) aufrufen und #tempWeiter berechnen\n// Mindestzeit-Timer je Schritt (0,5 s) bedingungslos vor dem CASE aufrufen\n#instZeit40(IN := #statStep = 40, PT := T#500ms);\n#instZeit50(IN := #statStep = 50, PT := T#500ms);\n#instZeit60(IN := #statStep = 60, PT := T#500ms);\n#instZeit70(IN := #statStep = 70, PT := T#500ms);\n#instZeit80(IN := #statStep = 80, PT := T#500ms);\n#instZeit90(IN := #statStep = 90, PT := T#500ms);\n\n// TODO: Not-Aus (#s0NotAus = FALSE) und Stopp (#s2Stop = FALSE) vor dem CASE auswerten\n\nCASE #statStep OF\n  0: // TODO: Start nur bei #s0NotAus, #s2Stop und (#s4Auto OR #s4Hand) -> #statBetrieb := TRUE\n    IF #s1Start THEN\n      #statStep := 10;\n    END_IF;\n  10: // TODO: in allen Transitionen (10 bis 100) zusätzlich AND #tempWeiter prüfen\n    IF #b0UnterteilPlatziert AND #b1OberteilPlatziert THEN\n      #statStep := 20;\n    END_IF;\n  20:\n    IF #b6UnterteilEingespannt AND #b7OberteilEingespannt THEN\n      #statStep := 30;\n    END_IF;\n  30:\n    IF #b5TeilErkannt THEN\n      #statStep := 40;\n    END_IF;\n  40:\n    IF #instZeit40.Q THEN\n      #statStep := 50;\n    END_IF;\n  50:\n    IF #instZeit50.Q AND NOT #b4BewegungZ THEN\n      #statStep := 60;\n    END_IF;\n  60:\n    IF #instZeit60.Q AND NOT #b3BewegungX THEN\n      #statStep := 70;\n    END_IF;\n  70:\n    IF #instZeit70.Q AND NOT #b4BewegungZ THEN\n      #statStep := 80;\n    END_IF;\n  80:\n    IF #instZeit80.Q THEN\n      #statStep := 90;\n    END_IF;\n  90:\n    IF #instZeit90.Q AND NOT #b3BewegungX AND NOT #b4BewegungZ THEN\n      #statStep := 100;\n    END_IF;\n  100: // TODO: wenn #statBetrieb FALSE ist, nach 0 statt 10 springen\n    IF #b2FertigesTeil THEN\n      #statTeile := #statTeile + 1;\n      #statStep := 10;\n    END_IF;\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// Ausgänge gesammelt nach dem CASE zuweisen (TODO: #p1Start und #p2Stop ergänzen)\n#q0BandUnterteil := ((#statStep = 10) AND NOT #b0UnterteilPlatziert) OR (#statStep = 100);\n#q1BandOberteil := (#statStep = 10) AND NOT #b1OberteilPlatziert;\n#q2ZylinderZ := (#statStep = 30) OR (#statStep = 40) OR (#statStep = 70) OR (#statStep = 80);\n#q3ZylinderX := (#statStep = 60) OR (#statStep = 70) OR (#statStep = 80);\n#q4Sauger := (#statStep = 40) OR (#statStep = 50) OR (#statStep = 60) OR (#statStep = 70);\n#q5KlammerUnterteil := (#statStep >= 20) AND (#statStep <= 90);\n#q6KlammerOberteil := (#statStep = 20) OR (#statStep = 30);\n#p4Teile := #statTeile;`,
      hint1: 'Berechne vor dem CASE #instStartFlanke(CLK := #s1Start); und #tempWeiter := #s4Auto OR (#s4Hand AND #instStartFlanke.Q);. Bei IF NOT #s0NotAus THEN #statStep := 0; #statBetrieb := FALSE; ELSIF NOT #s2Stop THEN #statBetrieb := FALSE; END_IF;.',
      hint2: 'In Schritt 100: IF #b2FertigesTeil AND #tempWeiter THEN #statTeile := #statTeile + 1; IF #statBetrieb THEN #statStep := 10; ELSE #statStep := 0; END_IF; END_IF;. Am Ende #p1Start := #statBetrieb; und #p2Stop := NOT #statBetrieb;.',
      solution: `// Flanke und Mindestzeit-Timer bedingungslos vor dem CASE aufrufen\n#instStartFlanke(CLK := #s1Start);\n#instZeit40(IN := #statStep = 40, PT := T#500ms);\n#instZeit50(IN := #statStep = 50, PT := T#500ms);\n#instZeit60(IN := #statStep = 60, PT := T#500ms);\n#instZeit70(IN := #statStep = 70, PT := T#500ms);\n#instZeit80(IN := #statStep = 80, PT := T#500ms);\n#instZeit90(IN := #statStep = 90, PT := T#500ms);\n\n// Weiterschalt-Freigabe: Automatik direkt, Handbetrieb nur bei neuer Start-Flanke\n#tempWeiter := #s4Auto OR (#s4Hand AND #instStartFlanke.Q);\n\n// Not-Aus (sofort alles aus) und Stopp (nach aktuellem Teil anhalten)\nIF NOT #s0NotAus THEN\n  #statStep := 0;\n  #statBetrieb := FALSE;\nELSIF NOT #s2Stop THEN\n  #statBetrieb := FALSE;\nEND_IF;\n\nCASE #statStep OF\n  0: // Warten auf Start in Hand oder Automatik\n    IF #instStartFlanke.Q AND (#s4Auto OR #s4Hand) AND #s0NotAus AND #s2Stop THEN\n      #statBetrieb := TRUE;\n      #statStep := 10;\n    END_IF;\n  10: // Beide Bänder zuführen\n    IF #b0UnterteilPlatziert AND #b1OberteilPlatziert AND #tempWeiter THEN\n      #statStep := 20;\n    END_IF;\n  20: // Beide Teile einspannen\n    IF #b6UnterteilEingespannt AND #b7OberteilEingespannt AND #tempWeiter THEN\n      #statStep := 30;\n    END_IF;\n  30: // Z-Achse runter zum Oberteil\n    IF #b5TeilErkannt AND #tempWeiter THEN\n      #statStep := 40;\n    END_IF;\n  40: // Sauger an, Klammer Oberteil auf (0,5 s)\n    IF #instZeit40.Q AND #tempWeiter THEN\n      #statStep := 50;\n    END_IF;\n  50: // Z-Achse hoch\n    IF #instZeit50.Q AND NOT #b4BewegungZ AND #tempWeiter THEN\n      #statStep := 60;\n    END_IF;\n  60: // X-Achse vor zum Unterteil\n    IF #instZeit60.Q AND NOT #b3BewegungX AND #tempWeiter THEN\n      #statStep := 70;\n    END_IF;\n  70: // Z-Achse runter zum Aufsetzen\n    IF #instZeit70.Q AND NOT #b4BewegungZ AND #tempWeiter THEN\n      #statStep := 80;\n    END_IF;\n  80: // Sauger aus (0,5 s)\n    IF #instZeit80.Q AND #tempWeiter THEN\n      #statStep := 90;\n    END_IF;\n  90: // Z-Achse hoch und X-Achse zurück\n    IF #instZeit90.Q AND NOT #b3BewegungX AND NOT #b4BewegungZ AND #tempWeiter THEN\n      #statStep := 100;\n    END_IF;\n  100: // Abtransport, zählen und je nach #statBetrieb weiter oder in 0 stehen bleiben\n    IF #b2FertigesTeil AND #tempWeiter THEN\n      #statTeile := #statTeile + 1;\n      IF #statBetrieb THEN\n        #statStep := 10;\n      ELSE\n        #statStep := 0;\n      END_IF;\n    END_IF;\nELSE\n  #statStep := 0;\nEND_CASE;\n\n// Ausgänge gesammelt nach dem CASE zuweisen\n#q0BandUnterteil := ((#statStep = 10) AND NOT #b0UnterteilPlatziert) OR (#statStep = 100);\n#q1BandOberteil := (#statStep = 10) AND NOT #b1OberteilPlatziert;\n#q2ZylinderZ := (#statStep = 30) OR (#statStep = 40) OR (#statStep = 70) OR (#statStep = 80);\n#q3ZylinderX := (#statStep = 60) OR (#statStep = 70) OR (#statStep = 80);\n#q4Sauger := (#statStep = 40) OR (#statStep = 50) OR (#statStep = 60) OR (#statStep = 70);\n#q5KlammerUnterteil := (#statStep >= 20) AND (#statStep <= 90);\n#q6KlammerOberteil := (#statStep = 20) OR (#statStep = 30);\n#p1Start := #statBetrieb;\n#p2Stop := NOT #statBetrieb;\n#p4Teile := #statTeile;`,
      praise: 'Herzlichen Glückwunsch – du hast beide Praxisprojekte gemeistert! Weiter geht es mit Arrays (L 18) und PLC-Datentypen (L 19). Exportiere deine fertige Lösung jetzt über „Als SCL-Quelle exportieren“ als .scl-Datei, importiere sie im TIA Portal und teste sie direkt an der echten Factory-I/O-Assembler-Szene!',
      tests: [
        {
          desc: 'Automatik-Durchlauf mit Meldeleuchten p1Start/p2Stop und Zähler = 1',
          steps: [
            { inputs: { s0NotAus: true, s1Start: false, s2Stop: true, s4Hand: false, s4Auto: true, b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b2FertigesTeil: false, b3BewegungX: false, b4BewegungZ: false, b5TeilErkannt: false, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, cycleMs: 100, expect: { p1Start: false, p2Stop: true, q0BandUnterteil: false } },
            { inputs: { s1Start: true }, cycles: 1, cycleMs: 100, expect: { p1Start: true, p2Stop: false, q0BandUnterteil: true, q1BandOberteil: true } },
            { inputs: { s1Start: false, b0UnterteilPlatziert: true, b1OberteilPlatziert: true }, cycles: 1, cycleMs: 100, expect: { q5KlammerUnterteil: true, q6KlammerOberteil: true } },
            { inputs: { b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b6UnterteilEingespannt: true, b7OberteilEingespannt: true }, cycles: 1, cycleMs: 100, expect: { q2ZylinderZ: true } },
            { inputs: { b6UnterteilEingespannt: false, b7OberteilEingespannt: false, b5TeilErkannt: true }, cycles: 1, cycleMs: 100, expect: { q4Sauger: true, q6KlammerOberteil: false } },
            { inputs: { b5TeilErkannt: false }, cycles: 30, cycleMs: 100, expect: { q5KlammerUnterteil: false, q0BandUnterteil: true } },
            { inputs: { b2FertigesTeil: true }, cycles: 1, cycleMs: 100, expect: { p4Teile: 1, p1Start: true, p2Stop: false, q0BandUnterteil: true, q1BandOberteil: true } }
          ]
        },
        {
          desc: 'Handbetrieb: jeder Schritt wartet auf neuen Start-Druck (Dauerdruck schaltet nur 1 Schritt)',
          steps: [
            { inputs: { s0NotAus: true, s1Start: true, s2Stop: true, s4Hand: true, s4Auto: false, b0UnterteilPlatziert: true, b1OberteilPlatziert: true, b2FertigesTeil: false, b3BewegungX: false, b4BewegungZ: false, b5TeilErkannt: false, b6UnterteilEingespannt: true, b7OberteilEingespannt: true }, cycles: 1, cycleMs: 100, expect: { p1Start: true, q5KlammerUnterteil: false } },
            { inputs: { s1Start: true }, cycles: 3, cycleMs: 100, expect: { q5KlammerUnterteil: false } },
            { inputs: { s1Start: false }, cycles: 1, cycleMs: 100, expect: { q5KlammerUnterteil: false } },
            { inputs: { s1Start: true }, cycles: 1, cycleMs: 100, expect: { q5KlammerUnterteil: true, q6KlammerOberteil: true, q2ZylinderZ: false } },
            { inputs: { s1Start: true }, cycles: 2, cycleMs: 100, expect: { q2ZylinderZ: false } },
            { inputs: { s1Start: false }, cycles: 1, cycleMs: 100, expect: { q2ZylinderZ: false } },
            { inputs: { s1Start: true }, cycles: 1, cycleMs: 100, expect: { q2ZylinderZ: true } }
          ]
        },
        {
          desc: 'Stopp (s2Stop = FALSE) beendet erst nach dem laufenden Teil und bleibt in Schritt 0 stehen',
          steps: [
            { inputs: { s0NotAus: true, s1Start: true, s2Stop: true, s4Hand: false, s4Auto: true, b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b2FertigesTeil: false, b3BewegungX: false, b4BewegungZ: false, b5TeilErkannt: false, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, cycleMs: 100, expect: { p1Start: true } },
            { inputs: { s1Start: false, b0UnterteilPlatziert: true, b1OberteilPlatziert: true }, cycles: 1, cycleMs: 100, expect: { q5KlammerUnterteil: true } },
            { inputs: { b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b6UnterteilEingespannt: true, b7OberteilEingespannt: true }, cycles: 1, cycleMs: 100, expect: { q2ZylinderZ: true } },
            { inputs: { s2Stop: false }, cycles: 1, cycleMs: 100, expect: { p1Start: false, p2Stop: true, q2ZylinderZ: true, q5KlammerUnterteil: true } },
            { inputs: { s2Stop: true, b6UnterteilEingespannt: false, b7OberteilEingespannt: false, b5TeilErkannt: true }, cycles: 1, cycleMs: 100, expect: { q4Sauger: true } },
            { inputs: { b5TeilErkannt: false }, cycles: 30, cycleMs: 100, expect: { q0BandUnterteil: true, q5KlammerUnterteil: false } },
            { inputs: { b2FertigesTeil: true }, cycles: 1, cycleMs: 100, expect: { p4Teile: 1, q0BandUnterteil: false, q1BandOberteil: false, p1Start: false, p2Stop: true } }
          ]
        },
        {
          desc: 'Not-Aus (s0NotAus = FALSE) mitten im Ablauf schaltet sofort alle Aktoren ab',
          steps: [
            { inputs: { s0NotAus: true, s1Start: true, s2Stop: true, s4Hand: false, s4Auto: true, b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b2FertigesTeil: false, b3BewegungX: false, b4BewegungZ: false, b5TeilErkannt: false, b6UnterteilEingespannt: false, b7OberteilEingespannt: false }, cycles: 1, cycleMs: 100, expect: { p1Start: true } },
            { inputs: { s1Start: false, b0UnterteilPlatziert: true, b1OberteilPlatziert: true }, cycles: 1, cycleMs: 100, expect: { q5KlammerUnterteil: true } },
            { inputs: { b0UnterteilPlatziert: false, b1OberteilPlatziert: false, b6UnterteilEingespannt: true, b7OberteilEingespannt: true }, cycles: 1, cycleMs: 100, expect: { q2ZylinderZ: true } },
            { inputs: { b6UnterteilEingespannt: false, b7OberteilEingespannt: false, b5TeilErkannt: true }, cycles: 1, cycleMs: 100, expect: { q2ZylinderZ: true, q4Sauger: true, q5KlammerUnterteil: true } },
            { inputs: { s0NotAus: false, b5TeilErkannt: false }, cycles: 1, cycleMs: 100, expect: { q0BandUnterteil: false, q1BandOberteil: false, q2ZylinderZ: false, q3ZylinderX: false, q4Sauger: false, q5KlammerUnterteil: false, q6KlammerOberteil: false, p1Start: false, p2Stop: true } },
            { inputs: { s0NotAus: true }, cycles: 1, cycleMs: 100, expect: { q2ZylinderZ: false, q4Sauger: false, p1Start: false, p2Stop: true } }
          ]
        }
      ]
    }
  ]
};