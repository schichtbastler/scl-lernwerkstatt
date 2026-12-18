import { tokenize, SclError } from './lexer.js';

export function parseScl(source, declaredNames = new Set()) {
  const tokens = tokenize(source);
  let pos = 0;
  let loopDepth = 0;

  // SCL ist im TIA Portal nicht case-sensitiv: #statmotor meint #statMotor
  const canonical = new Map();
  for (const n of declaredNames) canonical.set(String(n).toLowerCase(), n);
  for (const tok of tokens) {
    if (tok.type === 'VAR' && !declaredNames.has(tok.value)) {
      const c = canonical.get(String(tok.value).toLowerCase());
      if (c) tok.value = c;
    }
  }

  const peek = (offset = 0) => tokens[pos + offset] || tokens[tokens.length - 1];
  const next = () => tokens[pos++];

  function match(type, value = null) {
    const t = peek();
    if (t.type === type && (value === null || t.value === value)) {
      pos++;
      return t;
    }
    return null;
  }

  function expectSemicolon(prevLine) {
    if (!match('SYM', ';')) {
      throw new SclError(
        `Zeile ${prevLine}: Hier fehlt ein Semikolon (;) am Ende der Anweisung.`,
        prevLine
      );
    }
  }

  function expectKw(kw, hint) {
    const t = peek();
    if (t.type === 'KW' && t.value === kw) return next();
    throw new SclError(
      hint || `Zeile ${t.line}: Hier wird das Schlüsselwort '${kw}' erwartet.`,
      t.line
    );
  }

  function rejectAssignInCondition(context) {
    const t = peek();
    if (t.type === 'OP' && t.value === ':=') {
      throw new SclError(
        `Zeile ${t.line}: In der ${context}-Bedingung wird verglichen, nicht zugewiesen. Schreibe '=' (oder z. B. '>=') statt ':='.`,
        t.line
      );
    }
  }

  function parseProgram() {
    const body = [];
    while (peek().type !== 'EOF') {
      body.push(parseStatement());
    }
    return { type: 'Program', body };
  }

  function parseCallArgs() {
    const args = [];
    if (!match('SYM', ')')) {
      do {
        const p = peek();
        if (p.type !== 'IDENT' && p.type !== 'KW') {
          throw new SclError(
            `Zeile ${p.line}: Im Baustein-Aufruf wird ein Parametername erwartet (z. B. IN, PT oder start).`,
            p.line
          );
        }
        const paramName = next().value;
        const op = next();
        if (op.type === 'SYM' && op.value === '=') {
          throw new SclError(
            `Zeile ${op.line}: '=' vergleicht nur. Für Parameter im Baustein-Aufruf schreibe ':=' (Eingang/InOut) oder '=>' (Ausgang).`,
            op.line
          );
        }
        if (op.type !== 'OP' || (op.value !== ':=' && op.value !== '=>')) {
          throw new SclError(
            `Zeile ${op.line}: Nach '${paramName}' muss ':=' oder '=>' stehen.`,
            op.line
          );
        }
        const expr = parseExpr();
        args.push({ name: paramName, dir: op.value, expr, line: p.line });
      } while (match('SYM', ','));

      if (!match('SYM', ')')) {
        throw new SclError(
          `Zeile ${peek().line}: Hier fehlt die schließende Klammer ')' für den Baustein-Aufruf.`,
          peek().line
        );
      }
    }
    return args;
  }

  function parseFuncArgs(funcName, openLine) {
    const args = [];
    if (!match('SYM', ')')) {
      do {
        const p = peek();
        const p1 = peek(1);
        if ((p.type === 'IDENT' || p.type === 'KW') && p1.type === 'OP' && p1.value === ':=') {
          const paramName = next().value;
          next(); // ':='
          const expr = parseExpr();
          args.push({ name: paramName, expr, line: p.line });
        } else if ((p.type === 'IDENT' || p.type === 'KW') && p1.type === 'SYM' && p1.value === '=') {
          throw new SclError(
            `Zeile ${p1.line}: '=' vergleicht nur. Für Parameter in '${funcName}(...)' schreibe ':=' (z. B. ${p.value} := ...).`,
            p1.line
          );
        } else {
          const expr = parseExpr();
          args.push({ name: null, expr, line: p.line });
        }
      } while (match('SYM', ','));

      if (!match('SYM', ')')) {
        throw new SclError(
          `Zeile ${openLine}: Schließende Klammer ')' nach '${funcName}(' fehlt.`,
          openLine
        );
      }
    }
    return args;
  }

  function parseStatement() {
    const t = peek();

    if (t.type === 'KW' && t.value === 'REGION') return parseRegion();
    if (t.type === 'KW' && t.value === 'END_REGION') {
      throw new SclError(
        `Zeile ${t.line}: END_REGION ohne passendes REGION davor.`,
        t.line
      );
    }
    if (t.type === 'KW' && t.value === 'IF') return parseIf();
    if (t.type === 'KW' && t.value === 'CASE') return parseCase();
    if (t.type === 'KW' && t.value === 'FOR') return parseFor();
    if (t.type === 'KW' && t.value === 'WHILE') return parseWhile();
    if (t.type === 'KW' && t.value === 'REPEAT') return parseRepeat();
    if (t.type === 'KW' && t.value === 'EXIT') {
      if (loopDepth === 0) {
        throw new SclError(
          `Zeile ${t.line}: EXIT ist nur innerhalb einer FOR-, WHILE- oder REPEAT-Schleife erlaubt.`,
          t.line
        );
      }
      next();
      expectSemicolon(t.line);
      return { type: 'Exit', line: t.line };
    }

    // Globale PLC-Variable ODER TIA-Bausteinaufruf in Anführungszeichen ("FC_Name"(...) / "InstanzDB"(...))
    if (t.type === 'GLOBAL') {
      const gTok = next();
      if (match('SYM', '(')) {
        const args = parseCallArgs();
        expectSemicolon(gTok.line);
        return { type: 'BlockCall', name: gTok.value, args, line: gTok.line };
      }
      const op = peek();
      if (op.type === 'SYM' && op.value === '=') {
        throw new SclError(
          `Zeile ${op.line}: '=' vergleicht nur. Für eine Zuweisung schreibe ':='.`,
          op.line
        );
      }
      if (!match('OP', ':=')) {
        throw new SclError(
          `Zeile ${op.line}: Nach "${gTok.value}" wird ':=' für eine Zuweisung oder '(' für einen Baustein-Aufruf erwartet.`,
          op.line
        );
      }
      const value = parseExpr();
      expectSemicolon(value.line || gTok.line);
      return { type: 'Assign', target: gTok.value, isGlobal: true, index: null, value, line: gTok.line };
    }

    // Globaler FC- oder Einzelinstanz-DB-Aufruf ohne #
    if (t.type === 'IDENT' && peek(1).type === 'SYM' && peek(1).value === '(') {
      const identTok = next();
      next(); // '('
      const args = parseCallArgs();
      expectSemicolon(identTok.line);
      return { type: 'BlockCall', name: identTok.value, args, line: identTok.line };
    }

    if (t.type === 'IDENT') {
      if (declaredNames.has(t.value)) {
        throw new SclError(
          `Zeile ${t.line}: Lokale Variablen beginnen in SCL mit '#'. Schreibe '#${t.value}'.`,
          t.line
        );
      }
      throw new SclError(
        `Zeile ${t.line}: '${t.value}' ist kein bekannter Befehl. Vergessen ein '#' vor eine lokale Variable oder '"' um eine globale PLC-Variable zu setzen?`,
        t.line
      );
    }

    if (t.type === 'VAR') {
      return parseVarStatement();
    }

    throw new SclError(
      `Zeile ${t.line}: Unerwartetes Element '${t.raw || t.value}'. Prüfe die Schreibweise.`,
      t.line
    );
  }

  function parseRegion() {
    const start = next(); // REGION
    const nameTok = match('REGION_NAME');
    const name = nameTok ? nameTok.value : '';
    const body = parseBlock(['END_REGION']);
    if (!match('KW', 'END_REGION')) {
      const label = name ? `'${name}' ` : '';
      throw new SclError(
        `Zeile ${start.line}: Die REGION ${label}wurde nicht mit END_REGION abgeschlossen.`,
        start.line
      );
    }
    match('SYM', ';'); // Optionales Semikolon nach END_REGION tolerieren
    return { type: 'Region', name, body, line: start.line };
  }

  function parseVarStatement() {
    const varTok = next();
    let indexExpr = null;
    let memberName = null;

    if (match('SYM', '(')) {
      const args = parseCallArgs();
      expectSemicolon(varTok.line);
      return { type: 'FbCall', instance: varTok.value, args, line: varTok.line };
    }

    if (match('SYM', '[')) {
      indexExpr = parseExpr();
      if (!match('SYM', ']')) {
        throw new SclError(`Zeile ${peek().line}: Hier fehlt die schließende Klammer ']'.`, peek().line);
      }
    }

    if (match('SYM', '.')) {
      const prop = next();
      if (prop.type !== 'IDENT' && prop.type !== 'KW') {
        throw new SclError(`Zeile ${prop.line}: Nach '.' wird ein Feldname erwartet.`, prop.line);
      }
      memberName = prop.value;
    }

    const op = peek();
    if (op.type === 'SYM' && op.value === '=') {
      throw new SclError(
        `Zeile ${op.line}: '=' vergleicht nur. Für eine Zuweisung schreibe ':='.`,
        op.line
      );
    }
    if (!match('OP', ':=')) {
      const suffix = memberName ? '.' + memberName : '';
      throw new SclError(
        `Zeile ${op.line}: Nach '#${varTok.value}${suffix}' wird ':=' für eine Zuweisung erwartet.`,
        op.line
      );
    }

    const value = parseExpr();
    expectSemicolon(value.line || varTok.line);
    const stmt = { type: 'Assign', target: varTok.value, isGlobal: false, index: indexExpr, value, line: varTok.line };
    if (memberName !== null) stmt.member = memberName;
    return stmt;
  }

  function parseBlock(stopKeywords) {
    const stmts = [];
    while (peek().type !== 'EOF') {
      const t = peek();
      if (t.type === 'KW' && stopKeywords.includes(t.value)) break;
      stmts.push(parseStatement());
    }
    return stmts;
  }

  function parseIf() {
    const start = next();
    const branches = [];
    const test = parseExpr();
    rejectAssignInCondition('IF');
    expectKw('THEN', `Zeile ${start.line}: Nach der IF-Bedingung fehlt das Wort 'THEN'.`);
    const body = parseBlock(['ELSIF', 'ELSE', 'END_IF', 'END_REGION']);
    branches.push({ test, body, line: start.line });

    while (match('KW', 'ELSIF')) {
      const eLine = tokens[pos - 1].line;
      const eTest = parseExpr();
      rejectAssignInCondition('ELSIF');
      expectKw('THEN', `Zeile ${eLine}: Nach der ELSIF-Bedingung fehlt das Wort 'THEN'.`);
      const eBody = parseBlock(['ELSIF', 'ELSE', 'END_IF', 'END_REGION']);
      branches.push({ test: eTest, body: eBody, line: eLine });
    }

    let elseBody = null;
    if (match('KW', 'ELSE')) {
      elseBody = parseBlock(['END_IF', 'END_REGION']);
    }

    const endTok = expectKw('END_IF', `Zeile ${start.line}: Das IF wurde nicht mit 'END_IF;' abgeschlossen.`);
    expectSemicolon(endTok.line);
    return { type: 'If', branches, elseBody, line: start.line };
  }

  function parseCase() {
    const start = next();
    const expr = parseExpr();
    expectKw('OF', `Zeile ${start.line}: Nach 'CASE <Variable>' fehlt das Wort 'OF'.`);
    const cases = [];
    let elseBody = null;

    while (
      peek().type !== 'EOF' &&
      !(peek().type === 'KW' && (peek().value === 'ELSE' || peek().value === 'END_CASE' || peek().value === 'END_REGION'))
    ) {
      const labels = [];
      do {
        const low = parseSignedInt();
        if (match('OP', '..')) {
          const high = parseSignedInt();
          if (high < low) {
            throw new SclError(
              `Zeile ${tokens[pos - 1].line}: Im CASE-Bereich ${low}..${high} muss die kleinere Zahl zuerst stehen (${high}..${low}).`,
              tokens[pos - 1].line
            );
          }
          labels.push({ kind: 'range', low, high });
        } else {
          labels.push({ kind: 'single', value: low });
        }
      } while (match('SYM', ','));

      if (!match('SYM', ':')) {
        throw new SclError(`Zeile ${peek().line}: Nach der CASE-Nummer fehlt ein Doppelpunkt ':'.`, peek().line);
      }

      const body = [];
      while (peek().type !== 'EOF') {
        const p = peek();
        if (p.type === 'KW' && (p.value === 'ELSE' || p.value === 'END_CASE' || p.value === 'END_REGION')) break;
        if (isCaseLabelStart()) break;
        body.push(parseStatement());
      }
      cases.push({ labels, body });
    }

    if (match('KW', 'ELSE')) {
      elseBody = parseBlock(['END_CASE', 'END_REGION']);
    }

    const endTok = expectKw('END_CASE', `Zeile ${start.line}: Das CASE wurde nicht mit 'END_CASE;' abgeschlossen.`);
    expectSemicolon(endTok.line);
    return { type: 'Case', expr, cases, elseBody, line: start.line };
  }

  function parseSignedInt() {
    let sign = 1;
    if (match('SYM', '-')) sign = -1;
    const t = next();
    if (t.type !== 'INT') {
      throw new SclError(`Zeile ${t.line}: Im CASE werden ganze Zahlen als Auswahlwerte erwartet.`, t.line);
    }
    return sign * t.value;
  }

  function isCaseLabelStart() {
    let idx = 0;
    if (peek(idx).type === 'SYM' && peek(idx).value === '-') idx++;
    if (peek(idx).type !== 'INT') return false;
    idx++;
    const after = peek(idx);
    return (
      (after.type === 'SYM' && (after.value === ':' || after.value === ',')) ||
      (after.type === 'OP' && after.value === '..')
    );
  }

  function parseFor() {
    const start = next();
    const varTok = next();
    if (varTok.type !== 'VAR') {
      throw new SclError(`Zeile ${start.line}: Nach FOR braucht es eine Zählvariable mit '#', z. B. #tempI.`, start.line);
    }
    if (!match('OP', ':=')) {
      throw new SclError(`Zeile ${varTok.line}: In der FOR-Schleife fehlt ':=' nach '#${varTok.value}'.`, varTok.line);
    }
    const from = parseExpr();
    expectKw('TO', `Zeile ${start.line}: In der FOR-Schleife fehlt 'TO'.`);
    const to = parseExpr();
    let by = null;
    if (match('KW', 'BY')) by = parseExpr();
    expectKw('DO', `Zeile ${start.line}: Nach dem FOR-Kopf fehlt 'DO'.`);
    loopDepth++;
    const body = parseBlock(['END_FOR', 'END_REGION']);
    loopDepth--;
    const endTok = expectKw('END_FOR', `Zeile ${start.line}: Die FOR-Schleife muss mit 'END_FOR;' enden.`);
    expectSemicolon(endTok.line);
    return { type: 'For', variable: varTok.value, from, to, by, body, line: start.line };
  }

  function parseWhile() {
    const start = next();
    const test = parseExpr();
    rejectAssignInCondition('WHILE');
    expectKw('DO', `Zeile ${start.line}: Nach der WHILE-Bedingung fehlt 'DO'.`);
    loopDepth++;
    const body = parseBlock(['END_WHILE', 'END_REGION']);
    loopDepth--;
    const endTok = expectKw('END_WHILE', `Zeile ${start.line}: Die WHILE-Schleife muss mit 'END_WHILE;' enden.`);
    expectSemicolon(endTok.line);
    return { type: 'While', test, body, line: start.line };
  }

  function parseRepeat() {
    const start = next();
    loopDepth++;
    const body = parseBlock(['UNTIL', 'END_REGION']);
    loopDepth--;
    expectKw('UNTIL', `Zeile ${start.line}: In der REPEAT-Schleife fehlt 'UNTIL'.`);
    const test = parseExpr();
    rejectAssignInCondition('UNTIL');
    const endTok = expectKw('END_REPEAT', `Zeile ${start.line}: Die REPEAT-Schleife muss mit 'END_REPEAT;' enden.`);
    expectSemicolon(endTok.line);
    return { type: 'Repeat', body, test, line: start.line };
  }

  function parseExpr() { return parseOr(); }

  function parseOr() {
    let left = parseXor();
    while (match('KW', 'OR')) {
      left = { type: 'Binary', op: 'OR', left, right: parseXor(), line: left.line };
    }
    return left;
  }

  function parseXor() {
    let left = parseAnd();
    while (match('KW', 'XOR')) {
      left = { type: 'Binary', op: 'XOR', left, right: parseAnd(), line: left.line };
    }
    return left;
  }

  function parseAnd() {
    let left = parseCompare();
    while (match('KW', 'AND')) {
      left = { type: 'Binary', op: 'AND', left, right: parseCompare(), line: left.line };
    }
    return left;
  }

  function parseCompare() {
    let left = parseAdd();
    const cmpOps = ['=', '<>', '<', '>', '<=', '>='];
    const isCmp = () => (peek().type === 'SYM' || peek().type === 'OP') && cmpOps.includes(peek().value);
    if (isCmp()) {
      const op = next().value;
      left = { type: 'Binary', op, left, right: parseAdd(), line: left.line };
      // Wie im TIA Portal: 10 < #x < 20 ist nicht erlaubt
      if (isCmp()) {
        throw new SclError(
          `Zeile ${peek().line}: Zwei Vergleiche hintereinander sind nicht erlaubt. Schreibe z. B. (#x > 10) AND (#x < 20).`,
          peek().line
        );
      }
    }
    return left;
  }

  function parseAdd() {
    let left = parseMul();
    while (peek().type === 'SYM' && (peek().value === '+' || peek().value === '-')) {
      const op = next().value;
      left = { type: 'Binary', op, left, right: parseMul(), line: left.line };
    }
    return left;
  }

  function parseMul() {
    let left = parseUnary();
    while (
      (peek().type === 'SYM' && (peek().value === '*' || peek().value === '/')) ||
      (peek().type === 'KW' && peek().value === 'MOD')
    ) {
      const op = next().value;
      left = { type: 'Binary', op, left, right: parseUnary(), line: left.line };
    }
    return left;
  }

  function parseUnary() {
    if (match('KW', 'NOT')) {
      const line = tokens[pos - 1].line;
      return { type: 'Unary', op: 'NOT', arg: parseUnary(), line };
    }
    if (match('SYM', '-')) {
      const line = tokens[pos - 1].line;
      return { type: 'Unary', op: '-', arg: parseUnary(), line };
    }
    if (match('SYM', '+')) return parseUnary();
    return parsePrimary();
  }

  function parsePrimary() {
    const t = peek();

    if (match('KW', 'TRUE')) return { type: 'Literal', dataType: 'Bool', value: true, line: t.line };
    if (match('KW', 'FALSE')) return { type: 'Literal', dataType: 'Bool', value: false, line: t.line };
    if (match('INT')) return { type: 'Literal', dataType: 'Int', value: t.value, line: t.line };
    if (match('REAL')) return { type: 'Literal', dataType: 'Real', value: t.value, line: t.line };
    if (match('TIME')) return { type: 'Literal', dataType: 'Time', value: t.value, line: t.line };

    if (match('SYM', '(')) {
      const expr = parseExpr();
      if (!match('SYM', ')')) {
        throw new SclError(`Zeile ${t.line}: Eine geöffnete Klammer '(' wurde nicht wieder geschlossen.`, t.line);
      }
      return expr;
    }

    if (t.type === 'GLOBAL') {
      next();
      return { type: 'GlobalRef', name: t.value, line: t.line };
    }

    if (t.type === 'VAR') {
      next();
      let node = { type: 'VarRef', name: t.value, line: t.line };
      if (match('SYM', '[')) {
        const index = parseExpr();
        if (!match('SYM', ']')) {
          throw new SclError(`Zeile ${t.line}: Hier fehlt die schließende Klammer ']'.`, t.line);
        }
        if (match('SYM', '.')) {
          const prop = next();
          if (prop.type !== 'IDENT' && prop.type !== 'KW') {
            throw new SclError(`Zeile ${prop.line}: Nach '.' wird ein Feldname erwartet.`, prop.line);
          }
          node = { type: 'ArrayMemberRef', name: t.value, index, member: prop.value, line: t.line };
        } else {
          node = { type: 'ArrayRef', name: t.value, index, line: t.line };
        }
      } else if (match('SYM', '.')) {
        const prop = next();
        if (prop.type !== 'IDENT' && prop.type !== 'KW') {
          throw new SclError(`Zeile ${prop.line}: Nach '.' wird ein Feldname erwartet.`, prop.line);
        }
        node = { type: 'MemberRef', name: t.value, member: prop.value, line: t.line };
      }
      return node;
    }

    if (t.type === 'IDENT') {
      const upper = t.value.toUpperCase();
      if (peek(1).type === 'SYM' && peek(1).value === '(') {
        next(); // name
        next(); // '('
        const args = parseFuncArgs(t.value, t.line);
        return { type: 'FuncCall', name: upper, args, line: t.line };
      }
      if (declaredNames.has(t.value)) {
        throw new SclError(
          `Zeile ${t.line}: Vor der Variable '${t.value}' fehlt das '#'-Zeichen. Schreibe '#${t.value}'.`,
          t.line
        );
      }
      throw new SclError(`Zeile ${t.line}: Unbekannter Ausdruck '${t.value}'.`, t.line);
    }

    throw new SclError(`Zeile ${t.line}: Hier fehlt ein Wert oder eine Variable.`, t.line);
  }

  return parseProgram();
}