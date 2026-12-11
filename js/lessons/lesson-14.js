export const lesson14 = {
  id: 14,
  title: 'Vom Lernwerkstatt-Code ins TIA Portal',
  shortDesc: 'Schritt-für-Schritt-Anleitung mit Checkliste: Übertragung, PLCSIM & Factory I/O.',
  isGuide: true,
  theoryHtml: `
    <p>Du kannst jetzt eigenen SCL-Code schreiben – Zeit für den echten Einsatz im <strong>Siemens TIA Portal</strong>! Diese Lektion hat keine Programmieraufgabe, sondern führt dich Schritt für Schritt von der Lernwerkstatt bis zur laufenden Simulation mit <strong>PLCSIM</strong> und <strong>Factory I/O</strong>.</p>

    <h3>Schritt 1: Neuen SCL-Baustein im TIA Portal anlegen</h3>
    <ol>
      <li>Öffne dein Projekt im TIA Portal und klappe links deine CPU (z. B. S7-1200 oder S7-1500) unter <strong>Programmbausteine</strong> auf.</li>
      <li>Klicke auf <strong>Neuen Baustein hinzufügen</strong> → wähle <strong>FB</strong> (wenn du Static, Timer oder Zähler brauchst) oder <strong>FC</strong> (für reine Berechnungen).</li>
      <li>Vergib einen sauberen Namen nach Styleguide (z. B. <code>FB_Foerderband</code>) und wähle als Sprache <strong>SCL</strong>.</li>
    </ol>

    <h3>Schritt 2: Bausteinschnittstelle übernehmen</h3>
    <ol>
      <li>Klappe im neuen SCL-Baustein oben die <strong>Schnittstellen-Tabelle</strong> auf.</li>
      <li>Trage alle Variablen aus der Beobachtungstabelle deiner Aufgabe in die passenden Bereiche ein: <code>Input</code>, <code>Output</code>, <code>InOut</code>, <code>Static</code>, <code>Temp</code> und <code>Constant</code>.</li>
      <li>Für Timer/Zähler (z. B. <code>instNachlauf</code>) tippst du bei Datentyp einfach <code>TON_TIME</code> / <code>TOF_TIME</code> (oder <code>TON</code> / <code>TOF</code>) bzw. <code>CTU_INT</code> ein – das TIA Portal legt die Multiinstanz automatisch im Static-Bereich an.</li>
    </ol>

    <h3>Schritt 3: SCL-Code einfügen & im OB1 aufrufen</h3>
    <ol>
      <li>Kopiere deinen geprüften SCL-Code aus der Lernwerkstatt in den Programmteil unterhalb der Schnittstelle.</li>
      <li>Setze oben einen kurzen <strong>NF003-Bausteinkopf</strong> (Bausteinname, Funktion, Autor, Datum).</li>
      <li>Klicke auf <strong>Übersetzen</strong> (Strg + B) – unten im Inspektorfenster müssen <strong>0 Fehler</strong> stehen.</li>
      <li>Öffne den <strong>Main [OB1]</strong> und ziehe deinen neuen FB per Drag &amp; Drop hinein. Bestätige den vorgeschlagenen <strong>Instanz-DB</strong> (z. B. <code>instFoerderbandDB</code>) und verschalte die Ein- und Ausgänge mit deinen PLC-Variablen (z. B. <code>%I0.0</code>, <code>%Q0.0</code>).</li>
    </ol>

    <h3>Schritt 4: Testen mit PLCSIM (ohne echte Hardware)</h3>
    <ol>
      <li>Markiere die CPU im Projektnavigator und klicke oben auf <strong>Simulation starten</strong> (das Bildschirm-Symbol).</li>
      <li>Bestätige die Meldung und lade das Programm über <strong>Laden</strong> in die virtuelle CPU. Setze den Haken bei <strong>Baugruppe starten</strong> → CPU geht in <strong>RUN</strong> (grüne LED).</li>
      <li>Öffne deinen SCL-Baustein und klicke auf die <strong>Brille (Beobachten ein/aus)</strong>: Rechts neben jeder SCL-Zeile siehst du jetzt live die aktuellen Werte – genau wie in unserer Beobachtungstabelle!</li>
      <li>Schalte deine Eingänge in der PLCSIM-SIM-Tabelle um und prüfe, ob alle Ausgänge, Timer und Schrittketten sauber reagieren.</li>
    </ol>

    <h3>Schritt 5: Anbindung an Factory I/O (3D-Anlagensimulation)</h3>
    <ol>
      <li>Lade auf der Factory-I/O-Webseite das passende <strong>Template-Projekt</strong> herunter, z. B. <code>FactoryIO_Template_S7-1200_V15.zip</code> (die V15-Vorlage passt auch für TIA Portal V16–V19; für die S7-1500 gibt es eine eigene Vorlage).</li>
      <li>Öffne die Vorlage im TIA Portal und speichere sie unter einem neuen Projektnamen. Schreibe dein Programm in dieses Projekt. <strong>Wichtig: Network 1 im OB1 der Vorlage nicht löschen</strong> – sonst kann Factory I/O nicht mit PLCSIM kommunizieren.</li>
      <li>Starte die Simulation, lade das Programm (PG/PC-Schnittstelle: <strong>PN/IE</strong> und <strong>PLCSIM S7-1200/S7-1500</strong>) und setze die CPU in PLCSIM auf <strong>RUN</strong>.</li>
      <li>Öffne in Factory I/O deine Szene (z. B. <em>From A to B</em>) und gehe auf <strong>FILE → Driver Configuration</strong>. Wähle den Treiber <strong>Siemens S7-PLCSIM</strong>, stelle unter <strong>CONFIGURATION</strong> das Modell ein (z. B. <em>S7-1200 (V14-19)</em>), drücke <code>Esc</code> und klicke auf <strong>CONNECT</strong> (grünes Symbol = verbunden).</li>
      <li>Starte die Szene in Factory I/O mit <strong>RUN</strong> (Play-Symbol) – dein selbst geschriebener SCL-Code steuert jetzt die 3D-Anlage!</li>
    </ol>
  `,
  checklist: [
    { id: 'c1', text: 'Neuen FB oder FC in Sprache SCL im TIA Portal angelegt' },
    { id: 'c2', text: 'Schnittstelle (Input, Output, Static, Temp, Constant) nach Styleguide (stat/temp/inst/GROSS) eingetragen' },
    { id: 'c3', text: 'NF003-Bausteinkopf ergänzt und SCL-Code ohne Fehler übersetzt (Strg + B)' },
    { id: 'c4', text: 'Baustein im OB1 aufgerufen, Instanz-DB erzeugt und mit PLC-Variablen verschaltet' },
    { id: 'c5', text: 'Simulation mit PLCSIM gestartet, CPU auf RUN gesetzt und Code mit der Brille live beobachtet' },
    { id: 'c6', text: 'Factory-I/O-Template verwendet (Network 1 im OB1 erhalten), Treiber "Siemens S7-PLCSIM" verbunden und Anlage im RUN getestet' }
  ],
  tasks: []
};