import test from 'node:test';
import assert from 'node:assert/strict';
import { parseScl } from '../js/scl/parser.js';
import { SclPlc } from '../js/scl/runtime.js';
import { checkStyleguide, findInputWrites } from '../js/scl/styleguide.js';
import { generateTiaSclSource, toPascalCase, mapTiaType } from '../js/scl/tia-export.js';
import { LESSONS } from '../js/lessons/index.js';
import { REFERENCE_ENTRIES } from '../js/reference-data.js';
import { runTaskTests } from '../js/ui/testrunner.js';
import { escapeHtml } from '../js/ui/html.js';
import { taskLabel, formatTaskTitle } from '../js/ui/progress.js';
import { getCompletions } from '../js/ui/editor.js';
import { SNIPPET_GROUPS, findPlaceholders, suggestInstanceName } from '../js/ui/snippets.js';
import { buildFeedbackUrl, buildDetails, isPrefillReady, buildFormResponse, MAX_URL_LENGTH } from '../js/ui/feedback.js';
import {
  normalizeState,
  DEFAULT_PLAYGROUND_VARS,
  DEFAULT_PLAYGROUND_GLOBALS,
  DEFAULT_PLAYGROUND_CODE
} from '../js/storage.js';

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

  const okCode = `
    REGION Zeitsteuerung
      #instVerz(IN := #ein, PT := T#2s);
      #lampe := #instVerz.Q;
    END_REGION
  `;
  const plcOk = new SclPlc(vars, okCode);
  const warningsOk = checkStyleguide(vars, plcOk.ast);
  assert.deepEqual(warningsOk, []);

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
  // FC darf keine Startwerte in VAR_INPUT/VAR_OUTPUT haben (nur in VAR CONSTANT)
  assert.ok(exp131.content.includes('laengeMm : Int;'));
  assert.ok(!exp131.content.includes('laengeMm : Int := 150;'));
  assert.ok(exp131.content.includes('FAKTOR : Real := 0.1;'));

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
  // FB darf weiterhin Startwerte im VAR_INPUT haben
  assert.ok(exp133.content.includes('stoppAlle : Bool := TRUE;'));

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
  assert.ok(lesson15 && lesson15.tasks.length >= 3);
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
      const plc = new SclPlc(task.vars, task.solution, task.blocks || {}, [], task.udts || {});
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

test('Input-Überschreibung: Aufgabe 1-3 erkennt vertauschte Zuweisung mit Tipp & Zeilennummer', () => {
  const task13 = LESSONS.find((l) => l.id === 1).tasks.find((t) => t.id === '1-3');
  const badCode = '#hupe := #tasterHupe;\n#schalterLicht := #licht;';
  const resultsBad = runTaskTests(task13, badCode);
  const hintEntry = resultsBad.find(
    (r) =>
      !r.ok &&
      r.line === 2 &&
      r.message.includes("Eingang '#schalterLicht' wird hier überschrieben") &&
      r.message.includes("Meintest du '#licht := #schalterLicht;'")
  );
  assert.ok(hintEntry, 'Hinweis auf überschriebenen Eingang mit Korrekturvorschlag & Zeile 2 erwartet');

  const goodCodeSwappedOrder = '#licht := #schalterLicht;\n#hupe := #tasterHupe;';
  const resultsGood = runTaskTests(task13, goodCodeSwappedOrder);
  assert.equal(resultsGood.every((r) => r.ok), true);
});

test('findInputWrites: findet Inputs in IF und REGION, ignoriert InOut und Static', () => {
  const vars = [
    { section: 'Input', name: 'ein1', type: 'Bool' },
    { section: 'Input', name: 'ein2', type: 'Bool' },
    { section: 'InOut', name: 'durchgang', type: 'Bool' },
    { section: 'Static', name: 'statMerker', type: 'Bool' },
    { section: 'Output', name: 'ausgang', type: 'Bool' }
  ];
  const code = `
    IF #statMerker THEN
      #ein1 := #ausgang;
    END_IF;
    REGION Testbereich
      #ein2 := TRUE;
      #durchgang := TRUE;
      #statMerker := FALSE;
    END_REGION
  `;
  const plc = new SclPlc(vars, code);
  const writes = findInputWrites(vars, plc.ast);
  assert.equal(writes.length, 2);
  assert.equal(writes[0].name, 'ein1');
  assert.equal(writes[0].suggestion, '#ausgang := #ein1;');
  assert.equal(writes[1].name, 'ein2');
  assert.equal(writes[1].suggestion, null);
});

