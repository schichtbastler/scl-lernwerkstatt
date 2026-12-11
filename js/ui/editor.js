const KW_REGEX = /\b(IF|THEN|ELSIF|ELSE|END_IF|CASE|OF|END_CASE|FOR|TO|BY|DO|END_FOR|WHILE|END_WHILE|REPEAT|UNTIL|END_REPEAT|EXIT|REGION|END_REGION|AND|OR|NOT|XOR|MOD|TRUE|FALSE|INT_TO_REAL|REAL_TO_INT|NORM_X|SCALE_X|LIMIT|MIN|MAX|ABS|TRUNC)\b/gi;

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlightScl(code) {
  return code.split('\n').map((line) => {
    const comIdx = line.indexOf('//');
    const codePart = comIdx >= 0 ? line.slice(0, comIdx) : line;
    const comPart = comIdx >= 0 ? line.slice(comIdx) : '';

    // REGION-Zeile: nur REGION als Schlüsselwort färben, Regionsname bleibt normaler Text
    const regionMatch = /^(\s*)(REGION)(\b.*)$/i.exec(codePart);
    if (regionMatch) {
      let html = `${escapeHtml(regionMatch[1])}<span class="tok-kw">${escapeHtml(regionMatch[2])}</span>${escapeHtml(regionMatch[3])}`;
      if (comPart) html += `<span class="tok-com">${escapeHtml(comPart)}</span>`;
      return html || ' ';
    }

    let html = escapeHtml(codePart)
      .replace(/("[^"\n]+")/g, '<span class="tok-var">$1</span>')
      .replace(/(#[a-zA-Z_][a-zA-Z0-9_]*)/g, '<span class="tok-var">$1</span>')
      .replace(/(:=|=>|&lt;&gt;|&lt;=|&gt;=)/g, '<span class="tok-op">$1</span>')
      .replace(/\b(T#[0-9a-zA-Z.]+|\d+(?:\.\d+)?)\b/gi, '<span class="tok-num">$1</span>')
      .replace(KW_REGEX, '<span class="tok-kw">$1</span>');

    if (comPart) html += `<span class="tok-com">${escapeHtml(comPart)}</span>`;
    return html || ' ';
  }).join('\n');
}

export function createCodeEditor(container, initialValue, onChange) {
  container.innerHTML = `
    <div class="editor-wrap">
      <div class="editor-lines"></div>
      <div class="editor-stack">
        <pre class="editor-highlight"></pre>
        <textarea class="editor-input" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>
      </div>
    </div>
  `;

  const linesEl = container.querySelector('.editor-lines');
  const hlEl = container.querySelector('.editor-highlight');
  const ta = container.querySelector('.editor-input');
  let errorLine = null;

  function syncScroll() {
    hlEl.scrollLeft = ta.scrollLeft;
    hlEl.scrollTop = ta.scrollTop;
    linesEl.scrollTop = ta.scrollTop;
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

  ta.value = initialValue;
  render();

  ta.addEventListener('scroll', syncScroll);

  ta.addEventListener('input', () => {
    errorLine = null;
    render();
    if (onChange) onChange(ta.value);
  });

  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = ta.selectionStart;
      ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(ta.selectionEnd);
      ta.selectionStart = ta.selectionEnd = s + 2;
      render();
      if (onChange) onChange(ta.value);
    } else if (e.key === 'Enter') {
      const s = ta.selectionStart;
      const lineStart = ta.value.lastIndexOf('\n', s - 1) + 1;
      const curLine = ta.value.slice(lineStart, s);
      const indent = curLine.match(/^\s*/)[0];
      const trimmed = curLine.trim();
      const extra = /\b(THEN|DO|ELSE|OF|REPEAT)\s*$/i.test(trimmed) || /^REGION\b/i.test(trimmed) ? '  ' : '';
      e.preventDefault();
      const ins = '\n' + indent + extra;
      ta.value = ta.value.slice(0, s) + ins + ta.value.slice(ta.selectionEnd);
      ta.selectionStart = ta.selectionEnd = s + ins.length;
      render();
      if (onChange) onChange(ta.value);
    }
  });

  return {
    getValue: () => ta.value,
    setValue: (v) => { ta.value = v; errorLine = null; render(); },
    setErrorLine: (line) => { errorLine = line; render(); }
  };
}