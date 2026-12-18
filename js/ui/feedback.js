/**
 * „Fehler melden“: kleiner Dialog, danach Weiterleitung zum Google Formular.
 * Mit eingetragenen Feldnummern wird das Formular vorausgefüllt geöffnet,
 * sonst wird die Beschreibung kopiert und das leere Formular geöffnet.
 */
import { FEEDBACK_FORM } from '../feedback-config.js';

export const MAX_URL_LENGTH = 7500;
const MAX_TECH_LENGTH = 2500;

function isoDate(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function isPrefillReady(config = FEEDBACK_FORM) {
  const f = config.fields || {};
  return Boolean(config.url && f.art && f.bereich && f.kurz && f.details);
}

/** Text für „Detaillierte Beschreibung“: eigener Text + technische Infos */
export function buildDetails(userText, techInfo, maxTech = MAX_TECH_LENGTH) {
  let tech = techInfo || '';
  if (tech.length > maxTech) tech = tech.slice(0, maxTech) + '\n…(gekürzt)';
  const own = (userText || '').trim() || '(keine weitere Beschreibung)';
  return tech ? `${own}\n\n--- Technische Infos (automatisch) ---\n${tech}` : own;
}

/**
 * Baut die vorausgefüllte Formular-Adresse. Liefert null, wenn das Formular
 * (noch) nicht vollständig eingerichtet ist. Kürzt die Details, bis die
 * Adresse höchstens MAX_URL_LENGTH Zeichen hat.
 */
export function buildFeedbackUrl(config, values) {
  if (!isPrefillReady(config)) return null;
  const f = config.fields;
  const make = (details) => {
    const params = [['usp', 'pp_url'], [f.art, values.art], [f.bereich, values.bereich], [f.kurz, values.kurz], [f.details, details]];
    if (f.datum && values.datum) params.push([f.datum, values.datum]);
    return config.url + '?' + params
      .filter(([k, v]) => k && v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
  };
  let details = String(values.details || '');
  let url = make(details);
  while (url.length > MAX_URL_LENGTH && details.length > 0) {
    details = details.slice(0, Math.max(0, details.length - Math.ceil((url.length - MAX_URL_LENGTH) / 2) - 20)) + '…(gekürzt)';
    if (details.length <= 12) details = '';
    url = make(details);
  }
  return url;
}

/**
 * Formulardaten für das direkte Absenden an Google (…/formResponse).
 * Datumsfelder erwartet Google beim Absenden getrennt als _year/_month/_day.
 */
export function buildFormResponse(config, values) {
  if (!isPrefillReady(config)) return null;
  const f = config.fields;
  const body = new URLSearchParams();
  body.append(f.art, values.art);
  body.append(f.bereich, values.bereich);
  body.append(f.kurz, values.kurz);
  body.append(f.details, values.details || '');
  if (f.datum && /^\d{4}-\d{2}-\d{2}$/.test(values.datum || '')) {
    const [y, m, d] = values.datum.split('-');
    body.append(`${f.datum}_year`, y);
    body.append(`${f.datum}_month`, String(Number(m)));
    body.append(`${f.datum}_day`, String(Number(d)));
  }
  return { url: config.url.replace(/\/viewform.*$/, '/formResponse'), body };
}

function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).then(() => true, () => false);
  }
  return Promise.resolve(false);
}

/**
 * Öffnet den Dialog.
 * @param {object} opts
 * @param {string} opts.location  z. B. "Aufgabe 4.1" oder "Spielwiese"
 * @param {'Übung'|'Allgemein'} opts.bereich  Vorauswahl
 * @param {() => string} opts.getTechInfo  liefert App-Version, Code, Meldungen …
 */
