import test from 'node:test';
import assert from 'node:assert/strict';
import { SclPlc } from '../js/scl/runtime.js';
import { checkStyleguide } from '../js/scl/styleguide.js';
import { generateTiaSclSource, toPascalCase, mapTiaType } from '../js/scl/tia-export.js';
import { LESSONS } from '../js/lessons/index.js';
import { REFERENCE_ENTRIES } from '../js/reference-data.js';
import { runTaskTests } from '../js/ui/testrunner.js';
import { escapeHtml } from '../js/ui/html.js';
import { normalizeState } from '../js/storage.js';

test('Grundlogik: AND, OR, NOT, XOR und Selbsthaltung', () => {
  const vars = [
    { section: 'Input', name: 'start', type: 'Bool' },
    { section: 'Input', name: 'stopp', type: 'Bool', startValue: true },
    { section: 'Static', name: 'statMotor', type: 'Bool' },
    { section: 'Output', name: 'motor', type: 'Bool' }
  ];
  const code = `
    #statMotor := (#start OR #statMotor) AND #stopp;
    #motor := #statMotor;
  `;
  const plc = new SclPlc(vars, code);

  plc.step();
  assert.equal(plc.getValue('motor'), false);
  plc.setInput('start', true);
  plc.step();
  assert.equal(plc.getValue('motor'), true);
  plc.setInput('start', false);
  plc.step();
  assert.equal(plc.getValue('motor'), true);
  plc.setInput('stopp', false);
  plc.step();
  assert.equal(plc.getValue('motor'), false);
});

test('Ganzzahl-Division vs. Real-Umwandlung', () => {
  const vars = [
    { section: 'Output', name: 'ganz', type: 'Int' },
    { section: 'Output', name: 'komma', type: 'Real' },
    { section: 'Output', name: 'gerundet', type: 'Int' }
  ];
  const code = `
    #ganz := 7 / 2;
    #komma := INT_TO_REAL(7) / 2.0;
    #gerundet := REAL_TO_INT(#komma);
  `;
  const plc = new SclPlc(vars, code);
  plc.step();
  assert.equal(plc.getValue('ganz'), 3);
  assert.equal(plc.getValue('komma'), 3.5);
  assert.equal(plc.getValue('gerundet'), 4);
});

test('CASE mit Zahlen, Listen, Bereichen und ELSE', () => {
  const vars = [
    { section: 'Input', name: 'schritt', type: 'Int' },
    { section: 'Output', name: 'erg', type: 'Int' }
  ];
  const code = `
    CASE #schritt OF
      1: #erg := 10;
      3, 4: #erg := 34;
      10..19: #erg := 100;
    ELSE
      #erg := -1;
    END_CASE;
  `;
  const plc = new SclPlc(vars, code);
  for (const [inp, exp] of [[1, 10], [3, 34], [4, 34], [15, 100], [99, -1]]) {
    plc.setInput('schritt', inp);
    plc.step();
    assert.equal(plc.getValue('erg'), exp);
  }
});

test('Timer TON zählt Zeit hoch und schaltet Q ein', () => {
  const vars = [
    { section: 'Input', name: 'ein', type: 'Bool' },
    { section: 'Static', name: 'instVerz', type: 'TON' },
    { section: 'Output', name: 'lampe', type: 'Bool' }
  ];
  const code = `
    #instVerz(IN := #ein, PT := T#50ms);
    #lampe := #instVerz.Q;
  `;
  const plc = new SclPlc(vars, code);
  plc.setInput('ein', true);
  for (let i = 0; i < 4; i++) plc.step(10);
  assert.equal(plc.getValue('lampe'), false);
  plc.step(10);
  assert.equal(plc.getValue('lampe'), true);
});

