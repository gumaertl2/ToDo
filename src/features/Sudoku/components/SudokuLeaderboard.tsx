// src/features/Sudoku/components/SudokuLeaderboard.tsx
// [2026-12-26] - UX-IMPROVEMENT: Hall of Fame startet für Spieler ohne eigenen Eintrag in der gewählten Stufe standardmäßig eingeklappt (Anti-Abschreckung für Einsteiger).
// [2026-12-26] - FEATURE: Hall of Fame begrenzt auf max. 3 Bestwerte pro Spieler + Umschalter auf '👤 Meine Top 10' für die eigenen 10 besten Läufe je Schwierigkeitsgrad.
// [2026-11-06] - FEATURE: Eigenen Ranglisten-Eintrag löschen ('🗑️'-Button ausschließlich für isMe mit Sicherheitsabfrage).
// [2026-10-24] - FEATURE: 2-Klassen-Wertung ('Ohne Hilfe schlägt immer Mit Hilfe') sowie transparente Anzeige von Datum, ✨ Fehlerfrei oder ❌/🛟/💡-Badges in der Hall of Fame implementiert.
// [2026-10-24] - FEATURE: Schwierigkeitsstufe 'expert' (Experte) in den Hall-of-Fame-Tabs und beim Admin-Saison-Reset ergänzt.
// [2026-10-22] - FIX: Import von SudokuDifficulty auf 'type' umgestellt, um Vite SyntaxError beim Build zu beheben.
// [2026-10-22] - FEATURE: SudokuLeaderboard UI. Zeigt die Top 10 Rangliste pro Schwierigkeitsgrad, den Sticky-Rank für den aktuellen Nutzer und den geschützten Admin-Saison-Reset.
import React, { useState, useEffect } from 'react';
import type { SudokuDifficulty } from '../hooks/useSudokuGame';

export interface LeaderboardEntry {
  id: string;
  userId: string;
  userName: string;
  timeInSeconds: number;
  date: number;
  errorCount?: number;
  hintCount?: number;
  rescueCount?: number;
}

interface SudokuLeaderboardProps {
  scores: LeaderboardEntry[];
  currentUserId?: string;
  difficulty: SudokuDifficulty;
  onDifficultyChange: (diff: SudokuDifficulty) => void;
  isAdmin: boolean;
  onResetSeason: (difficulty: SudokuDifficulty) => void;
  onDeleteScore?: (scoreId: string) => void;
}

export const formatTime = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const hasUsedHelp = (entry: LeaderboardEntry): boolean => {
  return (entry.hintCount ?? 0) > 0 || (entry.rescueCount ?? 0) > 0;
};

const MAX_HOF_PER_PLAYER = 3;
const MAX_PERSONAL_SCORES = 10;

