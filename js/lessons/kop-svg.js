/**
 * Zeichnet einfache, klare KOP-Netzwerke als SVG (Strompfad, Kontakte, Spule).
 */
export function renderKopSvg(type, labels = {}) {
  const s = 'stroke="currentColor" stroke-width="3" fill="none"';
  const txt = 'fill="currentColor" font-family="monospace" font-size="14" text-anchor="middle"';

  if (type === 'simple') {
    const { in1 = '#taster', out = '#lampe' } = labels;
    return `
      <svg viewBox="0 0 420 90" width="100%" height="90">
        <line x1="10" y1="10" x2="10" y2="80" ${s}/>
        <line x1="10" y1="50" x2="110" y2="50" ${s}/>
        <line x1="110" y1="35" x2="110" y2="65" ${s}/>
        <line x1="130" y1="35" x2="130" y2="65" ${s}/>
        <text x="120" y="25" ${txt}>${in1}</text>
        <line x1="130" y1="50" x2="310" y2="50" ${s}/>
        <path d="M 318 35 A 18 18 0 0 0 318 65" ${s}/>
        <path d="M 342 35 A 18 18 0 0 1 342 65" ${s}/>
        <text x="330" y="25" ${txt}>${out}</text>
        <line x1="348" y1="50" x2="400" y2="50" ${s}/>
      </svg>`;
  }

  if (type === 'and') {
    const { in1 = '#taster1', in2 = '#taster2', out = '#lampe' } = labels;
    return `
      <svg viewBox="0 0 460 90" width="100%" height="90">
        <line x1="10" y1="10" x2="10" y2="80" ${s}/>
        <line x1="10" y1="50" x2="80" y2="50" ${s}/>
        <line x1="80" y1="35" x2="80" y2="65" ${s}/>
        <line x1="100" y1="35" x2="100" y2="65" ${s}/>
        <text x="90" y="25" ${txt}>${in1}</text>
        <line x1="100" y1="50" x2="200" y2="50" ${s}/>
        <line x1="200" y1="35" x2="200" y2="65" ${s}/>
        <line x1="220" y1="35" x2="220" y2="65" ${s}/>
        <text x="210" y="25" ${txt}>${in2}</text>
        <line x1="220" y1="50" x2="350" y2="50" ${s}/>
        <path d="M 358 35 A 18 18 0 0 0 358 65" ${s}/>
        <path d="M 382 35 A 18 18 0 0 1 382 65" ${s}/>
        <text x="370" y="25" ${txt}>${out}</text>
        <line x1="388" y1="50" x2="440" y2="50" ${s}/>
      </svg>`;
  }

  if (type === 'or' || type === 'latch') {
    const { in1 = '#start', in2 = '#statMotor', stop = '#stopp', out = '#motor' } = labels;
    const hasStop = type === 'latch';
    return `
      <svg viewBox="0 0 480 140" width="100%" height="140">
        <line x1="10" y1="10" x2="10" y2="130" ${s}/>
        <line x1="10" y1="45" x2="80" y2="45" ${s}/>
        <line x1="80" y1="30" x2="80" y2="60" ${s}/>
        <line x1="100" y1="30" x2="100" y2="60" ${s}/>
        <text x="90" y="22" ${txt}>${in1}</text>
        <line x1="100" y1="45" x2="170" y2="45" ${s}/>

        <line x1="10" y1="105" x2="80" y2="105" ${s}/>
        <line x1="80" y1="90" x2="80" y2="120" ${s}/>
        <line x1="100" y1="90" x2="100" y2="120" ${s}/>
        <text x="90" y="82" ${txt}>${in2}</text>
        <line x1="100" y1="105" x2="170" y2="105" ${s}/>
        <line x1="170" y1="45" x2="170" y2="105" ${s}/>

        ${hasStop ? `
          <line x1="170" y1="45" x2="230" y2="45" ${s}/>
          <line x1="230" y1="30" x2="230" y2="60" ${s}/>
          <line x1="250" y1="30" x2="250" y2="60" ${s}/>
          <text x="240" y="22" ${txt}>${stop}</text>
          <line x1="250" y1="45" x2="365" y2="45" ${s}/>
        ` : `<line x1="170" y1="45" x2="365" y2="45" ${s}/>`}

        <path d="M 373 30 A 18 18 0 0 0 373 60" ${s}/>
        <path d="M 397 30 A 18 18 0 0 1 397 60" ${s}/>
        <text x="385" y="22" ${txt}>${out}</text>
        <line x1="403" y1="45" x2="460" y2="45" ${s}/>
      </svg>`;
  }

  return '';
}