test('Zähler CTUD (QU, QD, CV)', () => {
  const vars = [
    { section: 'Input', name: 'plus', type: 'Bool' },
    { section: 'Input', name: 'minus', type: 'Bool' },
    { section: 'Input', name: 'reset', type: 'Bool' },
    { section: 'Input', name: 'load', type: 'Bool' },
    { section: 'Static', name: 'instUd', type: 'CTUD' },
    { section: 'Output', name: 'voll', type: 'Bool' },
    { section: 'Output', name: 'leer', type: 'Bool' },
    { section: 'Output', name: 'stand', type: 'Int' }
  ];
  const code = `
    #instUd(CU := #plus, CD := #minus, R := #reset, LD := #load, PV := 2);
    #voll := #instUd.QU;
    #leer := #instUd.QD;
    #stand := #instUd.CV;
  `;
  const plc = new SclPlc(vars, code);
  plc.step();
  assert.equal(plc.getValue('stand'), 0);
  assert.equal(plc.getValue('leer'), true);

  plc.setInput('plus', true); plc.step();
  plc.setInput('plus', false); plc.step();
  plc.setInput('plus', true); plc.step();
  assert.equal(plc.getValue('stand'), 2);
  assert.equal(plc.getValue('voll'), true);

  plc.setInput('plus', false);
  plc.setInput('minus', true); plc.step();
  assert.equal(plc.getValue('stand'), 1);
  assert.equal(plc.getValue('voll'), false);
  assert.equal(plc.getValue('leer'), false);
});

test('NORM_X, SCALE_X, LIMIT, MIN, MAX, ABS, TRUNC', () => {
  const vars = [
    { section: 'Input', name: 'rohWert', type: 'Int', startValue: 13824 },
    { section: 'Temp', name: 'tempNorm', type: 'Real' },
    { section: 'Output', name: 'prozent', type: 'Real' },
    { section: 'Output', name: 'begrenzt', type: 'Int' },
    { section: 'Output', name: 'kleiner', type: 'Int' },
    { section: 'Output', name: 'groesser', type: 'Int' },
    { section: 'Output', name: 'betrag', type: 'Real' },
    { section: 'Output', name: 'abgeschnitten', type: 'Int' }
  ];
  const code = `
    #tempNorm := NORM_X(MIN := 0, VALUE := #rohWert, MAX := 27648);
    #prozent := SCALE_X(MIN := 0.0, VALUE := #tempNorm, MAX := 100.0);
    #begrenzt := LIMIT(MN := 10, IN := 150, MX := 100);
    #kleiner := MIN(IN1 := 8, IN2 := 3);
    #groesser := MAX(IN1 := 8, IN2 := 3);
    #betrag := ABS(-12.5);
    #abgeschnitten := TRUNC(9.9);
  `;
  const plc = new SclPlc(vars, code);
  plc.step();
  assert.ok(Math.abs(plc.getValue('prozent') - 50.0) < 0.01);
  assert.equal(plc.getValue('begrenzt'), 100);
  assert.equal(plc.getValue('kleiner'), 3);
  assert.equal(plc.getValue('groesser'), 8);
  assert.equal(plc.getValue('betrag'), 12.5);
  assert.equal(plc.getValue('abgeschnitten'), 9);
});

test('Globale PLC-Variablen in Anführungszeichen ("Sensor_End", "Motor_Band")', () => {
  const vars = [{ section: 'Input', name: 'freigabe', type: 'Bool', startValue: true }];
  const globals = [
    { name: 'Sensor_End', section: 'Input', type: 'Bool', address: '%I0.0', startValue: false },
    { name: 'Motor_Band', section: 'Output', type: 'Bool', address: '%Q0.0', startValue: false }
  ];
  const code = `"Motor_Band" := #freigabe AND NOT "Sensor_End";`;
  const plc = new SclPlc(vars, code, {}, globals);

  plc.step();
  assert.equal(plc.getGlobal('Motor_Band'), true);

  plc.setGlobal('Sensor_End', true);
  plc.step();
  assert.equal(plc.getGlobal('Motor_Band'), false);
});

