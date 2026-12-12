// [2026-12-12] [10:22] - UX-FEATURE: Spielernamen in der Ranglisten-Leseansicht sind klickbar (direkter Sprung in den Mitglieder-Tab mit Markierung) und zeigen bei DSGVO-freigegebener Nummer direkte Anruf- ('📞') & WhatsApp-Buttons ('💬').
// [2026-12-10] [15:37] - FEATURE & REFACTOR: Ranglisten-Tabelle (Lese-Ansicht & Inline-Editor) aus RankingOverviewModal.tsx ausgelagert und um eine deutliche horizontale Trennlinie ('border-t-2 border-slate-300') an jedem Mannschafts-Übergang (z. B. 1.4 -> 2.1, 2.4 -> 3.1) erweitert.
// src/features/Users/components/ranking/RankingViewTable.tsx
import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  MessageCircle,
  Phone,
  RotateCcw,
  X
} from 'lucide-react';
import type { Helper } from '../../../../core/types/models';
import { toWhatsappUrl } from '../../../Shared/utils/textUtils';
import {
  formatPeriodLabel,
  formatPeriodShortLabel,
  getHelperRank,
  parseRankParts,
  type RankingCategory,
  type RankingPeriodKey
} from '../../utils/rankingUtils';
import {
  parseStrictRank,
  type MissingRankGap,
  type RankingDraftValidation
} from './rankingDraftUtils';

interface RankingViewTableProps {
  viewCategory: RankingCategory;
  activePeriod: RankingPeriodKey;
  previousViewPeriod?: RankingPeriodKey;
  adultPopulatedPeriods: RankingPeriodKey[];
  youthPopulatedPeriods: RankingPeriodKey[];
  clubActiveAdultPeriod?: RankingPeriodKey;
  clubActiveYouthPeriod?: RankingPeriodKey;
  searchTerm: string;
  isAllowedToManage: boolean;
  isSaving: boolean;
  isEditingRanks: boolean;
  showOnlyProblems: boolean;
  onExitShowOnlyProblems: () => void;
  visibleHelpers: Helper[];
  visibleDraftHelpers: Helper[];
  draftRowOrderCount: number;
  draftRanks: Record<string, string>;
  addedInDraftIds: string[];
  draftValidation: RankingDraftValidation;
  gapsByAnchorHelperId: Map<string, MissingRankGap[]>;
  onChangeDraftRank: (helperId: string, newValue: string) => void;
  onRestoreOriginalRank: (helperId: string) => void;
  onRemoveOrClearDraftRow: (helperId: string) => void;
  onShiftTeamDownFromRow: (helperId: string) => void;
  onShiftTeamUpIntoGap: (teamNum: number, gapPos: number) => void;
  onCopyFromPreviousPeriod: (
    category: RankingCategory,
    sourcePeriod: RankingPeriodKey,
    targetPeriod: RankingPeriodKey
  ) => void;
  onSwitchToImportTab: () => void;
  onJumpToMember?: (helperId: string) => void;
}