test('Statische Prüfung beim Übersetzen (Update 11c): Prüfungen a)–k) im nicht ausgeführten IF FALSE', () => {
  const blocks = {
    FC_Add: {
      kind: 'FC',
      vars: [
        { section: 'Input', name: 'a', type: 'Int' },
        { section: 'Output', name: 'sum', type: 'Int' }
      ],
      code: '#sum := #a + 1;'
    },
    FB_Sub: {
      kind: 'FB',
      vars: [
        { section: 'Input', name: 'ein', type: 'Bool' },
        { section: 'Output', name: 'out', type: 'Bool' }
      ],
      code: '#out := #ein;'
    }
  };
  const vars = [
    { section: 'Constant', name: 'MAX_WERT', type: 'Int', startValue: 10 },
    { section: 'Input', name: 'ein', type: 'Bool' },
    { section: 'Static', name: 'instT', type: 'TON' },
    { section: 'Static', name: 'instCtu', type: 'CTU' },
    { section: 'Static', name: 'instSub', type: 'FB_Sub' },
    { section: 'Static', name: 'statArr', type: 'Array[0..3] of Int' },
    { section: 'Output', name: 'lampe', type: 'Bool' },
    { section: 'Output', name: 'zahl', type: 'Int' },
    { section: 'Output', name: 'gross', type: 'DInt' },
    { section: 'Output', name: 'komma', type: 'Real' },
    { section: 'Output', name: 'zeit', type: 'Time' }
  ];

  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #lampe := #gibtsNicht;\nEND_IF;', blocks),
    (err) => err.line === 2 && /Die Variable '#gibtsNicht' existiert nicht in der Schnittstelle/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #MAX_WERT := 5;\nEND_IF;', blocks),
    (err) => err.line === 2 && /Konstante '#MAX_WERT' darf im Programm nicht verändert werden/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #lampe(IN := TRUE);\nEND_IF;', blocks),
    (err) => err.line === 2 && /'#lampe' ist kein Timer-, Zähler-, Flanken- oder FB-Baustein/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #instT(EIN := TRUE, PT := T#1s);\nEND_IF;', blocks),
    (err) =>
      err.line === 2 &&
      /Der Baustein #instT \(TON\) hat keinen Parameter 'EIN'/.test(err.message) &&
      /Erlaubt sind: IN, PT \(Eingänge\) und Q, ET \(Ausgänge\)/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #instT(IN := TRUE, Q := #lampe);\nEND_IF;', blocks),
    (err) => err.line === 2 && /'Q' ist ein Ausgang \(Output\)/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  FC_Add(falsch := 1, sum => #zahl);\nEND_IF;', blocks),
    (err) => err.line === 2 && /keinen Parameter namens 'falsch'/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  FC_GibtsNicht(a := 1);\nEND_IF;', blocks),
    (err) => err.line === 2 && /Der Baustein 'FC_GibtsNicht' existiert nicht/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #lampe := #instT.XY;\nEND_IF;', blocks),
    (err) => err.line === 2 && /'#instT' hat keinen Ausgang namens '\.XY'/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #lampe := #zahl.Q;\nEND_IF;', blocks),
    (err) => err.line === 2 && /'#zahl' ist kein Baustein/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #zahl := UNBEKANNT(1);\nEND_IF;', blocks),
    (err) => err.line === 2 && /Unbekannte Funktion 'UNBEKANNT'/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #zahl := LIMIT(MN := 0, IN := 5);\nEND_IF;', blocks),
    (err) => err.line === 2 && /In 'LIMIT\(\.\.\.\)' fehlt der Parameter 'MX'/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #statArr[5] := 1;\nEND_IF;', blocks),
    (err) => err.line === 2 && /Array-Index 5 liegt außerhalb von \[0\.\.3\]/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #zahl := #statArr[-1];\nEND_IF;', blocks),
    (err) => err.line === 2 && /Array-Index -1 liegt außerhalb von \[0\.\.3\]/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #zahl[0] := 1;\nEND_IF;', blocks),
    (err) => err.line === 2 && /'#zahl' ist kein Array/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #zahl := 10 / 0;\nEND_IF;', blocks),
    (err) => err.line === 2 && /Division durch 0 ist nicht erlaubt/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #zahl := 10 MOD 0;\nEND_IF;', blocks),
    (err) => err.line === 2 && /MOD durch 0 ist nicht erlaubt/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #zahl := 40000;\nEND_IF;', blocks),
    (err) => err.line === 2 && /Wert 40000 passt nicht in Int/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #lampe := 5;\nEND_IF;', blocks),
    (err) => err.line === 2 && /'#lampe' ist vom Typ Bool, der Ausdruck rechts liefert aber Int/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #zahl := TRUE;\nEND_IF;', blocks),
    (err) => err.line === 2 && /'#zahl' ist vom Typ Int, der Ausdruck rechts liefert aber Bool/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #zeit := 500;\nEND_IF;', blocks),
    (err) => err.line === 2 && /'#zeit' ist vom Typ Time, der Ausdruck rechts liefert aber Int/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #zahl := #komma;\nEND_IF;', blocks),
    (err) => err.line === 2 && /Nutze REAL_TO_INT/.test(err.message)
  );
});

test('Statische Prüfung (Update 11c): Erlaubte Typ-Zuweisungen übersetzen ohne Fehler', () => {
  const vars = [
    { section: 'Input', name: 'intWert', type: 'Int', startValue: 10 },
    { section: 'Input', name: 'realWert', type: 'Real', startValue: 3.7 },
    { section: 'Static', name: 'instT', type: 'TON' },
    { section: 'Static', name: 'instCtu', type: 'CTU' },
    { section: 'Output', name: 'dintOut', type: 'DInt' },
    { section: 'Output', name: 'realOut', type: 'Real' },
    { section: 'Output', name: 'intOut', type: 'Int' },
    { section: 'Output', name: 'lampe', type: 'Bool' },
    { section: 'Output', name: 'zeit', type: 'Time' }
  ];
  const code = `
    #dintOut := #intWert;
    #realOut := #intWert;
    #intOut := REAL_TO_INT(#realWert);
    #lampe := #intWert > 5;
    #zeit := T#2s;
    #lampe := #instT.Q;
    #intOut := #instCtu.CV;
  `;
  assert.doesNotThrow(() => new SclPlc(vars, code));
});

