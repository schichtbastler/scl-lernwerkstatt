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
  const body = text.slice(2).toLowerCase();
  const regex = /(\d+(?:\.\d+)?)(ms|s|m|h|d)/g;
  let match;
  let totalMs = 0;
  let matchedLen = 0;
  while ((match = regex.exec(body)) !== null) {
    const val = parseFloat(match[1]);
    const unit = match[2];
    if (unit === 'ms') totalMs += val;
    else if (unit === 's') totalMs += val * 1000;
    else if (unit === 'm') totalMs += val * 60000;
    else if (unit === 'h') totalMs += val * 3600000;
    else if (unit === 'd') totalMs += val * 86400000;
    matchedLen += match[0].length;
  }
  if (matchedLen === 0 || matchedLen !== body.length) {
    throw new SclError(
      `Zeile ${line}: Die Zeitangabe '${text}' ist ungültig. Schreibe z. B. T#2s oder T#500ms.`,
      line
    );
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
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === ')')) {
        if (source[i] === '\n') line++;
        i++;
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