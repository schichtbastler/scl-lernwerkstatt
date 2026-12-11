import { parseScl } from './parser.js';
import { SclError, parseTimeLiteral } from './lexer.js';

const MAX_LOOP_ITERATIONS = 10000;
const FB_TYPES = new Set(['TON', 'TOF', 'TP', 'CTU', 'CTD', 'CTUD', 'R_TRIG', 'F_TRIG']);

export function defaultValueFor(type, startValue, blocks = {}) {
  if (type.startsWith('Array[')) {
    const m = /^Array\[(-?\d+)\.\.(-?\d+)\]\s+of\s+(\w+)$/i.exec(type);
    if (!m) return { low: 0, high: 0, elemType: 'Int', items: [0] };
    const low = parseInt(m[1], 10);
    const high = parseInt(m[2], 10);
    const elemType = m[3];
    const items = [];
    for (let i = low; i <= high; i++) items.push(defaultValueFor(elemType, undefined, blocks));
    return { low, high, elemType, items };
  }
  if (FB_TYPES.has(type)) {
    return createFbInstance(type);
  }
  if (blocks && blocks[type] && blocks[type].kind === 'FB') {
    const subPlc = new SclPlc(blocks[type].vars, blocks[type].code, blocks);
    return { __customFb: type, plc: subPlc };
  }
  if (startValue !== undefined && startValue !== '' && startValue !== null) {
    if (type === 'Bool') return startValue === true || String(startValue).toLowerCase() === 'true';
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

export class SclPlc {
  /**
   * @param {Array<{section:string, name:string, type:string, startValue?:any}>} vars
   * @param {string} source
   * @param {Record<string, {kind:'FC'|'FB', vars:Array, code:string}>} blocks
   * @param {Array<{name:string, section?:string, type:string, address?:string, startValue?:any}>} globals
   */
  constructor(vars, source, blocks = {}, globals = []) {
    this.varDefs = vars.map((v) => ({ ...v }));
    this.blocks = blocks || {};
    this.globalDefs = (globals || []).map((g) => ({ ...g }));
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
    this.ast = parseScl(source, declared);
    this._validateGlobals(this.ast.body);
    this.reset();
  }

  _validateGlobals(stmts) {
    if (!Array.isArray(stmts)) return;
    for (const stmt of stmts) {
      if (!stmt) continue;
      switch (stmt.type) {
        case 'Region':
          this._validateGlobals(stmt.body);
          break;
        case 'Assign':
          if (stmt.isGlobal) {
            this._requireGlobal(stmt.target, stmt.line);
          }
          if (stmt.index) this._validateGlobalsExpr(stmt.index);
          this._validateGlobalsExpr(stmt.value);
          break;
        case 'FbCall':
        case 'BlockCall':
          for (const arg of stmt.args || []) {
            this._validateGlobalsExpr(arg.expr);
          }
          break;
        case 'If':
          for (const br of stmt.branches || []) {
            this._validateGlobalsExpr(br.test);
            this._validateGlobals(br.body);
          }
          if (stmt.elseBody) this._validateGlobals(stmt.elseBody);
          break;
        case 'Case':
          this._validateGlobalsExpr(stmt.expr);
          for (const c of stmt.cases || []) {
            this._validateGlobals(c.body);
          }
          if (stmt.elseBody) this._validateGlobals(stmt.elseBody);
          break;
        case 'For':
          this._validateGlobalsExpr(stmt.from);
          this._validateGlobalsExpr(stmt.to);
          if (stmt.by) this._validateGlobalsExpr(stmt.by);
          this._validateGlobals(stmt.body);
          break;
        case 'While':
          this._validateGlobalsExpr(stmt.test);
          this._validateGlobals(stmt.body);
          break;
        case 'Repeat':
          this._validateGlobals(stmt.body);
          this._validateGlobalsExpr(stmt.test);
          break;
      }
    }
  }

  _validateGlobalsExpr(node) {
    if (!node) return;
    switch (node.type) {
      case 'GlobalRef':
        this._requireGlobal(node.name, node.line);
        break;
      case 'ArrayRef':
        this._validateGlobalsExpr(node.index);
        break;
      case 'FuncCall':
        if (Array.isArray(node.args)) {
          for (const a of node.args) this._validateGlobalsExpr(a.expr);
        } else if (node.arg) {
          this._validateGlobalsExpr(node.arg);
        }
        break;
      case 'Unary':
        this._validateGlobalsExpr(node.arg);
        break;
      case 'Binary':
        this._validateGlobalsExpr(node.left);
        this._validateGlobalsExpr(node.right);
        break;
    }
  }

  reset() {
    this.memory = {};
    for (const v of this.varDefs) {
      this.memory[v.name] = defaultValueFor(v.type, v.startValue, this.blocks);
    }
    this.globalMemory = {};
    for (const g of this.globalDefs) {
      this.globalMemory[g.name] = defaultValueFor(g.type, g.startValue, this.blocks);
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
        this.memory[v.name] = defaultValueFor(v.type, v.startValue, this.blocks);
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
          arr.items[idx - arr.low] = this._coerce(evaluated.value, arr.elemType, stmt.line);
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
      const fcPlc = new SclPlc(blockDef.vars, blockDef.code, this.blocks, this.globalDefs);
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

      case 'TP':
        if (inst.IN && !inst._prevIn && !inst._running) {
          inst._running = true;
          inst.ET = 0;
          inst.Q = true;
        }
        if (inst._running) {
          inst.ET = Math.min(inst.ET + dt, inst.PT);
          if (inst.ET >= inst.PT) {
            inst._running = false;
            inst.Q = false;
          }
        } else if (!inst.IN) {
          inst.ET = 0;
        }
        inst._prevIn = Boolean(inst.IN);
        break;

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
        return { value: Math.round(Number(a.value)), dataType: 'Int' };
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

      case 'MemberRef': {
        this._requireVar(node.name, node.line);
        const inst = this.memory[node.name];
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
          case '=':   return { value: l.value === r.value, dataType: 'Bool' };
          case '<>':  return { value: l.value !== r.value, dataType: 'Bool' };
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