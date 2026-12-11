import { escapeHtml } from './html.js';

export function renderWatchTable(container, varDefs, snapshot = {}) {
  const rows = varDefs.map((v) => {
    let val = snapshot[v.name];
    if (val === undefined) val = v.startValue ?? (v.type === 'Bool' ? false : 0);
    if (val && typeof val === 'object' && val.__fb) {
      if (val.__fb === 'CTUD') {
        val = `QU=${val.QU}, QD=${val.QD}, CV=${val.CV}`;
      } else {
        val = `Q=${val.Q}, ${'ET' in val ? `ET=${val.ET}ms` : `CV=${val.CV}`}`;
      }
    } else if (val && typeof val === 'object' && val.__customFb && val.plc) {
      const outs = val.plc.varDefs
        .filter((d) => d.section === 'Output' || d.section === 'Static')
        .slice(0, 3)
        .map((d) => `${d.name}=${val.plc.memory[d.name]}`)
        .join(', ');
      val = outs || `Instanz (${val.__customFb})`;
    } else if (val && typeof val === 'object' && Array.isArray(val.items)) {
      val = '[' + val.items.join(', ') + ']';
    } else if (typeof val === 'boolean') {
      val = val ? 'TRUE' : 'FALSE';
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