test('Unbekannte globale PLC-Variablen werden schon beim Übersetzen (Konstruktor) gemeldet', () => {
  const vars = [
    { section: 'Static', name: 'instTon', type: 'TON' },
    { section: 'Output', name: 'lampe', type: 'Bool' }
  ];
  const globals = [{ name: 'Bekannt', section: 'Input', type: 'Bool' }];

  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #lampe := "Fehlt_In";\nEND_IF;', {}, globals),
    (err) => err.line === 2 && /"Fehlt_In" existiert nicht in der PLC-Variablentabelle/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, '// Zeile 1\n"Fehlt_Out" := TRUE;', {}, globals),
    (err) => err.line === 2 && /"Fehlt_Out" existiert nicht in der PLC-Variablentabelle/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, '#instTon(IN := "Fehlt_Param", PT := T#1s);', {}, globals),
    (err) => err.line === 1 && /"Fehlt_Param" existiert nicht in der PLC-Variablentabelle/.test(err.message)
  );
});

test('TIA-Schreibweise "FC_Name"(...) und "InstanzDB"(...) im Parser', () => {
  const blocks = {
    FC_Test: {
      kind: 'FC',
      vars: [
        { section: 'Input', name: 'x', type: 'Int' },
        { section: 'Output', name: 'y', type: 'Int' }
      ],
      code: '#y := #x + 1;'
    },
    FB_Latch: {
      kind: 'FB',
      vars: [
        { section: 'Input', name: 'ein', type: 'Bool' },
        { section: 'Static', name: 'statQ', type: 'Bool' },
        { section: 'Output', name: 'q', type: 'Bool' }
      ],
      code: 'IF #ein THEN #statQ := TRUE; END_IF; #q := #statQ;'
    }
  };
  const vars = [
    { section: 'Input', name: 'wert', type: 'Int', startValue: 4 },
    { section: 'Input', name: 'taster', type: 'Bool', startValue: true },
    { section: 'InstanceDB', name: 'instLatchDB', type: 'FB_Latch' },
    { section: 'Output', name: 'erg', type: 'Int' },
    { section: 'Output', name: 'lampe', type: 'Bool' }
  ];
  const code = `
    "FC_Test"(x := #wert, y => #erg);
    "instLatchDB"(ein := #taster, q => #lampe);
  `;
  const plc = new SclPlc(vars, code, blocks);
  plc.step();
  assert.equal(plc.getValue('erg'), 5);
  assert.equal(plc.getValue('lampe'), true);
});

test('FOR-Schleife und Array', () => {
  const vars = [
    { section: 'Static', name: 'statWerte', type: 'Array[0..3] of Int' },
    { section: 'Temp', name: 'tempI', type: 'Int' },
    { section: 'Output', name: 'summe', type: 'Int' }
  ];
  const code = `
    #summe := 0;
    FOR #tempI := 0 TO 3 DO
      #statWerte[#tempI] := #tempI + 1;
      #summe := #summe + #statWerte[#tempI];
    END_FOR;
  `;
  const plc = new SclPlc(vars, code);
  plc.step();
  assert.equal(plc.getValue('summe'), 10);
});

test('Endlosschleifen-Schutz meldet CPU-STOP', () => {
  const vars = [{ section: 'Temp', name: 'tempX', type: 'Int' }];
  const plc = new SclPlc(vars, 'WHILE TRUE DO #tempX := 1; END_WHILE;');
  assert.throws(() => plc.step(), /Zykluszeit überschritten/);
});

test('Freundliche Fehlermeldungen auf Deutsch', () => {
  const vars = [{ section: 'Output', name: 'lampe', type: 'Bool' }];
  assert.throws(() => new SclPlc(vars, '#lampe = TRUE;'), /vergleicht nur/);
  assert.throws(() => new SclPlc(vars, '#lampe := TRUE'), /fehlt ein Semikolon/);
  assert.throws(() => new SclPlc(vars, 'lampe := TRUE;'), /beginnen in SCL mit '#'/);
});

