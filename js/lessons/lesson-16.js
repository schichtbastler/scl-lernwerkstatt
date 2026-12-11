export const lesson16 = {
  id: 16,
  title: 'Factory I/O Projekt: From A to B & Sortieranlage',
  shortDesc: 'Praxisnahe Szenen-Steuerung in SCL – direkt exportierbar für TIA Portal & Factory I/O.',
  theoryHtml: `
    <p>In dieser Lektion programmierst du echte <strong>Factory I/O</strong>-Szenen nach! Die Variablennamen sind direkt an die Sensoren und Aktoren der Szenen angelehnt (in camelCase nach Siemens-Styleguide):</p>
    <ul>
      <li><strong>Szene 1 – „From A to B“:</strong> Ein Förderband (<code>conveyor</code>) transportiert eine Kiste bis zum Endsensor (<code>sensor</code>, Diffuse Sensor).</li>
      <li><strong>Szene 2 – „Sorting by Height (Basic)“:</strong> Ein Zulaufband (<code>conveyorEntry</code>) fördert Kisten durch zwei Höhensensoren (<code>lowSensor</code>, <code>highSensor</code>) zum Querförderer (<code>transferLeft</code> / <code>transferRight</code>, Rückmeldung <code>loaded</code>) und zählt beide Ausgänge (<code>atLeftExit</code> / <code>atRightExit</code>).</li>
    </ul>
    <div class="msg-box msg-ok" style="margin-top:10px;">
      <strong>So baust du deine Lösung danach in TIA + Factory I/O nach:</strong><br>
      1. Klicke auf <strong>„Als SCL-Quelle exportieren“</strong> und importiere die <code>.scl</code>-Datei im TIA Portal unter <em>Externe Quellen</em>.<br>
      2. Rufe den generierten FB im <strong>OB1</strong> (neben dem Factory-I/O-Template-Baustein) auf.<br>
      3. Verschalte die Eingänge/Ausgänge im OB1 mit den Factory-I/O-Adressen (z. B. <code>%I0.0</code> = Sensor, <code>%Q0.0</code> = Conveyor), starte <strong>PLCSIM</strong> und verbinde <strong>Factory I/O</strong> über <em>FILE → Driver Configuration</em>: Treiber <em>Siemens S7-PLCSIM</em> wählen und auf <strong>CONNECT</strong> klicken.
    </div>
  `,
  tasks: [
    {
      id: '16-1',
      level: 'Aufgabe 1 (Szene „From A to B“ – Band bis Endsensor)',
      prompt: 'Programmiere die Szene „From A to B“: Ein Druck auf #start schaltet #statRun (Selbsthaltung) ein, sodass #conveyor läuft. Sobald die Kiste am Bandende den #sensor auslöst (TRUE) oder #stop (Öffner: normal TRUE) gedrückt wird, stoppt #conveyor sofort.',
      vars: [
        { section: 'Input', name: 'start', type: 'Bool', ui: 'button' },
        { section: 'Input', name: 'stop', type: 'Bool', startValue: true, ui: 'button-nc' },
        { section: 'Input', name: 'sensor', type: 'Bool', ui: 'sensor' },
        { section: 'Static', name: 'statRun', type: 'Bool' },
        { section: 'Output', name: 'conveyor', type: 'Bool', ui: 'conveyor' }
      ],
      starterCode: `// Szene "From A to B": Selbsthaltung mit Stopp am Endsensor (#sensor)\n`,
      hint1: 'Schreibe eine Selbsthaltung für #statRun mit (#start OR #statRun) AND #stop AND NOT #sensor.',
      hint2: '#statRun := (#start OR #statRun) AND #stop AND NOT #sensor;\n#conveyor := #statRun;',
      solution: `// Szene "From A to B": Band startet auf Tastendruck und stoppt am Endsensor oder bei Stopp\n#statRun := (#start OR #statRun) AND #stop AND NOT #sensor;\n#conveyor := #statRun;`,
      praise: 'Perfekt! Exportiere diesen Baustein als .scl, verschalte in OB1 "Sensor" (%I0.0) und "Conveyor" (%Q0.0) – schon läuft deine erste Factory-I/O-Szene!',
      tests: [
        {
          desc: 'Start → Band läuft selbsthaltend, Kiste am Endsensor → Band stoppt',
          steps: [
            { inputs: { start: true, stop: true, sensor: false }, cycles: 1, expect: { conveyor: true } },
            { inputs: { start: false, stop: true, sensor: false }, cycles: 1, expect: { conveyor: true } },
            { inputs: { start: false, stop: true, sensor: true }, cycles: 1, expect: { conveyor: false } },
            { inputs: { start: false, stop: true, sensor: false }, cycles: 1, expect: { conveyor: false } }
          ]
        },
        {
          desc: 'Stopp-Öffner gedrückt → Band stoppt',
          steps: [
            { inputs: { start: true, stop: true, sensor: false }, cycles: 1, expect: { conveyor: true } },
            { inputs: { start: false, stop: false, sensor: false }, cycles: 1, expect: { conveyor: false } }
          ]
        }
      ]
    },
    {
      id: '16-2',
      level: 'Aufgabe 2 (Szene „Sorting by Height“ – Sortier-Schrittkette)',
      prompt: 'Programmiere die Sortierung mit CASE #statStep: In Schritt 0 läuft #tempConveyorEntry. Sind #lowSensor UND #highSensor aktiv (hohe Kiste) → Schritt 10. Ist nur #lowSensor aktiv (NOT #highSensor, niedrige Kiste) → Schritt 20. In Schritt 10 läuft #tempTransferLeft, in Schritt 20 #tempTransferRight – jeweils bis #loaded TRUE wird, dann zurück nach Schritt 0.',
      vars: [
        { section: 'Input', name: 'lowSensor', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'highSensor', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'loaded', type: 'Bool', ui: 'sensor' },
        { section: 'Static', name: 'statStep', type: 'Int' },
        { section: 'Temp', name: 'tempConveyorEntry', type: 'Bool' },
        { section: 'Temp', name: 'tempTransferLeft', type: 'Bool' },
        { section: 'Temp', name: 'tempTransferRight', type: 'Bool' },
        { section: 'Output', name: 'conveyorEntry', type: 'Bool', ui: 'conveyor' },
        { section: 'Output', name: 'transferLeft', type: 'Bool', ui: 'lamp-green' },
        { section: 'Output', name: 'transferRight', type: 'Bool', ui: 'lamp-amber' }
      ],
      starterCode: `CASE #statStep OF\n  0: // Zulaufband fördert Kiste zu den Höhensensoren\n    #tempConveyorEntry := TRUE;\n    IF #lowSensor AND #highSensor THEN\n      #statStep := 10;\n    ELSIF #lowSensor AND NOT #highSensor THEN\n      #statStep := 20;\n    END_IF;\n  // Ergänze Schritt 10 (links) und Schritt 20 (rechts) bis #loaded:\n\nELSE\n  #statStep := 0;\nEND_CASE;\n#conveyorEntry := #tempConveyorEntry;\n#transferLeft := #tempTransferLeft;\n#transferRight := #tempTransferRight;`,
      hint1: 'In Schritt 10 setzt du #tempTransferLeft := TRUE; und bei IF #loaded THEN #statStep := 0; END_IF;. In Schritt 20 dasselbe mit #tempTransferRight.',
      hint2: '10:\n  #tempTransferLeft := TRUE;\n  IF #loaded THEN\n    #statStep := 0;\n  END_IF;\n20:\n  #tempTransferRight := TRUE;\n  IF #loaded THEN\n    #statStep := 0;\n  END_IF;',
      solution: `REGION Schrittkette Sortierung\n  CASE #statStep OF\n    0: // Zulaufband läuft und misst die Kastenhöhe\n      #tempConveyorEntry := TRUE;\n      IF #lowSensor AND #highSensor THEN\n        #statStep := 10;\n      ELSIF #lowSensor AND NOT #highSensor THEN\n        #statStep := 20;\n      END_IF;\n    10: // Hohe Kiste nach links ausschleusen\n      #tempTransferLeft := TRUE;\n      IF #loaded THEN\n        #statStep := 0;\n      END_IF;\n    20: // Niedrige Kiste nach rechts ausschleusen\n      #tempTransferRight := TRUE;\n      IF #loaded THEN\n        #statStep := 0;\n      END_IF;\n  ELSE\n    #statStep := 0;\n  END_CASE;\nEND_REGION\n\nREGION Ausgänge zuweisen\n  #conveyorEntry := #tempConveyorEntry;\n  #transferLeft := #tempTransferLeft;\n  #transferRight := #tempTransferRight;\nEND_REGION`,
      praise: 'Stark! Genau diese Schrittkette trennt hohe und niedrige Kisten in Factory I/O zuverlässig auf die beiden Auslaufbänder.',
      tests: [
        {
          desc: 'Hohe Kiste (low + high) → Transfer Left → Loaded → zurück zu Entry',
          steps: [
            { inputs: { lowSensor: false, highSensor: false, loaded: false }, cycles: 1, expect: { conveyorEntry: true, transferLeft: false, transferRight: false } },
            { inputs: { lowSensor: true, highSensor: true, loaded: false }, cycles: 2, expect: { conveyorEntry: false, transferLeft: true, transferRight: false } },
            { inputs: { lowSensor: false, highSensor: false, loaded: true }, cycles: 2, expect: { conveyorEntry: true, transferLeft: false, transferRight: false } }
          ]
        },
        {
          desc: 'Niedrige Kiste (nur low) → Transfer Right → Loaded → zurück zu Entry',
          steps: [
            { inputs: { lowSensor: true, highSensor: false, loaded: false }, cycles: 2, expect: { conveyorEntry: false, transferLeft: false, transferRight: true } },
            { inputs: { lowSensor: false, highSensor: false, loaded: true }, cycles: 2, expect: { conveyorEntry: true, transferLeft: false, transferRight: false } }
          ]
        }
      ]
    },
    {
      id: '16-3',
      level: 'Aufgabe 3 (Sortieranlage – Auslauf-Zählung links & rechts)',
      prompt: 'Zähle die sortierten Kisten an den Auslauf-Sensoren #atLeftExit (#instCountLeft) und #atRightExit (#instCountRight) jeweils bis #MAX_BOXES (5). Mit #reset werden beide Zähler genullt. Gib #countLeft, #countRight, die Gesamtzahl #totalCount sowie #fullLamp (leuchtet, sobald eine Seite voll ist) aus.',
      vars: [
        { section: 'Input', name: 'atLeftExit', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'atRightExit', type: 'Bool', ui: 'sensor' },
        { section: 'Input', name: 'reset', type: 'Bool', ui: 'button' },
        { section: 'Constant', name: 'MAX_BOXES', type: 'Int', startValue: 5 },
        { section: 'Static', name: 'instCountLeft', type: 'CTU' },
        { section: 'Static', name: 'instCountRight', type: 'CTU' },
        { section: 'Output', name: 'countLeft', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'countRight', type: 'Int', ui: 'counter' },
        { section: 'Output', name: 'totalCount', type: 'Int', ui: 'display' },
        { section: 'Output', name: 'fullLamp', type: 'Bool', ui: 'lamp-red' }
      ],
      starterCode: ``,
      hint1: 'Rufe beide CTU-Zähler bedingungslos mit PV := #MAX_BOXES auf und addiere .CV für #totalCount.',
      hint2: '#instCountLeft(CU := #atLeftExit, R := #reset, PV := #MAX_BOXES);\n#instCountRight(CU := #atRightExit, R := #reset, PV := #MAX_BOXES);\n#countLeft := #instCountLeft.CV;\n#countRight := #instCountRight.CV;\n#totalCount := #instCountLeft.CV + #instCountRight.CV;\n#fullLamp := #instCountLeft.Q OR #instCountRight.Q;',
      solution: `// Zähler für linke und rechte Ausschleusung bedingungslos aufrufen\n#instCountLeft(CU := #atLeftExit, R := #reset, PV := #MAX_BOXES);\n#instCountRight(CU := #atRightExit, R := #reset, PV := #MAX_BOXES);\n\n// Zählwerte, Gesamtsumme und Voll-Melder ausgeben\n#countLeft := #instCountLeft.CV;\n#countRight := #instCountRight.CV;\n#totalCount := #instCountLeft.CV + #instCountRight.CV;\n#fullLamp := #instCountLeft.Q OR #instCountRight.Q;`,
      praise: 'Hervorragend! Du kannst deine Bausteine jetzt direkt als .scl ins TIA Portal und Factory I/O übernehmen. Weiter geht es mit der Kombi-Aufgabe 16.4 und danach mit den Praxisprojekten in Lektion 17!',
      tests: [
        {
          desc: '2 Kisten links + 1 Kiste rechts → totalCount = 3, bei 5 links → fullLamp = TRUE, Reset → 0',
          steps: [
            { inputs: { atLeftExit: true, atRightExit: false, reset: false }, cycles: 1, expect: { countLeft: 1, totalCount: 1, fullLamp: false } },
            { inputs: { atLeftExit: false, atRightExit: true, reset: false }, cycles: 1, expect: { countLeft: 1, countRight: 1, totalCount: 2 } },
            { inputs: { atLeftExit: true, atRightExit: false, reset: false }, cycles: 1, expect: { countLeft: 2, totalCount: 3 } },
            { inputs: { atLeftExit: false, atRightExit: false, reset: false }, cycles: 1, expect: {} },
            { inputs: { atLeftExit: true, atRightExit: false, reset: false }, cycles: 1, expect: { countLeft: 3 } },
            { inputs: { atLeftExit: false, atRightExit: false, reset: false }, cycles: 1, expect: {} },
            { inputs: { atLeftExit: true, atRightExit: false, reset: false }, cycles: 1, expect: { countLeft: 4 } },
            { inputs: { atLeftExit: false, atRightExit: false, reset: false }, cycles: 1, expect: {} },
            { inputs: { atLeftExit: true, atRightExit: false, reset: false }, cycles: 1, expect: { countLeft: 5, totalCount: 6, fullLamp: true } },
            { inputs: { atLeftExit: false, atRightExit: false, reset: true }, cycles: 1, expect: { countLeft: 0, countRight: 0, totalCount: 0, fullLamp: false } }
          ]
        }
      ]
    }
  ]
};