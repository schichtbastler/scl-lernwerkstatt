export class SclError extends Error {
  constructor(message, line = 1) {
    super(message);
    this.name = 'SclError';
    this.line = line;
  }
}

const KEYWORDS = new Set([
  'IF', 'THEN', 'ELSIF', 'ELSE', 'END_IF',
  'CASE', 'OF', 'END_CASE',
  'FOR', 'TO', 'BY', 'DO', 'END_FOR',
  'WHILE', 'END_WHILE',
  'REPEAT', 'UNTIL', 'END_REPEAT',
  'EXIT',
  'REGION', 'END_REGION',
  'AND', 'OR', 'NOT', 'XOR', 'MOD',
  'TRUE', 'FALSE'
]);

export function parseTimeLiteral(text, line) {
  // Unterstriche sind im TIA Portal als Trenner erlaubt: T#1m_30s
  const body = text.slice(2).toLowerCase().replace(/_/g, '');
  const regex = /(\d+(?:\.\d+)?)(ms|s|m|h|d)/g;
  const UNIT_ORDER = ['d', 'h', 'm', 's', 'ms'];
  const FACTOR = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 };
  let match;
  let totalMs = 0;
  let matchedLen = 0;
  let lastUnit = -1;
  const invalid = (hint) => new SclError(
    `Zeile ${line}: Die Zeitangabe '${text}' ist ungültig. ${hint}`,
    line
  );
  while ((match = regex.exec(body)) !== null) {
    if (match.index !== matchedLen) break;
    const unitIdx = UNIT_ORDER.indexOf(match[2]);
    // Einheiten nur von groß nach klein und jede höchstens einmal (T#1h30m, nicht T#30m1h oder T#1s2s)
    if (unitIdx <= lastUnit) {
      throw invalid('Einheiten von groß nach klein und jede nur einmal angeben, z. B. T#1m30s.');
    }
    lastUnit = unitIdx;
    totalMs += parseFloat(match[1]) * FACTOR[match[2]];
    matchedLen += match[0].length;
  }
  if (matchedLen === 0 || matchedLen !== body.length) {
    throw invalid('Schreibe z. B. T#2s oder T#500ms.');
  }
  return Math.round(totalMs);
}

export function tokenize(source) {
  const tokens = [];
  let i = 0;
  let line = 1;
  const len = source.length;

  while (i < len) {
    const ch = source[i];

    if (ch === '\n') {
      line++;
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Zeilenkommentar //
    if (ch === '/' && source[i + 1] === '/') {
      while (i < len && source[i] !== '\n') i++;
      continue;
    }

    // Blockkommentar (* ... *)
    if (ch === '(' && source[i + 1] === '*') {
      const startLine = line;
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === ')')) {
        if (source[i] === '\n') line++;
        i++;
      }
      if (i >= len) {
        throw new SclError(
          `Zeile ${startLine}: Der Kommentar '(*' wurde nicht mit '*)' geschlossen – der restliche Code würde sonst ignoriert.`,
          startLine
        );
      }
      i += 2;
      continue;
    }

    // Globale PLC-Variable in Anführungszeichen: "Sensor_End"
    if (ch === '"') {
      let start = i;
      i++;
      while (i < len && source[i] !== '"' && source[i] !== '\n') i++;
      if (i >= len || source[i] !== '"') {
        throw new SclError(
          `Zeile ${line}: Eine globale Variable in Anführungszeichen wurde nicht mit '"' geschlossen.`,
          line
        );
      }
      const name = source.slice(start + 1, i);
      if (!name.trim()) {
        throw new SclError(
          `Zeile ${line}: Zwischen den Anführungszeichen "" fehlt der Name der PLC-Variable.`,
          line
        );
      }
      i++;
      tokens.push({ type: 'GLOBAL', value: name, raw: `"${name}"`, line });
      continue;
    }

    // Zeit-Literal T#...
    if ((ch === 'T' || ch === 't') && source[i + 1] === '#') {
      let start = i;
      i += 2;
      while (i < len && /[0-9a-zA-Z._]/.test(source[i])) i++;
      const raw = source.slice(start, i);
      tokens.push({ type: 'TIME', value: parseTimeLiteral(raw, line), raw, line });
      continue;
    }

    // Zweizeichen-Operatoren
    const two = source.slice(i, i + 2);
    if ([':=', '=>', '<>', '<=', '>=', '..'].includes(two)) {
      tokens.push({ type: 'OP', value: two, line });
      i += 2;
      continue;
    }

    // Einzelzeichen
    if ('+-*/=<>(),;:[].'.includes(ch)) {
      tokens.push({ type: 'SYM', value: ch, line });
      i++;
      continue;
    }

    // Zahlen (Int / Real)
    if (/[0-9]/.test(ch)) {
      let start = i;
      let isReal = false;
      while (i < len && /[0-9]/.test(source[i])) i++;
      if (source[i] === '.' && source[i + 1] !== '.') {
        isReal = true;
        i++;
        if (!/[0-9]/.test(source[i] || '')) {
          const whole = source.slice(start, i - 1);
          throw new SclError(
            `Zeile ${line}: Nach dem Dezimalpunkt fehlt eine Ziffer. Schreibe ${whole}.0 statt ${whole}.`,
            line
          );
        }
        while (i < len && /[0-9]/.test(source[i])) i++;
      }
      const raw = source.slice(start, i);
      tokens.push({
        type: isReal ? 'REAL' : 'INT',
        value: isReal ? parseFloat(raw) : parseInt(raw, 10),
        raw,
        line
      });
      continue;
    }

    // Lokale Variable mit #
    if (ch === '#') {
      let start = i;
      i++;
      if (i >= len || !/[a-zA-Z_]/.test(source[i])) {
        throw new SclError(
          `Zeile ${line}: Nach '#' muss ein Variablenname stehen (z. B. #statMotor).`,
          line
        );
      }
      while (i < len && /[a-zA-Z0-9_]/.test(source[i])) i++;
      tokens.push({ type: 'VAR', value: source.slice(start + 1, i), raw: source.slice(start, i), line });
      continue;
    }

    // Schlüsselwörter, Funktionen oder Bezeichner ohne #
    if (/[a-zA-Z_]/.test(ch)) {
      let start = i;
      while (i < len && /[a-zA-Z0-9_]/.test(source[i])) i++;
      const word = source.slice(start, i);
      const upper = word.toUpperCase();
      if (KEYWORDS.has(upper)) {
        tokens.push({ type: 'KW', value: upper, raw: word, line });
        // Nach REGION den Rest der Zeile als EIN Token REGION_NAME einlesen
        if (upper === 'REGION') {
          let rStart = i;
          while (i < len && source[i] !== '\n') i++;
          let rest = source.slice(rStart, i);
          const comIdx = rest.indexOf('//');
          if (comIdx >= 0) rest = rest.slice(0, comIdx);
          const regionName = rest.trim();
          if (regionName.length > 0) {
            tokens.push({ type: 'REGION_NAME', value: regionName, raw: regionName, line });
          }
        }
      } else {
        tokens.push({ type: 'IDENT', value: word, raw: word, line });
      }
      continue;
    }

    throw new SclError(
      `Zeile ${line}: Das Zeichen '${ch}' gehört nicht in SCL-Code. Entferne es bitte.`,
      line
    );
  }

  tokens.push({ type: 'EOF', value: null, line });
  return tokens;
}