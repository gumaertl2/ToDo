// [2026-12-19] [18:58] - FEATURE: Direkte Sieger- & Satzeingabe (±S Kurzeingabe) direkt im horizontalen Turnierbaum für aktive Runden.
// [2026-12-19] [18:50] - FEATURE: Klassischer horizontaler Turnierbaum ('so wie früher auf Papier') mit Runden-Spalten und Verbindungslinien.

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { KnockoutMatch, TournamentPlayer } from '../types/tournament';

export interface TreeRoundColumn {
  title: string;
  matches: KnockoutMatch[];
  editable?: boolean;
}

interface BracketTreeViewProps {
  title: string;
  rounds: TreeRoundColumn[];
  playerMap: Map<string, TournamentPlayer>;
  winningSets?: number;
  accentColor?: 'emerald' | 'amber' | 'blue';
  onSetMatchResult?: (
    roundIndex: number,
    match: KnockoutMatch,
    winnerId: string | null,
    setsPlayer1?: number,
    setsPlayer2?: number
  ) => void;
}

export const BracketTreeView: React.FC<BracketTreeViewProps> = ({
  title,
  rounds,
  playerMap,
  winningSets = 3,
  accentColor = 'blue',
  onSetMatchResult,
}) => {
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});

  if (rounds.length === 0) return null;

  const badgeClass =
    accentColor === 'emerald'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : accentColor === 'amber'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-blue-50 text-blue-800 border-blue-200';

  const getShortInputValue = (match: KnockoutMatch): string => {
    if (draftInputs[match.id] !== undefined) return draftInputs[match.id];
    if (typeof match.setsPlayer1 === 'number' && typeof match.setsPlayer2 === 'number') {
      if (match.setsPlayer1 === winningSets && match.setsPlayer2 < winningSets) {
        return String(match.setsPlayer2);
      }
      if (match.setsPlayer2 === winningSets && match.setsPlayer1 < winningSets) {
        return match.winnerId === match.player2Id ? String(match.setsPlayer1) : `-${match.setsPlayer1}`;
      }
    }
    return '';
  };

  const handleShortScoreInput = (
    roundIndex: number,
    match: KnockoutMatch,
    rawValue: string
  ) => {
    if (!onSetMatchResult) return;
    const cleaned = rawValue.replace(/\s+/g, '');
    if (cleaned === '') {
      setDraftInputs((prev) => {
        const next = { ...prev };
        delete next[match.id];
        return next;
      });
      onSetMatchResult(roundIndex, match, match.winnerId, undefined, undefined);
      return;
    }

    if (cleaned === '-' || cleaned === '+') {
      setDraftInputs((prev) => ({ ...prev, [match.id]: cleaned }));
      return;
    }

    const hasExplicitMinus = cleaned.startsWith('-');
    const hasExplicitPlus = cleaned.startsWith('+');
    const digitsOnly = cleaned.replace(/[^0-9]/g, '');
    if (digitsOnly === '') return;

    const clampedLoser = Math.min(Math.max(0, winningSets - 1), Number(digitsOnly));
    setDraftInputs((prev) => {
      const next = { ...prev };
      delete next[match.id];
      return next;
    });

    if (!hasExplicitMinus && !hasExplicitPlus && match.winnerId) {
      if (match.winnerId === match.player2Id && match.player2Id) {
        onSetMatchResult(roundIndex, match, match.player2Id, clampedLoser, winningSets);
        return;
      }
      onSetMatchResult(roundIndex, match, match.player1Id, winningSets, clampedLoser);
      return;
    }

    if (hasExplicitMinus) {
      onSetMatchResult(roundIndex, match, match.player2Id ?? null, clampedLoser, winningSets);
    } else {
      onSetMatchResult(roundIndex, match, match.player1Id, winningSets, clampedLoser);
    }
  };

  const handleWinnerClick = (
    roundIndex: number,
    match: KnockoutMatch,
    clickedId: string
  ) => {
    if (!onSetMatchResult || match.isBye) return;
    if (match.winnerId === clickedId) {
      onSetMatchResult(roundIndex, match, null, undefined, undefined);
      return;
    }
    let nextS1 = match.setsPlayer1;
    let nextS2 = match.setsPlayer2;
    if (typeof nextS1 === 'number' && typeof nextS2 === 'number') {
      if (clickedId === match.player1Id && nextS1 < nextS2) {
        nextS1 = match.setsPlayer2;
        nextS2 = match.setsPlayer1;
      } else if (clickedId === match.player2Id && nextS2 < nextS1) {
        nextS1 = match.setsPlayer2;
        nextS2 = match.setsPlayer1;
      }
    }
    onSetMatchResult(roundIndex, match, clickedId, nextS1, nextS2);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-3 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
        <span className={`text-xs font-bold px-2 py-0.5 rounded border ${badgeClass}`}>
          {title}
        </span>
        <span className="text-[11px] text-gray-500">
          Klick auf Spieler = Sieger • ±S optional
        </span>
      </div>

      <div className="overflow-x-auto p-4">
        <div className="inline-flex items-stretch gap-6 min-w-full">
          {rounds.map((round, rIdx) => {
            const hasNextRound = rIdx < rounds.length - 1;
            const isRoundEditable = Boolean(round.editable && onSetMatchResult);

            return (
              <div key={`${round.title}-${rIdx}`} className="flex flex-col min-w-[225px] shrink-0">
                <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wide text-center pb-2 mb-2 border-b border-gray-100">
                  {round.title}
                </div>

                <div className="flex-1 flex flex-col justify-around gap-3">
                  {round.matches.map((m) => {
                    const p1 = playerMap.get(m.player1Id);
                    const p2 = m.player2Id ? playerMap.get(m.player2Id) : null;
                    const p1Won = m.winnerId === m.player1Id;
                    const p2Won = m.player2Id !== null && m.winnerId === m.player2Id;
                    const hasSets =
                      typeof m.setsPlayer1 === 'number' && typeof m.setsPlayer2 === 'number';

                    return (
                      <div key={m.id} className="relative flex items-center">
                        <div
                          className={`w-full rounded-lg border text-xs overflow-hidden shadow-2xs ${
                            m.isBye
                              ? 'border-amber-200 bg-amber-50/40'
                              : isRoundEditable
                              ? 'border-blue-200 bg-white ring-1 ring-blue-100'
                              : m.winnerId
                              ? 'border-emerald-200 bg-white'
                              : 'border-gray-200 bg-white'
                          }`}
                        >
                          {(m.label || isRoundEditable) && !m.isBye && (
                            <div className="px-2 py-0.5 bg-gray-50 border-b border-gray-100 flex items-center justify-between gap-1">
                              <span className="text-[10px] font-bold text-amber-800 truncate">
                                {m.label ?? 'Aktiv'}
                              </span>
                              {isRoundEditable && (
                                <input
                                  type="text"
                                  inputMode="text"
                                  placeholder="±S"
                                  value={getShortInputValue(m)}
                                  onChange={(e) => handleShortScoreInput(rIdx, m, e.target.value)}
                                  title="Kurzeingabe Sätze (z. B. 2 oder -2)"
                                  className="w-10 py-0 text-center text-[10px] font-mono font-semibold bg-white border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                              )}
                            </div>
                          )}

                          {/* Spieler 1 Zeile */}
                          <button
                            type="button"
                            disabled={!isRoundEditable || m.isBye}
                            onClick={() => handleWinnerClick(rIdx, m, m.player1Id)}
                            className={`w-full px-2 py-1.5 flex items-center justify-between gap-1.5 border-b border-gray-100 text-left transition-colors ${
                              p1Won
                                ? 'bg-emerald-600 font-bold text-white'
                                : isRoundEditable && !m.isBye
                                ? 'text-gray-900 hover:bg-blue-50 cursor-pointer'
                                : 'text-gray-800'
                            }`}
                          >
                            <span className="truncate">{p1?.name ?? 'Spieler 1'}</span>
                            <span className="flex items-center gap-1 shrink-0">
                              {hasSets && (
                                <span className="font-mono text-[11px] font-bold">
                                  {m.setsPlayer1}
                                </span>
                              )}
                              {p1Won && !m.isBye && <CheckCircle2 className="w-3 h-3" />}
                            </span>
                          </button>

                          {/* Spieler 2 Zeile */}
                          {m.isBye ? (
                            <div className="px-2 py-1 text-[11px] italic text-amber-700">
                              Freilos
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!isRoundEditable}
                              onClick={() =>
                                m.player2Id && handleWinnerClick(rIdx, m, m.player2Id)
                              }
                              className={`w-full px-2 py-1.5 flex items-center justify-between gap-1.5 text-left transition-colors ${
                                p2Won
                                  ? 'bg-emerald-600 font-bold text-white'
                                  : isRoundEditable
                                  ? 'text-gray-900 hover:bg-blue-50 cursor-pointer'
                                  : 'text-gray-800'
                              }`}
                            >
                              <span className="truncate">{p2?.name ?? 'Spieler 2'}</span>
                              <span className="flex items-center gap-1 shrink-0">
                                {hasSets && (
                                  <span className="font-mono text-[11px] font-bold">
                                    {m.setsPlayer2}
                                  </span>
                                )}
                                {p2Won && <CheckCircle2 className="w-3 h-3" />}
                              </span>
                            </button>
                          )}
                        </div>

                        {/* Verbindungslinie zur nächsten Spalte */}
                        {hasNextRound && (
                          <div
                            aria-hidden="true"
                            className="w-6 h-px bg-gray-300 shrink-0"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
