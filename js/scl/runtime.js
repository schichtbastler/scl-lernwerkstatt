import { parseScl } from './parser.js';
import { SclError, parseTimeLiteral } from './lexer.js';

const MAX_LOOP_ITERATIONS = 10000;
const FB_TYPES = new Set(['TON', 'TOF', 'TP', 'CTU', 'CTD', 'CTUD', 'R_TRIG', 'F_TRIG']);

const FB_SPECS = {
  TON: { in: ['IN', 'PT'], out: ['Q', 'ET'], types: { IN: 'Bool', PT: 'Time', Q: 'Bool', ET: 'Time' } },
  TOF: { in: ['IN', 'PT'], out: ['Q', 'ET'], types: { IN: 'Bool', PT: 'Time', Q: 'Bool', ET: 'Time' } },
  TP: { in: ['IN', 'PT'], out: ['Q', 'ET'], types: { IN: 'Bool', PT: 'Time', Q: 'Bool', ET: 'Time' } },
  CTU: { in: ['CU', 'R', 'PV'], out: ['Q', 'CV'], types: { CU: 'Bool', R: 'Bool', PV: 'Int', Q: 'Bool', CV: 'Int' } },
  CTD: { in: ['CD', 'LD', 'PV'], out: ['Q', 'CV'], types: { CD: 'Bool', LD: 'Bool', PV: 'Int', Q: 'Bool', CV: 'Int' } },
  CTUD: {
    in: ['CU', 'CD', 'R', 'LD', 'PV'],
    out: ['QU', 'QD', 'CV'],
    types: { CU: 'Bool', CD: 'Bool', R: 'Bool', LD: 'Bool', PV: 'Int', QU: 'Bool', QD: 'Bool', CV: 'Int' }
  },
  R_TRIG: { in: ['CLK'], out: ['Q'], types: { CLK: 'Bool', Q: 'Bool' } },
  F_TRIG: { in: ['CLK'], out: ['Q'], types: { CLK: 'Bool', Q: 'Bool' } }
};

const BUILTIN_FUNCS = {
  INT_TO_REAL: [{ names: ['IN'], pos: 0 }],
  REAL_TO_INT: [{ names: ['IN'], pos: 0 }],
  ABS: [{ names: ['IN'], pos: 0 }],
  TRUNC: [{ names: ['IN'], pos: 0 }],
  MIN: [{ names: ['IN1'], pos: 0 }, { names: ['IN2'], pos: 1 }],
  MAX: [{ names: ['IN1'], pos: 0 }, { names: ['IN2'], pos: 1 }],
  LIMIT: [{ names: ['MN'], pos: 0 }, { names: ['IN'], pos: 1 }, { names: ['MX'], pos: 2 }],
  NORM_X: [{ names: ['MIN'], pos: 0 }, { names: ['VALUE'], pos: 1 }, { names: ['MAX'], pos: 2 }],
  SCALE_X: [{ names: ['MIN'], pos: 0 }, { names: ['VALUE'], pos: 1 }, { names: ['MAX'], pos: 2 }]
};

const SCALAR_TYPES = new Set(['Bool', 'Int', 'DInt', 'Real', 'Time']);

function parseUdtType(type) {
  if (typeof type !== 'string') return null;
  const m = /^"([^"]+)"$/.exec(type.trim());
  return m ? m[1] : null;
}

function parseArrayType(type) {
  if (typeof type !== 'string' || !type.startsWith('Array[')) return null;
  const m = /^Array\[(-?\d+)\.\.(-?\d+)\]\s+of\s+("[^"]+"|\w+)$/i.exec(type);
  if (!m) return null;
  return {
    low: parseInt(m[1], 10),
    high: parseInt(m[2], 10),
    elemType: m[3]
  };
}

function getConstantInt(node) {
  if (!node) return null;
  if (node.type === 'Literal' && node.dataType === 'Int') return node.value;
  if (node.type === 'Unary' && node.op === '-' && node.arg && node.arg.type === 'Literal' && node.arg.dataType === 'Int') {
    return -node.arg.value;
  }
  return null;
}

