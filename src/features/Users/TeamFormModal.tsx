// [2026-12-09] [15:52] - UX-FIX: Korrektur-Button "Rundenwechsel öffnen" orientiert sich strikt an der als "Aktuell" aktivierten Rangliste ('getActiveRankingPeriod' > 'LEGACY_INITIAL_PERIOD').
// [2026-12-09] [13:11] - UX-FEATURE: Typ-Umschalter "Mannschaft (Spielbetrieb)" vs. "Gruppe / Verteiler" ('isGroupOnly') ergänzt; blendet bei reinen Verteiler-Gruppen alle Spielbetriebs-Felder aus.
// [2026-12-09] [12:10] - UX-FIX: Korrektur-Button "Rundenwechsel öffnen" in den Team-Einstellungen nur noch anzeigen, wenn bereits ein Rundenwechsel erfolgt ist oder mindestens zwei Halbserien-Ranglisten existieren.
// [2026-12-09] [11:51] - UX-IMPROVEMENT: Dezenten Admin-Zugriff auf den Rundenwechsel-Assistenten innerhalb der Team-Einstellungen ergänzt (für eventuelle Nachkorrekturen, nachdem der Kachel-Button nach Vollzug ausgeblendet wurde).
// [2026-11-25] - FEATURE: Optionale Auswahl 'rankingCategory' (Erwachsene vs. Jugend) für die Sortierung von Aufstellungen & Erinnerungen ergänzt.
// [2026-10-12] - FEATURE: Feld 'homeArenaAddress' (Heimhalle / Startort) in der Logistik-Sektion hinzugefügt.
// [2026-10-09] - FEATURE: Logistik-Konfiguration (requiresBetreuer, requiresFahrer) für Teams hinzugefügt.
// [2026-10-08] - SEC-FIX: Rechteprüfung für 'Name ändern' robuster gemacht. Nutzt nun auch roleProfiles aus dem Store und erlaubt Umbenennung bei Neuanlage.
// [2026-10-08] - SEC-FEATURE: Feld "Name" im TeamFormModal für Mannschaftsführer gesperrt (Role-Based Access). Nur Admins dürfen umbenennen.
// [2026-09-30] - UX-FIX: Standard-Vorschlagstext für 'lineupLockMessage' auf den exakten, ausführlichen Best-Practice-Satz des Vereins aktualisiert.
// [2026-09-30] - FEATURE: 'lineupFreezeLeadDays' und 'lineupLockMessage' Konfigurationsfelder für Captains integriert.
// [2026-05-15] - FEATURE: Option B - TeamFormModal (Eingabefenster für die Team-Verwaltung)
// src/features/Users/TeamFormModal.tsx
import React, { useState, useEffect } from 'react';
import { X, Save, Lock, MessageCircle, Truck, MapPin, RefreshCw } from 'lucide-react';
import { useClubStore } from '../../store/useClubStore';
import type { Team } from '../../core/types/models';
import { TeamRoundTransitionModal } from './components/TeamRoundTransitionModal';
import { LEGACY_INITIAL_PERIOD, comparePeriodKeys, getActiveRankingPeriod, inferTeamRankingCategory } from './utils/rankingUtils';

interface TeamFormModalProps {
  onClose: () => void;
  existingTeam?: Team;
}

