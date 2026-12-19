// [2026-12-19] [18:55] - UX-IMPROVEMENT: Optionaler Turnierbaum-Umschalter [ Eingabe-Liste | Turnierbaum ] für Haupt- & Trostrunde in GroupTournamentView ergänzt.
// [2026-12-19] [18:35] - FEATURE: Hauptansicht für das Spielsystem 'Gruppenphase + K.o.' (Gruppentabellen, Spiel-Eingabe mit ±S Kurzeingabe, Hauptrunde, Trostrunde & Siegerehrung).

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  GitBranch,
  List,
  Play,
  RotateCcw,
  SkipForward,
  Trophy,
} from 'lucide-react';
import type {
  GroupMatch,
  KnockoutBracket,
  KnockoutMatch,
  TournamentGroup,
  TournamentPlayer,
  TournamentState,
} from '../types/tournament';
import { calculateGroupStandings } from '../utils/groupEngine';
import { BracketTreeView } from './BracketTreeView';

interface GroupTournamentViewProps {
  state: TournamentState;
  onSetGroupMatchResult: (
    groupId: string,
    matchId: string,
    winnerId: string | null,
    setsPlayer1?: number,
    setsPlayer2?: number
  ) => void;
  onStartKnockoutPhase: () => void;
  onSetKnockoutMatchResult: (
    bracketId: 'MAIN' | 'CONSOLATION',
    roundNumber: number,
    matchId: string,
    winnerId: string | null,
    setsPlayer1?: number,
    setsPlayer2?: number
  ) => void;
  onAdvanceBracketRound: (bracketId: 'MAIN' | 'CONSOLATION') => void;
  onFinishConsolationWithoutThirdPlace: () => void;
  onStepBack: () => void;
  onReset: () => void;
}