test('REGION: Leerzeichen/Umlaute, Verschachtelung, IF, CASE, END_REGION; und Kleinschreibung', () => {
  const vars = [
    { section: 'Input', name: 'start', type: 'Bool', startValue: true },
    { section: 'Input', name: 'stopp', type: 'Bool', startValue: true },
    { section: 'Input', name: 'modus', type: 'Int', startValue: 2 },
    { section: 'Static', name: 'statMotor', type: 'Bool' },
    { section: 'Output', name: 'motor', type: 'Bool' },
    { section: 'Output', name: 'erg', type: 'Int' }
  ];
  const code = `
    REGION Motorsteuerung Band 1 - Öl & Kühlung // Kommentar am Ende
      #statMotor := (#start OR #statMotor) AND #stopp;
      REGION Ausgänge
        #motor := #statMotor;
      END_REGION
    END_REGION;

    IF #start THEN
      region Kleinschreibung ohne Probleme
        #erg := 1;
      end_region
    END_IF;

    CASE #modus OF
      1:
        #erg := 10;
      2:
        REGION Zweig-Ausführung 2
          #erg := 22;
        END_REGION
    ELSE
      #erg := 0;
    END_CASE;
  `;
  const plc = new SclPlc(vars, code);
  plc.step();
  assert.equal(plc.getValue('motor'), true);
  assert.equal(plc.getValue('erg'), 22);
});

test('REGION: EXIT innerhalb einer REGION in einer FOR-Schleife beendet die Schleife', () => {
  const vars = [
    { section: 'Temp', name: 'tempI', type: 'Int' },
    { section: 'Output', name: 'letzter', type: 'Int' }
  ];
  const code = `
    FOR #tempI := 1 TO 10 DO
      REGION Abbruchprüfung
        #letzter := #tempI;
        IF #tempI = 4 THEN
          EXIT;
        END_IF;
      END_REGION
    END_FOR;
  `;
  const plc = new SclPlc(vars, code);
  plc.step();
  assert.equal(plc.getValue('letzter'), 4);
});

test('REGION: Fehlermeldungen bei fehlendem END_REGION und END_REGION ohne REGION', () => {
  const vars = [{ section: 'Output', name: 'lampe', type: 'Bool' }];

  assert.throws(
    () => new SclPlc(vars, '// Zeile 1\nREGION Motorsteuerung\n  #lampe := TRUE;'),
    (err) =>
      err.line === 2 &&
      err.message === "Zeile 2: Die REGION 'Motorsteuerung' wurde nicht mit END_REGION abgeschlossen."
  );

  assert.throws(
    () => new SclPlc(vars, '#lampe := TRUE;\n// Zeile 2\nEND_REGION'),
    (err) =>
      err.line === 3 &&
      err.message === 'Zeile 3: END_REGION ohne passendes REGION davor.'
  );
});

test('REGION: Unbekannte globale Variable wird schon beim Übersetzen gemeldet', () => {
  const vars = [{ section: 'Output', name: 'lampe', type: 'Bool' }];
  const globals = [{ name: 'Bekannt', section: 'Input', type: 'Bool' }];
  assert.throws(
    () => new SclPlc(vars, 'REGION Eingänge\n  #lampe := "Unbekannt_In";\nEND_REGION', {}, globals),
    (err) => err.line === 2 && /"Unbekannt_In" existiert nicht in der PLC-Variablentabelle/.test(err.message)
  );
});

test('REGION & Styleguide: Timer in REGION ohne IF erlaubt, doppelter Ausgang über zwei REGIONs gemeldet', () => {
  const vars = [
    { section: 'Input', name: 'ein', type: 'Bool' },
    { section: 'Static', name: 'instVerz', type: 'TON' },
    { section: 'Output', name: 'lampe', type: 'Bool' }
  ];

  // Timer in REGION (ohne IF) -> keine Warnung "innerhalb eines IF"
  const okCode = `
    REGION Zeitsteuerung
      #instVerz(IN := #ein, PT := T#2s);
      #lampe := #instVerz.Q;
    END_REGION
  `;
  const plcOk = new SclPlc(vars, okCode);
  const warningsOk = checkStyleguide(vars, plcOk.ast);
  assert.deepEqual(warningsOk, []);

  // Ausgang doppelt geschrieben über zwei REGIONs -> Warnung
  const badCode = `
    REGION Teil 1
      #lampe := TRUE;
    END_REGION
    REGION Teil 2
      #lampe := #ein;
    END_REGION
  `;
  const plcBad = new SclPlc(vars, badCode);
  const warningsBad = checkStyleguide(vars, plcBad.ast);
  assert.ok(warningsBad.some((w) => w.includes('2-mal geschrieben')));
});

