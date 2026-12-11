export const SNIPPET_GROUPS = [
  {
    id: 'control',
    label: 'Programmsteuerung',
    items: [
      {
        id: 'if-then',
        label: 'IF…THEN',
        insert: 'IF _bedingung_ THEN\n  _anweisung_\nEND_IF;',
        tooltip: 'Führt Anweisungen nur aus, wenn die Bedingung TRUE ist.',
        kop: 'Bedingtes Setzen -(S)- / Rücksetzen -(R)- oder Sprung.',
        wrap: true
      },
      {
        id: 'if-else',
        label: 'IF…ELSE',
        insert: 'IF _bedingung_ THEN\n  _anweisung_\nELSE\n  _sonst_\nEND_IF;',
        tooltip: 'Entweder den ersten Zweig (TRUE) oder den ELSE-Zweig (FALSE) ausführen.',
        kop: 'Zwei gegensätzliche Netzwerke (Schließer / Öffner).',
        wrap: true
      },
      {
        id: 'elsif',
        label: 'ELSIF',
        insert: 'ELSIF _bedingung_ THEN\n  _anweisung_',
        tooltip: 'Weitere Bedingung innerhalb eines IF-Blocks prüfen.',
        kop: 'Gestaffelte Bedingungskette in KOP.'
      },
      {
        id: 'case-of',
        label: 'CASE…OF',
        insert: 'CASE _variable_ OF\n  0:\n    _anweisung_\n  10:\n    _anweisung2_\nELSE\n  _sonst_\nEND_CASE;',
        tooltip: 'Mehrfachauswahl nach Ganzzahl – ideal für Schrittketten (immer mit ELSE).',
        kop: 'S7-Graph-Schrittkette oder Betriebsarten-Wahlschalter.'
      },
      {
        id: 'for-do',
        label: 'FOR…DO',
        insert: 'FOR _zaehler_ := _start_ TO _ende_ DO\n  _anweisung_\nEND_FOR;',
        tooltip: 'Zählschleife mit fester Anzahl Durchläufe innerhalb eines Zyklus.',
        kop: 'Kein direktes KOP-Gegenstück (Stärke von SCL).',
        wrap: true
      },
      {
        id: 'while-do',
        label: 'WHILE…DO',
        insert: 'WHILE _bedingung_ DO\n  _anweisung_\nEND_WHILE;',
        tooltip: 'Wiederholt den Rumpf, solange die Bedingung TRUE ist (Abbruch sicherstellen!).',
        kop: 'Kein direktes KOP-Gegenstück – niemals für externe Sensoren.',
        wrap: true
      },
      {
        id: 'repeat-until',
        label: 'REPEAT…UNTIL',
        insert: 'REPEAT\n  _anweisung_\nUNTIL _bedingung_\nEND_REPEAT;',
        tooltip: 'Führt den Rumpf mindestens einmal aus, bis die Bedingung TRUE wird.',
        kop: 'Kein direktes KOP-Gegenstück (fußgesteuerte Schleife).',
        wrap: true
      },
      {
        id: 'exit',
        label: 'EXIT',
        insert: 'EXIT;',
        tooltip: 'Bricht die aktuelle FOR-, WHILE- oder REPEAT-Schleife sofort ab.',
        kop: 'Sprung hinter das Schleifenende.'
      },
      {
        id: 'region',
        label: 'REGION',
        insert: 'REGION _titel_\n  _anweisung_\nEND_REGION',
        tooltip: 'Gliedert Code in übersichtliche, im TIA Portal einklappbare Abschnitte.',
        kop: 'Entspricht einem Netzwerk mit Netzwerktitel in KOP/FUP.',
        wrap: true
      }
    ]
  },
  {
    id: 'logic',
    label: 'Logik & Vergleich',
    items: [
      { id: 'op-assign', label: ':=', insert: ':= ', tooltip: 'Zuweisung: Ziel links bekommt Wert von rechts.', kop: 'Spule -( )- am Netzwerkende.' },
      { id: 'op-and', label: 'AND', insert: 'AND ', tooltip: 'Logisches UND: beide Bedingungen müssen TRUE sein.', kop: 'Reihenschaltung zweier Kontakte.' },
      { id: 'op-or', label: 'OR', insert: 'OR ', tooltip: 'Logisches ODER: mindestens eine Bedingung ist TRUE.', kop: 'Parallelschaltung zweier Kontakte.' },
      { id: 'op-not', label: 'NOT', insert: 'NOT ', tooltip: 'Negation: dreht TRUE zu FALSE und umgekehrt.', kop: 'Öffner-Kontakt -|/|-.' },
      { id: 'op-xor', label: 'XOR', insert: 'XOR ', tooltip: 'Entweder-Oder: TRUE, wenn genau eine Seite TRUE ist.', kop: 'Wechselschaltung / Exklusiv-ODER.' },
      { id: 'op-eq', label: '=', insert: '= ', tooltip: 'Vergleich auf Gleichheit (liefert TRUE/FALSE).', kop: 'Vergleicher == in KOP.' },
      { id: 'op-neq', label: '<>', insert: '<> ', tooltip: 'Vergleich auf Ungleichheit.', kop: 'Vergleicher <> in KOP.' },
      { id: 'op-lt', label: '<', insert: '< ', tooltip: 'Kleiner als.', kop: 'Vergleicher < in KOP.' },
      { id: 'op-gt', label: '>', insert: '> ', tooltip: 'Größer als.', kop: 'Vergleicher > in KOP.' },
      { id: 'op-lte', label: '<=', insert: '<= ', tooltip: 'Kleiner oder gleich.', kop: 'Vergleicher <= in KOP.' },
      { id: 'op-gte', label: '>=', insert: '>= ', tooltip: 'Größer oder gleich.', kop: 'Vergleicher >= in KOP.' },
      { id: 'op-parens', label: '( )', insert: '(_ausdruck_)', tooltip: 'Klammern legen die Auswertungsreihenfolge fest (wichtig bei OR + AND).', kop: 'Verzweigungen im KOP-Netzwerk.' }
    ]
  },
  {
    id: 'timers',
    label: 'Zeiten & Zähler',
    items: [
      {
        id: 'fb-ton',
        label: 'TON',
        fbType: 'TON',
        insert: '#_instanz_(IN := _ein_, PT := T#2s);',
        tooltip: 'Einschaltverzögerung: Q wird TRUE, wenn IN durchgehend PT lang TRUE war.',
        kop: 'IEC-Timer TON (Einschaltverzögerung).'
      },
      {
        id: 'fb-tof',
        label: 'TOF',
        fbType: 'TOF',
        insert: '#_instanz_(IN := _ein_, PT := T#2s);',
        tooltip: 'Ausschaltverzögerung (Nachlauf): Q bleibt nach Abschalten von IN noch PT lang TRUE.',
        kop: 'IEC-Timer TOF (Ausschaltverzögerung).'
      },
      {
        id: 'fb-tp',
        label: 'TP',
        fbType: 'TP',
        insert: '#_instanz_(IN := _ein_, PT := T#2s);',
        tooltip: 'Impulsgeber: Q bleibt bei steigender Flanke exakt PT lang TRUE.',
        kop: 'IEC-Timer TP (Impuls).'
      },
      {
        id: 'fb-ctu',
        label: 'CTU',
        fbType: 'CTU',
        insert: '#_instanz_(CU := _zaehlen_, R := _reset_, PV := _sollwert_);',
        tooltip: 'Vorwärtszähler: zählt bei steigender Flanke an CU bis PV (R setzt auf 0).',
        kop: 'IEC-Zähler CTU.'
      },
      {
        id: 'fb-ctd',
        label: 'CTD',
        fbType: 'CTD',
        insert: '#_instanz_(CD := _zaehlen_, LD := _laden_, PV := _sollwert_);',
        tooltip: 'Rückwärtszähler: lädt PV mit LD und zählt bei CD herunter bis 0.',
        kop: 'IEC-Zähler CTD.'
      },
      {
        id: 'fb-ctud',
        label: 'CTUD',
        fbType: 'CTUD',
        insert: '#_instanz_(CU := _hoch_, CD := _runter_, R := _reset_, LD := _laden_, PV := _sollwert_);',
        tooltip: 'Vor- und Rückwärtszähler mit Ausgängen .QU (voll), .QD (leer) und .CV.',
        kop: 'IEC-Zähler CTUD.'
      },
      {
        id: 'fb-rtrig',
        label: 'R_TRIG',
        fbType: 'R_TRIG',
        insert: '#_instanz_(CLK := _signal_);',
        tooltip: 'Steigende Flanke (0→1): Ausgang .Q ist genau einen Zyklus lang TRUE.',
        kop: 'Flankenerkennung -|P|- bzw. P_TRIG.'
      },
      {
        id: 'fb-ftrig',
        label: 'F_TRIG',
        fbType: 'F_TRIG',
        insert: '#_instanz_(CLK := _signal_);',
        tooltip: 'Fallende Flanke (1→0): Ausgang .Q ist genau einen Zyklus lang TRUE.',
        kop: 'Flankenerkennung -|N|- bzw. N_TRIG.'
      }
    ]
  },
  {
    id: 'math',
    label: 'Rechnen & Umwandeln',
    items: [
      {
        id: 'fn-normx',
        label: 'NORM_X',
        insert: 'NORM_X(MIN := _min_, VALUE := _wert_, MAX := _max_)',
        tooltip: 'Normiert einen Wert (z. B. 0..27648) auf den Bereich 0.0 bis 1.0.',
        kop: 'Umwandlungs-Box NORM_X in KOP/FUP.'
      },
      {
        id: 'fn-scalex',
        label: 'SCALE_X',
        insert: 'SCALE_X(MIN := _min_, VALUE := _wert_, MAX := _max_)',
        tooltip: 'Skaliert einen normierten Wert (0.0..1.0) auf den Zielbereich (z. B. 0..100 %).',
        kop: 'Umwandlungs-Box SCALE_X in KOP/FUP.'
      },
      {
        id: 'fn-limit',
        label: 'LIMIT',
        insert: 'LIMIT(MN := _min_, IN := _wert_, MX := _max_)',
        tooltip: 'Begrenzt einen Wert sicher zwischen Untergrenze MN und Obergrenze MX.',
        kop: 'Mathe-Box LIMIT in KOP/FUP.'
      },
      {
        id: 'fn-min',
        label: 'MIN',
        insert: 'MIN(IN1 := _wert1_, IN2 := _wert2_)',
        tooltip: 'Liefert den kleineren von zwei Werten.',
        kop: 'Vergleichs-Box MIN in KOP/FUP.'
      },
      {
        id: 'fn-max',
        label: 'MAX',
        insert: 'MAX(IN1 := _wert1_, IN2 := _wert2_)',
        tooltip: 'Liefert den größeren von zwei Werten.',
        kop: 'Vergleichs-Box MAX in KOP/FUP.'
      },
      {
        id: 'fn-abs',
        label: 'ABS',
        insert: 'ABS(_wert_)',
        tooltip: 'Bildet den Betrag (macht negative Zahlen positiv).',
        kop: 'Mathe-Box ABS in KOP/FUP.'
      },
      {
        id: 'fn-trunc',
        label: 'TRUNC',
        insert: 'TRUNC(_komma_)',
        tooltip: 'Schneidet die Nachkommastellen ohne Runden ab (liefert DInt).',
        kop: 'Umwandlungs-Box TRUNC in KOP/FUP.'
      },
      {
        id: 'fn-int2real',
        label: 'INT_TO_REAL',
        insert: 'INT_TO_REAL(_ganzzahl_)',
        tooltip: 'Wandelt eine Ganzzahl (Int) in eine Kommazahl (Real) um.',
        kop: 'Umwandlungs-Box CONV (Int → Real).'
      },
      {
        id: 'fn-real2int',
        label: 'REAL_TO_INT',
        insert: 'REAL_TO_INT(_komma_)',
        tooltip: 'Rundet eine Kommazahl (Real) auf eine Ganzzahl (Int).',
        kop: 'Umwandlungs-Box CONV / ROUND (Real → Int).'
      },
      {
        id: 'op-mod',
        label: 'MOD (Rest)',
        insert: 'MOD _teiler_',
        tooltip: 'MOD = Modulo: liefert den Rest beim Teilen (z. B. 14 MOD 6 = 2, weil 14 : 6 = 2 Rest 2).',
        kop: 'Mathe-Box MOD in KOP/FUP.'
      }
    ]
  },
  {
    id: 'misc',
    label: 'Sonstiges',
    items: [
      {
        id: 'misc-comment',
        label: '// Kommentar',
        insert: '// _kommentar_',
        tooltip: 'Einzeiliger Kommentar – die SPS ignoriert alles dahinter.',
        kop: 'Netzwerktitel / Kommentarfeld in KOP.'
      },
      {
        id: 'misc-blockcomment',
        label: '(* Blockkommentar *)',
        insert: '(* _kommentar_ *)',
        tooltip: 'Mehrzeiliger Kommentar für längere Erklärungen.',
        kop: 'Baustein- oder Netzwerkkommentar.'
      },
      {
        id: 'misc-nf003',
        label: 'Bausteinkopf NF003',
        insert:
          '//=============================================================================\n' +
          '// Baustein: _baustein_\n' +
          '// Funktion: _funktion_\n' +
          '// Autor:    _autor_\n' +
          '//=============================================================================',
        tooltip: 'Standard-Kommentarkopf nach Siemens Programmierstyleguide (Regel NF003).',
        kop: 'Bausteinkommentar in den Bausteineigenschaften.'
      },
      {
        id: 'misc-time',
        label: 'T#-Zeit',
        insert: 'T#_zeit_',
        tooltip: 'Zeitdauer-Literal für Timer (z. B. T#2s, T#500ms, T#1m30s).',
        kop: 'Zeitkonstante am PT-Eingang eines Timers.'
      }
    ]
  }
];