export const RankingViewTable: React.FC<RankingViewTableProps> = ({
  viewCategory,
  activePeriod,
  previousViewPeriod,
  adultPopulatedPeriods,
  youthPopulatedPeriods,
  clubActiveAdultPeriod,
  clubActiveYouthPeriod,
  searchTerm,
  isAllowedToManage,
  isSaving,
  isEditingRanks,
  showOnlyProblems,
  onExitShowOnlyProblems,
  visibleHelpers,
  visibleDraftHelpers,
  draftRowOrderCount,
  draftRanks,
  addedInDraftIds,
  draftValidation,
  gapsByAnchorHelperId,
  onChangeDraftRank,
  onRestoreOriginalRank,
  onRemoveOrClearDraftRow,
  onShiftTeamDownFromRow,
  onShiftTeamUpIntoGap,
  onCopyFromPreviousPeriod,
  onSwitchToImportTab,
  onJumpToMember
}) => {
  const renderSecondaryBadge = (h: Helper) => {
    const secondaryCategory: RankingCategory = viewCategory === 'YOUTH' ? 'ADULT' : 'YOUTH';
    const secondaryPopulated = secondaryCategory === 'YOUTH' ? youthPopulatedPeriods : adultPopulatedPeriods;
    const secondaryClubActive = secondaryCategory === 'YOUTH' ? clubActiveYouthPeriod : clubActiveAdultPeriod;
    const secondaryPeriod = secondaryPopulated.includes(activePeriod) ? activePeriod : secondaryClubActive;
    const secondaryRank = secondaryPeriod ? getHelperRank(h, secondaryCategory, secondaryPeriod) : undefined;
    const secondaryLabel = viewCategory === 'YOUTH' ? 'Erw.' : 'Jug.';

    return secondaryRank ? (
      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-600 font-mono">
        {secondaryLabel} {secondaryRank}
      </span>
    ) : (
      <span className="text-xs text-gray-300">—</span>
    );
  };

  const renderGapWarningRow = (gap: MissingRankGap, topBorderClass: string) => {
    const isIntraTeamPositionGap = !gap.key.startsWith('gap-team-');
    return (
      <tr key={gap.key} className="bg-amber-50/90">
        <td colSpan={4} className={`${topBorderClass} px-4 py-2 text-xs text-amber-950`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-200/80 text-amber-950 font-extrabold font-mono text-[11px]">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-800 shrink-0" />
              {gap.label}
            </span>
            {gap.contextHint && <span className="text-[11px] text-amber-800 font-medium">{gap.contextHint}</span>}
            {isIntraTeamPositionGap && (
              <button
                type="button"
                onClick={() => onShiftTeamUpIntoGap(gap.team, gap.pos)}
                className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white hover:bg-amber-600 text-amber-900 hover:text-white border border-amber-300 font-bold text-[11px] shadow-2xs transition-colors cursor-pointer"
                title={`Alle nachfolgenden Plätze in Mannschaft ${gap.team} um 1 Position nach oben aufrücken (Nachbar-Mannschaften bleiben unberührt)`}
              >
                <ArrowUp className="w-3 h-3 shrink-0" />
                <span>Mannschaft {gap.team} aufrücken</span>
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  const renderEditableDraftRow = (h: Helper, topBorderClass: string) => {
    const rawVal = draftRanks[h.id] ?? '';
    const trimmed = rawVal.trim();
    const origRank = getHelperRank(h, viewCategory, activePeriod) || '';
    const isAddedNew = addedInDraftIds.includes(h.id);
    const isClearedExisting = !isAddedNew && trimmed === '';
    const isIncompleteNew = isAddedNew && trimmed === '';
    const isInvalidFormat = draftValidation.invalidHelperIds.has(h.id);
    const isDuplicate = draftValidation.duplicateHelperIds.has(h.id);
    const parsed = parseStrictRank(trimmed);
    const isChanged =
      !isClearedExisting && !isIncompleteNew && !isInvalidFormat && (parsed?.canonical || '') !== origRank;

    const prevSlotCanonical = parsed && parsed.pos > 1 ? `${parsed.team}.${parsed.pos - 1}` : null;
    const canShiftUpIntoPrevGap = Boolean(
      parsed && prevSlotCanonical && !draftValidation.occupiedCanonicalSet.has(prevSlotCanonical)
    );

    const hasRowError = isDuplicate || isInvalidFormat || isIncompleteNew;

    return (
      <tr
        key={h.id}
        className={`transition-colors ${
          hasRowError
            ? 'bg-red-50/70 hover:bg-red-50'
            : isClearedExisting
              ? 'bg-gray-50 opacity-65'
              : isChanged || isAddedNew
                ? 'bg-blue-50/35 hover:bg-blue-50/60'
                : 'hover:bg-gray-50'
        }`}
      >
        <td className={`${topBorderClass} px-3 sm:px-4 py-1.5 whitespace-nowrap`}>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              inputMode="decimal"
              value={rawVal}
              placeholder={isClearedExisting ? 'gestrichen' : 'z.B. 1.1'}
              onChange={e => onChangeDraftRank(h.id, e.target.value)}
              className={`w-20 px-2 py-1 rounded-lg text-xs font-extrabold font-mono border focus:outline-none focus:ring-2 ${
                hasRowError
                  ? 'bg-white border-red-400 text-red-900 focus:ring-red-400'
                  : isClearedExisting
                    ? 'bg-gray-100 border-dashed border-gray-300 text-gray-400 focus:ring-blue-400'
                    : isChanged || isAddedNew
                      ? 'bg-white border-blue-400 text-blue-900 focus:ring-blue-400'
                      : 'bg-white border-gray-300 text-gray-900 focus:ring-blue-400'
              }`}
            />

            {isClearedExisting ? (
              <button
                type="button"
                onClick={() => onRestoreOriginalRank(h.id)}
                className="p-1 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                title={`Streichung rückgängig machen (${origRank})`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onRemoveOrClearDraftRow(h.id)}
                className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                title={isAddedNew ? 'Zeile wieder entfernen' : 'Spieler aus dieser Rangliste streichen'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {!isDuplicate && parsed && (
              <button
                type="button"
                onClick={() => onShiftTeamDownFromRow(h.id)}
                className="p-1 text-gray-400 hover:text-blue-700 hover:bg-blue-100 rounded transition-colors"
                title={`Ab ${parsed.canonical} in Mannschaft ${parsed.team} alle Folgeplätze um 1 nach unten schieben (${parsed.canonical} → ${parsed.team}.${parsed.pos + 1}…)`}
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}

            {canShiftUpIntoPrevGap && parsed && (
              <button
                type="button"
                onClick={() => onShiftTeamUpIntoGap(parsed.team, parsed.pos - 1)}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-extrabold bg-amber-100 hover:bg-amber-600 text-amber-950 hover:text-white border border-amber-300 shadow-2xs transition-colors cursor-pointer"
                title={`Lücke schließen: ab ${parsed.canonical} in Mannschaft ${parsed.team} alle Plätze um 1 nach oben aufrücken (${parsed.canonical} → ${parsed.team}.${parsed.pos - 1}…)`}
              >
                <ArrowUp className="w-3 h-3 shrink-0" />
                <span>
                  {parsed.team}.{parsed.pos - 1}
                </span>
              </button>
            )}

            {isDuplicate && (
              <>
                <span className="text-[10px] font-extrabold text-red-700 bg-red-100 border border-red-200 px-1.5 py-0.5 rounded">
                  Doppelt
                </span>
                {parsed && (
                  <button
                    type="button"
                    onClick={() => onShiftTeamDownFromRow(h.id)}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-extrabold bg-white hover:bg-red-600 text-red-700 hover:text-white border border-red-300 shadow-2xs transition-colors cursor-pointer"
                    title={`Diesen Spieler auf ${parsed.team}.${parsed.pos + 1} schieben und nachfolgende Plätze in Mannschaft ${parsed.team} um 1 nach unten rücken`}
                  >
                    <ArrowDown className="w-3 h-3 shrink-0" />
                    <span>
                      {parsed.team}.{parsed.pos + 1}
                    </span>
                  </button>
                )}
              </>
            )}
            {isInvalidFormat && (
              <span className="text-[10px] font-extrabold text-red-700 bg-red-100 border border-red-200 px-1.5 py-0.5 rounded">
                Format (z.B. 1.1)
              </span>
            )}
            {isIncompleteNew && (
              <span className="text-[10px] font-extrabold text-red-700 bg-red-100 border border-red-200 px-1.5 py-0.5 rounded">
                Rang fehlt
              </span>
            )}
            {!hasRowError && isAddedNew && (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                Neu
              </span>
            )}
            {!hasRowError && !isAddedNew && isChanged && origRank && (
              <span className="text-[10px] font-mono text-blue-700">vorher {origRank}</span>
            )}
            {isClearedExisting && origRank && (
              <span className="text-[10px] font-mono text-gray-500">wird gestrichen ({origRank})</span>
            )}
          </div>
        </td>
        <td
          className={`${topBorderClass} px-4 py-1.5 text-sm font-bold ${
            isClearedExisting ? 'line-through text-gray-400' : 'text-gray-900'
          }`}
        >
          {h.name}
        </td>
        <td className={`${topBorderClass} px-4 py-1.5 text-xs font-semibold text-gray-500 hidden sm:table-cell`}>
          {h.alias}
        </td>
        <td className={`${topBorderClass} px-4 py-1.5 text-right whitespace-nowrap`}>{renderSecondaryBadge(h)}</td>
      </tr>
    );
  };

  if (isEditingRanks) {
    if (showOnlyProblems && draftValidation.totalProblemCount === 0) {
      return (
        <div className="mt-3 text-center py-10 px-4 bg-emerald-50/60 rounded-xl border border-emerald-200">
          <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto mb-2" />
          <p className="text-sm font-bold text-emerald-900">
            Keine doppelten Plätze, Formatfehler oder Lücken vorhanden!
          </p>
          <button
            type="button"
            onClick={onExitShowOnlyProblems}
            className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-emerald-800 border border-emerald-300 text-xs font-bold rounded-lg hover:bg-emerald-100 transition-colors"
          >
            Alle {draftRowOrderCount} Einträge anzeigen
          </button>
        </div>
      );
    }

    const editTableRows: React.ReactNode[] = [];
    let lastValidTeam: number | null = null;
    let renderedCount = 0;

    const computeNextBorderClass = (rowTeam: number | null, fallbackBorder = 'border-t border-gray-100'): string => {
      const isFirst = renderedCount === 0;
      const isNewTeam = !isFirst && lastValidTeam !== null && rowTeam !== null && rowTeam !== lastValidTeam;
      if (rowTeam !== null) {
        lastValidTeam = rowTeam;
      }
      renderedCount += 1;
      if (isFirst) return '';
      return isNewTeam ? 'border-t-2 border-slate-300' : fallbackBorder;
    };

    if (showOnlyProblems) {
      draftValidation.missingGaps.forEach(gap => {
        const borderClass = computeNextBorderClass(gap.team, 'border-t border-amber-200/80');
        editTableRows.push(renderGapWarningRow(gap, borderClass));
      });
      visibleDraftHelpers.forEach(h => {
        const parsed = parseStrictRank(draftRanks[h.id]);
        const borderClass = computeNextBorderClass(parsed ? parsed.team : null);
        editTableRows.push(renderEditableDraftRow(h, borderClass));
      });
    } else {
      const isUnfiltered = !searchTerm.trim();
      visibleDraftHelpers.forEach(h => {
        const gapsBefore = isUnfiltered ? gapsByAnchorHelperId.get(h.id) : undefined;
        if (gapsBefore) {
          gapsBefore.forEach(gap => {
            const gapBorderClass = computeNextBorderClass(gap.team, 'border-t border-amber-200/80');
            editTableRows.push(renderGapWarningRow(gap, gapBorderClass));
          });
        }
        const parsed = parseStrictRank(draftRanks[h.id]);
        const rowBorderClass = computeNextBorderClass(parsed ? parsed.team : null);
        editTableRows.push(renderEditableDraftRow(h, rowBorderClass));
      });

      if (isUnfiltered) {
        (gapsByAnchorHelperId.get('__END__') || []).forEach(gap => {
          const gapBorderClass = computeNextBorderClass(gap.team, 'border-t border-amber-200/80');
          editTableRows.push(renderGapWarningRow(gap, gapBorderClass));
        });
      }
    }

    return (
      <div className="border-x border-b border-gray-200 rounded-b-xl">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-4 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider w-60">
                Rang (Mannschaft.Platz)
              </th>
              <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-4 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                Spieler
              </th>
              <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-4 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                Alias
              </th>
              <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-4 py-2.5 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">
                Zweit-Rang
              </th>
            </tr>
          </thead>
          <tbody className="bg-white">{editTableRows}</tbody>
        </table>
      </div>
    );
  }

  if (visibleHelpers.length === 0) {
    return (
      <div className="mt-3 text-center py-12 px-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">
        <Award className="w-10 h-10 text-gray-300 mx-auto mb-2" />
        <p className="text-sm font-bold text-gray-700">
          {searchTerm
            ? 'Keine passenden Spieler gefunden.'
            : `Für "${formatPeriodLabel(activePeriod)}" ist noch keine ${
                viewCategory === 'YOUTH' ? 'Jugend' : 'Erwachsenen'
              }-Rangliste hinterlegt.`}
        </p>
        {isAllowedToManage && !searchTerm && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {previousViewPeriod && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => onCopyFromPreviousPeriod(viewCategory, previousViewPeriod, activePeriod)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-gray-700 border border-gray-300 text-xs font-bold rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                <Copy className="w-3.5 h-3.5 text-blue-600" />
                Aus {formatPeriodLabel(previousViewPeriod)} übernehmen
              </button>
            )}
            <button
              type="button"
              onClick={onSwitchToImportTab}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              Jetzt aus click-TT einfügen
            </button>
          </div>
        )}
      </div>
    );
  }

  let lastReadOnlyTeam: number | null = null;

  return (
    <div className="border-x border-b border-gray-200 rounded-b-xl">
      <table className="min-w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-3 sm:px-4 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider w-24 sm:w-32">
              Rang
            </th>
            <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-3 sm:px-4 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
              Spieler
            </th>
            <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-3 sm:px-4 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider hidden sm:table-cell">
              Alias
            </th>
            <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-2 sm:px-3 py-2.5 text-center text-xs font-bold text-gray-500 uppercase tracking-wider w-px">
              Kontakt
            </th>
            <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-3 sm:px-4 py-2.5 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">
              Zweit-Rang
            </th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {visibleHelpers.map((h, idx) => {
            const mainRank = getHelperRank(h, viewCategory, activePeriod);
            const prevPeriodRank = previousViewPeriod
              ? getHelperRank(h, viewCategory, previousViewPeriod)
              : undefined;
            const rankParts = parseRankParts(mainRank);
            const currentTeam = rankParts ? rankParts[0] : null;
            const isNewTeam =
              idx > 0 && lastReadOnlyTeam !== null && currentTeam !== null && currentTeam !== lastReadOnlyTeam;
            if (currentTeam !== null) {
              lastReadOnlyTeam = currentTeam;
            }
            const topBorderClass =
              idx === 0 ? '' : isNewTeam ? 'border-t-2 border-slate-300' : 'border-t border-gray-100';
            const contactPhone = h.telefon || h.telefonEltern || '';
            const waUrl = toWhatsappUrl(contactPhone);

            return (
              <tr key={h.id} className="hover:bg-blue-50/40 transition-colors">
                <td className={`${topBorderClass} px-3 sm:px-4 py-2 whitespace-nowrap`}>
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
                <td className={`${topBorderClass} px-3 sm:px-4 py-2 text-sm font-bold text-gray-900`}>
                  {onJumpToMember ? (
                    <button
                      type="button"
                      onClick={() => onJumpToMember(h.id)}
                      className="text-left hover:text-blue-700 hover:underline focus:outline-none transition-colors cursor-pointer"
                      title={`${h.name} im Mitglieder-Tab anzeigen`}
                    >
                      {h.name}
                    </button>
                  ) : (
                    h.name
                  )}
                </td>
                <td className={`${topBorderClass} px-3 sm:px-4 py-2 text-xs font-semibold text-gray-500 hidden sm:table-cell`}>
                  {h.alias}
                </td>
                <td className={`${topBorderClass} px-2 sm:px-3 py-2 whitespace-nowrap text-center`}>
                  {contactPhone ? (
                    <div className="inline-flex items-center justify-center gap-1">
                      <a
                        href={`tel:${contactPhone}`}
                        className="text-blue-600 bg-blue-50 p-1.5 rounded-full hover:bg-blue-100 transition-colors shadow-2xs"
                        title={`${h.name} anrufen (${contactPhone})`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-600 bg-emerald-50 p-1.5 rounded-full hover:bg-emerald-100 transition-colors shadow-2xs"
                          title={`${h.name} per WhatsApp schreiben`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-gray-300">—</span>
                  )}
                </td>
                <td className={`${topBorderClass} px-3 sm:px-4 py-2 text-right whitespace-nowrap`}>
                  {renderSecondaryBadge(h)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
// --- END OF FILE ---