// [2026-12-10] [16:20] - REFACTOR: State-, Validierungs-, Verschiebe- und Batch-Speicherlogik des Inline-Ranglisteneditors in eigenen Hook ausgelagert (strikte Trennung von Geschäftslogik und UI, 0 'any').
// src/features/Users/components/ranking/useRankingInlineEditor.ts
import { useMemo, useState } from 'react';
import type { Helper } from '../../../../core/types/models';
import type { Result } from '../../../../core/types/shared';
import {
  buildRankingBatchUpdates,
  compareRankStrings,
  formatPeriodLabel,
  getHelperRank,
  type RankingCategory,
  type RankingPeriodKey
} from '../../utils/rankingUtils';
import {
  parseStrictRank,
  shiftTeamDownFromRowInDraft,
  shiftTeamUpIntoGapInDraft,
  sortDraftRowOrderIds,
  validateRankingDraft,
  type MissingRankGap
} from './rankingDraftUtils';

interface UseRankingInlineEditorParams {
  helpers: Helper[];
  updateHelpersBulk: (helpersList: Helper[]) => Promise<Result<void>>;
  isAllowedToManage: boolean;
  viewCategory: RankingCategory;
  activePeriod: RankingPeriodKey;
  adultRankedHelpers: Helper[];
  youthRankedHelpers: Helper[];
  searchTerm: string;
  isSaving: boolean;
  setIsSaving: React.Dispatch<React.SetStateAction<boolean>>;
  setSaveFeedback: React.Dispatch<React.SetStateAction<string | null>>;
}