test('Sicherheitsnetz (Update 11c): Alle Musterlösungen, übersetzbare Startcodes, Nachschlage-Beispiele & Spielwiese übersetzen fehlerfrei', () => {
  for (const lesson of LESSONS) {
    for (const task of lesson.tasks || []) {
      assert.doesNotThrow(
        () => new SclPlc(task.vars, task.solution, task.blocks || {}, [], task.udts || {}),
        `Musterlösung von ${task.id} muss fehlerfrei übersetzen`
      );
      if (task.starterCode && !task.starterCode.includes('___')) {
        const declared = new Set(task.vars.map((v) => v.name));
        let syntaxOk = true;
        try {
          parseScl(task.starterCode, declared);
        } catch {
          syntaxOk = false;
        }
        if (syntaxOk) {
          assert.doesNotThrow(
            () => new SclPlc(task.vars, task.starterCode, task.blocks || {}, [], task.udts || {}),
            `Übersetzbarer Startcode von ${task.id} muss weiterhin fehlerfrei übersetzen`
          );
        }
      }
    }
  }

  assert.doesNotThrow(
    () => new SclPlc(DEFAULT_PLAYGROUND_VARS, DEFAULT_PLAYGROUND_CODE, {}, DEFAULT_PLAYGROUND_GLOBALS),
    'DEFAULT_PLAYGROUND_CODE muss fehlerfrei übersetzen'
  );

  const refBlocks = {
    FC_Umrechnen: {
      kind: 'FC',
      vars: [
        { section: 'Input', name: 'wertMm', type: 'Int' },
        { section: 'Output', name: 'wertCm', type: 'Real' }
      ],
      code: '#wertCm := INT_TO_REAL(#wertMm) * 0.1;'
    },
    FC_ZaehlImpuls: {
      kind: 'FC',
      vars: [
        { section: 'Input', name: 'freigabe', type: 'Bool' },
        { section: 'InOut', name: 'zaehler', type: 'Int' }
      ],
      code: 'IF #freigabe THEN #zaehler := #zaehler + 1; END_IF;'
    },
    FB_Motor: {
      kind: 'FB',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool' },
        { section: 'Input', name: 'stopp', type: 'Bool' },
        { section: 'Output', name: 'motor', type: 'Bool' }
      ],
      code: '#motor := #start AND #stopp;'
    }
  };
  const refGlobals = [
    { name: 'Sensor_End', section: 'Input', type: 'Bool' },
    { name: 'Motor_Band', section: 'Output', type: 'Bool' }
  ];
  const refVars = [
    { section: 'Input', name: 'taster', type: 'Bool' },
    { section: 'Input', name: 'freigabe', type: 'Bool' },
    { section: 'Input', name: 'ein', type: 'Bool' },
    { section: 'Input', name: 'start', type: 'Bool' },
    { section: 'Input', name: 'stopp', type: 'Bool' },
    { section: 'Input', name: 'stoerung1', type: 'Bool' },
    { section: 'Input', name: 'stoerung2', type: 'Bool' },
    { section: 'Input', name: 'einfahrt', type: 'Bool' },
    { section: 'Input', name: 'ausfahrt', type: 'Bool' },
    { section: 'Input', name: 'reset', type: 'Bool' },
    { section: 'Input', name: 'takt', type: 'Bool' },
    { section: 'Input', name: 'anzahl', type: 'Int' },
    { section: 'Input', name: 'fuellstand', type: 'Int' },
    { section: 'Input', name: 'teile', type: 'Int' },
    { section: 'Input', name: 'rohWert', type: 'Int' },
    { section: 'Input', name: 'sollwert', type: 'Int' },
    { section: 'Input', name: 'soll', type: 'Real' },
    { section: 'Input', name: 'ist', type: 'Real' },
    { section: 'Input', name: 'stundenReal', type: 'Real' },
    { section: 'Input', name: 'laengeMm', type: 'Int' },
    { section: 'Constant', name: 'MAX_STAND', type: 'Int', startValue: 80 },
    { section: 'Constant', name: 'PRO_KISTE', type: 'Int', startValue: 6 },
    { section: 'Constant', name: 'MAX_PLAETZE', type: 'Int', startValue: 10 },
    { section: 'Static', name: 'statEin', type: 'Bool' },
    { section: 'Static', name: 'statMotor', type: 'Bool' },
    { section: 'Static', name: 'statFreigabe', type: 'Bool' },
    { section: 'Static', name: 'statLicht', type: 'Bool' },
    { section: 'Static', name: 'statSchritt', type: 'Int' },
    { section: 'Static', name: 'statStand', type: 'Int' },
    { section: 'Static', name: 'statWerte', type: 'Array[0..9] of Int' },
    { section: 'Static', name: 'statMesswerte', type: 'Array[0..3] of Int' },
    { section: 'Static', name: 'instTimer', type: 'TON' },
    { section: 'Static', name: 'instKurz', type: 'TON' },
    { section: 'Static', name: 'instLang', type: 'TON' },
    { section: 'Static', name: 'instNachlauf', type: 'TOF' },
    { section: 'Static', name: 'instParkhaus', type: 'CTUD' },
    { section: 'Static', name: 'instFlanke', type: 'R_TRIG' },
    { section: 'Static', name: 'instMotor1', type: 'FB_Motor' },
    { section: 'Temp', name: 'tempStueck', type: 'Int' },
    { section: 'Temp', name: 'tempGewicht', type: 'Real' },
    { section: 'Temp', name: 'tempNorm', type: 'Real' },
    { section: 'Temp', name: 'temp1', type: 'Int' },
    { section: 'Temp', name: 'temp2', type: 'Int' },
    { section: 'Temp', name: 'tempMotor', type: 'Bool' },
    { section: 'Temp', name: 'tempLampe', type: 'Bool' },
    { section: 'Temp', name: 'tempSumme', type: 'Int' },
    { section: 'Temp', name: 'tempI', type: 'Int' },
    { section: 'Temp', name: 'tempIndex', type: 'Int' },
    { section: 'Output', name: 'lampe', type: 'Bool' },
    { section: 'Output', name: 'motor', type: 'Bool' },
    { section: 'Output', name: 'stoerLampe', type: 'Bool' },
    { section: 'Output', name: 'alarmVoll', type: 'Bool' },
    { section: 'Output', name: 'nichtNull', type: 'Bool' },
    { section: 'Output', name: 'foerderband', type: 'Bool' },
    { section: 'Output', name: 'voll', type: 'Bool' },
    { section: 'Output', name: 'leer', type: 'Bool' },
    { section: 'Output', name: 'ergebnisReal', type: 'Real' },
    { section: 'Output', name: 'gerundet', type: 'Int' },
    { section: 'Output', name: 'volleKisten', type: 'Int' },
    { section: 'Output', name: 'restTeile', type: 'Int' },
    { section: 'Output', name: 'prozent', type: 'Real' },
    { section: 'Output', name: 'sollBegrenzt', type: 'Int' },
    { section: 'Output', name: 'kleinster', type: 'Int' },
    { section: 'Output', name: 'groesster', type: 'Int' },
    { section: 'Output', name: 'abweichung', type: 'Real' },
    { section: 'Output', name: 'ganzeStunden', type: 'DInt' },
    { section: 'Output', name: 'laufzeit', type: 'Time' },
    { section: 'Output', name: 'belegt', type: 'Int' },
    { section: 'Output', name: 'laengeCm', type: 'Real' },
    { section: 'Output', name: 'aktuell', type: 'Int' }
  ];

  for (const entry of REFERENCE_ENTRIES) {
    assert.doesNotThrow(
      () => new SclPlc(refVars.concat(entry.vars || []), entry.ex, refBlocks, refGlobals, entry.udts || {}),
      `Nachschlage-Beispiel '${entry.cmd}' muss fehlerfrei übersetzen`
    );
  }
});

test('Aufgabennummern (Teil 5): taskLabel, formatTaskTitle & eindeutige task.id im gesamten Kurs', () => {
  assert.equal(taskLabel({ id: '1-3' }), '1.3');
  assert.equal(taskLabel({ id: '16-2' }), '16.2');
  assert.equal(formatTaskTitle({ id: '1-3', level: 'Aufgabe 3 (Selbst schreiben)' }), 'Aufgabe 1.3 – Selbst schreiben');

  const seen = new Set();
  for (const lesson of LESSONS) {
    for (const task of lesson.tasks || []) {
      assert.match(task.id, /^\d+-\d+$/, `Ungültiges task.id-Format: ${task.id}`);
      const [lessonPrefix] = task.id.split('-');
      assert.equal(Number(lessonPrefix), lesson.id, `task.id '${task.id}' passt nicht zu Lektion ${lesson.id}`);
      assert.equal(seen.has(task.id), false, `Doppelte task.id gefunden: ${task.id}`);
      seen.add(task.id);
    }
  }
});

test('Impuls-Timer TP: kurzer Impuls (PT <= Zykluszeit) kommt mindestens einen Zyklus an', () => {
  const vars = [
    { section: 'Input', name: 'taster', type: 'Bool' },
    { section: 'Static', name: 'instImpuls', type: 'TP' },
    { section: 'Output', name: 'lampe', type: 'Bool' }
  ];
  const code = `
    #instImpuls(IN := #taster, PT := T#50ms);
    #lampe := #instImpuls.Q;
  `;
  const plc = new SclPlc(vars, code);
  plc.setInput('taster', true);
  plc.step(50);
  assert.equal(plc.getValue('lampe'), true);
  plc.setInput('taster', false);
  plc.step(50);
  assert.equal(plc.getValue('lampe'), false);
});

