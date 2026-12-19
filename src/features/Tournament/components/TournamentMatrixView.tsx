// [2026-12-19] [17:40] - UX-IMPROVEMENT: Kreuztabelle zeigt Satzergebnisse (+ 3:1 / - 1:3) und bietet Sortier-Umschalter [ Name | Platz ] mit localStorage-Persistenz.
// [2026-12-19] [17:20] - FEATURE: Turnier-Raster & Abschlusstabelle (analog BTTV-Matrix inkl. Siege, Niederlagen, Satzverhältnis und Platzierung).

import React, { useMemo, useState } from 'react';
import type { PlayerStanding, TournamentPlayer, TournamentRound } from '../types/tournament';

const MATRIX_SORT_STORAGE_KEY = 'papatodo_tournament_matrix_sort';

interface TournamentMatrixViewProps {
  players: TournamentPlayer[];
  rounds: TournamentRound[];
  standings: PlayerStanding[];
}

export const TournamentMatrixView: React.FC<TournamentMatrixViewProps> = ({
  players,
  rounds,
  standings,
}) => {
  const [matrixSort, setMatrixSort] = useState<'name' | 'rank'>(() => {
    try {
      const saved = localStorage.getItem(MATRIX_SORT_STORAGE_KEY);
      return saved === 'rank' ? 'rank' : 'name';
    } catch {
      return 'name';
    }
  });

  const handleSortChange = (mode: 'name' | 'rank') => {
    setMatrixSort(mode);
    try {
      localStorage.setItem(MATRIX_SORT_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  const matrixPlayers = useMemo(() => {
    if (matrixSort === 'rank') {
      return standings.map((s) => s.player);
    }
    return players;
  }, [matrixSort, players, standings]);

  // Lookup für direktes Duell-Symbol (+ / - inkl. optionaler Sätze aus Sicht des Zeilenspielers)
  const getCellResult = (rowPlayerId: string, colPlayerId: string): string => {
    if (rowPlayerId === colPlayerId) return 'X';
    const entries: string[] = [];
    for (const r of rounds) {
      for (const m of r.matches) {
        if (m.isBye || !m.player2Id || !m.winnerId) continue;
        const hasSets = typeof m.setsPlayer1 === 'number' && typeof m.setsPlayer2 === 'number';
        if (m.player1Id === rowPlayerId && m.player2Id === colPlayerId) {
          const sym = m.winnerId === rowPlayerId ? '+' : '-';
          entries.push(hasSets ? `${sym} ${m.setsPlayer1}:${m.setsPlayer2}` : sym);
        } else if (m.player2Id === rowPlayerId && m.player1Id === colPlayerId) {
          const sym = m.winnerId === rowPlayerId ? '+' : '-';
          entries.push(hasSets ? `${sym} ${m.setsPlayer2}:${m.setsPlayer1}` : sym);
        }
      }
    }
    return entries.join(' / ');
  };

  return (
    <div className="space-y-4">
      {/* Kompakte Tabelle: Rang, Spieler, Siege, Niederlagen, Sätze */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200">
          <h3 className="text-xs sm:text-sm font-bold text-gray-800">
            Rangliste &amp; Statistik (Siege / Niederlagen / Satzverhältnis)
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-gray-50/70 text-gray-600 border-b border-gray-200">
              <tr>
                <th className="py-2 px-3 font-semibold w-12">Platz</th>
                <th className="py-2 px-3 font-semibold">Spieler</th>
                <th className="py-2 px-3 font-semibold text-center">Siege</th>
                <th className="py-2 px-3 font-semibold text-center">Niederl.</th>
                <th className="py-2 px-3 font-semibold text-center">Sätze</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {standings.map((s) => (
                <tr
                  key={s.player.id}
                  className={s.rank <= 4 ? 'bg-emerald-50/30' : 'hover:bg-gray-50'}
                >
                  <td className="py-2 px-3 font-bold text-gray-900">
                    {s.rank}.
                  </td>
                  <td className="py-2 px-3 font-medium text-gray-900">
                    <div className="flex items-center gap-2">
                      <span>{s.player.name}</span>
                      {s.player.droppedOut && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                          Ausgestiegen
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-center font-bold text-emerald-700">
                    {s.wins}
                  </td>
                  <td className="py-2 px-3 text-center font-semibold text-rose-600">
                    {s.losses}
                  </td>
                  <td className="py-2 px-3 text-center font-mono text-gray-700">
                    {s.setsWon}:{s.setsLost}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Turnier-Raster wie im PDF (für Desktop / Tablet gut scrollbar) */}
      {matrixPlayers.length > 0 && rounds.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-xs sm:text-sm font-bold text-gray-800">
              Kreuztabelle (+ = Sieg, - = Niederlage)
            </h3>
            <div className="inline-flex items-center rounded-lg border border-gray-300 bg-white p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleSortChange('name')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  matrixSort === 'name'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Name
              </button>
              <button
                type="button"
                onClick={() => handleSortChange('rank')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  matrixSort === 'rank'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Platz
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] sm:text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-600 border-b border-gray-200">
                  <th className="py-1.5 px-2 text-left font-semibold sticky left-0 bg-gray-50 z-10 border-r border-gray-200">
                    Spieler
                  </th>
                  {matrixPlayers.map((colP, idx) => {
                    const colStanding = standings.find((s) => s.player.id === colP.id);
                    return (
                      <th
                        key={colP.id}
                        title={`${colP.name} (Platz ${colStanding?.rank ?? '-'}.)`}
                        className="py-1.5 px-1.5 text-center font-semibold min-w-[38px] border-r border-gray-100"
                      >
                        {matrixSort === 'rank' ? `${colStanding?.rank ?? idx + 1}.` : idx + 1}
                      </th>
                    );
                  })}
                  <th className="py-1.5 px-2 text-center font-bold text-emerald-700">+</th>
                  <th className="py-1.5 px-2 text-center font-bold text-gray-900">Pl.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {matrixPlayers.map((rowP, rIdx) => {
                  const standing = standings.find((s) => s.player.id === rowP.id);
                  return (
                    <tr key={rowP.id} className="hover:bg-gray-50">
                      <td className="py-1.5 px-2 font-medium text-gray-900 whitespace-nowrap sticky left-0 bg-white z-10 border-r border-gray-200">
                        <span className="text-gray-400 font-mono mr-1">
                          {matrixSort === 'rank' ? `${standing?.rank ?? rIdx + 1}.` : `${rIdx + 1}.`}
                        </span>
                        {rowP.name}
                      </td>
                      {matrixPlayers.map((colP) => {
                        const val = getCellResult(rowP.id, colP.id);
                        const isSelf = val === 'X';
                        const isWin = val.startsWith('+');
                        const isLoss = val.startsWith('-');
                        return (
                          <td
                            key={colP.id}
                            className={`py-1.5 px-1.5 text-center font-bold whitespace-nowrap border-r border-gray-100 ${
                              isSelf
                                ? 'bg-gray-100 text-gray-400'
                                : isWin
                                ? 'text-emerald-700 bg-emerald-50/40'
                                : isLoss
                                ? 'text-rose-600 bg-rose-50/40'
                                : 'text-gray-300'
                            }`}
                          >
                            {val}
                          </td>
                        );
                      })}
                      <td className="py-1.5 px-2 text-center font-bold text-emerald-700">
                        {standing?.wins ?? 0}
                      </td>
                      <td className="py-1.5 px-2 text-center font-bold text-gray-900">
                        {standing?.rank ?? '-'}.
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
