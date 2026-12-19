// [2026-12-19] [18:45] - FEATURE: Verzweigung auf 'DoubleKoView' für Spielsystem 'DOUBLE_KO' ergänzt.
// [2026-12-19] [18:38] - FEATURE: Verzweigung auf 'GroupTournamentView' für Spielsystem 'GROUPS_KO' und Übergabe der Gruppen-Konfiguration an 'TournamentSetupView'.
// [2026-12-19] [17:55] - UX-IMPROVEMENT: Kurzeingabe berücksichtigt bereits markierten Sieger (Zahl ohne Vorzeichen = Verlierersätze für den gewählten Sieger) und dreht Sätze beim Siegerwechsel mit.
// [2026-12-19] [17:52] - UX-IMPROVEMENT: Ein-Feld-Kurzeingabe für Sätze (z. B. 2 = 3:2 für Spieler 1, -2 = 2:3 Niederlage für Spieler 1) inkl. Live-Anzeige.
// [2026-12-19] [17:47] - FEATURE: Auto-Vervollständigung bei Satzeingabe basierend auf 'winningSets' (z. B. 1 eingeben -> Gegner gewinnt 3:1).
// [2026-12-19] [17:34] - UX-IMPROVEMENT: Ab Runde 2 kompakte Bilanz-Pille (Siege:Niederlagen vor aktueller Runde) + Mouseover-Tooltip inkl. Satzverhältnis ergänzt.
// [2026-12-19] [17:32] - UX-IMPROVEMENT: Kompakterer Zeilenabstand in der Runden-Ansicht und neuer Tab 'Alle Runden' (inkl. Historie nach Turnierende) zum Einsehen aller bisherigen Begegnungen & Satzergebnisse.
// [2026-12-19] [17:29] - FEATURE: Manueller 'Spieler tauschen'-Modus in der Runden-Ansicht ergänzt (2-Klick-Swap inkl. Freilos).
// [2026-12-19] [17:22] - FEATURE: Hauptansicht für das Schweizer System Turnier-Modul (Runden-Eingabe, Sätze optional, Runde zurück, Ausstieg, Siegerehrung Platz 1-4 & Tabelle).

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Award,
  CheckCircle2,
  History,
  ListOrdered,
  Play,
  RotateCcw,
  Table2,
  Trophy,
  UserX,
} from 'lucide-react';
import { useClubStore } from '../../../store/useClubStore';
import { useTournamentState } from '../hooks/useTournamentState';
import type { PlayerStanding, TournamentMatch, TournamentPlayer } from '../types/tournament';
import { calculateStandings } from '../utils/swissEngine';
import { TournamentMatrixView } from './TournamentMatrixView';
import { TournamentSetupView } from './TournamentSetupView';
import { GroupTournamentView } from './GroupTournamentView';
import { DoubleKoView } from './DoubleKoView';

