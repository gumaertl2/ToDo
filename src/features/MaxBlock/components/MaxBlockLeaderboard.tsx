// src/features/MaxBlock/components/MaxBlockLeaderboard.tsx
// [2026-12-26] - UX-IMPROVEMENT: Hall of Fame startet für Spieler ohne eigenen Eintrag standardmäßig eingeklappt (Anti-Abschreckung für Einsteiger).
// [2026-12-26] - FEATURE: Hall of Fame begrenzt auf max. 3 Bestwerte pro Spieler + Umschalter auf '👤 Meine Top 10' inkl. Löschen eigener Einträge ('🗑️').
// [2026-10-23] - REFACTOR: Light Theme adaptiert (100% identisch zur Sudoku Hall of Fame), kompakteres Layout und Du-Highlighting.
// [2026-10-23] - FEATURE: Leaderboard (Hall of Fame) für MaxBlock. Sortiert nach Score > Level > Lines.
import React, { useState } from 'react';
import { useClubStore } from '../../../store/useClubStore';

interface MaxBlockLeaderboardProps {
  currentUserId?: string;
  onDeleteScore?: (scoreId: string) => void;
}

const MAX_HOF_PER_PLAYER = 3;
const MAX_PERSONAL_SCORES = 10;

export const MaxBlockLeaderboard: React.FC<MaxBlockLeaderboardProps> = ({ currentUserId, onDeleteScore }) => {
  const [boardMode, setBoardMode] = useState<'club' | 'personal'>('club');
  const [manualExpanded, setManualExpanded] = useState<boolean | null>(null);
  const maxBlockScores = useClubStore(state => state.maxBlockScores || []);

  // Sortierung: 1. Score (absteigend), 2. Level (absteigend), 3. Lines (absteigend), 4. Datum (aufsteigend)
  const sortedScores = [...maxBlockScores].sort((a, b) => {
    if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
    if ((b.level || 0) !== (a.level || 0)) return (b.level || 0) - (a.level || 0);
    if ((b.lines || 0) !== (a.lines || 0)) return (b.lines || 0) - (a.lines || 0);
    return (a.date || 0) - (b.date || 0);
  });

  // Vereins-Hall-of-Fame: Max. 3 beste Ergebnisse pro Spieler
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

  const myTop10 = currentUserId
    ? sortedScores.filter((s) => s.userId === currentUserId).slice(0, MAX_PERSONAL_SCORES)
    : [];
  const hasOwnEntries = myTop10.length > 0;
  const isExpanded = manualExpanded !== null ? manualExpanded : hasOwnEntries;

  const activeList = boardMode === 'club' ? top10 : myTop10;

  const renderRank = (index: number, isPersonalMode = false) => {
    if (!isPersonalMode) {
      if (index === 0) return '🥇';
      if (index === 1) return '🥈';
      if (index === 2) return '🥉';
    }
    return <span className="text-slate-500 font-semibold text-base">{index + 1}.</span>;
  };

  if (!isExpanded) {
    return (
      <div className="w-full">
        <button
          type="button"
          onClick={() => setManualExpanded(true)}
          className="w-full bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 shadow-xs flex items-center justify-between text-xs sm:text-sm font-bold text-slate-700 transition-colors cursor-pointer"
        >
          <span>🏆 Hall of Fame</span>
          <span className="text-xs font-semibold text-blue-600">
            {top10.length > 0 ? `${top10.length} Einträge anzeigen ▾` : 'Anzeigen ▾'}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-full bg-slate-50 rounded-2xl p-4 shadow-inner border border-slate-100">
      <div className="relative flex items-center justify-center mb-1">
        <h3 className="text-base font-bold text-slate-800 text-center flex items-center justify-center gap-2">
          <span>{boardMode === 'club' ? '🏆 Hall of Fame' : '👤 Meine Top 10'}</span>
          {boardMode === 'club' && (
            <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full uppercase tracking-wider">Top {top10.length || 10}</span>
          )}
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
          ? 'Max. 3 Bestwerte pro Spieler in der Vereins-Top-10'
          : `Deine ${MAX_PERSONAL_SCORES} besten MaxBlock-Ergebnisse`}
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
      
      {activeList.length === 0 ? (
        <div className="text-center py-6 text-slate-400 text-sm">
          {boardMode === 'club' ? (
            <>Noch keine Einträge in der Hall of Fame.<br/>Werde der erste Vereinsmeister!</>
          ) : (
            <>Du hast noch keine MaxBlock-Ergebnisse gespeichert.</>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {activeList.map((score, index) => {
            const isMe = Boolean(currentUserId && score.userId === currentUserId);
            const isPersonalMode = boardMode === 'personal';
            const isInClubTop10 = top10Ids.has(score.id);
            const dateStr = new Date(score.date).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });

            return (
              <div 
                key={score.id} 
                className={`flex items-center justify-between p-3 rounded-lg ${isMe ? 'bg-blue-50 border border-blue-200' : 'bg-white border border-slate-100 shadow-sm'}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-6 text-center text-lg shrink-0">{renderRank(index, isPersonalMode)}</div>
                  <div className="flex flex-col min-w-0">
                    <div className={`font-medium text-sm leading-tight flex items-center gap-1.5 ${isMe ? 'text-blue-800' : 'text-slate-700'}`}>
                      <span className="truncate">{score.userName}</span>
                      {isMe && !isPersonalMode && <span className="text-[10px] text-blue-500 shrink-0">(Du)</span>}
                      {isPersonalMode && isInClubTop10 && (
                        <span className="text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded-full shrink-0">
                          🏆 Hall of Fame
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">
                      {dateStr}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right flex flex-col items-end">
                    <div className={`font-mono font-black text-base leading-tight ${isMe ? 'text-blue-700' : 'text-slate-900'}`}>
                      {score.score}
                    </div>
                    <div className="text-[9px] text-slate-400 font-medium uppercase tracking-wider">
                      Lvl {score.level} • {score.lines} L
                    </div>
                  </div>

                  {isMe && onDeleteScore && (
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Möchtest du deinen eigenen Eintrag (${score.score} Pkt) wirklich löschen?`
                          )
                        ) {
                          onDeleteScore(score.id);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors active:scale-95"
                      title="Eigenen Eintrag löschen"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
// --- END OF FILE ---
