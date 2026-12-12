// [2026-12-12] [10:22] - UX-FEATURE: Sprung-Verlinkung ('handleJumpToMember') aus der Ranglisten-Ansicht direkt auf die markierte Zeile im Mitglieder-Tab ergänzt (funktioniert aus Verein & Rechte, Kalender und Saison planen).
// [2026-12-10] [16:22] - REFACTOR: State-, Import- und Inline-Editor-Steuerung vollständig in 'ranking/useRankingPeriodsAndImport.ts', 'ranking/useRankingInlineEditor.ts' und 'ranking/RankingViewToolbar.tsx' ausgelagert (strikte Trennung von Geschäftslogik und UI gemäß Protokoll 5B).
// [2026-12-10] [16:07] - UX-FIX: Rechtsbündige Verankerung ('ml-auto') und Viewport-Breitenbegrenzung ('max-w-[calc(100vw-2.5rem)]') beim '+ Spieler hinzufügen'-Popover für schmale Handy-Bildschirme ergänzt.
// [2026-12-10] [15:38] - REFACTOR & UX-IMPROVEMENT: Modularisierung des 2.050-Zeilen-Modals in 'ranking/rankingDraftUtils.ts', 'ranking/RankingTransitionGuide.tsx', 'ranking/RankingImportTab.tsx' und 'ranking/RankingViewTable.tsx' (inkl. optischer Mannschafts-Trennlinie).
// [2026-12-10] [15:20] - UX-IMPROVEMENT: Manuelle 1-Klick-Verschiebepfeile strikt innerhalb einer Mannschaft ('↓' / '↑') sowie feststehende Kopf-/Bearbeitungsleiste oberhalb der scrollbaren Ranglistentabelle integriert.
// [2026-12-10] [09:40] - UX-FEATURE: Direkter Inline-Ranglisteneditor im Ansehen-Tab ('✏️ Bearbeiten', manuelles '↕ Neu sortieren', '+ Spieler hinzufügen', Streichen per '×', Duplikat-/Format-Sperre, Lücken-Erkennung & Filter 'Nur Fehler / Lücken').
// [2026-12-09] [15:50] - FEATURE & UX-SIMPLIFICATION: Steuerung der vereinsweit aktiven Rangliste ("✓ Aktuell" + "Als aktuell aktivieren") inkl. Bereinigung abgemeldeter Spieler via 'buildRankingBatchUpdates'.
// [2026-11-25] - FEATURE: In-App Ranglisten-Modal (Erwachsene & Jugend) inkl. Copy-Paste-Import aus click-TT mit Live-Vorschau und Änderungs-Abgleich.
// src/features/Users/components/RankingOverviewModal.tsx
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardPaste,
  Save,
  Trash2,
  Users,
  X
} from 'lucide-react';
import { useClubStore } from '../../../store/useClubStore';
import {
  formatPeriodLabel,
  type RankingCategory,
  type RankingPeriodKey
} from '../utils/rankingUtils';
import { RankingImportTab } from './ranking/RankingImportTab';
import { RankingTransitionGuide } from './ranking/RankingTransitionGuide';
import { RankingViewTable } from './ranking/RankingViewTable';
import { RankingViewToolbar } from './ranking/RankingViewToolbar';
import { useRankingInlineEditor } from './ranking/useRankingInlineEditor';
import { useRankingPeriodsAndImport } from './ranking/useRankingPeriodsAndImport';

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
  const navigate = useNavigate();
  const { helpers, updateHelpersBulk, user, roleProfiles, setFocusedHelperId } = useClubStore();
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const isAllowedToManage = useMemo(() => {
    if (canManage) return true;
    const profile = roleProfiles.find(p => p.id === user?.roleProfileId);
    return !!(
      user?.permissions?.manageMitglieder ||
      profile?.permissions?.manageMitglieder ||
      profile?.id === 'pro-admin'
    );
  }, [canManage, user, roleProfiles]);

  const periods = useRankingPeriodsAndImport({
    helpers,
    updateHelpersBulk,
    initialCategory,
    isAllowedToManage
  });

  const editor = useRankingInlineEditor({
    helpers,
    updateHelpersBulk,
    isAllowedToManage,
    viewCategory: periods.viewCategory,
    activePeriod: periods.activePeriod,
    adultRankedHelpers: periods.adultRankedHelpers,
    youthRankedHelpers: periods.youthRankedHelpers,
    searchTerm: periods.searchTerm,
    isSaving: periods.isSaving,
    setIsSaving: periods.setIsSaving,
    setSaveFeedback: periods.setSaveFeedback
  });

  const handleSwitchCategory = (nextCat: RankingCategory) => {
    if (nextCat === periods.viewCategory) return;
    if (!editor.confirmDiscardIfDirty()) return;
    editor.resetEditState();
    periods.setViewCategory(nextCat);
  };

  const handleSwitchActivePeriod = (period: RankingPeriodKey) => {
    if (period === periods.activePeriod) return;
    if (!editor.confirmDiscardIfDirty()) return;
    editor.resetEditState();
    if (periods.viewCategory === 'YOUTH') {
      periods.setViewYouthPeriod(period);
    } else {
      periods.setViewAdultPeriod(period);
    }
  };

  const handleSwitchTab = (tab: 'VIEW' | 'IMPORT') => {
    if (tab === periods.activeTab) return;
    if (!editor.confirmDiscardIfDirty()) return;
    editor.resetEditState();
    periods.setActiveTab(tab);
  };

  const handleActivateViewedPeriod = async () => {
    if (!editor.confirmDiscardIfDirty()) return;
    editor.resetEditState();
    await periods.activatePeriod(periods.viewCategory, periods.activePeriod);
  };

  const handleCloseModal = () => {
    if (!editor.confirmDiscardIfDirty()) return;
    onClose();
  };

  const handleJumpToMember = (helperId: string) => {
    setFocusedHelperId(helperId);
    onClose();
    navigate('/users', { state: { tab: 'mitglieder' } });
  };

  const isErrorFeedback = Boolean(periods.saveFeedback && periods.saveFeedback.startsWith('⚠️'));

  const renderFeedbackAndGuide = () => (
    <>
      {periods.saveFeedback && (
        <div
          className={`p-3 rounded-xl border text-sm font-bold flex items-center gap-2 ${
            isErrorFeedback
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {isErrorFeedback ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{isErrorFeedback ? periods.saveFeedback.replace(/^⚠️\s*/, '') : periods.saveFeedback}</span>
        </div>
      )}

      {isAllowedToManage && (
        <RankingTransitionGuide
          isOpen={isGuideOpen}
          onToggle={() => setIsGuideOpen(prev => !prev)}
        />
      )}
    </>
  );

  const { draftValidation } = editor;

  return (
    <div
      className="fixed inset-0 bg-black/55 z-[120] flex items-center justify-center p-2 sm:p-4"
      onClick={handleCloseModal}
    >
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
                {formatPeriodLabel(periods.activePeriod)}
                {periods.activeViewCount > 0 ? (periods.isViewingActivePeriod ? ' (Aktuell)' : ' (Archiv)') : ''} ·
                Erwachsene ({periods.adultRankedHelpers.length}) · Jugend ({periods.youthRankedHelpers.length})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAllowedToManage && (
              <div className="flex bg-gray-200/80 p-0.5 rounded-lg border border-gray-200">
                <button
                  type="button"
                  onClick={() => handleSwitchTab('VIEW')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                    periods.activeTab === 'VIEW'
                      ? 'bg-white text-blue-600 shadow-2xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Ansehen</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchTab('IMPORT')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                    periods.activeTab === 'IMPORT'
                      ? 'bg-white text-blue-600 shadow-2xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Importieren</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleCloseModal}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* BODY */}
        {periods.activeTab === 'VIEW' ? (
          <div className="flex-1 min-h-0 flex flex-col bg-white">
            <div className="shrink-0 px-4 sm:px-5 pt-3.5 pb-3 border-b border-gray-200 bg-white space-y-3 relative z-20">
              {renderFeedbackAndGuide()}

              <RankingViewToolbar
                viewCategory={periods.viewCategory}
                onSwitchCategory={handleSwitchCategory}
                adultCount={periods.adultRankedHelpers.length}
                youthCount={periods.youthRankedHelpers.length}
                activePeriod={periods.activePeriod}
                activeViewPeriodOptions={periods.activeViewPeriodOptions}
                onSwitchActivePeriod={handleSwitchActivePeriod}
                countForPeriod={periods.countForPeriod}
                clubActiveForViewCategory={periods.clubActiveForViewCategory}
                isViewingActivePeriod={periods.isViewingActivePeriod}
                canActivateViewedPeriod={periods.canActivateViewedPeriod}
                onActivateViewedPeriod={handleActivateViewedPeriod}
                isAllowedToManage={isAllowedToManage}
                activeViewCount={periods.activeViewCount}
                isSaving={periods.isSaving}
                isEditingRanks={editor.isEditingRanks}
                onStartEditRanks={editor.handleStartEditRanks}
                searchTerm={periods.searchTerm}
                onChangeSearchTerm={periods.setSearchTerm}
                showOnlyProblems={editor.showOnlyProblems}
                onChangeShowOnlyProblems={editor.setShowOnlyProblems}
                draftRowOrderCount={editor.draftRowOrderIds.length}
                draftValidation={draftValidation}
                onSortDraftRows={editor.handleSortDraftRows}
                isAddPlayerOpen={editor.isAddPlayerOpen}
                onToggleAddPlayerOpen={() => editor.setIsAddPlayerOpen(prev => !prev)}
                onCloseAddPlayerOpen={() => editor.setIsAddPlayerOpen(false)}
                addPlayerSearch={editor.addPlayerSearch}
                onChangeAddPlayerSearch={editor.setAddPlayerSearch}
                availableUnrankedHelpers={editor.availableUnrankedHelpers}
                onAddPlayerToDraft={editor.handleAddPlayerToDraft}
              />
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 pb-4 bg-white">
              <RankingViewTable
                viewCategory={periods.viewCategory}
                activePeriod={periods.activePeriod}
                previousViewPeriod={periods.previousViewPeriod}
                adultPopulatedPeriods={periods.adultPopulatedPeriods}
                youthPopulatedPeriods={periods.youthPopulatedPeriods}
                clubActiveAdultPeriod={periods.clubActiveAdultPeriod}
                clubActiveYouthPeriod={periods.clubActiveYouthPeriod}
                searchTerm={periods.searchTerm}
                isAllowedToManage={isAllowedToManage}
                isSaving={periods.isSaving}
                isEditingRanks={editor.isEditingRanks}
                showOnlyProblems={editor.showOnlyProblems}
                onExitShowOnlyProblems={() => editor.setShowOnlyProblems(false)}
                visibleHelpers={periods.visibleHelpers}
                visibleDraftHelpers={editor.visibleDraftHelpers}
                draftRowOrderCount={editor.draftRowOrderIds.length}
                draftRanks={editor.draftRanks}
                addedInDraftIds={editor.addedInDraftIds}
                draftValidation={draftValidation}
                gapsByAnchorHelperId={editor.gapsByAnchorHelperId}
                onChangeDraftRank={editor.handleChangeDraftRank}
                onRestoreOriginalRank={editor.handleRestoreOriginalRank}
                onRemoveOrClearDraftRow={editor.handleRemoveOrClearDraftRow}
                onShiftTeamDownFromRow={editor.handleShiftTeamDownFromRow}
                onShiftTeamUpIntoGap={editor.handleShiftTeamUpIntoGap}
                onCopyFromPreviousPeriod={periods.copyFromPreviousPeriod}
                onSwitchToImportTab={() => handleSwitchTab('IMPORT')}
                onJumpToMember={handleJumpToMember}
              />
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 bg-white space-y-4">
            {renderFeedbackAndGuide()}

            <RankingImportTab
              activateOnImport={periods.activateOnImport}
              onChangeActivateOnImport={periods.setActivateOnImport}
              importAdultPeriod={periods.importAdultPeriod}
              onChangeImportAdultPeriod={periods.setImportAdultPeriod}
              importYouthPeriod={periods.importYouthPeriod}
              onChangeImportYouthPeriod={periods.setImportYouthPeriod}
              adultPeriodOptions={periods.adultPeriodOptions}
              youthPeriodOptions={periods.youthPeriodOptions}
              clubActiveAdultPeriod={periods.clubActiveAdultPeriod}
              clubActiveYouthPeriod={periods.clubActiveYouthPeriod}
              adultComparisonPeriod={periods.adultComparisonPeriod}
              youthComparisonPeriod={periods.youthComparisonPeriod}
              countForPeriod={periods.countForPeriod}
              onCopyFromPreviousPeriod={periods.copyFromPreviousPeriod}
              isSaving={periods.isSaving}
              adultPasteText={periods.adultPasteText}
              onChangeAdultPasteText={periods.setAdultPasteText}
              youthPasteText={periods.youthPasteText}
              onChangeYouthPasteText={periods.setYouthPasteText}
              adultPreview={periods.adultPreview}
              youthPreview={periods.youthPreview}
              manualAdultMatches={periods.manualAdultMatches}
              onChangeManualAdultMatch={(rank, helperId) =>
                periods.setManualAdultMatches(prev => ({ ...prev, [rank]: helperId }))
              }
              manualYouthMatches={periods.manualYouthMatches}
              onChangeManualYouthMatch={(rank, helperId) =>
                periods.setManualYouthMatches(prev => ({ ...prev, [rank]: helperId }))
              }
              sortedHelperOptions={periods.sortedHelperOptions}
            />
          </div>
        )}

        {/* FOOTER */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {periods.activeTab === 'IMPORT' ? (
            <>
              <span className="text-xs text-gray-500">
                {periods.pendingImportPayloads.length > 0
                  ? `${periods.pendingImportPayloads.length} ${
                      periods.pendingImportPayloads.length === 1 ? 'Mitglieds-Akte' : 'Mitglieds-Akten'
                    } bereit zum Speichern`
                  : 'Füge oben eine Tabelle ein, um Änderungen zu prüfen.'}
              </span>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 text-sm font-bold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  disabled={periods.pendingImportPayloads.length === 0 || periods.isSaving}
                  onClick={periods.applyImport}
                  className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {periods.isSaving
                    ? 'Speichert...'
                    : `${periods.pendingImportPayloads.length} Änderungen übernehmen`}
                </button>
              </div>
            </>
          ) : editor.isEditingRanks ? (
            <>
              <div className="text-xs min-w-0 flex-1">
                {draftValidation.duplicateGroups.length > 0 ? (
                  <span className="font-bold text-red-700">
                    ⚠️ Doppelte Position:{' '}
                    {draftValidation.duplicateGroups
                      .slice(0, 2)
                      .map(g => `${g.rank} (${g.helpers.map(h => h.name).join(', ')})`)
                      .join(' · ')}
                    {draftValidation.duplicateGroups.length > 2 ? ' …' : ''}
                  </span>
                ) : draftValidation.invalidHelperIds.size > 0 || draftValidation.incompleteAddedIds.size > 0 ? (
                  <span className="font-bold text-red-700">
                    ⚠️ Bitte gültigen Rang im Format „Mannschaft.Platz“ (z. B. 1.1) eingeben.
                  </span>
                ) : draftValidation.missingGaps.length > 0 ? (
                  <span className="font-bold text-amber-800">
                    ⚠️ {draftValidation.missingGaps.length}{' '}
                    {draftValidation.missingGaps.length === 1 ? 'Lücke' : 'Lücken'}:{' '}
                    {draftValidation.missingGaps
                      .slice(0, 3)
                      .map(g => g.label)
                      .join(', ')}
                    {draftValidation.missingGaps.length > 3 ? ' …' : ''}
                  </span>
                ) : editor.hasDirtyDraftChanges ? (
                  <span className="font-semibold text-emerald-700">
                    {draftValidation.changedCount}{' '}
                    {draftValidation.changedCount === 1 ? 'Änderung' : 'Änderungen'} bereit zum Speichern
                  </span>
                ) : (
                  <span className="text-gray-500">
                    Ändere Rangnummern direkt in der Liste (Feld leeren / × zum Streichen).
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto shrink-0">
                <button
                  type="button"
                  disabled={periods.isSaving}
                  onClick={editor.handleCancelEditRanks}
                  className="px-4 py-2 text-sm font-bold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  disabled={!editor.hasDirtyDraftChanges || draftValidation.hardErrorCount > 0 || periods.isSaving}
                  onClick={editor.handleSaveDraftRanks}
                  className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  <span>{periods.isSaving ? 'Speichert...' : 'Änderungen speichern'}</span>
                </button>
              </div>
            </>
          ) : (
            <>
              {isAllowedToManage && periods.activeViewCount > 0 && (
                <button
                  type="button"
                  disabled={periods.isSaving}
                  onClick={() => periods.clearCategoryRanking(periods.viewCategory, editor.resetEditState)}
                  className="px-3 py-2 text-xs sm:text-sm font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {periods.isSaving
                      ? 'Löscht...'
                      : `${formatPeriodLabel(periods.activePeriod)} (${
                          periods.viewCategory === 'YOUTH' ? 'Jugend' : 'Erw.'
                        }) löschen`}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCloseModal}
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