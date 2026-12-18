import { escapeHtml } from './html.js';

// Einzelwert lesbar machen: Bool → TRUE/FALSE, Real gerundet, Struktur → {feld=wert, …}
function fmtPlain(v) {
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number' && !Number.isInteger(v)) return String(Math.round(v * 100) / 100);
  if (v && typeof v === 'object' && v.__udt && v.fields) {
    return '{' + Object.entries(v.fields).map(([k, f]) => `${k}=${fmtPlain(f)}`).join(', ') + '}';
  }
  return String(v);
}

function fmtTime(ms) {
  return `T#${Math.round(Number(ms) || 0)}ms`;
}

// Wert passend zum Datentyp anzeigen (Time mit Einheit, Strukturen/Arrays lesbar)
function fmtValue(val, type) {
  if (val && typeof val === 'object' && Array.isArray(val.items)) return '[' + val.items.map(fmtPlain).join(', ') + ']';
  if (val && typeof val === 'object' && val.__fb) return `Q=${fmtPlain(val.Q)}`;
  if (type === 'Time' && typeof val === 'number') return fmtTime(val);
  return fmtPlain(val);
}

export function renderWatchTable(container, varDefs, snapshot = {}) {
  const rows = varDefs.map((v) => {
    let val = snapshot[v.name];
    if (val === undefined) val = v.startValue ?? (v.type === 'Bool' ? false : 0);
    if (val && typeof val === 'object' && val.__fb) {
      if (val.__fb === 'CTUD') {
        val = `QU=${fmtPlain(val.QU)}, QD=${fmtPlain(val.QD)}, CV=${val.CV}`;
      } else if (val.__fb === 'R_TRIG' || val.__fb === 'F_TRIG') {
        val = `Q=${fmtPlain(val.Q)}`;
      } else if ('ET' in val) {
        val = `Q=${fmtPlain(val.Q)}, ET=${fmtTime(val.ET)}`;
      } else {
        val = `Q=${fmtPlain(val.Q)}, CV=${val.CV}`;
      }
    } else if (val && typeof val === 'object' && val.__customFb && val.plc) {
      const outs = val.plc.varDefs
        .filter((d) => d.section === 'Output' || d.section === 'Static')
        .slice(0, 3)
        .map((d) => `${d.name}=${fmtValue(val.plc.memory[d.name], d.type)}`)
        .join(', ');
      val = outs || `Instanz (${val.__customFb})`;
    } else {
      val = fmtValue(val, v.type);
    }

    let displayName = `#${v.name}`;
    if (v.section === 'InstanceDB') displayName = v.name;
    else if (v.section === 'Global' || v.isGlobal) displayName = `"${v.name}"`;

    const badgeText = v.address ? `${v.section} (${v.address})` : v.section;

    return `
      <tr>
        <td><span class="badge">${escapeHtml(badgeText)}</span></td>
        <td><code>${escapeHtml(displayName)}</code></td>
        <td>${escapeHtml(v.type)}</td>
        <td><strong>${escapeHtml(val)}</strong></td>
      </tr>`;
  }).join('');

  container.innerHTML = `
    <table>
      <thead>
        <tr><th>Bereich</th><th>Name</th><th>Datentyp</th><th>Aktueller Wert</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}