const KEY = 'scl_lernwerkstatt_state_v1';

export const DEFAULT_PLAYGROUND_VARS = [
  { section: 'Input', name: 'taster1', type: 'Bool', ui: 'button' },
  { section: 'Input', name: 'taster2', type: 'Bool', startValue: true, ui: 'button-nc' },
  { section: 'Input', name: 'schalter1', type: 'Bool', ui: 'switch' },
  { section: 'Static', name: 'statMerker', type: 'Bool' },
  { section: 'Static', name: 'instTimer', type: 'TON' },
  { section: 'Output', name: 'lampeGruen', type: 'Bool', ui: 'lamp-green' },
  { section: 'Output', name: 'motor', type: 'Bool', ui: 'motor' }
];

export const DEFAULT_PLAYGROUND_GLOBALS = [
  { section: 'Input', name: 'Sensor_End', address: '%I0.0', type: 'Bool', startValue: false, ui: 'sensor', isGlobal: true },
  { section: 'Output', name: 'Motor_Band', address: '%Q0.0', type: 'Bool', startValue: false, ui: 'conveyor', isGlobal: true }
];

export const DEFAULT_PLAYGROUND_CODE =
  '// Freie Spielwiese – lokale (#...) und globale ("...") Variablen nutzbar!\n' +
  '#statMerker := (#taster1 OR #statMerker) AND #taster2 AND NOT "Sensor_End";\n' +
  '#instTimer(IN := #statMerker, PT := T#2s);\n' +
  '#lampeGruen := #statMerker;\n' +
  '#motor := #instTimer.Q;\n' +
  '"Motor_Band" := #statMerker;';

export function defaultState() {
  return {
    completed: {},
    code: {},
    attempts: {},
    checklists: {},
    theme: 'light',
    font: 'normal',
    lastLesson: 1,
    playgroundVars: DEFAULT_PLAYGROUND_VARS.map((v) => ({ ...v })),
    playgroundGlobals: DEFAULT_PLAYGROUND_GLOBALS.map((g) => ({ ...g })),
    playgroundCode: DEFAULT_PLAYGROUND_CODE
  };
}

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const isVarDef = (v) => isObj(v) && typeof v.name === 'string' && v.name !== '' && typeof v.type === 'string' && typeof v.section === 'string';

// Bereinigt geladene oder importierte Daten, damit kaputte Werte die App nie lahmlegen
export function normalizeState(parsed) {
  const base = defaultState();
  if (!isObj(parsed)) return base;
  return {
    ...base,
    completed: isObj(parsed.completed) ? parsed.completed : {},
    code: isObj(parsed.code) ? parsed.code : {},
    attempts: isObj(parsed.attempts) ? parsed.attempts : {},
    checklists: isObj(parsed.checklists) ? parsed.checklists : {},
    theme: parsed.theme === 'dark' ? 'dark' : 'light',
    font: ['normal', 'large', 'xlarge'].includes(parsed.font) ? parsed.font : 'normal',
    lastLesson: Number.isInteger(parsed.lastLesson) ? parsed.lastLesson : 1,
    playgroundVars: Array.isArray(parsed.playgroundVars) && parsed.playgroundVars.filter(isVarDef).length > 0
      ? parsed.playgroundVars.filter(isVarDef)
      : base.playgroundVars,
    playgroundGlobals: Array.isArray(parsed.playgroundGlobals)
      ? parsed.playgroundGlobals.filter(isVarDef)
      : base.playgroundGlobals,
    playgroundCode: typeof parsed.playgroundCode === 'string' ? parsed.playgroundCode : base.playgroundCode
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Speicher voll oder gesperrt (z. B. privater Modus) – App läuft trotzdem weiter
  }
}

export function exportStateJson(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'scl-lernwerkstatt-fortschritt.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}