test('Autovervollständigung (Update 13): getCompletions für #, ., ", (, Schlüsselwörter & Kommentare', () => {
  const ctx = {
    vars: [
      { section: 'Input', name: 'start', type: 'Bool' },
      { section: 'Static', name: 'statMotor', type: 'Bool' },
      { section: 'Static', name: 'instTimer', type: 'TON' },
      { section: 'Static', name: 'instUd', type: 'CTUD' },
      { section: 'InstanceDB', name: 'instBandDB', type: 'FB_Motor' }
    ],
    globals: [
      { section: 'Input', name: 'Sensor_End', address: '%I0.0', type: 'Bool' },
      { section: 'Output', name: 'Motor_Band', address: '%Q0.0', type: 'Bool' }
    ],
    blocks: {
      FC_Rechnen: {
        kind: 'FC',
        vars: [
          { section: 'Input', name: 'wert', type: 'Int' },
          { section: 'Output', name: 'erg', type: 'Real' }
        ]
      }
    }
  };

  // "#sta" -> statMotor (und "beginnt mit" vor "enthält")
  const cVar = getCompletions('#sta', 4, ctx);
  assert.ok(cVar.some((x) => x.label === '#statMotor' && x.detail === 'Static · Bool'));
  assert.ok(cVar.some((x) => x.label === '#start'));
  assert.equal(getCompletions('#stat', 5, ctx)[0].label, '#statMotor');
  // "beginnt mit" vor "enthält": bei "#t" kommt nichts, was nur "t" enthält, vor Treffern am Anfang
  const cOrder = getCompletions('#mot', 4, ctx).map((x) => x.label);
  assert.deepEqual(cOrder, ['#statMotor']);

  // "#instTimer." -> Q, ET
  const cTon = getCompletions('#instTimer.', 11, ctx).map((x) => x.label);
  assert.deepEqual(cTon, ['Q', 'ET']);

  // "#instUd." -> QU, QD, CV
  const cCtud = getCompletions('#instUd.', 8, ctx).map((x) => x.label);
  assert.deepEqual(cCtud, ['QU', 'QD', 'CV']);

  // '"' -> globale Variablen, Instanz-DBs & FCs
  const cGlob = getCompletions('"', 1, ctx).map((x) => x.label);
  assert.ok(cGlob.includes('"Sensor_End"'));
  assert.ok(cGlob.includes('"Motor_Band"'));
  assert.ok(cGlob.includes('"instBandDB"'));
  assert.ok(cGlob.includes('"FC_Rechnen"'));

  // "#instTimer(" -> Schablone mit IN und PT
  const cTpl = getCompletions('#instTimer(', 11, ctx);
  assert.equal(cTpl.length, 1);
  assert.ok(cTpl[0].insert.includes('IN :=') && cTpl[0].insert.includes('PT :='));

  // "EN" -> END_IF, END_CASE, ...
  const cKw = getCompletions('EN', 2, ctx).map((x) => x.label);
  assert.ok(cKw.includes('END_IF') && cKw.includes('END_CASE') && cKw.includes('END_REGION'));

  // Keine Vorschläge in // Kommentar, (* Blockkommentar *) oder hinter T#
  assert.deepEqual(getCompletions('// #sta', 7, ctx), []);
  assert.deepEqual(getCompletions('(* #sta', 7, ctx), []);
  assert.deepEqual(getCompletions('T#2s', 4, ctx), []);
});

test('Snippets (Update 13): findPlaceholders & suggestInstanceName', () => {
  const sample = 'IF _bedingung_ THEN\n  #out := INT_TO_REAL(_wert_);\nEND_IF;';
  const phs = findPlaceholders(sample);
  assert.deepEqual(
    phs.map((p) => p.name),
    ['bedingung', 'wert']
  );
  assert.equal(sample.slice(phs[0].start, phs[0].end), '_bedingung_');
  assert.equal(sample.slice(phs[1].start, phs[1].end), '_wert_');

  assert.equal(suggestInstanceName('TON', []), 'instTon1');
  assert.equal(suggestInstanceName('TON', [{ name: 'instTon1' }]), 'instTon2');
  assert.equal(suggestInstanceName('R_TRIG', []), 'instRTrig1');
});