export const GroupTournamentView: React.FC<GroupTournamentViewProps> = ({
  state,
  onSetGroupMatchResult,
  onStartKnockoutPhase,
  onSetKnockoutMatchResult,
  onAdvanceBracketRound,
  onFinishConsolationWithoutThirdPlace,
  onStepBack,
  onReset,
}) => {
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [koSubTab, setKoSubTab] = useState<'ko' | 'groups'>('ko');
  const [koDisplayMode, setKoDisplayMode] = useState<'list' | 'tree'>('list');
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});

  const winningSets = state.winningSets ?? 3;
  const qualifiersPerGroup = state.qualifiersPerGroup ?? 2;
  const groups = state.groups ?? [];

  const playerMap = useMemo(() => {
    const map = new Map<string, TournamentPlayer>();
    for (const p of state.players) {
      map.set(p.id, p);
    }
    return map;
  }, [state.players]);

  const allGroupMatchesComplete = useMemo(
    () => groups.length > 0 && groups.every((g) => g.matches.every((m) => m.winnerId !== null)),
    [groups]
  );

  const anyMissingSetsInGroups = useMemo(
    () =>
      groups.some((g) =>
        g.matches.some(
          (m) =>
            m.winnerId !== null &&
            (typeof m.setsPlayer1 !== 'number' || typeof m.setsPlayer2 !== 'number')
        )
      ),
    [groups]
  );

  const getShortInputValue = (
    match: Pick<GroupMatch | KnockoutMatch, 'id' | 'winnerId' | 'player2Id' | 'setsPlayer1' | 'setsPlayer2'>
  ): string => {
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
    match: Pick<GroupMatch | KnockoutMatch, 'id' | 'player1Id' | 'player2Id' | 'winnerId'>,
    rawValue: string,
    onApply: (winnerId: string | null, s1?: number, s2?: number) => void
  ) => {
    const cleaned = rawValue.replace(/\s+/g, '');
    if (cleaned === '') {
      setDraftInputs((prev) => {
        const next = { ...prev };
        delete next[match.id];
        return next;
      });
      onApply(match.winnerId, undefined, undefined);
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
        onApply(match.player2Id, clampedLoser, winningSets);
        return;
      }
      onApply(match.player1Id, winningSets, clampedLoser);
      return;
    }

    if (hasExplicitMinus) {
      onApply(match.player2Id ?? null, clampedLoser, winningSets);
    } else {
      onApply(match.player1Id, winningSets, clampedLoser);
    }
  };

  const handleMatchWinnerClick = (
    match: Pick<GroupMatch | KnockoutMatch, 'player1Id' | 'player2Id' | 'winnerId' | 'setsPlayer1' | 'setsPlayer2'>,
    clickedId: string,
    onApply: (winnerId: string | null, s1?: number, s2?: number) => void
  ) => {
    if (match.winnerId === clickedId) {
      onApply(null, undefined, undefined);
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
    onApply(clickedId, nextS1, nextS2);
  };

  const renderGroupCard = (group: TournamentGroup, readOnly: boolean) => {
    const standings = calculateGroupStandings(group, state.players);
    return (
      <div
        key={group.id}
        className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col"
      >
        <div className="px-3 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
          <span className="text-xs sm:text-sm font-bold text-gray-900">{group.name}</span>
          <span className="text-[11px] text-gray-500">
            {group.playerIds.length} Spieler
          </span>
        </div>

        {/* Tabelle */}
        <div className="overflow-x-auto border-b border-gray-200">
          <table className="w-full text-xs">
            <thead className="bg-gray-50/60 text-gray-500 border-b border-gray-100">
              <tr>
                <th className="py-1.5 px-2 text-left font-semibold w-8">Pl.</th>
                <th className="py-1.5 px-2 text-left font-semibold">Spieler</th>
                <th className="py-1.5 px-2 text-center font-semibold">Sp.</th>
                <th className="py-1.5 px-2 text-center font-semibold">Siege</th>
                <th className="py-1.5 px-2 text-center font-semibold">Diff</th>
                <th className="py-1.5 px-2 text-center font-semibold">Sätze</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {standings.map((s) => {
                const isQualifier = s.rank <= qualifiersPerGroup;
                return (
                  <tr key={s.player.id} className={isQualifier ? 'bg-emerald-50/35' : ''}>
                    <td className="py-1.5 px-2 font-bold text-gray-800">{s.rank}.</td>
                    <td className="py-1.5 px-2 font-medium text-gray-900 truncate max-w-[150px]">
                      {s.player.name}
                    </td>
                    <td className="py-1.5 px-2 text-center text-gray-600">{s.played}</td>
                    <td className="py-1.5 px-2 text-center font-bold text-emerald-700">
                      {s.wins}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-center font-mono font-semibold ${
                        s.setDiff > 0
                          ? 'text-emerald-700'
                          : s.setDiff < 0
                          ? 'text-rose-600'
                          : 'text-gray-500'
                      }`}
                    >
                      {s.setDiff > 0 ? `+${s.setDiff}` : s.setDiff}
                    </td>
                    <td className="py-1.5 px-2 text-center font-mono text-gray-600">
                      {s.setsWon}:{s.setsLost}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Spiele */}
        <div className="p-2 space-y-1.5 bg-gray-50/30">
          {group.matches.map((m) => {
            const p1 = playerMap.get(m.player1Id);
            const p2 = playerMap.get(m.player2Id);
            const p1Won = m.winnerId === m.player1Id;
            const p2Won = m.winnerId === m.player2Id;

            return (
              <div
                key={m.id}
                className="flex items-center gap-1.5 bg-white p-1.5 rounded-lg border border-gray-200/80"
              >
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() =>
                    handleMatchWinnerClick(m, m.player1Id, (w, s1, s2) =>
                      onSetGroupMatchResult(group.id, m.id, w, s1, s2)
                    )
                  }
                  className={`flex-1 px-2 py-1 rounded text-left text-xs font-semibold truncate transition-colors ${
                    p1Won
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-50 text-gray-800 hover:bg-blue-50 disabled:hover:bg-gray-50'
                  }`}
                >
                  {p1?.name ?? 'Spieler 1'}
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <input
                    type="text"
                    inputMode="text"
                    placeholder="±S"
                    disabled={readOnly}
                    value={getShortInputValue(m)}
                    onChange={(e) =>
                      handleShortScoreInput(m, e.target.value, (w, s1, s2) =>
                        onSetGroupMatchResult(group.id, m.id, w, s1, s2)
                      )
                    }
                    className="w-10 py-0.5 text-center text-[11px] font-mono font-semibold bg-white border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                  />
                  {typeof m.setsPlayer1 === 'number' && typeof m.setsPlayer2 === 'number' && (
                    <span className="text-[11px] font-mono font-bold text-gray-500 min-w-[24px] text-center">
                      {m.setsPlayer1}:{m.setsPlayer2}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() =>
                    handleMatchWinnerClick(m, m.player2Id, (w, s1, s2) =>
                      onSetGroupMatchResult(group.id, m.id, w, s1, s2)
                    )
                  }
                  className={`flex-1 px-2 py-1 rounded text-left text-xs font-semibold truncate transition-colors ${
                    p2Won
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-50 text-gray-800 hover:bg-blue-50 disabled:hover:bg-gray-50'
                  }`}
                >
                  {p2?.name ?? 'Spieler 2'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderBracketSection = (bracket: KnockoutBracket) => {
    const lastRound = bracket.rounds[bracket.rounds.length - 1];
    const isLastRoundComplete =
      lastRound !== undefined && lastRound.matches.every((m) => m.isBye || m.winnerId !== null);

    // Prüfen, ob in der Trostrunde das Finale entschieden ist, aber Spiel um Platz 3 noch offen
    const finalMatch = lastRound?.matches.find((m) => m.label === 'Finale');
    const thirdMatch = lastRound?.matches.find((m) => m.label === 'Spiel um Platz 3');
    const canSkipThirdPlace =
      bracket.id === 'CONSOLATION' &&
      !bracket.isFinished &&
      Boolean(finalMatch?.winnerId) &&
      Boolean(thirdMatch && !thirdMatch.winnerId);

    const placementEntries = Object.entries(bracket.placements)
      .map(([rank, pid]) => ({ rank: Number(rank), player: playerMap.get(pid) }))
      .sort((a, b) => a.rank - b.rank);

    return (
      <div
        key={bracket.id}
        className="bg-white rounded-xl border border-gray-200 overflow-hidden space-y-3 p-3 sm:p-4"
      >
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-2">
          <div className="flex items-center gap-2">
            <Trophy
              className={`w-4 h-4 ${
                bracket.id === 'MAIN' ? 'text-amber-500' : 'text-blue-500'
              }`}
            />
            <h3 className="text-sm sm:text-base font-bold text-gray-900">{bracket.title}</h3>
          </div>
          {bracket.isFinished && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              Abgeschlossen
            </span>
          )}
        </div>

        {/* Siegerehrung für diesen Baum */}
        {bracket.isFinished && placementEntries.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-emerald-50/50 p-3 rounded-lg border border-emerald-200">
            {placementEntries.map(({ rank, player }) => (
              <div
                key={rank}
                className="bg-white px-3 py-2 rounded-md border border-emerald-200/80 flex items-center gap-2"
              >
                <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-900 text-xs font-bold flex items-center justify-center shrink-0">
                  {rank}.
                </span>
                <span className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                  {player?.name ?? 'Unbekannt'}
                </span>
                {rank === 1 && <Award className="w-4 h-4 text-amber-500 ml-auto shrink-0" />}
              </div>
            ))}
          </div>
        )}

        {/* Runden */}
        {bracket.rounds.map((round, rIdx) => {
          const isCurrent = !bracket.isFinished && rIdx === bracket.rounds.length - 1;
          return (
            <div key={round.roundNumber} className="space-y-1.5">
              <div className="text-xs font-bold text-gray-600 uppercase tracking-wide">
                {round.name}
              </div>
              {round.matches.map((m) => {
                const p1 = playerMap.get(m.player1Id);
                const p2 = m.player2Id ? playerMap.get(m.player2Id) : null;

                if (m.isBye) {
                  return (
                    <div
                      key={m.id}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-50/60 border border-amber-200 flex items-center justify-between text-xs"
                    >
                      <span className="font-bold text-gray-900">{p1?.name ?? 'Unbekannt'}</span>
                      <span className="text-amber-800 font-semibold">Freilos (weiter)</span>
                    </div>
                  );
                }

                const p1Won = m.winnerId === m.player1Id;
                const p2Won = m.player2Id !== null && m.winnerId === m.player2Id;

                return (
                  <div
                    key={m.id}
                    className={`p-2 rounded-lg border ${
                      m.winnerId
                        ? 'bg-emerald-50/30 border-emerald-200'
                        : 'bg-gray-50/40 border-gray-200'
                    }`}
                  >
                    {m.label && (
                      <div className="text-[10px] font-bold text-amber-700 uppercase tracking-wide mb-1">
                        {m.label}
                      </div>
                    )}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!isCurrent}
                        onClick={() =>
                          handleMatchWinnerClick(m, m.player1Id, (w, s1, s2) =>
                            onSetKnockoutMatchResult(
                              bracket.id,
                              round.roundNumber,
                              m.id,
                              w,
                              s1,
                              s2
                            )
                          )
                        }
                        className={`flex-1 px-2.5 py-1.5 rounded-md border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${
                          p1Won
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-gray-900 border-gray-200 hover:bg-blue-50 disabled:hover:bg-white'
                        }`}
                      >
                        <span className="truncate">{p1?.name ?? 'Spieler 1'}</span>
                        {p1Won && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                      </button>

                      <div className="flex items-center justify-center gap-1 shrink-0">
                        <input
                          type="text"
                          inputMode="text"
                          placeholder="±S"
                          disabled={!isCurrent}
                          value={getShortInputValue(m)}
                          onChange={(e) =>
                            handleShortScoreInput(m, e.target.value, (w, s1, s2) =>
                              onSetKnockoutMatchResult(
                                bracket.id,
                                round.roundNumber,
                                m.id,
                                w,
                                s1,
                                s2
                              )
                            )
                          }
                          className="w-11 py-1 text-center text-xs font-mono font-semibold bg-white border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                        />
                        {typeof m.setsPlayer1 === 'number' &&
                          typeof m.setsPlayer2 === 'number' && (
                            <span className="text-[11px] font-mono font-bold text-gray-500 min-w-[26px] text-center">
                              {m.setsPlayer1}:{m.setsPlayer2}
                            </span>
                          )}
                      </div>

                      <button
                        type="button"
                        disabled={!isCurrent}
                        onClick={() =>
                          m.player2Id &&
                          handleMatchWinnerClick(m, m.player2Id, (w, s1, s2) =>
                            onSetKnockoutMatchResult(
                              bracket.id,
                              round.roundNumber,
                              m.id,
                              w,
                              s1,
                              s2
                            )
                          )
                        }
                        className={`flex-1 px-2.5 py-1.5 rounded-md border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${
                          p2Won
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-gray-900 border-gray-200 hover:bg-blue-50 disabled:hover:bg-white'
                        }`}
                      >
                        <span className="truncate">{p2?.name ?? 'Spieler 2'}</span>
                        {p2Won && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}

        {/* Runden-Abschluss-Buttons für diesen Baum */}
        {!bracket.isFinished && (
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            {canSkipThirdPlace && (
              <button
                type="button"
                onClick={onFinishConsolationWithoutThirdPlace}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Platz 3 nicht ausspielen</span>
              </button>
            )}
            <button
              type="button"
              disabled={!isLastRoundComplete}
              onClick={() => onAdvanceBracketRound(bracket.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>
                {finalMatch ? `${bracket.title} abschließen` : 'Nächste K.-o.-Runde'}
              </span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Kopfzeile */}
      <div className="px-3 sm:px-5 py-3 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm sm:text-base font-bold text-gray-900 truncate">
              {state.title}
            </h2>
            {state.phase === 'GROUPS' && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                Gruppenphase ({groups.length} Gruppen)
              </span>
            )}
            {state.phase === 'KO' && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                K.-o.-Endrunde
              </span>
            )}
            {state.phase === 'FINISHED' && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Turnier beendet
              </span>
            )}
          </div>
          <p className="text-[11px] text-gray-500">
            Automatisches Speichern aktiv • {state.players.length} Teilnehmer • {winningSets}{' '}
            Gewinnsätze
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {confirmUndo ? (
            <div className="flex items-center gap-1 bg-amber-50 border border-amber-300 rounded-lg px-2 py-1">
              <span className="text-xs font-semibold text-amber-900">
                {state.phase === 'GROUPS' ? 'Zurück ins Setup?' : 'Zurück in Gruppen?'}
              </span>
              <button
                type="button"
                onClick={() => {
                  onStepBack();
                  setConfirmUndo(false);
                }}
                className="px-2 py-0.5 text-xs font-bold bg-amber-600 text-white rounded hover:bg-amber-700"
              >
                Ja
              </button>
              <button
                type="button"
                onClick={() => setConfirmUndo(false)}
                className="px-2 py-0.5 text-xs font-semibold text-gray-600 hover:text-gray-900"
              >
                Nein
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmUndo(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Zurück</span>
            </button>
          )}

          {confirmReset ? (
            <div className="flex items-center gap-1 bg-rose-50 border border-rose-300 rounded-lg px-2 py-1">
              <span className="text-xs font-semibold text-rose-900">Neu starten?</span>
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setConfirmReset(false);
                }}
                className="px-2 py-0.5 text-xs font-bold bg-rose-600 text-white rounded hover:bg-rose-700"
              >
                Ja
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-0.5 text-xs font-semibold text-gray-600 hover:text-gray-900"
              >
                Nein
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Unter-Tabs ab K.-o.-Phase */}
      {(state.phase === 'KO' || state.phase === 'FINISHED') && (
        <div className="px-3 sm:px-5 pt-1.5 flex items-center justify-between gap-2 border-b border-gray-200 bg-white flex-wrap">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setKoSubTab('ko')}
              className={`py-2 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                koSubTab === 'ko'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              K.-o.-Endrunde
            </button>
            <button
              type="button"
              onClick={() => setKoSubTab('groups')}
              className={`py-2 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                koSubTab === 'groups'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              Gruppentabellen
            </button>
          </div>

          {koSubTab === 'ko' && (
            <div className="inline-flex items-center rounded-lg border border-gray-300 bg-gray-50 p-0.5 text-xs font-semibold mb-1.5">
              <button
                type="button"
                onClick={() => setKoDisplayMode('list')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors ${
                  koDisplayMode === 'list' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Liste</span>
              </button>
              <button
                type="button"
                onClick={() => setKoDisplayMode('tree')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors ${
                  koDisplayMode === 'tree' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Turnierbaum</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Inhalt */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
        {(state.phase === 'GROUPS' || koSubTab === 'groups') && (
          <div className="space-y-4 max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {groups.map((g) => renderGroupCard(g, state.phase !== 'GROUPS'))}
            </div>

            {state.phase === 'GROUPS' && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1">
                {anyMissingSetsInGroups ? (
                  <span className="text-xs text-amber-700 font-medium">
                    Hinweis: Bei einigen Spielen fehlen noch die Sätze (empfohlen für die Satzdifferenz).
                  </span>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  disabled={!allGroupMatchesComplete}
                  onClick={onStartKnockoutPhase}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
                >
                  <Play className="w-4 h-4" />
                  <span>K.-o.-Endrunde starten</span>
                </button>
              </div>
            )}
          </div>
        )}

        {(state.phase === 'KO' || state.phase === 'FINISHED') && koSubTab === 'ko' && (
          <div className="max-w-6xl mx-auto space-y-4">
            {koDisplayMode === 'tree' ? (
              <>
                {state.mainBracket && state.mainBracket.rounds.length > 0 && (
                  <div className="space-y-3">
                    <BracketTreeView
                      title={state.mainBracket.title}
                      rounds={state.mainBracket.rounds.map((r, rIdx) => ({
                        title: r.name,
                        matches: r.matches,
                        editable:
                          !state.mainBracket!.isFinished &&
                          rIdx === state.mainBracket!.rounds.length - 1,
                      }))}
                      playerMap={playerMap}
                      winningSets={winningSets}
                      accentColor="emerald"
                      onSetMatchResult={(rIdx, m, w, s1, s2) => {
                        const round = state.mainBracket?.rounds[rIdx];
                        if (round) {
                          onSetKnockoutMatchResult('MAIN', round.roundNumber, m.id, w, s1, s2);
                        }
                      }}
                    />
                    {!state.mainBracket.isFinished && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={
                            !state.mainBracket.rounds[
                              state.mainBracket.rounds.length - 1
                            ].matches.every((m) => m.isBye || m.winnerId !== null)
                          }
                          onClick={() => onAdvanceBracketRound('MAIN')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Hauptrunde weiterschalten</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
                {state.consolationBracket && state.consolationBracket.rounds.length > 0 && (
                  <div className="space-y-3">
                    <BracketTreeView
                      title={state.consolationBracket.title}
                      rounds={state.consolationBracket.rounds.map((r, rIdx) => ({
                        title: r.name,
                        matches: r.matches,
                        editable:
                          !state.consolationBracket!.isFinished &&
                          rIdx === state.consolationBracket!.rounds.length - 1,
                      }))}
                      playerMap={playerMap}
                      winningSets={winningSets}
                      accentColor="blue"
                      onSetMatchResult={(rIdx, m, w, s1, s2) => {
                        const round = state.consolationBracket?.rounds[rIdx];
                        if (round) {
                          onSetKnockoutMatchResult(
                            'CONSOLATION',
                            round.roundNumber,
                            m.id,
                            w,
                            s1,
                            s2
                          );
                        }
                      }}
                    />
                    {!state.consolationBracket.isFinished && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={
                            !state.consolationBracket.rounds[
                              state.consolationBracket.rounds.length - 1
                            ].matches.every((m) => m.isBye || m.winnerId !== null)
                          }
                          onClick={() => onAdvanceBracketRound('CONSOLATION')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Trostrunde weiterschalten</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                {state.mainBracket && renderBracketSection(state.mainBracket)}
                {state.consolationBracket && renderBracketSection(state.consolationBracket)}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
