// [2026-12-10] [16:21] - REFACTOR: Feststehende Kopf- & Bearbeitungsleiste des Ansehen-Tabs (Kategorie, Halbserien-Wahl, Suche, 'Neu sortieren', 'Nur Fehler / Lücken', '+ Spieler hinzufügen') in eigene UI-Komponente ausgelagert.
// src/features/Users/components/ranking/RankingViewToolbar.tsx
import React from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Edit2,
  Search,
  UserPlus,
  X
} from 'lucide-react';
import type { Helper } from '../../../../core/types/models';
import {
  formatPeriodLabel,
  type RankingCategory,
  type RankingPeriodKey
} from '../../utils/rankingUtils';
import type { RankingDraftValidation } from './rankingDraftUtils';

interface RankingViewToolbarProps {
  viewCategory: RankingCategory;
  onSwitchCategory: (cat: RankingCategory) => void;
  adultCount: number;
  youthCount: number;
  activePeriod: RankingPeriodKey;
  activeViewPeriodOptions: RankingPeriodKey[];
  onSwitchActivePeriod: (period: RankingPeriodKey) => void;
  countForPeriod: (category: RankingCategory, period: RankingPeriodKey) => number;
  clubActiveForViewCategory?: RankingPeriodKey;
  isViewingActivePeriod: boolean;
  canActivateViewedPeriod: boolean;
  onActivateViewedPeriod: () => void;
  isAllowedToManage: boolean;
  activeViewCount: number;
  isSaving: boolean;
  isEditingRanks: boolean;
  onStartEditRanks: () => void;
  searchTerm: string;
  onChangeSearchTerm: (term: string) => void;
  showOnlyProblems: boolean;
  onChangeShowOnlyProblems: (val: boolean) => void;
  draftRowOrderCount: number;
  draftValidation: RankingDraftValidation;
  onSortDraftRows: () => void;
  isAddPlayerOpen: boolean;
  onToggleAddPlayerOpen: () => void;
  onCloseAddPlayerOpen: () => void;
  addPlayerSearch: string;
  onChangeAddPlayerSearch: (val: string) => void;
  availableUnrankedHelpers: Helper[];
  onAddPlayerToDraft: (helper: Helper) => void;
}