export const TournamentView: React.FC = () => {
  const { helpers } = useClubStore();
  const {
    state,
    standings,
    currentRound,
    isCurrentRoundComplete,
    lastDrawNotice,
    setTitle,
    setSystem,
    setPlannedRounds,
    setGroupCount,
    setQualifiersPerGroup,
    setEnableConsolation,
    setWinningSets,
    setUseSeeding,
    togglePlayerSeed,
    applyMemberSuggestions,
    addManualPlayer,
    removePlayerInSetup,
    startFirstRound,
    startGroupsPhase,
    startDoubleKoPhase,
    setMatchResult,
    setGroupMatchResult,
    startKnockoutPhase,
    setKnockoutMatchResult,
    advanceBracketRound,
    finishConsolationWithoutThirdPlace,
    stepBackInGroupsOrKo,
    setDoubleKoMatchResult,
    advanceDoubleKoStep,
    stepBackDoubleKo,
    togglePlayerDropOut,
    proceedToNextRound,
    stepBackOneRound,
    swapPlayersInRound,
    resetTournament,
  } = useTournamentState();

  const [subTab, setSubTab] = useState<'round' | 'history' | 'table'>('round');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [showDropOutDrawer, setShowDropOutDrawer] = useState(false);
  const [isSwapMode, setIsSwapMode] = useState(false);
  const [swapSource, setSwapSource] = useState<{ matchId: string; side: 'p1' | 'p2' } | null>(null);
  const [draftShortInputs, setDraftShortInputs] = useState<Record<string, string>>({});

  const playerMap = useMemo(() => {
    const map = new Map<string, TournamentPlayer>();
    for (const p of state.players) {
      map.set(p.id, p);
    }
    return map;
  }, [state.players]);

  const swissRoundsPlayed = useMemo(
    () => state.rounds.filter((r) => r.type === 'SWISS').length,
    [state.rounds]
  );

  /** Bilanz (Siege, Niederlagen, Sätze) aus den Runden VOR der aktuellen Runde (für Anzeige ab Runde 2) */
  const priorStandingMap = useMemo(() => {
    const map = new Map<string, PlayerStanding>();
    if (!currentRound || currentRound.roundNumber <= 1) return map;
    const priorRounds = state.rounds.slice(0, -1);
    const list = calculateStandings(state.players, priorRounds);
    for (const s of list) {
      map.set(s.player.id, s);
    }
    return map;
  }, [currentRound, state.players, state.rounds]);

  const winningSets = state.winningSets ?? 3;

  const getShortInputValue = (match: TournamentMatch): string => {
    if (draftShortInputs[match.id] !== undefined) {
      return draftShortInputs[match.id];
    }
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

  const handleShortSetsChange = (
    roundNumber: number,
    match: TournamentMatch,
    rawValue: string
  ) => {
    const cleaned = rawValue.replace(/\s+/g, '');

    if (cleaned === '') {
      setDraftShortInputs((prev) => {
        const next = { ...prev };
        delete next[match.id];
        return next;
      });
      setMatchResult(roundNumber, match.id, match.winnerId, undefined, undefined);
      return;
    }

    if (cleaned === '-' || cleaned === '+') {
      setDraftShortInputs((prev) => ({ ...prev, [match.id]: cleaned }));
      return;
    }

    const hasExplicitMinus = cleaned.startsWith('-');
    const hasExplicitPlus = cleaned.startsWith('+');
    const digitsOnly = cleaned.replace(/[^0-9]/g, '');
    if (digitsOnly === '') return;

    const num = Number(digitsOnly);
    const maxLoserSets = Math.max(0, winningSets - 1);
    const clampedLoser = Math.min(maxLoserSets, num);

    setDraftShortInputs((prev) => {
      const next = { ...prev };
      delete next[match.id];
      return next;
    });

    // Wenn bereits ein Sieger markiert ist und KEIN explizites +/- eingegeben wurde,
    // zählt die Zahl immer als Verlierer-Sätze für den bereits gewählten Sieger!
    if (!hasExplicitMinus && !hasExplicitPlus && match.winnerId) {
      if (match.winnerId === match.player2Id && match.player2Id) {
        setMatchResult(roundNumber, match.id, match.player2Id, clampedLoser, winningSets);
        return;
      }
      setMatchResult(roundNumber, match.id, match.player1Id, winningSets, clampedLoser);
      return;
    }

    if (hasExplicitMinus) {
      // Spieler 1 verliert: clampedLoser : winningSets
      setMatchResult(
        roundNumber,
        match.id,
        match.player2Id ?? null,
        clampedLoser,
        winningSets
      );
    } else {
      // Spieler 1 gewinnt: winningSets : clampedLoser
      setMatchResult(roundNumber, match.id, match.player1Id, winningSets, clampedLoser);
    }
  };

  const handlePlayerSlotClick = (
    roundNumber: number,
    match: TournamentMatch,
    side: 'p1' | 'p2'
  ) => {
    if (isSwapMode) {
      if (!swapSource) {
        setSwapSource({ matchId: match.id, side });
        return;
      }
      if (swapSource.matchId === match.id && swapSource.side === side) {
        setSwapSource(null);
        return;
      }
      swapPlayersInRound(roundNumber, swapSource.matchId, swapSource.side, match.id, side);
      setSwapSource(null);
      return;
    }

    if (match.isBye) return;
    const clickedId = side === 'p1' ? match.player1Id : match.player2Id;
    if (!clickedId) return;
    const alreadyWon = match.winnerId === clickedId;

    if (alreadyWon) {
      setMatchResult(roundNumber, match.id, null, undefined, undefined);
      return;
    }

    // Falls bereits Sätze eingetragen sind, beim Siegerwechsel das Satzverhältnis passend mitdrehen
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

    setMatchResult(roundNumber, match.id, clickedId, nextS1, nextS2);
  };

  if (state.phase === 'SETUP') {
    return (
      <div className="h-full overflow-y-auto">
        <TournamentSetupView
          title={state.title}
          system={state.system ?? 'SWISS'}
          plannedRounds={state.plannedRounds}
          groupCount={state.groupCount ?? 4}
          qualifiersPerGroup={state.qualifiersPerGroup ?? 2}
          enableConsolation={state.enableConsolation !== false}
          winningSets={winningSets}
          useSeeding={Boolean(state.useSeeding)}
          players={state.players}
          helpers={helpers}
          onTitleChange={setTitle}
          onSystemChange={setSystem}
          onPlannedRoundsChange={setPlannedRounds}
          onGroupCountChange={setGroupCount}
          onQualifiersPerGroupChange={setQualifiersPerGroup}
          onEnableConsolationChange={setEnableConsolation}
          onWinningSetsChange={setWinningSets}
          onUseSeedingChange={(enabled) => setUseSeeding(enabled, helpers)}
          onTogglePlayerSeed={togglePlayerSeed}
          onApplySuggestions={applyMemberSuggestions}
          onAddManualPlayer={addManualPlayer}
          onRemovePlayer={removePlayerInSetup}
          onStartFirstRound={startFirstRound}
          onStartGroupsPhase={startGroupsPhase}
          onStartDoubleKoPhase={startDoubleKoPhase}
        />
      </div>
    );
  }

  if (state.system === 'DOUBLE_KO' && state.doubleKo) {
    return (
      <DoubleKoView
        state={state}
        doubleKo={state.doubleKo}
        onSetMatchResult={setDoubleKoMatchResult}
        onAdvanceStep={advanceDoubleKoStep}
        onStepBack={stepBackDoubleKo}
        onReset={resetTournament}
      />
    );
  }

  if (state.system === 'GROUPS_KO') {
    return (
      <GroupTournamentView
        state={state}
        onSetGroupMatchResult={setGroupMatchResult}
        onStartKnockoutPhase={startKnockoutPhase}
        onSetKnockoutMatchResult={setKnockoutMatchResult}
        onAdvanceBracketRound={advanceBracketRound}
        onFinishConsolationWithoutThirdPlace={finishConsolationWithoutThirdPlace}
        onStepBack={stepBackInGroupsOrKo}
        onReset={resetTournament}
      />
    );
  }

  const topFourStandings = standings.filter((s) => s.rank <= 4).slice(0, 4);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Turnier-Kopfzeile */}
      <div className="px-3 sm:px-5 py-3 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm sm:text-base font-bold text-gray-900 truncate">
              {state.title}
            </h2>
            {state.phase === 'SWISS' && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                Runde {swissRoundsPlayed} / {state.plannedRounds}
              </span>
            )}
            {state.phase === 'FINALS' && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                Endspiele (Platz 1–4)
              </span>
            )}
            {state.phase === 'FINISHED' && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Turnier beendet
              </span>
            )}
          </div>
          <p className="text-[11px] text-gray-500">
            Automatisches Speichern aktiv • {state.players.length} Teilnehmer • {winningSets} Gewinnsätze
          </p>
        </div>

        {/* Aktions-Buttons: Zurück, Ausstieg, Reset */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {confirmUndo ? (
            <div className="flex items-center gap-1 bg-amber-50 border border-amber-300 rounded-lg px-2 py-1">
              <span className="text-xs font-semibold text-amber-900">
                Letzte Runde verwerfen?
              </span>
              <button
                type="button"
                onClick={() => {
                  stepBackOneRound();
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
              title="Eine Runde zurückgehen, um Ergebnisse der Vorrunde zu korrigieren"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Runde zurück</span>
            </button>
          )}

          {state.phase !== 'FINISHED' && (
            <button
              type="button"
              onClick={() => setShowDropOutDrawer((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border rounded-lg transition-colors ${
                showDropOutDrawer
                  ? 'bg-rose-50 text-rose-700 border-rose-300'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
              title="Spieler als ausgestiegen markieren"
            >
              <UserX className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ausstieg</span>
            </button>
          )}

          {confirmReset ? (
            <div className="flex items-center gap-1 bg-rose-50 border border-rose-300 rounded-lg px-2 py-1">
              <span className="text-xs font-semibold text-rose-900">Neu starten?</span>
              <button
                type="button"
                onClick={() => {
                  resetTournament();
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
              title="Turnier komplett zurücksetzen"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Ausstieg-Leiste (aufklappbar) */}
      {showDropOutDrawer && state.phase !== 'FINISHED' && (
        <div className="px-3 sm:px-5 py-2.5 bg-rose-50/60 border-b border-rose-200">
          <p className="text-xs font-semibold text-rose-900 mb-2">
            Spieler-Ausstieg verwalten (offene Spiele der aktuellen Runde werden kampflos gewertet):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {state.players.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => togglePlayerDropOut(p.id)}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  p.droppedOut
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {p.name} {p.droppedOut ? '(Ausgestiegen)' : ''}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Hinweis zu Bottom-Up-Fallback o.ä. */}
      {lastDrawNotice && (
        <div className="mx-3 sm:mx-5 mt-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-2 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{lastDrawNotice}</span>
        </div>
      )}

      {/* Unter-Tabs: Runden-Eingabe vs. Alle Runden vs. Tabelle & Raster */}
      <div className="px-3 sm:px-5 pt-1.5 flex gap-2 border-b border-gray-200 bg-white overflow-x-auto">
        {state.phase !== 'FINISHED' && (
          <button
            type="button"
            onClick={() => setSubTab('round')}
            className={`inline-flex items-center gap-1.5 py-2 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
              subTab === 'round'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <ListOrdered className="w-4 h-4" />
            <span>
              {currentRound?.type === 'FINALS'
                ? `Endspiel-Runde ${currentRound.roundNumber}`
                : `Runde ${currentRound?.roundNumber ?? 1}`}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubTab('history')}
          className={`inline-flex items-center gap-1.5 py-2 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
            subTab === 'history'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Alle Runden ({state.rounds.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab(state.phase === 'FINISHED' ? 'round' : 'table')}
          className={`inline-flex items-center gap-1.5 py-2 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
            (state.phase === 'FINISHED' && subTab === 'round') || subTab === 'table'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Table2 className="w-4 h-4" />
          <span>{state.phase === 'FINISHED' ? 'Endergebnis & Raster' : 'Tabelle & Raster'}</span>
        </button>
      </div>

      {/* Hauptinhalt */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
        {/* Siegerehrung & Abschlusstabelle wenn FINISHED (außer im Tab 'Alle Runden') */}
        {state.phase === 'FINISHED' && subTab !== 'history' && (
          <div className="space-y-5 max-w-4xl mx-auto">
            <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 sm:p-5">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-base mb-3">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span>Endergebnis – Top 4</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {topFourStandings.map((s) => (
                  <div
                    key={s.player.id}
                    className="bg-white rounded-lg p-3 border border-emerald-200/80 flex items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          s.rank === 1
                            ? 'bg-amber-400 text-amber-950'
                            : s.rank === 2
                            ? 'bg-gray-200 text-gray-800'
                            : s.rank === 3
                            ? 'bg-amber-700/20 text-amber-900'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {s.rank}.
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate">
                          {s.player.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {s.wins} Siege • {s.losses} Niederl. • Sätze {s.setsWon}:{s.setsLost}
                        </p>
                      </div>
                    </div>
                    {s.rank === 1 && <Award className="w-5 h-5 text-amber-500 shrink-0" />}
                  </div>
                ))}
              </div>
            </div>

            <TournamentMatrixView
              players={state.players}
              rounds={state.rounds}
              standings={standings}
            />
          </div>
        )}

        {/* Aktuelle Runden-Eingabe (kompaktes Layout) */}
        {state.phase !== 'FINISHED' && subTab === 'round' && currentRound && (
          <div className="max-w-4xl mx-auto space-y-1.5">
            {/* Tausch-Modus Leiste */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200/80 mb-2">
              <span className="text-xs text-gray-600">
                {isSwapMode
                  ? swapSource
                    ? 'Jetzt den zweiten Spieler (oder Freilos) zum Tauschen anklicken.'
                    : 'Ersten Spieler anklicken, den du verschieben möchtest.'
                  : `Spieler anklicken = Sieger • Kurzeingabe für Sätze: z. B. 2 = ${winningSets}:2, -2 = 2:${winningSets}.`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsSwapMode((v) => !v);
                  setSwapSource(null);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors shrink-0 ${
                  isSwapMode
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{isSwapMode ? 'Tauschen beenden' : 'Spieler tauschen'}</span>
              </button>
            </div>

            {currentRound.matches.map((match, idx) => {
              const p1 = playerMap.get(match.player1Id);
              const p2 = match.player2Id ? playerMap.get(match.player2Id) : null;

              if (match.isBye) {
                const isByeSelected =
                  isSwapMode && swapSource?.matchId === match.id && swapSource?.side === 'p1';
                const byeStat = priorStandingMap.get(match.player1Id);
                return (
                  <div
                    key={match.id}
                    onClick={() => isSwapMode && handlePlayerSlotClick(currentRound.roundNumber, match, 'p1')}
                    title={
                      byeStat
                        ? `Bisher: ${byeStat.wins} ${byeStat.wins === 1 ? 'Sieg' : 'Siege'}, ${byeStat.losses} Niederl. • Sätze ${byeStat.setsWon}:${byeStat.setsLost}`
                        : undefined
                    }
                    className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
                      isSwapMode ? 'cursor-pointer' : ''
                    } ${
                      isByeSelected
                        ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-300'
                        : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-mono text-amber-700">#{idx + 1}</span>
                      <span className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                        {p1?.name ?? 'Unbekannt'}
                      </span>
                      {byeStat && (
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-amber-200/70 text-amber-900 shrink-0">
                          {byeStat.wins}:{byeStat.losses}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
                      {isSwapMode ? 'Freilos (klicken zum Tauschen)' : 'Freilos (Sieg)'}
                    </span>
                  </div>
                );
              }

              const p1Won = match.winnerId === match.player1Id;
              const p2Won = match.player2Id !== null && match.winnerId === match.player2Id;
              const isP1Selected =
                isSwapMode && swapSource?.matchId === match.id && swapSource?.side === 'p1';
              const isP2Selected =
                isSwapMode && swapSource?.matchId === match.id && swapSource?.side === 'p2';
              const p1Stat = priorStandingMap.get(match.player1Id);
              const p2Stat = match.player2Id ? priorStandingMap.get(match.player2Id) : undefined;

              return (
                <div
                  key={match.id}
                  className={`px-2.5 py-1.5 rounded-lg border transition-colors ${
                    match.winnerId
                      ? 'bg-emerald-50/30 border-emerald-200'
                      : 'bg-white border-gray-200'
                  }`}
                >
                  {match.label && (
                    <div className="text-[10px] font-bold text-amber-700 uppercase tracking-wide mb-1">
                      {match.label}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
                    {/* Spieler 1 Button */}
                    <button
                      type="button"
                      onClick={() => handlePlayerSlotClick(currentRound.roundNumber, match, 'p1')}
                      title={
                        p1Stat
                          ? `Bisher: ${p1Stat.wins} ${p1Stat.wins === 1 ? 'Sieg' : 'Siege'}, ${p1Stat.losses} Niederl. • Sätze ${p1Stat.setsWon}:${p1Stat.setsLost}`
                          : undefined
                      }
                      className={`flex-1 px-2.5 py-1.5 rounded-md border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${
                        isP1Selected
                          ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-300'
                          : isSwapMode
                          ? 'bg-blue-50/40 text-gray-900 border-blue-200 hover:bg-blue-100'
                          : p1Won
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-gray-50 text-gray-900 border-gray-200 hover:bg-blue-50 hover:border-blue-300'
                      }`}
                    >
                      <span className="truncate">{p1?.name ?? 'Spieler 1'}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {p1Stat && (
                          <span
                            className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${
                              isP1Selected || (!isSwapMode && p1Won)
                                ? 'bg-white/20 text-white'
                                : 'bg-gray-200/80 text-gray-700'
                            }`}
                          >
                            {p1Stat.wins}:{p1Stat.losses}
                          </span>
                        )}
                        {!isSwapMode && p1Won && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        {isSwapMode && <ArrowLeftRight className="w-3 h-3 shrink-0 opacity-60" />}
                      </div>
                    </button>

                    {/* Ein-Feld-Kurzeingabe für Sätze */}
                    <div className="flex items-center justify-center gap-1.5 shrink-0">
                      <input
                        type="text"
                        inputMode="text"
                        placeholder="±S"
                        disabled={isSwapMode}
                        title={`Kurzeingabe für ${p1?.name ?? 'Spieler 1'}: z. B. 2 = ${winningSets}:2 Sieg, -2 = 2:${winningSets} Niederlage`}
                        value={getShortInputValue(match)}
                        onChange={(e) =>
                          handleShortSetsChange(currentRound.roundNumber, match, e.target.value)
                        }
                        className="w-12 py-1 text-center text-xs font-mono font-semibold bg-white border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-40"
                      />
                      {typeof match.setsPlayer1 === 'number' &&
                        typeof match.setsPlayer2 === 'number' && (
                          <span className="text-[11px] font-mono font-bold text-gray-500 min-w-[28px] text-center">
                            {match.setsPlayer1}:{match.setsPlayer2}
                          </span>
                        )}
                    </div>

                    {/* Spieler 2 Button */}
                    <button
                      type="button"
                      onClick={() => handlePlayerSlotClick(currentRound.roundNumber, match, 'p2')}
                      title={
                        p2Stat
                          ? `Bisher: ${p2Stat.wins} ${p2Stat.wins === 1 ? 'Sieg' : 'Siege'}, ${p2Stat.losses} Niederl. • Sätze ${p2Stat.setsWon}:${p2Stat.setsLost}`
                          : undefined
                      }
                      className={`flex-1 px-2.5 py-1.5 rounded-md border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${
                        isP2Selected
                          ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-300'
                          : isSwapMode
                          ? 'bg-blue-50/40 text-gray-900 border-blue-200 hover:bg-blue-100'
                          : p2Won
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-gray-50 text-gray-900 border-gray-200 hover:bg-blue-50 hover:border-blue-300'
                      }`}
                    >
                      <span className="truncate">{p2?.name ?? 'Spieler 2'}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {p2Stat && (
                          <span
                            className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${
                              isP2Selected || (!isSwapMode && p2Won)
                                ? 'bg-white/20 text-white'
                                : 'bg-gray-200/80 text-gray-700'
                            }`}
                          >
                            {p2Stat.wins}:{p2Stat.losses}
                          </span>
                        )}
                        {!isSwapMode && p2Won && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        {isSwapMode && <ArrowLeftRight className="w-3 h-3 shrink-0 opacity-60" />}
                      </div>
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Nächste Runde / Abschluss Button */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsSwapMode(false);
                  setSwapSource(null);
                  proceedToNextRound();
                }}
                disabled={!isCurrentRoundComplete}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>
                  {state.phase === 'SWISS' && swissRoundsPlayed < state.plannedRounds
                    ? `Runde ${currentRound.roundNumber + 1} auslosen`
                    : state.phase === 'SWISS'
                    ? 'Auswerten & Endspiele / Abschluss'
                    : 'Endspielrunde auswerten'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Alle Runden / Spielhistorie */}
        {subTab === 'history' && (
          <div className="max-w-4xl mx-auto space-y-4">
            {[...state.rounds].reverse().map((round) => (
              <div
                key={round.roundNumber}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden"
              >
                <div className="px-3 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-bold text-gray-800">
                    {round.type === 'FINALS'
                      ? `Endspiel-Runde ${round.roundNumber}`
                      : `Runde ${round.roundNumber}`}
                  </span>
                  <span className="text-[11px] text-gray-500">
                    {round.matches.length} {round.matches.length === 1 ? 'Spiel' : 'Spiele'}
                  </span>
                </div>
                <div className="divide-y divide-gray-100">
                  {round.matches.map((m) => {
                    const p1 = playerMap.get(m.player1Id);
                    const p2 = m.player2Id ? playerMap.get(m.player2Id) : null;
                    if (m.isBye) {
                      return (
                        <div
                          key={m.id}
                          className="px-3 py-1.5 flex items-center justify-between text-xs bg-amber-50/40"
                        >
                          <span className="font-semibold text-gray-900">
                            {p1?.name ?? 'Unbekannt'}
                          </span>
                          <span className="text-amber-700 font-semibold">Freilos (Sieg)</span>
                        </div>
                      );
                    }
                    const p1Won = m.winnerId === m.player1Id;
                    const p2Won = m.player2Id !== null && m.winnerId === m.player2Id;
                    const hasSets =
                      typeof m.setsPlayer1 === 'number' && typeof m.setsPlayer2 === 'number';

                    return (
                      <div
                        key={m.id}
                        className="px-3 py-1.5 flex items-center justify-between gap-2 text-xs sm:text-sm"
                      >
                        <div className="flex-1 flex items-center justify-end gap-1.5 min-w-0 text-right">
                          <span
                            className={`truncate ${
                              p1Won ? 'font-bold text-emerald-700' : 'text-gray-700'
                            }`}
                          >
                            {p1?.name ?? 'Spieler 1'}
                          </span>
                        </div>

                        <div className="px-2 py-0.5 rounded bg-gray-100 text-[11px] font-mono font-bold text-gray-700 shrink-0 min-w-[44px] text-center">
                          {hasSets
                            ? `${m.setsPlayer1}:${m.setsPlayer2}`
                            : m.winnerId
                            ? p1Won
                              ? '1 : 0'
                              : '0 : 1'
                            : '– : –'}
                        </div>

                        <div className="flex-1 flex items-center gap-1.5 min-w-0">
                          <span
                            className={`truncate ${
                              p2Won ? 'font-bold text-emerald-700' : 'text-gray-700'
                            }`}
                          >
                            {p2?.name ?? 'Spieler 2'}
                          </span>
                          {m.isWalkover && (
                            <span className="text-[10px] text-rose-600 font-semibold shrink-0">
                              (kampflos)
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tabelle & Raster */}
        {state.phase !== 'FINISHED' && subTab === 'table' && (
          <div className="max-w-4xl mx-auto">
            <TournamentMatrixView
              players={state.players}
              rounds={state.rounds}
              standings={standings}
            />
          </div>
        )}
      </div>
    </div>
  );
};
