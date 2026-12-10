// [2026-12-10] [16:14] - UX-FEATURE: Direktes Entfernen von Teammitgliedern ('×' mit Durchstreich-Vorschau & '↺ Behalten'-Undo) im Runden-/Saisonwechsel-Assistenten ergänzt, sodass Zugänge, Abgänge, Stammkader und MF ohne Umweg über den Mitglieder-Tab in einem Schritt gepflegt werden können.
// [2026-12-10] [16:07] - UX-FIX: Links abgeschnittenes Auswahl-Popover bei '+ Mitglied ins Team' behoben (Button rechtsbündig mit 'shrink-0' neben dem 'min-w-0 flex-1'-Kopftext verankert + 'max-w-[calc(100vw-2.5rem)]' am Dropdown).
// [2026-12-10] [08:47] - FEATURE & POKA-YOKE: Automatische Unterscheidung zwischen Winter-Rundenwechsel ('_RR': Vorrunde einfrieren + Smart-Merge) und Sommer-Saisonstart ('_VR', z. B. 'Vorrunde 27/28': Warnhinweis + Sicherheitsabfrage, automatisches Löschen aller Vorsaison-'match_lineups' via 'deleteMatchLineupsBulk' und Einrichten der neuen Saison ohne Falsch-Einfrieren).
// [2026-12-09] [16:41] - BUGFIX: Vorauswahl für neuen Rückrunden-Stammkader ('selectedStammIds') und MF ('selectedCaptainIds') filtert vorab unter 'Mitglieder' aus dem Team entfernte Spieler heraus, während 'oldDefaultIds' für das Einfrieren der Vorrunde vollständig erhalten bleibt.
// [2026-12-09] [15:52] - REFACTOR: Rundenwechsel-Assistent orientiert sich strikt an der als "Aktuell" aktivierten Vereins-Rangliste ('getClubActivePeriods').
// [2026-12-09] [12:10] - UX-FIX: Aktive Halbserien-Rangliste im Modal-Header als nicht abgeschnittenes Badge dargestellt.
// [2026-12-09] [11:50] - SEC & UX: Rundenwechsel auch für den Mannschaftsführer des jeweiligen Teams freigegeben (MF-Amt & globale Abo-Einstellungen bleiben Admin-geschützt); speichert 'appliedRankingPeriod' am Team zum automatischen Ausblenden nach Vollzug.
// [2026-12-09] [11:20] - FEATURE: Rundenwechsel-Assistent pro Mannschaft (friert offene Vorrunden-Spiele revisionssicher ein, aktualisiert Stammkader & Captains und führt für bestehende Rückrunden-Spiele einen verlustfreien Smart-Merge unter Erhalt aller DA/WEG-Verfügbarkeiten und Logistik-Daten durch).
// src/features/Users/components/TeamRoundTransitionModal.tsx
import React, { useMemo, useState } from 'react';
import { X, RefreshCw, Lock, Star, Shield, UserPlus, UserMinus, RotateCcw, Check, AlertCircle, AlertTriangle, Trash2, MessageCircle } from 'lucide-react';
import { useClubStore } from '../../../store/useClubStore';
import type { Helper, MatchLineup, Team } from '../../../core/types/models';
import { generateStableEventId } from '../hooks/useMatchLineupMatrix';
import {
  compareHelpersByRank,
  detectEventHalfSeries,
  formatPeriodLabel,
  getClubActivePeriods,
  getHelperRank,
  inferTeamRankingCategory,
  parsePeriodKey
} from '../utils/rankingUtils';

interface TeamRoundTransitionModalProps {
  team: Team;
  onClose: () => void;
}

const extractLineupSeasonStartYear = (lineupId: string): number | null => {
  const m = /_(\d{4})-(\d{4})_/.exec(lineupId);
  if (!m) return null;
  const startYear = parseInt(m[1], 10);
  return Number.isNaN(startYear) ? null : startYear;
};

const getEventSeasonStartYear = (startTime: number): number => {
  const d = new Date(startTime);
  return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
};