export const useRankingInlineEditor = ({
  helpers,
  updateHelpersBulk,
  isAllowedToManage,
  viewCategory,
  activePeriod,
  adultRankedHelpers,
  youthRankedHelpers,
  searchTerm,
  isSaving,
  setIsSaving,
  setSaveFeedback
}: UseRankingInlineEditorParams) => {
  const [isEditingRanks, setIsEditingRanks] = useState(false);
  const [draftRowOrderIds, setDraftRowOrderIds] = useState<string[]>([]);
  const [draftRanks, setDraftRanks] = useState<Record<string, string>>({});
  const [addedInDraftIds, setAddedInDraftIds] = useState<string[]>([]);
  const [showOnlyProblems, setShowOnlyProblems] = useState(false);
  const [isAddPlayerOpen, setIsAddPlayerOpen] = useState(false);
  const [addPlayerSearch, setAddPlayerSearch] = useState('');

  const helpersById = useMemo(() => {
    const map = new Map<string, Helper>();
    helpers.forEach(h => map.set(h.id, h));
    return map;
  }, [helpers]);

  const resetEditState = () => {
    setIsEditingRanks(false);
    setDraftRowOrderIds([]);
    setDraftRanks({});
    setAddedInDraftIds([]);
    setShowOnlyProblems(false);
    setIsAddPlayerOpen(false);
    setAddPlayerSearch('');
  };

  const draftValidation = useMemo(
    () =>
      validateRankingDraft(
        draftRowOrderIds,
        draftRanks,
        addedInDraftIds,
        helpersById,
        viewCategory,
        activePeriod
      ),
    [draftRowOrderIds, draftRanks, addedInDraftIds, helpersById, viewCategory, activePeriod]
  );

  const hasDirtyDraftChanges = isEditingRanks && draftValidation.changedCount > 0;

  const confirmDiscardIfDirty = (): boolean => {
    if (!isEditingRanks || !hasDirtyDraftChanges) return true;
    return window.confirm('Du hast ungespeicherte Rang-Änderungen. Möchtest du diese verwerfen?');
  };

  const handleStartEditRanks = () => {
    const baseList = viewCategory === 'YOUTH' ? youthRankedHelpers : adultRankedHelpers;
    const initialOrder = baseList.map(h => h.id);
    const initialMap: Record<string, string> = {};
    baseList.forEach(h => {
      initialMap[h.id] = getHelperRank(h, viewCategory, activePeriod) || '';
    });
    setDraftRowOrderIds(initialOrder);
    setDraftRanks(initialMap);
    setAddedInDraftIds([]);
    setShowOnlyProblems(false);
    setIsAddPlayerOpen(false);
    setAddPlayerSearch('');
    setSaveFeedback(null);
    setIsEditingRanks(true);
  };

  const handleCancelEditRanks = () => {
    if (!confirmDiscardIfDirty()) return;
    resetEditState();
  };

  const handleSortDraftRows = () => {
    setDraftRowOrderIds(prev => sortDraftRowOrderIds(prev, draftRanks, helpersById));
  };

  const handleAddPlayerToDraft = (helper: Helper) => {
    if (draftRowOrderIds.includes(helper.id)) return;
    setDraftRowOrderIds(prev => [helper.id, ...prev]);
    setDraftRanks(prev => ({ ...prev, [helper.id]: '' }));
    setAddedInDraftIds(prev => [...prev, helper.id]);
    setIsAddPlayerOpen(false);
    setAddPlayerSearch('');
    setShowOnlyProblems(false);
  };

  const handleRemoveOrClearDraftRow = (helperId: string) => {
    if (addedInDraftIds.includes(helperId)) {
      setDraftRowOrderIds(prev => prev.filter(id => id !== helperId));
      setAddedInDraftIds(prev => prev.filter(id => id !== helperId));
      setDraftRanks(prev => {
        const next = { ...prev };
        delete next[helperId];
        return next;
      });
    } else {
      setDraftRanks(prev => ({ ...prev, [helperId]: '' }));
    }
  };

  const handleRestoreOriginalRank = (helperId: string) => {
    const h = helpersById.get(helperId);
    if (!h) return;
    const orig = getHelperRank(h, viewCategory, activePeriod) || '';
    setDraftRanks(prev => ({ ...prev, [helperId]: orig }));
  };

  const handleChangeDraftRank = (helperId: string, newValue: string) => {
    setDraftRanks(prev => ({ ...prev, [helperId]: newValue }));
  };

  const handleShiftTeamDownFromRow = (targetHelperId: string) => {
    setDraftRanks(prev => shiftTeamDownFromRowInDraft(prev, draftRowOrderIds, targetHelperId));
  };

  const handleShiftTeamUpIntoGap = (teamNum: number, gapPos: number) => {
    setDraftRanks(prev => shiftTeamUpIntoGapInDraft(prev, draftRowOrderIds, teamNum, gapPos));
  };

  const availableUnrankedHelpers = useMemo(() => {
    if (!isEditingRanks) return [];
    const inDraftSet = new Set(draftRowOrderIds);
    const term = addPlayerSearch.trim().toLowerCase();
    return helpers
      .filter(h => !inDraftSet.has(h.id) && h.memberStatus !== 'PASSIV')
      .filter(
        h =>
          !term ||
          (h.name || '').toLowerCase().includes(term) ||
          (h.alias || '').toLowerCase().includes(term)
      )
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de'));
  }, [isEditingRanks, helpers, draftRowOrderIds, addPlayerSearch]);

  const visibleDraftHelpers = useMemo(() => {
    if (!isEditingRanks) return [];
    const baseHelpers = draftRowOrderIds
      .map(id => helpersById.get(id))
      .filter((h): h is Helper => !!h);

    if (showOnlyProblems) {
      const problemIds = new Set<string>([
        ...Array.from(draftValidation.duplicateHelperIds),
        ...Array.from(draftValidation.invalidHelperIds),
        ...Array.from(draftValidation.incompleteAddedIds)
      ]);
      return baseHelpers
        .filter(h => problemIds.has(h.id))
        .sort((a, b) => compareRankStrings(draftRanks[a.id], draftRanks[b.id]));
    }

    const term = searchTerm.trim().toLowerCase();
    if (!term) return baseHelpers;
    return baseHelpers.filter(
      h =>
        (h.name || '').toLowerCase().includes(term) ||
        (h.alias || '').toLowerCase().includes(term) ||
        (draftRanks[h.id] || '').toLowerCase().includes(term)
    );
  }, [isEditingRanks, draftRowOrderIds, helpersById, showOnlyProblems, draftValidation, searchTerm, draftRanks]);

  const gapsByAnchorHelperId = useMemo(() => {
    const map = new Map<string, MissingRankGap[]>();
    draftValidation.missingGaps.forEach(g => {
      const key = g.anchorBeforeHelperId || '__END__';
      const list = map.get(key) || [];
      list.push(g);
      map.set(key, list);
    });
    return map;
  }, [draftValidation.missingGaps]);

  const handleSaveDraftRanks = async () => {
    if (!isAllowedToManage || isSaving) return;
    if (draftValidation.hardErrorCount > 0 || !hasDirtyDraftChanges) return;

    if (draftValidation.missingGaps.length > 0) {
      const gapLines = draftValidation.missingGaps
        .map(g => `• ${g.label}${g.contextHint ? ` (${g.contextHint})` : ''}`)
        .join('\n');
      const proceed = window.confirm(
        `⚠️ Achtung – Lücke in der Rangliste:\n\n${gapLines}\n\nMöchtest du die Rangliste trotzdem so speichern?`
      );
      if (!proceed) return;
    }

    setIsSaving(true);
    setSaveFeedback(null);

    try {
      const rankMap = new Map<string, string | null>();
      draftRowOrderIds.forEach(id => {
        const raw = (draftRanks[id] ?? '').trim();
        const parsed = parseStrictRank(raw);
        rankMap.set(id, parsed ? parsed.canonical : null);
      });

      const payloads = buildRankingBatchUpdates(helpers, [
        {
          category: viewCategory,
          periodUpdates: {
            periodKey: activePeriod,
            rankByHelperId: rankMap
          }
        }
      ]);

      if (payloads.length > 0) {
        const res = await updateHelpersBulk(payloads);
        if (!res.success) throw res.error || new Error('Speichern fehlgeschlagen');
      }

      const periodLabel = formatPeriodLabel(activePeriod);
      resetEditState();
      setSaveFeedback(
        `${payloads.length} ${payloads.length === 1 ? 'Änderung' : 'Änderungen'} in "${periodLabel}" gespeichert.`
      );
    } catch (err) {
      console.error('Fehler beim Speichern der Rang-Änderungen:', err);
      setSaveFeedback('⚠️ Fehler beim Speichern der Änderungen. Bitte erneut versuchen.');
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isEditingRanks,
    draftRowOrderIds,
    draftRanks,
    addedInDraftIds,
    showOnlyProblems,
    setShowOnlyProblems,
    isAddPlayerOpen,
    setIsAddPlayerOpen,
    addPlayerSearch,
    setAddPlayerSearch,
    draftValidation,
    hasDirtyDraftChanges,
    availableUnrankedHelpers,
    visibleDraftHelpers,
    gapsByAnchorHelperId,
    resetEditState,
    confirmDiscardIfDirty,
    handleStartEditRanks,
    handleCancelEditRanks,
    handleSortDraftRows,
    handleAddPlayerToDraft,
    handleRemoveOrClearDraftRow,
    handleRestoreOriginalRank,
    handleChangeDraftRank,
    handleShiftTeamDownFromRow,
    handleShiftTeamUpIntoGap,
    handleSaveDraftRanks
  };
};
// --- END OF FILE ---