test('TIA-SCL-Export: Lektion 13-1 (FC), 13-3 (FB + InstanceDB) und 16-2 (REGION/END_REGION)', () => {
  assert.equal(toPascalCase('förderband anlage 1'), 'FoerderbandAnlage1');
  assert.equal(mapTiaType('CTUD'), 'CTUD_INT');

  const lesson13 = LESSONS.find((l) => l.id === 13);
  const task131 = lesson13.tasks.find((t) => t.id === '13-1');
  const exp131 = generateTiaSclSource({
    blockName: 'FcLektion13Aufgabe1',
    vars: task131.vars,
    code: task131.solution,
    blocks: task131.blocks
  });
  const idxFcDef = exp131.content.indexOf('FUNCTION "FC_Umrechnen" : Void');
  const idxMain131 = exp131.content.indexOf('FUNCTION "FcLektion13Aufgabe1" : Void');
  assert.ok(idxFcDef >= 0, 'FC_Umrechnen muss mit exportiert werden');
  assert.ok(idxMain131 > idxFcDef, 'FC_Umrechnen muss vor dem Hauptbaustein stehen');
  assert.ok(exp131.content.includes('"FC_Umrechnen"(wertMm := #laengeMm, wertCm => #laengeCm);'));

  const task133 = lesson13.tasks.find((t) => t.id === '13-3');
  const exp133 = generateTiaSclSource({
    blockName: 'FbLektion13Aufgabe3',
    vars: task133.vars,
    code: task133.solution,
    blocks: task133.blocks
  });
  const idxFbDef = exp133.content.indexOf('FUNCTION_BLOCK "FB_Motor"');
  const idxDbDef = exp133.content.indexOf('DATA_BLOCK "instBand2DB"');
  const idxMain133 = exp133.content.indexOf('FUNCTION_BLOCK "FbLektion13Aufgabe3"');
  assert.ok(idxFbDef >= 0, 'FB_Motor muss mit exportiert werden');
  assert.ok(idxDbDef > idxFbDef, 'DATA_BLOCK "instBand2DB" muss nach FB_Motor stehen');
  assert.ok(idxMain133 > idxDbDef, 'Hauptbaustein muss nach DATA_BLOCK stehen');
  assert.ok(exp133.content.includes('NON_RETAIN\r\n"FB_Motor"\r\nBEGIN\r\nEND_DATA_BLOCK'));
  assert.ok(exp133.content.includes('"instBand2DB"(start := #startBand2, stopp := #stoppAlle, motor => #band2);'));
  assert.ok(exp133.content.includes('#instBand1(start := #startBand1, stopp := #stoppAlle, motor => #band1);'));

  // TIA-Export von Aufgabe 16-2 enthält REGION / END_REGION unverändert
  const lesson16 = LESSONS.find((l) => l.id === 16);
  const task162 = lesson16.tasks.find((t) => t.id === '16-2');
  const exp162 = generateTiaSclSource({
    blockName: 'FbLektion16Aufgabe2',
    vars: task162.vars,
    code: task162.solution
  });
  assert.ok(exp162.content.includes('REGION Schrittkette Sortierung'));
  assert.ok(exp162.content.includes('REGION Ausgänge zuweisen'));
  assert.ok(exp162.content.includes('END_REGION'));
});

test('Lektion 15 (Fehlersuche): Fehlerhafte Startcodes bestehen die Tests absichtlich NICHT', () => {
  const lesson15 = LESSONS.find((l) => l.id === 15);
  assert.ok(lesson15 && lesson15.tasks.length === 3);
  for (const task of lesson15.tasks) {
    const res = runTaskTests(task, task.starterCode);
    assert.equal(
      res.every((r) => r.ok),
      false,
      `Startcode von ${task.id} sollte fehlerhaft sein und mindestens einen Test nicht bestehen`
    );
  }
});

