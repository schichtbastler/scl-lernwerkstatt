/**
 * Google Formular „Fehler und Verbesserungsmelder SCL Lernwerkstatt“
 *
 * url:    Adresse des Formulars (…/viewform)
 * fields: interne Feldnummern (entry.123456789) aus „Vorausgefüllten Link abrufen“.
 *         Solange ein Feld leer ist, öffnet die App das Formular ohne Vorausfüllung
 *         und kopiert die Beschreibung in die Zwischenablage.
 * Die Antworttexte unter options müssen EXAKT den Auswahlmöglichkeiten im Formular entsprechen.
 */
export const FEEDBACK_FORM = {
  url: 'https://docs.google.com/forms/d/e/1FAIpQLSec911Dh_PJiG0VyxGjfZqwyFLk5Bj0QzCT_bgncWcd71um0g/viewform',
  fields: {
    art: '',          // „Art des Anliegens“ (Dropdown)
    bereich: '',      // „Betroffener Bereich“ (Dropdown)
    kurz: '',         // „Kurze Beschreibung des Anliegens“
    details: '',      // „Detaillierte Beschreibung“
    datum: ''         // „Datum der Beobachtung“
  },
  options: {
    art: ['Fehler melden', 'Verbesserungsvorschlag', 'Sonstiges'],
    bereich: ['Übung', 'Allgemein']
  }
};