export const TeamRoundTransitionModal: React.FC<TeamRoundTransitionModalProps> = ({ team, onClose }) => {
  const {
    user,
    roleProfiles,
    helpers,
    users,
    calendarSubscriptions,
    matchLineups,
    updateTeam,
    updateHelpersBulk,
    saveMatchLineupsBulk,
    deleteMatchLineupsBulk,
    updateCalendarSubscription
  } = useClubStore();

  const canManageCaptainsAndSub = useMemo(() => {
    const profile = roleProfiles.find(p => p.id === user?.roleProfileId);
    return !!(
      user?.permissions?.manageMitglieder ||
      profile?.permissions?.manageMitglieder ||
      profile?.id === 'pro-admin'
    );
  }, [user, roleProfiles]);

  const teamCategory = useMemo(() => inferTeamRankingCategory(team), [team]);
  const activePeriods = useMemo(() => getClubActivePeriods(helpers), [helpers]);
  const latestRankingPeriod = teamCategory === 'YOUTH' ? activePeriods.youthPeriod : activePeriods.adultPeriod;

  const parsedPeriod = useMemo(() => parsePeriodKey(latestRankingPeriod), [latestRankingPeriod]);
  const isNewSeasonStart = parsedPeriod?.half === 'VR';
  const targetSeasonStartYear = parsedPeriod?.startYear;

  // Neu ins Team aufzunehmende bzw. aus dem Team zu entfernende Mitglieder (z. B. Wechsel von H1 nach H2)
  const [addedMemberIds, setAddedMemberIds] = useState<string[]>([]);
  const [removedMemberIds, setRemovedMemberIds] = useState<string[]>([]);
  const [addMemberSearch, setAddMemberSearch] = useState('');
  const [isAddPickerOpen, setIsAddPickerOpen] = useState(false);

  const currentTeamMemberIdSet = useMemo(
    () => new Set(helpers.filter(h => h.teamIds?.includes(team.id)).map(h => h.id)),
    [helpers, team.id]
  );

  const [selectedStammIds, setSelectedStammIds] = useState<string[]>(() =>
    (team.defaultLineupHelperIds ?? []).filter(id => currentTeamMemberIdSet.has(id))
  );
  const [selectedCaptainIds, setSelectedCaptainIds] = useState<string[]>(() =>
    (team.captainHelperIds ?? []).filter(id => currentTeamMemberIdSet.has(id))
  );
  const [includeLockedRr, setIncludeLockedRr] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const linkedSubscription = useMemo(() => {
    return calendarSubscriptions.find(sub => sub.reminderRecipientTeamIds?.includes(team.id));
  }, [calendarSubscriptions, team.id]);

  // Alle aktuellen Kader-Mitglieder + im Modal neu hinzugefügte Mitglieder, sortiert nach aktueller Rangliste
  const candidateMembers = useMemo(() => {
    const addedSet = new Set(addedMemberIds);
    return helpers
      .filter(h => h.teamIds?.includes(team.id) || addedSet.has(h.id))
      .sort((a, b) => compareHelpersByRank(a, b, teamCategory, activePeriods));
  }, [helpers, team.id, addedMemberIds, teamCategory, activePeriods]);

  // Noch nicht im Team befindliche Vereinsmitglieder für "+ Mitglied ins Team aufnehmen"
  const availableClubHelpers = useMemo(() => {
    const currentSet = new Set(candidateMembers.map(m => m.id));
    const term = addMemberSearch.trim().toLowerCase();
    return helpers
      .filter(h => !currentSet.has(h.id) && h.memberStatus !== 'PASSIV')
      .filter(h => {
        if (!term) return true;
        const rank = getHelperRank(h, teamCategory, latestRankingPeriod) || '';
        return (
          (h.name || '').toLowerCase().includes(term) ||
          (h.alias || '').toLowerCase().includes(term) ||
          rank.toLowerCase().includes(term)
        );
      })
      .sort((a, b) => compareHelpersByRank(a, b, teamCategory, activePeriods));
  }, [helpers, candidateMembers, addMemberSearch, teamCategory, latestRankingPeriod, activePeriods]);

  // Prüfen, ob ein neuer Mannschaftsführer auch einen App-User-Account für WhatsApp-Erinnerungen besitzt
  const captainChanged = useMemo(() => {
    const oldSet = new Set(team.captainHelperIds ?? []);
    if (oldSet.size !== selectedCaptainIds.length) return true;
    return selectedCaptainIds.some(id => !oldSet.has(id));
  }, [team.captainHelperIds, selectedCaptainIds]);

  const matchingCaptainUser = useMemo(() => {
    for (const capHelperId of selectedCaptainIds) {
      const capHelper = helpers.find(h => h.id === capHelperId);
      if (!capHelper?.email) continue;
      const appUser = users.find(u => u.email?.toLowerCase() === capHelper.email.toLowerCase());
      if (appUser) return appUser;
    }
    return undefined;
  }, [selectedCaptainIds, helpers, users]);

  const canOfferReminderSenderSync = !!(
    canManageCaptainsAndSub &&
    linkedSubscription &&
    matchingCaptainUser &&
    linkedSubscription.reminderSenderUserId !== matchingCaptainUser.id
  );

  const [syncReminderSender, setSyncReminderSender] = useState<boolean>(false);

  // Wenn Captain aktiv geändert wird, Checkbox standardmäßig vorselektieren
  const handleToggleCaptain = (helperId: string) => {
    setSelectedCaptainIds(prev => {
      const next = prev.includes(helperId) ? prev.filter(id => id !== helperId) : [...prev, helperId];
      const nextHelper = helpers.find(h => h.id === next[0]);
      const nextUser = nextHelper?.email
        ? users.find(u => u.email?.toLowerCase() === nextHelper.email.toLowerCase())
        : undefined;
      if (linkedSubscription && nextUser && linkedSubscription.reminderSenderUserId !== nextUser.id) {
        setSyncReminderSender(true);
      }
      return next;
    });
  };

  const handleToggleStamm = (helperId: string) => {
    setSelectedStammIds(prev =>
      prev.includes(helperId) ? prev.filter(id => id !== helperId) : [...prev, helperId]
    );
  };

  const handleAddMemberToTeam = (helper: Helper) => {
    setRemovedMemberIds(prev => prev.filter(id => id !== helper.id));
    setAddedMemberIds(prev => (prev.includes(helper.id) ? prev : [...prev, helper.id]));
    setSelectedStammIds(prev => (prev.includes(helper.id) ? prev : [...prev, helper.id]));
    setIsAddPickerOpen(false);
    setAddMemberSearch('');
  };

  const handleRemoveMemberFromTeam = (helperId: string) => {
    if (addedMemberIds.includes(helperId)) {
      setAddedMemberIds(prev => prev.filter(id => id !== helperId));
      setSelectedStammIds(prev => prev.filter(id => id !== helperId));
      setSelectedCaptainIds(prev => prev.filter(id => id !== helperId));
      return;
    }

    setRemovedMemberIds(prev => (prev.includes(helperId) ? prev : [...prev, helperId]));
    setSelectedStammIds(prev => prev.filter(id => id !== helperId));
    setSelectedCaptainIds(prev => prev.filter(id => id !== helperId));
  };

  const handleRestoreRemovedMember = (helperId: string) => {
    setRemovedMemberIds(prev => prev.filter(id => id !== helperId));
  };

  const currentReminderSenderName = useMemo(() => {
    if (!linkedSubscription?.reminderSenderUserId) return 'Niemand';
    return users.find(u => u.id === linkedSubscription.reminderSenderUserId)?.name || 'Unbekannt';
  }, [linkedSubscription, users]);

  // Vorschau-Berechnung: Unterscheidet zwischen Winter-Rundenwechsel (VR -> RR) und Sommer-Saisonstart (neue VR)
  const transitionPreview = useMemo(() => {
    const now = Date.now();
    const cached = linkedSubscription?.cachedEvents ?? [];
    const lineupsById = new Map<string, MatchLineup>();
    matchLineups.forEach(m => lineupsById.set(m.id, m));

    const vorrundeToFreeze: MatchLineup[] = [];
    let vorrundeAlreadySavedCount = 0;

    const rueckrundeToSmartMerge: MatchLineup[] = [];
    let rueckrundeUnsavedDynamicCount = 0;
    let rueckrundeLockedCount = 0;
    let unavailableRespectCount = 0;

    const oldSeasonLineupIdsToDelete: string[] = [];
    let oldCalendarEventsStillInSubCount = 0;

    if (isNewSeasonStart && targetSeasonStartYear) {
      // SOMMER-SAISONSTART: Alle Vorsaison-Akten (< targetSeasonStartYear) dieses Teams zum Löschen vormerken
      matchLineups.forEach(m => {
        if (m.teamId !== team.id) return;
        const lineupYear = extractLineupSeasonStartYear(m.id);
        if (lineupYear === null || lineupYear < targetSeasonStartYear) {
          oldSeasonLineupIdsToDelete.push(m.id);
        }
      });

      cached.forEach(ev => {
        const evSeasonStart = getEventSeasonStartYear(ev.startTime);
        if (evSeasonStart < targetSeasonStartYear) {
          oldCalendarEventsStillInSubCount++;
          return;
        }

        const safeId = generateStableEventId(team.id, ev);
        const existing = lineupsById.get(safeId);
        if (!existing) {
          rueckrundeUnsavedDynamicCount++;
        } else if (existing.isLocked && !includeLockedRr) {
          rueckrundeLockedCount++;
        } else {
          const avails = existing.availabilities ?? {};
          const filteredNewStamm = selectedStammIds.filter(hid => avails[hid] !== 'UNAVAILABLE');
          if (filteredNewStamm.length < selectedStammIds.length) {
            unavailableRespectCount++;
          }
          rueckrundeToSmartMerge.push({
            ...existing,
            id: safeId,
            schemaVersion: existing.schemaVersion || '1.0',
            teamId: team.id,
            lineupHelperIds: filteredNewStamm,
            availabilities: avails,
            isSetByMF: existing.isSetByMF ?? {},
            betreuerHelperIds: existing.betreuerHelperIds ?? [],
            fahrerHelperIds: existing.fahrerHelperIds ?? [],
            updatedAt: now
          });
        }
      });
    } else {
      // WINTER-RUNDENWECHSEL (VR -> RR innerhalb derselben Saison)
      const oldDefaultIds = [...(team.defaultLineupHelperIds ?? [])];

      cached.forEach(ev => {
        const safeId = generateStableEventId(team.id, ev);
        const half = detectEventHalfSeries(ev);
        const isPast = ev.startTime < now;
        const existing = lineupsById.get(safeId);

        if (half === 'VR' || isPast) {
          if (existing) {
            vorrundeAlreadySavedCount++;
          } else {
            vorrundeToFreeze.push({
              id: safeId,
              schemaVersion: '1.0',
              teamId: team.id,
              lineupHelperIds: oldDefaultIds,
              availabilities: {},
              isSetByMF: {},
              betreuerHelperIds: [],
              fahrerHelperIds: [],
              updatedAt: now
            });
          }
        } else {
          // Zukünftiges Rückrunden-Spiel
          if (!existing) {
            rueckrundeUnsavedDynamicCount++;
          } else if (existing.isLocked && !includeLockedRr) {
            rueckrundeLockedCount++;
          } else {
            const avails = existing.availabilities ?? {};
            const filteredNewStamm = selectedStammIds.filter(hid => avails[hid] !== 'UNAVAILABLE');
            if (filteredNewStamm.length < selectedStammIds.length) {
              unavailableRespectCount++;
            }
            rueckrundeToSmartMerge.push({
              ...existing,
              id: safeId,
              schemaVersion: existing.schemaVersion || '1.0',
              teamId: team.id,
              lineupHelperIds: filteredNewStamm,
              availabilities: avails,
              isSetByMF: existing.isSetByMF ?? {},
              betreuerHelperIds: existing.betreuerHelperIds ?? [],
              fahrerHelperIds: existing.fahrerHelperIds ?? [],
              updatedAt: now
            });
          }
        }
      });
    }

    return {
      vorrundeToFreeze,
      vorrundeAlreadySavedCount,
      rueckrundeToSmartMerge,
      rueckrundeUnsavedDynamicCount,
      rueckrundeLockedCount,
      unavailableRespectCount,
      oldSeasonLineupIdsToDelete,
      oldCalendarEventsStillInSubCount
    };
  }, [
    linkedSubscription,
    matchLineups,
    team.id,
    team.defaultLineupHelperIds,
    selectedStammIds,
    includeLockedRr,
    isNewSeasonStart,
    targetSeasonStartYear
  ]);

  const handleExecuteTransition = async () => {
    if (isSubmitting) return;

    if (isNewSeasonStart) {
      const oldCount = transitionPreview.oldSeasonLineupIdsToDelete.length;
      const periodLabel = latestRankingPeriod ? formatPeriodLabel(latestRankingPeriod) : 'Neue Saison';
      const confirmMsg =
        `⚠️ ACHTUNG SAISONWECHSEL (${team.name}):\n\n` +
        `Alle gespeicherten Spielpläne/Aufstellungen, Verfügbarkeiten (DA/WEG) sowie Fahrer- und Betreuer-Einteilungen aus der aktuellen bzw. vergangenen Saison${oldCount > 0 ? ` (${oldCount} Einträge)` : ''} werden für "${team.name}" unwiderruflich gelöscht!\n\n` +
        `Möchtest du die neue Saison (${periodLabel}) für "${team.name}" jetzt starten?`;
      if (!window.confirm(confirmMsg)) {
        return;
      }
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      // 1. Falls Mitglieder ins Team aufgenommen oder aus dem Team entfernt wurden, deren teamIds atomar speichern
      const addedSetForSave = new Set(addedMemberIds);
      const removedSetForSave = new Set(removedMemberIds);
      if (addedSetForSave.size > 0 || removedSetForSave.size > 0) {
        const nowTs = Date.now();
        const helpersToUpdate: Helper[] = [];

        addedSetForSave.forEach(hid => {
          if (removedSetForSave.has(hid)) return;
          const h = helpers.find(item => item.id === hid);
          if (!h) return;
          helpersToUpdate.push({
            ...h,
            teamIds: Array.from(new Set([...(h.teamIds ?? []), team.id])),
            lastActivityAt: nowTs
          });
        });

        removedSetForSave.forEach(hid => {
          const h = helpers.find(item => item.id === hid);
          if (!h || !(h.teamIds ?? []).includes(team.id)) return;
          const nextTeamIds = (h.teamIds ?? []).filter(tid => tid !== team.id);
          helpersToUpdate.push({
            ...h,
            teamIds: nextTeamIds,
            lastActivityAt: nowTs
          });
        });

        if (helpersToUpdate.length > 0) {
          const hRes = await updateHelpersBulk(helpersToUpdate);
          if (!hRes.success) {
            throw hRes.error || new Error('Fehler beim Aktualisieren der Team-Zugehörigkeit.');
          }
        }
      }

      // 2a. Beim Sommer-Saisonstart: Alte Vorsaison-Akten aus match_lineups löschen
      if (isNewSeasonStart && transitionPreview.oldSeasonLineupIdsToDelete.length > 0) {
        const delRes = await deleteMatchLineupsBulk(transitionPreview.oldSeasonLineupIdsToDelete);
        if (!delRes.success) {
          throw delRes.error || new Error('Fehler beim Bereinigen der alten Saison-Einteilungen.');
        }
      }

      // 2b. Vorrunden-Snapshots (nur Winter) + Smart-Merges atomar in match_lineups speichern
      const allLineupWrites: MatchLineup[] = [
        ...transitionPreview.vorrundeToFreeze,
        ...transitionPreview.rueckrundeToSmartMerge
      ];
      if (allLineupWrites.length > 0) {
        const lRes = await saveMatchLineupsBulk(allLineupWrites);
        if (!lRes.success) {
          throw lRes.error || new Error('Fehler beim Aktualisieren der Spieltags-Akten.');
        }
      }

      // 3. Team-Stammkader & Mannschaftsführer speichern (leere Arrays explizit als [])
      const sortedStamm = selectedStammIds
        .filter(id => !removedSetForSave.has(id))
        .sort((a, b) => {
          const ha = helpers.find(h => h.id === a);
          const hb = helpers.find(h => h.id === b);
          if (!ha || !hb) return 0;
          return compareHelpersByRank(ha, hb, teamCategory, activePeriods);
        });

      const nextCaptainIds = canManageCaptainsAndSub
        ? selectedCaptainIds.filter(id => !removedSetForSave.has(id))
        : (team.captainHelperIds ?? []).filter(id => !removedSetForSave.has(id));

      const tRes = await updateTeam({
        ...team,
        defaultLineupHelperIds: sortedStamm,
        captainHelperIds: nextCaptainIds,
        appliedRankingPeriod: latestRankingPeriod || team.appliedRankingPeriod
      });
      if (!tRes.success) {
        throw new Error('Fehler beim Speichern des Teams.');
      }

      // 4. Optional: WhatsApp-Erinnerungs-Versender am Kalender-Abo mitziehen
      if (canOfferReminderSenderSync && syncReminderSender && linkedSubscription && matchingCaptainUser) {
        await updateCalendarSubscription({
          ...linkedSubscription,
          reminderSenderUserId: matchingCaptainUser.id
        });
      }

      onClose();
    } catch (err) {
      console.error('Fehler beim Runden-/Saisonwechsel:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Unbekannter Fehler beim Speichern.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[120] flex items-center justify-center p-2 sm:p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="p-4 sm:p-5 border-b border-gray-200 bg-gray-50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isNewSeasonStart ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
              }`}
            >
              <RefreshCw className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  {isNewSeasonStart ? `Neue Saison starten: ${team.name}` : `Rundenwechsel: ${team.name}`}
                </h2>
                {latestRankingPeriod && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 shrink-0">
                    Rangliste: {formatPeriodLabel(latestRankingPeriod)}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                {isNewSeasonStart
                  ? 'Alte Saison-Einteilungen bereinigen & neuen Stammkader einrichten'
                  : 'Vorrunde einfrieren & Rückrunden-Stammkader verlustfrei anwenden'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* PROMINENTE SAISONWECHSEL-WARNUNG BEIM START EINER NEUEN SAISON */}
          {isNewSeasonStart && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs leading-relaxed flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-red-950">
                  Achtung Saisonwechsel: Alte Saison-Einteilungen von „{team.name}“ werden gelöscht!
                </div>
                <p className="mt-0.5 text-red-800">
                  Beim Starten der neuen Saison werden alle gespeicherten Aufstellungen, Verfügbarkeiten (DA/WEG), Fahrer- und Betreuer-Einteilungen aus der bisherigen Saison
                  {transitionPreview.oldSeasonLineupIdsToDelete.length > 0
                    ? ` (${transitionPreview.oldSeasonLineupIdsToDelete.length} gespeicherte Spieltags-Akten)`
                    : ''}{' '}
                  unwiderruflich gelöscht. Alte Ranglisten im Archiv bleiben vollständig erhalten.
                </p>
              </div>
            </div>
          )}

          {/* 1. KADER, STAMMSPIELER & CAPTAIN */}
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-gray-900">
                  1. Neuer Stammkader &amp; Mannschaftsführer
                </h3>
                <p className="text-xs text-gray-500">
                  Wähle die neuen Stammspieler (<Star className="w-3 h-3 inline text-yellow-500 -mt-0.5" fill="currentColor" />) und den Captain (<Shield className="w-3 h-3 inline text-blue-600 -mt-0.5" fill="currentColor" />) für die {isNewSeasonStart ? 'neue Saison' : 'kommenden Spiele'}.
                </p>
              </div>

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddPickerOpen(prev => !prev)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ Mitglied ins Team</span>
                </button>

                {isAddPickerOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setIsAddPickerOpen(false)} />
                    <div className="absolute right-0 top-full mt-1.5 w-72 max-w-[calc(100vw-2.5rem)] bg-white border border-gray-200 rounded-xl shadow-xl z-40 overflow-hidden">
                      <div className="p-2 border-b border-gray-100 bg-gray-50">
                        <input
                          autoFocus
                          type="text"
                          value={addMemberSearch}
                          onChange={e => setAddMemberSearch(e.target.value)}
                          placeholder="Spieler oder Rang suchen..."
                          className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="max-h-56 overflow-y-auto divide-y divide-gray-100">
                        {availableClubHelpers.length === 0 ? (
                          <div className="p-3 text-xs text-center text-gray-400">Keine weiteren Mitglieder gefunden.</div>
                        ) : (
                          availableClubHelpers.map(h => {
                            const rank = getHelperRank(h, teamCategory, latestRankingPeriod);
                            return (
                              <button
                                key={h.id}
                                type="button"
                                onClick={() => handleAddMemberToTeam(h)}
                                className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 flex items-center justify-between gap-2 transition-colors"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {rank && (
                                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-mono font-bold text-[10px] shrink-0">
                                      {rank}
                                    </span>
                                  )}
                                  <span className="font-bold text-gray-800 truncate">{h.name}</span>
                                </div>
                                <span className="text-[10px] text-blue-600 font-bold shrink-0">+ Aufnehmen</span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 overflow-hidden bg-white">
              {candidateMembers.length === 0 ? (
                <div className="p-4 text-xs text-gray-400 italic text-center">
                  Diesem Team sind noch keine Mitglieder zugewiesen.
                </div>
              ) : (
                candidateMembers.map(m => {
                  const isMarkedForRemoval = removedMemberIds.includes(m.id);
                  const isStamm = !isMarkedForRemoval && selectedStammIds.includes(m.id);
                  const isWasOldStamm = (team.defaultLineupHelperIds ?? []).includes(m.id);
                  const isCap = !isMarkedForRemoval && selectedCaptainIds.includes(m.id);
                  const isNewlyAdded = addedMemberIds.includes(m.id);
                  const rank = getHelperRank(m, teamCategory, latestRankingPeriod);
                  const canRemoveThisMember = canManageCaptainsAndSub || !isCap;

                  return (
                    <div
                      key={m.id}
                      className={`px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
                        isMarkedForRemoval
                          ? 'bg-gray-50 opacity-65'
                          : isStamm
                            ? 'bg-amber-50/35'
                            : 'bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {rank ? (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold border shrink-0 ${
                              isMarkedForRemoval
                                ? 'bg-gray-100 text-gray-400 border-gray-200'
                                : teamCategory === 'YOUTH'
                                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}
                          >
                            {rank}
                          </span>
                        ) : (
                          <span className="w-8 text-center text-[10px] text-gray-300 font-mono shrink-0">—</span>
                        )}
                        <span
                          className={`text-sm font-semibold truncate ${
                            isMarkedForRemoval ? 'line-through text-gray-400' : 'text-gray-800'
                          }`}
                        >
                          {m.name}
                        </span>
                        {isMarkedForRemoval ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700 shrink-0">
                            wird aus Team entfernt
                          </span>
                        ) : (
                          <>
                            {isNewlyAdded && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 shrink-0">
                                Neu im Team
                              </span>
                            )}
                            {!isNewlyAdded && isStamm && !isWasOldStamm && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                + Stamm
                              </span>
                            )}
                            {!isStamm && isWasOldStamm && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 shrink-0">
                                vorher Stamm → Ersatz
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isMarkedForRemoval ? (
                          <button
                            type="button"
                            onClick={() => handleRestoreRemovedMember(m.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
                            title={`Entfernen aus ${team.name} rückgängig machen`}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Behalten</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleStamm(m.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                                isStamm
                                  ? 'bg-yellow-50 text-yellow-700 border-yellow-300 shadow-2xs'
                                  : 'bg-white text-gray-400 border-gray-200 hover:text-yellow-600 hover:border-yellow-200'
                              }`}
                              title="Als Stammspieler setzen/entfernen"
                            >
                              <Star className="w-3.5 h-3.5" fill={isStamm ? 'currentColor' : 'none'} />
                              <span className="hidden sm:inline">Stamm</span>
                            </button>

                            {canManageCaptainsAndSub ? (
                              <button
                                type="button"
                                onClick={() => handleToggleCaptain(m.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                                  isCap
                                    ? 'bg-blue-50 text-blue-700 border-blue-300 shadow-2xs'
                                    : 'bg-white text-gray-400 border-gray-200 hover:text-blue-600 hover:border-blue-200'
                                }`}
                                title="Als Mannschaftsführer festlegen/entfernen"
                              >
                                <Shield className="w-3.5 h-3.5" fill={isCap ? 'currentColor' : 'none'} />
                                <span className="hidden sm:inline">MF</span>
                              </button>
                            ) : isCap ? (
                              <span
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border bg-blue-50 text-blue-700 border-blue-200"
                                title="Eingetragener Mannschaftsführer"
                              >
                                <Shield className="w-3.5 h-3.5" fill="currentColor" />
                                <span className="hidden sm:inline">MF</span>
                              </span>
                            ) : null}

                            {canRemoveThisMember && (
                              <button
                                type="button"
                                onClick={() => handleRemoveMemberFromTeam(m.id)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
                                title={
                                  isNewlyAdded
                                    ? 'Wieder aus der Auswahl entfernen'
                                    : `Mitglied komplett aus Team "${team.name}" entfernen`
                                }
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 2. OPTIONALER WHATSAPP-VERSENDER-ABGLEICH BEI MF-WECHSEL */}
          {canOfferReminderSenderSync && matchingCaptainUser && linkedSubscription && (
            <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={syncReminderSender}
                onChange={e => setSyncReminderSender(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
              />
              <div className="text-xs text-emerald-950 leading-relaxed">
                <div className="font-bold flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>WhatsApp-Erinnerungen im Kalender-Abo „{linkedSubscription.name}“ mit umstellen</span>
                </div>
                <p className="text-emerald-800 mt-0.5">
                  Zuständigkeit von <strong>{currentReminderSenderName}</strong> auf{' '}
                  <strong>{matchingCaptainUser.name}</strong> ändern
                  {captainChanged ? ' (neuer Mannschaftsführer).' : '.'}
                </p>
              </div>
            </label>
          )}

          {/* 3. TRANSPARENTE AUSWIRKUNGS-VORSCHAU */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 space-y-2.5 text-xs text-gray-800">
            <div className="font-bold text-blue-900">Was beim Speichern exakt passiert:</div>

            {(addedMemberIds.length > 0 || removedMemberIds.length > 0) && (
              <div className="flex items-start gap-2 pb-1">
                {removedMemberIds.length > 0 ? (
                  <UserMinus className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                ) : (
                  <UserPlus className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                )}
                <span>
                  <strong>Team-Zugehörigkeit ({team.name}):</strong>{' '}
                  {addedMemberIds.length > 0 && (
                    <>
                      <strong>{addedMemberIds.length}</strong>{' '}
                      {addedMemberIds.length === 1 ? 'Zugang wird' : 'Zugänge werden'} fest ins Team aufgenommen
                      {removedMemberIds.length > 0 ? '; ' : '.'}
                    </>
                  )}
                  {removedMemberIds.length > 0 && (
                    <>
                      <strong>{removedMemberIds.length}</strong>{' '}
                      {removedMemberIds.length === 1 ? 'Mitglied wird' : 'Mitglieder werden'} aus {team.name} entfernt
                      {!isNewSeasonStart
                        ? ` (bisherige Vorrunden-Einsätze bleiben erhalten; Zugriff auf nuScore-PINs von ${team.name} endet sofort).`
                        : '.'}
                    </>
                  )}
                </span>
              </div>
            )}

            {!linkedSubscription ? (
              <p className="text-gray-600">
                Kein Spielplan-Abo mit {team.name} verknüpft – es werden nur Stammspieler ({selectedStammIds.length}) und Mannschaftsführer aktualisiert.
              </p>
            ) : isNewSeasonStart ? (
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <Trash2 className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Alte Saison-Einteilungen löschen:</strong>{' '}
                    {transitionPreview.oldSeasonLineupIdsToDelete.length > 0 ? (
                      <>
                        <strong>{transitionPreview.oldSeasonLineupIdsToDelete.length}</strong> gespeicherte Spieltags-Akten (Vorrunde &amp; Rückrunde der Vorsaison) von {team.name} werden endgültig aus der Datenbank entfernt.
                      </>
                    ) : (
                      <>Keine alten Spieltags-Akten aus der Vorsaison mehr vorhanden.</>
                    )}
                  </span>
                </li>

                <li className="flex items-start gap-2">
                  <RefreshCw className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Neue Saison auf neuen Stamm ({selectedStammIds.length} Spieler):</strong>{' '}
                    {transitionPreview.rueckrundeToSmartMerge.length > 0 && (
                      <>
                        <strong>{transitionPreview.rueckrundeToSmartMerge.length}</strong> bereits angelegte Spiele der neuen Saison werden per Smart-Merge aktualisiert (vorab eingetragene DA/WEG-Meldungen &amp; Fahrdienste bleiben erhalten).{' '}
                      </>
                    )}
                    {transitionPreview.rueckrundeUnsavedDynamicCount > 0 && (
                      <>
                        <strong>{transitionPreview.rueckrundeUnsavedDynamicCount}</strong> neue Saison-Spiele im Kalender-Abo übernehmen automatisch den neuen Stammkader.
                      </>
                    )}
                    {transitionPreview.rueckrundeToSmartMerge.length === 0 &&
                      transitionPreview.rueckrundeUnsavedDynamicCount === 0 && (
                        <>
                          Sobald du im bestehenden Kalender-Abo „{linkedSubscription.name}“ die neuen Spieltermine der Saison einspielst, greift dort automatisch der neue Stammkader.
                        </>
                      )}
                  </span>
                </li>

                {transitionPreview.oldCalendarEventsStillInSubCount > 0 && (
                  <li className="flex items-start gap-2 text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Hinweis: Im Kalender-Abo „{linkedSubscription.name}“ liegen aktuell noch{' '}
                      <strong>{transitionPreview.oldCalendarEventsStillInSubCount}</strong> Termine aus der Vorsaison. Aktualisiere im Anschluss noch den ICS-Link im bestehenden Abo (und die nuScore-PINs unter Team-PINs).
                    </span>
                  </li>
                )}
              </ul>
            ) : (
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <Lock className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Vorrunde geschützt:</strong>{' '}
                    {transitionPreview.vorrundeToFreeze.length > 0 ? (
                      <>
                        <strong>{transitionPreview.vorrundeToFreeze.length}</strong> bisher offene Vorrunden-/Vergangenheits-Spiele werden mit dem alten Stammkader fest eingefroren
                      </>
                    ) : (
                      <>Alle bisherigen Vorrunden-Spiele besitzen bereits feste Einzel-Akten</>
                    )}
                    {transitionPreview.vorrundeAlreadySavedCount > 0 && (
                      <> ({transitionPreview.vorrundeAlreadySavedCount} gespeicherte Vorrunden-Spiele bleiben komplett unangetastet)</>
                    )}
                    .
                  </span>
                </li>

                <li className="flex items-start gap-2">
                  <RefreshCw className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Rückrunde auf neuen Stamm ({selectedStammIds.length} Spieler):</strong>{' '}
                    {transitionPreview.rueckrundeToSmartMerge.length > 0 && (
                      <>
                        <strong>{transitionPreview.rueckrundeToSmartMerge.length}</strong> bereits angelegte Rückrunden-Spiele werden per Smart-Merge auf den neuen Stammkader umgestellt – <strong>alle eingetragenen DA/WEG-Meldungen, Fahrer, Betreuer und Abfahrtszeiten bleiben zu 100 % erhalten</strong>.{' '}
                      </>
                    )}
                    {transitionPreview.rueckrundeUnsavedDynamicCount > 0 && (
                      <>
                        <strong>{transitionPreview.rueckrundeUnsavedDynamicCount}</strong> weitere offene Rückrunden-Spiele übernehmen automatisch den neuen Stammkader.
                      </>
                    )}
                    {transitionPreview.rueckrundeToSmartMerge.length === 0 &&
                      transitionPreview.rueckrundeUnsavedDynamicCount === 0 && (
                        <>Aktuell liegen noch keine zukünftigen Rückrunden-Termine im Kalender-Abo – sobald sie synchronisiert werden, greift automatisch der neue Stammkader.</>
                      )}
                  </span>
                </li>

                {transitionPreview.unavailableRespectCount > 0 && (
                  <li className="flex items-start gap-2 text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Bei <strong>{transitionPreview.unavailableRespectCount}</strong> Rückrunden-{transitionPreview.unavailableRespectCount === 1 ? 'Spiel' : 'Spielen'} hat ein neuer Stammspieler bereits <strong>WEG</strong> eingetragen und bleibt dort automatisch abgewählt.
                    </span>
                  </li>
                )}

                {transitionPreview.rueckrundeLockedCount > 0 && (
                  <li className="pt-1">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-amber-900 font-semibold">
                      <input
                        type="checkbox"
                        checked={includeLockedRr}
                        onChange={e => setIncludeLockedRr(e.target.checked)}
                        className="w-3.5 h-3.5 text-amber-600 border-gray-300 rounded"
                      />
                      <span>
                        Auch {transitionPreview.rueckrundeLockedCount} manuell versiegelte Rückrunden-Spiele (🔒) auf neuen Stammkader aktualisieren
                      </span>
                    </label>
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>

        {/* FOOTER */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-bold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
          >
            Abbrechen
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleExecuteTransition}
            className={`px-4 py-2 text-sm font-bold text-white rounded-lg shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50 ${
              isNewSeasonStart ? 'bg-amber-600 hover:bg-amber-700' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>
              {isSubmitting
                ? 'Wird gespeichert...'
                : isNewSeasonStart
                  ? 'Neue Saison jetzt starten'
                  : 'Rundenwechsel jetzt anwenden'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
// --- END OF FILE ---