test('Snippets (Update 13): Alle 40 Klick-Felder übersetzen fehlerfrei (inkl. 0 Styleguide-Warnungen für Steuerung & Timer)', () => {
  const vars = [
    { section: 'Input', name: 'ein', type: 'Bool' },
    { section: 'Input', name: 'ein2', type: 'Bool' },
    { section: 'Input', name: 'zahl', type: 'Int' },
    { section: 'Input', name: 'komma', type: 'Real' },
    { section: 'Constant', name: 'MAX_WERT', type: 'Int', startValue: 10 },
    { section: 'Constant', name: 'MAX_REAL', type: 'Real', startValue: 100.0 },
    { section: 'Static', name: 'statSchritt', type: 'Int' },
    { section: 'Static', name: 'statHilf', type: 'Bool' },
    { section: 'Static', name: 'instTon1', type: 'TON' },
    { section: 'Static', name: 'instTof1', type: 'TOF' },
    { section: 'Static', name: 'instTp1', type: 'TP' },
    { section: 'Static', name: 'instCtu1', type: 'CTU' },
    { section: 'Static', name: 'instCtd1', type: 'CTD' },
    { section: 'Static', name: 'instCtud1', type: 'CTUD' },
    { section: 'Static', name: 'instRTrig1', type: 'R_TRIG' },
    { section: 'Static', name: 'instFTrig1', type: 'F_TRIG' },
    { section: 'Temp', name: 'tempI', type: 'Int' },
    { section: 'Output', name: 'lampe', type: 'Bool' },
    { section: 'Output', name: 'intOut', type: 'Int' },
    { section: 'Output', name: 'dintOut', type: 'DInt' },
    { section: 'Output', name: 'realOut', type: 'Real' },
    { section: 'Output', name: 'zeitOut', type: 'Time' }
  ];

  const fbInstByType = {
    TON: 'instTon1',
    TOF: 'instTof1',
    TP: 'instTp1',
    CTU: 'instCtu1',
    CTD: 'instCtd1',
    CTUD: 'instCtud1',
    R_TRIG: 'instRTrig1',
    F_TRIG: 'instFTrig1'
  };

  function fillSnippet(sn) {
    const map = {
      bedingung: '#ein',
      variable: '#statSchritt',
      zaehler: '#tempI',
      start: '0',
      ende: '#MAX_WERT',
      anweisung: '#statHilf := TRUE;',
      anweisung2: '#statHilf := FALSE;',
      sonst: '#statSchritt := 0;',
      titel: 'Testbereich',
      ausdruck: '#ein',
      instanz: fbInstByType[sn.fbType] || 'instTon1',
      ein: '#ein',
      zaehlen: '#ein',
      reset: '#ein2',
      laden: '#ein2',
      hoch: '#ein',
      runter: '#ein2',
      sollwert: '#MAX_WERT',
      signal: '#ein',
      min: sn.id === 'fn-scalex' ? '0.0' : '0',
      max: sn.id === 'fn-scalex' ? '#MAX_REAL' : '#MAX_WERT',
      wert: sn.id === 'fn-scalex' ? '#komma' : '#zahl',
      wert1: '#zahl',
      wert2: '#MAX_WERT',
      komma: '#komma',
      ganzzahl: '#zahl',
      teiler: '#MAX_WERT',
      kommentar: 'Testkommentar',
      baustein: 'FbTest',
      funktion: 'Testfunktion',
      autor: 'TE25a',
      zeit: '2s'
    };

    let code = sn.insert;
    for (const [k, v] of Object.entries(map)) {
      code = code.replaceAll(`_${k}_`, v);
    }

    // Fragmente in minimalen gültigen SCL-Rahmen einbetten
    if (sn.id === 'elsif') return `IF #ein THEN\n  #statHilf := TRUE;\n${code}\nEND_IF;`;
    if (sn.id === 'exit') return `FOR #tempI := 0 TO #MAX_WERT DO\n  ${code}\nEND_FOR;`;
    if (sn.id === 'op-assign') return `#lampe ${code}#ein;`;
    if (['op-and', 'op-or', 'op-xor'].includes(sn.id)) return `#lampe := #ein ${code}#ein2;`;
    if (sn.id === 'op-not') return `#lampe := ${code}#ein;`;
    if (['op-eq', 'op-neq', 'op-lt', 'op-gt', 'op-lte', 'op-gte'].includes(sn.id)) return `#lampe := #zahl ${code}#MAX_WERT;`;
    if (sn.id === 'op-parens') return `#lampe := ${code};`;
    if (['fn-normx', 'fn-scalex', 'fn-int2real'].includes(sn.id)) return `#realOut := ${code};`;
    if (sn.id === 'fn-trunc') return `#dintOut := ${code};`;
    if (['fn-limit', 'fn-min', 'fn-max', 'fn-abs', 'fn-real2int'].includes(sn.id)) return `#intOut := ${code};`;
    if (sn.id === 'op-mod') return `#intOut := #zahl ${code};`;
    if (sn.id === 'misc-time') return `#zeitOut := ${code};`;
    return code;
  }

  let totalCount = 0;
  for (const grp of SNIPPET_GROUPS) {
    for (const sn of grp.items) {
      totalCount++;
      const testCode = fillSnippet(sn);
      assert.equal(
        findPlaceholders(testCode).length,
        0,
        `Unersetzter Platzhalter in Snippet '${sn.id}': ${testCode}`
      );
      const plc = new SclPlc(vars, testCode);
      if (grp.id === 'control' || grp.id === 'timers') {
        const warnings = checkStyleguide(vars, plc.ast);
        assert.deepEqual(
          warnings,
          [],
          `Snippet '${sn.id}' erzeugt Styleguide-Warnungen: ${warnings.join(' | ')}`
        );
      }
    }
  }
  assert.ok(totalCount >= 40, `Erwartet wurden mind. 40 Snippets, gefunden: ${totalCount}`);
});
test('Bool mit 1/0 wie im TIA Portal (Zuweisung, Vergleich, Timer-Eingang)', () => {
  const vars = [
    { section: 'Input', name: 'a', type: 'Bool' },
    { section: 'Static', name: 'instT', type: 'TON' },
    { section: 'Output', name: 'q1', type: 'Bool' },
    { section: 'Output', name: 'q0', type: 'Bool' },
    { section: 'Output', name: 'qCmp', type: 'Bool' },
    { section: 'Output', name: 'qNe', type: 'Bool' },
    { section: 'Output', name: 'qT', type: 'Bool' }
  ];
  const plc = new SclPlc(vars, '#q1 := 1;\n#q0 := 0;\n#qCmp := #a = 1;\n#qNe := #a <> 0;\n#instT(IN := 1, PT := T#200ms);\n#qT := #instT.Q;');
  plc.setInput('a', true);
  plc.step(100);
  assert.equal(plc.getValue('q1'), true);
  assert.equal(plc.getValue('q0'), false);
  assert.equal(plc.getValue('qCmp'), true);
  assert.equal(plc.getValue('qNe'), true);
  plc.setInput('a', false);
  plc.step(100); plc.step(100);
  assert.equal(plc.getValue('qCmp'), false);
  assert.equal(plc.getValue('qNe'), false);
  assert.equal(plc.getValue('qT'), true);
  // Andere Zahlen bleiben für Bool verboten (wie im TIA Portal)
  assert.throws(() => new SclPlc(vars, '#q1 := 2;'), /Typ Bool/);
});

test('Fehler melden: vorausgefüllte Google-Formular-Adresse', () => {
  const cfg = {
    url: 'https://docs.google.com/forms/d/e/TEST/viewform',
    fields: { art: 'entry.1', bereich: 'entry.2', kurz: 'entry.3', details: 'entry.4', datum: 'entry.5' },
    options: { art: ['Fehler melden'], bereich: ['Übung'] }
  };
  // Ohne Feldnummern: keine Vorausfüllung
  assert.equal(buildFeedbackUrl({ ...cfg, fields: { art: '', bereich: '', kurz: '', details: '' } }, {}), null);
  assert.equal(isPrefillReady(cfg), true);

  const url = buildFeedbackUrl(cfg, {
    art: 'Fehler melden', bereich: 'Übung', kurz: 'Aufgabe 4.1: Taster & "Lampe" #1',
    details: 'Zeile 1\nZeile 2 ä ö ü', datum: '2026-12-12'
  });
  assert.ok(url.startsWith(cfg.url + '?usp=pp_url&'));
  const q = new URL(url).searchParams;
  assert.equal(q.get('entry.1'), 'Fehler melden');
  assert.equal(q.get('entry.2'), 'Übung');
  assert.equal(q.get('entry.3'), 'Aufgabe 4.1: Taster & "Lampe" #1');
  assert.equal(q.get('entry.4'), 'Zeile 1\nZeile 2 ä ö ü');
  assert.equal(q.get('entry.5'), '2026-12-12');

  // Sehr langer Code wird gekürzt, Adresse bleibt unter der Grenze
  const long = buildFeedbackUrl(cfg, { art: 'Fehler melden', bereich: 'Übung', kurz: 'lang', details: buildDetails('x', 'ä'.repeat(20000), 20000) });
  assert.ok(long.length <= MAX_URL_LENGTH, `Länge ${long.length}`);
  assert.equal(new URL(long).searchParams.get('entry.3'), 'lang');
  assert.ok(buildDetails('', 'A'.repeat(5000)).includes('…(gekürzt)'));
});

