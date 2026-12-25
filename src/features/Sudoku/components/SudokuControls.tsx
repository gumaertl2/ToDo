// src/features/Sudoku/components/SudokuControls.tsx
// [2026-12-25] - UX-IMPROVEMENT: Gelber Tastenrahmen (border-yellow-400) in der Haupt-Ziffernreihe signalisiert in 1- und 2-Reihen-Ansicht sofort den aktiven Gelb-Suchmodus vs. grauer Rahmen bei scharfer Zahleneingabe.
// [2026-12-25] - FEATURE: Optionaler 2-Reihen-Modus ('isDualKeypad'): Obere Ziffernreihe direkt unter dem Spiel (1x Feld tippen -> Zahl eintragen; nach Notiz-Tipp automatisch Gelb-Suche), Werkzeuge als Puffer in der Mitte, blaue Direkt-Notiz-Reihe unten.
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
  onNoteInput?: (num: number) => void;
  onClearCell: () => void;
  onHint: () => void;
  onRescue: () => void;
  completedNumbers: number[];
  activeHighlightNumber: number | null;
  onToggleHighlight: (num: number) => void;
  hasSelectedCell: boolean;
  selectedCellHasValue?: boolean;
  isDualKeypad?: boolean;
  isCellArmedForValue?: boolean;
  disabled?: boolean;
  isPracticeMode?: boolean;
  isCoachActive?: boolean;
  onAskCoach?: () => void;
}

