import { LESSONS } from './lessons/index.js';
import { REFERENCE_ENTRIES } from './reference-data.js';
import { SclPlc, defaultValueFor } from './scl/runtime.js';
import { checkStyleguide } from './scl/styleguide.js';
import { generateTiaSclSource, downloadSclFile, toPascalCase } from './scl/tia-export.js';
import { escapeHtml } from './ui/html.js';
import { openFeedbackDialog } from './ui/feedback.js';
import { taskLabel, formatTaskTitle, findNextStep, findResumeTarget } from './ui/progress.js';
import { createCodeEditor } from './ui/editor.js';
import { renderSimulationPanel, updateSimulationOutputs } from './ui/simulation.js';
import { renderWatchTable } from './ui/watchtable.js';
import { runTaskTests } from './ui/testrunner.js';
import {
  loadState,
  saveState,
  exportStateJson,
  normalizeState,
  DEFAULT_PLAYGROUND_VARS,
  DEFAULT_PLAYGROUND_GLOBALS,
  DEFAULT_PLAYGROUND_CODE
} from './storage.js';

const APP_VERSION = '34';
const root = document.getElementById('appRoot');
let state = loadState();
if (!state.checklists) state.checklists = {};
if (!Array.isArray(state.playgroundGlobals)) {
  state.playgroundGlobals = DEFAULT_PLAYGROUND_GLOBALS.map((g) => ({ ...g }));
}
let plcTimer = null;