export const SudokuLeaderboard: React.FC<SudokuLeaderboardProps> = ({
  scores,
  currentUserId,
  difficulty,
  onDifficultyChange,
  isAdmin,
  onResetSeason,
  onDeleteScore
}) => {
  const [boardMode, setBoardMode] = useState<'club' | 'personal'>('club');
  const [manualExpanded, setManualExpanded] = useState<boolean | null>(null);

  useEffect(() => {
    setManualExpanded(null);
  }, [difficulty]);

  // 2-Klassen-Sortierung:
  // 1. Läufe OHNE Hilfe (hintCount=0 & rescueCount=0) stehen IMMER vor Läufen MIT Hilfe.
  // 2. Innerhalb derselben Klasse entscheidet die schnellste Zeit (inkl. Strafsekunden).
  const sortedScores = [...scores].sort((a, b) => {
    const aHelp = hasUsedHelp(a);
    const bHelp = hasUsedHelp(b);
    if (aHelp !== bHelp) return aHelp ? 1 : -1;
    const diff = a.timeInSeconds - b.timeInSeconds;
    if (diff !== 0) return diff;
    return (a.date || 0) - (b.date || 0);
  });

  // Vereins-Hall-of-Fame: Max. 3 beste Ergebnisse pro Spieler zulassen
  const countsByUser: Record<string, number> = {};
  const clubEligibleScores = sortedScores.filter((entry) => {
    const key = entry.userId || entry.userName;
    const count = countsByUser[key] || 0;
    if (count >= MAX_HOF_PER_PLAYER) return false;
    countsByUser[key] = count + 1;
    return true;
  });

  const top10 = clubEligibleScores.slice(0, 10);
  const top10Ids = new Set(top10.map((s) => s.id));

  // Persönliche Top 10 des eingeloggten Spielers
  const myTop10 = currentUserId
    ? sortedScores.filter((s) => s.userId === currentUserId).slice(0, MAX_PERSONAL_SCORES)
    : [];
  
  // Finde den Vereins-Rang des aktuellen Nutzers (bestes Ergebnis in der 3er-gedeckelten Vereinsliste)
  const myRankIndex = clubEligibleScores.findIndex(s => s.userId === currentUserId);
  const myBestScore = myRankIndex !== -1 ? clubEligibleScores[myRankIndex] : null;
  const isNotInTop10 = myRankIndex >= 10;
  const hasOwnEntries = myTop10.length > 0;
  const isExpanded = manualExpanded !== null ? manualExpanded : hasOwnEntries;

  const difficultyLabel =
    difficulty === 'easy'
      ? 'Leicht'
      : difficulty === 'medium'
      ? 'Mittel'
      : difficulty === 'hard'
      ? 'Schwer'
      : 'Experte';

  const renderRank = (index: number, isPersonalMode = false) => {
    if (!isPersonalMode) {
      if (index === 0) return '🥇';
      if (index === 1) return '🥈';
      if (index === 2) return '🥉';
    }
    return <span className="text-slate-500 font-semibold">{index + 1}.</span>;
  };

  const renderRow = (entry: LeaderboardEntry, index: number, isSticky = false, isPersonalMode = false) => {
    const isMe = Boolean(currentUserId && entry.userId === currentUserId);
    const isInClubTop10 = top10Ids.has(entry.id);
    const errors = entry.errorCount ?? 0;
    const hints = entry.hintCount ?? 0;
    const rescues = entry.rescueCount ?? 0;
    const usedHelp = hints > 0 || rescues > 0;
    const isFlawless = errors === 0 && hints === 0 && rescues === 0;

    return (
      <div 
        key={isSticky ? `sticky-${entry.id}` : entry.id}
        className={`flex items-center justify-between p-3 rounded-lg ${isMe ? 'bg-blue-50 border border-blue-200' : 'bg-white border border-slate-100'}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 text-center text-lg shrink-0">{renderRank(index, isPersonalMode)}</div>
          <div className="flex flex-col min-w-0">
            <div className={`font-medium leading-tight truncate flex items-center gap-1.5 ${isMe ? 'text-blue-800' : 'text-slate-700'}`}>
              <span className="truncate">{entry.userName}</span>
              {isMe && !isPersonalMode && <span className="text-xs text-blue-500 shrink-0">(Du)</span>}
              {isPersonalMode && isInClubTop10 && (
                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded-full shrink-0">
                  🏆 Hall of Fame
                </span>
              )}
            </div>
            {entry.date && (
              <div className="text-[10px] text-slate-400 mt-0.5">
                {new Date(entry.date).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' })}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex flex-col items-end">
            <div className={`font-mono font-bold leading-tight ${isMe ? 'text-blue-700' : 'text-slate-900'}`}>
              {formatTime(entry.timeInSeconds)}
            </div>
            {isFlawless ? (
              <div className="text-[10px] font-semibold text-emerald-600 mt-0.5">
                ✨ Fehlerfrei
              </div>
            ) : (
              <div
                className={`text-[10px] font-semibold mt-0.5 flex items-center gap-1.5 ${
                  usedHelp ? 'text-amber-600' : 'text-rose-500'
                }`}
                title="❌ Tippfehler (+60s) | 🛟 Rettungsring (+180s) | 💡 Tipp (+600s)"
              >
                {errors > 0 && <span>❌ {errors}</span>}
                {rescues > 0 && <span>🛟 {rescues}</span>}
                {hints > 0 && <span>💡 {hints}</span>}
              </div>
            )}
          </div>

          {isMe && onDeleteScore && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    `Möchtest du deinen eigenen Eintrag (${formatTime(entry.timeInSeconds)}) wirklich aus der Rangliste löschen?`
                  )
                ) {
                  onDeleteScore(entry.id);
                }
              }}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors active:scale-95"
              title="Eigenen Eintrag aus der Rangliste löschen"
            >
              🗑️
            </button>
          )}
        </div>
      </div>
    );
  };

  if (!isExpanded) {
    return (
      <div className="w-full max-w-md mx-auto mt-4">
        <button
          type="button"
          onClick={() => setManualExpanded(true)}
          className="w-full bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 shadow-xs flex items-center justify-between text-xs sm:text-sm font-bold text-slate-700 transition-colors cursor-pointer"
        >
          <span>🏆 Hall of Fame ({difficultyLabel})</span>
          <span className="text-xs font-semibold text-blue-600">
            {top10.length > 0 ? `${top10.length} Einträge anzeigen ▾` : 'Anzeigen ▾'}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto mt-6 bg-slate-50 rounded-2xl p-4 shadow-inner">
      <div className="relative flex items-center justify-center mb-1">
        <h3 className="text-lg font-bold text-slate-800 text-center">
          {boardMode === 'club' ? '🏆 Hall of Fame' : '👤 Meine Top 10'}
        </h3>
        <button
          type="button"
          onClick={() => setManualExpanded(false)}
          className="absolute right-0 text-[11px] font-semibold text-slate-400 hover:text-slate-600 px-2 py-1 rounded-lg transition-colors"
          title="Hall of Fame einklappen"
        >
          Ausblenden ▴
        </button>
      </div>
      <p className="text-[11px] text-slate-400 text-center mb-3">
        {boardMode === 'club'
          ? 'Max. 3 Bestwerte je Spieler · Ohne Hilfe (✨ / ❌) vor Mit Hilfe (🛟 / 💡)'
          : `Deine ${MAX_PERSONAL_SCORES} besten Läufe in Stufe "${difficultyLabel}"`}
      </p>

      {currentUserId && (
        <div className="flex bg-slate-200/80 p-1 rounded-xl mb-3 gap-1">
          <button
            type="button"
            onClick={() => setBoardMode('club')}
            className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all ${
              boardMode === 'club'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            🏆 Vereins-Top 10
          </button>
          <button
            type="button"
            onClick={() => setBoardMode('personal')}
            className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all ${
              boardMode === 'personal'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            👤 Meine Top 10 ({myTop10.length})
          </button>
        </div>
      )}
      
      {/* TABS für Schwierigkeitsgrade */}
      <div className="flex bg-slate-200 p-1 rounded-xl mb-4 gap-1">
        {[
          { id: 'easy', label: 'Leicht' },
          { id: 'medium', label: 'Mittel' },
          { id: 'hard', label: 'Schwer' },
          { id: 'expert', label: 'Experte' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => onDifficultyChange(tab.id as SudokuDifficulty)}
            className={`flex-1 text-xs sm:text-sm font-semibold py-2 rounded-lg transition-all ${
              difficulty === tab.id 
                ? 'bg-white text-blue-700 shadow-sm' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* LISTE: Vereins-Top 10 vs. Meine Top 10 */}
      {boardMode === 'club' ? (
        <>
          <div className="flex flex-col gap-2 mb-2">
            {top10.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">
                Noch keine Rekorde in dieser Kategorie.<br/>Sei der Erste!
              </div>
            ) : (
              top10.map((score, idx) => renderRow(score, idx, false, false))
            )}
          </div>

          {/* STICKY RANK (Falls nicht in den Top 10) */}
          {isNotInTop10 && myBestScore && (
            <>
              <div className="flex items-center justify-center my-2 text-slate-300">
                <span className="text-xl">⋮</span>
              </div>
              {renderRow(myBestScore, myRankIndex, true, false)}
            </>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-2 mb-2">
          {myTop10.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              Du hast in „{difficultyLabel}“ noch keine gewerteten Läufe gespeichert.
            </div>
          ) : (
            myTop10.map((score, idx) => renderRow(score, idx, false, true))
          )}
        </div>
      )}

      {/* ADMIN BEREICH */}
      {isAdmin && (
        <div className="mt-8 pt-4 border-t border-slate-200 flex justify-center">
          <button
            onClick={() => {
              if (window.confirm(`Möchtest du die Rangliste für "${difficultyLabel}" wirklich zurücksetzen? Die aktuellen Zeiten werden archiviert (Saison-Neustart).`)) {
                onResetSeason(difficulty);
              }
            }}
            className="text-xs font-semibold text-red-500 hover:text-red-700 px-4 py-2 bg-red-50 rounded-lg transition-colors"
          >
            ⚠️ Saison zurücksetzen ({difficultyLabel})
          </button>
        </div>
      )}
    </div>
  );
};
// --- END OF FILE ---
