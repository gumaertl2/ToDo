// [2026-12-19] [18:52] - UX-IMPROVEMENT: Umschalter [ Listen-Ansicht | Turnierbaum ] via BracketTreeView sowie Live-Anzeige bereits feststehender Plätze (1.-4.) ergänzt.
// [2026-12-19] [18:42] - FEATURE: Hauptansicht für das Spielsystem 'Doppel-K.o.' (Winner-Bracket, Loser-Bracket, Grand Final + Reset-Finale & Platz 1-4).

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  GitBranch,
  List,
  Play,
  RotateCcw,
  Shield,
  Trophy,
} from 'lucide-react';
import type {
  DoubleKoState,
  KnockoutMatch,
  TournamentPlayer,
  TournamentState,
} from '../types/tournament';
import { BracketTreeView, type TreeRoundColumn } from './BracketTreeView';

const DK_VIEW_STORAGE_KEY = 'papatodo_tournament_dk_view';

interface DoubleKoViewProps {
  state: TournamentState;
  doubleKo: DoubleKoState;
  onSetMatchResult: (
    section: 'WB' | 'LB' | 'GRAND_FINAL' | 'RESET_FINAL',
    roundNumber: number,
    matchId: string,
    winnerId: string | null,
    setsPlayer1?: number,
    setsPlayer2?: number
  ) => void;
  onAdvanceStep: () => void;
  onStepBack: () => void;
  onReset: () => void;
}

