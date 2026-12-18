import { SNIPPET_GROUPS, findPlaceholders, suggestInstanceName } from './snippets.js';

const KW_REGEX = /\b(IF|THEN|ELSIF|ELSE|END_IF|CASE|OF|END_CASE|FOR|TO|BY|DO|END_FOR|WHILE|END_WHILE|REPEAT|UNTIL|END_REPEAT|EXIT|REGION|END_REGION|AND|OR|NOT|XOR|MOD|TRUE|FALSE|INT_TO_REAL|REAL_TO_INT|NORM_X|SCALE_X|LIMIT|MIN|MAX|ABS|TRUNC)\b/gi;

const COMPLETION_KEYWORDS = [
  'IF', 'THEN', 'ELSIF', 'ELSE', 'END_IF',
  'CASE', 'OF', 'END_CASE',
  'FOR', 'TO', 'BY', 'DO', 'END_FOR',
  'WHILE', 'END_WHILE',
  'REPEAT', 'UNTIL', 'END_REPEAT',
  'EXIT', 'REGION', 'END_REGION',
  'AND', 'OR', 'NOT', 'XOR', 'MOD',
  'TRUE', 'FALSE'
];

const COMPLETION_FUNCS = [
  'NORM_X', 'SCALE_X', 'LIMIT', 'MIN', 'MAX', 'ABS', 'TRUNC', 'INT_TO_REAL', 'REAL_TO_INT'
];

const STD_FB_MEMBERS = {
  TON: [{ name: 'Q', type: 'Bool' }, { name: 'ET', type: 'Time' }],
  TOF: [{ name: 'Q', type: 'Bool' }, { name: 'ET', type: 'Time' }],
  TP: [{ name: 'Q', type: 'Bool' }, { name: 'ET', type: 'Time' }],
  CTU: [{ name: 'Q', type: 'Bool' }, { name: 'CV', type: 'Int' }],
  CTD: [{ name: 'Q', type: 'Bool' }, { name: 'CV', type: 'Int' }],
  CTUD: [{ name: 'QU', type: 'Bool' }, { name: 'QD', type: 'Bool' }, { name: 'CV', type: 'Int' }],
  R_TRIG: [{ name: 'Q', type: 'Bool' }],
  F_TRIG: [{ name: 'Q', type: 'Bool' }]
};

const STD_FB_TEMPLATES = {
  TON: { insert: 'IN := , PT := ', cursorOffset: 6 },
  TOF: { insert: 'IN := , PT := ', cursorOffset: 6 },
  TP: { insert: 'IN := , PT := ', cursorOffset: 6 },
  CTU: { insert: 'CU := , R := , PV := ', cursorOffset: 6 },
  CTD: { insert: 'CD := , LD := , PV := ', cursorOffset: 6 },
  CTUD: { insert: 'CU := , CD := , R := , LD := , PV := ', cursorOffset: 6 },
  R_TRIG: { insert: 'CLK := ', cursorOffset: 7 },
  F_TRIG: { insert: 'CLK := ', cursorOffset: 7 }
};

const TOOLBAR_STORAGE_KEY = 'scl_toolbar_open';

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Ein Durchlauf über den ganzen Text: jedes Zeichen gehört genau zu einem Token.
// So werden Kommentare, globale Namen in "…" und Zeitwerte nie doppelt eingefärbt.
const HL_TOKEN = /(\(\*[\s\S]*?(?:\*\)|$))|(\/\/[^\n]*)|("[^"\n]*"?)|(#[a-zA-Z_][a-zA-Z0-9_]*)|(:=|=>|<>|<=|>=)|(\bT#[0-9a-zA-Z._]+|\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/gi;
const KW_SINGLE = new RegExp(`^(?:${KW_REGEX.source.replace(/^\\b\(|\)\\b$/g, '')})$`, 'i');