export const TeamFormModal: React.FC<TeamFormModalProps> = ({ onClose, existingTeam }) => {
  const { addTeam, updateTeam, user, roleProfiles, calendarSubscriptions, helpers } = useClubStore();
  
  // Saubere Rechteprüfung: Direktes User-Recht ODER Profil-Recht aus der RBAC-Matrix ODER Fallback auf Rollen-Namen
  const userProfile = roleProfiles?.find(p => p.id === user?.roleProfileId);
  const hasMitgliederRecht = 
    user?.permissions?.manageMitglieder === true || 
    userProfile?.permissions?.manageMitglieder === true ||
    user?.rolle?.toUpperCase() === 'ADMIN' || 
    user?.rolle?.toUpperCase() === 'VORSTAND';

  // Logik: Name darf bearbeitet werden, wenn es ein neues Team ist ODER der Nutzer die Rechte hat
  const isNewTeam = !existingTeam;
  const canEditName = isNewTeam || hasMitgliederRecht;

  const [name, setName] = useState('');
  
  // Konfigurations-Felder für den Auto-Freeze inkl. Best-Practice Standardwert
  const [freezeDays, setFreezeDays] = useState<number>(7);
  const [lockMessage, setLockMessage] = useState("🔒 Du bist für dieses Spiel fest aufgestellt und die Planung ist bereits versiegelt! Bei kurzfristigen Ausfällen kontaktiere bitte sofort deinen Mannschaftsführer und sag ihm wer für Dich spielt. Tipp: Schau hier in der Matrix nach, wer an dem Tag 'grün' (verfügbar) ist und kläre es ab!");

  // Logistik-Konfiguration
  const [requiresBetreuer, setRequiresBetreuer] = useState(false);
  const [requiresFahrer, setRequiresFahrer] = useState(false);
  const [homeArenaAddress, setHomeArenaAddress] = useState('');
  const [rankingCategory, setRankingCategory] = useState<'' | 'ADULT' | 'YOUTH'>('');
  const [isGroupOnly, setIsGroupOnly] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isTransitionModalOpen, setIsTransitionModalOpen] = useState(false);

  const hasLinkedMatchSub = !!(
    existingTeam?.id &&
    calendarSubscriptions.some(sub => sub.reminderRecipientTeamIds?.includes(existingTeam.id))
  );

  const activeCategoryPeriod = existingTeam
    ? getActiveRankingPeriod(helpers, inferTeamRankingCategory(existingTeam))
    : undefined;

  const canShowRoundTransitionRedo = !!(
    existingTeam &&
    !isGroupOnly &&
    hasMitgliederRecht &&
    hasLinkedMatchSub &&
    activeCategoryPeriod &&
    comparePeriodKeys(activeCategoryPeriod, LEGACY_INITIAL_PERIOD) > 0 &&
    existingTeam.appliedRankingPeriod === activeCategoryPeriod
  );

  // Wenn wir ein bestehendes Team bearbeiten, füllen wir die Felder aus
  useEffect(() => {
    if (existingTeam) {
      setName(existingTeam.name);
      if (existingTeam.lineupFreezeLeadDays !== undefined) setFreezeDays(existingTeam.lineupFreezeLeadDays);
      if (existingTeam.lineupLockMessage !== undefined) setLockMessage(existingTeam.lineupLockMessage);
      
      // Logistik übernehmen
      setRequiresBetreuer(existingTeam.requiresBetreuer || false);
      setRequiresFahrer(existingTeam.requiresFahrer || false);
      setHomeArenaAddress(existingTeam.homeArenaAddress || '');
      setRankingCategory(existingTeam.rankingCategory || '');
      setIsGroupOnly(Boolean(existingTeam.isGroupOnly));
    }
  }, [existingTeam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Bitte gib einen Namen für das Team ein.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    let result;
    const categoryPayload = rankingCategory === 'ADULT' || rankingCategory === 'YOUTH' ? rankingCategory : undefined;
    if (existingTeam && existingTeam.id) {
      // Update
      result = await updateTeam({ 
        ...existingTeam, 
        name: name.trim(),
        isGroupOnly,
        lineupFreezeLeadDays: freezeDays,
        lineupLockMessage: lockMessage.trim(),
        requiresBetreuer: isGroupOnly ? false : requiresBetreuer,
        requiresFahrer: isGroupOnly ? false : requiresFahrer,
        homeArenaAddress: homeArenaAddress.trim(),
        rankingCategory: categoryPayload
      });
    } else {
      // Neu anlegen
      result = await addTeam({ 
        name: name.trim(),
        isGroupOnly,
        lineupFreezeLeadDays: freezeDays,
        lineupLockMessage: lockMessage.trim(),
        requiresBetreuer: isGroupOnly ? false : requiresBetreuer,
        requiresFahrer: isGroupOnly ? false : requiresFahrer,
        homeArenaAddress: homeArenaAddress.trim(),
        rankingCategory: categoryPayload
      });
    }

    setIsSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      setError('Fehler beim Speichern. Bitte versuche es erneut.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex justify-between items-center p-4 sm:p-6 border-b border-gray-100 shrink-0 bg-gray-50">
          <h2 className="text-xl font-bold text-gray-900">
            {existingTeam
              ? (isGroupOnly ? 'Gruppen-Einstellungen' : 'Team-Einstellungen')
              : (isGroupOnly ? 'Neue Gruppe anlegen' : 'Neues Team anlegen')}
          </h2>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-200 p-2 rounded-full transition bg-white border border-gray-200 shadow-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100 font-bold">
              {error}
            </div>
          )}

          <form id="team-form" onSubmit={handleSubmit} className="space-y-6">
            
            {/* Typ-Auswahl: Mannschaft vs. Reine Gruppe / Verteiler */}
            {canEditName && (
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                  Verwendungszweck
                </label>
                <div className="grid grid-cols-2 gap-1.5 bg-gray-100 p-1 rounded-xl border border-gray-200">
                  <button
                    type="button"
                    onClick={() => setIsGroupOnly(false)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                      !isGroupOnly
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    🏓 Mannschaft (Spielbetrieb)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGroupOnly(true)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                      isGroupOnly
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    👥 Gruppe / Verteiler
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-gray-500 leading-snug">
                  {isGroupOnly
                    ? 'Reiner Personen-Verteiler für Erinnerungen, Termine & Aufgaben (ohne Saisonplanung, Stammspieler oder Captain).'
                    : 'Aktive Wettkampf-Mannschaft mit Stammkader, Mannschaftsführer und Saison-/Aufstellungsplanung.'}
                </p>
              </div>
            )}

            {/* Basis-Daten */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">
                {isGroupOnly ? 'Name der Gruppe / des Verteilers' : 'Name der Mannschaft'} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isGroupOnly ? 'z. B. Abteilungsleitung, Trainerteam, Festausschuss' : 'z. B. H1, Herren 2, J1'}
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed disabled:border-gray-200"
                autoFocus={canEditName}
                required
                disabled={!canEditName}
              />
              <p className="mt-1 text-xs text-gray-500">
                Dieser Name wird bei den Mitgliedern sowie für Termin- und Erinnerungs-Zuweisungen angezeigt.
              </p>
            </div>

            {!isGroupOnly && (
              <>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">
                    Ranglisten-Typ (für Sortierung)
                  </label>
                  <select
                    value={rankingCategory}
                    onChange={(e) => setRankingCategory(e.target.value as '' | 'ADULT' | 'YOUTH')}
                    className="w-full p-2 border border-gray-300 rounded bg-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Automatisch (J1, J2… = Jugend, sonst Erwachsene)</option>
                    <option value="ADULT">Erwachsene</option>
                    <option value="YOUTH">Jugend</option>
                  </select>
                </div>

                {/* NEU: Logistik & Betreuung */}
                <div className="bg-amber-50/50 p-4 rounded-lg border border-amber-100 space-y-4">
                  <h3 className="font-bold text-amber-900 text-sm flex items-center border-b border-amber-100 pb-2">
                    <Truck className="w-4 h-4 mr-2 text-amber-600" /> Logistik & Betreuung
                  </h3>
                  
                  <label className="flex items-start cursor-pointer group">
                    <div className="flex items-center h-5">
                      <input
                        type="checkbox"
                        checked={requiresBetreuer}
                        onChange={(e) => setRequiresBetreuer(e.target.checked)}
                        className="w-4 h-4 text-amber-600 bg-white border-gray-300 rounded focus:ring-amber-500 cursor-pointer"
                      />
                    </div>
                    <div className="ml-3 text-sm">
                      <span className="font-bold text-gray-900 group-hover:text-amber-700 transition-colors">Betreuer-Dienste aktivieren</span>
                      <p className="text-xs text-gray-500 leading-snug mt-0.5">Blendet im Saisonplaner eine Funktion ein, um Betreuer einzuteilen.</p>
                    </div>
                  </label>

                  <label className="flex items-start cursor-pointer group">
                    <div className="flex items-center h-5">
                      <input
                        type="checkbox"
                        checked={requiresFahrer}
                        onChange={(e) => setRequiresFahrer(e.target.checked)}
                        className="w-4 h-4 text-amber-600 bg-white border-gray-300 rounded focus:ring-amber-500 cursor-pointer"
                      />
                    </div>
                    <div className="ml-3 text-sm">
                      <span className="font-bold text-gray-900 group-hover:text-amber-700 transition-colors">Fahrer-Dienste aktivieren</span>
                      <p className="text-xs text-gray-500 leading-snug mt-0.5">Erlaubt das Zuweisen von Fahrern für Auswärtsspiele.</p>
                    </div>
                  </label>

                  {/* NEU: Heimhalle / Startort für Google Maps */}
                  {requiresFahrer && (
                    <div className="mt-4 pt-3 border-t border-amber-200/50">
                      <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center">
                        <MapPin className="w-3.5 h-3.5 mr-1" /> Heimhalle / Startort (für Abfahrts-Routen)
                      </label>
                      <input
                        type="text"
                        value={homeArenaAddress}
                        onChange={(e) => setHomeArenaAddress(e.target.value)}
                        placeholder="z.B. Martin-Buber-Straße 3, Maisach"
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                      />
                      <p className="mt-1 text-[10px] text-gray-500 leading-tight">
                        Diese Adresse wird als fester Startpunkt (Treffpunkt) für Google Maps Links im Saisonplaner genutzt, wenn man bei einem Auswärtsspiel die Route öffnet.
                      </p>
                    </div>
                  )}
                </div>

                {/* Aufstellungs-Regeln */}
                <div className="bg-indigo-50/50 p-4 rounded-lg border border-indigo-100 space-y-4">
                  <h3 className="font-bold text-indigo-900 text-sm flex items-center border-b border-indigo-100 pb-2">
                    <Lock className="w-4 h-4 mr-2 text-indigo-500" /> Regeln für die Aufstellungsplanung
                  </h3>
                  
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Automatischer Planungs-Stopp (Freeze)
                    </label>
                    <div className="flex items-center">
                      <input
                        type="number"
                        min="0"
                        max="60"
                        value={freezeDays}
                        onChange={(e) => setFreezeDays(Number(e.target.value))}
                        className="w-20 p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-center font-bold"
                      />
                      <span className="ml-2 text-sm text-gray-600 font-medium">Tage vor Spielbeginn</span>
                    </div>
                    <p className="mt-1.5 text-[10px] text-gray-500 leading-tight">
                      Ab diesem Stichtag ist das Spiel für fest eingeteilte Spieler "versiegelt". Kurzfristige Ausfälle erfordern dann zwingend eine persönliche Meldung beim Captain. Setzen Sie den Wert auf 0, um den Auto-Freeze zu deaktivieren.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center">
                      <MessageCircle className="w-3.5 h-3.5 mr-1" /> Eigener Hinweis bei kurzfristigen Absagen
                    </label>
                    <textarea
                      value={lockMessage}
                      onChange={(e) => setLockMessage(e.target.value)}
                      placeholder="z.B.: Bitte ruft mich im Notfall direkt unter 017... an!"
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                      rows={5}
                    />
                    <p className="mt-1 text-[10px] text-gray-500 leading-tight">
                      Dieser Text wird nominierten Spielern in einem Dialog-Fenster angezeigt, wenn sie versuchen, eine bereits versiegelte Aufstellung (Zelle mit Schloss-Symbol) über die App abzusagen.
                    </p>
                  </div>
                </div>

                {canShowRoundTransitionRedo && existingTeam && (
                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-3">
                    <span className="text-xs text-gray-500">
                      Stammkader nach Rundenwechsel nachträglich korrigieren?
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsTransitionModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-lg transition-colors shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-gray-600" />
                      Rundenwechsel öffnen
                    </button>
                  </div>
                )}
              </>
            )}

          </form>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 font-bold transition shadow-sm"
            disabled={isSubmitting}
          >
            Abbrechen
          </button>
          <button
            type="submit"
            form="team-form"
            disabled={isSubmitting || !name.trim()}
            className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition shadow-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4 mr-2" />
            {isSubmitting ? 'Speichert...' : 'Speichern'}
          </button>
        </div>
        
      </div>
      {isTransitionModalOpen && existingTeam && (
        <TeamRoundTransitionModal
          team={existingTeam}
          onClose={() => setIsTransitionModalOpen(false)}
        />
      )}
    </div>
  );
};
// --- END OF FILE ---