/**
 * Findet alle Platzhalter der Form _wort_ im Text.
 * Ignoriert Unterstriche innerhalb von Bezeichnern wie INT_TO_REAL oder END_IF.
 * Liefert [{ start, end, name }].
 */
export function findPlaceholders(text) {
  const str = String(text || '');
  const re = /(^|[^a-zA-Z0-9_])(_([a-zA-ZäöüÄÖÜß][a-zA-Z0-9äöüÄÖÜß]*)_)(?![a-zA-Z0-9_])/g;
  const out = [];
  let m;
  while ((m = re.exec(str)) !== null) {
    const start = m.index + m[1].length;
    const end = start + m[2].length;
    out.push({ start, end, name: m[3] });
  }
  return out;
}

const INST_PREFIX_MAP = {
  TON: 'instTon',
  TOF: 'instTof',
  TP: 'instTp',
  CTU: 'instCtu',
  CTD: 'instCtd',
  CTUD: 'instCtud',
  R_TRIG: 'instRTrig',
  F_TRIG: 'instFTrig'
};

/**
 * Schlägt einen freien, styleguide-konformen Instanznamen vor (z. B. instTon1, instTon2).
 */
export function suggestInstanceName(type, vars = []) {
  const key = String(type || '').toUpperCase();
  const base =
    INST_PREFIX_MAP[key] ||
    ('inst' + String(type || 'Fb').replace(/[^a-zA-Z0-9]/g, ''));
  const used = new Set((vars || []).map((v) => String(v.name || '').toLowerCase()));
  let n = 1;
  while (used.has((base + n).toLowerCase())) {
    n++;
  }
  return base + n;
}