function highlightScl(code) {
  const src = String(code || '');
  let html = '';
  let last = 0;
  let regionName = false; // Text nach REGION bis Zeilenende ist der Regionsname
  HL_TOKEN.lastIndex = 0;
  let m;
  while ((m = HL_TOKEN.exec(src)) !== null) {
    if (m.index > last) {
      const gap = src.slice(last, m.index);
      if (gap.includes('\n')) regionName = false;
      html += escapeHtml(gap);
    }
    const tok = m[0];
    last = m.index + tok.length;
    if (regionName && !m[1] && !m[2]) {
      html += escapeHtml(tok);
      continue;
    }
    if (m[1] || m[2]) html += `<span class="tok-com">${escapeHtml(tok)}</span>`;
    else if (m[3] || m[4]) html += `<span class="tok-var">${escapeHtml(tok)}</span>`;
    else if (m[5]) html += `<span class="tok-op">${escapeHtml(tok)}</span>`;
    else if (m[6]) html += `<span class="tok-num">${escapeHtml(tok)}</span>`;
    else if (m[7] && KW_SINGLE.test(tok)) {
      html += `<span class="tok-kw">${escapeHtml(tok)}</span>`;
      if (/^REGION$/i.test(tok)) regionName = true;
    } else html += escapeHtml(tok);
    if (tok.includes('\n')) regionName = false;
  }
  html += escapeHtml(src.slice(last));
  // Leere Zeilen brauchen ein Zeichen, damit die Überlagerung die Zeilenhöhe behält
  return html.split('\n').map((l) => l || ' ').join('\n');
}

function isInsideComment(text, pos) {
  let inBlock = false;
  let inLine = false;
  let inQuote = false;
  for (let i = 0; i < pos; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inLine) {
      if (ch === '\n') inLine = false;
      continue;
    }
    if (inBlock) {
      if (ch === '*' && next === ')') {
        inBlock = false;
        i++;
      }
      continue;
    }
    if (inQuote) {
      if (ch === '"' || ch === '\n') inQuote = false;
      continue;
    }
    if (ch === '"') {
      inQuote = true;
    } else if (ch === '/' && next === '/') {
      inLine = true;
      i++;
    } else if (ch === '(' && next === '*') {
      inBlock = true;
      i++;
    }
  }
  return inBlock || inLine;
}

function rankFilter(items, query, keyFn) {
  const q = String(query || '').toLowerCase();
  if (!q) return items;
  const starts = [];
  const contains = [];
  for (const item of items) {
    const k = String(keyFn(item)).toLowerCase();
    if (k.startsWith(q)) starts.push(item);
    else if (k.includes(q)) contains.push(item);
  }
  return starts.concat(contains);
}

function buildCustomBlockTemplate(blockVars) {
  const parts = [];
  let firstOffset = null;
  for (const v of blockVars || []) {
    if (v.section === 'Input' || v.section === 'InOut') {
      const seg = `${v.name} := `;
      if (firstOffset === null) firstOffset = seg.length;
      parts.push(seg);
    } else if (v.section === 'Output') {
      const seg = `${v.name} => `;
      if (firstOffset === null) firstOffset = seg.length;
      parts.push(seg);
    }
  }
  if (parts.length === 0) return null;
  return { insert: parts.join(', '), cursorOffset: firstOffset };
}

/**
 * Reine Funktion für TIA-artige Autovervollständigung.
 * Liefert [{ label, detail, insert, replaceFrom, cursorOffset? }].
 */
