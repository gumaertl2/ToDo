// [2026-12-10] [08:48] - UX-IMPROVEMENT: Aufklappbare Admin-Anleitung um den Ablauf für den kompletten Sommer-Saisonwechsel (z. B. 26/27 -> 27/28 unter Erhalt der Team-/Kalender-/nuScore-Namen) ergänzt.
// [2026-12-09] [16:42] - UX-FEATURE: Aufklappbaren Admin-Spickzettel ("📖 Anleitung: Rundenwechsel in 4 Schritten") direkt im Ranglisten-Modal ergänzt.
// [2026-12-09] [15:50] - FEATURE & UX-SIMPLIFICATION: Steuerung der vereinsweit aktiven Rangliste ("✓ Aktuell" + Admin-Button "Als aktuelle Rangliste aktivieren" im Ansehen-Tab sowie Checkbox "Direkt als aktuelle Rangliste aktivieren" beim Import) inkl. sauberer Bereinigung abgemeldeter Spieler via 'buildRankingBatchUpdates'.
// [2026-12-09] [11:48] - UX-IMPROVEMENT: Im Ansehen-Tab werden keine leeren Zukunfts-Halbserien mehr angeboten (statisches Badge solange nur 1 Halbserie befüllt ist); neue/leere Ziel-Halbserien inkl. 1-Klick-Übernahme aus der Vorrunde liegen gebündelt im Admin-Import-Tab.
// [2026-12-09] [11:16] - FEATURE: Halbjahres-Auswahl ('Vorrunde 26/27', 'Rückrunde 26/27' usw.) für Ansehen, Copy-Paste-Import, 1-Klick-Übernahme aus der Vorperiode sowie gezieltes Löschen einzelner Halbserien via Batch-Update integriert.
// [2026-11-26] - FEATURE: Admin-Löschbutton im Ansehen-Tab zum gezielten Zurücksetzen der Erwachsenen- oder Jugend-Rangliste (inkl. Sicherheitsabfrage & isSaving-Guard) ergänzt.
// [2026-11-25] - UX-IMPROVEMENT: Automatisches Zurücksetzen entfallener Ränge (ohne Checkbox), manuelle Dropdown-Zuordnung für unbekannte Namen direkt in der Vorschau und sauberer Scrollbalken-Abstand.
// [2026-11-25] - FEATURE: In-App Ranglisten-Modal (Erwachsene & Jugend) inkl. Copy-Paste-Import aus click-TT mit Live-Vorschau und Änderungs-Abgleich.
// src/features/Users/components/RankingOverviewModal.tsx
import React, { useMemo, useState } from 'react';
import { X, Award, ClipboardPaste, CheckCircle2, Search, Users, Save, Trash2, Copy, Calendar, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { useClubStore } from '../../../store/useClubStore';
import type { Helper } from '../../../core/types/models';
import {
  buildRankingBatchUpdates,
  comparePeriodKeys,
  compareRankStrings,
  formatPeriodLabel,
  formatPeriodShortLabel,
  getActiveRankingPeriod,
  getCurrentDefaultPeriodKey,
  getHelperRank,
  getPopulatedPeriods,
  getSelectablePeriods,
  matchRankingEntriesToHelpers,
  parseClickTtRankingText,
  parseRankParts,
  type CategoryRankingUpdateStep,
  type RankingCategory,
  type RankingPeriodKey
} from '../utils/rankingUtils';

interface RankingOverviewModalProps {
  onClose: () => void;
  initialCategory?: RankingCategory;
  canManage?: boolean;
}

export const RankingOverviewModal: React.FC<RankingOverviewModalProps> = ({
  onClose,
  initialCategory = 'ADULT',
  canManage = false
}) => {
  const { helpers, updateHelpersBulk, user, roleProfiles } = useClubStore();

  const isAllowedToManage = useMemo(() => {
    if (canManage) return true;
    const profile = roleProfiles.find(p => p.id === user?.roleProfileId);
    return !!(user?.permissions?.manageMitglieder || profile?.permissions?.manageMitglieder || profile?.id === 'pro-admin');
  }, [canManage, user, roleProfiles]);

  const clubActiveAdultPeriod = useMemo(() => getActiveRankingPeriod(helpers, 'ADULT'), [helpers]);
  const clubActiveYouthPeriod = useMemo(() => getActiveRankingPeriod(helpers, 'YOUTH'), [helpers]);

  const [activeTab, setActiveTab] = useState<'VIEW' | 'IMPORT'>('VIEW');
  const [viewCategory, setViewCategory] = useState<RankingCategory>(initialCategory);
  const [searchTerm, setSearchTerm] = useState('');

  // Ansehen-State: startet immer auf der aktuell gültigen Rangliste
  const [viewAdultPeriod, setViewAdultPeriod] = useState<RankingPeriodKey>(() => {
    return clubActiveAdultPeriod || getCurrentDefaultPeriodKey();
  });
  const [viewYouthPeriod, setViewYouthPeriod] = useState<RankingPeriodKey>(() => {
    return clubActiveYouthPeriod || getCurrentDefaultPeriodKey();
  });

  // Import-State: Ziel-Halbserie getrennt für Erwachsene und Jugend + Aktivierungs-Option
  const [importAdultPeriod, setImportAdultPeriod] = useState<RankingPeriodKey>(() => {
    return clubActiveAdultPeriod || getCurrentDefaultPeriodKey();
  });
  const [importYouthPeriod, setImportYouthPeriod] = useState<RankingPeriodKey>(() => {
    return clubActiveYouthPeriod || getCurrentDefaultPeriodKey();
  });
  const [activateOnImport, setActivateOnImport] = useState<boolean>(true);

  // Import-Textfelder für Erwachsene & Jugend
  const [adultPasteText, setAdultPasteText] = useState('');
  const [youthPasteText, setYouthPasteText] = useState('');
  const [manualAdultMatches, setManualAdultMatches] = useState<Record<string, string>>({});
  const [manualYouthMatches, setManualYouthMatches] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const activePeriod = viewCategory === 'YOUTH' ? viewYouthPeriod : viewAdultPeriod;
  const clubActiveForViewCategory = viewCategory === 'YOUTH' ? clubActiveYouthPeriod : clubActiveAdultPeriod;

  const setActivePeriod = (period: RankingPeriodKey) => {
    if (viewCategory === 'YOUTH') {
      setViewYouthPeriod(period);
    } else {
      setViewAdultPeriod(period);
    }
  };

  const adultPopulatedPeriods = useMemo(() => getPopulatedPeriods(helpers, 'ADULT'), [helpers]);
  const youthPopulatedPeriods = useMemo(() => getPopulatedPeriods(helpers, 'YOUTH'), [helpers]);

  // Optionen für den Ansehen-Tab: ausschließlich befüllte Halbserien (keine "(leer)"-Einträge!)
  const viewAdultOptions = useMemo(() => {
    const set = new Set<string>(adultPopulatedPeriods);
    if (adultPopulatedPeriods.length === 0) set.add(viewAdultPeriod);
    return Array.from(set).sort(comparePeriodKeys);
  }, [adultPopulatedPeriods, viewAdultPeriod]);

  const viewYouthOptions = useMemo(() => {
    const set = new Set<string>(youthPopulatedPeriods);
    if (youthPopulatedPeriods.length === 0) set.add(viewYouthPeriod);
    return Array.from(set).sort(comparePeriodKeys);
  }, [youthPopulatedPeriods, viewYouthPeriod]);

  // Optionen für den Import-Tab (inkl. neuer Halbserien wie Rückrunde 26/27, Vorrunde 27/28)
  const adultPeriodOptions = useMemo(
    () => getSelectablePeriods(helpers, 'ADULT', importAdultPeriod),
    [helpers, importAdultPeriod]
  );
  const youthPeriodOptions = useMemo(
    () => getSelectablePeriods(helpers, 'YOUTH', importYouthPeriod),
    [helpers, importYouthPeriod]
  );

  const countForPeriod = (category: RankingCategory, period: RankingPeriodKey): number => {
    return helpers.filter(h => !!parseRankParts(getHelperRank(h, category, period))).length;
  };

  const getPreviousPopulatedPeriod = (category: RankingCategory, currentPeriod: RankingPeriodKey): RankingPeriodKey | undefined => {
    const populated = category === 'YOUTH' ? youthPopulatedPeriods : adultPopulatedPeriods;
    const earlier = populated.filter(p => comparePeriodKeys(p, currentPeriod) < 0);
    return earlier.length > 0 ? earlier[earlier.length - 1] : undefined;
  };

  const previousViewPeriod = useMemo(
    () => getPreviousPopulatedPeriod(viewCategory, activePeriod),
    [viewCategory, activePeriod, adultPopulatedPeriods, youthPopulatedPeriods]
  );

  const sortedHelperOptions = useMemo(() => {
    return [...helpers].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de'));
  }, [helpers]);

  const adultRankedHelpers = useMemo(() => {
    return helpers
      .filter(h => !!parseRankParts(getHelperRank(h, 'ADULT', viewAdultPeriod)))
      .sort((a, b) =>
        compareRankStrings(getHelperRank(a, 'ADULT', viewAdultPeriod), getHelperRank(b, 'ADULT', viewAdultPeriod))
      );
  }, [helpers, viewAdultPeriod]);

  const youthRankedHelpers = useMemo(() => {
    return helpers
      .filter(h => !!parseRankParts(getHelperRank(h, 'YOUTH', viewYouthPeriod)))
      .sort((a, b) =>
        compareRankStrings(getHelperRank(a, 'YOUTH', viewYouthPeriod), getHelperRank(b, 'YOUTH', viewYouthPeriod))
      );
  }, [helpers, viewYouthPeriod]);

  const visibleHelpers = useMemo(() => {
    const base = viewCategory === 'YOUTH' ? youthRankedHelpers : adultRankedHelpers;
    const term = searchTerm.trim().toLowerCase();
    if (!term) return base;
    return base.filter(
      h =>
        (h.name || '').toLowerCase().includes(term) ||
        (h.alias || '').toLowerCase().includes(term) ||
        (getHelperRank(h, viewCategory, activePeriod) || '').toLowerCase().includes(term)
    );
  }, [viewCategory, adultRankedHelpers, youthRankedHelpers, searchTerm, activePeriod]);

  const adultComparisonPeriod = useMemo(
    () => getPreviousPopulatedPeriod('ADULT', importAdultPeriod),
    [importAdultPeriod, adultPopulatedPeriods]
  );
  const youthComparisonPeriod = useMemo(
    () => getPreviousPopulatedPeriod('YOUTH', importYouthPeriod),
    [importYouthPeriod, youthPopulatedPeriods]
  );

  const adultPreview = useMemo(() => {
    const parsed = parseClickTtRankingText(adultPasteText);
    return matchRankingEntriesToHelpers(parsed, helpers, 'ADULT', importAdultPeriod, adultComparisonPeriod).map(item => {
      if (item.matchedHelper) return item;
      const manualId = manualAdultMatches[item.rank];
      const manualHelper = manualId ? helpers.find(h => h.id === manualId) : undefined;
      if (!manualHelper) return item;
      const previousRank = getHelperRank(manualHelper, 'ADULT', importAdultPeriod);
      const comparisonRank = adultComparisonPeriod
        ? getHelperRank(manualHelper, 'ADULT', adultComparisonPeriod)
        : previousRank;
      return {
        ...item,
        matchedHelper: manualHelper,
        previousRank,
        comparisonRank,
        status: previousRank === item.rank ? ('UNCHANGED' as const) : previousRank ? ('CHANGED' as const) : ('NEW' as const)
      };
    });
  }, [adultPasteText, helpers, manualAdultMatches, importAdultPeriod, adultComparisonPeriod]);

  const youthPreview = useMemo(() => {
    const parsed = parseClickTtRankingText(youthPasteText);
    return matchRankingEntriesToHelpers(parsed, helpers, 'YOUTH', importYouthPeriod, youthComparisonPeriod).map(item => {
      if (item.matchedHelper) return item;
      const manualId = manualYouthMatches[item.rank];
      const manualHelper = manualId ? helpers.find(h => h.id === manualId) : undefined;
      if (!manualHelper) return item;
      const previousRank = getHelperRank(manualHelper, 'YOUTH', importYouthPeriod);
      const comparisonRank = youthComparisonPeriod
        ? getHelperRank(manualHelper, 'YOUTH', youthComparisonPeriod)
        : previousRank;
      return {
        ...item,
        matchedHelper: manualHelper,
        previousRank,
        comparisonRank,
        status: previousRank === item.rank ? ('UNCHANGED' as const) : previousRank ? ('CHANGED' as const) : ('NEW' as const)
      };
    });
  }, [youthPasteText, helpers, manualYouthMatches, importYouthPeriod, youthComparisonPeriod]);

  const pendingImportPayloads = useMemo<Helper[]>(() => {
    const steps: CategoryRankingUpdateStep[] = [];

    if (adultPreview.length > 0) {
      const adultMap = new Map<string, string | null>();
      adultPreview.forEach(item => {
        if (item.matchedHelper) {
          adultMap.set(item.matchedHelper.id, item.rank);
        }
      });
      helpers.forEach(h => {
        if (getHelperRank(h, 'ADULT', importAdultPeriod) && !adultMap.has(h.id)) {
          adultMap.set(h.id, null);
        }
      });
      if (adultMap.size > 0) {
        steps.push({
          category: 'ADULT',
          periodUpdates: { periodKey: importAdultPeriod, rankByHelperId: adultMap },
          activateUpdatedPeriod: activateOnImport
        });
      }
    }

    if (youthPreview.length > 0) {
      const youthMap = new Map<string, string | null>();
      youthPreview.forEach(item => {
        if (item.matchedHelper) {
          youthMap.set(item.matchedHelper.id, item.rank);
        }
      });
      helpers.forEach(h => {
        if (getHelperRank(h, 'YOUTH', importYouthPeriod) && !youthMap.has(h.id)) {
          youthMap.set(h.id, null);
        }
      });
      if (youthMap.size > 0) {
        steps.push({
          category: 'YOUTH',
          periodUpdates: { periodKey: importYouthPeriod, rankByHelperId: youthMap },
          activateUpdatedPeriod: activateOnImport
        });
      }
    }

    if (steps.length === 0) return [];
    return buildRankingBatchUpdates(helpers, steps);
  }, [adultPreview, youthPreview, helpers, importAdultPeriod, importYouthPeriod, activateOnImport]);

  const handleApplyImport = async () => {
    if (pendingImportPayloads.length === 0 || isSaving) return;
    setIsSaving(true);
    setSaveFeedback(null);

    try {
      const res = await updateHelpersBulk(pendingImportPayloads);
      if (!res.success) {
        throw res.error || new Error('Batch-Update fehlgeschlagen');
      }

      if (adultPreview.length > 0) setViewAdultPeriod(importAdultPeriod);
      if (youthPreview.length > 0) setViewYouthPeriod(importYouthPeriod);

      const targetPeriodLabel =
        adultPreview.length > 0 && youthPreview.length > 0 && importAdultPeriod !== importYouthPeriod
          ? `${formatPeriodLabel(importAdultPeriod)} / ${formatPeriodLabel(importYouthPeriod)}`
          : formatPeriodLabel(adultPreview.length > 0 ? importAdultPeriod : importYouthPeriod);

      const activeSuffix = activateOnImport ? ' (jetzt als aktuelle Rangliste aktiv)' : ' (im Archiv vorbereitet)';

      setSaveFeedback(
        `✓ ${pendingImportPayloads.length} ${pendingImportPayloads.length === 1 ? 'Mitglied' : 'Mitglieder'} für ${targetPeriodLabel} gespeichert${activeSuffix}.`
      );
      setAdultPasteText('');
      setYouthPasteText('');
      setManualAdultMatches({});
      setManualYouthMatches({});
      setActiveTab('VIEW');
    } catch (err) {
      console.error('Fehler beim Speichern der Rangliste:', err);
      setSaveFeedback('⚠️ Fehler beim Speichern. Bitte erneut versuchen.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleActivatePeriod = async (category: RankingCategory, periodToActivate: RankingPeriodKey) => {
    if (!isAllowedToManage || isSaving) return;
    setIsSaving(true);
    setSaveFeedback(null);

    try {
      const payloads = buildRankingBatchUpdates(helpers, [
        {
          category,
          explicitActivePeriod: periodToActivate
        }
      ]);

      if (payloads.length > 0) {
        const res = await updateHelpersBulk(payloads);
        if (!res.success) throw res.error || new Error('Aktivierung fehlgeschlagen');
      }

      const categoryLabel = category === 'YOUTH' ? 'Jugend-Rangliste' : 'Erwachsenen-Rangliste';
      setSaveFeedback(
        `✓ "${formatPeriodLabel(periodToActivate)}" ist jetzt die aktuelle ${categoryLabel} für alle Sortierungen.`
      );
    } catch (err) {
      console.error('Fehler beim Aktivieren der Rangliste:', err);
      setSaveFeedback('⚠️ Fehler beim Aktivieren der Rangliste.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyFromPreviousPeriod = async (
    category: RankingCategory,
    sourcePeriod: RankingPeriodKey,
    targetPeriod: RankingPeriodKey
  ) => {
    if (!isAllowedToManage || isSaving) return;
    const sourceHelpers = helpers.filter(h => !!parseRankParts(getHelperRank(h, category, sourcePeriod)));
    if (sourceHelpers.length === 0) return;

    const categoryLabel = category === 'YOUTH' ? 'Jugend-Rangliste' : 'Erwachsenen-Rangliste';
    const activationHint = activateOnImport
      ? '\n\nSie wird dabei direkt als aktuelle Rangliste aktiviert.'
      : '\n\nSie wird zunächst nur im Archiv vorbereitet (aktuelle Sortierung bleibt unverändert).';
    if (
      !window.confirm(
        `Möchtest du alle ${sourceHelpers.length} Einträge der ${categoryLabel} aus "${formatPeriodLabel(sourcePeriod)}" als Basis in "${formatPeriodLabel(targetPeriod)}" übernehmen?${activationHint}`
      )
    ) {
      return;
    }

    setIsSaving(true);
    setSaveFeedback(null);
    try {
      const copyMap = new Map<string, string | null>();
      sourceHelpers.forEach(h => {
        copyMap.set(h.id, getHelperRank(h, category, sourcePeriod) || null);
      });
      helpers.forEach(h => {
        if (!copyMap.has(h.id) && getHelperRank(h, category, targetPeriod)) {
          copyMap.set(h.id, null);
        }
      });

      const payloads = buildRankingBatchUpdates(helpers, [
        {
          category,
          periodUpdates: { periodKey: targetPeriod, rankByHelperId: copyMap },
          activateUpdatedPeriod: activateOnImport
        }
      ]);

      if (payloads.length > 0) {
        const res = await updateHelpersBulk(payloads);
        if (!res.success) throw res.error || new Error('Kopieren fehlgeschlagen');
      }

      if (category === 'YOUTH') setViewYouthPeriod(targetPeriod);
      else setViewAdultPeriod(targetPeriod);
      setViewCategory(category);
      setActiveTab('VIEW');

      setSaveFeedback(
        `✓ ${sourceHelpers.length} Einträge aus ${formatPeriodLabel(sourcePeriod)} in ${formatPeriodLabel(targetPeriod)} übernommen${activateOnImport ? ' (jetzt aktiv)' : ' (im Archiv)'}.`
      );
    } catch (err) {
      console.error('Fehler beim Kopieren der Rangliste:', err);
      setSaveFeedback('⚠️ Fehler beim Übernehmen der Rangliste.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearCategoryRanking = async (category: RankingCategory) => {
    if (!isAllowedToManage || isSaving) return;
    const targetPeriod = category === 'YOUTH' ? viewYouthPeriod : viewAdultPeriod;
    const targets = category === 'YOUTH' ? youthRankedHelpers : adultRankedHelpers;
    if (targets.length === 0) return;

    const categoryLabel = category === 'YOUTH' ? 'Jugend-Rangliste' : 'Erwachsenen-Rangliste';
    const periodLabel = formatPeriodLabel(targetPeriod);
    if (
      !window.confirm(
        `Möchtest du wirklich alle ${targets.length} Einträge von "${periodLabel}" (${categoryLabel}) löschen?\n\nAndere gespeicherte Halbserien bleiben vollständig erhalten.`
      )
    ) {
      return;
    }

    setIsSaving(true);
    setSaveFeedback(null);

    try {
      const clearMap = new Map<string, string | null>();
      targets.forEach(t => clearMap.set(t.id, null));

      const payloads = buildRankingBatchUpdates(helpers, [
        {
          category,
          periodUpdates: { periodKey: targetPeriod, rankByHelperId: clearMap }
        }
      ]);

      if (payloads.length > 0) {
        const res = await updateHelpersBulk(payloads);
        if (!res.success) throw res.error || new Error('Löschen fehlgeschlagen');
      }

      // Falls andere befüllte Halbserien verbleiben, automatisch auf die aktive bzw. neueste verbleibende wechseln
      const remainingPeriods = (category === 'YOUTH' ? youthPopulatedPeriods : adultPopulatedPeriods).filter(
        p => p !== targetPeriod
      );
      if (remainingPeriods.length > 0) {
        const currentClubActive = category === 'YOUTH' ? clubActiveYouthPeriod : clubActiveAdultPeriod;
        const fallbackPeriod =
          currentClubActive && currentClubActive !== targetPeriod && remainingPeriods.includes(currentClubActive)
            ? currentClubActive
            : remainingPeriods[remainingPeriods.length - 1];
        if (category === 'YOUTH') setViewYouthPeriod(fallbackPeriod);
        else setViewAdultPeriod(fallbackPeriod);
      }

      setSaveFeedback(`✓ ${categoryLabel} "${periodLabel}" (${targets.length} Einträge) wurde gelöscht.`);
    } catch (err) {
      console.error('Fehler beim Löschen der Rangliste:', err);
      setSaveFeedback('⚠️ Fehler beim Löschen der Rangliste. Bitte erneut versuchen.');
    } finally {
      setIsSaving(false);
    }
  };

  const activeViewPeriodOptions = viewCategory === 'YOUTH' ? viewYouthOptions : viewAdultOptions;
  const activeViewCount = viewCategory === 'YOUTH' ? youthRankedHelpers.length : adultRankedHelpers.length;
  const isViewingActivePeriod = Boolean(
    clubActiveForViewCategory && activePeriod === clubActiveForViewCategory && activeViewCount > 0
  );
  const canActivateViewedPeriod = Boolean(
    isAllowedToManage && activeViewCount > 0 && activePeriod !== clubActiveForViewCategory
  );

  return (
    <div className="fixed inset-0 bg-black/55 z-[120] flex items-center justify-center p-2 sm:p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="p-4 sm:p-5 border-b border-gray-200 bg-gray-50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-gray-900 truncate">Vereins-Rangliste</h2>
              <p className="text-xs text-gray-500 truncate">
                {formatPeriodLabel(activePeriod)}
                {activeViewCount > 0 ? (isViewingActivePeriod ? ' (Aktuell)' : ' (Archiv)') : ''} · Erwachsene ({adultRankedHelpers.length}) · Jugend ({youthRankedHelpers.length})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAllowedToManage && (
              <div className="flex bg-gray-200/80 p-0.5 rounded-lg border border-gray-200">
                <button
                  type="button"
                  onClick={() => setActiveTab('VIEW')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === 'VIEW' ? 'bg-white text-blue-600 shadow-2xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Ansehen</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('IMPORT')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === 'IMPORT' ? 'bg-white text-blue-600 shadow-2xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Importieren</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-white">
          {saveFeedback && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveFeedback}</span>
            </div>
          )}

          {isAllowedToManage && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/60 overflow-hidden">
              <button
                type="button"
                onClick={() => setIsGuideOpen(prev => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-amber-950 hover:bg-amber-100/60 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Anleitung: Rundenwechsel (Winter) &amp; Neue Saison (Sommer)</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 shrink-0">
                  {isGuideOpen ? 'Einklappen' : 'Anzeigen'}
                  {isGuideOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {isGuideOpen && (
                <div className="px-3.5 pb-3.5 pt-2 border-t border-amber-200/80 bg-white text-xs text-gray-700 space-y-2.5 leading-relaxed">
                  <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5">
                    <strong>Empfohlener Zeitpunkt:</strong> Direkt <strong>nach dem letzten Spieltag der Vorrunde</strong> – dann kannst du alle Schritte inkl. Team-Abgängen und MF-Wechsel in einem Rutsch erledigen (Schritt 4 entfällt dann).
                  </p>

                  <ol className="list-decimal pl-4 space-y-2">
                    <li>
                      <strong className="text-gray-900">Neue Rangliste einspielen &amp; aktivieren (Reiter „Importieren“):</strong>{' '}
                      Ziel-Halbserie wählen (z. B. <em>Rückrunde 26/27</em>), Tabelle aus click-TT / myTischtennis kopieren, einfügen und mit gesetztem Haken <strong>„Direkt als aktuelle Rangliste aktivieren“</strong> speichern. Damit sortiert die gesamte App sofort nach den neuen Rängen (abgemeldete Spieler stehen automatisch ohne Rang am Ende; die alte Vorrunden-Liste bleibt im Archiv erhalten).
                    </li>
                    <li>
                      <strong className="text-gray-900">Mannschafts-Zugehörigkeiten prüfen (Mitglieder → Team-Filter):</strong>{' '}
                      Im Reiter <strong>Mitglieder</strong> die Spalte <code className="bg-gray-100 px-1 py-0.5 rounded">NAME</code> per Klick auf <strong>RANGLISTE</strong> sortieren und im Dropdown <strong>Alle Teams...</strong> nacheinander jede Mannschaft (<em>H1</em>, <em>H2</em>…) auswählen. Über die <strong>blauen Checkboxen links</strong> festlegen, wer in der neuen Runde überhaupt zum Gesamtkader (Stamm + Bank/Ersatz) gehört (Zugänge anhaken, Komplett-Abgänge abwählen).
                      <span className="block text-[11px] text-gray-500 mt-0.5">
                        Hinweis bei noch laufender Vorrunde: Spieler ohne Admin-Recht erst nach ihrem letzten Vorrundenspiel ganz aus dem alten Team abwählen, damit sie bis dahin Zugriff auf die nuScore-PINs und die Saison-Übersicht des alten Teams behalten.
                      </span>
                    </li>
                    <li>
                      <strong className="text-gray-900">Rundenwechsel pro Mannschaft durchführen (Teams &amp; Gruppen → „Rundenwechsel“):</strong>{' '}
                      Im Reiter <strong>Teams &amp; Gruppen</strong> nicht direkt die kleinen ⭐-Sterne auf der Team-Kachel ändern, sondern auf den gelben Button <strong>„Rundenwechsel (Rückrunde …)“</strong> klicken. Dort die neuen <strong>⭐ Stammspieler</strong> (alle übrigen Teammitglieder ohne ⭐ sind automatisch Bank/Ersatz) und ggf. den neuen <strong>🛡️ Mannschaftsführer (MF)</strong> wählen und speichern. Alle Vorrunden-Spiele (auch noch ausstehende) werden mit dem alten Stamm eingefroren; alle Rückrunden-Spiele werden unter Erhalt sämtlicher <code className="bg-gray-100 px-1 py-0.5 rounded">DA</code>/<code className="bg-gray-100 px-1 py-0.5 rounded">WEG</code>-Meldungen, Fahrer, Betreuer und Abfahrtszeiten auf den neuen Stammkader umgestellt.
                    </li>
                    <li>
                      <strong className="text-gray-900">Optional bei Vorab-Planung – Alte Rangliste vorübergehend wieder aktivieren:</strong>{' '}
                      Falls die Rückrunde schon vor Ende der Vorrunde geplant wurde und bis zum letzten Vorrundenspiel noch nach der alten Vorrunden-Rangliste sortiert werden soll (oder der MF erst später wechselt): Hier unter <strong>Ansehen</strong> die <em>Vorrunde</em> auswählen und auf <strong>„Als aktuelle Rangliste aktivieren“</strong> klicken. Nach dem letzten Vorrundenspiel einfach wieder auf die <em>Rückrunde</em> zurückschalten (und ggf. über 🛡️ auf der Team-Kachel oder unter <em>Team → Einstellungen → Rundenwechsel öffnen</em> den MF anpassen).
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
                      <li><strong>Team-Zugehörigkeiten &amp; „Neue Saison starten“:</strong> Unter <em>Mitglieder</em> per Team-Filter die Kader prüfen und anschließend unter <em>Teams &amp; Gruppen</em> pro Mannschaft auf <strong>„Neue Saison starten (Vorrunde …)“</strong> klicken – nach einer Sicherheitswarnung löscht die App automatisch alle alten Aufstellungen/Fahrdienste der Vorsaison aus der Datenbank und richtet den neuen Stammkader &amp; MF ein.</li>
                    </ol>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'VIEW' ? (
            <div className="space-y-4">
              {/* Umschalter Erwachsene / Jugend + Halbserien-Wahl + Aktiv-Status + Suche */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex bg-gray-100 p-1 rounded-xl w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setViewCategory('ADULT')}
                      className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                        viewCategory === 'ADULT' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      Erwachsene ({adultRankedHelpers.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewCategory('YOUTH')}
                      className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                        viewCategory === 'YOUTH' ? 'bg-white text-purple-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      Jugend ({youthRankedHelpers.length})
                    </button>
                  </div>

                  {/* Halbserien-Anzeige: ruhiges Badge bei nur 1 vorhandener Liste, Dropdown erst ab >= 2 befüllten Halbserien */}
                  {activeViewPeriodOptions.length > 1 ? (
                    <div className="relative flex items-center w-full sm:w-auto">
                      <Calendar className="w-3.5 h-3.5 text-amber-600 absolute left-2.5 pointer-events-none" />
                      <select
                        value={activePeriod}
                        onChange={e => setActivePeriod(e.target.value)}
                        className="w-full sm:w-auto pl-8 pr-7 py-1.5 text-xs sm:text-sm font-bold bg-amber-50/80 border border-amber-200 text-amber-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
                        title="Gespeicherte Halbserie auswählen"
                      >
                        {activeViewPeriodOptions.map(period => {
                          const cnt = countForPeriod(viewCategory, period);
                          const isClubActive = period === clubActiveForViewCategory;
                          return (
                            <option key={period} value={period}>
                              {formatPeriodLabel(period)} ({cnt}){isClubActive ? ' · Aktuell' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-50/80 border border-amber-200 text-amber-900 rounded-xl">
                      <Calendar className="w-3.5 h-3.5 text-amber-600" />
                      {formatPeriodLabel(activePeriod)}
                    </span>
                  )}

                  {isViewingActivePeriod && (
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl"
                      title="Diese Rangliste wird aktuell überall in der App für Sortierungen verwendet"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Aktuell</span>
                    </span>
                  )}

                  {canActivateViewedPeriod && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleActivatePeriod(viewCategory, activePeriod)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-colors shadow-2xs disabled:opacity-50"
                      title="Diese Halbserie als aktuelle Rangliste für alle Sortierungen in der App aktivieren"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Als aktuelle Rangliste aktivieren</span>
                    </button>
                  )}
                </div>

                <div className="relative flex-1 sm:max-w-xs">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Spieler oder Rang suchen..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-8 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {visibleHelpers.length === 0 ? (
                <div className="text-center py-12 px-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  <Award className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-gray-700">
                    {searchTerm
                      ? 'Keine passenden Spieler gefunden.'
                      : `Für "${formatPeriodLabel(activePeriod)}" ist noch keine ${viewCategory === 'YOUTH' ? 'Jugend' : 'Erwachsenen'}-Rangliste hinterlegt.`}
                  </p>
                  {isAllowedToManage && !searchTerm && (
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                      {previousViewPeriod && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleCopyFromPreviousPeriod(viewCategory, previousViewPeriod, activePeriod)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-gray-700 border border-gray-300 text-xs font-bold rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
                        >
                          <Copy className="w-3.5 h-3.5 text-blue-600" />
                          Aus {formatPeriodLabel(previousViewPeriod)} übernehmen
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveTab('IMPORT')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <ClipboardPaste className="w-3.5 h-3.5" />
                        Jetzt aus click-TT einfügen
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider w-32">
                          Rang
                        </th>
                        <th className="px-4 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                          Spieler
                        </th>
                        <th className="px-4 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                          Alias
                        </th>
                        <th className="px-4 py-2.5 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">
                          Zweit-Rang
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {visibleHelpers.map(h => {
                        const mainRank = getHelperRank(h, viewCategory, activePeriod);
                        const prevPeriodRank = previousViewPeriod
                          ? getHelperRank(h, viewCategory, previousViewPeriod)
                          : undefined;
                        const secondaryCategory: RankingCategory = viewCategory === 'YOUTH' ? 'ADULT' : 'YOUTH';
                        const secondaryPopulated =
                          secondaryCategory === 'YOUTH' ? youthPopulatedPeriods : adultPopulatedPeriods;
                        const secondaryClubActive =
                          secondaryCategory === 'YOUTH' ? clubActiveYouthPeriod : clubActiveAdultPeriod;
                        const secondaryPeriod = secondaryPopulated.includes(activePeriod)
                          ? activePeriod
                          : secondaryClubActive;
                        const secondaryRank = secondaryPeriod
                          ? getHelperRank(h, secondaryCategory, secondaryPeriod)
                          : undefined;
                        const secondaryLabel = viewCategory === 'YOUTH' ? 'Erw.' : 'Jug.';
                        return (
                          <tr key={h.id} className="hover:bg-blue-50/40 transition-colors">
                            <td className="px-4 py-2 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-extrabold font-mono ${
                                    viewCategory === 'YOUTH'
                                      ? 'bg-purple-100 text-purple-800'
                                      : 'bg-blue-100 text-blue-800'
                                  }`}
                                >
                                  {mainRank}
                                </span>
                                {previousViewPeriod && prevPeriodRank && prevPeriodRank !== mainRank && (
                                  <span
                                    className="text-[10px] font-mono text-gray-400"
                                    title={`${formatPeriodLabel(previousViewPeriod)}: ${prevPeriodRank}`}
                                  >
                                    ({formatPeriodShortLabel(previousViewPeriod)}: {prevPeriodRank})
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-2 text-sm font-bold text-gray-900">{h.name}</td>
                            <td className="px-4 py-2 text-xs font-semibold text-gray-500 hidden sm:table-cell">
                              {h.alias}
                            </td>
                            <td className="px-4 py-2 text-right whitespace-nowrap">
                              {secondaryRank ? (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-600 font-mono">
                                  {secondaryLabel} {secondaryRank}
                                </span>
                              ) : (
                                <span className="text-xs text-gray-300">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 leading-relaxed">
                <strong>So funktioniert&apos;s:</strong> Wähle die <strong>Ziel-Halbserie</strong> (z. B. <em>Rückrunde 26/27</em>) und füge die Tabelle aus click-TT / myTischtennis unter <em>Mannschaftsmeldungen</em> (<kbd className="px-1 py-0.5 bg-white border border-blue-200 rounded">Cmd+C</kbd>) unten ein. Bestehende Ranglisten anderer Halbserien (z. B. <em>Vorrunde 26/27</em>) bleiben im Archiv erhalten.
              </div>

              {/* Option: Direkt als aktuelle Rangliste aktivieren vs. nur im Archiv vorbereiten */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activateOnImport}
                  onChange={e => setActivateOnImport(e.target.checked)}
                  className="mt-0.5 w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 cursor-pointer"
                />
                <div className="text-xs text-emerald-950 leading-snug">
                  <span className="font-bold">Direkt als aktuelle Rangliste aktivieren</span>
                  <p className="text-emerald-800 mt-0.5">
                    {activateOnImport
                      ? 'Alle Sortierungen in der App (Mitglieder, Teams, Saisonplanung, Kalender) nutzen sofort diese neue Rangliste; abgemeldete Spieler werden automatisch ohne aktiven Rang ans Ende sortiert.'
                      : 'Die Liste wird zunächst nur im Archiv gespeichert – aktuelle Sortierungen und Rundenwechsel-Hinweise ändern sich erst, wenn du sie im Reiter „Ansehen“ aktivierst.'}
                  </p>
                </div>
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* FELD 1: ERWACHSENE */}
                <div className="border border-gray-200 rounded-xl p-3.5 bg-gray-50/50 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-blue-900">1. Rangliste Erwachsene</h3>
                    <select
                      value={importAdultPeriod}
                      onChange={e => setImportAdultPeriod(e.target.value)}
                      className="text-xs font-bold bg-white border border-blue-200 text-blue-900 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
                      title="Ziel-Halbserie für Erwachsene"
                    >
                      {adultPeriodOptions.map(p => {
                        const cnt = countForPeriod('ADULT', p);
                        const isClubActive = p === clubActiveAdultPeriod && cnt > 0;
                        return (
                          <option key={p} value={p}>
                            {formatPeriodLabel(p)} {cnt > 0 ? `(${cnt}${isClubActive ? ' · Aktuell' : ''})` : '(neu)'}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {countForPeriod('ADULT', importAdultPeriod) > 0 ? (
                    <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      <strong>{formatPeriodLabel(importAdultPeriod)}</strong> enthält bereits{' '}
                      {countForPeriod('ADULT', importAdultPeriod)} Einträge. Für eine neue Halbserie oben umschalten.
                    </div>
                  ) : adultComparisonPeriod ? (
                    <div className="flex items-center justify-between gap-2 bg-white border border-blue-200 rounded-lg px-2.5 py-1.5">
                      <span className="text-[11px] text-gray-600">
                        Unveränderte Meldung?
                      </span>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleCopyFromPreviousPeriod('ADULT', adultComparisonPeriod, importAdultPeriod)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:text-blue-900 disabled:opacity-50"
                      >
                        <Copy className="w-3 h-3" />
                        1:1 aus {formatPeriodLabel(adultComparisonPeriod)} übernehmen
                      </button>
                    </div>
                  ) : null}

                  {adultPreview.length > 0 && (() => {
                    const matchedCount = adultPreview.filter(i => !!i.matchedHelper).length;
                    const allMatched = matchedCount === adultPreview.length;
                    return (
                      <div className="flex justify-end">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            allMatched
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {matchedCount} / {adultPreview.length} erkannt
                        </span>
                      </div>
                    );
                  })()}

                  <textarea
                    value={adultPasteText}
                    onChange={e => setAdultPasteText(e.target.value)}
                    rows={5}
                    placeholder={'Hier Tabelle aus click-TT einfügen...\nz. B.\n1.1\t1493\tMax Ertl\n1.2\t1490\tDirk Klapproth'}
                    className="w-full p-2.5 text-xs font-mono border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />

                  {adultPreview.length > 0 && (
                    <div className="max-h-52 overflow-y-auto border border-gray-200 rounded-lg bg-white divide-y divide-gray-100 text-xs">
                      {adultPreview.map((item, idx) => {
                        const refRank = item.previousRank ?? item.comparisonRank;
                        return (
                          <div key={`a-${idx}`} className="pl-2.5 pr-4 py-1.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-bold text-blue-700 shrink-0">{item.rank}</span>
                              <span className="truncate font-medium text-gray-800">{item.rawName}</span>
                            </div>
                            {item.status === 'UNMATCHED' ? (
                              <select
                                value={manualAdultMatches[item.rank] || ''}
                                onChange={e => setManualAdultMatches(prev => ({ ...prev, [item.rank]: e.target.value }))}
                                className="max-w-[140px] text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-300 rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-amber-500 shrink-0"
                              >
                                <option value="">Zuordnen…</option>
                                {sortedHelperOptions.map(h => (
                                  <option key={h.id} value={h.id}>{h.name}</option>
                                ))}
                              </select>
                            ) : item.status === 'UNCHANGED' ? (
                              <span className="text-[10px] text-gray-400 shrink-0">Unverändert</span>
                            ) : refRank === item.rank ? (
                              <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded shrink-0">
                                Übernahme: {item.rank}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded shrink-0">
                                {refRank ? `${refRank} → ${item.rank}` : `Neu: ${item.rank}`}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* FELD 2: JUGEND */}
                <div className="border border-gray-200 rounded-xl p-3.5 bg-gray-50/50 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-purple-900">2. Rangliste Jugend</h3>
                    <select
                      value={importYouthPeriod}
                      onChange={e => setImportYouthPeriod(e.target.value)}
                      className="text-xs font-bold bg-white border border-purple-200 text-purple-900 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-purple-400 cursor-pointer"
                      title="Ziel-Halbserie für Jugend"
                    >
                      {youthPeriodOptions.map(p => {
                        const cnt = countForPeriod('YOUTH', p);
                        const isClubActive = p === clubActiveYouthPeriod && cnt > 0;
                        return (
                          <option key={p} value={p}>
                            {formatPeriodLabel(p)} {cnt > 0 ? `(${cnt}${isClubActive ? ' · Aktuell' : ''})` : '(neu)'}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {countForPeriod('YOUTH', importYouthPeriod) > 0 ? (
                    <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      <strong>{formatPeriodLabel(importYouthPeriod)}</strong> enthält bereits{' '}
                      {countForPeriod('YOUTH', importYouthPeriod)} Einträge. Für eine neue Halbserie oben umschalten.
                    </div>
                  ) : youthComparisonPeriod ? (
                    <div className="flex items-center justify-between gap-2 bg-white border border-purple-200 rounded-lg px-2.5 py-1.5">
                      <span className="text-[11px] text-gray-600">
                        Unveränderte Meldung?
                      </span>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleCopyFromPreviousPeriod('YOUTH', youthComparisonPeriod, importYouthPeriod)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 hover:text-purple-900 disabled:opacity-50"
                      >
                        <Copy className="w-3 h-3" />
                        1:1 aus {formatPeriodLabel(youthComparisonPeriod)} übernehmen
                      </button>
                    </div>
                  ) : null}

                  {youthPreview.length > 0 && (() => {
                    const matchedCount = youthPreview.filter(i => !!i.matchedHelper).length;
                    const allMatched = matchedCount === youthPreview.length;
                    return (
                      <div className="flex justify-end">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            allMatched
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {matchedCount} / {youthPreview.length} erkannt
                        </span>
                      </div>
                    );
                  })()}

                  <textarea
                    value={youthPasteText}
                    onChange={e => setYouthPasteText(e.target.value)}
                    rows={5}
                    placeholder={'Hier Jugend-Tabelle aus click-TT einfügen...\nz. B.\n1.1\t1304\tKorbinian Leitmeier\n1.2\t939\tStefan Kellerer'}
                    className="w-full p-2.5 text-xs font-mono border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />

                  {youthPreview.length > 0 && (
                    <div className="max-h-52 overflow-y-auto border border-gray-200 rounded-lg bg-white divide-y divide-gray-100 text-xs">
                      {youthPreview.map((item, idx) => {
                        const refRank = item.previousRank ?? item.comparisonRank;
                        return (
                          <div key={`y-${idx}`} className="pl-2.5 pr-4 py-1.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-bold text-purple-700 shrink-0">{item.rank}</span>
                              <span className="truncate font-medium text-gray-800">{item.rawName}</span>
                            </div>
                            {item.status === 'UNMATCHED' ? (
                              <select
                                value={manualYouthMatches[item.rank] || ''}
                                onChange={e => setManualYouthMatches(prev => ({ ...prev, [item.rank]: e.target.value }))}
                                className="max-w-[140px] text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-300 rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-amber-500 shrink-0"
                              >
                                <option value="">Zuordnen…</option>
                                {sortedHelperOptions.map(h => (
                                  <option key={h.id} value={h.id}>{h.name}</option>
                                ))}
                              </select>
                            ) : item.status === 'UNCHANGED' ? (
                              <span className="text-[10px] text-gray-400 shrink-0">Unverändert</span>
                            ) : refRank === item.rank ? (
                              <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded shrink-0">
                                Übernahme: {item.rank}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded shrink-0">
                                {refRank ? `${refRank} → ${item.rank}` : `Neu: ${item.rank}`}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {activeTab === 'IMPORT' ? (
            <>
              <span className="text-xs text-gray-500">
                {pendingImportPayloads.length > 0
                  ? `${pendingImportPayloads.length} ${pendingImportPayloads.length === 1 ? 'Mitglieds-Akte' : 'Mitglieds-Akten'} bereit zum Speichern`
                  : 'Füge oben eine Tabelle ein, um Änderungen zu prüfen.'}
              </span>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-bold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  disabled={pendingImportPayloads.length === 0 || isSaving}
                  onClick={handleApplyImport}
                  className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {isSaving ? 'Speichert...' : `${pendingImportPayloads.length} Änderungen übernehmen`}
                </button>
              </div>
            </>
          ) : (
            <>
              {isAllowedToManage && (viewCategory === 'YOUTH' ? youthRankedHelpers.length > 0 : adultRankedHelpers.length > 0) && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleClearCategoryRanking(viewCategory)}
                  className="px-3 py-2 text-xs sm:text-sm font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {isSaving
                      ? 'Löscht...'
                      : `${formatPeriodLabel(activePeriod)} (${viewCategory === 'YOUTH' ? 'Jugend' : 'Erw.'}) löschen`}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="ml-auto px-5 py-2 text-sm font-bold text-gray-800 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
              >
                Schließen
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
// --- END OF FILE ---
