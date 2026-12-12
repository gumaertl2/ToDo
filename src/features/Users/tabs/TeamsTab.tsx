// [2026-12-12] [10:12] - UX-FIX: Stammspieler-Änderungen ('⭐') direkt im Teams-Tab wirken nun auch sofort auf bereits angelegte offene Zukunftsspiele ('match_lineups' per Smart-Sync unter Beachtung von 'WEG'-Meldungen und Sperrfristen), während vergangene und versiegelte Spiele unverändert eingefroren bleiben.
// [2026-12-10] [16:49] - UX-CLEANUP: Doppeltes 'Aktuell: ...'-Schild neben dem Sortier-Umschalter entfernt (aktive Halbserie steht nun einmalig im Haupt-Header von 'UsersView.tsx'); Ranglistenplatz vor dem Spielernamen auf den Team-Kacheln bleibt erhalten.
// [2026-12-10] [16:31] - UX-IMPROVEMENT: Bei aktiver Sortierung 'Nach Rangliste' wird in allen Wettkampf-Mannschaften der Ranglistenplatz vor dem Spielernamen angezeigt; zudem steht neben dem Sortier-Umschalter transparent, welche Halbserien-Rangliste aktuell aktiv ist.
// [2026-12-10] [08:46] - FEATURE: Kachel-Button unterscheidet automatisch zwischen Winter-Rundenwechsel ('Rückrunde') und Sommer-Saisonstart ('Neue Saison starten' bei neuer 'Vorrunde').
// [2026-12-09] [15:52] - REFACTOR & BUGFIX: Kader-Sortierung und Rundenwechsel-Trigger prüfen strikt gegen die vereinsweit aktive Rangliste ('getClubActivePeriods'), sodass vorab im Archiv vorbereitete Ranglisten keinen Rundenwechsel triggern und abgemeldete Spieler ohne Alt-Rang ans Ende sortiert werden.
// [2026-12-09] [13:12] - UX-FEATURE: Reine Verteiler-Gruppen ('isGroupOnly', z. B. "Abteilungsleitung") optisch von Spielbetriebs-Mannschaften getrennt unter "Gruppen & Verteiler" eingeordnet sowie 'Saison planen', 'Stamm' und 'Captain' auf Gruppen-Kacheln ausgeblendet.
// [2026-12-09] [11:50] - UX & SEC: Rundenwechsel-Button erscheint nur bei tatsächlich neu eingespielter Halbserien-Rangliste, verschwindet nach Durchführung pro Team sofort wieder und ist für Admins/Vorstand sowie den jeweiligen Mannschaftsführer sichtbar.
// [2026-12-09] [11:21] - FEATURE: Admin-Button "Rundenwechsel" (TeamRoundTransitionModal) in Mannschafts-Kacheln mit verknüpftem Spielplan-Abo integriert (Vorrunde einfrieren & Rückrunden-Stammkader per Smart-Merge anwenden).
// [2026-11-25] - FEATURE: Sortier-Umschalter (Rangliste vs. Name, localStorage-persistiert) für die Mitgliederlisten in allen Team-Kacheln integriert.
// [2026-10-12] - BUGFIX: URL-based Deep-Linking (?matrix=teamId) hinzugefügt, um Safari-Reloads (z.B. beim Zurückkehren von Google Maps) sicher zu überleben.
// [2026-10-09] - UX-FIX: Button-Text in der Team-Kachel von "Umbenennen" in "Einstellungen" geändert.
// [2026-09-28] - UX-FEATURE: Read-Only Modus für die Saison-Planung. Einfache Team-Mitglieder können die Matrix nun einsehen, aber nicht bearbeiten.
// [2026-09-28] - BUGFIX: TypeScript Build-Fehler behoben (ungültige 'title'-Attribute an Lucide-Icons entfernt).
// [2026-09-28] - UX-FIX: Footer der Team-Kachel für mobile Geräte optimiert (Stacked Layout mit w-full Buttons).
// [2026-09-28] - UX-FEATURE: Button "Saison planen" (MatchLineupMatrixModal) in Team-Kachel integriert. Sichtbar für Admins und eingetragene Captains.
// [2026-09-28] - UX-FEATURE: Interaktive Zuweisung von Captains und Stammspielern direkt in den Team-Kacheln (Base & Override Prinzip).
// [2026-07-30] - UX-FEATURE: Alphabetische Sortierung (A-Z, nach Vorname) für die Mitgliederliste in den Team-Kacheln hinzugefügt.
// [2026-05-15] - FEATURE: Deep-Link Support (Kader-Namen sind klickbar und setzen focusedHelperId)
// [2026-05-15] - FEATURE: TeamsTab - Kader-Anzeige für alle Nutzer (Namen-Liste in den Kacheln)
// src/features/Users/tabs/TeamsTab.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useClubStore } from '../../../store/useClubStore';
import { Edit2, Trash2, Users, User, Star, Shield, Calendar, Award, ArrowDownAZ, RefreshCw } from 'lucide-react';
import type { MatchLineup, Team } from '../../../core/types/models';
import { MatchLineupMatrixModal } from '../components/MatchLineupMatrixModal';
import { TeamRoundTransitionModal } from '../components/TeamRoundTransitionModal';
import { generateStableEventId } from '../hooks/useMatchLineupMatrix';
import {
  LEGACY_INITIAL_PERIOD,
  compareHelpersByRank,
  comparePeriodKeys,
  formatPeriodLabel,
  getClubActivePeriods,
  getHelperRank,
  inferTeamRankingCategory,
  parsePeriodKey
} from '../utils/rankingUtils';

