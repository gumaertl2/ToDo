// [2026-12-10] [16:15] - DOCS-SYNC: Anleitung auf den vereinfachten Direkt-Workflow aktualisiert (Zugänge per '+ Mitglied ins Team' und Abgänge per '×' direkt im Runden-/Saisonwechsel-Fenster ohne Pflicht-Umweg über den Mitglieder-Tab).
// [2026-12-10] [15:35] - REFACTOR: Aufklappbare Admin-Anleitung für Winter-Rundenwechsel & Sommer-Saisonwechsel aus RankingOverviewModal.tsx ausgelagert (1:1 Substanz-Erhalt).
// src/features/Users/components/ranking/RankingTransitionGuide.tsx
import React from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

interface RankingTransitionGuideProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const RankingTransitionGuide: React.FC<RankingTransitionGuideProps> = ({
  isOpen,
  onToggle
}) => {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/60 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-amber-950 hover:bg-amber-100/60 transition-colors"
      >
        <span className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-amber-700 shrink-0" />
          <span>Anleitung: Rundenwechsel (Winter) &amp; Neue Saison (Sommer)</span>
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 shrink-0">
          {isOpen ? 'Einklappen' : 'Anzeigen'}
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {isOpen && (
        <div className="max-h-48 sm:max-h-60 overflow-y-auto px-3.5 pb-3.5 pt-2 border-t border-amber-200/80 bg-white text-xs text-gray-700 space-y-2.5 leading-relaxed">
          <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5">
            <strong>Empfohlener Zeitpunkt:</strong> Direkt <strong>nach dem letzten Spieltag der Vorrunde</strong> – dann kannst du alle Schritte inkl. Team-Zugängen, Komplett-Abgängen und MF-Wechsel in einem Rutsch erledigen (Schritt 3 entfällt dann).
          </p>

          <ol className="list-decimal pl-4 space-y-2">
            <li>
              <strong className="text-gray-900">Neue Rangliste einspielen &amp; aktivieren (Reiter „Importieren“):</strong>{' '}
              Ziel-Halbserie wählen (z. B. <em>Rückrunde 26/27</em>), Tabelle aus click-TT / myTischtennis kopieren, einfügen und mit gesetztem Haken <strong>„Direkt als aktuelle Rangliste aktivieren“</strong> speichern (oder per 1-Klick übernehmen und kleine Änderungen direkt über <strong>„Bearbeiten“</strong> anpassen). Damit sortiert die gesamte App sofort nach den neuen Rängen; die alte Vorrunden-Liste bleibt im Archiv erhalten.
            </li>
            <li>
              <strong className="text-gray-900">Rundenwechsel pro Mannschaft durchführen (Teams &amp; Gruppen → „Rundenwechsel“):</strong>{' '}
              Im Reiter <strong>Teams &amp; Gruppen</strong> nicht direkt die kleinen ⭐-Sterne auf der Team-Kachel ändern, sondern auf den gelben Button <strong>„Rundenwechsel (Rückrunde …)“</strong> klicken. Direkt in diesem Fenster erledigst du alles in einem Schritt: Zugänge über <strong>„+ Mitglied ins Team“</strong> aufnehmen, Komplett-Abgänge über <strong>„×“</strong> aus dem Team entfernen, die neuen <strong>⭐ Stammspieler</strong> (alle übrigen Teammitglieder ohne ⭐ sind automatisch Bank/Ersatz) und ggf. den neuen <strong>🛡️ Mannschaftsführer (MF)</strong> wählen und speichern. Alle Vorrunden-Spiele (auch noch ausstehende) werden mit dem alten Stamm eingefroren; alle Rückrunden-Spiele werden unter Erhalt sämtlicher <code className="bg-gray-100 px-1 py-0.5 rounded">DA</code>/<code className="bg-gray-100 px-1 py-0.5 rounded">WEG</code>-Meldungen, Fahrer, Betreuer und Abfahrtszeiten auf den neuen Stammkader umgestellt.
              <span className="block text-[11px] text-gray-500 mt-0.5">
                Hinweis bei noch laufender Vorrunde: Spieler ohne Admin-Recht erst nach ihrem letzten Vorrundenspiel per „×“ ganz aus dem alten Team entfernen (bis dahin einfach nur ⭐ Stamm abwählen), damit sie bis zum Rundenende Zugriff auf die nuScore-PINs des alten Teams behalten.
              </span>
            </li>
            <li>
              <strong className="text-gray-900">Optional bei Vorab-Planung – Alte Rangliste vorübergehend wieder aktivieren:</strong>{' '}
              Falls die Rückrunde schon vor Ende der Vorrunde geplant wurde und bis zum letzten Vorrundenspiel noch nach der alten Vorrunden-Rangliste sortiert werden soll (oder der MF erst später wechselt): Hier unter <strong>Ansehen</strong> die <em>Vorrunde</em> auswählen und auf <strong>„Als aktuell aktivieren“</strong> klicken. Nach dem letzten Vorrundenspiel einfach wieder auf die <em>Rückrunde</em> zurückschalten (und ggf. über 🛡️ auf der Team-Kachel oder unter <em>Team → Einstellungen → Rundenwechsel öffnen</em> den MF bzw. verbleibende Team-Abgänge anpassen).
            </li>
          </ol>

          <div className="mt-3 pt-2.5 border-t border-amber-200/80 space-y-1.5">
            <div className="font-bold text-gray-900">
              Kompletter Saisonwechsel im Sommer (z. B. 26/27 → 27/28 – alle Team-Namen behalten):
            </div>
            <p className="text-[11px] text-gray-700">
              Teams (<em>H1</em>, <em>H2</em>…), Kalender-Abos und nuScore-Einträge werden <strong>nicht</strong> neu angelegt, sondern behalten ihre Namen:
            </p>
            <ol className="list-decimal pl-4 space-y-1 text-[11px] text-gray-700">
              <li><strong>Kalender-Abos &amp; nuScore aktualisieren:</strong> Unter <em>Vereinskalender → Abos verwalten</em> beim bestehenden Abo <em>H1</em> per Stift ✏️ den neuen ICS-Link der neuen Saison hinterlegen (ersetzt die alten Spieltermine) und unter <em>Team-PINs</em> die neuen nuScore-Codes eintragen.</li>
              <li><strong>Neue Vorrunden-Rangliste einspielen:</strong> Oben unter <em>Importieren</em> z. B. <em>Vorrunde 27/28</em> einfügen &amp; aktivieren (alte Ranglisten bleiben im Archiv erhalten).</li>
              <li><strong>„Neue Saison starten“ pro Mannschaft ausführen:</strong> Unter <em>Teams &amp; Gruppen</em> pro Mannschaft auf <strong>„Neue Saison starten (Vorrunde …)“</strong> klicken, direkt dort Zugänge (<em>+ Mitglied ins Team</em>), Abgänge (<em>×</em>), neue <em>⭐ Stammspieler</em> &amp; <em>🛡️ MF</em> setzen und speichern – nach einer Sicherheitswarnung löscht die App automatisch alle alten Aufstellungen/Fahrdienste der Vorsaison aus der Datenbank.</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};
// --- END OF FILE ---