function escapeWithBreaks(text) {
  return escapeHtml(text).replace(/\n/g, '<br>');
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

function applyPrefs() {
  document.documentElement.dataset.theme = state.theme || 'light';
  document.documentElement.dataset.font = state.font || 'normal';
  document.getElementById('btnTheme').textContent = state.theme === 'dark' ? 'Hell' : 'Dunkel';
}
applyPrefs();

function stopPlc() {
  if (plcTimer) {
    clearInterval(plcTimer);
    plcTimer = null;
  }
}

function extractStatusMessages(container) {
  if (!container) return '(keine Meldungen)';
  const boxes = Array.from(container.querySelectorAll('.msg-box'));
  if (boxes.length === 0) return '(keine Meldungen)';
  return boxes
    .map((el) => el.textContent.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

function openCopyFallbackDialog(title, reportText) {
  const existing = document.getElementById('reportFallbackDialog');
  if (existing) existing.remove();

  const dlg = document.createElement('dialog');
  dlg.id = 'reportFallbackDialog';
  dlg.style.cssText =
    'max-width:680px;width:92vw;border:2px solid var(--border);border-radius:14px;' +
    'padding:20px;background:var(--surface);color:var(--text);';

  dlg.innerHTML = `
    <h3 style="margin-top:0;">${escapeHtml(title)}</h3>
    <p>Bitte markiere den Text und kopiere ihn mit <strong>Strg + C</strong> in deine Nachricht:</p>
    <textarea id="reportFallbackTa" readonly style="width:100%;height:260px;font-family:monospace;font-size:0.9em;padding:10px;border-radius:8px;border:2px solid var(--border);background:var(--surface-alt);color:var(--text);"></textarea>
    <div class="toolbar" style="justify-content:flex-end;margin-top:12px;">
      <button type="button" class="btn-primary" id="reportFallbackClose">Schließen</button>
    </div>
  `;
  document.body.appendChild(dlg);
  const ta = dlg.querySelector('#reportFallbackTa');
  ta.value = reportText;
  dlg.querySelector('#reportFallbackClose').onclick = () => {
    dlg.close();
    dlg.remove();
  };
  dlg.addEventListener('close', () => dlg.remove());
  dlg.showModal();
  ta.focus();
  ta.select();
}

function copyProblemReport({ title, reportText, successMsg, statusContainer }) {
  const showOk = () => {
    if (!statusContainer) return;
    const old = statusContainer.querySelector('.report-copied-msg');
    if (old) old.remove();
    const div = document.createElement('div');
    div.className = 'msg-box msg-ok report-copied-msg';
    div.textContent = successMsg;
    statusContainer.prepend(div);
  };

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(reportText)
      .then(showOk)
      .catch(() => openCopyFallbackDialog(title, reportText));
  } else {
    openCopyFallbackDialog(title, reportText);
  }
}

// Dialog für TIA-Portal-Export (.scl) – inkl. task.blocks & InstanceDB
function openTiaExportDialog({ defaultName, description, vars, code, blocks = {}, udts = {} }) {
  const existing = document.getElementById('tiaExportDialog');
  if (existing) existing.remove();

  const hasStatic = vars.some((v) => v.section === 'Static');
  const initialKind = hasStatic ? 'FB' : 'FC';
  const initialName = toPascalCase(defaultName);

  const dlg = document.createElement('dialog');
  dlg.id = 'tiaExportDialog';
  dlg.style.cssText =
    'max-width:780px;width:94vw;border:2px solid var(--border);border-radius:14px;' +
    'padding:20px;background:var(--surface);color:var(--text);';

  dlg.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
      <h2 style="margin:0;">Als TIA-Portal SCL-Quelle (.scl) exportieren</h2>
      <button type="button" id="tiaDlgCloseTop">Schließen</button>
    </div>

    <div class="msg-box msg-ok" style="margin-top:0;margin-bottom:14px;">
      <strong>So importierst du die Datei im TIA Portal:</strong><br>
      TIA Portal → <strong>Externe Quellen</strong> → <strong>Neue externe Datei hinzufügen</strong> → Datei auswählen → Rechtsklick → <strong>„Bausteine aus Quelle generieren“</strong>.
    </div>

    <div class="iface-form">
      <label style="display:flex;flex-direction:column;gap:4px;flex:1;min-width:220px;">
        <strong>Bausteinname (PascalCase):</strong>
        <input type="text" id="tiaBlockName" value="${escapeHtml(initialName)}" />
      </label>
      <label style="display:flex;flex-direction:column;gap:4px;">
        <strong>Bausteintyp:</strong>
        <select id="tiaBlockKind">
          <option value="FB" ${initialKind === 'FB' ? 'selected' : ''}>FB (Funktionsbaustein)</option>
          <option value="FC" ${initialKind === 'FC' ? 'selected' : ''} ${hasStatic ? 'disabled' : ''}>FC (Funktion, ohne Static)</option>
        </select>
      </label>
    </div>
    ${hasStatic ? '<div class="msg-box msg-warn" style="margin-top:0;margin-bottom:12px;">Dieser Baustein nutzt Static-Variablen/Timer/Zähler und wird daher als <strong>FUNCTION_BLOCK (FB)</strong> exportiert.</div>' : ''}

    <div><strong>Vorschau (<span id="tiaFileName"></span>):</strong></div>
    <pre id="tiaPreview" class="code-sample" style="max-height:320px;overflow:auto;margin-top:8px;"></pre>

    <div class="toolbar" style="justify-content:flex-end;margin-top:14px;">
      <button type="button" id="tiaDlgClose">Abbrechen</button>
      <button type="button" class="btn-primary" id="tiaDlgDownload">.scl-Datei herunterladen</button>
    </div>
  `;

  document.body.appendChild(dlg);

  const nameInput = dlg.querySelector('#tiaBlockName');
  const kindSelect = dlg.querySelector('#tiaBlockKind');
  const previewEl = dlg.querySelector('#tiaPreview');
  const fileNameEl = dlg.querySelector('#tiaFileName');

  let currentResult = null;
  function updatePreview() {
    currentResult = generateTiaSclSource({
      blockName: nameInput.value,
      blockKind: kindSelect.value,
      description,
      vars,
      code,
      blocks,
      udts
    });
    fileNameEl.textContent = currentResult.fileName;
    previewEl.textContent = currentResult.content;
  }

  nameInput.oninput = updatePreview;
  kindSelect.onchange = updatePreview;
  updatePreview();

  const close = () => {
    dlg.close();
    dlg.remove();
  };
  dlg.querySelector('#tiaDlgCloseTop').onclick = close;
  dlg.querySelector('#tiaDlgClose').onclick = close;
  dlg.querySelector('#tiaDlgDownload').onclick = () => {
    updatePreview();
    downloadSclFile(currentResult.fileName, currentResult.content);
  };
  dlg.addEventListener('close', () => dlg.remove());

  dlg.showModal();
}

// Navigation
document.getElementById('btnHome').onclick = () => showHome();
// Logo ist ein div mit role="button": auch per Enter/Leertaste bedienbar
document.getElementById('btnHome').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showHome(); }
});
document.querySelectorAll('.nav-btn').forEach((b) => {
  b.onclick = () => {
    if (b.dataset.view === 'home') showHome();
    if (b.dataset.view === 'playground') showPlayground();
    if (b.dataset.view === 'reference') showReference();
  };
});

// Fehler melden aus der Fußzeile (gilt für jede Seite)
const btnFeedbackFooter = document.getElementById('btnFeedbackFooter');
if (btnFeedbackFooter) {
  btnFeedbackFooter.onclick = () => {
    const heading = document.querySelector('.lesson-nav-title, #appRoot h2');
    openFeedbackDialog({
      location: heading ? heading.textContent.trim().slice(0, 80) : '',
      bereich: 'Allgemein',
      getTechInfo: () => [
        `App-Version: ${APP_VERSION}`,
        `Datum: ${new Date().toLocaleString('de-DE')}`,
        `Browser: ${(navigator.userAgent || '').slice(0, 120)}`,
        `Bildschirm: ${window.innerWidth}×${window.innerHeight}, ${state.theme === 'dark' ? 'Dunkel' : 'Hell'}`
      ].join('\n')
    });
  };
}

document.getElementById('btnTheme').onclick = () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveState(state);
  applyPrefs();
};

const fonts = ['normal', 'large', 'xlarge'];
document.getElementById('btnFontPlus').onclick = () => {
  const idx = Math.min(fonts.length - 1, fonts.indexOf(state.font || 'normal') + 1);
  state.font = fonts[idx];
  saveState(state);
  applyPrefs();
};
document.getElementById('btnFontMinus').onclick = () => {
  const idx = Math.max(0, fonts.indexOf(state.font || 'normal') - 1);
  state.font = fonts[idx];
  saveState(state);
  applyPrefs();
};

document.getElementById('btnExport').onclick = () => exportStateJson(state);
document.getElementById('inputImport').onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  file.text()
    .then((txt) => {
      let parsed;
      try {
        parsed = JSON.parse(txt);
      } catch {
        throw new Error('Die Datei enthält kein gültiges JSON-Format.');
      }
      if (!parsed || typeof parsed !== 'object' || !parsed.completed || typeof parsed.completed !== 'object' || !parsed.code || typeof parsed.code !== 'object') {
        throw new Error('Die Datei ist keine gültige Sicherung der SCL Lernwerkstatt.');
      }
      state = normalizeState(parsed);
      saveState(state);
      applyPrefs();
      showHome();
      alert('Dein Lernfortschritt wurde erfolgreich wiederhergestellt!');
    })
    .catch((err) => {
      alert('Fehler beim Laden der Sicherung: ' + (err.message || 'Datei konnte nicht gelesen werden.'));
    })
    .finally(() => {
      e.target.value = '';
    });
};

// 1. STARTSEITE
function showHome() {
  stopPlc();
  const activeLessons = LESSONS.filter((l) => !l.locked);
  const allTaskIds = new Set(activeLessons.flatMap((l) => (l.tasks || []).map((t) => t.id)));
  const totalTasks = allTaskIds.size;
  const doneTasks = Object.keys(state.completed).filter((id) => state.completed[id] && allTaskIds.has(id)).length;
  const pct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const resume = findResumeTarget(LESSONS, state.completed, state.lastLesson || 1);

  root.innerHTML = `
    <section class="hero">
      <h1>Willkommen in der SCL Lernwerkstatt</h1>
      <p>Lerne SCL für das TIA Portal Schritt für Schritt – von KOP und FUP zu eigenem Code. In ${LESSONS.length} Lektionen schreibst du echten SCL-Code, probierst ihn an einer simulierten SPS aus und lässt ihn automatisch prüfen.</p>
      <div><strong>Dein Fortschritt:</strong> ${doneTasks} von ${totalTasks} Programmieraufgaben gelöst (${pct} %)</div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <button class="btn-primary" id="btnContinue">${escapeHtml(resume.label)}</button>
    </section>
    <section class="lesson-grid">
      ${LESSONS.map((l) => {
        if (l.isGuide) {
          const totalChecks = (l.checklist || []).length;
          const doneChecks = (l.checklist || []).filter((c) => state.checklists[`${l.id}-${c.id}`]).length;
          const allDone = totalChecks > 0 && doneChecks === totalChecks;
          return `
            <article class="lesson-card ${allDone ? 'done' : ''}">
              <div>
                <span class="badge">Lektion ${l.id} · Praxis-Leitfaden</span>
                <h3>${escapeHtml(l.title)}</h3>
                <p>${escapeHtml(l.shortDesc)}</p>
              </div>
              <div>
                <div style="margin-bottom:8px;">Checkliste: ${doneChecks} / ${totalChecks}</div>
                <button class="btn-primary open-lesson" data-id="${l.id}">Öffnen</button>
              </div>
            </article>`;
        }
        const solved = l.tasks.filter((t) => state.completed[t.id]).length;
        const allDone = !l.locked && l.tasks.length > 0 && solved === l.tasks.length;
        const taskNums = l.tasks
          .map((t) => `${taskLabel(t)}${state.completed[t.id] ? ' ✓' : ''}`)
          .join(' · ');
        return `
          <article class="lesson-card ${allDone ? 'done' : ''} ${l.locked ? 'locked' : ''}">
            <div>
              <span class="badge">Lektion ${l.id}</span>
              <h3>${escapeHtml(l.title)}</h3>
              <p>${escapeHtml(l.shortDesc)}</p>
            </div>
            <div>
              ${l.locked
                ? `<span class="badge">Kommt im nächsten Update</span>`
                : `<div style="margin-bottom:4px;">Erledigt: ${solved} / ${l.tasks.length}</div>
                   <div style="font-size:0.82em;color:var(--muted);margin-bottom:10px;">${escapeHtml(taskNums)}</div>
                   <button class="btn-primary open-lesson" data-id="${l.id}">Öffnen</button>`}
            </div>
          </article>`;
      }).join('')}
    </section>
  `;

  document.getElementById('btnContinue').onclick = () => showLesson(resume.lessonId, resume.taskIndex);
  root.querySelectorAll('.open-lesson').forEach((b) => {
    b.onclick = () => showLesson(Number(b.dataset.id));
  });
}

// 2. LEKTIONSSEITE
function showLesson(lessonId, taskIndex = 0) {
  stopPlc();
  const lesson = LESSONS.find((l) => l.id === lessonId && !l.locked) || LESSONS[0];
  state.lastLesson = lesson.id;
  saveState(state);

  if (lesson.isGuide || !lesson.tasks || lesson.tasks.length === 0) {
    const items = lesson.checklist || [];
    const nextStep = findNextStep(LESSONS, lesson.id, 0);
    root.innerHTML = `
      <div style="margin-bottom:12px;">
        <button id="btnBack">← Zur Übersicht</button>
        <strong style="margin-left:12px;">Lektion ${lesson.id}: ${escapeHtml(lesson.title)}</strong>
      </div>
      <section class="panel">
        <h2>Praxis-Leitfaden</h2>
        ${lesson.theoryHtml}
      </section>
      <section class="panel">
        <h2>Deine Umstiegs-Checkliste</h2>
        <p>Hake jeden Schritt ab, sobald du ihn im TIA Portal erledigt hast – dein Stand wird automatisch gespeichert.</p>
        <div id="guideChecklist">
          ${items.map((item) => {
            const key = `${lesson.id}-${item.id}`;
            const checked = Boolean(state.checklists[key]);
            return `
              <label style="display:flex;align-items:flex-start;gap:12px;padding:12px;margin-bottom:8px;background:var(--surface-alt);border-radius:10px;border:2px solid var(--border);cursor:pointer;">
                <input type="checkbox" class="guide-chk" data-key="${escapeHtml(key)}" ${checked ? 'checked' : ''} style="width:22px;height:22px;margin-top:2px;" />
                <span>${escapeHtml(item.text)}</span>
              </label>`;
          }).join('')}
        </div>
        <div id="guideStatus"></div>
        ${nextStep ? `<div class="toolbar"><button class="btn-primary" id="btnGuideNext">${escapeHtml(nextStep.label)}</button></div>` : ''}
      </section>
    `;

    document.getElementById('btnBack').onclick = () => showHome();
    if (nextStep) {
      document.getElementById('btnGuideNext').onclick = () => showLesson(nextStep.lessonId, nextStep.taskIndex);
    }
    const updateGuideMsg = () => {
      const done = items.filter((item) => state.checklists[`${lesson.id}-${item.id}`]).length;
      const statusEl = document.getElementById('guideStatus');
      if (done === items.length && items.length > 0) {
        statusEl.innerHTML = `<div class="msg-box msg-ok"><strong>Alle ${items.length} Schritte erledigt!</strong> Dein SCL-Code läuft jetzt im echten TIA Portal!</div>`;
      } else {
        statusEl.innerHTML = `<div class="msg-box msg-warn">Fortschritt: ${done} von ${items.length} Punkten abgehakt.</div>`;
      }
    };
    root.querySelectorAll('.guide-chk').forEach((chk) => {
      chk.onchange = () => {
        state.checklists[chk.dataset.key] = chk.checked;
        saveState(state);
        updateGuideMsg();
      };
    });
    updateGuideMsg();
    return;
  }

  const safeIdx = Math.max(0, Math.min(taskIndex, lesson.tasks.length - 1));
  const task = lesson.tasks[safeIdx];
  const taskNum = taskLabel(task);
  const taskHeading = formatTaskTitle(task);
  const nextStep = findNextStep(LESSONS, lesson.id, safeIdx);
  const savedCode = state.code[task.id] ?? task.starterCode;
  const taskBlocks = task.blocks || {};
  const activeLessons = LESSONS.filter((l) => !l.locked);
  const lessonPos = activeLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = lessonPos > 0 ? activeLessons[lessonPos - 1] : null;
  const nextLesson = lessonPos >= 0 && lessonPos + 1 < activeLessons.length ? activeLessons[lessonPos + 1] : null;
  const lessonDone = () => lesson.tasks.every((t) => state.completed[t.id]);

  root.innerHTML = `
    <div class="lesson-nav">
      <button id="btnBack">← Zur Übersicht</button>
      <strong class="lesson-nav-title">Lektion ${lesson.id}: ${escapeHtml(lesson.title)}</strong>
      <span class="lesson-nav-steps">
        ${prevLesson ? `<button id="btnPrevLesson" title="${escapeHtml(prevLesson.title)}">← Lektion ${prevLesson.id}</button>` : ''}
        ${nextLesson ? `<button id="btnNextLesson" class="${lessonDone() ? 'btn-primary' : ''}" title="${escapeHtml(nextLesson.title)}">Nächstes Kapitel: Lektion ${nextLesson.id} →</button>` : ''}
      </span>
    </div>
    <div class="workspace">
      <section class="panel">
        <h2>Erklärung</h2>
        ${lesson.theoryHtml}
        <hr style="margin:20px 0;border:none;border-top:2px solid var(--border);" />
        <div class="tabs">
          ${lesson.tasks.map((t, i) => `
            <button class="tab-btn ${i === safeIdx ? 'active' : ''}" data-idx="${i}">
              ${state.completed[t.id] ? '✓ ' : ''}Aufgabe ${escapeHtml(taskLabel(t))}
            </button>`).join('')}
        </div>
        <h3>${escapeHtml(taskHeading)}</h3>
        <p>${escapeHtml(task.prompt)}</p>
        <div class="toolbar">
          <button id="btnHint1">Tipp 1</button>
          <button id="btnHint2">Tipp 2</button>
          <button id="btnSolution">Lösung zeigen</button>
        </div>
        <div id="hintArea"></div>
      </section>

      <section>
        <div class="panel">
          <h3>SCL-Editor (Aufgabe ${escapeHtml(taskNum)})</h3>
          <div id="editorMount"></div>
          <div class="toolbar">
            <button class="btn-primary" id="btnCompile">Übersetzen</button>
            <button class="btn-ok" id="btnRun">Start (RUN)</button>
            <button class="btn-danger" id="btnStop">Stopp</button>
            <button id="btnReset">Zurücksetzen</button>
            <button class="btn-primary" id="btnCheck">Aufgabe prüfen</button>
            <button id="btnExportScl">Als SCL-Quelle exportieren</button>
            <button id="btnReport" style="margin-left:auto;font-size:0.85em;opacity:0.85;" title="Fehler oder Verbesserung zu dieser Aufgabe melden">Fehler melden</button>
          </div>
          <div id="statusArea"></div>
        </div>

        <div class="panel">
          <h3>Virtuelles Bedienfeld</h3>
          <div id="simMount"></div>
        </div>

        <div class="panel">
          <h3>Beobachtungstabelle (Schnittstelle & Live-Werte)</h3>
          <div id="watchMount"></div>
        </div>
      </section>
    </div>
  `;

  document.getElementById('btnBack').onclick = () => showHome();
  const btnPrevLesson = document.getElementById('btnPrevLesson');
  if (btnPrevLesson) btnPrevLesson.onclick = () => showLesson(prevLesson.id, 0);
  const btnNextLesson = document.getElementById('btnNextLesson');
  if (btnNextLesson) btnNextLesson.onclick = () => showLesson(nextLesson.id, 0);
  root.querySelectorAll('.tab-btn').forEach((b) => {
    b.onclick = () => showLesson(lesson.id, Number(b.dataset.idx));
  });

  const simMount = document.getElementById('simMount');
  const watchMount = document.getElementById('watchMount');
  const statusArea = document.getElementById('statusArea');
  const hintArea = document.getElementById('hintArea');

  let plc = null;
  const inputState = {};
  for (const v of task.vars) {
    if (v.section === 'Input' || v.section === 'InOut') {
      inputState[v.name] = defaultValueFor(v.type, v.startValue, taskBlocks);
    }
  }

  const editor = createCodeEditor(
    document.getElementById('editorMount'),
    savedCode,
    (val) => {
      state.code[task.id] = val;
      saveState(state);
      // Recompile-Fix: nach Code-Änderung laufende CPU stoppen und neu übersetzen erzwingen
      if (plcTimer) {
        stopPlc();
        statusArea.innerHTML = `<div class="msg-box msg-warn">Code geändert – CPU gestoppt. Klicke auf „Start (RUN)“ zum Neuübersetzen.</div>`;
      }
      plc = null;
    },
    {
      getContext: () => ({ vars: task.vars, globals: [], blocks: taskBlocks, udts: task.udts || {} }),
      showToolbar: true
    }
  );

  renderSimulationPanel(simMount, task.vars, inputState, (name, val) => {
    if (plc) plc.setInput(name, val);
  });
  renderWatchTable(watchMount, task.vars, inputState);

  function compile() {
    stopPlc();
    try {
      plc = new SclPlc(task.vars, editor.getValue(), taskBlocks, [], task.udts || {});
      for (const [k, v] of Object.entries(inputState)) plc.setInput(k, v);
      const warnings = checkStyleguide(task.vars, plc.ast, taskBlocks);
      editor.setErrorLine(null);
      statusArea.innerHTML =
        `<div class="msg-box msg-ok">Übersetzen erfolgreich! Du kannst jetzt auf „Start (RUN)“ oder „Aufgabe prüfen“ klicken.</div>` +
        warnings.map((w) => `<div class="msg-box msg-warn">${escapeHtml(w)}</div>`).join('');
      return true;
    } catch (err) {
      plc = null;
      editor.setErrorLine(err.line || 1);
      statusArea.innerHTML = `<div class="msg-box msg-err">${escapeHtml(err.message)}</div>`;
      return false;
    }
  }

  document.getElementById('btnCompile').onclick = compile;

  document.getElementById('btnRun').onclick = () => {
    if (!plc && !compile()) return;
    stopPlc();
    plcTimer = setInterval(() => {
      try {
        plc.step(50);
        const snap = plc.getSnapshot();
        updateSimulationOutputs(simMount, snap);
        renderWatchTable(watchMount, task.vars, snap);
      } catch (err) {
        stopPlc();
        editor.setErrorLine(err.line || 1);
        statusArea.innerHTML = `<div class="msg-box msg-err">${escapeHtml(err.message)}</div>`;
      }
    }, 50);
    statusArea.innerHTML = `<div class="msg-box msg-ok">CPU läuft (RUN). Klicke auf die Taster/Schalter im Bedienfeld!</div>`;
  };

  document.getElementById('btnStop').onclick = () => {
    stopPlc();
    statusArea.innerHTML = `<div class="msg-box msg-warn">CPU gestoppt (STOP).</div>`;
  };

  document.getElementById('btnReset').onclick = () => {
    stopPlc();
    plc = null;
    editor.setValue(task.starterCode);
    state.code[task.id] = task.starterCode;
    saveState(state);
    statusArea.innerHTML = '';
  };

  document.getElementById('btnExportScl').onclick = () => {
    const prefix = task.vars.some((v) => v.section === 'Static') ? 'Fb' : 'Fc';
    openTiaExportDialog({
      defaultName: `${prefix}Lektion${String(lesson.id).padStart(2, '0')}Aufgabe${safeIdx + 1}`,
      description: taskHeading,
      vars: task.vars,
      code: editor.getValue(),
      blocks: taskBlocks,
      udts: task.udts || {}
    });
  };

  document.getElementById('btnReport').onclick = () => {
    const report = [
      `SCL Lernwerkstatt – Aufgabe ${taskNum}`,
      `Lektion: ${lesson.id} – ${lesson.title}`,
      `App-Version: ${APP_VERSION}`,
      `Browser: ${(navigator.userAgent || '').slice(0, 120)}`,
      `Datum: ${new Date().toLocaleString('de-DE')}`,
      '--- Code ---',
      editor.getValue() || '(leer)',
      '--- Letzte Meldungen ---',
      extractStatusMessages(statusArea)
    ].join('\n');

    openFeedbackDialog({
      location: `Aufgabe ${taskNum}`,
      bereich: 'Übung',
      getTechInfo: () => report
    });
  };

  document.getElementById('btnCheck').onclick = () => {
    stopPlc();
    state.attempts[task.id] = (state.attempts[task.id] || 0) + 1;
    saveState(state);

    const results = runTaskTests(task, editor.getValue());
    const allOk = results.every((r) => r.ok);
    if (allOk) {
      state.completed[task.id] = true;
      saveState(state);
      const activeTab = root.querySelector(`.tab-btn[data-idx="${safeIdx}"]`);
      if (activeTab) activeTab.textContent = `✓ Aufgabe ${taskNum}`;
      if (btnNextLesson && lessonDone()) btnNextLesson.classList.add('btn-primary');
      const chapterBtnHtml = nextLesson && (!nextStep || nextStep.lessonId === lesson.id)
        ? `<button id="btnNextChapter">Nächstes Kapitel: Lektion ${nextLesson.id} →</button>`
        : '';
      const nextBtnHtml = nextStep
        ? `<div class="toolbar"><button class="btn-primary" id="btnNextStep">${escapeHtml(nextStep.label)}</button>${chapterBtnHtml}</div>`
        : `<div class="toolbar"><button class="btn-primary" id="btnNextStep">Letzte Aufgabe geschafft! Zur Übersicht</button></div>`;
      statusArea.innerHTML =
        `<div class="msg-box msg-ok"><strong>Aufgabe ${escapeHtml(taskNum)}: Alle Tests bestanden!</strong><br>${escapeHtml(task.praise)}</div>` +
        nextBtnHtml +
        results.map((r) => `<div class="msg-box msg-ok">✓ Aufgabe ${escapeHtml(taskNum)} · ${escapeHtml(r.message)}</div>`).join('');
      const nextBtn = document.getElementById('btnNextStep');
      if (nextBtn) {
        nextBtn.onclick = () => (nextStep ? showLesson(nextStep.lessonId, nextStep.taskIndex) : showHome());
      }
      const chapterBtn = document.getElementById('btnNextChapter');
      if (chapterBtn) chapterBtn.onclick = () => showLesson(nextLesson.id, 0);
      if (typeof statusArea.scrollIntoView === 'function') {
        statusArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } else {
      const firstErr = results.find((r) => !r.ok && r.line) || results.find((r) => !r.ok);
      if (firstErr && firstErr.line) editor.setErrorLine(firstErr.line);
      statusArea.innerHTML = results
        .map((r) => `<div class="msg-box ${r.ok ? 'msg-ok' : 'msg-err'}">${r.ok ? '✓ ' : '✗ '}Aufgabe ${escapeHtml(taskNum)} · ${escapeHtml(r.message)}</div>`)
        .join('');
    }
  };

  document.getElementById('btnHint1').onclick = () => {
    hintArea.innerHTML = `<div class="msg-box msg-warn"><strong>Tipp 1:</strong> ${escapeWithBreaks(task.hint1)}</div>`;
  };
  document.getElementById('btnHint2').onclick = () => {
    hintArea.innerHTML = `<div class="msg-box msg-warn"><strong>Tipp 2:</strong><br>${escapeWithBreaks(task.hint2)}</div>`;
  };
  document.getElementById('btnSolution').onclick = () => {
    const tries = state.attempts[task.id] || 0;
    if (tries < 2) {
      hintArea.innerHTML = `<div class="msg-box msg-warn">Versuche es erst noch selbst! Die Lösung wird nach 2 Prüfversuchen freigeschaltet (aktuell: ${tries}/2).</div>`;
      return;
    }
    hintArea.innerHTML = `<div class="msg-box msg-ok"><strong>Musterlösung (Aufgabe ${escapeHtml(taskNum)}):</strong><div class="code-sample">${escapeHtml(task.solution)}</div></div>`;
  };
}

// 3. SPIELWIESE (Bausteinschnittstelle + globale PLC-Variablentabelle + TIA-Export + Problem melden)
function showPlayground() {
  stopPlc();
  const FB_TYPES = new Set(['TON', 'TOF', 'TP', 'CTU', 'CTD', 'CTUD', 'R_TRIG', 'F_TRIG']);
  const UI_LABELS = {
    '': 'Automatisch',
    button: 'Taster (Schließer)',
    'button-nc': 'Taster (Öffner)',
    switch: 'Schalter',
    sensor: 'Lichtschranke',
    number: 'Zahlenfeld',
    slider: 'Schieberegler (0–100)',
    'lamp-green': 'Lampe Grün',
    'lamp-amber': 'Lampe Gelb',
    'lamp-red': 'Lampe Rot',
    motor: 'Motor',
    conveyor: 'Förderband',
    tank: 'Tank (0–100 %)',
    counter: 'Zähleranzeige',
    display: 'Wert-Anzeige'
  };

  if (!Array.isArray(state.playgroundVars) || state.playgroundVars.length === 0) {
    state.playgroundVars = DEFAULT_PLAYGROUND_VARS.map((v) => ({ ...v }));
  }
  if (!Array.isArray(state.playgroundGlobals)) {
    state.playgroundGlobals = DEFAULT_PLAYGROUND_GLOBALS.map((g) => ({ ...g }));
  }

  root.innerHTML = `
    <div class="panel">
      <h2>SCL Spielwiese</h2>
      <p>Hier kannst du frei experimentieren – mit eigener Bausteinschnittstelle (<code>#lokal</code>) und globaler PLC-Variablentabelle (<code>"Global"</code>). Alles wird automatisch gespeichert.</p>

      <h3>1. Bausteinschnittstelle (#lokale Variablen)</h3>
      <form id="pgIfaceForm" class="iface-form">
        <select id="pgSec" title="Bereich">
          <option value="Input">Input</option>
          <option value="Output">Output</option>
          <option value="InOut">InOut</option>
          <option value="Static">Static</option>
          <option value="Temp">Temp</option>
          <option value="Constant">Constant</option>
        </select>
        <input id="pgName" type="text" placeholder="Name (z. B. statZaehler)" required />
        <select id="pgType" title="Datentyp">
          <option value="Bool">Bool</option>
          <option value="Int">Int</option>
          <option value="DInt">DInt</option>
          <option value="Real">Real</option>
          <option value="Time">Time</option>
          <option value="TON">TON (Timer)</option>
          <option value="TOF">TOF (Nachlauf)</option>
          <option value="TP">TP (Impuls)</option>
          <option value="CTU">CTU (Vorwärtszähler)</option>
          <option value="CTD">CTD (Rückwärtszähler)</option>
          <option value="CTUD">CTUD (Vor-/Rückwärtszähler)</option>
          <option value="R_TRIG">R_TRIG (Flanke 0→1)</option>
          <option value="F_TRIG">F_TRIG (Flanke 1→0)</option>
          <option value="Array[0..3] of Int">Array[0..3] of Int</option>
        </select>
        <input id="pgStart" type="text" placeholder="Startwert (optional)" style="width:165px;" />
        <select id="pgUi" title="Bedienelement">
          <option value="">Bedienelement: Auto</option>
          <optgroup label="Eingänge (Input)">
            <option value="button">Taster (Schließer)</option>
            <option value="button-nc">Taster (Öffner)</option>
            <option value="switch">Schalter</option>
            <option value="sensor">Lichtschranke</option>
            <option value="number">Zahlenfeld</option>
            <option value="slider">Schieberegler (0–100)</option>
          </optgroup>
          <optgroup label="Ausgänge (Output)">
            <option value="lamp-green">Lampe Grün</option>
            <option value="lamp-amber">Lampe Gelb</option>
            <option value="lamp-red">Lampe Rot</option>
            <option value="motor">Motor</option>
            <option value="conveyor">Förderband</option>
            <option value="tank">Tank (0–100 %)</option>
            <option value="counter">Zähleranzeige</option>
            <option value="display">Wert-Anzeige</option>
          </optgroup>
        </select>
        <button type="submit" class="btn-primary">+ Lokale Variable</button>
      </form>
      <div id="pgIfaceMsg"></div>
      <div id="pgIfaceTable" style="margin-bottom:18px;overflow-x:auto;"></div>

      <h3>2. Globale PLC-Variablentabelle ("Name")</h3>
      <form id="pgGlobalForm" class="iface-form">
        <select id="pgGSec" title="Richtung">
          <option value="Input">Input (%I)</option>
          <option value="Output">Output (%Q)</option>
          <option value="Merker">Merker (%M)</option>
        </select>
        <input id="pgGName" type="text" placeholder='Name (z. B. Sensor_End)' required />
        <input id="pgGAddr" type="text" placeholder="Adresse (z. B. %I0.1)" style="width:155px;" />
        <select id="pgGType" title="Datentyp">
          <option value="Bool">Bool</option>
          <option value="Int">Int</option>
          <option value="DInt">DInt</option>
          <option value="Real">Real</option>
        </select>
        <select id="pgGUi" title="Bedienelement">
          <option value="">Bedienelement: Auto</option>
          <option value="button">Taster (Schließer)</option>
          <option value="button-nc">Taster (Öffner)</option>
          <option value="switch">Schalter</option>
          <option value="sensor">Lichtschranke</option>
          <option value="number">Zahlenfeld</option>
          <option value="slider">Schieberegler (0–100)</option>
          <option value="lamp-green">Lampe Grün</option>
          <option value="lamp-amber">Lampe Gelb</option>
          <option value="lamp-red">Lampe Rot</option>
          <option value="motor">Motor</option>
          <option value="conveyor">Förderband</option>
          <option value="tank">Tank (0–100 %)</option>
          <option value="counter">Zähleranzeige</option>
          <option value="display">Wert-Anzeige</option>
        </select>
        <button type="submit" class="btn-primary">+ PLC-Variable</button>
      </form>
      <div id="pgGlobalMsg"></div>
      <div id="pgGlobalTable" style="margin-bottom:18px;overflow-x:auto;"></div>

      <h3>SCL-Editor</h3>
      <div id="pgEditor"></div>
      <div class="toolbar">
        <button class="btn-primary" id="pgCompile">Übersetzen</button>
        <button class="btn-ok" id="pgRun">Start (RUN)</button>
        <button class="btn-danger" id="pgStop">Stopp</button>
        <button id="pgReset">Standard wiederherstellen</button>
        <button id="pgExportScl">Als SCL-Quelle exportieren</button>
        <button id="pgReport" style="margin-left:auto;font-size:0.85em;opacity:0.85;" title="Fehler oder Verbesserung zur Spielwiese melden">Fehler melden</button>
      </div>
      <div id="pgStatus"></div>

      <h3>Virtuelles Bedienfeld (Baustein #lokal)</h3>
      <div id="pgSim"></div>

      <div id="pgGlobalSimWrap">
        <h3>Virtuelles Bedienfeld (Globale PLC-Variablen "...")</h3>
        <div id="pgGlobalSim"></div>
      </div>

      <h3>Beobachtungstabelle (Baustein #lokal)</h3>
      <div id="pgWatch"></div>

      <div id="pgGlobalWatchWrap">
        <h3>Beobachtungstabelle (Globale PLC-Variablen "...")</h3>
        <div id="pgGlobalWatch"></div>
      </div>
    </div>
  `;

  const simMount = document.getElementById('pgSim');
  const globalSimMount = document.getElementById('pgGlobalSim');
  const globalSimWrap = document.getElementById('pgGlobalSimWrap');
  const watchMount = document.getElementById('pgWatch');
  const globalWatchMount = document.getElementById('pgGlobalWatch');
  const globalWatchWrap = document.getElementById('pgGlobalWatchWrap');
  const statusEl = document.getElementById('pgStatus');
  const ifaceMsgEl = document.getElementById('pgIfaceMsg');
  const ifaceTableEl = document.getElementById('pgIfaceTable');
  const globalMsgEl = document.getElementById('pgGlobalMsg');
  const globalTableEl = document.getElementById('pgGlobalTable');

  let plc = null;
  let inputState = {};
  let globalInputState = {};

  function rebuildPlaygroundPanels() {
    stopPlc();
    plc = null;
    inputState = {};
    globalInputState = {};

    for (const v of state.playgroundVars) {
      if (v.section === 'Input' || v.section === 'InOut') {
        inputState[v.name] = defaultValueFor(v.type, v.startValue);
      }
    }
    for (const g of state.playgroundGlobals) {
      g.isGlobal = true;
      globalInputState[g.name] = defaultValueFor(g.type, g.startValue);
    }

    ifaceTableEl.innerHTML = `
      <table>
        <thead>
          <tr><th>Bereich</th><th>Name</th><th>Datentyp</th><th>Startwert</th><th>Bedienelement</th><th>Aktion</th></tr>
        </thead>
        <tbody>
          ${state.playgroundVars.map((v, idx) => `
            <tr>
              <td><span class="badge">${escapeHtml(v.section)}</span></td>
              <td><code>#${escapeHtml(v.name)}</code></td>
              <td>${escapeHtml(v.type)}</td>
              <td>${v.startValue !== undefined && v.startValue !== '' ? escapeHtml(v.startValue) : '–'}</td>
              <td>${escapeHtml(UI_LABELS[v.ui || ''] || 'Automatisch')}</td>
              <td><button type="button" class="pg-del" data-idx="${idx}">Löschen</button></td>
            </tr>`).join('')}
        </tbody>
      </table>
    `;

    ifaceTableEl.querySelectorAll('.pg-del').forEach((btn) => {
      btn.onclick = () => {
        state.playgroundVars.splice(Number(btn.dataset.idx), 1);
        saveState(state);
        ifaceMsgEl.innerHTML = '';
        rebuildPlaygroundPanels();
      };
    });

    globalTableEl.innerHTML = state.playgroundGlobals.length === 0
      ? '<p style="color:var(--muted);">Noch keine globalen PLC-Variablen angelegt.</p>'
      : `
        <table>
          <thead>
            <tr><th>Richtung</th><th>Name</th><th>Adresse</th><th>Datentyp</th><th>Bedienelement</th><th>Aktion</th></tr>
          </thead>
          <tbody>
            ${state.playgroundGlobals.map((g, idx) => `
              <tr>
                <td><span class="badge">${escapeHtml(g.section)}</span></td>
                <td><code>"${escapeHtml(g.name)}"</code></td>
                <td>${g.address ? escapeHtml(g.address) : '–'}</td>
                <td>${escapeHtml(g.type)}</td>
                <td>${escapeHtml(UI_LABELS[g.ui || ''] || 'Automatisch')}</td>
                <td><button type="button" class="pg-gdel" data-idx="${idx}">Löschen</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      `;

    globalTableEl.querySelectorAll('.pg-gdel').forEach((btn) => {
      btn.onclick = () => {
        state.playgroundGlobals.splice(Number(btn.dataset.idx), 1);
        saveState(state);
        globalMsgEl.innerHTML = '';
        rebuildPlaygroundPanels();
      };
    });

    renderSimulationPanel(simMount, state.playgroundVars, inputState, (k, v) => {
      if (plc) plc.setInput(k, v);
    });
    renderWatchTable(watchMount, state.playgroundVars, inputState);

    const hasGlobals = state.playgroundGlobals.length > 0;
    globalSimWrap.style.display = hasGlobals ? '' : 'none';
    globalWatchWrap.style.display = hasGlobals ? '' : 'none';
    if (hasGlobals) {
      renderSimulationPanel(globalSimMount, state.playgroundGlobals, globalInputState, (k, v) => {
        if (plc) plc.setGlobal(k, v);
      });
      renderWatchTable(globalWatchMount, state.playgroundGlobals, globalInputState);
    }
  }

  const editor = createCodeEditor(
    document.getElementById('pgEditor'),
    state.playgroundCode ?? DEFAULT_PLAYGROUND_CODE,
    (val) => {
      state.playgroundCode = val;
      saveState(state);
      // Recompile-Fix: bei Änderung laufende Spielwiese stoppen und neu übersetzen erzwingen
      if (plcTimer) {
        stopPlc();
        statusEl.innerHTML = `<div class="msg-box msg-warn">Code geändert – Spielwiese gestoppt. Klicke auf „Start (RUN)“ zum Neuübersetzen.</div>`;
      }
      plc = null;
    },
    {
      getContext: () => ({ vars: state.playgroundVars, globals: state.playgroundGlobals, blocks: {} }),
      showToolbar: true,
      onCreateVar: (v) => {
        state.playgroundVars.push(v);
        saveState(state);
        rebuildPlaygroundPanels();
      }
    }
  );

  rebuildPlaygroundPanels();

  document.getElementById('pgIfaceForm').onsubmit = (e) => {
    e.preventDefault();
    let section = document.getElementById('pgSec').value;
    const rawName = document.getElementById('pgName').value.trim().replace(/^#/, '');
    const type = document.getElementById('pgType').value;
    const startRaw = document.getElementById('pgStart').value.trim();
    const ui = document.getElementById('pgUi').value;

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(rawName)) {
      ifaceMsgEl.innerHTML = `<div class="msg-box msg-err">Ungültiger Variablenname: Bitte nur Buchstaben, Zahlen und Unterstrich verwenden (muss mit Buchstabe beginnen).</div>`;
      return;
    }
    if (state.playgroundVars.some((v) => v.name.toLowerCase() === rawName.toLowerCase())) {
      ifaceMsgEl.innerHTML = `<div class="msg-box msg-err">Eine lokale Variable mit dem Namen '#${escapeHtml(rawName)}' gibt es bereits.</div>`;
      return;
    }

    let infoNote = '';
    if (FB_TYPES.has(type) && section !== 'Static') {
      section = 'Static';
      infoNote = `Hinweis: Bausteine wie ${type} müssen im Bereich Static liegen – wurde automatisch angepasst.`;
    }

    const newVar = { section, name: rawName, type };
    if (startRaw !== '') {
      if (type === 'Bool') newVar.startValue = startRaw.toLowerCase() === 'true' || startRaw === '1';
      else if (type === 'Int' || type === 'DInt') newVar.startValue = parseInt(startRaw, 10) || 0;
      else if (type === 'Real') newVar.startValue = parseFloat(startRaw) || 0.0;
      else newVar.startValue = startRaw;
    }
    if (ui) newVar.ui = ui;

    state.playgroundVars.push(newVar);
    saveState(state);
    document.getElementById('pgName').value = '';
    document.getElementById('pgStart').value = '';
    ifaceMsgEl.innerHTML = infoNote ? `<div class="msg-box msg-warn">${escapeHtml(infoNote)}</div>` : '';
    rebuildPlaygroundPanels();
  };

  document.getElementById('pgGlobalForm').onsubmit = (e) => {
    e.preventDefault();
    const section = document.getElementById('pgGSec').value;
    const rawName = document.getElementById('pgGName').value.trim().replace(/^"+|"+$/g, '');
    const address = document.getElementById('pgGAddr').value.trim();
    const type = document.getElementById('pgGType').value;
    const ui = document.getElementById('pgGUi').value;

    if (!rawName || /["\n\r]/.test(rawName)) {
      globalMsgEl.innerHTML = `<div class="msg-box msg-err">Bitte einen gültigen PLC-Variablennamen ohne Anführungszeichen eingeben.</div>`;
      return;
    }
    if (state.playgroundGlobals.some((g) => g.name.toLowerCase() === rawName.toLowerCase())) {
      globalMsgEl.innerHTML = `<div class="msg-box msg-err">Eine globale PLC-Variable namens "${escapeHtml(rawName)}" existiert bereits.</div>`;
      return;
    }

    const newGlobal = { section, name: rawName, address, type, isGlobal: true };
    if (ui) newGlobal.ui = ui;
    state.playgroundGlobals.push(newGlobal);
    saveState(state);
    document.getElementById('pgGName').value = '';
    document.getElementById('pgGAddr').value = '';
    globalMsgEl.innerHTML = '';
    rebuildPlaygroundPanels();
  };

  function compilePg() {
    stopPlc();
    try {
      plc = new SclPlc(state.playgroundVars, editor.getValue(), {}, state.playgroundGlobals);
      for (const [k, v] of Object.entries(inputState)) plc.setInput(k, v);
      for (const [k, v] of Object.entries(globalInputState)) plc.setGlobal(k, v);
      const warnings = checkStyleguide(state.playgroundVars, plc.ast);
      editor.setErrorLine(null);
      statusEl.innerHTML =
        `<div class="msg-box msg-ok">Übersetzen erfolgreich! Klicke auf „Start (RUN)“.</div>` +
        warnings.map((w) => `<div class="msg-box msg-warn">${escapeHtml(w)}</div>`).join('');
      return true;
    } catch (err) {
      plc = null;
      editor.setErrorLine(err.line || 1);
      statusEl.innerHTML = `<div class="msg-box msg-err">${escapeHtml(err.message)}</div>`;
      return false;
    }
  }

  document.getElementById('pgCompile').onclick = compilePg;

  document.getElementById('pgRun').onclick = () => {
    if (!plc && !compilePg()) return;
    stopPlc();
    statusEl.innerHTML = `<div class="msg-box msg-ok">Spielwiese läuft (RUN).</div>`;
    plcTimer = setInterval(() => {
      try {
        plc.step(50);
        const snap = plc.getSnapshot();
        updateSimulationOutputs(simMount, snap);
        renderWatchTable(watchMount, state.playgroundVars, snap);

        if (state.playgroundGlobals.length > 0) {
          const gSnap = plc.getGlobalSnapshot();
          updateSimulationOutputs(globalSimMount, gSnap);
          renderWatchTable(globalWatchMount, state.playgroundGlobals, gSnap);
        }
      } catch (err) {
        stopPlc();
        editor.setErrorLine(err.line || 1);
        statusEl.innerHTML = `<div class="msg-box msg-err">${escapeHtml(err.message)}</div>`;
      }
    }, 50);
  };

  document.getElementById('pgStop').onclick = () => {
    stopPlc();
    statusEl.innerHTML = `<div class="msg-box msg-warn">Spielwiese gestoppt (STOP).</div>`;
  };

  document.getElementById('pgReset').onclick = () => {
    stopPlc();
    plc = null;
    state.playgroundVars = DEFAULT_PLAYGROUND_VARS.map((v) => ({ ...v }));
    state.playgroundGlobals = DEFAULT_PLAYGROUND_GLOBALS.map((g) => ({ ...g }));
    state.playgroundCode = DEFAULT_PLAYGROUND_CODE;
    saveState(state);
    editor.setValue(DEFAULT_PLAYGROUND_CODE);
    ifaceMsgEl.innerHTML = '';
    globalMsgEl.innerHTML = '';
    statusEl.innerHTML = `<div class="msg-box msg-ok">Standard-Beispiel der Spielwiese wiederhergestellt.</div>`;
    rebuildPlaygroundPanels();
  };

  document.getElementById('pgExportScl').onclick = () => {
    const prefix = state.playgroundVars.some((v) => v.section === 'Static') ? 'Fb' : 'Fc';
    openTiaExportDialog({
      defaultName: `${prefix}Spielwiese`,
      description: 'Eigener Baustein aus der SCL Spielwiese',
      vars: state.playgroundVars,
      code: editor.getValue()
    });
  };

  document.getElementById('pgReport').onclick = () => {
    const localList = state.playgroundVars
      .map((v) => `${v.section} | #${v.name} | ${v.type}`)
      .join('\n') || '(keine)';
    const globalList = state.playgroundGlobals
      .map((g) => `${g.section} | "${g.name}" | ${g.type}${g.address ? ' (' + g.address + ')' : ''}`)
      .join('\n') || '(keine)';

    const report = [
      'SCL Lernwerkstatt – Spielwiese',
      `App-Version: ${APP_VERSION}`,
      `Browser: ${(navigator.userAgent || '').slice(0, 120)}`,
      `Datum: ${new Date().toLocaleString('de-DE')}`,
      '--- Bausteinschnittstelle ---',
      localList,
      '--- PLC-Variablentabelle ---',
      globalList,
      '--- Code ---',
      editor.getValue() || '(leer)',
      '--- Letzte Meldungen ---',
      extractStatusMessages(statusEl)
    ].join('\n');

    openFeedbackDialog({
      location: 'Spielwiese',
      bereich: 'Übung',
      getTechInfo: () => report
    });
  };
}

// 4. NACHSCHLAGEWERK (alle Texte & Beispiele HTML-escaped)
function showReference() {
  stopPlc();
  const categories = ['Alle', ...new Set(REFERENCE_ENTRIES.map((e) => e.cat))];
  let activeCat = 'Alle';

  root.innerHTML = `
    <div class="panel">
      <h2>Nachschlagewerk – Alle SCL-Befehle</h2>
      <p>Durchsuche alle unterstützten Befehle mit einfacher Erklärung, KOP-Vergleich und Beispielcode.</p>
      <input id="refSearch" type="search" placeholder="Befehl oder Begriff suchen (z. B. NORM_X, LIMIT, CTUD, ABS, InOut, T#)..." style="width:100%;padding:12px;font-size:1em;margin-bottom:14px;border-radius:10px;border:2px solid var(--border);background:var(--surface);color:var(--text);" />
      <div class="tabs" id="refTabs">
        ${categories.map((c) => `<button class="tab-btn ${c === activeCat ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
      </div>
      <div id="refList"></div>
    </div>
  `;

  const searchInput = document.getElementById('refSearch');
  const listEl = document.getElementById('refList');

  function renderList() {
    const q = searchInput.value.trim().toLowerCase();
    const filtered = REFERENCE_ENTRIES.filter((e) => {
      const catOk = activeCat === 'Alle' || e.cat === activeCat;
      if (!catOk) return false;
      if (!q) return true;
      return (
        e.cmd.toLowerCase().includes(q) ||
        e.desc.toLowerCase().includes(q) ||
        e.kop.toLowerCase().includes(q) ||
        e.ex.toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="msg-box msg-warn">Kein Eintrag zu „${escapeHtml(searchInput.value)}“ gefunden.</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((e) => `
        <div class="panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <h3 style="margin:0;">${escapeHtml(e.cmd)}</h3>
            <span class="badge">${escapeHtml(e.cat)}</span>
          </div>
          <p>${escapeHtml(e.desc)}</p>
          <p><strong>KOP-/FUP-Vergleich:</strong> ${escapeHtml(e.kop)}</p>
          <div class="code-sample">${escapeHtml(e.ex)}</div>
        </div>`).join('');
  }

  document.getElementById('refTabs').querySelectorAll('.tab-btn').forEach((btn) => {
    btn.onclick = () => {
      activeCat = btn.dataset.cat;
      document.getElementById('refTabs').querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.cat === activeCat);
      });
      renderList();
    };
  });

  searchInput.oninput = renderList;
  renderList();
}

showHome();