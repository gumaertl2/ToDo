// src/features/Sudoku/components/SudokuControls.tsx
// [2026-12-16] - BUGFIX: 'selectedCellHasValue' verhindert Überschreiben gefüllter Zellen über die untere Ziffernleiste (schaltet stattdessen immer das Highlight um).
// [2026-12-16] - FEATURE: '🎓 Coach'-Button auch im Rangliste-Modus sichtbar (löst Wechsel in den Üben-Modus aus).
// [2026-12-15] - FEATURE: '🎓 Coach'-Button für den Üben-Modus ergänzt.
// [2026-11-05] - UX-FIX: Doppelte Sicherung in handleNumberClick (hasSelectedCell && activeHighlightNumber === null), damit niemals eine Zahl ins Brett geschrieben wird, solange in der unteren Leiste eine Zahl gelb markiert ist.
// [2026-10-24] - TWEAK: Beschriftung für den Tipp-Button auf 'Tipp (+600s)' aktualisiert.
// [2026-10-23] - FEATURE: '🛟 Retten' (Rescue) Button in die Werkzeugleiste integriert.
// [2026-10-22] - FEATURE: SudokuControls UI. Ziffernblock in kompakter 9er-Reihe.
import React from 'react';

interface SudokuControlsProps {
  isNotesMode: boolean;
  onToggleNotes: () => void;
  onNumberInput: (num: number) => void;
  onClearCell: () => void;
  onHint: () => void;
  onRescue: () => void;
  completedNumbers: number[];
  activeHighlightNumber: number | null;
  onToggleHighlight: (num: number) => void;
  hasSelectedCell: boolean;
  selectedCellHasValue?: boolean;
  disabled?: boolean;
  isPracticeMode?: boolean;
  isCoachActive?: boolean;
  onAskCoach?: () => void;
}

export const SudokuControls: React.FC<SudokuControlsProps> = ({
  isNotesMode,
  onToggleNotes,
  onNumberInput,
  onClearCell,
  onHint,
  onRescue,
  completedNumbers,
  activeHighlightNumber,
  onToggleHighlight,
  hasSelectedCell,
  selectedCellHasValue = false,
  disabled = false,
  isPracticeMode = false,
  isCoachActive = false,
  onAskCoach,
}) => {

  const handleNumberClick = (num: number) => {
    if (disabled) return;
    
    // Eiserne Regel: Nur wenn ein leeres Feld ausgewählt ist (keine Zahl drin!) UND unten KEINE Zahl gelb leuchtet,
    // wird eine Zahl (oder Notiz) in das Feld eingetragen. Sonst schaltet die Leiste nur die Gelb-Suche!
    if (hasSelectedCell && !selectedCellHasValue && activeHighlightNumber === null) {
      if (!completedNumbers.includes(num)) {
        onNumberInput(num);
      }
    } else {
      onToggleHighlight(num);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto mt-4 sm:mt-6 flex flex-col gap-3">
      {/* WERKZEUG-LEISTE (Löschen, Retten, Joker, ggf. Coach, Bleistift) */}
      <div className="flex justify-between gap-1.5 px-1">
        <button
          onClick={onClearCell}
          disabled={disabled || !hasSelectedCell}
          className="flex-1 flex flex-col items-center justify-center py-2 bg-slate-100 rounded-xl active:bg-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ touchAction: 'manipulation' }}
        >
          <span className="text-lg sm:text-xl mb-0.5">🗑️</span>
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600">Löschen</span>
        </button>

        <button
          onClick={onRescue}
          disabled={disabled}
          className="flex-1 flex flex-col items-center justify-center py-2 bg-slate-100 rounded-xl active:bg-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ touchAction: 'manipulation' }}
        >
          <span className="text-lg sm:text-xl mb-0.5">🛟</span>
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600">Retten</span>
        </button>

        {!isPracticeMode && (
          <button
            onClick={onHint}
            disabled={disabled || !hasSelectedCell}
            className="flex-1 flex flex-col items-center justify-center py-2 bg-slate-100 rounded-xl active:bg-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed relative"
            style={{ touchAction: 'manipulation' }}
          >
            <span className="text-lg sm:text-xl mb-0.5">💡</span>
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600">Tipp (+600s)</span>
            <div className="absolute top-1 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
          </button>
        )}

        {onAskCoach && (
          <button
            onClick={onAskCoach}
            disabled={disabled}
            className={`flex-1 flex flex-col items-center justify-center py-2 rounded-xl transition-colors ${
              isCoachActive
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200 active:bg-emerald-100'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
            style={{ touchAction: 'manipulation' }}
          >
            <span className="text-lg sm:text-xl mb-0.5">🎓</span>
            <span className={`text-[10px] sm:text-[11px] font-semibold ${isCoachActive ? 'text-white' : 'text-emerald-700'}`}>Coach</span>
          </button>
        )}

        <button
          onClick={onToggleNotes}
          disabled={disabled}
          className={`flex-1 flex flex-col items-center justify-center py-2 rounded-xl transition-colors ${
            isNotesMode ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 active:bg-slate-200'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
          style={{ touchAction: 'manipulation' }}
        >
          <span className="text-lg sm:text-xl mb-0.5">✏️</span>
          <span className={`text-[10px] sm:text-[11px] font-semibold ${isNotesMode ? 'text-white' : 'text-slate-600'}`}>Notizen</span>
        </button>
      </div>

      {/* ZIFFERNBLOCK (1-9 in einer einzigen Reihe) */}
      <div className="grid grid-cols-9 gap-1.5 px-1">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
          const isCompleted = completedNumbers.includes(num);
          const isHighlighted = activeHighlightNumber === num;
          
          let btnClass = "bg-white border-2 border-slate-200 text-slate-800 active:bg-slate-100 shadow-sm";
          
          if (isHighlighted) {
            btnClass = "bg-yellow-200 border-yellow-400 text-slate-900";
          } else if (isCompleted) {
            btnClass = "bg-slate-50 border-slate-100 text-slate-300 opacity-50";
          } else if (isNotesMode && hasSelectedCell) {
            btnClass = "bg-blue-50 border-blue-200 text-blue-700";
          }

          return (
            <button
              key={num}
              onClick={() => handleNumberClick(num)}
              disabled={disabled}
              className={`h-12 sm:h-14 flex items-center justify-center rounded-xl text-xl sm:text-2xl font-bold transition-all ${btnClass}`}
              style={{ touchAction: 'manipulation' }}
            >
              {num}
            </button>
          );
        })}
      </div>
    </div>
  );
};
// --- END OF FILE ---