test('Fehler melden: direktes Absenden an Google (formResponse, Datum getrennt)', () => {
  const cfg = {
    url: 'https://docs.google.com/forms/d/e/TEST/viewform',
    fields: { art: 'entry.1', bereich: 'entry.2', kurz: 'entry.3', details: 'entry.4', datum: 'entry.5' }
  };
  assert.equal(buildFormResponse({ ...cfg, fields: { art: '' } }, {}), null);
  const r = buildFormResponse(cfg, { art: 'Fehler melden', bereich: 'Übung', kurz: 'Kurz', details: 'Lang & "x"', datum: '2026-03-07' });
  assert.equal(r.url, 'https://docs.google.com/forms/d/e/TEST/formResponse');
  assert.equal(r.body.get('entry.1'), 'Fehler melden');
  assert.equal(r.body.get('entry.2'), 'Übung');
  assert.equal(r.body.get('entry.4'), 'Lang & "x"');
  assert.equal(r.body.get('entry.5_year'), '2026');
  assert.equal(r.body.get('entry.5_month'), '3');
  assert.equal(r.body.get('entry.5_day'), '7');
});

test("':=' in Bedingungen wird verständlich gemeldet (statt 'fehlt THEN')", () => {
  for (const [src, kw] of [
    ['IF #a := 1 THEN\n#b := TRUE;\nEND_IF;', 'IF'],
    ['IF #a = 0 THEN\n#b := TRUE;\nELSIF #a := 1 THEN\n#b := FALSE;\nEND_IF;', 'ELSIF'],
    ['WHILE #a := 1 DO\nEND_WHILE;', 'WHILE']
  ]) {
    assert.throws(() => parseScl(src), (e) => e.message.includes(`${kw}-Bedingung wird verglichen`) && !e.message.includes('THEN'));
  }
});
test('UDT (Update 19A): Felder lesen & schreiben inkl. Startwerte und Bool = 1/0', () => {
  const udts = {
    typMotor: [
      { name: 'laeuft', type: 'Bool' },
      { name: 'drehzahl', type: 'Int', startValue: 100 },
      { name: 'temperatur', type: 'Real', startValue: 22.5 }
    ]
  };
  const vars = [
    { section: 'Static', name: 'statMotor', type: '"typMotor"' },
    { section: 'Temp', name: 'tempDrehzahl', type: 'Int' },
    { section: 'Output', name: 'outLaeuft', type: 'Bool' },
    { section: 'Output', name: 'outDrehzahl', type: 'Int' },
    { section: 'Output', name: 'outTemp', type: 'Real' }
  ];
  const code = `
    #statMotor.laeuft := 1;
    #tempDrehzahl := #statMotor.drehzahl + 10;
    #statMotor.drehzahl := #tempDrehzahl;
    #outLaeuft := #statMotor.laeuft;
    #outDrehzahl := #statMotor.drehzahl;
    #outTemp := #statMotor.temperatur;
  `;
  const plc = new SclPlc(vars, code, {}, [], udts);
  plc.step();
  assert.equal(plc.getValue('outLaeuft'), true);
  assert.equal(plc.getValue('outDrehzahl'), 110);
  assert.equal(plc.getValue('outTemp'), 22.5);
});

test('UDT (Update 19A): Array of Struct mit FOR-Schleife und konstantem Index in IF', () => {
  const udts = {
    typMotor: [
      { name: 'laeuft', type: 'Bool' },
      { name: 'temperatur', type: 'Real', startValue: 20.0 }
    ]
  };
  const vars = [
    { section: 'Input', name: 'freigabe', type: 'Bool', startValue: true },
    { section: 'Constant', name: 'MAX_TEMP', type: 'Real', startValue: 75.0 },
    { section: 'Static', name: 'statMotoren', type: 'Array[0..2] of "typMotor"' },
    { section: 'Temp', name: 'tempI', type: 'Int' },
    { section: 'Output', name: 'alleAn', type: 'Bool' },
    { section: 'Output', name: 'alarmHeiss', type: 'Bool' }
  ];
  const code = `
    FOR #tempI := 0 TO 2 DO
      #statMotoren[#tempI].laeuft := #freigabe;
    END_FOR;
    #statMotoren[2].temperatur := 82.5;
    #alleAn := #statMotoren[0].laeuft AND #statMotoren[1].laeuft AND #statMotoren[2].laeuft;
    IF #statMotoren[2].temperatur > #MAX_TEMP THEN
      #alarmHeiss := TRUE;
    END_IF;
  `;
  const plc = new SclPlc(vars, code, {}, [], udts);
  plc.step();
  assert.equal(plc.getValue('alleAn'), true);
  assert.equal(plc.getValue('alarmHeiss'), true);
});

test('UDT (Update 19A): Ganze Struktur kopieren erzeugt echte tiefe Kopie', () => {
  const udts = {
    typMotor: [
      { name: 'laeuft', type: 'Bool' },
      { name: 'drehzahl', type: 'Int', startValue: 0 }
    ]
  };
  const vars = [
    { section: 'Static', name: 'statMotorA', type: '"typMotor"' },
    { section: 'Static', name: 'statMotorB', type: '"typMotor"' },
    { section: 'Output', name: 'drehzahlA', type: 'Int' },
    { section: 'Output', name: 'drehzahlB', type: 'Int' }
  ];
  const code = `
    #statMotorA.drehzahl := 1500;
    #statMotorB := #statMotorA;
    #statMotorA.drehzahl := 500;
    #drehzahlA := #statMotorA.drehzahl;
    #drehzahlB := #statMotorB.drehzahl;
  `;
  const plc = new SclPlc(vars, code, {}, [], udts);
  plc.step();
  assert.equal(plc.getValue('drehzahlA'), 500);
  assert.equal(plc.getValue('drehzahlB'), 1500);
});

test('UDT (Update 19A): Temp-Struktur wird jeden Zyklus auf Startwerte zurückgesetzt', () => {
  const udts = {
    typMotor: [
      { name: 'drehzahl', type: 'Int', startValue: 50 }
    ]
  };
  const vars = [
    { section: 'Input', name: 'aendern', type: 'Bool', startValue: true },
    { section: 'Temp', name: 'tempMotor', type: '"typMotor"' },
    { section: 'Output', name: 'erg', type: 'Int' }
  ];
  const code = `
    IF #aendern THEN
      #tempMotor.drehzahl := 999;
    END_IF;
    #erg := #tempMotor.drehzahl;
  `;
  const plc = new SclPlc(vars, code, {}, [], udts);
  plc.step();
  assert.equal(plc.getValue('erg'), 999);

  plc.setInput('aendern', false);
  plc.step();
  assert.equal(plc.getValue('erg'), 50);
});

