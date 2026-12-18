const FB_TYPES = new Set(['TON', 'TOF', 'TP', 'CTU', 'CTD', 'CTUD', 'R_TRIG', 'F_TRIG']);
const STEP_NAME_REGEX = /schritt|step/i;
const CMP_OPS = new Set(['=', '<>', '<', '>', '<=', '>=']);

/**
 * Findet alle Zuweisungen an Eingänge (section === 'Input', nicht global, kein Array-Index).
 * Liefert [{ name, line, suggestion }].
 */
export function findInputWrites(varDefs, ast) {
  const varMap = new Map(varDefs.map((v) => [v.name, v]));
  const found = [];

  function walk(stmts) {
    if (!Array.isArray(stmts)) return;
    for (const s of stmts) {
      if (!s) continue;
      if (s.type === 'Region') {
        walk(s.body);
      } else if (s.type === 'Assign') {
        if (!s.isGlobal && !s.index) {
          const targetDef = varMap.get(s.target);
          if (targetDef && targetDef.section === 'Input') {
            let suggestion = null;
            if (s.value && s.value.type === 'VarRef') {
              const rhsDef = varMap.get(s.value.name);
              if (rhsDef && rhsDef.section === 'Output') {
                suggestion = `#${s.value.name} := #${s.target};`;
              }
            }
            found.push({ name: s.target, line: s.line, suggestion });
          }
        }
      } else if (s.type === 'If') {
        for (const br of s.branches || []) walk(br.body);
        if (s.elseBody) walk(s.elseBody);
      } else if (s.type === 'Case') {
        for (const c of s.cases || []) walk(c.body);
        if (s.elseBody) walk(s.elseBody);
      } else if (s.type === 'For' || s.type === 'While' || s.type === 'Repeat') {
        walk(s.body);
      }
    }
  }

  walk(ast && ast.body ? ast.body : []);
  return found;
}

export function formatInputWriteWarning(w) {
  let msg =
    `Zeile ${w.line}: Der Eingang '#${w.name}' wird hier überschrieben. ` +
    `Links von := steht immer das Ziel (meist ein Ausgang oder eine Static-Variable), rechts die Quelle.`;
  if (w.suggestion) {
    msg += ` Meintest du '${w.suggestion}'?`;
  }
  return msg;
}

/**
 * Prüft Schnittstelle & AST nach Siemens Programmierstyleguide S7-1200/1500.
 * Gibt nur gelbe Hinweise zurück (keine Fehler).
 */