export function getCompletions(text, cursorPos, ctx = {}) {
  const src = String(text || '');
  const pos = Math.max(0, Math.min(Number(cursorPos) || 0, src.length));
  if (isInsideComment(src, pos)) return [];

  const before = src.slice(0, pos);
  const lineStart = before.lastIndexOf('\n') + 1;
  const lineBefore = before.slice(lineStart);

  // Keine Vorschläge hinter Zeitliteral T#...
  if (/(?:^|[^a-zA-Z0-9_])T#[0-9a-zA-Z._]*$/i.test(lineBefore)) {
    return [];
  }

  const vars = Array.isArray(ctx.vars) ? ctx.vars : [];
  const globals = Array.isArray(ctx.globals) ? ctx.globals : [];
  const blocks = ctx.blocks && typeof ctx.blocks === 'object' ? ctx.blocks : {};
  const udts = ctx.udts && typeof ctx.udts === 'object' ? ctx.udts : {};

  // 1. Parameter-Schablone direkt nach #instName( oder "BlockName"(
  const localCallMatch = /#([a-zA-Z_][a-zA-Z0-9_]*)\(\s*$/.exec(lineBefore);
  if (localCallMatch) {
    const instName = localCallMatch[1];
    const v = vars.find((x) => x.name.toLowerCase() === instName.toLowerCase());
    if (v) {
      if (STD_FB_TEMPLATES[v.type]) {
        const tpl = STD_FB_TEMPLATES[v.type];
        return [{
          label: tpl.insert,
          detail: `${v.type}-Parameter`,
          insert: tpl.insert,
          replaceFrom: pos,
          cursorOffset: tpl.cursorOffset
        }];
      }
      const blk = blocks[v.type];
      if (blk && blk.kind === 'FB') {
        const tpl = buildCustomBlockTemplate(blk.vars);
        if (tpl) {
          return [{
            label: tpl.insert,
            detail: `${v.type}-Parameter`,
            insert: tpl.insert,
            replaceFrom: pos,
            cursorOffset: tpl.cursorOffset
          }];
        }
      }
    }
    return [];
  }

  const quotedCallMatch = /"([^"\n]+)"\(\s*$/.exec(lineBefore);
  const unquotedCallMatch = !quotedCallMatch ? /(?:^|[\s;])([a-zA-Z_][a-zA-Z0-9_]*)\(\s*$/.exec(lineBefore) : null;
  if (quotedCallMatch || unquotedCallMatch) {
    const bName = quotedCallMatch ? quotedCallMatch[1] : unquotedCallMatch[1];
    let targetBlock = blocks[bName];
    let titleType = bName;
    if (!targetBlock) {
      const dbVar = vars.find((x) => x.section === 'InstanceDB' && x.name.toLowerCase() === bName.toLowerCase());
      if (dbVar && blocks[dbVar.type]) {
        targetBlock = blocks[dbVar.type];
        titleType = dbVar.type;
      }
    }
    if (targetBlock) {
      const tpl = buildCustomBlockTemplate(targetBlock.vars);
      if (tpl) {
        return [{
          label: tpl.insert,
          detail: `${titleType}-Parameter`,
          insert: tpl.insert,
          replaceFrom: pos,
          cursorOffset: tpl.cursorOffset
        }];
      }
    }
    return [];
  }

  // 2. Member-Vorschläge nach #instName.
  // Auch #statMotoren[#tempI].feld (Array aus PLC-Datentypen)
  const memberMatch = /#([a-zA-Z_][a-zA-Z0-9_]*)(\[[^\]\n]*\])?\.([a-zA-Z0-9_]*)$/.exec(lineBefore);
  if (memberMatch) {
    const instName = memberMatch[1];
    const indexed = Boolean(memberMatch[2]);
    const prefix = memberMatch[3];
    const v = vars.find((x) => x.name.toLowerCase() === instName.toLowerCase());
    if (!v) return [];
    // PLC-Datentyp: "typMotor" oder Array[..] of "typMotor"
    const udtMatch = indexed
      ? /^Array\[[^\]]+\]\s+of\s+"([^"]+)"$/i.exec(String(v.type))
      : /^"([^"]+)"$/.exec(String(v.type));
    if (udtMatch && Array.isArray(udts[udtMatch[1]])) {
      const udtName = udtMatch[1];
      return rankFilter(udts[udtName], prefix, (f) => f.name).map((f) => ({
        label: f.name,
        detail: `Feld · ${f.type} ("${udtName}")`,
        insert: f.name,
        replaceFrom: pos - prefix.length
      }));
    }
    if (indexed) return [];
    let members = [];
    if (STD_FB_MEMBERS[v.type]) {
      members = STD_FB_MEMBERS[v.type];
    } else if (blocks[v.type] && blocks[v.type].kind === 'FB') {
      members = (blocks[v.type].vars || [])
        .filter((m) => m.section === 'Output')
        .map((m) => ({ name: m.name, type: m.type }));
    }
    return rankFilter(members, prefix, (m) => m.name).map((m) => ({
      label: m.name,
      detail: `Ausgang · ${m.type}`,
      insert: m.name,
      replaceFrom: pos - prefix.length
    }));
  }

  // 3. Globale PLC-Variablen, Instanz-DBs & FCs nach "
  const quoteCount = (lineBefore.match(/"/g) || []).length;
  if (quoteCount % 2 === 1) {
    const lastQuote = lineBefore.lastIndexOf('"');
    const prefix = lineBefore.slice(lastQuote + 1);
    const items = [];
    for (const g of globals) {
      items.push({
        name: g.name,
        label: `"${g.name}"`,
        detail: g.address ? `${g.address} · ${g.type}` : `Global · ${g.type}`,
        insert: `"${g.name}"`,
        replaceFrom: pos - prefix.length - 1
      });
    }
    for (const v of vars) {
      if (v.section === 'InstanceDB') {
        items.push({
          name: v.name,
          label: `"${v.name}"`,
          detail: `InstanceDB · ${v.type}`,
          insert: `"${v.name}"`,
          replaceFrom: pos - prefix.length - 1
        });
      }
    }
    for (const [bName, bDef] of Object.entries(blocks)) {
      if (bDef && bDef.kind === 'FC') {
        items.push({
          name: bName,
          label: `"${bName}"`,
          detail: 'FC',
          insert: `"${bName}"`,
          replaceFrom: pos - prefix.length - 1
        });
      }
    }
    return rankFilter(items, prefix, (it) => it.name).map(({ name, ...rest }) => rest);
  }

  // 4. Lokale Variablen nach #
  const varMatch = /#([a-zA-Z0-9_]*)$/.exec(lineBefore);
  if (varMatch) {
    const prefix = varMatch[1];
    const localVars = vars.filter((v) => v.section !== 'InstanceDB');
    return rankFilter(localVars, prefix, (v) => v.name).map((v) => ({
      label: `#${v.name}`,
      detail: `${v.section} · ${v.type}`,
      insert: `#${v.name}`,
      replaceFrom: pos - prefix.length - 1
    }));
  }

  // 5. Schlüsselwörter & Funktionen ab 2 Buchstaben ohne # oder "
  const wordMatch = /(?:^|[^a-zA-Z0-9_#".])([a-zA-Z_][a-zA-Z0-9_]{1,})$/.exec(lineBefore);
  if (wordMatch) {
    const prefix = wordMatch[1];
    const allWords = [
      ...COMPLETION_KEYWORDS.map((w) => ({ word: w, detail: w === 'MOD' ? 'Modulo = Rest einer Division' : 'Schlüsselwort' })),
      ...COMPLETION_FUNCS.map((w) => ({ word: w, detail: 'Funktion' }))
    ];
    return rankFilter(allWords, prefix, (it) => it.word).map((it) => ({
      label: it.word,
      detail: it.detail,
      insert: it.word,
      replaceFrom: pos - prefix.length
    }));
  }

  return [];
}

function loadToolbarOpen() {
  try {
    const v = localStorage.getItem(TOOLBAR_STORAGE_KEY);
    return v === null ? true : v === 'true';
  } catch {
    return true;
  }
}

function saveToolbarOpen(isOpen) {
  try {
    localStorage.setItem(TOOLBAR_STORAGE_KEY, isOpen ? 'true' : 'false');
  } catch {
    // privater Modus oder Speicher gesperrt
  }
}

export function createCodeEditor(container, initialValue, onChange, options = {}) {
  const showToolbar = options && options.showToolbar === true;
  const getContext = (options && typeof options.getContext === 'function')
    ? options.getContext
    : () => ({ vars: [], globals: [], blocks: {} });
  const onCreateVar = (options && typeof options.onCreateVar === 'function')
    ? options.onCreateVar
    : null;

  container.innerHTML = `
    <div class="scl-editor-shell">
      ${showToolbar ? `
        <div class="snippet-bar">
          <div class="snippet-head">
            <button type="button" class="snippet-toggle" id="snippetToggle"></button>
            <div class="snippet-groups" id="snippetGroups"></div>
          </div>
          <div class="snippet-body" id="snippetBody">
            <div class="snippet-row" id="snippetRow"></div>
            <div class="snippet-tip" id="snippetTip" hidden></div>
            <div class="snippet-notice" id="snippetNotice" hidden></div>
          </div>
        </div>
      ` : ''}
      <div class="editor-wrap">
        <div class="editor-lines"></div>
        <div class="editor-stack">
          <pre class="editor-highlight"></pre>
          <textarea class="editor-input" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>
        </div>
        <div class="ac-popup" hidden></div>
      </div>
    </div>
  `;

  const wrapEl = container.querySelector('.editor-wrap');
  const linesEl = container.querySelector('.editor-lines');
  const hlEl = container.querySelector('.editor-highlight');
  const ta = container.querySelector('.editor-input');
  const popupEl = container.querySelector('.ac-popup');

  let errorLine = null;
  let acItems = [];
  let acIndex = 0;
  let acOpen = false;
  let lastSel = { start: 0, end: 0 };
  let placeholderRange = null;
  let prevLen = String(initialValue || '').length;

  function saveSelection() {
    lastSel = { start: ta.selectionStart, end: ta.selectionEnd };
  }

  function syncScroll() {
    hlEl.scrollLeft = ta.scrollLeft;
    hlEl.scrollTop = ta.scrollTop;
    linesEl.scrollTop = ta.scrollTop;
    if (acOpen) positionPopup();
  }

  function render() {
    const val = ta.value;
    hlEl.innerHTML = highlightScl(val) + '\n';
    const count = val.split('\n').length;
    linesEl.innerHTML = Array.from({ length: count }, (_, idx) => {
      const n = idx + 1;
      return `<div class="${n === errorLine ? 'err-line' : ''}">${n}</div>`;
    }).join('');
    syncScroll();
  }

  function replaceRange(start, end, text) {
    ta.focus();
    ta.setSelectionRange(start, end);
    let inserted = false;
    try {
      if (typeof document.execCommand === 'function') {
        inserted = document.execCommand('insertText', false, text);
      }
    } catch {
      inserted = false;
    }
    if (!inserted) {
      ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
    }
  }

  function closePopup() {
    acOpen = false;
    acItems = [];
    acIndex = 0;
    popupEl.hidden = true;
    popupEl.innerHTML = '';
  }

  function getCaretCoords() {
    const mirror = document.createElement('div');
    const style = window.getComputedStyle(ta);
    const props = [
      'boxSizing', 'width', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
      'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
      'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'tabSize'
    ];
    mirror.style.position = 'absolute';
    mirror.style.visibility = 'hidden';
    mirror.style.whiteSpace = 'pre';
    mirror.style.overflow = 'hidden';
    for (const p of props) mirror.style[p] = style[p];
    mirror.textContent = ta.value.slice(0, ta.selectionStart);
    const marker = document.createElement('span');
    marker.textContent = '|';
    mirror.appendChild(marker);
    document.body.appendChild(mirror);
    const top = marker.offsetTop - ta.scrollTop;
    const left = marker.offsetLeft - ta.scrollLeft;
    const lineH = parseFloat(style.lineHeight) || 22;
    document.body.removeChild(mirror);
    return { top, left, lineH };
  }

  function positionPopup() {
    const coords = getCaretCoords();
    const stackOffsetLeft = linesEl.offsetWidth || 44;
    const popupW = Math.min(340, wrapEl.clientWidth - 12);
    let left = stackOffsetLeft + coords.left;
    if (left + popupW > wrapEl.clientWidth - 6) {
      left = Math.max(6, wrapEl.clientWidth - popupW - 6);
    }
    let top = coords.top + coords.lineH + 4;
    const estH = Math.min(acItems.length, 8) * 38 + 12;
    if (top + estH > wrapEl.clientHeight && coords.top > estH) {
      top = Math.max(4, coords.top - estH - 4);
    }
    popupEl.style.left = left + 'px';
    popupEl.style.top = top + 'px';
    popupEl.style.width = popupW + 'px';
  }

  function renderPopup() {
    popupEl.innerHTML = '';
    acItems.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = idx === acIndex ? 'ac-item active' : 'ac-item';
      const lbl = document.createElement('span');
      lbl.className = 'ac-label';
      lbl.textContent = item.label;
      const det = document.createElement('span');
      det.className = 'ac-detail';
      det.textContent = item.detail || '';
      row.appendChild(lbl);
      row.appendChild(det);

      const pick = (e) => {
        e.preventDefault();
        applyCompletion(idx);
      };
      row.addEventListener('pointerdown', pick);
      row.addEventListener('mousedown', pick);
      popupEl.appendChild(row);
    });
    popupEl.hidden = false;
    positionPopup();
    const activeEl = popupEl.querySelector('.ac-item.active');
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }

  function updateAutocomplete() {
    if (ta.selectionStart !== ta.selectionEnd) {
      closePopup();
      return;
    }
    const pos = ta.selectionStart;
    const prevChar = pos > 0 ? ta.value[pos - 1] : '';
    const prevTwo = pos > 1 ? ta.value.slice(pos - 2, pos) : '';
    if (prevChar === ' ' || prevChar === '\t' || prevChar === ';' || prevTwo === ':=') {
      closePopup();
      return;
    }
    const items = getCompletions(ta.value, pos, getContext());
    if (!items || items.length === 0) {
      closePopup();
      return;
    }
    acItems = items;
    acIndex = 0;
    acOpen = true;
    renderPopup();
  }

  function applyCompletion(idx) {
    const item = acItems[idx];
    if (!item) return;
    const pos = ta.selectionStart;
    const from = typeof item.replaceFrom === 'number' ? item.replaceFrom : pos;
    let to = pos;
    if (item.insert.endsWith('"') && ta.value[pos] === '"') {
      to = pos + 1;
    }
    replaceRange(from, to, item.insert);
    const newCursor = typeof item.cursorOffset === 'number'
      ? from + item.cursorOffset
      : from + item.insert.length;
    ta.setSelectionRange(newCursor, newCursor);
    saveSelection();
    prevLen = ta.value.length;
    closePopup();
    errorLine = null;
    render();
    if (onChange) onChange(ta.value);
  }

  function showNotice(msg) {
    const noticeEl = container.querySelector('#snippetNotice');
    if (!noticeEl) return;
    noticeEl.textContent = msg;
    noticeEl.hidden = false;
    clearTimeout(noticeEl._t);
    noticeEl._t = setTimeout(() => { noticeEl.hidden = true; }, 4500);
  }

  function insertSnippet(snippet) {
    if (!snippet || typeof snippet.insert !== 'string') return;
    closePopup();
    ta.focus();
    const start = Math.min(lastSel.start, ta.value.length);
    const end = Math.min(lastSel.end, ta.value.length);
    const selectedText = ta.value.slice(start, end);

    const lineStart = ta.value.lastIndexOf('\n', start - 1) + 1;
    const curIndent = (ta.value.slice(lineStart, start).match(/^\s*/) || [''])[0];

    let textToInsert = snippet.insert;

    // Zeiten & Zähler: Instanz prüfen oder automatisch anlegen
    if (snippet.fbType) {
      const ctx = getContext() || {};
      const vars = Array.isArray(ctx.vars) ? ctx.vars : [];
      const matching = vars.filter((v) => v.type === snippet.fbType);
      if (matching.length > 0) {
        const unused = matching.find((v) => !new RegExp(`#${v.name}\\s*\\(`, 'i').test(ta.value));
        const chosen = unused || matching[0];
        textToInsert = textToInsert.replace('_instanz_', chosen.name);
      } else if (onCreateVar) {
        const newName = suggestInstanceName(snippet.fbType, vars);
        onCreateVar({ section: 'Static', name: newName, type: snippet.fbType });
        textToInsert = textToInsert.replace('_instanz_', newName);
        showNotice(`Instanz #${newName} (${snippet.fbType}) wurde angelegt.`);
      } else {
        showNotice(`Hinweis: Lege zuerst eine Instanz vom Typ ${snippet.fbType} im Bereich Static an.`);
      }
    }

    // Markierten Text bei Block-Snippets in den Rumpf einbetten ("Umschließen")
    if (snippet.wrap && selectedText.trim().length > 0 && textToInsert.includes('_anweisung_')) {
      const indentedSel = selectedText
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map((ln, idx) => (idx === 0 ? ln : '  ' + ln))
        .join('\n');
      textToInsert = textToInsert.replace('_anweisung_', indentedSel);
    }

    // Mehrzeilige Snippets an aktuelle Zeilen-Einrückung anpassen
    if (textToInsert.includes('\n') && curIndent) {
      textToInsert = textToInsert
        .split('\n')
        .map((ln, idx) => (idx === 0 ? ln : curIndent + ln))
        .join('\n');
    }

    replaceRange(start, end, textToInsert);
    const insertEnd = start + textToInsert.length;
    const phs = findPlaceholders(textToInsert);
    if (phs.length > 0) {
      ta.setSelectionRange(start + phs[0].start, start + phs[0].end);
      placeholderRange = { start, end: insertEnd };
    } else {
      ta.setSelectionRange(insertEnd, insertEnd);
      placeholderRange = null;
    }
    saveSelection();
    prevLen = ta.value.length;
    errorLine = null;
    render();
    if (onChange) onChange(ta.value);
  }

  // Befehlsleiste initialisieren
  if (showToolbar) {
    const toggleBtn = container.querySelector('#snippetToggle');
    const groupsEl = container.querySelector('#snippetGroups');
    const bodyEl = container.querySelector('#snippetBody');
    const rowEl = container.querySelector('#snippetRow');
    const tipEl = container.querySelector('#snippetTip');

    let isOpen = loadToolbarOpen();
    let activeGroupId = SNIPPET_GROUPS[0].id;

    function updateToggleUi() {
      toggleBtn.textContent = isOpen ? 'Befehle ▾' : 'Befehle ▸';
      bodyEl.hidden = !isOpen;
      groupsEl.hidden = !isOpen;
    }

    function showSnippetTip(sn) {
      const ctx = getContext() || {};
      const vars = Array.isArray(ctx.vars) ? ctx.vars : [];
      let extra = '';
      if (sn.fbType && !onCreateVar && !vars.some((v) => v.type === sn.fbType)) {
        extra = ` · Hinweis: Lege zuerst eine Instanz vom Typ ${sn.fbType} im Bereich Static an.`;
      }
      tipEl.textContent = `${sn.tooltip} (KOP/FUP: ${sn.kop})${extra}`;
      tipEl.hidden = false;
    }

    function renderGroupButtons() {
      groupsEl.innerHTML = '';
      for (const grp of SNIPPET_GROUPS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = grp.id === activeGroupId ? 'snippet-group-btn active' : 'snippet-group-btn';
        b.textContent = grp.label;
        const keepFocus = (e) => e.preventDefault();
        b.addEventListener('pointerdown', keepFocus);
        b.addEventListener('mousedown', keepFocus);
        b.addEventListener('click', () => {
          activeGroupId = grp.id;
          tipEl.hidden = true;
          renderGroupButtons();
          renderSnippetRow();
        });
        groupsEl.appendChild(b);
      }
    }

    function renderSnippetRow() {
      rowEl.innerHTML = '';
      const grp = SNIPPET_GROUPS.find((g) => g.id === activeGroupId) || SNIPPET_GROUPS[0];
      for (const sn of grp.items) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'snippet-btn';
        btn.textContent = sn.label;
        btn.title = `${sn.tooltip} | KOP/FUP: ${sn.kop}`;

        let pressTimer = null;
        let longPressed = false;

        const onDown = (e) => {
          e.preventDefault();
          longPressed = false;
          pressTimer = setTimeout(() => {
            longPressed = true;
            showSnippetTip(sn);
          }, 450);
        };
        const onCancel = () => {
          if (pressTimer) {
            clearTimeout(pressTimer);
            pressTimer = null;
          }
        };

        btn.addEventListener('pointerdown', onDown);
        btn.addEventListener('mousedown', (e) => e.preventDefault());
        btn.addEventListener('pointerup', onCancel);
        btn.addEventListener('pointerleave', onCancel);
        btn.addEventListener('mouseenter', () => showSnippetTip(sn));
        btn.addEventListener('mouseleave', () => { tipEl.hidden = true; });
        btn.addEventListener('click', () => {
          if (longPressed) {
            longPressed = false;
            return;
          }
          insertSnippet(sn);
        });
        rowEl.appendChild(btn);
      }
    }

    toggleBtn.addEventListener('mousedown', (e) => e.preventDefault());
    toggleBtn.addEventListener('click', () => {
      isOpen = !isOpen;
      saveToolbarOpen(isOpen);
      updateToggleUi();
    });

    updateToggleUi();
    renderGroupButtons();
    renderSnippetRow();
  }

  ta.value = initialValue;
  render();

  ta.addEventListener('scroll', syncScroll);
  ta.addEventListener('click', () => { saveSelection(); closePopup(); });
  ta.addEventListener('select', saveSelection);
  ta.addEventListener('blur', () => { setTimeout(() => closePopup(), 120); });

  ta.addEventListener('input', () => {
    const delta = ta.value.length - prevLen;
    prevLen = ta.value.length;
    if (placeholderRange) {
      if (ta.selectionStart < placeholderRange.start || ta.selectionStart > placeholderRange.end + Math.max(0, delta)) {
        placeholderRange = null;
      } else {
        placeholderRange.end = Math.max(placeholderRange.start, placeholderRange.end + delta);
      }
    }
    saveSelection();
    errorLine = null;
    render();
    updateAutocomplete();
    if (onChange) onChange(ta.value);
  });

  ta.addEventListener('keydown', (e) => {
    if (acOpen) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        acIndex = (acIndex + 1) % acItems.length;
        renderPopup();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        acIndex = (acIndex - 1 + acItems.length) % acItems.length;
        renderPopup();
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        applyCompletion(acIndex);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        closePopup();
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
        closePopup();
      }
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      if (placeholderRange) {
        const slice = ta.value.slice(placeholderRange.start, placeholderRange.end);
        const phs = findPlaceholders(slice);
        const curEnd = ta.selectionEnd;
        const nextPh = phs.find((p) => placeholderRange.start + p.start >= curEnd);
        const endOfSnippet = placeholderRange.end;
        if (nextPh) {
          ta.setSelectionRange(placeholderRange.start + nextPh.start, placeholderRange.start + nextPh.end);
          saveSelection();
          return;
        }
        placeholderRange = null;
        // Kein weiterer Platzhalter: Cursor ans Ende des eingefügten Bausteins setzen (nichts überschreiben)
        ta.setSelectionRange(Math.min(endOfSnippet, ta.value.length), Math.min(endOfSnippet, ta.value.length));
        saveSelection();
        return;
      }
      const s = ta.selectionStart;
      replaceRange(s, ta.selectionEnd, '  ');
      ta.setSelectionRange(s + 2, s + 2);
      saveSelection();
      prevLen = ta.value.length;
      render();
      if (onChange) onChange(ta.value);
    } else if (e.key === 'Enter') {
      placeholderRange = null;
      const s = ta.selectionStart;
      const lineStart = ta.value.lastIndexOf('\n', s - 1) + 1;
      const curLine = ta.value.slice(lineStart, s);
      const indent = curLine.match(/^\s*/)[0];
      const trimmed = curLine.trim();
      const extra = /\b(THEN|DO|ELSE|OF|REPEAT)\s*$/i.test(trimmed) || /^REGION\b/i.test(trimmed) ? '  ' : '';
      e.preventDefault();
      const ins = '\n' + indent + extra;
      replaceRange(s, ta.selectionEnd, ins);
      ta.setSelectionRange(s + ins.length, s + ins.length);
      saveSelection();
      prevLen = ta.value.length;
      render();
      if (onChange) onChange(ta.value);
    }
  });

  ta.addEventListener('keyup', (e) => {
    saveSelection();
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      closePopup();
    }
  });

  return {
    getValue: () => ta.value,
    setValue: (v) => {
      ta.value = v;
      prevLen = ta.value.length;
      errorLine = null;
      placeholderRange = null;
      closePopup();
      render();
    },
    setErrorLine: (line) => { errorLine = line; render(); },
    insertSnippet
  };
}