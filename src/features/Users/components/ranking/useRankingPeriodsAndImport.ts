// [2026-12-10] [16:20] - REFACTOR: Halbserien-Auswahl, Click-TT-Preview-Abgleich sowie Import-, Aktivierungs-, Übernahme- und Lösch-Operationen in eigenen Hook ausgelagert (strikte Trennung von Geschäftslogik und UI, 0 'any').
// src/features/Users/components/ranking/useRankingPeriodsAndImport.ts
import { useMemo, useState } from 'react';
import type { Helper } from '../../../../core/types/models';
import type { Result } from '../../../../core/types/shared';
import {
  buildRankingBatchUpdates,
  comparePeriodKeys,
  compareRankStrings,
  formatPeriodLabel,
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
} from '../../utils/rankingUtils';

interface UseRankingPeriodsAndImportParams {
  helpers: Helper[];
  updateHelpersBulk: (helpersList: Helper[]) => Promise<Result<void>>;
  initialCategory: RankingCategory;
  isAllowedToManage: boolean;
}

export const useRankingPeriodsAndImport = ({
  helpers,
  updateHelpersBulk,
  initialCategory,
  isAllowedToManage
}: UseRankingPeriodsAndImportParams) => {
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

  const activePeriod = viewCategory === 'YOUTH' ? viewYouthPeriod : viewAdultPeriod;
  const clubActiveForViewCategory = viewCategory === 'YOUTH' ? clubActiveYouthPeriod : clubActiveAdultPeriod;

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

  const getPreviousPopulatedPeriod = (
    category: RankingCategory,
    currentPeriod: RankingPeriodKey
  ): RankingPeriodKey | undefined => {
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
        status:
          previousRank === item.rank ? ('UNCHANGED' as const) : previousRank ? ('CHANGED' as const) : ('NEW' as const)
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
        status:
          previousRank === item.rank ? ('UNCHANGED' as const) : previousRank ? ('CHANGED' as const) : ('NEW' as const)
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

  const applyImport = async () => {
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
        `${pendingImportPayloads.length} ${pendingImportPayloads.length === 1 ? 'Mitglied' : 'Mitglieder'} für ${targetPeriodLabel} gespeichert${activeSuffix}.`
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

  const activatePeriod = async (category: RankingCategory, periodToActivate: RankingPeriodKey) => {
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
        `"${formatPeriodLabel(periodToActivate)}" ist jetzt die aktuelle ${categoryLabel} für alle Sortierungen.`
      );
    } catch (err) {
      console.error('Fehler beim Aktivieren der Rangliste:', err);
      setSaveFeedback('⚠️ Fehler beim Aktivieren der Rangliste.');
    } finally {
      setIsSaving(false);
    }
  };

  const copyFromPreviousPeriod = async (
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
        `${sourceHelpers.length} Einträge aus ${formatPeriodLabel(sourcePeriod)} in ${formatPeriodLabel(targetPeriod)} übernommen${activateOnImport ? ' (jetzt aktiv)' : ' (im Archiv)'}.`
      );
    } catch (err) {
      console.error('Fehler beim Kopieren der Rangliste:', err);
      setSaveFeedback('⚠️ Fehler beim Übernehmen der Rangliste.');
    } finally {
      setIsSaving(false);
    }
  };

  const clearCategoryRanking = async (category: RankingCategory, onAfterClear?: () => void) => {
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

      onAfterClear?.();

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

      setSaveFeedback(`${categoryLabel} "${periodLabel}" (${targets.length} Einträge) wurde gelöscht.`);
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

  return {
    clubActiveAdultPeriod,
    clubActiveYouthPeriod,
    clubActiveForViewCategory,
    activeTab,
    setActiveTab,
    viewCategory,
    setViewCategory,
    searchTerm,
    setSearchTerm,
    viewAdultPeriod,
    setViewAdultPeriod,
    viewYouthPeriod,
    setViewYouthPeriod,
    activePeriod,
    adultPopulatedPeriods,
    youthPopulatedPeriods,
    activeViewPeriodOptions,
    activeViewCount,
    isViewingActivePeriod,
    canActivateViewedPeriod,
    previousViewPeriod,
    adultRankedHelpers,
    youthRankedHelpers,
    visibleHelpers,
    sortedHelperOptions,
    importAdultPeriod,
    setImportAdultPeriod,
    importYouthPeriod,
    setImportYouthPeriod,
    adultPeriodOptions,
    youthPeriodOptions,
    adultComparisonPeriod,
    youthComparisonPeriod,
    activateOnImport,
    setActivateOnImport,
    adultPasteText,
    setAdultPasteText,
    youthPasteText,
    setYouthPasteText,
    manualAdultMatches,
    setManualAdultMatches,
    manualYouthMatches,
    setManualYouthMatches,
    adultPreview,
    youthPreview,
    pendingImportPayloads,
    countForPeriod,
    isSaving,
    setIsSaving,
    saveFeedback,
    setSaveFeedback,
    applyImport,
    activatePeriod,
    copyFromPreviousPeriod,
    clearCategoryRanking
  };
};
// --- END OF FILE ---