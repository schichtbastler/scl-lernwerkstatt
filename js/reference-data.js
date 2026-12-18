export const REFERENCE_ENTRIES = [
  {
    cmd: ':=  ;  #  //',
    cat: 'Grundlagen',
    desc: 'Zuweisung (:=), Zeilenende (;), lokale Bausteinschnittstellen-Variable (#) und Zeilenkommentar (//). Blockkommentare stehen zwischen (* und *).',
    kop: ':= entspricht der Spule -( )- am Ende eines Netzwerks. Jeder Kommentar entspricht dem Netzwerktitel.',
    ex: '// Ausgang schalten\n#lampe := #taster;'
  },
  {
    cmd: 'REGION ... END_REGION',
    cat: 'Grundlagen',
    desc: 'Gliedert längeren Code in auf- und zuklappbare Abschnitte (TIA Portal), ändert nichts am Ablauf, verschachtelbar, END_REGION ohne Semikolon.',
    kop: 'Entspricht den Netzwerken mit Netzwerktitel in KOP/FUP.',
    ex: 'REGION Motorsteuerung Band 1\n  #statMotor := (#start OR #statMotor) AND #stopp;\n  REGION Ausgänge\n    #motor := #statMotor;\n  END_REGION\nEND_REGION'
  },
  {
    cmd: 'Globale PLC-Variablen ("Name")',
    cat: 'Grundlagen',
    desc: 'Globale Ein-, Ausgänge oder Merker aus der PLC-Variablentabelle stehen in doppelten Anführungszeichen (ohne #). Im TIA Portal sollte man sie meist nur im OB1 direkt verwenden und an FBs/FCs übergeben.',
    kop: 'Genau wie globale Operanden "Sensor_End" (%I0.0) oder "Motor_Band" (%Q0.0) an Kontakten und Spulen.',
    ex: '"Motor_Band" := #freigabe AND NOT "Sensor_End";'
  },
  {
    cmd: 'Datentypen: Bool, Int, DInt, Real, Time',
    cat: 'Grundlagen',
    desc: 'Bool (TRUE/FALSE – wie im TIA Portal gehen auch 1/0), Int (Ganzzahl -32768..32767), DInt (große Ganzzahl), Real (Kommazahl mit Punkt, z. B. 2.5), Time (Zeitdauer in ms).',
    kop: 'Genau dieselben Datentypen wie in der Schnittstelle eines KOP- oder FUP-Bausteins.',
    ex: '#statEin := TRUE;\n#tempStueck := 12;\n#tempGewicht := 2.5;'
  },
  {
    cmd: 'Zeit-Literale: T#...',
    cat: 'Grundlagen',
    desc: 'Zeitangaben beginnen immer mit T#. Unterstützte Einheiten: ms (Millisekunden), s (Sekunden), m (Minuten), h (Stunden), d (Tage) – auch kombiniert.',
    kop: 'Identisch zur Zeitangabe am PT-Eingang von KOP-Timern.',
    ex: '#instTimer(IN := #ein, PT := T#2s);\n#instKurz(IN := #ein, PT := T#500ms);\n#instLang(IN := #ein, PT := T#1m30s);'
  },
  {
    cmd: 'INT_TO_REAL / REAL_TO_INT',
    cat: 'Grundlagen',
    desc: 'Wandelt eine ganze Zahl (Int) in eine Kommazahl (Real) um oder rundet eine Kommazahl zurück auf eine ganze Zahl.',
    kop: 'Entspricht dem Baustein CONVERT (CONV) in KOP/FUP.',
    ex: '#ergebnisReal := INT_TO_REAL(#anzahl) / 2.0;\n#gerundet := REAL_TO_INT(#ergebnisReal);'
  },
  {
    cmd: 'AND / OR / NOT / XOR',
    cat: 'Logik',
    desc: 'Logische Verknüpfungen für Bool-Werte. Achtung: AND bindet stärker als OR – bei gemischten Ausdrücken immer Klammern setzen!',
    kop: 'AND = Reihenschaltung, OR = Parallelschaltung, NOT = Öffner -|/|- , XOR = Entweder-Oder.',
    ex: '// Selbsthaltung mit Öffner-Stopp\n#statMotor := (#start OR #statMotor) AND #stopp;\n#stoerLampe := #stoerung1 XOR #stoerung2;'
  },
  {
    cmd: 'Vergleiche: =  <>  <  >  <=  >=',
    cat: 'Logik',
    desc: 'Vergleicht zwei Zahlen oder Zeiten und liefert TRUE oder FALSE. Wichtig: Ein einzelnes = vergleicht nur, weist aber niemals zu!',
    kop: 'Entspricht den Vergleicherkontakten ==, <>, <, >, <=, >= in KOP.',
    ex: '#alarmVoll := #fuellstand >= #MAX_STAND;\n#nichtNull := #anzahl <> 0;'
  },
  {
    cmd: 'Rechnen: +  -  *  /  MOD',
    cat: 'Rechnen',
    desc: 'Grundrechenarten und MOD = Modulo: der Rest beim Teilen von Ganzzahlen (14 MOD 6 = 2, weil 14 : 6 = 2 Rest 2). Typisch: #zaehler MOD 3 = 0 → jedes 3. Teil. Falle: Int / Int schneidet Nachkommastellen ab (7 / 2 = 3).',
    kop: 'Entspricht den Mathe-Boxen ADD, SUB, MUL, DIV und MOD in KOP/FUP.',
    ex: '#volleKisten := #teile / #PRO_KISTE;\n#restTeile := #teile MOD #PRO_KISTE;'
  },
  {
    cmd: 'NORM_X & SCALE_X (Analogwerte skalieren)',
    cat: 'Rechnen',
    desc: 'NORM_X normiert einen Wert (z. B. 0..27648 vom Analogeingang) auf 0.0..1.0. SCALE_X skaliert diesen 0.0..1.0-Wert auf die gewünschte physikalische Einheit (z. B. 0.0..100.0 %).',
    kop: 'Identisch zu den beiden Umwandlungs-Boxen NORM_X und SCALE_X hintereinander in KOP/FUP.',
    ex: '#tempNorm := NORM_X(MIN := 0, VALUE := #rohWert, MAX := 27648);\n#prozent := SCALE_X(MIN := 0.0, VALUE := #tempNorm, MAX := 100.0);'
  },
  {
    cmd: 'LIMIT / MIN / MAX',
    cat: 'Rechnen',
    desc: 'LIMIT(MN, IN, MX) begrenzt einen Wert sicher zwischen Untergrenze MN und Obergrenze MX. MIN(IN1, IN2) liefert den kleineren, MAX(IN1, IN2) den größeren Wert.',
    kop: 'Entspricht den KOP/FUP-Bausteinen LIMIT, MIN und MAX.',
    ex: '#sollBegrenzt := LIMIT(MN := 0, IN := #sollwert, MX := 100);\n#kleinster := MIN(IN1 := #temp1, IN2 := #temp2);\n#groesster := MAX(IN1 := #temp1, IN2 := #temp2);'
  },
  {
    cmd: 'ABS & TRUNC',
    cat: 'Rechnen',
    desc: 'ABS(wert) bildet den Betrag (macht negative Zahlen positiv). TRUNC(kommazahl) schneidet die Nachkommastellen ohne Runden ab (z. B. TRUNC(9.9) = 9).',
    kop: 'Entspricht den Bausteinen ABS und TRUNC in KOP/FUP.',
    ex: '#abweichung := ABS(#soll - #ist);\n#ganzeStunden := TRUNC(#stundenReal);'
  },
  {
    cmd: 'IF / ELSIF / ELSE / END_IF',
    cat: 'Steuerung',
    desc: 'Führt Code nur aus, wenn eine Bedingung TRUE ist. Wichtig: Ohne ELSE behalten Static-Variablen ihren letzten Wert (wie Setzen/Rücksetzen).',
    kop: 'Wie bedingtes Setzen -(S)- und Rücksetzen -(R)- oder Sprünge in KOP.',
    ex: 'IF #stopp THEN\n  #statMotor := FALSE;\nELSIF #start THEN\n  #statMotor := TRUE;\nEND_IF;'
  },
  {
    cmd: 'CASE ... OF ... ELSE ... END_CASE',
    cat: 'Steuerung',
    desc: 'Mehrfachauswahl für ganze Zahlen (Int/DInt). Unterstützt Einzelwerte (1:), Listen (3, 4:) und Bereiche (10..19:). Immer mit ELSE absichern!',
    kop: 'Ideal für Betriebsarten und Schrittketten – das SCL-Gegenstück zu S7-Graph.',
    ex: 'CASE #statSchritt OF\n  0: #tempMotor := FALSE;\n  10, 20: #tempMotor := TRUE;\n  30..39: #tempLampe := TRUE;\nELSE\n  #statSchritt := 0;\nEND_CASE;'
  },
  {
    cmd: 'TON / TOF / TP (Timer)',
    cat: 'Bausteine',
    desc: 'TON = Einschaltverzögerung, TOF = Ausschaltverzögerung (Nachlauf), TP = Impuls. Als Static-Instanz (inst...) anlegen und immer bedingungslos aufrufen!',
    kop: 'Identisch zu den IEC-Timern TON, TOF, TP in KOP – Ausgänge liest man per .Q und .ET.',
    ex: '#instNachlauf(IN := #statFreigabe, PT := T#2s);\n#foerderband := #instNachlauf.Q;\n#laufzeit := #instNachlauf.ET;'
  },
  {
    cmd: 'CTU / CTD / CTUD (Zähler)',
    cat: 'Bausteine',
    desc: 'CTU zählt hoch (CU, R, PV → .Q, .CV). CTD zählt herunter (CD, LD, PV → .Q, .CV). CTUD kombiniert beides: CU hoch, CD runter, R nullt, LD lädt PV → Ausgänge .QU (CV >= PV), .QD (CV <= 0) und .CV.',
    kop: 'Identisch zu den IEC-Zählern CTU, CTD und CTUD in KOP/FUP.',
    ex: '#instParkhaus(CU := #einfahrt, CD := #ausfahrt, R := #reset, LD := FALSE, PV := #MAX_PLAETZE);\n#belegt := #instParkhaus.CV;\n#voll := #instParkhaus.QU;\n#leer := #instParkhaus.QD;'
  },
  {
    cmd: 'R_TRIG / F_TRIG (Flanken)',
    cat: 'Bausteine',
    desc: 'R_TRIG erkennt den Wechsel 0→1 (steigende Flanke), F_TRIG den Wechsel 1→0 (fallende Flanke). Ausgang .Q ist genau einen SPS-Zyklus lang TRUE.',
    kop: 'Entspricht den Flankenkontakten -|P|- und -|N|- bzw. P_TRIG/N_TRIG in KOP.',
    ex: '#instFlanke(CLK := #taster);\nIF #instFlanke.Q THEN\n  #statLicht := NOT #statLicht;\nEND_IF;'
  },
  {
    cmd: 'Eigene FCs & FBs (:= und =>, Instanz-DB)',
    cat: 'Bausteine',
    desc: 'FCs sind zustandslos und werden direkt über ihren Namen aufgerufen. FBs haben einen Speicher (Static) und werden als Multiinstanz (#inst...) oder Einzelinstanz-DB ("inst...DB") aufgerufen. Eingänge/InOut mit :=, Ausgänge mit =>.',
    kop: 'Entspricht dem Baustein-Aufruf (Box) im KOP-Netzwerk mit links Eingängen und rechts Ausgängen.',
    ex: '"FC_Umrechnen"(wertMm := #laengeMm, wertCm => #laengeCm);\n#instMotor1(start := #start, stopp := #stopp, motor => #motor);'
  },
  {
    cmd: 'InOut & Bausteinkopf (Styleguide NF003)',
    cat: 'Bausteine',
    desc: 'InOut-Variablen werden an einen FC/FB übergeben, dort verändert und danach zurückgeschrieben. Regel NF003 empfiehlt am Bausteinkopf einen kurzen Kommentar mit Name, Funktion und Autor.',
    kop: 'Wie ein Durchgangsparameter (InOut) links an einer KOP-Box.',
    ex: '//===========================================\n// Baustein: FC_ZaehlImpuls (NF003)\n//===========================================\n"FC_ZaehlImpuls"(freigabe := #takt, zaehler := #statStand);'
  },
  {
    cmd: 'FOR ... TO ... BY ... DO ... END_FOR',
    cat: 'Schleifen & Daten',
    desc: 'Zählschleife mit fester Anzahl Durchläufe. BY gibt optional die Schrittweite an (Standard: 1, auch negativ wie BY -1 möglich).',
    kop: 'In KOP kaum sinnvoll darstellbar – eine der größten Stärken von SCL.',
    ex: '#tempSumme := 0;\nFOR #tempI := 0 TO 3 BY 1 DO\n  #tempSumme := #tempSumme + #statWerte[#tempI];\nEND_FOR;'
  },
  {
    cmd: 'WHILE / REPEAT ... UNTIL / EXIT',
    cat: 'Schleifen & Daten',
    desc: 'WHILE prüft die Bedingung vor jedem Durchlauf, REPEAT ... UNTIL am Ende. EXIT bricht eine Schleife sofort ab. Achtung: Abbruchbedingung sicherstellen (sonst CPU-STOP)!',
    kop: 'Kein direktes KOP-Gegenstück. Niemals zum Warten auf externe Sensoren verwenden!',
    ex: 'WHILE #tempI < 10 DO\n  IF #statWerte[#tempI] = 0 THEN\n    EXIT;\n  END_IF;\n  #tempI := #tempI + 1;\nEND_WHILE;'
  },
  {
    cmd: 'Arrays: Array[0..3] of Int',
    cat: 'Schleifen & Daten',
    desc: 'Speichert mehrere Werte desselben Datentyps unter einem Namen. Zugriff per eckiger Klammer [Index], auch mit einer Variable als Index.',
    kop: 'Genau wie Arrays in Datenbausteinen (DB) oder FB-Statics im TIA Portal.',
    ex: '#statMesswerte[0] := 15;\n#aktuell := #statMesswerte[#tempIndex];'
  },
  {
    cmd: 'PLC-Datentyp (Struktur): "typMotor"',
    cat: 'Schleifen & Daten',
    desc: 'Bündelt zusammengehörige Werte unter einem eigenen Typ (Karteikarte mit Feldern). Zugriff auf ein Feld mit Punkt. Gleiche Typen lassen sich mit einer Zuweisung komplett kopieren. Auch als Array möglich: Array[0..2] of "typMotor".',
    kop: 'Im TIA Portal unter „PLC-Datentypen“ anlegen. In KOP/FUP greifst du genauso mit #statMotor.laeuft auf ein Feld zu.',
    ex: '#statMotor.laeuft := #freigabe;\n#statMotoren[#tempIndex].laeuft := #statMotor.laeuft;\n#statMotorB := #statMotor;',
    // Nur für den automatischen Übersetzungstest des Beispiels
    udts: { typMotor: [{ name: 'laeuft', type: 'Bool' }, { name: 'drehzahl', type: 'Int' }] },
    vars: [
      { section: 'Static', name: 'statMotor', type: '"typMotor"' },
      { section: 'Static', name: 'statMotorB', type: '"typMotor"' },
      { section: 'Static', name: 'statMotoren', type: 'Array[0..2] of "typMotor"' }
    ]
  }
];