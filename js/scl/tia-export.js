const TIA_TYPE_MAP = {
  TON: 'TON_TIME',
  TOF: 'TOF_TIME',
  TP: 'TP_TIME',
  CTU: 'CTU_INT',
  CTD: 'CTD_INT',
  CTUD: 'CTUD_INT',
  R_TRIG: 'R_TRIG',
  F_TRIG: 'F_TRIG'
};

const STANDARD_TYPES = new Set(['Bool', 'Int', 'DInt', 'Real', 'Time']);

export function toPascalCase(rawName) {
  const cleaned = String(rawName || '')
    .replace(/ä/g, 'ae').replace(/Ä/g, 'Ae')
    .replace(/ö/g, 'oe').replace(/Ö/g, 'Oe')
    .replace(/ü/g, 'ue').replace(/Ü/g, 'Ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim();

  if (!cleaned) return 'SclBaustein';

  const result = cleaned
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

  return /^[A-Za-z]/.test(result) ? result : 'Fb' + result;
}

export function mapTiaType(type) {
  if (!type) return 'Bool';
  if (TIA_TYPE_MAP[type]) return TIA_TYPE_MAP[type];
  if (STANDARD_TYPES.has(type)) return type;
  if (/^Array\[/i.test(type)) return type;
  return `"${type}"`;
}

export function formatTiaStartValue(type, value) {
  if (value === undefined || value === '' || value === null) return null;
  if (type === 'Bool') {
    return value === true || String(value).toLowerCase() === 'true' ? 'TRUE' : 'FALSE';
  }
  if (type === 'Int' || type === 'DInt') {
    return String(parseInt(value, 10) || 0);
  }
  if (type === 'Real') {
    const num = Number(value);
    if (Number.isNaN(num)) return '0.0';
    const str = String(num);
    return str.includes('.') ? str : str + '.0';
  }
  if (type === 'Time') {
    const str = String(value).trim();
    if (/^t#/i.test(str)) return 'T#' + str.slice(2);
    return `T#${parseInt(str, 10) || 0}ms`;
  }
  return String(value);
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function quoteGlobalCalls(code, callNames) {
  if (!callNames || callNames.length === 0) return code;
  const lines = String(code || '').replace(/\r\n/g, '\n').split('\n');
  return lines.map((line) => {
    const comIdx = line.indexOf('//');
    let codePart = comIdx >= 0 ? line.slice(0, comIdx) : line;
    const comPart = comIdx >= 0 ? line.slice(comIdx) : '';

    for (const name of callNames) {
      const re = new RegExp(`(^|[^#"\\w])(${escapeRegExp(name)})(\\s*\\()`, 'g');
      codePart = codePart.replace(re, '$1"$2"$3');
    }
    return codePart + comPart;
  }).join('\n');
}

function buildSingleBlockLines({ name, kind, description, author, today, vars, code, globalCallNames }) {
  const lines = [
    '//=============================================================================',
    `// Baustein: ${name}`,
    `// Funktion: ${description}`,
    `// Autor:    ${author}`,
    `// Erstellt: ${today}`,
    '//=============================================================================',
    kind === 'FB' ? `FUNCTION_BLOCK "${name}"` : `FUNCTION "${name}" : Void`,
    "{ S7_Optimized_Access := 'TRUE' }",
    'VERSION : 0.1'
  ];

  const sectionOrder = [
    { key: 'Input', header: '   VAR_INPUT', allowInit: true },
    { key: 'Output', header: '   VAR_OUTPUT', allowInit: true },
    { key: 'InOut', header: '   VAR_IN_OUT', allowInit: false },
    { key: 'Static', header: '   VAR', allowInit: true },
    { key: 'Temp', header: '   VAR_TEMP', allowInit: false },
    { key: 'Constant', header: '   VAR CONSTANT', allowInit: true }
  ];

  for (const sec of sectionOrder) {
    if (sec.key === 'Static' && kind !== 'FB') continue;
    const list = (vars || []).filter((v) => v.section === sec.key);
    if (list.length === 0) continue;

    lines.push(sec.header);
    for (const v of list) {
      const tiaType = mapTiaType(v.type);
      const isFbOrArray = Boolean(TIA_TYPE_MAP[v.type]) || /^Array\[/i.test(v.type) || tiaType.startsWith('"');
      let initStr = '';
      if (sec.allowInit && !isFbOrArray) {
        const formatted = formatTiaStartValue(v.type, v.startValue);
        if (formatted !== null) {
          initStr = ` := ${formatted}`;
        } else if (sec.key === 'Constant') {
          initStr = v.type === 'Bool' ? ' := FALSE' : v.type === 'Real' ? ' := 0.0' : ' := 0';
        }
      }
      lines.push(`      ${v.name} : ${tiaType}${initStr};`);
    }
    lines.push('   END_VAR');
  }

  lines.push('');
  lines.push('BEGIN');

  const quotedCode = quoteGlobalCalls(code, globalCallNames);
  const bodyLines = String(quotedCode || '').replace(/\r\n/g, '\n').split('\n');
  for (const bLine of bodyLines) {
    lines.push(bLine.trim() === '' ? '' : '    ' + bLine);
  }

  lines.push(kind === 'FB' ? 'END_FUNCTION_BLOCK' : 'END_FUNCTION');
  return lines;
}

function buildInstanceDbLines(dbVar) {
  return [
    `DATA_BLOCK "${dbVar.name}"`,
    "{ S7_Optimized_Access := 'TRUE' }",
    'VERSION : 0.1',
    'NON_RETAIN',
    `"${dbVar.type}"`,
    'BEGIN',
    'END_DATA_BLOCK'
  ];
}

/**
 * Erzeugt eine vollständige .scl-Quelldatei für Siemens TIA Portal (Externe Quellen),
 * inklusive aller Hilfsbausteine (blocks) und Einzelinstanz-DBs (InstanceDB).
 */
export function generateTiaSclSource({
  blockName = 'SclBaustein',
  blockKind = 'AUTO',
  description = 'Exportiert aus der SCL Lernwerkstatt',
  author = 'SCL Lernwerkstatt',
  vars = [],
  code = '',
  blocks = {}
}) {
  const safeName = toPascalCase(blockName);
  const hasStatic = vars.some((v) => v.section === 'Static');
  let kind = blockKind === 'FC' || blockKind === 'FB' ? blockKind : (hasStatic ? 'FB' : 'FC');
  if (kind === 'FC' && hasStatic) {
    kind = 'FB';
  }

  const today = new Date().toISOString().slice(0, 10);
  const blockEntries = Object.entries(blocks || {});
  const instanceDbs = vars.filter((v) => v.section === 'InstanceDB');
  const globalCallNames = [
    ...blockEntries.map(([bName]) => bName),
    ...instanceDbs.map((db) => db.name)
  ];

  const sections = [];

  // 1. Alle Hilfsbausteine (FC / FB) vor dem Hauptbaustein ausgeben
  for (const [bName, bDef] of blockEntries) {
    const bKind = bDef.kind === 'FB' ? 'FB' : 'FC';
    sections.push(
      buildSingleBlockLines({
        name: bName,
        kind: bKind,
        description: `Hilfsbaustein (${bKind}) für ${safeName}`,
        author,
        today,
        vars: bDef.vars || [],
        code: bDef.code || '',
        globalCallNames
      }).join('\r\n')
    );
  }

  // 2. Einzelinstanz-DBs (nach den FBs, vor dem aufrufenden Baustein)
  for (const dbVar of instanceDbs) {
    sections.push(buildInstanceDbLines(dbVar).join('\r\n'));
  }

  // 3. Hauptbaustein
  sections.push(
    buildSingleBlockLines({
      name: safeName,
      kind,
      description,
      author,
      today,
      vars,
      code,
      globalCallNames
    }).join('\r\n')
  );

  return {
    fileName: `${safeName}.scl`,
    blockName: safeName,
    kind,
    content: sections.join('\r\n\r\n') + '\r\n'
  };
}

export function downloadSclFile(fileName, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}