test('UDT (Update 19A): Statische Fehler – unbekanntes Feld, Punkt an Nicht-Struktur, unbekannter Typ', () => {
  const udts = {
    typMotor: [{ name: 'drehzahl', type: 'Int', startValue: 0 }]
  };
  const vars = [
    { section: 'Static', name: 'statMotor', type: '"typMotor"' },
    { section: 'Static', name: 'statZahl', type: 'Int' },
    { section: 'Output', name: 'outInt', type: 'Int' }
  ];

  // Unbekanntes Feld in Zeile 3
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  // Zeile 2\n  #outInt := #statMotor.drehzal;\nEND_IF;', {}, [], udts),
    (err) => err.line === 3 && err.message === 'Zeile 3: Der Datentyp "typMotor" hat kein Feld \'drehzal\'.'
  );

  // Punkt an Nicht-Struktur (schreibend)
  assert.throws(
    () => new SclPlc(vars, 'IF FALSE THEN\n  #statZahl.drehzahl := 1;\nEND_IF;', {}, [], udts),
    (err) => err.line === 2 && /keine Struktur/.test(err.message)
  );

  // Unbekannter Datentyp in vars (direkt und im Array)
  assert.throws(
    () => new SclPlc([{ section: 'Static', name: 'statX', type: '"typGibtsNicht"' }], '', {}, [], udts),
    /Datentyp "typGibtsNicht".*nicht bekannt/
  );
  assert.throws(
    () => new SclPlc([{ section: 'Static', name: 'statArr', type: 'Array[0..2] of "typGibtsNicht"' }], '', {}, [], udts),
    /typGibtsNicht.*nicht bekannt/
  );
});

test('UDT (Update 19A): Statische Fehler – verschiedene Strukturtypen, Struktur vs. Skalar, Feld-Typprüfung & Array-Grenzen', () => {
  const udts = {
    typMotor: [
      { name: 'laeuft', type: 'Bool' },
      { name: 'drehzahl', type: 'Int' },
      { name: 'temperatur', type: 'Real' }
    ],
    typVentil: [
      { name: 'offen', type: 'Bool' }
    ]
  };
  const vars = [
    { section: 'Static', name: 'statMotor', type: '"typMotor"' },
    { section: 'Static', name: 'statVentil', type: '"typVentil"' },
    { section: 'Static', name: 'statMotoren', type: 'Array[0..2] of "typMotor"' },
    { section: 'Output', name: 'outInt', type: 'Int' }
  ];

  // Strukturen verschiedenen Typs zuweisen
  assert.throws(
    () => new SclPlc(vars, '#statMotor := #statVentil;', {}, [], udts),
    (err) => err.line === 1 && /"typMotor".*"typVentil"/.test(err.message)
  );

  // Struktur an einfachen Typ zuweisen
  assert.throws(
    () => new SclPlc(vars, '#outInt := #statMotor;', {}, [], udts),
    (err) => err.line === 1 && /Struktur vom Typ "typMotor"/.test(err.message)
  );

  // Einfachen Typ an Struktur zuweisen
  assert.throws(
    () => new SclPlc(vars, '#statMotor := 5;', {}, [], udts),
    (err) => err.line === 1 && /Struktur vom Typ "typMotor"/.test(err.message)
  );

  // Real -> Int auf Struktur-Feld verboten
  assert.throws(
    () => new SclPlc(vars, '#statMotor.drehzahl := #statMotor.temperatur;', {}, [], udts),
    (err) => err.line === 1 && /REAL_TO_INT/.test(err.message)
  );

  // Array-Index außerhalb der Grenzen bei Array of "typMotor"
  assert.throws(
    () => new SclPlc(vars, '#statMotoren[3].laeuft := TRUE;', {}, [], udts),
    (err) => err.line === 1 && /Array-Index 3 liegt außerhalb von \[0\.\.2\]/.test(err.message)
  );
});

test('Bestandsfunktionen (v29): Bool = 1/0 Vergleich und := in IF/WHILE-Bedingung abgelehnt', () => {
  const vars = [
    { section: 'Input', name: 'a', type: 'Bool', startValue: true },
    { section: 'Output', name: 'erg', type: 'Bool' }
  ];
  const plc = new SclPlc(vars, '#erg := (#a = 1);');
  plc.step();
  assert.equal(plc.getValue('erg'), true);

  assert.throws(
    () => new SclPlc(vars, 'IF #a := TRUE THEN\n  #erg := TRUE;\nEND_IF;'),
    (err) => err.line === 1 && /In der IF-Bedingung wird verglichen, nicht zugewiesen/.test(err.message)
  );
  assert.throws(
    () => new SclPlc(vars, 'WHILE #a := 0 DO\n  #erg := TRUE;\nEND_WHILE;'),
    (err) => err.line === 1 && /In der WHILE-Bedingung wird verglichen, nicht zugewiesen/.test(err.message)
  );
});