export const DoubleKoView: React.FC<DoubleKoViewProps> = ({
  state,
  doubleKo,
  onSetMatchResult,
  onAdvanceStep,
  onStepBack,
  onReset,
}) => {
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<'list' | 'tree'>(() => {
    try {
      return localStorage.getItem(DK_VIEW_STORAGE_KEY) === 'tree' ? 'tree' : 'list';
    } catch {
      return 'list';
    }
  });

  const handleViewModeChange = (mode: 'list' | 'tree') => {
    setViewMode(mode);
    try {
      localStorage.setItem(DK_VIEW_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  const winningSets = state.winningSets ?? 3;

  const playerMap = useMemo(() => {
    const map = new Map<string, TournamentPlayer>();
    for (const p of state.players) {
      map.set(p.id, p);
    }
    return map;
  }, [state.players]);

  const canAdvance = useMemo(() => {
    if (doubleKo.isFinished) return false;
    if (doubleKo.resetFinal) {
      return doubleKo.resetFinal.winnerId !== null;
    }
    if (doubleKo.grandFinal) {
      return doubleKo.grandFinal.winnerId !== null;
    }
    const lastWb = doubleKo.wbRounds[doubleKo.wbRounds.length - 1];
    const lastLb = doubleKo.lbRounds[doubleKo.lbRounds.length - 1];
    const wbReady = !lastWb || lastWb.matches.every((m) => m.isBye || m.winnerId !== null);
    const lbReady = !lastLb || lastLb.matches.every((m) => m.isBye || m.winnerId !== null);
    return wbReady && lbReady;
  }, [doubleKo]);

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
    match: KnockoutMatch,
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

  const handleWinnerClick = (
    match: KnockoutMatch,
    clickedId: string,
    onApply: (winnerId: string | null, s1?: number, s2?: number) => void
  ) => {
    if (match.isBye) return;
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

  const renderMatchRow = (
    match: KnockoutMatch,
    editable: boolean,
    onApply: (winnerId: string | null, s1?: number, s2?: number) => void
  ) => {
    const p1 = playerMap.get(match.player1Id);
    const p2 = match.player2Id ? playerMap.get(match.player2Id) : null;

    if (match.isBye) {
      return (
        <div
          key={match.id}
          className="px-2.5 py-1.5 rounded-lg bg-amber-50/60 border border-amber-200 flex items-center justify-between text-xs"
        >
          <span className="font-bold text-gray-900">{p1?.name ?? 'Unbekannt'}</span>
          <span className="text-amber-800 font-semibold">Freilos (weiter)</span>
        </div>
      );
    }

    const p1Won = match.winnerId === match.player1Id;
    const p2Won = match.player2Id !== null && match.winnerId === match.player2Id;

    return (
      <div
        key={match.id}
        className={`p-2 rounded-lg border ${
          match.winnerId ? 'bg-emerald-50/30 border-emerald-200' : 'bg-white border-gray-200'
        }`}
      >
        {match.label && (
          <div className="text-[10px] font-bold text-amber-700 uppercase tracking-wide mb-1">
            {match.label}
          </div>
        )}
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
          <button
            type="button"
            disabled={!editable}
            onClick={() => handleWinnerClick(match, match.player1Id, onApply)}
            className={`flex-1 px-2.5 py-1.5 rounded-md border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${
              p1Won
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-gray-50 text-gray-900 border-gray-200 hover:bg-blue-50 disabled:hover:bg-gray-50'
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
              disabled={!editable}
              value={getShortInputValue(match)}
              onChange={(e) => handleShortScoreInput(match, e.target.value, onApply)}
              className="w-11 py-1 text-center text-xs font-mono font-semibold bg-white border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            />
            {typeof match.setsPlayer1 === 'number' && typeof match.setsPlayer2 === 'number' && (
              <span className="text-[11px] font-mono font-bold text-gray-500 min-w-[26px] text-center">
                {match.setsPlayer1}:{match.setsPlayer2}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!editable}
            onClick={() =>
              match.player2Id && handleWinnerClick(match, match.player2Id, onApply)
            }
            className={`flex-1 px-2.5 py-1.5 rounded-md border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${
              p2Won
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-gray-50 text-gray-900 border-gray-200 hover:bg-blue-50 disabled:hover:bg-gray-50'
            }`}
          >
            <span className="truncate">{p2?.name ?? 'Spieler 2'}</span>
            {p2Won && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
          </button>
        </div>
      </div>
    );
  };

  const placementEntries = Object.entries(doubleKo.placements)
    .map(([rank, pid]) => ({ rank: Number(rank), player: playerMap.get(pid) }))
    .sort((a, b) => a.rank - b.rank);

  const wbTreeColumns: TreeRoundColumn[] = useMemo(() => {
    const cols: TreeRoundColumn[] = doubleKo.wbRounds.map((r, rIdx) => ({
      title: r.name,
      matches: r.matches,
      editable:
        !doubleKo.isFinished &&
        !doubleKo.wbWinnerId &&
        rIdx === doubleKo.wbRounds.length - 1,
    }));
    if (doubleKo.grandFinal) {
      cols.push({
        title: 'Grand Final',
        matches: [doubleKo.grandFinal],
        editable: !doubleKo.isFinished && !doubleKo.resetFinal,
      });
    }
    if (doubleKo.resetFinal) {
      cols.push({
        title: '2. Finale',
        matches: [doubleKo.resetFinal],
        editable: !doubleKo.isFinished,
      });
    }
    return cols;
  }, [doubleKo]);

  const lbTreeColumns: TreeRoundColumn[] = useMemo(
    () =>
      doubleKo.lbRounds.map((r, rIdx) => ({
        title: r.name,
        matches: r.matches,
        editable:
          !doubleKo.isFinished &&
          !doubleKo.lbWinnerId &&
          rIdx === doubleKo.lbRounds.length - 1,
      })),
    [doubleKo]
  );

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Kopfzeile */}
      <div className="px-3 sm:px-5 py-3 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm sm:text-base font-bold text-gray-900 truncate">
              {state.title}
            </h2>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                doubleKo.isFinished
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-blue-100 text-blue-800'
              }`}
            >
              {doubleKo.isFinished ? 'Doppel-K.o. beendet' : 'Doppel-K.o.'}
            </span>
          </div>
          <p className="text-[11px] text-gray-500">
            Automatisches Speichern aktiv • {state.players.length} Teilnehmer • {winningSets}{' '}
            Gewinnsätze
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {confirmUndo ? (
            <div className="flex items-center gap-1 bg-amber-50 border border-amber-300 rounded-lg px-2 py-1">
              <span className="text-xs font-semibold text-amber-900">Zurück ins Setup?</span>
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
              <span>Setup</span>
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

      {/* Unter-Toolbar: Ansicht umschalten */}
      <div className="px-3 sm:px-5 py-2 bg-white border-b border-gray-200 flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs text-gray-500">
          {viewMode === 'tree'
            ? 'Turnierbaum: Klick auf Spieler = Sieger • ±S optional'
            : 'Ergebnisse per Klick oder ±S eintragen'}
        </span>
        <div className="inline-flex items-center rounded-lg border border-gray-300 bg-gray-50 p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => handleViewModeChange('list')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
              viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Eingabe-Liste</span>
          </button>
          <button
            type="button"
            onClick={() => handleViewModeChange('tree')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
              viewMode === 'tree' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Turnierbaum</span>
          </button>
        </div>
      </div>

      {/* Inhalt */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
        <div className="max-w-6xl mx-auto space-y-4">
          {/* Platzierungen (bereits feststehende Ränge 3/4 oder vollständige Top 4) */}
          {placementEntries.length > 0 && (
            <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 sm:p-4">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm sm:text-base mb-2.5">
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500" />
                <span>
                  {doubleKo.isFinished
                    ? 'Endergebnis (Doppel-K.o. – Platz 1–4)'
                    : 'Bereits feststehende Platzierungen'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {placementEntries.map(({ rank, player }) => (
                  <div
                    key={rank}
                    className="bg-white px-3 py-2 rounded-lg border border-emerald-200/80 flex items-center gap-2"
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
            </div>
          )}

          {viewMode === 'tree' ? (
            <div className="space-y-4">
              <BracketTreeView
                title="Winner-Bracket & Finale"
                rounds={wbTreeColumns}
                playerMap={playerMap}
                winningSets={winningSets}
                accentColor="emerald"
                onSetMatchResult={(rIdx, m, w, s1, s2) => {
                  if (doubleKo.resetFinal && rIdx === wbTreeColumns.length - 1) {
                    onSetMatchResult('RESET_FINAL', 2, m.id, w, s1, s2);
                  } else if (
                    doubleKo.grandFinal &&
                    rIdx === (doubleKo.resetFinal ? wbTreeColumns.length - 2 : wbTreeColumns.length - 1)
                  ) {
                    onSetMatchResult('GRAND_FINAL', 1, m.id, w, s1, s2);
                  } else {
                    const wbRound = doubleKo.wbRounds[rIdx];
                    if (wbRound) onSetMatchResult('WB', wbRound.roundNumber, m.id, w, s1, s2);
                  }
                }}
              />
              {lbTreeColumns.length > 0 && (
                <BracketTreeView
                  title="Loser-Bracket"
                  rounds={lbTreeColumns}
                  playerMap={playerMap}
                  winningSets={winningSets}
                  accentColor="amber"
                  onSetMatchResult={(rIdx, m, w, s1, s2) => {
                    const lbRound = doubleKo.lbRounds[rIdx];
                    if (lbRound) onSetMatchResult('LB', lbRound.roundNumber, m.id, w, s1, s2);
                  }}
                />
              )}
            </div>
          ) : (
            <>

          {/* Finale / Reset-Finale */}
          {(doubleKo.grandFinal || doubleKo.resetFinal) && (
            <div className="bg-amber-50/50 rounded-xl border border-amber-200 p-3 sm:p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Finale</span>
              </div>
              {doubleKo.grandFinal &&
                renderMatchRow(
                  doubleKo.grandFinal,
                  !doubleKo.isFinished && !doubleKo.resetFinal,
                  (w, s1, s2) => onSetMatchResult('GRAND_FINAL', 1, doubleKo.grandFinal!.id, w, s1, s2)
                )}
              {doubleKo.resetFinal &&
                renderMatchRow(
                  doubleKo.resetFinal,
                  !doubleKo.isFinished,
                  (w, s1, s2) => onSetMatchResult('RESET_FINAL', 2, doubleKo.resetFinal!.id, w, s1, s2)
                )}
            </div>
          )}

          {/* Winner-Bracket & Loser-Bracket */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Winner-Bracket */}
            <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
                <Shield className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-gray-900">
                  Winner-Bracket (0 Niederlagen)
                </h3>
              </div>
              {doubleKo.wbRounds.map((round, rIdx) => {
                const isEditable =
                  !doubleKo.isFinished &&
                  !doubleKo.wbWinnerId &&
                  rIdx === doubleKo.wbRounds.length - 1;
                return (
                  <div key={round.roundNumber} className="space-y-1.5">
                    <div className="text-xs font-bold text-gray-600 uppercase">
                      {round.name}
                    </div>
                    {round.matches.map((m) =>
                      renderMatchRow(m, isEditable, (w, s1, s2) =>
                        onSetMatchResult('WB', round.roundNumber, m.id, w, s1, s2)
                      )
                    )}
                  </div>
                );
              })}
            </div>

            {/* Loser-Bracket */}
            <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
                <Shield className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-gray-900">
                  Loser-Bracket (1 Niederlage)
                </h3>
              </div>
              {doubleKo.lbRounds.length === 0 ? (
                <p className="text-xs text-gray-500 py-4 text-center">
                  Startet automatisch nach Abschluss der ersten Winner-Runde.
                </p>
              ) : (
                doubleKo.lbRounds.map((round, rIdx) => {
                  const isEditable =
                    !doubleKo.isFinished &&
                    !doubleKo.lbWinnerId &&
                    rIdx === doubleKo.lbRounds.length - 1;
                  return (
                    <div key={round.roundNumber} className="space-y-1.5">
                      <div className="text-xs font-bold text-gray-600 uppercase">
                        {round.name}
                      </div>
                      {round.matches.map((m) =>
                        renderMatchRow(m, isEditable, (w, s1, s2) =>
                          onSetMatchResult('LB', round.roundNumber, m.id, w, s1, s2)
                        )
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
            </>
          )}

          {/* Weiter-Button (für Liste & Turnierbaum) */}
          {!doubleKo.isFinished && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={!canAdvance}
                onClick={onAdvanceStep}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>
                  {doubleKo.resetFinal || doubleKo.grandFinal
                    ? 'Finale auswerten'
                    : 'Nächste Runde(n) auslosen'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