export const SudokuControls: React.FC<SudokuControlsProps> = ({
  isNotesMode,
  onToggleNotes,
  onNumberInput,
  onNoteInput,
  onClearCell,
  onHint,
  onRescue,
  completedNumbers,
  activeHighlightNumber,
  onToggleHighlight,
  hasSelectedCell,
  selectedCellHasValue = false,
  isDualKeypad = false,
  isCellArmedForValue = false,
  disabled = false,
  isPracticeMode = false,
  isCoachActive = false,
  onAskCoach,
}) => {
  const canPlaceValueInDual = isDualKeypad && hasSelectedCell && !selectedCellHasValue && isCellArmedForValue;
  const canInputInSingle = !isDualKeypad && hasSelectedCell && !selectedCellHasValue && activeHighlightNumber === null;
  const isSearchMode = isDualKeypad ? !canPlaceValueInDual : !canInputInSingle;
  const canWriteNoteInDual = isDualKeypad && hasSelectedCell && !selectedCellHasValue;

  const handleNumberClick = (num: number) => {
    if (disabled) return;

    if (isDualKeypad) {
      if (canPlaceValueInDual) {
        if (!completedNumbers.includes(num)) {
          onNumberInput(num);
        }
      } else {
        onToggleHighlight(num);
      }
      return;
    }
    
    // Eiserne Regel (1-Reihen-Standard): Nur wenn ein leeres Feld ausgewählt ist (keine Zahl drin!) UND unten KEINE Zahl gelb leuchtet,
    // wird eine Zahl (oder Notiz) in das Feld eingetragen. Sonst schaltet die Leiste nur die Gelb-Suche!
    if (hasSelectedCell && !selectedCellHasValue && activeHighlightNumber === null) {
      if (!completedNumbers.includes(num)) {
        onNumberInput(num);
      }
    } else {
      onToggleHighlight(num);
    }
  };

  const handleNoteRowClick = (num: number) => {
    if (disabled || !canWriteNoteInDual || completedNumbers.includes(num)) return;
    onNoteInput?.(num);
  };

  const renderToolbar = () => (
    <div className="flex justify-between gap-1.5 px-1">
      <button
        onClick={onClearCell}
        disabled={disabled || !hasSelectedCell}
        className="flex-1 flex flex-col items-center justify-center py-1.5 sm:py-2 bg-slate-100 rounded-xl active:bg-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ touchAction: 'manipulation' }}
      >
        <span className="text-lg sm:text-xl mb-0.5">🗑️</span>
        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600">Löschen</span>
      </button>

      <button
        onClick={onRescue}
        disabled={disabled}
        className="flex-1 flex flex-col items-center justify-center py-1.5 sm:py-2 bg-slate-100 rounded-xl active:bg-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ touchAction: 'manipulation' }}
      >
        <span className="text-lg sm:text-xl mb-0.5">🛟</span>
        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600">Retten</span>
      </button>

      {!isPracticeMode && (
        <button
          onClick={onHint}
          disabled={disabled || !hasSelectedCell}
          className="flex-1 flex flex-col items-center justify-center py-1.5 sm:py-2 bg-slate-100 rounded-xl active:bg-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed relative"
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
          className={`flex-1 flex flex-col items-center justify-center py-1.5 sm:py-2 rounded-xl transition-colors ${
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

      {!isDualKeypad && (
        <button
          onClick={onToggleNotes}
          disabled={disabled}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 sm:py-2 rounded-xl transition-colors ${
            isNotesMode ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 active:bg-slate-200'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
          style={{ touchAction: 'manipulation' }}
        >
          <span className="text-lg sm:text-xl mb-0.5">✏️</span>
          <span className={`text-[10px] sm:text-[11px] font-semibold ${isNotesMode ? 'text-white' : 'text-slate-600'}`}>Notizen</span>
        </button>
      )}
    </div>
  );

  const renderMainDigitRow = () => (
    <div className="grid grid-cols-9 gap-1.5 px-1">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
        const isCompleted = completedNumbers.includes(num);
        const isHighlighted = activeHighlightNumber === num;
        
        let btnClass = "bg-white border-2 border-slate-200 text-slate-800 active:bg-slate-100 shadow-sm";
        
        if (isHighlighted && isSearchMode) {
          btnClass = "bg-yellow-200 border-2 border-yellow-500 text-slate-900 shadow-sm";
        } else if (isCompleted) {
          btnClass = "bg-slate-50 border-2 border-slate-100 text-slate-300 opacity-50";
        } else if (isSearchMode) {
          btnClass = "bg-white border-2 border-yellow-400 text-slate-800 active:bg-yellow-50 shadow-sm";
        } else if (!isDualKeypad && isNotesMode) {
          btnClass = "bg-blue-50 border-2 border-blue-300 text-blue-700 active:bg-blue-100 shadow-sm";
        }

        const heightClass = isDualKeypad ? 'h-11 sm:h-13' : 'h-12 sm:h-14';

        return (
          <button
            key={num}
            onClick={() => handleNumberClick(num)}
            disabled={disabled}
            className={`${heightClass} flex items-center justify-center rounded-xl text-xl sm:text-2xl font-bold transition-all ${btnClass}`}
            style={{ touchAction: 'manipulation' }}
          >
            {num}
          </button>
        );
      })}
    </div>
  );

  if (isDualKeypad) {
    return (
      <div className="w-full max-w-md mx-auto mt-2.5 sm:mt-4 flex flex-col gap-2">
        {/* OBERE REIHE: Direkt unter dem Spiel -> Zahl eintragen oder Gelb-Suche */}
        <div className="flex flex-col gap-1">
          <div className="px-1.5 flex items-center justify-between text-[10px] font-semibold">
            {canPlaceValueInDual ? (
              <span className="text-slate-700">🔢 Echte Zahl eintragen</span>
            ) : (
              <span className="text-slate-500">🔍 Zahlen-Suche (gelb markieren)</span>
            )}
          </div>
          {renderMainDigitRow()}
        </div>

        {/* MITTE: Werkzeuge als räumlicher Sicherheits-Puffer */}
        {renderToolbar()}

        {/* UNTERE REIHE: Reine Direkt-Notizen (1x grau · 2x blau · 3x löschen) */}
        <div className="flex flex-col gap-1">
          <div className="px-1.5 flex items-center justify-between text-[10px] font-semibold text-blue-700/80">
            <span>✏️ Direkt-Notizen (1× grau · 2× blau · 3× weg)</span>
          </div>
          <div className="grid grid-cols-9 gap-1.5 px-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
              const isCompleted = completedNumbers.includes(num);
              const isNoteEnabled = canWriteNoteInDual && !isCompleted && !disabled;

              const noteBtnClass = isNoteEnabled
                ? 'bg-blue-50 border-2 border-blue-300 text-blue-700 active:bg-blue-100 shadow-sm'
                : 'bg-slate-100 border border-slate-200 text-slate-400 opacity-45 cursor-not-allowed';

              return (
                <button
                  key={`note-${num}`}
                  onClick={() => handleNoteRowClick(num)}
                  disabled={!isNoteEnabled}
                  className={`h-9 sm:h-10 flex items-center justify-center rounded-xl text-base sm:text-lg font-bold transition-all ${noteBtnClass}`}
                  style={{ touchAction: 'manipulation' }}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto mt-4 sm:mt-6 flex flex-col gap-3">
      {/* WERKZEUG-LEISTE (Löschen, Retten, Joker, ggf. Coach, Bleistift) */}
      {renderToolbar()}

      {/* ZIFFERNBLOCK (1-9 in einer einzigen Reihe) */}
      {renderMainDigitRow()}
    </div>
  );
};
// --- END OF FILE ---