test('TIA-Export (Update 19A): TYPE-Block vor FB inkl. Startwerten und Array of "typMotor"', () => {
  const udts = {
    typMotor: [
      { name: 'laeuft', type: 'Bool' },
      { name: 'drehzahl', type: 'Int', startValue: 0 },
      { name: 'temperatur', type: 'Real' }
    ]
  };
  const vars = [
    { section: 'Static', name: 'statMotor', type: '"typMotor"' },
    { section: 'Static', name: 'statMotoren', type: 'Array[0..2] of "typMotor"' },
    { section: 'Output', name: 'ok', type: 'Bool' }
  ];
  const res = generateTiaSclSource({
    blockName: 'FbMotoren',
    vars,
    code: '#ok := #statMotor.laeuft;',
    udts
  });

  const idxType = res.content.indexOf('TYPE "typMotor"');
  const idxFb = res.content.indexOf('FUNCTION_BLOCK "FbMotoren"');
  assert.ok(idxType >= 0, 'TYPE "typMotor" muss exportiert werden');
  assert.ok(idxFb > idxType, 'TYPE "typMotor" muss vor dem FUNCTION_BLOCK stehen');
  assert.ok(res.content.includes('STRUCT\r\n      laeuft : Bool;\r\n      drehzahl : Int := 0;\r\n      temperatur : Real;\r\n   END_STRUCT;\r\nEND_TYPE'));
  assert.ok(res.content.includes('statMotor : "typMotor";'));
  assert.ok(res.content.includes('statMotoren : Array[0..2] of "typMotor";'));
});
test('UDT: Aufgabe mit udts läuft über den Testrunner (Verkabelung App)', () => {
  const task = {
    id: 'x-udt',
    udts: { typBand: [{ name: 'laeuft', type: 'Bool' }, { name: 'stoerung', type: 'Bool' }] },
    vars: [
      { section: 'Input', name: 'freigabe', type: 'Bool', ui: 'switch' },
      { section: 'Static', name: 'statBand', type: '"typBand"' },
      { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' }
    ],
    tests: [{ desc: 'Freigabe → Motor', steps: [{ inputs: { freigabe: true }, cycles: 1, expect: { motor: true } }] }]
  };
  const ok = runTaskTests(task, '#statBand.laeuft := #freigabe AND NOT #statBand.stoerung;\n#motor := #statBand.laeuft;');
  assert.ok(ok.every((r) => r.ok), JSON.stringify(ok));
  const exp = generateTiaSclSource({ blockName: 'FbBand', vars: task.vars, code: '#motor := #statBand.laeuft;', udts: task.udts });
  assert.ok(exp.content.startsWith('TYPE "typBand"'));
});

test('Code-Review v33: TIA-nahe Prüfungen in Lexer, Parser und Runtime', () => {
  const vars = [
    { section: 'Input', name: 'x', type: 'Int' },
    { section: 'Input', name: 'r', type: 'Real' },
    { section: 'Constant', name: 'K', type: 'Int', startValue: 3 },
    { section: 'Static', name: 'statMotor', type: 'Bool' },
    { section: 'Static', name: 'instTon', type: 'TON' },
    { section: 'Output', name: 'q', type: 'Bool' },
    { section: 'Output', name: 'n', type: 'Int' },
    { section: 'Output', name: 't', type: 'Time' }
  ];
  const bad = [
    ['(* offen\n#q := TRUE;', /nicht mit '\*\)' geschlossen/],
    ['#n := REAL_TO_INT(10.);', /Schreibe 10\.0/],
    ['#instTon(IN := TRUE, PT := T#1s2s);', /von groß nach klein/],
    ['#q := 10 < #x < 20;', /Zwei Vergleiche hintereinander/],
    ['CASE #x OF 20..10: #q := TRUE; ELSE #q := FALSE; END_CASE;', /kleinere Zahl zuerst/],
    ['IF #x THEN #q := TRUE; END_IF;', /IF-Bedingung muss TRUE oder FALSE/],
    ['CASE #r OF 1: #q := TRUE; ELSE #q := FALSE; END_CASE;', /CASE braucht eine ganze Zahl/],
    ['FOR #K := 0 TO 2 DO #q := TRUE; END_FOR;', /Konstante '#K' kann keine Zählvariable/],
    ['EXIT;', /nur innerhalb einer FOR-, WHILE- oder REPEAT-Schleife/]
  ];
  for (const [code, re] of bad) assert.throws(() => new SclPlc(vars, code), re, code);
  assert.throws(() => new SclPlc([{ section: 'Static', name: 'a', type: 'Array[5..2] of Int' }], ''), /untere Array-Grenze zuerst/);

  // TIA ist nicht case-sensitiv
  const p1 = new SclPlc(vars, '#statmotor := TRUE;\n#Q := #STATMOTOR;');
  p1.step();
  assert.equal(p1.getValue('q'), true);
  // T#1m_30s ist gültig
  const p2 = new SclPlc(vars, '#instTon(IN := FALSE, PT := T#1m_30s);\n#t := #instTon.PT;');
  p2.step();
  assert.equal(p2.getValue('t'), 90000);
  // REAL_TO_INT rundet bei ,5 zur geraden Zahl (IEEE 754 wie im TIA Portal)
  for (const [inp, exp] of [[2.5, 2], [3.5, 4], [-2.5, -2], [2.4, 2], [2.6, 3]]) {
    const p3 = new SclPlc(vars, `#n := REAL_TO_INT(${inp < 0 ? `-${-inp}` : inp});`);
    p3.step();
    assert.equal(p3.getValue('n'), exp, `REAL_TO_INT(${inp})`);
  }
});

test('Code-Review v33: Styleguide meldet Timer im CASE/Schleife, Export behält Unterstriche', () => {
  const vars = [
    { section: 'Input', name: 'x', type: 'Int' },
    { section: 'Static', name: 'instTon', type: 'TON' },
    { section: 'Constant', name: 'ZEIT', type: 'Time' },
    { section: 'Temp', name: 'tempI', type: 'Int' },
    { section: 'Output', name: 'q', type: 'Bool' }
  ];
  const plc = new SclPlc(vars, 'CASE #x OF 1: #instTon(IN := TRUE, PT := T#1s); ELSE #q := FALSE; END_CASE;');
  assert.ok(checkStyleguide(vars, plc.ast, {}).some((w) => /innerhalb eines CASE/.test(w)));
  const plc2 = new SclPlc(vars, 'FOR #tempI := 0 TO 1 DO #instTon(IN := TRUE, PT := T#1s); END_FOR;');
  assert.ok(checkStyleguide(vars, plc2.ast, {}).some((w) => /innerhalb einer Schleife/.test(w)));

  assert.equal(toPascalCase('FB_Foerderband'), 'FB_Foerderband');
  const exp = generateTiaSclSource({ blockName: 'Fc_Test', vars, code: '(* instTon( *) #q := TRUE;' });
  assert.ok(exp.content.includes('ZEIT : Time := T#0ms;'));
});

test('Code-Review v33: Autovervollständigung kennt Felder von PLC-Datentypen', () => {
  const ctx = {
    vars: [
      { section: 'Static', name: 'statMotor', type: '"typMotor"' },
      { section: 'Static', name: 'statMotoren', type: 'Array[0..2] of "typMotor"' }
    ],
    udts: { typMotor: [{ name: 'laeuft', type: 'Bool' }, { name: 'temperatur', type: 'Real' }] }
  };
  assert.deepEqual(getCompletions('#statMotor.', 11, ctx).map((c) => c.label), ['laeuft', 'temperatur']);
  const t = '#statMotoren[#tempI].te';
  assert.deepEqual(getCompletions(t, t.length, ctx).map((c) => c.label), ['temperatur']);
});

test('Beschreibungen (v34): Zahlen in README, Manifest und index.html passen zu den Lektionen, Versionen sind gleich', async () => {
  const { readFile } = await import('node:fs/promises');
  const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');
  const tasks = LESSONS.reduce((n, l) => n + (l.tasks || []).length, 0);
  for (const file of ['README.md', 'manifest.json', 'index.html']) {
    const text = await read(file);
    const lessonCounts = [...text.matchAll(/(\d+) Lektionen/g)].map((m) => Number(m[1]));
    const taskCounts = [...text.matchAll(/(\d+) Aufgaben/g)].map((m) => Number(m[1]));
    assert.ok(lessonCounts.length && taskCounts.length, `${file} nennt den Umfang`);
    assert.ok(lessonCounts.every((n) => n === LESSONS.length), `${file}: Anzahl Lektionen veraltet`);
    assert.ok(taskCounts.every((n) => n === tasks), `${file}: Anzahl Aufgaben veraltet`);
  }
  const readme = await read('README.md');
  for (const l of LESSONS) assert.ok(readme.includes(`| ${l.id} | ${l.title} |`), `README: Lektion ${l.id} fehlt oder heißt anders`);
  const app = /APP_VERSION = '(\d+)'/.exec(await read('js/app.js'))[1];
  const cache = /lernwerkstatt-v(\d+)/.exec(await read('sw.js'))[1];
  assert.equal(app, cache, 'APP_VERSION und CACHE_NAME müssen gleich sein');
});