export const RankingViewToolbar: React.FC<RankingViewToolbarProps> = ({
  viewCategory,
  onSwitchCategory,
  adultCount,
  youthCount,
  activePeriod,
  activeViewPeriodOptions,
  onSwitchActivePeriod,
  countForPeriod,
  clubActiveForViewCategory,
  isViewingActivePeriod,
  canActivateViewedPeriod,
  onActivateViewedPeriod,
  isAllowedToManage,
  activeViewCount,
  isSaving,
  isEditingRanks,
  onStartEditRanks,
  searchTerm,
  onChangeSearchTerm,
  showOnlyProblems,
  onChangeShowOnlyProblems,
  draftRowOrderCount,
  draftValidation,
  onSortDraftRows,
  isAddPlayerOpen,
  onToggleAddPlayerOpen,
  onCloseAddPlayerOpen,
  addPlayerSearch,
  onChangeAddPlayerSearch,
  availableUnrankedHelpers,
  onAddPlayerToDraft
}) => {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-gray-100 p-1 rounded-xl w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onSwitchCategory('ADULT')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                viewCategory === 'ADULT' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Erwachsene ({adultCount})
            </button>
            <button
              type="button"
              onClick={() => onSwitchCategory('YOUTH')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                viewCategory === 'YOUTH' ? 'bg-white text-purple-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Jugend ({youthCount})
            </button>
          </div>

          {activeViewPeriodOptions.length > 1 ? (
            <div className="relative flex items-center w-full sm:w-auto">
              <Calendar
                className={`w-3.5 h-3.5 absolute left-2.5 pointer-events-none ${
                  isViewingActivePeriod ? 'text-emerald-600' : 'text-amber-600'
                }`}
              />
              <select
                value={activePeriod}
                onChange={e => onSwitchActivePeriod(e.target.value)}
                className={`w-full sm:w-auto appearance-none pl-8 pr-8 py-1.5 text-xs sm:text-sm font-bold border rounded-xl focus:outline-none focus:ring-2 cursor-pointer ${
                  isViewingActivePeriod
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900 focus:ring-emerald-400'
                    : 'bg-amber-50/80 border-amber-200 text-amber-900 focus:ring-amber-400'
                }`}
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
              <ChevronDown
                className={`w-3.5 h-3.5 absolute right-2.5 pointer-events-none ${
                  isViewingActivePeriod ? 'text-emerald-700' : 'text-amber-700'
                }`}
              />
            </div>
          ) : (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border rounded-xl whitespace-nowrap ${
                isViewingActivePeriod
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50/80 border-amber-200 text-amber-900'
              }`}
            >
              <Calendar className={`w-3.5 h-3.5 ${isViewingActivePeriod ? 'text-emerald-600' : 'text-amber-600'}`} />
              <span>{formatPeriodLabel(activePeriod)}</span>
              {isViewingActivePeriod && <span className="text-emerald-700">· Aktuell</span>}
            </span>
          )}

          {canActivateViewedPeriod && (
            <button
              type="button"
              disabled={isSaving}
              onClick={onActivateViewedPeriod}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-colors shadow-2xs disabled:opacity-50 whitespace-nowrap"
              title="Diese Halbserie als aktuelle Rangliste für alle Sortierungen in der App aktivieren"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Als aktuell aktivieren</span>
            </button>
          )}

          {isAllowedToManage && activeViewCount > 0 && !isEditingRanks && (
            <button
              type="button"
              onClick={onStartEditRanks}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors whitespace-nowrap"
              title="Ranglistenplätze direkt in dieser Tabelle bearbeiten"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Bearbeiten</span>
            </button>
          )}
        </div>

        {!showOnlyProblems && (
          <div className="relative flex-1 min-w-[215px] sm:w-64 sm:flex-initial">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Spieler oder Rang suchen..."
              value={searchTerm}
              onChange={e => onChangeSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => onChangeSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {isEditingRanks && (
        <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onSortDraftRows}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-gray-800 bg-white hover:bg-gray-100 border border-gray-300 rounded-lg transition-colors shadow-2xs"
              title="Zeilen jetzt nach den neu eingegebenen Rangnummern sortieren"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-blue-600" />
              <span>Neu sortieren</span>
            </button>

            <div className="inline-flex items-center bg-white p-0.5 rounded-lg border border-gray-300 shadow-2xs">
              <button
                type="button"
                onClick={() => onChangeShowOnlyProblems(false)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                  !showOnlyProblems ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Alle ({draftRowOrderCount})
              </button>
              <button
                type="button"
                onClick={() => onChangeShowOnlyProblems(true)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 ${
                  showOnlyProblems
                    ? draftValidation.hardErrorCount > 0
                      ? 'bg-red-600 text-white'
                      : 'bg-amber-500 text-white'
                    : draftValidation.hardErrorCount > 0
                      ? 'text-red-700 bg-red-50 hover:bg-red-100'
                      : draftValidation.missingGaps.length > 0
                        ? 'text-amber-800 bg-amber-50 hover:bg-amber-100'
                        : 'text-gray-500 hover:text-gray-800'
                }`}
                title="Zeigt nur doppelte Plätze, fehlende Positionen (Lücken) und ungültige Eingaben"
              >
                {draftValidation.totalProblemCount > 0 && <AlertTriangle className="w-3 h-3 shrink-0" />}
                <span>Nur Fehler / Lücken ({draftValidation.totalProblemCount})</span>
              </button>
            </div>
          </div>

          <div className="relative ml-auto">
            <button
              type="button"
              onClick={onToggleAddPlayerOpen}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-blue-700 bg-white hover:bg-blue-100 border border-blue-300 rounded-lg transition-colors shadow-2xs whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ Spieler hinzufügen</span>
            </button>

            {isAddPlayerOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={onCloseAddPlayerOpen} />
                <div className="absolute right-0 top-full mt-1.5 w-72 max-w-[calc(100vw-2.5rem)] bg-white border border-gray-200 rounded-xl shadow-xl z-40 overflow-hidden">
                  <div className="p-2 border-b border-gray-100 bg-gray-50">
                    <input
                      autoFocus
                      type="text"
                      value={addPlayerSearch}
                      onChange={e => onChangeAddPlayerSearch(e.target.value)}
                      placeholder="Mitglied suchen..."
                      className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-gray-100">
                    {availableUnrankedHelpers.length === 0 ? (
                      <div className="p-3 text-xs text-center text-gray-400">Keine weiteren Mitglieder gefunden.</div>
                    ) : (
                      availableUnrankedHelpers.map(h => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => onAddPlayerToDraft(h)}
                          className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 flex items-center justify-between gap-2 transition-colors"
                        >
                          <span className="font-bold text-gray-800 truncate">{h.name}</span>
                          <span className="text-[10px] text-blue-600 font-bold shrink-0">+ Aufnehmen</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
// --- END OF FILE ---