// src/features/Sudoku/components/SudokuBoard.tsx
// [2026-12-25] - FEATURE: Visuelle Rückmeldung im 2-Reihen-Modus ('isDualKeypad'): 1x Tippen = normale Auswahl (Zahl oder Notiz), nach Notiz-Eintrag = hellblauer Notiz-Fokus (obere Reihe schaltet sicher auf Gelb-Suche).
// [2026-12-16] - UX-IMPROVEMENT: Notiz-Modus färbt Außenrahmen und 3x3-Blocktrennlinien blau (isNotesMode), um Fehleingaben zu verhindern.
// [2026-12-16] - UX-IMPROVEMENT: Coach-Vorschau differenziert nun Muster-Zellen (Amber + Ziffer-Highlight) und Streich-Zellen (Rose + rot durchgestrichene Kandidaten).
// [2026-12-15] - FEATURE: Coach-Zielzelle & Hilfszellen-Markierung (emerald) für den Lern-Coach ergänzt.
// [2026-10-27] - FEATURE: Zwillingspaar-Notizen (pairNotes) im 3x3-Notizgitter in kräftigem Blau & fett dargestellt.
// [2026-10-23] - UX-FIX: Deselect-Klick auf den Hintergrund (onClick(null)) und stopPropagation für Child-Elemente.
import React from 'react';
import type { CellData } from '../hooks/useSudokuGame';
import type { CoachElimination, CoachSourcePreview } from '../utils/sudokuCoach';

interface SudokuBoardProps {
  board: CellData[];
  selectedCell: number | null;
  activeHighlightNumber: number | null;
  onSelectCell: (index: number | null) => void;
  disabled?: boolean;
  activeRowMemos: number[];
  activeColMemos: number[];
  missingInRows: Record<number, number[]>;
  missingInCols: Record<number, number[]>;
  onToggleRowMemo: (row: number) => void;
  onToggleColMemo: (col: number) => void;
  isNotesMode?: boolean;
  isDualKeypad?: boolean;
  isCellArmedForValue?: boolean;
  coachTargetIndex?: number | null;
  coachHighlightIndices?: number[];
  coachSourcePreviews?: CoachSourcePreview[];
  coachBlockerIndices?: number[];
  coachRayIndices?: number[];
  coachEliminations?: CoachElimination[];
}