// TIA Portal (IEEE 754): bei genau .5 wird zur geraden Zahl gerundet – 2.5 → 2, 3.5 → 4, -2.5 → -2
function roundHalfEven(x) {
  const f = Math.floor(x);
  const diff = x - f;
  if (Math.abs(diff - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}

function isZeroLiteral(node) {
  if (!node) return false;
  if (node.type === 'Literal' && (node.dataType === 'Int' || node.dataType === 'Real')) {
    return node.value === 0;
  }
  if (node.type === 'Unary' && node.op === '-' && node.arg) {
    return isZeroLiteral(node.arg);
  }
  return false;
}

function createUdtInstance(udtName, udts) {
  const fieldDefs = (udts && udts[udtName]) || [];
  const fields = {};
  for (const f of fieldDefs) {
    fields[f.name] = defaultValueFor(f.type, f.startValue);
  }
  return { __udt: udtName, fields };
}

function cloneUdtInstance(inst) {
  return { __udt: inst.__udt, fields: { ...inst.fields } };
}

export function defaultValueFor(type, startValue, blocks = {}, udts = {}) {
  if (typeof type === 'string' && type.startsWith('Array[')) {
    const arr = parseArrayType(type);
    if (!arr) return { low: 0, high: 0, elemType: 'Int', items: [0] };
    const items = [];
    for (let i = arr.low; i <= arr.high; i++) {
      items.push(defaultValueFor(arr.elemType, undefined, blocks, udts));
    }
    return { low: arr.low, high: arr.high, elemType: arr.elemType, items };
  }
  const udtName = parseUdtType(type);
  if (udtName && udts && udts[udtName]) {
    return createUdtInstance(udtName, udts);
  }
  if (FB_TYPES.has(type)) {
    return createFbInstance(type);
  }
  if (blocks && blocks[type] && blocks[type].kind === 'FB') {
    const subPlc = new SclPlc(blocks[type].vars, blocks[type].code, blocks, [], udts);
    return { __customFb: type, plc: subPlc };
  }
  if (startValue !== undefined && startValue !== '' && startValue !== null) {
    if (type === 'Bool') return startValue === true || startValue === 1 || String(startValue).toLowerCase() === 'true' || String(startValue) === '1';
    if (type === 'Int' || type === 'DInt') return parseInt(startValue, 10) || 0;
    if (type === 'Real') return parseFloat(startValue) || 0.0;
    if (type === 'Time') {
      if (typeof startValue === 'number') return startValue;
      return String(startValue).toUpperCase().startsWith('T#')
        ? parseTimeLiteral(String(startValue), 1)
        : parseInt(startValue, 10) || 0;
    }
  }
  if (type === 'Bool') return false;
  return 0;
}

function createFbInstance(type) {
  switch (type) {
    case 'TON':
    case 'TOF':
    case 'TP':
      return { __fb: type, IN: false, PT: 0, Q: false, ET: 0, _prevIn: false, _running: false };
    case 'CTU':
      return { __fb: 'CTU', CU: false, R: false, PV: 0, Q: false, CV: 0, _prevCu: false };
    case 'CTD':
      return { __fb: 'CTD', CD: false, LD: false, PV: 0, Q: false, CV: 0, _prevCd: false };
    case 'CTUD':
      return {
        __fb: 'CTUD',
        CU: false,
        CD: false,
        R: false,
        LD: false,
        PV: 0,
        QU: false,
        QD: false,
        CV: 0,
        _prevCu: false,
        _prevCd: false
      };
    case 'R_TRIG':
    case 'F_TRIG':
      return { __fb: type, CLK: false, Q: false, _prevClk: false };
    default:
      return { __fb: type };
  }
}

// Typlose Konstanten 1/0 dürfen wie im TIA Portal für Bool stehen
function isBoolIntLiteral(node) {
  return Boolean(node) && node.type === 'Literal' && node.dataType === 'Int' && (node.value === 0 || node.value === 1);
}

// Vergleich Bool mit 1/0: Bool-Wert als Zahl vergleichen (TRUE = 1, FALSE = 0)
function cmpValue(a, other) {
  if (typeof a.value === 'boolean') return a.value ? 1 : 0;
  if (other && typeof other.value === 'boolean') return Number(a.value);
  return a.value;
}

export class SclPlc {
  /**
   * @param {Array<{section:string, name:string, type:string, startValue?:any}>} vars
   * @param {string} source
   * @param {Record<string, {kind:'FC'|'FB', vars:Array, code:string}>} blocks
   * @param {Array<{name:string, section?:string, type:string, address?:string, startValue?:any}>} globals
   * @param {Record<string, Array<{name:string, type:string, startValue?:any}>>} udts
   */
  constructor(vars, source, blocks = {}, globals = [], udts = {}) {
    this.varDefs = vars.map((v) => ({ ...v }));
    this.blocks = blocks || {};
    this.globalDefs = (globals || []).map((g) => ({ ...g }));
    this.udts = udts || {};
    this.varMap = new Map();
    this.globalMap = new Map();
    const declared = new Set();
    for (const v of this.varDefs) {
      this.varMap.set(v.name, v);
      declared.add(v.name);
    }
    for (const g of this.globalDefs) {
      this.globalMap.set(g.name, g);
    }
    this._validateVarDefs();
    this.ast = parseScl(source, declared);
    this._validateProgram(this.ast.body);
    this.reset();
  }

  _validateVarDefs() {
    for (const v of this.varDefs) {
      const t = v.type;
      if (SCALAR_TYPES.has(t) || FB_TYPES.has(t)) continue;
      if (this.blocks[t] && this.blocks[t].kind === 'FB') continue;

      const udtName = parseUdtType(t);
      if (udtName) {
        if (!Array.isArray(this.udts[udtName])) {
          throw new SclError(
            `Zeile 1: Der Datentyp "${udtName}" für '#${v.name}' ist nicht bekannt.`,
            1
          );
        }
        continue;
      }

      const arrInfo = parseArrayType(t);
      if (arrInfo) {
        if (arrInfo.low > arrInfo.high) {
          throw new SclError(
            `Zeile 1: Bei '#${v.name}' muss die untere Array-Grenze zuerst stehen: Array[${arrInfo.high}..${arrInfo.low}].`,
            1
          );
        }
        if (SCALAR_TYPES.has(arrInfo.elemType)) continue;
        const elemUdt = parseUdtType(arrInfo.elemType);
        if (elemUdt && Array.isArray(this.udts[elemUdt])) continue;
        throw new SclError(
          `Zeile 1: Der Element-Datentyp ${arrInfo.elemType} in '#${v.name}' ist nicht bekannt.`,
          1
        );
      }

      throw new SclError(
        `Zeile 1: Der Datentyp '${t}' für '#${v.name}' ist nicht bekannt.`,
        1
      );
    }
  }

  _resolveUdtField(udtName, fieldName, line) {
    const fields = this.udts[udtName];
    if (!Array.isArray(fields)) {
      throw new SclError(`Zeile ${line}: Der Datentyp "${udtName}" ist nicht bekannt.`, line);
    }
    const found = fields.find((f) => f.name.toLowerCase() === fieldName.toLowerCase());
    if (!found) {
      throw new SclError(
        `Zeile ${line}: Der Datentyp "${udtName}" hat kein Feld '${fieldName}'.`,
        line
      );
    }
    return found;
  }

  _validateProgram(stmts) {
    if (!Array.isArray(stmts)) return;
    for (const stmt of stmts) {
      if (!stmt) continue;
      switch (stmt.type) {
        case 'Region':
          this._validateProgram(stmt.body);
          break;

        case 'Assign': {
          let targetType = null;
          let targetLabel = '';
          if (stmt.isGlobal) {
            const gDef = this._requireGlobal(stmt.target, stmt.line);
            targetType = gDef.type;
            targetLabel = `"${stmt.target}"`;
          } else {
            const def = this._requireVar(stmt.target, stmt.line);
            if (def.section === 'Constant') {
              throw new SclError(
                `Zeile ${stmt.line}: Die Konstante '#${stmt.target}' darf im Programm nicht verändert werden.`,
                stmt.line
              );
            }
            let baseType = def.type;
            targetLabel = `#${stmt.target}`;
            if (stmt.index) {
              const arrInfo = parseArrayType(def.type);
              if (!arrInfo) {
                throw new SclError(`Zeile ${stmt.line}: '#${stmt.target}' ist kein Array.`, stmt.line);
              }
              this._validateExpr(stmt.index);
              const idx = getConstantInt(stmt.index);
              if (idx !== null && (idx < arrInfo.low || idx > arrInfo.high)) {
                throw new SclError(
                  `Zeile ${stmt.line}: Array-Index ${idx} liegt außerhalb von [${arrInfo.low}..${arrInfo.high}].`,
                  stmt.line
                );
              }
              baseType = arrInfo.elemType;
              targetLabel = `#${stmt.target}[...]`;
            }

            if (stmt.member) {
              const udtName = parseUdtType(baseType);
              if (!udtName) {
                throw new SclError(
                  `Zeile ${stmt.line}: '${targetLabel}' ist keine Struktur (kein PLC-Datentyp) und hat kein Feld '.${stmt.member}'.`,
                  stmt.line
                );
              }
              const fieldDef = this._resolveUdtField(udtName, stmt.member, stmt.line);
              targetType = fieldDef.type;
              targetLabel = `${targetLabel}.${fieldDef.name}`;
            } else {
              targetType = baseType;
            }
          }

          const rhsType = this._validateExpr(stmt.value);

          // Int-Literal-Grenzen (-32768..32767) statisch prüfen
          if (targetType === 'Int') {
            const constInt = getConstantInt(stmt.value);
            if (constInt !== null && (constInt < -32768 || constInt > 32767)) {
              throw new SclError(
                `Zeile ${stmt.line}: Wert ${constInt} passt nicht in Int (-32768 bis 32767). Nutze DInt.`,
                stmt.line
              );
            }
          }

          this._checkTypeCompatibility(targetLabel, targetType, rhsType, stmt.line, stmt.value);
          break;
        }

        case 'FbCall':
          this._validateFbCall(stmt);
          break;

        case 'BlockCall':
          this._validateBlockCall(stmt);
          break;

        case 'If':
          for (const br of stmt.branches || []) {
            this._requireBoolCondition(br.test, br.line || stmt.line, 'IF');
            this._validateProgram(br.body);
          }
          if (stmt.elseBody) this._validateProgram(stmt.elseBody);
          break;

        case 'Case': {
          const caseType = this._validateExpr(stmt.expr);
          if (caseType && caseType !== 'Int' && caseType !== 'DInt') {
            throw new SclError(
              `Zeile ${stmt.line}: CASE braucht eine ganze Zahl (Int/DInt), hier steht aber ein Wert vom Typ ${caseType}.`,
              stmt.line
            );
          }
          for (const c of stmt.cases || []) {
            this._validateProgram(c.body);
          }
          if (stmt.elseBody) this._validateProgram(stmt.elseBody);
          break;
        }

        case 'For': {
          const forDef = this._requireVar(stmt.variable, stmt.line);
          if (forDef.section === 'Constant') {
            throw new SclError(
              `Zeile ${stmt.line}: Die Konstante '#${stmt.variable}' kann keine Zählvariable sein. Nimm eine Temp-Variable wie #tempI.`,
              stmt.line
            );
          }
          if (forDef.type !== 'Int' && forDef.type !== 'DInt') {
            throw new SclError(
              `Zeile ${stmt.line}: Die Zählvariable '#${stmt.variable}' muss vom Typ Int oder DInt sein (ist ${forDef.type}).`,
              stmt.line
            );
          }
          this._validateExpr(stmt.from);
          this._validateExpr(stmt.to);
          if (stmt.by) this._validateExpr(stmt.by);
          this._validateProgram(stmt.body);
          break;
        }

        case 'While':
          this._requireBoolCondition(stmt.test, stmt.line, 'WHILE');
          this._validateProgram(stmt.body);
          break;

        case 'Repeat':
          this._validateProgram(stmt.body);
          this._requireBoolCondition(stmt.test, stmt.line, 'UNTIL');
          break;
      }
    }
  }

  // Bedingungen müssen Bool liefern (im TIA Portal ist IF #zahl THEN ein Übersetzungsfehler)
  _requireBoolCondition(node, line, where) {
    const t = this._validateExpr(node);
    if (t && t !== 'Bool') {
      throw new SclError(
        `Zeile ${(node && node.line) || line}: Die ${where}-Bedingung muss TRUE oder FALSE liefern, hier steht aber ein Wert vom Typ ${t}. Vergleiche z. B. mit '> 0'.`,
        (node && node.line) || line
      );
    }
  }

  _checkTypeCompatibility(targetLabel, targetType, rhsType, line, rhsNode = null) {
    if (!targetType || !rhsType) return;

    const targetUdt = parseUdtType(targetType);
    const rhsUdt = parseUdtType(rhsType);

    // Wie im TIA Portal: die typlosen Konstanten 1 und 0 sind für Bool erlaubt (1 = TRUE, 0 = FALSE).
    if (targetType === 'Bool' && isBoolIntLiteral(rhsNode)) return;

    if (targetUdt || rhsUdt) {
      if (targetUdt && rhsUdt) {
        if (targetUdt === rhsUdt) return;
        throw new SclError(
          `Zeile ${line}: '${targetLabel}' ist vom Datentyp "${targetUdt}", aber der Ausdruck rechts ist vom Datentyp "${rhsUdt}". Strukturen können nur bei gleichem Datentyp zugewiesen werden.`,
          line
        );
      }
      if (targetUdt && !rhsUdt) {
        throw new SclError(
          `Zeile ${line}: '${targetLabel}' ist eine Struktur vom Typ "${targetUdt}" und kann keinen einfachen Wert (${rhsType}) direkt aufnehmen.`,
          line
        );
      }
      throw new SclError(
        `Zeile ${line}: '${targetLabel}' ist vom Typ ${targetType}, der Ausdruck rechts ist aber eine Struktur vom Typ "${rhsUdt}". Greife mit '.' auf ein einzelnes Feld zu.`,
        line
      );
    }

    if (!SCALAR_TYPES.has(targetType) || !SCALAR_TYPES.has(rhsType)) return;
    if (targetType === rhsType) return;

    // Bool akzeptiert 0 und 1 als Literal (wie im TIA Portal)

    if (targetType === 'Bool') {
      throw new SclError(
        `Zeile ${line}: '${targetLabel}' ist vom Typ Bool, der Ausdruck rechts liefert aber ${rhsType}. Bool-Variablen bekommen TRUE/FALSE (bzw. 1/0) oder eine Bedingung.`,
        line
      );
    }

    if (rhsType === 'Bool') {
      throw new SclError(
        `Zeile ${line}: '${targetLabel}' ist vom Typ ${targetType}, der Ausdruck rechts liefert aber Bool.`,
        line
      );
    }

    if (targetType === 'Time') {
      throw new SclError(
        `Zeile ${line}: '${targetLabel}' ist vom Typ Time, der Ausdruck rechts liefert aber ${rhsType}. Zeitwerte müssen mit T# beginnen (z. B. T#2s).`,
        line
      );
    }

    if (rhsType === 'Time') {
      throw new SclError(
        `Zeile ${line}: '${targetLabel}' ist vom Typ ${targetType}, der Ausdruck rechts liefert aber Time.`,
        line
      );
    }

    if ((targetType === 'Int' || targetType === 'DInt') && rhsType === 'Real') {
      throw new SclError(
        `Zeile ${line}: '${targetLabel}' ist vom Typ ${targetType}, der Ausdruck rechts liefert aber Real. Nutze REAL_TO_INT(...) oder TRUNC(...).`,
        line
      );
    }
  }

  _validateFbCall(stmt) {
    const def = this._requireVar(stmt.instance, stmt.line);
    const isStdFb = FB_TYPES.has(def.type);
    const customBlock = this.blocks[def.type];
    const isCustomFb = Boolean(customBlock && customBlock.kind === 'FB');

    if (!isStdFb && !isCustomFb) {
      throw new SclError(
        `Zeile ${stmt.line}: '#${stmt.instance}' ist kein Timer-, Zähler-, Flanken- oder FB-Baustein.`,
        stmt.line
      );
    }

    if (isStdFb) {
      const spec = FB_SPECS[def.type];
      for (const arg of stmt.args || []) {
        const exprType = this._validateExpr(arg.expr);
        const pUpper = arg.name.toUpperCase();
        const isIn = spec.in.includes(pUpper);
        const isOut = spec.out.includes(pUpper);

        if (!isIn && !isOut) {
          throw new SclError(
            `Zeile ${arg.line}: Der Baustein #${stmt.instance} (${def.type}) hat keinen Parameter '${arg.name}'. ` +
              `Erlaubt sind: ${spec.in.join(', ')} (Eingänge) und ${spec.out.join(', ')} (Ausgänge).`,
            arg.line
          );
        }

        if (arg.dir === ':=') {
          if (isOut) {
            throw new SclError(
              `Zeile ${arg.line}: '${pUpper}' ist ein Ausgang (Output). Nutze '=>' statt ':='.`,
              arg.line
            );
          }
          this._checkTypeCompatibility(pUpper, spec.types[pUpper], exprType, arg.line, arg.expr);
        } else {
          if (!isOut) {
            throw new SclError(
              `Zeile ${arg.line}: '${pUpper}' ist kein Ausgang (Output). Nutze ':=' statt '=>'.`,
              arg.line
            );
          }
          if (arg.expr.type !== 'VarRef' && arg.expr.type !== 'GlobalRef') {
            throw new SclError(
              `Zeile ${arg.line}: Nach '=>' muss eine Zielvariable (z. B. #motor) stehen.`,
              arg.line
            );
          }
          this._validateOutputTarget(arg.expr, spec.types[pUpper], arg.line);
        }
      }
      return;
    }

    this._validateCustomCallArgs(customBlock.vars || [], stmt.args || []);
  }

  _validateBlockCall(stmt) {
    if (this.varMap.has(stmt.name)) {
      const def = this.varMap.get(stmt.name);
      const customBlock = this.blocks[def.type];
      if (customBlock && customBlock.kind === 'FB') {
        this._validateCustomCallArgs(customBlock.vars || [], stmt.args || []);
        return;
      }
    }
    const blockDef = this.blocks[stmt.name];
    if (blockDef && blockDef.kind === 'FC') {
      this._validateCustomCallArgs(blockDef.vars || [], stmt.args || []);
      return;
    }
    throw new SclError(
      `Zeile ${stmt.line}: Der Baustein '${stmt.name}' existiert nicht. Prüfe die Schreibweise.`,
      stmt.line
    );
  }

  _validateOutputTarget(exprNode, sourceType, line) {
    if (exprNode.type === 'VarRef') {
      const tDef = this._requireVar(exprNode.name, line);
      if (tDef.section === 'Constant') {
        throw new SclError(
          `Zeile ${line}: Die Konstante '#${exprNode.name}' darf im Programm nicht verändert werden.`,
          line
        );
      }
      this._checkTypeCompatibility(`#${exprNode.name}`, tDef.type, sourceType, line);
    } else if (exprNode.type === 'GlobalRef') {
      const gDef = this._requireGlobal(exprNode.name, line);
      this._checkTypeCompatibility(`"${exprNode.name}"`, gDef.type, sourceType, line);
    }
  }

  _validateCustomCallArgs(blockVars, args) {
    const paramByLower = new Map();
    for (const v of blockVars) {
      paramByLower.set(v.name.toLowerCase(), v);
    }

    for (const arg of args) {
      const exprType = this._validateExpr(arg.expr);
      const pDef = paramByLower.get(arg.name.toLowerCase());
      if (!pDef) {
        throw new SclError(
          `Zeile ${arg.line}: Der Baustein hat keinen Parameter namens '${arg.name}'.`,
          arg.line
        );
      }

      if (arg.dir === ':=') {
        if (pDef.section === 'Output') {
          throw new SclError(
            `Zeile ${arg.line}: '${pDef.name}' ist ein Ausgang (Output). Nutze '=>' statt ':='.`,
            arg.line
          );
        }
        if (pDef.section === 'InOut') {
          if (arg.expr.type !== 'VarRef' && arg.expr.type !== 'GlobalRef') {
            throw new SclError(
              `Zeile ${arg.line}: An den InOut-Parameter '${pDef.name}' muss eine Variable (z. B. #statZaehler) übergeben werden.`,
              arg.line
            );
          }
          if (arg.expr.type === 'VarRef') {
            const cDef = this._requireVar(arg.expr.name, arg.line);
            if (cDef.section === 'Constant') {
              throw new SclError(
                `Zeile ${arg.line}: Die Konstante '#${arg.expr.name}' darf im Programm nicht verändert werden.`,
                arg.line
              );
            }
          }
        }
        this._checkTypeCompatibility(pDef.name, pDef.type, exprType, arg.line, arg.expr);
      } else {
        if (pDef.section !== 'Output') {
          throw new SclError(
            `Zeile ${arg.line}: '${pDef.name}' ist kein Ausgang (Output). Nutze ':=' statt '=>'.`,
            arg.line
          );
        }
        if (arg.expr.type !== 'VarRef' && arg.expr.type !== 'GlobalRef') {
          throw new SclError(
            `Zeile ${arg.line}: Nach '=>' muss eine Zielvariable (z. B. #motor) stehen.`,
            arg.line
          );
        }
        this._validateOutputTarget(arg.expr, pDef.type, arg.line);
      }
    }
  }

  _validateExpr(node) {
    if (!node) return null;
    switch (node.type) {
      case 'Literal':
        return node.dataType || null;

      case 'GlobalRef': {
        const gDef = this._requireGlobal(node.name, node.line);
        return SCALAR_TYPES.has(gDef.type) ? gDef.type : null;
      }

      case 'VarRef': {
        const def = this._requireVar(node.name, node.line);
        if (SCALAR_TYPES.has(def.type) || parseUdtType(def.type)) return def.type;
        return null;
      }

      case 'ArrayRef': {
        const def = this._requireVar(node.name, node.line);
        const arrInfo = parseArrayType(def.type);
        if (!arrInfo) {
          throw new SclError(`Zeile ${node.line}: '#${node.name}' ist kein Array.`, node.line);
        }
        this._validateExpr(node.index);
        const idx = getConstantInt(node.index);
        if (idx !== null && (idx < arrInfo.low || idx > arrInfo.high)) {
          throw new SclError(
            `Zeile ${node.line}: Array-Index ${idx} liegt außerhalb von [${arrInfo.low}..${arrInfo.high}].`,
            node.line
          );
        }
        if (SCALAR_TYPES.has(arrInfo.elemType) || parseUdtType(arrInfo.elemType)) {
          return arrInfo.elemType;
        }
        return null;
      }

      case 'ArrayMemberRef': {
        const def = this._requireVar(node.name, node.line);
        const arrInfo = parseArrayType(def.type);
        if (!arrInfo) {
          throw new SclError(`Zeile ${node.line}: '#${node.name}' ist kein Array.`, node.line);
        }
        this._validateExpr(node.index);
        const idx = getConstantInt(node.index);
        if (idx !== null && (idx < arrInfo.low || idx > arrInfo.high)) {
          throw new SclError(
            `Zeile ${node.line}: Array-Index ${idx} liegt außerhalb von [${arrInfo.low}..${arrInfo.high}].`,
            node.line
          );
        }
        const udtName = parseUdtType(arrInfo.elemType);
        if (!udtName) {
          throw new SclError(
            `Zeile ${node.line}: '#${node.name}[...]' ist keine Struktur (kein PLC-Datentyp) und hat kein Feld '.${node.member}'.`,
            node.line
          );
        }
        const fieldDef = this._resolveUdtField(udtName, node.member, node.line);
        return SCALAR_TYPES.has(fieldDef.type) ? fieldDef.type : null;
      }

      case 'MemberRef': {
        const def = this._requireVar(node.name, node.line);
        if (FB_TYPES.has(def.type)) {
          const spec = FB_SPECS[def.type];
          const upper = node.member.toUpperCase();
          if (!spec.in.includes(upper) && !spec.out.includes(upper)) {
            throw new SclError(
              `Zeile ${node.line}: '#${node.name}' hat keinen Ausgang namens '.${node.member}'.`,
              node.line
            );
          }
          return spec.types[upper] || null;
        }
        const customBlock = this.blocks[def.type];
        if (customBlock && customBlock.kind === 'FB') {
          const target = (customBlock.vars || []).find(
            (v) => v.name.toLowerCase() === node.member.toLowerCase()
          );
          if (!target) {
            throw new SclError(
              `Zeile ${node.line}: '#${node.name}' hat keinen Ausgang namens '.${node.member}'.`,
              node.line
            );
          }
          return SCALAR_TYPES.has(target.type) ? target.type : null;
        }
        const udtName = parseUdtType(def.type);
        if (udtName) {
          const fieldDef = this._resolveUdtField(udtName, node.member, node.line);
          return SCALAR_TYPES.has(fieldDef.type) ? fieldDef.type : null;
        }
        throw new SclError(
          `Zeile ${node.line}: '#${node.name}' ist kein Baustein und keine Struktur und hat kein Feld '.${node.member}'.`,
          node.line
        );
      }

      case 'FuncCall': {
        const required = BUILTIN_FUNCS[node.name];
        if (!required) {
          throw new SclError(`Zeile ${node.line}: Unbekannte Funktion '${node.name}'.`, node.line);
        }
        const args = node.args || [];
        for (const a of args) {
          this._validateExpr(a.expr);
        }
        const resolveArgType = (names, posIdx) => {
          const upperNames = names.map((n) => n.toUpperCase());
          const named = args.find((a) => a.name && upperNames.includes(a.name.toUpperCase()));
          if (named) return this._validateExpr(named.expr);
          if (args[posIdx] && !args[posIdx].name) return this._validateExpr(args[posIdx].expr);
          throw new SclError(
            `Zeile ${node.line}: In '${node.name}(...)' fehlt der Parameter '${names[0]}'.`,
            node.line
          );
        };

        const resolvedTypes = required.map((r) => resolveArgType(r.names, r.pos));
        if (node.name === 'INT_TO_REAL' || node.name === 'NORM_X' || node.name === 'SCALE_X') return 'Real';
        if (node.name === 'REAL_TO_INT') return 'Int';
        if (node.name === 'TRUNC') return 'DInt';
        if (node.name === 'ABS') return resolvedTypes[0] || null;
        if (node.name === 'MIN' || node.name === 'MAX') {
          if (resolvedTypes.includes('Real')) return 'Real';
          if (resolvedTypes.includes('DInt')) return 'DInt';
          return resolvedTypes[0] || resolvedTypes[1] || null;
        }
        if (node.name === 'LIMIT') {
          if (resolvedTypes.includes('Real')) return 'Real';
          return resolvedTypes[1] || resolvedTypes[0] || resolvedTypes[2] || null;
        }
        return null;
      }

      case 'Unary': {
        const t = this._validateExpr(node.arg);
        if (node.op === 'NOT') return 'Bool';
        return t;
      }

      case 'Binary': {
        const lt = this._validateExpr(node.left);
        const rt = this._validateExpr(node.right);

        if (node.op === '/' && isZeroLiteral(node.right)) {
          throw new SclError(`Zeile ${node.line}: Division durch 0 ist nicht erlaubt!`, node.line);
        }
        if (node.op === 'MOD' && isZeroLiteral(node.right)) {
          throw new SclError(`Zeile ${node.line}: MOD durch 0 ist nicht erlaubt!`, node.line);
        }

        if (['AND', 'OR', 'XOR', '=', '<>', '<', '>', '<=', '>='].includes(node.op)) {
          return 'Bool';
        }
        if (node.op === 'MOD') return 'Int';
        if (lt === 'Real' || rt === 'Real') return 'Real';
        if (lt === 'Time' || rt === 'Time') return 'Time';
        if (lt === 'DInt' || rt === 'DInt') return 'DInt';
        if (lt === 'Int' || rt === 'Int') return 'Int';
        return null;
      }
    }
    return null;
  }

  reset() {
    this.memory = {};
    for (const v of this.varDefs) {
      this.memory[v.name] = defaultValueFor(v.type, v.startValue, this.blocks, this.udts);
    }
    this.globalMemory = {};
    for (const g of this.globalDefs) {
      this.globalMemory[g.name] = defaultValueFor(g.type, g.startValue, this.blocks, this.udts);
    }
    this.cycleCount = 0;
  }

  setInput(name, value) {
    if (this.varMap.has(name)) {
      this.memory[name] = value;
    }
  }

  getValue(name) {
    return this.memory[name];
  }

  setGlobal(name, value) {
    if (this.globalMap.has(name)) {
      this.globalMemory[name] = value;
    }
  }

  getGlobal(name) {
    return this.globalMemory[name];
  }

  getSnapshot() {
    const out = {};
    for (const v of this.varDefs) {
      out[v.name] = this.memory[v.name];
    }
    return out;
  }

  getGlobalSnapshot() {
    const out = {};
    for (const g of this.globalDefs) {
      out[g.name] = this.globalMemory[g.name];
    }
    return out;
  }

  step(cycleMs = 10) {
    for (const v of this.varDefs) {
      if (v.section === 'Temp') {
        this.memory[v.name] = defaultValueFor(v.type, v.startValue, this.blocks, this.udts);
      }
    }

    this._loopCount = 0;
    this._cycleMs = cycleMs;
    this._execBlock(this.ast.body);
    this.cycleCount++;
  }

  _execBlock(stmts) {
    for (const stmt of stmts) {
      const signal = this._execStmt(stmt);
      if (signal === 'EXIT') return 'EXIT';
    }
    return null;
  }

  _execStmt(stmt) {
    switch (stmt.type) {
      case 'Region':
        return this._execBlock(stmt.body);

      case 'Assign': {
        const evaluated = this._eval(stmt.value);
        if (stmt.isGlobal) {
          const gDef = this._requireGlobal(stmt.target, stmt.line);
          this.globalMemory[stmt.target] = this._coerce(evaluated.value, gDef.type, stmt.line);
          return null;
        }
        const def = this._requireVar(stmt.target, stmt.line);
        if (def.section === 'Constant') {
          throw new SclError(
            `Zeile ${stmt.line}: Die Konstante '#${stmt.target}' darf im Programm nicht verändert werden.`,
            stmt.line
          );
        }
        if (stmt.index) {
          const arr = this.memory[stmt.target];
          if (!arr || !Array.isArray(arr.items)) {
            throw new SclError(`Zeile ${stmt.line}: '#${stmt.target}' ist kein Array.`, stmt.line);
          }
          const idx = Math.trunc(this._eval(stmt.index).value);
          if (idx < arr.low || idx > arr.high) {
            throw new SclError(
              `Zeile ${stmt.line}: Array-Index ${idx} liegt außerhalb von [${arr.low}..${arr.high}].`,
              stmt.line
            );
          }
          if (stmt.member) {
            const structObj = arr.items[idx - arr.low];
            const fieldDef = this._resolveUdtField(structObj.__udt, stmt.member, stmt.line);
            structObj.fields[fieldDef.name] = this._coerce(evaluated.value, fieldDef.type, stmt.line);
          } else if (evaluated.value && evaluated.value.__udt) {
            arr.items[idx - arr.low] = cloneUdtInstance(evaluated.value);
          } else {
            arr.items[idx - arr.low] = this._coerce(evaluated.value, arr.elemType, stmt.line);
          }
        } else if (stmt.member) {
          const structObj = this.memory[stmt.target];
          const fieldDef = this._resolveUdtField(structObj.__udt, stmt.member, stmt.line);
          structObj.fields[fieldDef.name] = this._coerce(evaluated.value, fieldDef.type, stmt.line);
        } else if (evaluated.value && evaluated.value.__udt) {
          this.memory[stmt.target] = cloneUdtInstance(evaluated.value);
        } else {
          this.memory[stmt.target] = this._coerce(evaluated.value, def.type, stmt.line);
        }
        return null;
      }

      case 'FbCall':
        this._execFbCall(stmt);
        return null;

      case 'BlockCall':
        this._execBlockCall(stmt);
        return null;

      case 'If': {
        for (const br of stmt.branches) {
          if (Boolean(this._eval(br.test).value)) {
            return this._execBlock(br.body);
          }
        }
        if (stmt.elseBody) return this._execBlock(stmt.elseBody);
        return null;
      }

      case 'Case': {
        const val = Math.trunc(this._eval(stmt.expr).value);
        for (const c of stmt.cases) {
          const matched = c.labels.some((lbl) =>
            lbl.kind === 'single' ? val === lbl.value : val >= lbl.low && val <= lbl.high
          );
          if (matched) return this._execBlock(c.body);
        }
        if (stmt.elseBody) return this._execBlock(stmt.elseBody);
        return null;
      }

      case 'For': {
        this._requireVar(stmt.variable, stmt.line);
        let current = Math.trunc(this._eval(stmt.from).value);
        const end = Math.trunc(this._eval(stmt.to).value);
        const step = stmt.by ? Math.trunc(this._eval(stmt.by).value) : 1;
        if (step === 0) {
          throw new SclError(`Zeile ${stmt.line}: Die Schrittweite BY darf nicht 0 sein.`, stmt.line);
        }
        while (step > 0 ? current <= end : current >= end) {
          this._tickWatchdog(stmt.line);
          this.memory[stmt.variable] = current;
          const sig = this._execBlock(stmt.body);
          if (sig === 'EXIT') break;
          current += step;
        }
        return null;
      }

      case 'While': {
        while (Boolean(this._eval(stmt.test).value)) {
          this._tickWatchdog(stmt.line);
          const sig = this._execBlock(stmt.body);
          if (sig === 'EXIT') break;
        }
        return null;
      }

      case 'Repeat': {
        do {
          this._tickWatchdog(stmt.line);
          const sig = this._execBlock(stmt.body);
          if (sig === 'EXIT') break;
        } while (!Boolean(this._eval(stmt.test).value));
        return null;
      }

      case 'Exit':
        return 'EXIT';
    }
  }

  _tickWatchdog(line) {
    this._loopCount++;
    if (this._loopCount > MAX_LOOP_ITERATIONS) {
      throw new SclError(
        `Zeile ${line}: Zykluszeit überschritten – die CPU würde jetzt in STOP gehen! ` +
          `Die Schleife lief über ${MAX_LOOP_ITERATIONS} Mal in einem Zyklus. Prüfe deine Abbruchbedingung.`,
        line
      );
    }
  }

  _writeTargetExpr(exprNode, value, line) {
    if (exprNode.type === 'VarRef') {
      const def = this._requireVar(exprNode.name, line);
      this.memory[exprNode.name] = this._coerce(value, def.type, line);
    } else if (exprNode.type === 'GlobalRef') {
      const gDef = this._requireGlobal(exprNode.name, line);
      this.globalMemory[exprNode.name] = this._coerce(value, gDef.type, line);
    }
  }

  _execBlockCall(stmt) {
    if (this.varMap.has(stmt.name)) {
      const inst = this.memory[stmt.name];
      if (inst && inst.__customFb) {
        this._invokeCustomPlc(inst.plc, stmt.args, stmt.line);
        return;
      }
    }
    const blockDef = this.blocks[stmt.name];
    if (blockDef && blockDef.kind === 'FC') {
      const fcPlc = new SclPlc(blockDef.vars, blockDef.code, this.blocks, this.globalDefs, this.udts);
      this._invokeCustomPlc(fcPlc, stmt.args, stmt.line);
      return;
    }
    throw new SclError(
      `Zeile ${stmt.line}: Der Baustein '${stmt.name}' existiert nicht. Prüfe die Schreibweise.`,
      stmt.line
    );
  }

  _invokeCustomPlc(subPlc, args, callLine) {
    const paramByLower = new Map();
    for (const v of subPlc.varDefs) {
      paramByLower.set(v.name.toLowerCase(), v);
    }

    const inOutBindings = [];
    const outBindings = [];

    for (const arg of args) {
      const pDef = paramByLower.get(arg.name.toLowerCase());
      if (!pDef) {
        throw new SclError(
          `Zeile ${arg.line}: Der Baustein hat keinen Parameter namens '${arg.name}'.`,
          arg.line
        );
      }

      if (arg.dir === ':=') {
        if (pDef.section === 'Output') {
          throw new SclError(
            `Zeile ${arg.line}: '${pDef.name}' ist ein Ausgang (Output). Nutze '=>' statt ':='.`,
            arg.line
          );
        }
        const val = this._eval(arg.expr).value;
        subPlc.memory[pDef.name] = subPlc._coerce(val, pDef.type, arg.line);

        if (pDef.section === 'InOut') {
          if (arg.expr.type !== 'VarRef' && arg.expr.type !== 'GlobalRef') {
            throw new SclError(
              `Zeile ${arg.line}: An den InOut-Parameter '${pDef.name}' muss eine Variable (z. B. #statZaehler) übergeben werden.`,
              arg.line
            );
          }
          inOutBindings.push({ paramName: pDef.name, exprNode: arg.expr, line: arg.line });
        }
      } else {
        if (pDef.section !== 'Output') {
          throw new SclError(
            `Zeile ${arg.line}: '${pDef.name}' ist kein Ausgang (Output). Nutze ':=' statt '=>'.`,
            arg.line
          );
        }
        if (arg.expr.type !== 'VarRef' && arg.expr.type !== 'GlobalRef') {
          throw new SclError(
            `Zeile ${arg.line}: Nach '=>' muss eine Zielvariable (z. B. #motor) stehen.`,
            arg.line
          );
        }
        outBindings.push({ paramName: pDef.name, exprNode: arg.expr, line: arg.line });
      }
    }

    subPlc.step(this._cycleMs);

    for (const b of inOutBindings) {
      this._writeTargetExpr(b.exprNode, subPlc.memory[b.paramName], b.line);
    }
    for (const b of outBindings) {
      this._writeTargetExpr(b.exprNode, subPlc.memory[b.paramName], b.line);
    }
  }

  _execFbCall(stmt) {
    this._requireVar(stmt.instance, stmt.line);
    const inst = this.memory[stmt.instance];
    if (!inst || (!inst.__fb && !inst.__customFb)) {
      throw new SclError(
        `Zeile ${stmt.line}: '#${stmt.instance}' ist kein Timer-, Zähler-, Flanken- oder FB-Baustein.`,
        stmt.line
      );
    }

    if (inst.__customFb) {
      this._invokeCustomPlc(inst.plc, stmt.args, stmt.line);
      return;
    }

    const outputs = [];
    for (const arg of stmt.args) {
      const pName = arg.name.toUpperCase();
      if (arg.dir === ':=') {
        inst[pName] = this._eval(arg.expr).value;
      } else {
        outputs.push({ ...arg, upperName: pName });
      }
    }

    const dt = this._cycleMs;
    switch (inst.__fb) {
      case 'TON':
        if (inst.IN) {
          inst.ET = Math.min(inst.ET + dt, inst.PT);
          inst.Q = inst.ET >= inst.PT;
        } else {
          inst.ET = 0;
          inst.Q = false;
        }
        break;

      case 'TOF':
        if (inst.IN) {
          inst.Q = true;
          inst.ET = 0;
        } else if (inst.Q) {
          inst.ET = Math.min(inst.ET + dt, inst.PT);
          if (inst.ET >= inst.PT) inst.Q = false;
        }
        break;

      case 'TP': {
        let startedNow = false;
        if (inst.IN && !inst._prevIn && !inst._running && inst.PT > 0) {
          inst._running = true;
          inst.ET = 0;
          inst.Q = true;
          startedNow = true;
        }
        if (inst._running) {
          inst.ET = Math.min(inst.ET + dt, inst.PT);
          if (!startedNow && inst.ET >= inst.PT) {
            inst._running = false;
            inst.Q = false;
          }
        } else if (!inst.IN) {
          inst.ET = 0;
        }
        inst._prevIn = Boolean(inst.IN);
        break;
      }

      case 'CTU':
        if (inst.R) {
          inst.CV = 0;
        } else if (inst.CU && !inst._prevCu) {
          inst.CV += 1;
        }
        inst._prevCu = Boolean(inst.CU);
        inst.Q = inst.CV >= inst.PV;
        break;

      case 'CTD':
        if (inst.LD) {
          inst.CV = inst.PV;
        } else if (inst.CD && !inst._prevCd) {
          inst.CV -= 1;
        }
        inst._prevCd = Boolean(inst.CD);
        inst.Q = inst.CV <= 0;
        break;

      case 'CTUD':
        if (inst.R) {
          inst.CV = 0;
        } else if (inst.LD) {
          inst.CV = inst.PV;
        } else {
          if (inst.CU && !inst._prevCu) inst.CV += 1;
          if (inst.CD && !inst._prevCd) inst.CV -= 1;
        }
        inst._prevCu = Boolean(inst.CU);
        inst._prevCd = Boolean(inst.CD);
        inst.QU = inst.CV >= inst.PV;
        inst.QD = inst.CV <= 0;
        break;

      case 'R_TRIG':
        inst.Q = Boolean(inst.CLK) && !inst._prevClk;
        inst._prevClk = Boolean(inst.CLK);
        break;

      case 'F_TRIG':
        inst.Q = !Boolean(inst.CLK) && inst._prevClk;
        inst._prevClk = Boolean(inst.CLK);
        break;
    }

    for (const out of outputs) {
      this._writeTargetExpr(out.expr, inst[out.upperName], out.line);
    }
  }

  _evalFunc(node) {
    const args = node.args || [];
    const getArg = (names, posIdx) => {
      const upperNames = names.map((n) => n.toUpperCase());
      const named = args.find((a) => a.name && upperNames.includes(a.name.toUpperCase()));
      if (named) return this._eval(named.expr);
      if (args[posIdx] && !args[posIdx].name) return this._eval(args[posIdx].expr);
      throw new SclError(
        `Zeile ${node.line}: In '${node.name}(...)' fehlt der Parameter '${names[0]}'.`,
        node.line
      );
    };

    switch (node.name) {
      case 'INT_TO_REAL': {
        const a = getArg(['IN'], 0);
        return { value: Number(a.value), dataType: 'Real' };
      }
      case 'REAL_TO_INT': {
        const a = getArg(['IN'], 0);
        return { value: roundHalfEven(Number(a.value)), dataType: 'Int' };
      }
      case 'ABS': {
        const a = getArg(['IN'], 0);
        return { value: Math.abs(Number(a.value)), dataType: a.dataType };
      }
      case 'TRUNC': {
        const a = getArg(['IN'], 0);
        return { value: Math.trunc(Number(a.value)), dataType: 'DInt' };
      }
      case 'MIN': {
        const a = getArg(['IN1'], 0);
        const b = getArg(['IN2'], 1);
        const isReal = a.dataType === 'Real' || b.dataType === 'Real';
        return { value: Math.min(Number(a.value), Number(b.value)), dataType: isReal ? 'Real' : a.dataType };
      }
      case 'MAX': {
        const a = getArg(['IN1'], 0);
        const b = getArg(['IN2'], 1);
        const isReal = a.dataType === 'Real' || b.dataType === 'Real';
        return { value: Math.max(Number(a.value), Number(b.value)), dataType: isReal ? 'Real' : a.dataType };
      }
      case 'LIMIT': {
        const mn = getArg(['MN'], 0);
        const val = getArg(['IN'], 1);
        const mx = getArg(['MX'], 2);
        const isReal = mn.dataType === 'Real' || val.dataType === 'Real' || mx.dataType === 'Real';
        const clamped = Math.min(Math.max(Number(val.value), Number(mn.value)), Number(mx.value));
        return { value: clamped, dataType: isReal ? 'Real' : val.dataType };
      }
      case 'NORM_X': {
        const mn = Number(getArg(['MIN'], 0).value);
        const val = Number(getArg(['VALUE'], 1).value);
        const mx = Number(getArg(['MAX'], 2).value);
        if (mx === mn) {
          throw new SclError(`Zeile ${node.line}: In NORM_X dürfen MIN und MAX nicht gleich sein (Division durch 0).`, node.line);
        }
        return { value: (val - mn) / (mx - mn), dataType: 'Real' };
      }
      case 'SCALE_X': {
        const mn = Number(getArg(['MIN'], 0).value);
        const val = Number(getArg(['VALUE'], 1).value);
        const mx = Number(getArg(['MAX'], 2).value);
        return { value: val * (mx - mn) + mn, dataType: 'Real' };
      }
      default:
        throw new SclError(`Zeile ${node.line}: Unbekannte Funktion '${node.name}'.`, node.line);
    }
  }

  _eval(node) {
    switch (node.type) {
      case 'Literal':
        return { value: node.value, dataType: node.dataType };

      case 'GlobalRef': {
        const gDef = this._requireGlobal(node.name, node.line);
        return { value: this.globalMemory[node.name], dataType: gDef.type };
      }

      case 'VarRef': {
        const def = this._requireVar(node.name, node.line);
        return { value: this.memory[node.name], dataType: def.type };
      }

      case 'ArrayRef': {
        this._requireVar(node.name, node.line);
        const arr = this.memory[node.name];
        const idx = Math.trunc(this._eval(node.index).value);
        if (idx < arr.low || idx > arr.high) {
          throw new SclError(
            `Zeile ${node.line}: Array-Index ${idx} liegt außerhalb von [${arr.low}..${arr.high}].`,
            node.line
          );
        }
        return { value: arr.items[idx - arr.low], dataType: arr.elemType };
      }

      case 'ArrayMemberRef': {
        this._requireVar(node.name, node.line);
        const arr = this.memory[node.name];
        const idx = Math.trunc(this._eval(node.index).value);
        if (idx < arr.low || idx > arr.high) {
          throw new SclError(
            `Zeile ${node.line}: Array-Index ${idx} liegt außerhalb von [${arr.low}..${arr.high}].`,
            node.line
          );
        }
        const structObj = arr.items[idx - arr.low];
        const fieldDef = this._resolveUdtField(structObj.__udt, node.member, node.line);
        return { value: structObj.fields[fieldDef.name], dataType: fieldDef.type };
      }

      case 'MemberRef': {
        this._requireVar(node.name, node.line);
        const inst = this.memory[node.name];
        if (inst && inst.__udt) {
          const fieldDef = this._resolveUdtField(inst.__udt, node.member, node.line);
          return { value: inst.fields[fieldDef.name], dataType: fieldDef.type };
        }
        if (inst && inst.__customFb) {
          const target = inst.plc.varDefs.find(
            (v) => v.name.toLowerCase() === node.member.toLowerCase()
          );
          if (!target) {
            throw new SclError(
              `Zeile ${node.line}: '#${node.name}' hat keinen Ausgang namens '.${node.member}'.`,
              node.line
            );
          }
          return { value: inst.plc.memory[target.name], dataType: target.type };
        }
        const upper = node.member.toUpperCase();
        if (!inst || !(upper in inst)) {
          throw new SclError(
            `Zeile ${node.line}: '#${node.name}' hat keinen Ausgang namens '.${node.member}'.`,
            node.line
          );
        }
        const val = inst[upper];
        const dt = typeof val === 'boolean' ? 'Bool' : upper === 'ET' || upper === 'PT' ? 'Time' : 'Int';
        return { value: val, dataType: dt };
      }

      case 'FuncCall':
        return this._evalFunc(node);

      case 'Unary': {
        const v = this._eval(node.arg);
        if (node.op === 'NOT') return { value: !Boolean(v.value), dataType: 'Bool' };
        if (node.op === '-') return { value: -Number(v.value), dataType: v.dataType };
        return v;
      }

      case 'Binary': {
        const l = this._eval(node.left);
        const r = this._eval(node.right);
        const isReal = l.dataType === 'Real' || r.dataType === 'Real';
        switch (node.op) {
          case 'AND': return { value: Boolean(l.value) && Boolean(r.value), dataType: 'Bool' };
          case 'OR':  return { value: Boolean(l.value) || Boolean(r.value), dataType: 'Bool' };
          case 'XOR': return { value: Boolean(l.value) !== Boolean(r.value), dataType: 'Bool' };
          case '=':   return { value: cmpValue(l) === cmpValue(r, l), dataType: 'Bool' };
          case '<>':  return { value: cmpValue(l) !== cmpValue(r, l), dataType: 'Bool' };
          case '<':   return { value: l.value < r.value, dataType: 'Bool' };
          case '>':   return { value: l.value > r.value, dataType: 'Bool' };
          case '<=':  return { value: l.value <= r.value, dataType: 'Bool' };
          case '>=':  return { value: l.value >= r.value, dataType: 'Bool' };
          case '+':   return { value: l.value + r.value, dataType: isReal ? 'Real' : l.dataType };
          case '-':   return { value: l.value - r.value, dataType: isReal ? 'Real' : l.dataType };
          case '*':   return { value: l.value * r.value, dataType: isReal ? 'Real' : l.dataType };
          case '/':
            if (r.value === 0) {
              throw new SclError(`Zeile ${node.line}: Division durch 0 ist nicht erlaubt!`, node.line);
            }
            return isReal
              ? { value: l.value / r.value, dataType: 'Real' }
              : { value: Math.trunc(l.value / r.value), dataType: 'Int' };
          case 'MOD':
            if (r.value === 0) {
              throw new SclError(`Zeile ${node.line}: MOD durch 0 ist nicht erlaubt!`, node.line);
            }
            return { value: Math.trunc(l.value) % Math.trunc(r.value), dataType: 'Int' };
        }
      }
    }
  }

  _requireVar(name, line) {
    const def = this.varMap.get(name);
    if (!def) {
      throw new SclError(
        `Zeile ${line}: Die Variable '#${name}' existiert nicht in der Schnittstelle.`,
        line
      );
    }
    return def;
  }

  _requireGlobal(name, line) {
    const def = this.globalMap.get(name);
    if (!def) {
      throw new SclError(
        `Zeile ${line}: Die globale PLC-Variable "${name}" existiert nicht in der PLC-Variablentabelle.`,
        line
      );
    }
    return def;
  }

  _coerce(value, type, line) {
    if (type === 'Bool') return Boolean(value);
    if (type === 'Int') {
      const n = Math.trunc(Number(value));
      if (n < -32768 || n > 32767) {
        throw new SclError(`Zeile ${line}: Wert ${n} passt nicht in Int (-32768 bis 32767). Nutze DInt.`, line);
      }
      return n;
    }
    if (type === 'DInt' || type === 'Time') return Math.trunc(Number(value));
    if (type === 'Real') return Number(value);
    return value;
  }
}