/**
 * Zeichnet einfache, klare Netzwerke als SVG – wahlweise in KOP (Strompfad,
 * Kontakte, Spule) oder FUP (Boxen &, >=1, =). Über dem Bild liegt ein
 * Kippschalter KOP ⇄ FUP; die Wahl gilt für alle Bilder und wird gemerkt.
 */

const PREF_KEY = 'scl_lernwerkstatt_netview';
const S = 'stroke="currentColor" stroke-width="3" fill="none"';
const T = 'fill="currentColor" font-family="monospace" font-size="14" text-anchor="middle"';
const TL = 'fill="currentColor" font-family="monospace" font-size="14" text-anchor="end"';
const TB = 'fill="currentColor" font-family="monospace" font-size="15" font-weight="bold" text-anchor="middle"';

function esc(v) {
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function readPref() {
  try {
    return localStorage.getItem(PREF_KEY) === 'fup' ? 'fup' : 'kop';
  } catch (_) {
    return 'kop';
  }
}

/* ---------- KOP ---------- */

function kopSvg(type, l) {
  if (type === 'simple') {
    return `
      <svg viewBox="0 0 420 90" width="100%" height="90" role="img" aria-label="KOP-Netzwerk">
        <line x1="10" y1="10" x2="10" y2="80" ${S}/>
        <line x1="10" y1="50" x2="110" y2="50" ${S}/>
        <line x1="110" y1="35" x2="110" y2="65" ${S}/>
        <line x1="130" y1="35" x2="130" y2="65" ${S}/>
        <text x="120" y="25" ${T}>${l.in1}</text>
        <line x1="130" y1="50" x2="310" y2="50" ${S}/>
        <path d="M 318 35 A 18 18 0 0 0 318 65" ${S}/>
        <path d="M 342 35 A 18 18 0 0 1 342 65" ${S}/>
        <text x="330" y="25" ${T}>${l.out}</text>
        <line x1="348" y1="50" x2="400" y2="50" ${S}/>
      </svg>`;
  }

  if (type === 'and') {
    return `
      <svg viewBox="0 0 460 90" width="100%" height="90" role="img" aria-label="KOP-Netzwerk">
        <line x1="10" y1="10" x2="10" y2="80" ${S}/>
        <line x1="10" y1="50" x2="80" y2="50" ${S}/>
        <line x1="80" y1="35" x2="80" y2="65" ${S}/>
        <line x1="100" y1="35" x2="100" y2="65" ${S}/>
        <text x="90" y="25" ${T}>${l.in1}</text>
        <line x1="100" y1="50" x2="200" y2="50" ${S}/>
        <line x1="200" y1="35" x2="200" y2="65" ${S}/>
        <line x1="220" y1="35" x2="220" y2="65" ${S}/>
        <text x="210" y="25" ${T}>${l.in2}</text>
        <line x1="220" y1="50" x2="350" y2="50" ${S}/>
        <path d="M 358 35 A 18 18 0 0 0 358 65" ${S}/>
        <path d="M 382 35 A 18 18 0 0 1 382 65" ${S}/>
        <text x="370" y="25" ${T}>${l.out}</text>
        <line x1="388" y1="50" x2="440" y2="50" ${S}/>
      </svg>`;
  }

  if (type === 'or' || type === 'latch') {
    const hasStop = type === 'latch';
    return `
      <svg viewBox="0 0 480 140" width="100%" height="140" role="img" aria-label="KOP-Netzwerk">
        <line x1="10" y1="10" x2="10" y2="130" ${S}/>
        <line x1="10" y1="45" x2="80" y2="45" ${S}/>
        <line x1="80" y1="30" x2="80" y2="60" ${S}/>
        <line x1="100" y1="30" x2="100" y2="60" ${S}/>
        <text x="90" y="22" ${T}>${l.in1}</text>
        <line x1="100" y1="45" x2="170" y2="45" ${S}/>

        <line x1="10" y1="105" x2="80" y2="105" ${S}/>
        <line x1="80" y1="90" x2="80" y2="120" ${S}/>
        <line x1="100" y1="90" x2="100" y2="120" ${S}/>
        <text x="90" y="82" ${T}>${l.in2}</text>
        <line x1="100" y1="105" x2="170" y2="105" ${S}/>
        <line x1="170" y1="45" x2="170" y2="105" ${S}/>

        ${hasStop ? `
          <line x1="170" y1="45" x2="230" y2="45" ${S}/>
          <line x1="230" y1="30" x2="230" y2="60" ${S}/>
          <line x1="250" y1="30" x2="250" y2="60" ${S}/>
          <text x="240" y="22" ${T}>${l.stop}</text>
          <line x1="250" y1="45" x2="365" y2="45" ${S}/>
        ` : `<line x1="170" y1="45" x2="365" y2="45" ${S}/>`}

        <path d="M 373 30 A 18 18 0 0 0 373 60" ${S}/>
        <path d="M 397 30 A 18 18 0 0 1 397 60" ${S}/>
        <text x="385" y="22" ${T}>${l.out}</text>
        <line x1="403" y1="45" x2="460" y2="45" ${S}/>
      </svg>`;
  }

  return '';
}

/* ---------- FUP ---------- */

// Box mit Symbol oben (z. B. "&", ">=1", "=")
function box(x, y, w, h, sym) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" ${S}/>
        <text x="${x + w / 2}" y="${y + (h <= 40 ? 26 : 20)}" ${TB}>${sym}</text>`;
}

// Eingangsleitung mit Operand links davon
function input(xEnd, y, name) {
  return `<line x1="${xEnd - 40}" y1="${y}" x2="${xEnd}" y2="${y}" ${S}/>
        <text x="${xEnd - 46}" y="${y + 5}" ${TL}>${name}</text>`;
}

// Zuweisungsbox "=" mit Operand darüber (wie in TIA)
function assign(x, y, name) {
  return `<text x="${x + 25}" y="${y - 8}" ${T}>${name}</text>
        ${box(x, y, 50, 40, '=')}`;
}

function fupSvg(type, l) {
  if (type === 'simple') {
    return `
      <svg viewBox="0 0 420 90" width="100%" height="90" role="img" aria-label="FUP-Netzwerk">
        ${input(250, 55, l.in1)}
        ${assign(250, 35, l.out)}
      </svg>`;
  }

  if (type === 'and' || type === 'or') {
    const sym = type === 'and' ? '&amp;' : '&gt;=1';
    return `
      <svg viewBox="0 0 460 110" width="100%" height="110" role="img" aria-label="FUP-Netzwerk">
        ${box(190, 25, 60, 70, sym)}
        ${input(190, 50, l.in1)}
        ${input(190, 80, l.in2)}
        <line x1="250" y1="60" x2="320" y2="60" ${S}/>
        ${assign(320, 40, l.out)}
      </svg>`;
  }

  if (type === 'latch') {
    return `
      <svg viewBox="0 0 520 130" width="100%" height="130" role="img" aria-label="FUP-Netzwerk">
        ${box(160, 15, 60, 70, '&gt;=1')}
        ${input(160, 40, l.in1)}
        ${input(160, 70, l.in2)}
        <line x1="220" y1="50" x2="270" y2="50" ${S}/>
        ${box(270, 30, 60, 80, '&amp;')}
        ${input(270, 95, l.stop)}
        <line x1="330" y1="70" x2="400" y2="70" ${S}/>
        ${assign(400, 50, l.out)}
      </svg>`;
  }

  return '';
}

/**
 * Liefert HTML mit Kippschalter KOP ⇄ FUP und beiden Darstellungen.
 * Name bleibt aus Kompatibilitätsgründen renderKopSvg.
 */
export function renderKopSvg(type, labels = {}) {
  const defaults = {
    simple: { in1: '#taster', out: '#lampe' },
    and: { in1: '#taster1', in2: '#taster2', out: '#lampe' },
    or: { in1: '#start', in2: '#statMotor', stop: '#stopp', out: '#motor' },
    latch: { in1: '#start', in2: '#statMotor', stop: '#stopp', out: '#motor' }
  }[type];
  if (!defaults) return '';
  const l = {};
  for (const k of Object.keys(defaults)) l[k] = esc(labels[k] ?? defaults[k]);

  const view = readPref();
  return `
    <div class="netview" data-view="${view}">
      <div class="netview-bar">
        <button type="button" class="netview-toggle" role="switch" aria-checked="${view === 'fup' ? 'true' : 'false'}" aria-label="Darstellung KOP oder FUP">
          <span class="netview-lbl netview-lbl-kop">KOP</span>
          <span class="netview-track" aria-hidden="true"><span class="netview-knob"></span></span>
          <span class="netview-lbl netview-lbl-fup">FUP</span>
        </button>
      </div>
      <div class="netview-pane netview-kop">${kopSvg(type, l)}</div>
      <div class="netview-pane netview-fup">${fupSvg(type, l)}</div>
    </div>`;
}

// Ein zentraler Klick-Handler für alle Umschalter (auch für später eingefügte Bilder)
if (typeof document !== 'undefined' && !globalThis.__netviewHandler) {
  globalThis.__netviewHandler = true;
  // Gewählte Ansicht im Speicher halten (kein localStorage-Zugriff bei jeder DOM-Änderung)
  let currentView = readPref();
  const applyView = (view) => {
    // Nur Bilder anfassen, die noch nicht die gewünschte Ansicht zeigen
    document.querySelectorAll(`.netview:not([data-view="${view}"])`).forEach((nv) => {
      nv.dataset.view = view;
      const toggle = nv.querySelector('.netview-toggle');
      if (toggle) toggle.setAttribute('aria-checked', view === 'fup' ? 'true' : 'false');
    });
  };
  document.addEventListener('click', (e) => {
    const toggle = e.target && e.target.closest ? e.target.closest('.netview-toggle') : null;
    if (!toggle) return;
    // Schalter steht auf FUP (aria-checked=true) → auf KOP umschalten und umgekehrt
    currentView = toggle.getAttribute('aria-checked') === 'true' ? 'kop' : 'fup';
    try { localStorage.setItem(PREF_KEY, currentView); } catch (_) { /* ignorieren */ }
    applyView(currentView);
  });
  // Lektionstexte werden beim Laden einmal erzeugt – neu eingefügte Bilder auf die
  // gewählte Ansicht bringen. Höchstens einmal pro Bildaufbau und nur, wenn wirklich
  // ein Schaltbild eingefügt wurde (Editor-Tastendrücke und SPS-Zyklen lösen nichts aus).
  if (typeof MutationObserver !== 'undefined') {
    let scheduled = false;
    const schedule = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 0);
    const hasNetview = (node) =>
      node.nodeType === 1 && (node.classList.contains('netview') || (node.firstElementChild && node.querySelector('.netview')));
    const start = () => {
      new MutationObserver((records) => {
        if (scheduled) return;
        const found = records.some((r) => Array.prototype.some.call(r.addedNodes, hasNetview));
        if (!found) return;
        scheduled = true;
        schedule(() => { scheduled = false; applyView(currentView); });
      }).observe(document.body, { childList: true, subtree: true });
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  }
}