test('HTML-Escaping schützt Tipps, Musterlösungen und Nachschlage-Beispiele (< > &)', () => {
  assert.equal(
    escapeHtml('<script>a & b</script>'),
    '&lt;script&gt;a &amp; b&lt;/script&gt;'
  );
  assert.equal(
    escapeHtml('a <> b AND x <= 5 => "Out"'),
    'a &lt;&gt; b AND x &lt;= 5 =&gt; &quot;Out&quot;'
  );

  for (const entry of REFERENCE_ENTRIES) {
    for (const field of [entry.cmd, entry.desc, entry.kop, entry.ex]) {
      const safe = escapeHtml(field);
      assert.equal(/[<>]/.test(safe), false, `Unescaped < oder > in Nachschlage-Eintrag ${entry.cmd}`);
    }
  }

  for (const lesson of LESSONS) {
    for (const task of lesson.tasks || []) {
      for (const field of [task.hint1, task.hint2, task.solution]) {
        const safe = escapeHtml(field);
        assert.equal(/[<>]/.test(safe), false, `Unescaped < oder > in Aufgabe ${task.id}`);
      }
    }
  }
});

test('Styleguide erkennt typische Verstöße und erlaubt Schrittnummern', () => {
  const vars = [
    { section: 'Input', name: 'start', type: 'Bool' },
    { section: 'Static', name: 'motor', type: 'Bool' },
    { section: 'Static', name: 'timer1', type: 'TON' },
    { section: 'Static', name: 'statSchritt', type: 'Int' },
    { section: 'Output', name: 'lampe', type: 'Bool' }
  ];
  const code = `
    IF #start THEN
      #timer1(IN := TRUE, PT := T#2s);
      #statSchritt := 10;
    END_IF;
    #lampe := TRUE;
    #lampe := FALSE;
  `;
  const plc = new SclPlc(vars, code);
  const warnings = checkStyleguide(vars, plc.ast);
  assert.ok(warnings.some((w) => w.includes('stat')));
  assert.ok(warnings.some((w) => w.includes('inst')));
  assert.ok(warnings.some((w) => w.includes('innerhalb eines IF')));
  assert.ok(warnings.some((w) => w.includes('2-mal geschrieben')));
  assert.ok(!warnings.some((w) => w.includes("Direkte Zahl '10'")));
});

test('Alle Aufgaben aller Lektionen (1–16): Musterlösung besteht Tests & hat 0 Styleguide-Warnungen', () => {
  for (const lesson of LESSONS) {
    if (!lesson.tasks || lesson.tasks.length === 0) continue;
    for (const task of lesson.tasks) {
      const results = runTaskTests(task, task.solution);
      for (const r of results) {
        assert.equal(r.ok, true, `Lektion ${lesson.id} Aufgabe ${task.id}: ${r.message}`);
      }
      const plc = new SclPlc(task.vars, task.solution, task.blocks || {});
      const warnings = checkStyleguide(task.vars, plc.ast, task.blocks || {});
      assert.deepEqual(
        warnings,
        [],
        `Lektion ${lesson.id} Aufgabe ${task.id} hat Styleguide-Warnungen: ${warnings.join(' | ')}`
      );
    }
  }
});

test('Aufräum-Aufgabe 2-2: Startcode besteht erst, wenn der Styleguide sauber ist', () => {
  const task = LESSONS.find((l) => l.id === 2).tasks.find((t) => t.id === '2-2');
  assert.equal(runTaskTests(task, task.starterCode).every((r) => r.ok), false);
  assert.equal(runTaskTests(task, task.solution).every((r) => r.ok), true);
});

test('Gespeicherter Stand: kaputte oder alte Daten legen die App nicht lahm', () => {
  const s1 = normalizeState({ completed: null, code: null, playgroundVars: [{ x: 1 }], font: 'riesig', lastLesson: 'x' });
  assert.deepEqual(s1.completed, {});
  assert.deepEqual(s1.code, {});
  assert.ok(s1.playgroundVars.length > 0 && s1.playgroundVars.every((v) => typeof v.name === 'string'));
  assert.equal(s1.font, 'normal');
  assert.equal(s1.lastLesson, 1);
  const s2 = normalizeState(null);
  assert.deepEqual(s2.completed, {});
  const s3 = normalizeState({ completed: { '1-1': true }, theme: 'dark' });
  assert.equal(s3.completed['1-1'], true);
  assert.equal(s3.theme, 'dark');
});
