import { SclPlc } from '../scl/runtime.js';
import { checkStyleguide, findInputWrites, formatInputWriteWarning } from '../scl/styleguide.js';

export function runTaskTests(task, code) {
  const results = [];
  for (let i = 0; i < task.tests.length; i++) {
    const t = task.tests[i];
    try {
      const plc = new SclPlc(task.vars, code, task.blocks || {});
      let failedMsg = null;

      for (const step of t.steps) {
        if (step.inputs) {
          for (const [k, v] of Object.entries(step.inputs)) plc.setInput(k, v);
        }
        const cycles = step.cycles || 1;
        for (let c = 0; c < cycles; c++) plc.step(step.cycleMs || 10);

        if (step.expect) {
          for (const [outName, expected] of Object.entries(step.expect)) {
            const actual = plc.getValue(outName);
            const ok = typeof expected === 'number'
              ? Math.abs(actual - expected) < 0.01
              : actual === expected;
            if (!ok) {
              failedMsg = `Test ${i + 1} nicht bestanden (${t.desc}): '#${outName}' ist ${actual}, erwartet wurde ${expected}.`;
              break;
            }
          }
        }
        if (failedMsg) break;
      }

      results.push({ ok: !failedMsg, message: failedMsg || `Test ${i + 1} bestanden: ${t.desc}` });
    } catch (err) {
      results.push({ ok: false, message: err.message, line: err.line || 1 });
      break;
    }
  }
  // Bei fehlgeschlagenem Test prüfen, ob versehentlich ein Eingang (Input) überschrieben wurde
  if (results.some((r) => !r.ok)) {
    try {
      const plc = new SclPlc(task.vars, code, task.blocks || {});
      for (const iw of findInputWrites(task.vars, plc.ast)) {
        results.push({
          ok: false,
          message: formatInputWriteWarning(iw),
          line: iw.line
        });
      }
    } catch {
      // Syntax-/Übersetzungsfehler wurde bereits oben gemeldet
    }
  }
  // Aufgaben zum Code-Aufräumen: zusätzlich 0 Styleguide-Warnungen verlangen
  if (task.requireCleanStyle && results.length > 0 && results.every((r) => r.ok)) {
    const plc = new SclPlc(task.vars, code, task.blocks || {});
    const warnings = checkStyleguide(task.vars, plc.ast, task.blocks || {});
    if (warnings.length > 0) {
      results.push({
        ok: false,
        message: `Funktion stimmt, aber der Code ist noch nicht aufgeräumt: ${warnings[0].replace(/^Styleguide:\s*/, '')}`
      });
    } else {
      results.push({ ok: true, message: 'Styleguide: keine Warnungen – sauber aufgeräumt!' });
    }
  }
  return results;
}