export function checkStyleguide(varDefs, ast, blocks = {}) {
  const warnings = [];
  const varMap = new Map(varDefs.map((v) => [v.name, v]));

  for (const v of varDefs) {
    const isFb = FB_TYPES.has(v.type) || (blocks && blocks[v.type] && blocks[v.type].kind === 'FB');
    if (v.section === 'Constant') {
      if (!/^[A-Z0-9_]+$/.test(v.name)) {
        warnings.push(`Styleguide: Konstante '${v.name}' sollte komplett in GROSSBUCHSTABEN stehen (z. B. MAX_TEILE).`);
      }
      continue;
    }

    if (v.section === 'InstanceDB') {
      if (!/^(inst|db)[A-Z][a-zA-Z0-9]*$/.test(v.name)) {
        warnings.push(`Styleguide: Instanz-DB '${v.name}' sollte mit 'inst' oder 'db' in camelCase beginnen (z. B. instMotor1).`);
      }
      continue;
    }

    if (isFb) {
      if (!v.name.startsWith('inst')) {
        warnings.push(`Styleguide: Timer-/Zähler-/FB-Instanz '${v.name}' sollte mit 'inst' beginnen (z. B. instNachlauf).`);
      }
    } else if (v.section === 'Static' && !v.name.startsWith('stat')) {
      warnings.push(`Styleguide: Static-Variable '${v.name}' sollte mit 'stat' beginnen (z. B. statMotorEin).`);
    } else if (v.section === 'Temp' && !v.name.startsWith('temp')) {
      warnings.push(`Styleguide: Temp-Variable '${v.name}' sollte mit 'temp' beginnen (z. B. tempSumme).`);
    }

    if (!/^[a-z][a-zA-Z0-9]*$/.test(v.name)) {
      warnings.push(`Styleguide: Variable '${v.name}' sollte in camelCase geschrieben sein (klein beginnen, ohne Unterstriche).`);
    }
  }

  for (const iw of findInputWrites(varDefs, ast)) {
    warnings.push(formatInputWriteWarning(iw));
  }

  const outputWrites = new Map();

  // inIf: '' = bedingungslos, sonst 'eines IF' / 'eines CASE' / 'einer Schleife'
  function walk(stmts, inIf = '') {
    for (const s of stmts) {
      if (s.type === 'Region') {
        // REGION ist reine Gliederung, keine Bedingung -> inIf unverändert weitergeben
        walk(s.body, inIf);
      } else if (s.type === 'Assign') {
        if (!s.isGlobal) {
          const def = varMap.get(s.target);
          if (def && def.section === 'Output') {
            outputWrites.set(s.target, (outputWrites.get(s.target) || 0) + 1);
          }
        }
        if (!STEP_NAME_REGEX.test(s.target)) {
          checkMagicNumbers(s.value);
        }
      } else if (s.type === 'FbCall') {
        if (inIf) {
          warnings.push(
            `Zeile ${s.line} (Styleguide): Baustein '#${s.instance}' wird innerhalb ${inIf} aufgerufen. ` +
              `Rufe Timer/Zähler/FBs immer bedingungslos auf und steuere sie über die Eingänge.`
          );
        }
      } else if (s.type === 'BlockCall') {
        const def = varMap.get(s.name);
        if (inIf && def && def.section === 'InstanceDB') {
          warnings.push(
            `Zeile ${s.line} (Styleguide): Instanz-DB '${s.name}' wird innerhalb ${inIf} aufgerufen. ` +
              `Rufe FBs immer bedingungslos auf.`
          );
        }
      } else if (s.type === 'If') {
        for (const br of s.branches) {
          checkMagicNumbers(br.test);
          walk(br.body, 'eines IF');
        }
        if (s.elseBody) walk(s.elseBody, 'eines IF');
      } else if (s.type === 'Case') {
        if (!s.elseBody) {
          warnings.push(`Zeile ${s.line} (Styleguide): CASE-Anweisung hat keinen ELSE-Zweig für unerwartete Werte.`);
        }
        // Timer in einem CASE-Schritt laufen nur in diesem Schritt – typischer Schrittketten-Fehler
        for (const c of s.cases) walk(c.body, inIf || 'eines CASE');
        if (s.elseBody) walk(s.elseBody, inIf || 'eines CASE');
      } else if (s.type === 'For' || s.type === 'While' || s.type === 'Repeat') {
        walk(s.body, inIf || 'einer Schleife');
      }
    }
  }

  function isStepVarRef(node) {
    return node && node.type === 'VarRef' && STEP_NAME_REGEX.test(node.name);
  }

  function checkMagicNumbers(expr) {
    if (!expr) return;
    if (expr.type === 'Literal' && (expr.dataType === 'Int' || expr.dataType === 'Real')) {
      if (expr.value !== 0 && expr.value !== 1) {
        warnings.push(
          `Zeile ${expr.line} (Styleguide): Direkte Zahl '${expr.value}' im Code ("magische Zahl"). ` +
            `Besser als Konstante anlegen, damit man ihre Bedeutung versteht.`
        );
      }
    } else if (expr.type === 'Binary') {
      if (CMP_OPS.has(expr.op) && (isStepVarRef(expr.left) || isStepVarRef(expr.right))) {
        return;
      }
      checkMagicNumbers(expr.left);
      checkMagicNumbers(expr.right);
    } else if (expr.type === 'Unary') {
      checkMagicNumbers(expr.arg);
    } else if (expr.type === 'FuncCall') {
      if (Array.isArray(expr.args)) {
        for (const a of expr.args) checkMagicNumbers(a.expr);
      } else if (expr.arg) {
        checkMagicNumbers(expr.arg);
      }
    }
  }

  walk(ast.body, false);

  for (const [name, count] of outputWrites.entries()) {
    if (count > 1) {
      warnings.push(
        `Styleguide: Der Ausgang '#${name}' wird ${count}-mal geschrieben. ` +
          `Besser intern mit einer Static-Variable arbeiten und den Ausgang nur einmal am Ende zuweisen.`
      );
    }
  }

  return [...new Set(warnings)];
}