export const SudokuBoard: React.FC<SudokuBoardProps> = ({
  board,
  selectedCell,
  activeHighlightNumber,
  onSelectCell,
  disabled = false,
  activeRowMemos,
  activeColMemos,
  missingInRows,
  missingInCols,
  onToggleRowMemo,
  onToggleColMemo,
  isNotesMode = false,
  isDualKeypad = false,
  isCellArmedForValue = false,
  coachTargetIndex = null,
  coachHighlightIndices = [],
  coachSourcePreviews = [],
  coachBlockerIndices = [],
  coachRayIndices = [],
  coachEliminations = [],
}) => {
  const selectedRow = selectedCell !== null ? Math.floor(selectedCell / 9) : null;
  const selectedCol = selectedCell !== null ? selectedCell % 9 : null;
  const selectedBlock = selectedCell !== null ? Math.floor(selectedRow! / 3) * 3 + Math.floor(selectedCol! / 3) : null;
  const sourcePreviewMap = new Map<number, CoachSourcePreview>(
    coachSourcePreviews.map((item) => [item.cellIndex, item])
  );
  const elimMap = new Map<number, CoachElimination>(
    coachEliminations.map((item) => [item.cellIndex, item])
  );
  const blockerSet = new Set<number>(coachBlockerIndices);
  const raySet = new Set<number>(coachRayIndices);

  return (
    <div 
      className="w-full max-w-lg mx-auto flex flex-col items-center select-none cursor-default"
      onClick={() => onSelectCell(null)}
    >
      {/* OBERER RAND: Spalten-Memos (0 bis 8) - Exakt ausgerichtet durch Platzhalter */}
      <div className="w-full flex items-stretch gap-1 mb-1">
        {/* Unsichtbarer Platzhalter für die linke Zeilen-Memo-Spalte */}
        <div className="w-12 flex-shrink-0"></div>
        
        {/* Spalten-Memos über dem flex-1 Grid */}
        <div className="flex-1 grid grid-cols-9 gap-px">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((colIndex) => {
            const isActive = activeColMemos.includes(colIndex);
            const missing = missingInCols[colIndex] || [];
            return (
              <div
                key={`col-memo-${colIndex}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleColMemo(colIndex);
                }}
                className={`h-12 flex flex-col items-center justify-center rounded cursor-pointer transition-colors text-[9px] font-mono leading-tight ${
                  isActive ? 'bg-amber-100 border border-amber-300 text-amber-800' : 'bg-slate-200/60 hover:bg-slate-200 text-slate-400'
                }`}
                title="Klick für Spalten-Notiz"
              >
                {isActive ? (
                  <div className="grid grid-cols-3 gap-0.5 text-[8px] font-bold">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                      <span key={n} className={missing.includes(n) ? 'opacity-100 text-amber-900' : 'opacity-20 text-slate-400'}>
                        {n}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs">↕ {colIndex + 1}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Unsichtbarer Platzhalter für die rechte Zeilen-Memo-Spalte (nur sm+) */}
        <div className="w-12 flex-shrink-0 hidden sm:block"></div>
      </div>

      {/* MITTLERER BEREICH: Linker Rand + 9x9 Gitter + Rechter Rand */}
      <div className="w-full flex items-stretch gap-1">
        {/* LINKER RAND: Zeilen-Memos (0 bis 8) */}
        <div className="w-12 flex flex-col gap-px">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((rowIndex) => {
            const isActive = activeRowMemos.includes(rowIndex);
            const missing = missingInRows[rowIndex] || [];
            return (
              <div
                key={`row-memo-l-${rowIndex}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleRowMemo(rowIndex);
                }}
                className={`flex-1 flex items-center justify-center rounded cursor-pointer transition-colors text-[9px] font-mono ${
                  isActive ? 'bg-amber-100 border border-amber-300 text-amber-800 p-0.5' : 'bg-slate-200/60 hover:bg-slate-200 text-slate-400'
                }`}
                title="Klick für Zeilen-Notiz"
              >
                {isActive ? (
                  <div className="grid grid-cols-3 gap-0.5 text-[8px] font-bold text-center leading-none">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                      <span key={n} className={missing.includes(n) ? 'opacity-100 text-amber-900' : 'opacity-20 text-slate-400'}>
                        {n}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-[10px]">↔ {rowIndex + 1}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* DAS 9x9 SPIELFELD */}
        <div
          className={`flex-1 aspect-square bg-slate-300 border-4 grid grid-cols-9 grid-rows-9 gap-px p-px transition-colors ${
            isNotesMode ? 'border-blue-600 ring-2 ring-blue-300/60' : 'border-slate-800'
          }`}
        >
          {board.map((cell) => {
            const isSelected = cell.index === selectedCell;
            const isCrosshair = !isSelected && selectedCell !== null && (cell.row === selectedRow || cell.col === selectedCol || cell.block === selectedBlock);
            const isHighlightedNumber = activeHighlightNumber !== null && cell.value === activeHighlightNumber;
            const elimPreview = elimMap.get(cell.index);
            const sourcePreview = sourcePreviewMap.get(cell.index);
            const isCoachElim = Boolean(elimPreview);
            const isCoachSource = !isCoachElim && Boolean(sourcePreview);
            const isCoachTarget = coachTargetIndex === cell.index;
            const isCoachBlocker = !isCoachTarget && !isCoachElim && !isCoachSource && blockerSet.has(cell.index);
            const isCoachRay = !isCoachTarget && !isCoachElim && !isCoachSource && !isCoachBlocker && raySet.has(cell.index);
            const isCoachHighlight = !isCoachTarget && !isCoachElim && !isCoachSource && !isCoachBlocker && !isCoachRay && coachHighlightIndices.includes(cell.index);
            
            let bgClass = 'bg-white';
            if (cell.isConflict) {
              bgClass = 'bg-red-200';
            } else if (isCoachTarget) {
              bgClass = 'bg-emerald-200 ring-2 ring-inset ring-emerald-600';
            } else if (isSelected) {
              if (isDualKeypad) {
                if (cell.value === null && !isCellArmedForValue) {
                  bgClass = 'bg-sky-100 ring-2 ring-inset ring-blue-500';
                } else {
                  bgClass = 'bg-blue-300';
                }
              } else {
                bgClass = isNotesMode ? 'bg-blue-200 ring-2 ring-inset ring-blue-600' : 'bg-blue-300';
              }
            } else if (isCoachElim) {
              bgClass = 'bg-rose-50 ring-2 ring-inset ring-rose-300';
            } else if (isCoachSource) {
              bgClass = 'bg-amber-100 ring-2 ring-inset ring-amber-500';
            } else if (isCoachBlocker) {
              bgClass = 'bg-amber-200 ring-2 ring-inset ring-amber-500';
            } else if (isCoachRay) {
              bgClass = 'bg-amber-50';
            } else if (isCoachHighlight) {
              bgClass = 'bg-emerald-50 ring-1 ring-inset ring-emerald-200';
            } else if (isHighlightedNumber) {
              bgClass = 'bg-yellow-200';
            } else if (isCrosshair) {
              bgClass = 'bg-blue-50';
            }

            let textClass = 'text-slate-900';
            if (cell.isConflict) {
              textClass = 'text-red-600 font-bold';
            } else if (cell.isFixed) {
              textClass = 'text-slate-800 font-black';
            } else {
              textClass = 'text-blue-600 font-medium';
            }

            const blockBorderColor = isNotesMode ? 'border-blue-600' : 'border-slate-800';
            const borderRight = cell.col === 2 || cell.col === 5 ? `border-r-2 ${blockBorderColor}` : '';
            const borderBottom = cell.row === 2 || cell.row === 5 ? `border-b-2 ${blockBorderColor}` : '';

            return (
              <div
                key={cell.index}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!disabled) onSelectCell(cell.index);
                }}
                className={`relative flex items-center justify-center cursor-pointer select-none text-xl sm:text-2xl ${bgClass} ${textClass} ${borderRight} ${borderBottom}`}
                style={{ touchAction: 'manipulation' }}
              >
                {cell.value ? (
                  <span>{cell.value}</span>
                ) : (
                  (cell.notes.length > 0 || elimPreview || sourcePreview) && (
                    <div className="absolute inset-0.5 grid grid-cols-3 grid-rows-3 text-[9px] sm:text-[10px] leading-none font-normal text-slate-500">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
                        const baseNotes = cell.notes.length > 0
                          ? cell.notes
                          : elimPreview
                            ? [...elimPreview.remainingCandidates, ...elimPreview.digits]
                            : sourcePreview
                              ? sourcePreview.candidates
                              : [];
                        const isElimDigit = elimPreview?.digits.includes(n) ?? false;
                        const isSourceDigit = !isElimDigit && (sourcePreview?.highlightDigits.includes(n) ?? false);
                        const hasNote = baseNotes.includes(n) || isElimDigit || isSourceDigit;
                        const isPairNote = cell.notes.includes(n) && (cell.pairNotes?.includes(n) ?? false);

                        let noteClass = 'text-slate-500 font-normal';
                        if (isElimDigit) {
                          noteClass = 'text-red-600 font-black line-through bg-red-100 rounded-sm';
                        } else if (isSourceDigit) {
                          noteClass = 'text-amber-950 font-black bg-amber-300/80 rounded-sm';
                        } else if (isPairNote) {
                          noteClass = isSelected
                            ? 'text-blue-900 font-black scale-110'
                            : 'text-blue-600 font-black scale-110';
                        }

                        return (
                          <div
                            key={n}
                            className={`flex items-center justify-center ${noteClass}`}
                          >
                            {hasNote ? n : ''}
                          </div>
                        );
                      })}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>

        {/* RECHTER RAND: Zeilen-Memos (alternativ für größere Displays) */}
        <div className="w-12 hidden sm:flex flex-col gap-px">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((rowIndex) => {
            const isActive = activeRowMemos.includes(rowIndex);
            const missing = missingInRows[rowIndex] || [];
            return (
              <div
                key={`row-memo-r-${rowIndex}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleRowMemo(rowIndex);
                }}
                className={`flex-1 flex items-center justify-center rounded cursor-pointer transition-colors text-[9px] font-mono ${
                  isActive ? 'bg-amber-100 border border-amber-300 text-amber-800 p-0.5' : 'bg-slate-200/60 hover:bg-slate-200 text-slate-400'
                }`}
                title="Klick für Zeilen-Notiz"
              >
                {isActive ? (
                  <div className="grid grid-cols-3 gap-0.5 text-[8px] font-bold text-center leading-none">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                      <span key={n} className={missing.includes(n) ? 'opacity-100 text-amber-900' : 'opacity-20 text-slate-400'}>
                        {n}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-[10px]">↔ {rowIndex + 1}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
// --- END OF FILE ---