export function openFeedbackDialog({ location = '', bereich = 'Allgemein', getTechInfo = () => '' } = {}) {
  const old = document.getElementById('feedbackDialog');
  if (old) old.remove();

  const cfg = FEEDBACK_FORM;
  const dlg = document.createElement('dialog');
  dlg.id = 'feedbackDialog';
  dlg.className = 'feedback-dialog';

  const mkOptions = (list, selected) => list
    .map((o) => `<option${o === selected ? ' selected' : ''}></option>`)
    .join('');

  dlg.innerHTML = `
    <h3 style="margin-top:0;">Fehler melden / Verbesserung vorschlagen</h3>
    <label class="fb-row">Art des Anliegens
      <select id="fbArt">${mkOptions(cfg.options.art, cfg.options.art[0])}</select>
    </label>
    <label class="fb-row">Betroffener Bereich
      <select id="fbBereich">${mkOptions(cfg.options.bereich, bereich)}</select>
    </label>
    <label class="fb-row"><span>Kurze Beschreibung <span class="fb-req">*</span></span>
      <input id="fbKurz" type="text" maxlength="150">
    </label>
    <label class="fb-row">Was ist passiert? Was hast du erwartet? (optional)
      <textarea id="fbText" rows="4"></textarea>
    </label>
    <label class="fb-check"><input type="checkbox" id="fbTech" checked> Aufgabe, Code und Meldungen mitschicken (hilft beim Finden des Fehlers)</label>
    <details class="fb-details"><summary>Was wird mitgeschickt?</summary><pre id="fbTechPre"></pre></details>
    <p class="fb-note">Die Meldung wird an ein Google Formular gesendet. Bitte keine persönlichen Daten eingeben.</p>
    <div id="fbMsg"></div>
    <div class="toolbar" style="justify-content:flex-end;margin-top:12px;">
      <button type="button" id="fbCancel">Abbrechen</button>
      <button type="button" class="btn-primary" id="fbSend">${isPrefillReady(cfg) ? 'Absenden' : 'Weiter zum Formular'}</button>
    </div>
  `;

  // Texte sicher per textContent setzen
  dlg.querySelectorAll('#fbArt option').forEach((o, i) => { o.textContent = cfg.options.art[i]; o.value = cfg.options.art[i]; });
  dlg.querySelectorAll('#fbBereich option').forEach((o, i) => { o.textContent = cfg.options.bereich[i]; o.value = cfg.options.bereich[i]; });
  const techText = [location ? `Ort: ${location}` : '', getTechInfo() || ''].filter(Boolean).join('\n');
  dlg.querySelector('#fbTechPre').textContent = techText;

  document.body.appendChild(dlg);
  const $ = (sel) => dlg.querySelector(sel);
  const showMsg = (cls, text) => {
    const box = $('#fbMsg');
    box.innerHTML = '';
    const div = document.createElement('div');
    div.className = `msg-box ${cls}`;
    div.textContent = text;
    box.appendChild(div);
  };
  const close = () => { if (dlg.open) dlg.close(); dlg.remove(); };

  $('#fbCancel').onclick = close;
  $('#fbSend').onclick = () => {
    const kurz = $('#fbKurz').value.trim();
    if (kurz.length < 5) {
      showMsg('msg-err', 'Bitte gib eine kurze Beschreibung ein (mindestens 5 Zeichen).');
      $('#fbKurz').focus();
      return;
    }
    const values = {
      art: $('#fbArt').value,
      bereich: $('#fbBereich').value,
      kurz: location ? `${location}: ${kurz}` : kurz,
      details: buildDetails($('#fbText').value, $('#fbTech').checked ? techText : ''),
      datum: isoDate()
    };

    const direct = buildFormResponse(cfg, values);
    if (direct && typeof fetch === 'function') {
      // Direkt aus der App absenden – das Google Formular muss nicht mehr geöffnet werden
      const sendBtn = $('#fbSend');
      sendBtn.disabled = true;
      sendBtn.textContent = 'Wird gesendet …';
      fetch(direct.url, { method: 'POST', mode: 'no-cors', body: direct.body })
        .then(() => {
          showMsg('msg-ok', 'Danke! Deine Meldung wurde gesendet.');
          sendBtn.textContent = 'Gesendet ✓';
          setTimeout(close, 2500);
        })
        .catch(() => {
          // z. B. offline: vorausgefülltes Formular als Ausweg öffnen
          const url = buildFeedbackUrl(cfg, values);
          if (url) window.open(url, '_blank', 'noopener');
          sendBtn.disabled = false;
          sendBtn.textContent = 'Erneut versuchen';
          showMsg('msg-warn', 'Direktes Senden hat nicht geklappt (keine Verbindung?). Das ausgefüllte Formular wurde in einem neuen Tab geöffnet – dort auf „Senden“ klicken.');
        });
      return;
    }

    // Formular noch ohne Feldnummern: Text kopieren und leeres Formular öffnen
    const fullText = `${values.kurz}\n\n${values.details}`;
    if (cfg.url) window.open(cfg.url, '_blank', 'noopener');
    copyText(fullText).then((ok) => {
      if (ok) {
        showMsg('msg-ok', 'Deine Beschreibung wurde kopiert. Im Formular bei „Detaillierte Beschreibung“ einfügen (lange tippen → Einfügen bzw. Strg + V) und absenden.');
      } else {
        showMsg('msg-warn', 'Kopieren hat nicht geklappt – bitte den Text unten markieren und kopieren, dann im Formular einfügen.');
        const ta = document.createElement('textarea');
        ta.readOnly = true;
        ta.rows = 8;
        ta.style.width = '100%';
        ta.value = fullText;
        $('#fbMsg').appendChild(ta);
        ta.select();
      }
    });
  };

  dlg.addEventListener('close', () => { if (dlg.isConnected) dlg.remove(); });
  if (typeof dlg.showModal === 'function') dlg.showModal();
  $('#fbKurz').focus();
}