interface TeamsTabProps {
  openTeamEditor: (t?: Team) => void;
  canManageMitglieder: boolean;
}

export const TeamsTab: React.FC<TeamsTabProps> = ({ openTeamEditor, canManageMitglieder }) => {
  const {
    teams,
    helpers,
    calendarSubscriptions,
    matchLineups,
    deleteTeam,
    updateTeam,
    saveMatchLineupsBulk,
    setFocusedHelperId,
    user
  } = useClubStore();
  
  // --- DEEP LINKING STATE ---
  const [searchParams, setSearchParams] = useSearchParams();
  const [planningTeam, setPlanningTeam] = useState<Team | null>(null);
  const [transitionTeam, setTransitionTeam] = useState<Team | null>(null);
  const [memberSortMode, setMemberSortMode] = useState<'rank' | 'name'>(() => {
    try {
      return localStorage.getItem('papatodo_teams_member_sort') === 'name' ? 'name' : 'rank';
    } catch {
      return 'rank';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('papatodo_teams_member_sort', memberSortMode);
    } catch {
      // Ignorieren
    }
  }, [memberSortMode]);

  // Synchronisiert die URL mit dem Modal-State
  useEffect(() => {
    const matrixTeamId = searchParams.get('matrix');
    if (matrixTeamId) {
      const team = teams.find(t => t.id === matrixTeamId);
      if (team) setPlanningTeam(team);
    } else {
      setPlanningTeam(null);
    }
  }, [searchParams, teams]);

  const handleOpenMatrix = (team: Team) => {
    if (team.id) {
      setSearchParams(prev => {
        prev.set('matrix', team.id as string);
        return prev;
      }, { replace: true });
    }
  };

  const handleCloseMatrix = () => {
    setSearchParams(prev => {
      prev.delete('matrix');
      return prev;
    }, { replace: true });
    setPlanningTeam(null);
  };

  const currentUserHelperId = useMemo(() => {
    if (!user || !user.email) return null;
    return helpers.find(h => h.email?.toLowerCase() === user.email.toLowerCase())?.id;
  }, [user, helpers]);

  const handleDelete = async (team: Team) => {
    const entityLabel = team.isGroupOnly ? 'die Gruppe' : 'das Team';
    if (window.confirm(`Möchtest du ${entityLabel} "${team.name}" wirklich löschen?`)) {
      if (team.id) {
        await deleteTeam(team.id);
      }
    }
  };

  const toggleCaptain = async (team: Team, helperId: string) => {
    const current = team.captainHelperIds || [];
    const updated = current.includes(helperId)
      ? current.filter(id => id !== helperId)
      : [...current, helperId];
    await updateTeam({ ...team, captainHelperIds: updated });
  };

  const toggleDefaultLineup = async (team: Team, helperId: string) => {
    const current = team.defaultLineupHelperIds || [];
    const isAdding = !current.includes(helperId);
    const updated = isAdding
      ? [...current, helperId]
      : current.filter(id => id !== helperId);

    const linkedSub = calendarSubscriptions.find(sub => sub.reminderRecipientTeamIds?.includes(team.id));
    if (linkedSub?.cachedEvents?.length) {
      const now = Date.now();
      const msPerDay = 1000 * 60 * 60 * 24;
      const leadDays = team.lineupFreezeLeadDays !== undefined ? team.lineupFreezeLeadDays : 7;
      const lineupsById = new Map<string, MatchLineup>();
      matchLineups.forEach(m => lineupsById.set(m.id, m));

      const lineupWrites: MatchLineup[] = [];

      linkedSub.cachedEvents.forEach(ev => {
        const safeId = generateStableEventId(team.id, ev);
        const existing = lineupsById.get(safeId);
        const daysUntil = (ev.startTime - now) / msPerDay;
        const isAutoFrozen = leadDays > 0 && daysUntil <= leadDays && daysUntil >= -1;
        const isFrozen = ev.startTime < now || isAutoFrozen || existing?.isLocked === true;

        if (isFrozen) {
          // Vergangene oder bereits gesperrte Spiele ohne eigene Akte vorab mit dem alten Stamm einfrieren
          if (!existing) {
            lineupWrites.push({
              id: safeId,
              schemaVersion: '1.0',
              teamId: team.id,
              lineupHelperIds: [...current],
              availabilities: {},
              isSetByMF: {},
              betreuerHelperIds: [],
              fahrerHelperIds: [],
              updatedAt: now
            });
          }
          return;
        }

        // Offenes zukünftiges Spiel mit bereits vorhandener Einzel-Akte direkt nachführen
        if (existing) {
          const avails = existing.availabilities ?? {};
          let nextIds = existing.lineupHelperIds;

          if (isAdding) {
            if (avails[helperId] !== 'UNAVAILABLE' && !existing.lineupHelperIds.includes(helperId)) {
              nextIds = [...existing.lineupHelperIds, helperId];
            }
          } else if (existing.lineupHelperIds.includes(helperId)) {
            nextIds = existing.lineupHelperIds.filter(id => id !== helperId);
          }

          if (nextIds !== existing.lineupHelperIds) {
            lineupWrites.push({
              ...existing,
              id: safeId,
              schemaVersion: existing.schemaVersion || '1.0',
              teamId: team.id,
              lineupHelperIds: nextIds,
              availabilities: avails,
              isSetByMF: existing.isSetByMF ?? {},
              betreuerHelperIds: existing.betreuerHelperIds ?? [],
              fahrerHelperIds: existing.fahrerHelperIds ?? [],
              updatedAt: now
            });
          }
        }
      });

      if (lineupWrites.length > 0) {
        const bulkRes = await saveMatchLineupsBulk(lineupWrites);
        if (!bulkRes.success) {
          alert(`Fehler beim Aktualisieren offener Spiele:\n${bulkRes.error?.message || 'Unbekannter Fehler'}`);
          return;
        }
      }
    }

    await updateTeam({ ...team, defaultLineupHelperIds: updated });
  };

  const matchTeams = useMemo(() => teams.filter(t => !t.isGroupOnly), [teams]);
  const verteilerGroups = useMemo(() => teams.filter(t => Boolean(t.isGroupOnly)), [teams]);
  const activePeriods = useMemo(() => getClubActivePeriods(helpers), [helpers]);

  const renderTeamCard = (team: Team) => {
    const isPureGroup = Boolean(team.isGroupOnly);
    const teamCategory = inferTeamRankingCategory(team);
    const teamMembers = helpers
      .filter(h => h.teamIds?.includes(team.id))
      .sort((a, b) =>
        !isPureGroup && memberSortMode === 'rank'
          ? compareHelpersByRank(a, b, teamCategory, activePeriods)
          : (a.name || '').localeCompare(b.name || '', 'de')
      );

    const isCaptain = !isPureGroup && currentUserHelperId && team.captainHelperIds?.includes(currentUserHelperId);
    const isTeamMember = currentUserHelperId && teamMembers.some(m => m.id === currentUserHelperId);

    const hasFooterAccess = canManageMitglieder || isCaptain;
    const showMatrixButton = !isPureGroup && (hasFooterAccess || isTeamMember);
    const showCardFooter = isPureGroup ? canManageMitglieder : showMatrixButton;
    const hasLinkedMatchSub = !isPureGroup && calendarSubscriptions.some(sub => sub.reminderRecipientTeamIds?.includes(team.id));
    const activeCategoryPeriod = !isPureGroup
      ? (teamCategory === 'YOUTH' ? activePeriods.youthPeriod : activePeriods.adultPeriod)
      : undefined;
    const appliedPeriod = team.appliedRankingPeriod || LEGACY_INITIAL_PERIOD;
    const hasPendingRoundTransition = !!(
      !isPureGroup &&
      hasFooterAccess &&
      hasLinkedMatchSub &&
      activeCategoryPeriod &&
      comparePeriodKeys(activeCategoryPeriod, appliedPeriod) > 0
    );

    return (
      <div key={team.id} className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all flex flex-col h-full">
        {/* Header: Team / Gruppen-Name & Anzahl */}
        <div className="p-4 border-b border-gray-50 bg-gray-50/50 rounded-t-xl flex justify-between items-center gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Users className={`w-5 h-5 shrink-0 ${isPureGroup ? 'text-indigo-600' : 'text-blue-600'}`} />
            <h3 className="text-lg font-bold text-gray-900 truncate">{team.name}</h3>
            {isPureGroup && (
              <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-md shrink-0">
                Gruppe
              </span>
            )}
          </div>
          <span className={`${isPureGroup ? 'bg-indigo-100 text-indigo-700' : 'bg-blue-100 text-blue-700'} text-xs font-bold px-2 py-1 rounded-full shrink-0`}>
            {teamMembers.length}
          </span>
        </div>

        {/* Body: Liste der Namen */}
        <div className="p-4 flex-1">
          <div className="flex justify-between items-end mb-3">
            <h4 className="text-[10px] uppercase tracking-wider font-bold text-gray-400">
              {isPureGroup ? 'Mitglieder' : 'Mitglieder / Kader'}
            </h4>
            {!isPureGroup && (
              <div className="flex gap-3">
                <span className="flex items-center text-[9px] text-gray-400 font-bold"><Star className="w-3 h-3 mr-0.5 text-yellow-500" /> Stamm</span>
                <span className="flex items-center text-[9px] text-gray-400 font-bold"><Shield className="w-3 h-3 mr-0.5 text-blue-600" /> Captain</span>
              </div>
            )}
          </div>

          {teamMembers.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              {teamMembers.map(m => {
                if (!m.id) return null;
                const isTeamCaptain = !isPureGroup && (team.captainHelperIds?.includes(m.id) || false);
                const isLineup = !isPureGroup && (team.defaultLineupHelperIds?.includes(m.id) || false);
                const showRankPrefix = !isPureGroup && memberSortMode === 'rank';
                const memberRank = showRankPrefix ? getHelperRank(m, teamCategory, activeCategoryPeriod) : undefined;

                return (
                  <div key={m.id} className="flex items-stretch justify-between bg-gray-50 border border-gray-200 rounded-md transition-colors overflow-hidden group">
                    {/* Name (Klickbar für Profil-Fokus) */}
                    <button 
                      onClick={() => setFocusedHelperId(m.id)}
                      title={`${m.name} in der Mitgliederliste anzeigen`}
                      className="flex items-center gap-2 px-2.5 py-1.5 flex-1 min-w-0 text-left hover:bg-blue-50 focus:outline-none transition-colors"
                    >
                      {showRankPrefix ? (
                        memberRank ? (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold border shrink-0 ${
                              teamCategory === 'YOUTH'
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}
                          >
                            {memberRank}
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-mono font-bold text-gray-300 bg-white border border-gray-200 shrink-0">
                            —
                          </span>
                        )
                      ) : (
                        <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      )}
                      <span className="text-sm font-medium text-gray-700 group-hover:text-blue-700 truncate">{m.name}</span>
                    </button>

                    {/* Action Buttons für Admins (nur bei Spielbetriebs-Mannschaften) */}
                    {!isPureGroup && (
                      canManageMitglieder ? (
                        <div className="flex items-center bg-white border-l border-gray-200 divide-x divide-gray-100">
                          <button
                            onClick={() => toggleDefaultLineup(team, m.id)}
                            title="Als Stammspieler (Fundament) festlegen/entfernen"
                            className={`px-2 py-1.5 transition-colors ${isLineup ? 'bg-yellow-50 text-yellow-500 hover:bg-yellow-100' : 'text-gray-300 hover:text-yellow-500 hover:bg-gray-50'}`}
                          >
                            <Star className="w-4 h-4" fill={isLineup ? "currentColor" : "none"} />
                          </button>
                          <button
                            onClick={() => toggleCaptain(team, m.id)}
                            title="Als Mannschaftsführer (Recht) festlegen/entfernen"
                            className={`px-2 py-1.5 transition-colors ${isTeamCaptain ? 'bg-blue-50 text-blue-600 hover:bg-blue-100' : 'text-gray-300 hover:text-blue-600 hover:bg-gray-50'}`}
                          >
                            <Shield className="w-4 h-4" fill={isTeamCaptain ? "currentColor" : "none"} />
                          </button>
                        </div>
                      ) : (
                        /* Anzeige der Icons für normale Mitglieder ohne Schreibrecht */
                        (isLineup || isTeamCaptain) && (
                          <div className="flex items-center gap-1.5 px-2 bg-white border-l border-gray-200">
                            {isLineup && <Star className="w-3.5 h-3.5 text-yellow-500" fill="currentColor" />}
                            {isTeamCaptain && <Shield className="w-3.5 h-3.5 text-blue-600" fill="currentColor" />}
                          </div>
                        )
                      )
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic">Noch keine Mitglieder zugewiesen.</p>
          )}
        </div>

        {/* Footer: Admin- & Captain-Aktionen (Mobile Optimized) */}
        {showCardFooter && (
          <div className="p-3 border-t border-gray-100 flex flex-col gap-2 bg-gray-50 rounded-b-xl">
            {showMatrixButton && (
              <button 
                onClick={() => handleOpenMatrix(team)}
                className={`flex items-center justify-center w-full gap-1.5 px-3 py-2 text-sm font-bold text-white rounded-lg transition shadow-sm ${hasFooterAccess ? 'bg-blue-600 hover:bg-blue-700' : 'bg-indigo-500 hover:bg-indigo-600'}`}
                title={hasFooterAccess ? "Saison-Planung (Aufstellung) öffnen" : "Saison-Übersicht ansehen"}
              >
                <Calendar className="w-4 h-4" />
                {hasFooterAccess ? 'Saison planen' : 'Saison-Übersicht'}
              </button>
            )}

            {/* Einmaliger Runden-/Saisonwechsel-Hinweis für Admins/Vorstand & den jeweiligen MF */}
            {hasPendingRoundTransition && activeCategoryPeriod && (() => {
              const isNewSeason = parsePeriodKey(activeCategoryPeriod)?.half === 'VR';
              return (
                <button
                  type="button"
                  onClick={() => setTransitionTeam(team)}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition shadow-2xs"
                  title={
                    isNewSeason
                      ? 'Vorsaison-Einteilungen bereinigen & neuen Stammkader für die neue Saison einrichten'
                      : 'Vorrunde einfrieren & neuen Stammkader verlustfrei anwenden'
                  }
                >
                  <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                  {isNewSeason
                    ? `Neue Saison starten (${formatPeriodLabel(activeCategoryPeriod)})`
                    : `Rundenwechsel (${formatPeriodLabel(activeCategoryPeriod)})`}
                </button>
              );
            })()}

            {/* Sekundäre Buttons für Admins - 50/50 aufgeteilt */}
            {canManageMitglieder && (
              <div className="flex gap-2 w-full">
                <button 
                  onClick={() => openTeamEditor(team)}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-gray-600 bg-white hover:text-blue-600 hover:bg-blue-50 border border-gray-200 rounded-lg transition shadow-sm"
                  title={isPureGroup ? 'Gruppen-Einstellungen' : 'Team-Einstellungen'}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Einstellungen
                </button>
                <button 
                  onClick={() => handleDelete(team)}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-gray-600 bg-white hover:text-red-600 hover:bg-red-50 border border-gray-200 rounded-lg transition shadow-sm"
                  title={isPureGroup ? 'Gruppe löschen' : 'Team löschen'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Löschen
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  if (teams.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        <Users className="w-12 h-12 mx-auto text-gray-300 mb-3" />
        <h3 className="text-lg font-medium text-gray-900 mb-1">Keine Teams vorhanden</h3>
        <p className="text-sm">
          Es wurden noch keine Teams oder Gruppen angelegt.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-end">
        <div className="inline-flex items-center bg-gray-100 p-1 rounded-xl border border-gray-200 shadow-2xs">
          <button
            type="button"
            onClick={() => setMemberSortMode('rank')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              memberSortMode === 'rank' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-amber-600" />
            Nach Rangliste
          </button>
          <button
            type="button"
            onClick={() => setMemberSortMode('name')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              memberSortMode === 'name' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <ArrowDownAZ className="w-3.5 h-3.5" />
            Nach Name
          </button>
        </div>
      </div>

      {matchTeams.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matchTeams.map(renderTeamCard)}
        </div>
      )}

      {verteilerGroups.length > 0 && (
        <div className={matchTeams.length > 0 ? 'pt-4 space-y-4' : 'space-y-4'}>
          {matchTeams.length > 0 && (
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 border border-indigo-100 px-3 py-0.5 rounded-full">
                Gruppen &amp; Verteiler
              </span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {verteilerGroups.map(renderTeamCard)}
          </div>
        </div>
      )}

      {/* Planungs-Matrix Modal */}
      {planningTeam && (
        <MatchLineupMatrixModal 
          team={planningTeam} 
          isReadOnly={!(canManageMitglieder || (currentUserHelperId && planningTeam.captainHelperIds?.includes(currentUserHelperId)))}
          onClose={handleCloseMatrix} 
        />
      )}

      {/* Rundenwechsel-Assistent Modal */}
      {transitionTeam && (
        <TeamRoundTransitionModal
          team={transitionTeam}
          onClose={() => setTransitionTeam(null)}
        />
      )}
    </div>
  );
};
// --- END OF FILE ---