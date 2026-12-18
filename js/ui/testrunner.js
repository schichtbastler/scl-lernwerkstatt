import { SclPlc } from '../scl/runtime.js';
import { checkStyleguide, findInputWrites, formatInputWriteWarning } from '../scl/styleguide.js';

function fmtVal(v) {
  if (v === true) return 'TRUE';
  if (v === false) return 'FALSE';
  if (typeof v === 'number' && !Number.isInteger(v)) return String(Math.round(v * 1000) / 1000).replace('.', ',');
  return String(v);
}

// Beschreibt, wie die Eingänge in diesem Moment stehen (Taster gedrückt / nicht gedrückt …)
function describeInputs(task, inputState) {
  const parts = [];
  for (const v of task.vars || []) {
    if (v.section !== 'Input' || !(v.name in inputState)) continue;
    const val = inputState[v.name];
    let txt = `#${v.name} = ${fmtVal(val)}`;
    if (v.type === 'Bool') {
      if (v.ui === 'button-nc') txt += val ? ' (Öffner, nicht gedrückt)' : ' (Öffner, gedrückt)';
      else if (v.ui === 'button') txt += val ? ' (gedrückt)' : ' (nicht gedrückt)';
      else if (v.ui === 'switch') txt += val ? ' (ein)' : ' (aus)';
      else if (v.ui === 'sensor') txt += val ? ' (meldet)' : ' (frei)';
    }
    parts.push(txt);
  }
  return parts.join(', ');
}

function fmtTime(ms) {
  if (ms < 1000) return `${ms} ms`;
  return `${String(Math.round(ms / 100) / 10).replace('.', ',')} s`;
}

export function runTaskTests(task, code) {
  const results = [];
  for (let i = 0; i < task.tests.length; i++) {
    const t = task.tests[i];
    try {
      const plc = new SclPlc(task.vars, code, task.blocks || {}, [], task.udts || {});
      let failedMsg = null;
      const inputState = {};
      for (const v of task.vars || []) {
        if (v.section === 'Input') inputState[v.name] = v.startValue ?? (v.type === 'Bool' ? false : 0);
      }
      const timed = t.steps.some((st) => st.cycleMs);
      let elapsed = 0;

      for (let s = 0; s < t.steps.length; s++) {
        const step = t.steps[s];
        if (step.inputs) {
          for (const [k, v] of Object.entries(step.inputs)) {
            plc.setInput(k, v);
            inputState[k] = v;
          }
        }
        const cycles = step.cycles || 1;
        for (let c = 0; c < cycles; c++) plc.step(step.cycleMs || 10);
        elapsed += cycles * (step.cycleMs || 10);

        if (step.expect) {
          for (const [outName, expected] of Object.entries(step.expect)) {
            const actual = plc.getValue(outName);
            const ok = typeof expected === 'number'
              ? Math.abs(actual - expected) < 0.01
              : actual === expected;
            if (!ok) {
              const when = timed ? ` nach ${fmtTime(elapsed)}` : '';
              const situation = describeInputs(task, inputState);
              failedMsg = `Test ${i + 1} nicht bestanden – Schritt ${s + 1} von ${t.steps.length}${when}. `
                + (situation ? `Situation: ${situation}. ` : '')
                + `Ergebnis: '#${outName}' ist ${fmtVal(actual)}, erwartet wurde ${fmtVal(expected)}. `
                + `(Der ganze Test prüft: ${t.desc})`;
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
      const plc = new SclPlc(task.vars, code, task.blocks || {}, [], task.udts || {});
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
    const plc = new SclPlc(task.vars, code, task.blocks || {}, [], task.udts || {});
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