// src/features/Sudoku/components/SudokuView.tsx
// [2026-12-25] - FEATURE: Umschalter für den optionalen 2-Reihen-Direkt-Notiz-Modus ('isDualKeypad') im Pause-Menü ergänzt und an SudokuBoard/SudokuControls angebunden.
// [2026-12-15] - FEATURE: Coach-Einsatz (coachCount) an Auswertung, WinScreen & Hall-of-Fame-Sperre angebunden.
// [2026-12-15] - FEATURE: Interaktiver '🎓 Lern-Coach' im Üben-Modus (7 Lösungsstrategien mit Brett-Markierung, Erklärung & 1-Klick-Übernahme) integriert.
// [2026-11-06] - FEATURE: 'deleteSudokuScore' an SudokuLeaderboard übergeben, damit jeder Spieler seine eigenen Ranglisten-Einträge löschen kann.
// [2026-10-25] - UX-FIX (iPadOS 26 vs. iPhone): 36px Top-Spacer ('hidden sm:block sm:h-9') ausschließlich ab Tablet-Größe (sm:) über die Kopfzeile gesetzt. Auf dem iPad rutscht die Kopfzeile damit komplett unter den 36px-Milchglas-Streifen der 🔴🟡🟢-Fensterampel (100% scharf), während auf dem iPhone (<640px) kein einziger Pixel Platz verloren geht.
// [2026-10-25] - FEATURE: 4 unabhängige Speicherplätze je Schwierigkeitsstufe in der Lobby-UI angebunden (💾-Indikator direkt auf den Stufen-Buttons, gezieltes Fortsetzen/Verwerfen pro Stufe).
// [2026-10-25] - FEATURE: 'Weiterspielen'-Karte in der Lobby für gespeicherte Sudokus sowie erweitertes, blickdichtes Pause-Menü ('▶ Weiter spielen', '💾 Speichern & später weiterspielen', '🗑️ Spiel verwerfen') integriert.
// [2026-10-24] - FEATURE: Neue Strafzeiten (❌ +60s, 🛟 +180s je Zahl, 💡 +600s je Tipp) und Übergabe von errorCount, hintCount und rescueCount an Auswertung, WinScreen & Hall of Fame integriert.
// [2026-10-24] - UX-IMPROVEMENT: Kopfzeile in Lobby und Spielansicht auf Spielbreite (max-w-md mx-auto) zentriert und '◀ Zurück' konsistent auf die linke Seite über dem Spiel positioniert.
// [2026-10-23] - FEATURE: 'handleRescue' integriert. Prüft Fehler auf dem Brett und fragt vor dem Löschen per Confirm nach (inkl. Kosten-Vorschau).
// [2026-10-23] - BUGFIX: Gast-Abstürze behoben. Firebase onSnapshot und fetch-Calls fangen nun Permission-Errors (fehlender Login) sanft ab, ohne die React-Komponente zu crashen.
// [2026-10-23] - TWEAK: Layout-Paddings und Abstände extrem komprimiert, um Platz auf mobilen Geräten zu sparen.
// [2026-10-23] - FEATURE: "Papa-Blocks" in "MaxBlock" umbenannt und aktiviert. Absprung in die MaxBlockView eingebaut.
import React, { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../../../services/firebase';
import { useSudokuGame } from '../hooks/useSudokuGame';
import type { SudokuDifficulty } from '../hooks/useSudokuGame';
import { SudokuBoard } from './SudokuBoard';
import { SudokuControls } from './SudokuControls';
import { SudokuLeaderboard, formatTime } from './SudokuLeaderboard';
import { SudokuWinScreen } from './SudokuWinScreen';
import { evaluateScore } from '../utils/scoreEvaluator';
import type { EvaluationResult } from '../utils/scoreEvaluator';
import { findNextLearningStep } from '../utils/sudokuCoach';
import type { SudokuCoachStep } from '../utils/sudokuCoach';
import { useClubStore } from '../../../store/useClubStore';
import { MaxBlockView } from '../../MaxBlock/components/MaxBlockView';
import {
  acknowledgeArcadeRankSnapshot,
  loadArcadeRankAlarmMode,
  saveArcadeRankAlarmMode,
} from '../../../core/utils/arcadeRankAlarm';
import type { ArcadeRankAlarmMode } from '../../../core/utils/arcadeRankAlarm';

interface SudokuViewProps {
  onClose: () => void;
  initialGame?: 'SUDOKU' | 'MAXBLOCK';
  initialDifficulty?: SudokuDifficulty;
}

const getDifficultyLabel = (diff: SudokuDifficulty): string => {
  if (diff === 'easy') return 'Leicht';
  if (diff === 'medium') return 'Mittel';
  if (diff === 'hard') return 'Schwer';
  return 'Experte';
};

export const SudokuView: React.FC<SudokuViewProps> = ({
  onClose,
  initialGame = 'SUDOKU',
  initialDifficulty = 'medium',
}) => {
  const [view, setView] = useState<'lobby' | 'playing'>('lobby');
  const [showMaxBlock, setShowMaxBlock] = useState(initialGame === 'MAXBLOCK');
  const [lobbyDifficulty, setLobbyDifficulty] = useState<SudokuDifficulty>(initialDifficulty);
  const [gameMode, setGameMode] = useState<'ranked' | 'practice'>('ranked');
  const [showPracticeTime, setShowPracticeTime] = useState<boolean>(false);
  const [sessionTitle, setSessionTitle] = useState<string>('Pausen-Spiele: Erste Runde');
  const [isEditingTitle, setIsEditingTitle] = useState<boolean>(false);
  const [tempTitle, setTempTitle] = useState<string>('');
  const [coachStep, setCoachStep] = useState<SudokuCoachStep | null>(null);
  const [coachEliminations, setCoachEliminations] = useState<Record<number, number[]>>({});
  const [pendingCoachRefresh, setPendingCoachRefresh] = useState<boolean>(false);
  const [showCoachDetails, setShowCoachDetails] = useState<boolean>(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  
  const clubStore = useClubStore() as any;
  const user = clubStore.user;
  const roleProfiles = clubStore.roleProfiles || [];
  const sudokuScores = clubStore.sudokuScores || [];
  const maxBlockScores = clubStore.maxBlockScores || [];
  const arcadeScoresLoaded = Boolean(clubStore.arcadeScoresLoaded);
  const saveSudokuScore = clubStore.saveSudokuScore || (async () => {});
  const deleteSudokuScore = clubStore.deleteSudokuScore || (async () => {});
  const resetSudokuSeason = clubStore.resetSudokuSeason || (async () => {});
  const fetchSudokuScores = clubStore.fetchSudokuScores || (async () => {});

  const [rankAlarmMode, setRankAlarmMode] = useState<ArcadeRankAlarmMode>(() =>
    loadArcadeRankAlarmMode(user?.id)
  );

  useEffect(() => {
    setRankAlarmMode(loadArcadeRankAlarmMode(user?.id));
  }, [user?.id, showMaxBlock]);

  // Beim Besuch der Spiele-Lobby wird der aktuelle Rang-Stand als gesehen quittiert
  useEffect(() => {
    if (view === 'lobby' && user?.id && arcadeScoresLoaded) {
      acknowledgeArcadeRankSnapshot(user.id, sudokuScores, maxBlockScores);
    }
  }, [view, user?.id, arcadeScoresLoaded, sudokuScores, maxBlockScores]);

  const handleChangeRankAlarmMode = (nextMode: ArcadeRankAlarmMode) => {
    setRankAlarmMode(nextMode);
    saveArcadeRankAlarmMode(nextMode, user?.id);
    if (user?.id && arcadeScoresLoaded) {
      acknowledgeArcadeRankSnapshot(user.id, sudokuScores, maxBlockScores);
    }
  };

  const game = useSudokuGame();

  const userRoleProfile = roleProfiles.find((p: any) => p.id === user?.roleProfileId);
  const isAdmin = 
    user?.rolle === 'ADMIN' || 
    user?.rolle === 'admin' || 
    userRoleProfile?.name === 'ADMIN' || 
    clubStore.isAdmin?.() || 
    false;

  useEffect(() => {
    // Fehler bei fehlenden Rechten (Gast-Modus) sanft ignorieren
    fetchSudokuScores().catch((e: any) => console.warn("Score Fetch Info:", e.message));
  }, [fetchSudokuScores]);

  useEffect(() => {
    try {
      const unsub = onSnapshot(doc(db, 'settings', 'arcade'), (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.sudokuTitle) {
            setSessionTitle(data.sudokuTitle);
            setTempTitle(prev => (prev === '' ? data.sudokuTitle : prev));
          }
        }
      }, (error) => {
        // POKA-YOKE: Verhindert den Absturz, wenn ein Gast keine Leserechte für 'settings' hat
        console.warn("Lobby Sync Info (Gast-Modus):", error.message);
      });
      return () => unsub();
    } catch (e) {
      console.warn(e);
    }
  }, []);

  useEffect(() => {
    if (game.status === 'won') {
      if (!evaluation) {
        const result = evaluateScore(
          game.timer,
          game.penaltySeconds,
          game.difficulty,
          gameMode,
          game.hasUsedPause,
          sudokuScores,
          game.hintCount,
          game.rescueCount,
          game.coachCount,
          user?.id
        );
        setEvaluation(result);

        if (user && gameMode === 'ranked' && !game.hasUsedPause) {
          saveSudokuScore({
            userId: user.id,
            userName: user.name,
            timeInSeconds: game.timer,
            difficulty: game.difficulty,
            date: Date.now(),
            errorCount: game.errorCount,
            hintCount: game.hintCount,
            rescueCount: game.rescueCount
          }).catch((e: any) => console.warn(e));
        }
      }
    } else {
      if (evaluation !== null) {
        setEvaluation(null);
      }
    }
  }, [
    game.status,
    game.timer,
    game.penaltySeconds,
    game.difficulty,
    game.errorCount,
    game.hintCount,
    game.rescueCount,
    game.coachCount,
    gameMode,
    game.hasUsedPause,
    sudokuScores,
    user,
    saveSudokuScore,
    evaluation
  ]);

  const handleRetroactiveSave = () => {
    if (
      user &&
      gameMode === 'practice' &&
      !game.hasUsedPause &&
      game.coachCount === 0 &&
      game.errorCount === 0 &&
      game.hintCount === 0 &&
      game.rescueCount === 0
    ) {
      saveSudokuScore({
        userId: user.id,
        userName: user.name,
        timeInSeconds: game.timer,
        difficulty: game.difficulty,
        date: Date.now(),
        errorCount: game.errorCount,
        hintCount: game.hintCount,
        rescueCount: game.rescueCount
      }).catch((e: any) => console.warn(e));
    }
  };

  const handleStartGame = () => {
    const existingForDiff = game.savedGamesByDifficulty[lobbyDifficulty];
    if (existingForDiff) {
      const diffName = getDifficultyLabel(lobbyDifficulty);
      const timeStr = formatTime(existingForDiff.timer);
      const confirmOverwrite = window.confirm(
        `Für "${diffName}" ist noch ein angefangenes Spiel gespeichert (Zeit: ${timeStr}).\n\nMöchtest du es wirklich verwerfen und ein neues "${diffName}"-Spiel starten?`
      );
      if (!confirmOverwrite) return;
    }

    setShowPracticeTime(false);
    setEvaluation(null);
    setCoachStep(null);
    setCoachEliminations({});
    setPendingCoachRefresh(false);
    game.startGame(lobbyDifficulty, gameMode);
    setView('playing');
  };

  const handleResumeSavedGame = (targetDiff: SudokuDifficulty) => {
    const restored = game.resumeSavedGame(targetDiff);
    if (restored) {
      setGameMode(restored.gameMode || 'ranked');
      setLobbyDifficulty(restored.difficulty);
      setEvaluation(null);
      setCoachStep(null);
      setCoachEliminations({});
      setPendingCoachRefresh(false);
      setView('playing');
    }
  };

  const handleDiscardSavedGame = (targetDiff: SudokuDifficulty) => {
    const diffName = getDifficultyLabel(targetDiff);
    if (window.confirm(`Gespeichertes "${diffName}"-Spiel wirklich endgültig löschen?`)) {
      setCoachStep(null);
      setCoachEliminations({});
      setPendingCoachRefresh(false);
      game.clearSavedGame(targetDiff);
      if (view === 'playing') {
        setView('lobby');
      }
    }
  };

  const handleSaveAndReturnToLobby = () => {
    setCoachStep(null);
    setPendingCoachRefresh(false);
    game.pauseGame();
    setLobbyDifficulty(game.difficulty);
    setView('lobby');
  };

  const handleSaveTitle = async () => {
    if (tempTitle.trim()) {
      const newTitle = tempTitle.trim();
      setSessionTitle(newTitle);
      setIsEditingTitle(false);
      
      try {
        await setDoc(doc(db, 'settings', 'arcade'), { sudokuTitle: newTitle }, { merge: true });
      } catch (e) {
        console.error("Fehler beim Speichern des Turniertitels in Firebase:", e);
      }
    } else {
      setIsEditingTitle(false);
    }
  };

  const handleRescue = () => {
    if (game.status !== 'playing') return;
    
    // Prüfen, ob überhaupt Fehler vorliegen
    const wrongCellsCount = game.board.filter(c => !c.isFixed && c.value !== null && c.value !== c.solution).length;
    
    if (wrongCellsCount === 0) {
      window.alert('Keine Fehler gefunden! Alle bisher gesetzten Zahlen sind korrekt.');
      return;
    }

    const confirmMsg = `Du hast ${wrongCellsCount} fehlerhafte Zahl(en) gesetzt. Soll ich sie mit dem Rettungsring vom Brett wischen?\n\n(Kosten: 🛟 ${wrongCellsCount}x Rettung / +${wrongCellsCount * 180}s Strafe & Wertung "Mit Hilfe")`;
    if (window.confirm(confirmMsg)) {
      game.rescueGame();
    }
  };

  useEffect(() => {
    if (game.status !== 'playing') {
      if (coachStep) setCoachStep(null);
      if (pendingCoachRefresh) setPendingCoachRefresh(false);
      return;
    }
    if (pendingCoachRefresh) {
      setPendingCoachRefresh(false);
      const next = findNextLearningStep(game.board, coachEliminations);
      setCoachStep(next);
      setShowCoachDetails(false);
      if (next && next.kind !== 'ELIMINATE' && next.kind !== 'SNYDER' && next.targetIndex >= 0) {
        game.handleSelectCell(next.targetIndex);
      } else {
        game.handleSelectCell(null);
      }
      return;
    }
    if (coachStep && coachStep.targetIndex >= 0) {
      const targetCell = game.board[coachStep.targetIndex];
      if ((coachStep.kind === 'PLACE' || coachStep.kind === 'FALLBACK') && targetCell?.value !== null) {
        setCoachStep(null);
      } else if (coachStep.kind === 'ERROR' && (targetCell?.value === null || targetCell?.value === targetCell?.solution)) {
        setCoachStep(null);
      }
    }
  }, [game.status, game.board, coachStep, coachEliminations, pendingCoachRefresh, game]);

  const handleAskCoach = () => {
    if (game.status !== 'playing') return;

    if (gameMode !== 'practice') {
      const confirmSwitch = window.confirm(
        'Möchtest du für den Lern-Coach in den Übungs-Modus wechseln?\n\nDiese Partie zählt danach nicht mehr für die Hall of Fame (und falsche Zahlen werden sofort markiert).'
      );
      if (!confirmSwitch) return;
      setGameMode('practice');
      game.switchToPracticeMode();
    }

    if (coachStep) {
      setCoachStep(null);
      setShowCoachDetails(false);
      return;
    }
    const step = findNextLearningStep(game.board, coachEliminations);
    setCoachStep(step);
    setShowCoachDetails(false);
    if (step) {
      game.markCoachUsed();
    }
    if (step && step.kind !== 'ELIMINATE' && step.kind !== 'SNYDER' && step.targetIndex >= 0) {
      game.handleSelectCell(step.targetIndex);
    } else {
      game.handleSelectCell(null);
    }
  };

  const handleApplyCoachStep = () => {
    if (!coachStep || game.status !== 'playing') return;

    if ((coachStep.kind === 'PLACE' || coachStep.kind === 'FALLBACK') && coachStep.targetDigit !== undefined) {
      game.applyCoachValue(coachStep.targetIndex, coachStep.targetDigit);
      setCoachStep(null);
      return;
    }

    if (coachStep.kind === 'SNYDER' && coachStep.snyderPair) {
      game.applyCoachSnyderPair(coachStep.snyderPair.cellIndices, coachStep.snyderPair.digit);
      setPendingCoachRefresh(true);
      return;
    }

    if (coachStep.kind === 'ELIMINATE' && coachStep.eliminations && coachStep.eliminations.length > 0) {
      const nextElims: Record<number, number[]> = { ...coachEliminations };
      for (const elim of coachStep.eliminations) {
        const prev = nextElims[elim.cellIndex] || [];
        nextElims[elim.cellIndex] = Array.from(new Set([...prev, ...elim.digits]));
      }
      setCoachEliminations(nextElims);
      game.applyCoachEliminations(coachStep.eliminations, coachStep.sourcePreviews || [], coachStep.snyderDigit);
      setPendingCoachRefresh(true);
      return;
    }

    if (coachStep.kind === 'ERROR') {
      handleRescue();
    }
  };

  if (showMaxBlock) {
    return <MaxBlockView onClose={() => setShowMaxBlock(false)} />;
  }

  const filteredScores = sudokuScores.filter((s: any) => s.difficulty === lobbyDifficulty);
  const savedInfoForSelectedDiff = game.savedGamesByDifficulty[lobbyDifficulty] || null;
  const savedFilledCount = savedInfoForSelectedDiff
    ? savedInfoForSelectedDiff.board.filter(c => c.value !== null).length
    : 0;

  return (
    <div className="fixed inset-0 h-[100dvh] z-[9999] flex flex-col bg-slate-100 overflow-hidden isolate">
      {view === 'lobby' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* iPadOS 26 Fenster-Ampel-Zone (nur ab sm:/Tablet sichtbar, auf dem iPhone 0px!) */}
          <div className="hidden sm:block sm:h-9 shrink-0 bg-slate-100" />

          {/* Header - Auf dem iPhone ganz oben, auf dem iPad sauber unterhalb der 36px-Milchglas-Ampelzone */}
          <div className="bg-slate-900 text-white px-3 sm:px-4 py-2.5 pt-[max(env(safe-area-inset-top),0.5rem)] sm:pt-2.5 shadow-md shrink-0 z-20">
            <div className="w-full max-w-md mx-auto flex items-center justify-between gap-2">
              <button 
                onClick={onClose} 
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors shadow-sm shrink-0"
              >
                ◀ Zurück
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-sm sm:text-base font-bold tracking-wide truncate">☕ {sessionTitle}</h1>
                {isAdmin && !isEditingTitle && (
                  <button 
                    onClick={() => { setTempTitle(sessionTitle); setIsEditingTitle(true); }}
                    className="text-[10px] bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-slate-300 transition-colors shadow-sm shrink-0"
                  >
                    ✏️ Edit
                  </button>
                )}
              </div>
            </div>
          </div>

          {isAdmin && isEditingTitle && (
            <div className="bg-blue-900 text-white p-2 px-3 sm:px-4 shadow-inner text-xs shrink-0">
              <div className="w-full max-w-md mx-auto flex items-center gap-2">
                <input 
                  type="text" 
                  value={tempTitle} 
                  onChange={(e) => setTempTitle(e.target.value)}
                  className="flex-1 px-2 py-1 rounded text-slate-900 font-medium bg-white"
                  placeholder="Turniertitel..."
                />
                <button onClick={handleSaveTitle} className="bg-emerald-600 hover:bg-emerald-500 px-3 py-1 rounded font-bold">OK</button>
                <button onClick={() => setIsEditingTitle(false)} className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded font-medium">Abbruch</button>
              </div>
            </div>
          )}

          {/* Scrollbarer Main-Bereich startet erst UNTERHALB der Kopfzeile */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="p-3 sm:p-4 w-full max-w-md mx-auto flex flex-col">
              
              {/* Game Tabs */}
              <div className="flex gap-2 mb-3">
                <button className="flex-1 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-sm cursor-default">
                  📝 Sudoku
                </button>
                <button 
                  onClick={() => setShowMaxBlock(true)}
                  className="flex-1 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-bold rounded-xl transition-colors active:scale-95"
                >
                  🧱 MaxBlock
                </button>
              </div>

              {/* Config Box */}
              <div className="bg-white p-3 sm:p-4 rounded-2xl shadow-sm mb-3 border border-slate-200">
                <h2 className="text-base font-bold text-slate-800 mb-3 text-center">Sudoku wählen</h2>
                
                <div className="flex bg-slate-100 p-1 rounded-xl mb-3">
                  <button
                    onClick={() => setGameMode('ranked')}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                      gameMode === 'ranked' ? 'bg-white text-blue-700 shadow-sm border border-slate-200/50' : 'text-slate-500'
                    }`}
                  >
                    🏆 Rangliste
                  </button>
                  <button
                    onClick={() => setGameMode('practice')}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                      gameMode === 'practice' ? 'bg-white text-emerald-700 shadow-sm border border-slate-200/50' : 'text-slate-500'
                    }`}
                  >
                    🧘 Üben
                  </button>
                </div>

                {gameMode === 'practice' && (
                  <div className="mb-3 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 leading-snug">
                    <span className="font-bold">🎓 Lern-Coach aktiv:</span> Erklärt dir im Spiel Schritt für Schritt 7 Lösungsstrategien (bis hin zu X-Wing &amp; Hidden Pair) – ohne Wertungsdruck.
                  </div>
                )}

                <div className="flex bg-slate-100 p-1 rounded-xl mb-3 gap-1">
                  {([
                    { id: 'easy', label: 'Leicht' },
                    { id: 'medium', label: 'Mittel' },
                    { id: 'hard', label: 'Schwer' },
                    { id: 'expert', label: 'Experte' }
                  ] as { id: SudokuDifficulty; label: string }[]).map(diff => {
                    const hasSavedSlot = Boolean(game.savedGamesByDifficulty[diff.id]);
                    return (
                      <button
                        key={diff.id}
                        onClick={() => setLobbyDifficulty(diff.id)}
                        className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1 ${
                          lobbyDifficulty === diff.id
                            ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50'
                            : 'text-slate-500'
                        }`}
                      >
                        <span>{diff.label}</span>
                        {hasSavedSlot && <span className="text-[10px]" title="Gespeichertes Spiel vorhanden">💾</span>}
                      </button>
                    );
                  })}
                </div>

                {/* Gespeichertes Spiel für die aktuell gewählte Stufe */}
                {savedInfoForSelectedDiff && (
                  <div className="bg-blue-50 p-3 rounded-xl mb-3 border border-blue-200 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-extrabold text-blue-800 flex items-center gap-1">
                        <span>💾</span> {getDifficultyLabel(savedInfoForSelectedDiff.difficulty)} fortsetzen
                      </span>
                      <span className="text-xs font-mono font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md">
                        ⏱️ {formatTime(savedInfoForSelectedDiff.timer)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 mb-2.5 flex items-center justify-between">
                      <span>
                        Modus: <strong>{savedInfoForSelectedDiff.gameMode === 'practice' ? '🧘 Üben' : '🏆 Rangliste'}</strong>
                      </span>
                      <span className="font-semibold text-slate-500">
                        {savedFilledCount}/81 Felder
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleResumeSavedGame(lobbyDifficulty)}
                        className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl shadow-sm transition-colors active:scale-95"
                      >
                        ▶ Weiterspielen
                      </button>
                      <button
                        onClick={() => handleDiscardSavedGame(lobbyDifficulty)}
                        className="px-3 py-2.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold text-xs rounded-xl transition-colors active:scale-95"
                        title="Gespeichertes Spiel dieser Stufe löschen"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                )}

                <button 
                  onClick={handleStartGame}
                  className={`w-full py-3 font-black text-base rounded-xl shadow-sm transition-colors active:scale-95 ${
                    savedInfoForSelectedDiff
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm py-2.5'
                      : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                  }`}
                >
                  {savedInfoForSelectedDiff
                    ? `🔄 Neues "${getDifficultyLabel(lobbyDifficulty)}"-Spiel starten`
                    : `▶ Starten ${gameMode === 'practice' ? '(Entspannt)' : ''}`}
                </button>
              </div>

              <SudokuLeaderboard 
                scores={filteredScores}
                currentUserId={user?.id}
                difficulty={lobbyDifficulty}
                onDifficultyChange={setLobbyDifficulty}
                isAdmin={isAdmin}
                onResetSeason={resetSudokuSeason}
                onDeleteScore={deleteSudokuScore}
              />

              {user?.id && (
                <div className="w-full max-w-md mx-auto mt-4 mb-4 bg-white border border-slate-200 rounded-2xl p-3 shadow-xs">
                  <div className="text-xs font-bold text-slate-700 mb-2 flex items-center justify-between">
                    <span>🔔 Rang-Alarm auf Startseite</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                    {(
                      [
                        { id: 'off', label: 'Aus' },
                        { id: 'podium', label: 'Podium (1–3)' },
                        { id: 'top10', label: 'Top 10' },
                      ] as { id: ArcadeRankAlarmMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleChangeRankAlarmMode(opt.id)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all ${
                          rankAlarmMode === opt.id
                            ? 'bg-white text-blue-700 shadow-xs'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[10px] text-slate-400 leading-snug">
                    {rankAlarmMode === 'off'
                      ? 'Ausgeschaltet – keine Spiel-Hinweise auf dem Startbildschirm.'
                      : rankAlarmMode === 'podium'
                      ? 'Zeigt auf der Startseite einen kurzen Hinweis, wenn dein Platz 1–3 überholt wird.'
                      : 'Zeigt auf der Startseite einen kurzen Hinweis, sobald dein Bestplatz in den Top 10 abrutscht.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Spielen-Ansicht */}
      {view === 'playing' && (
        <div className="flex-1 flex flex-col">
          {/* iPadOS 26 Fenster-Ampel-Zone (nur ab sm:/Tablet sichtbar, auf dem iPhone 0px!) */}
          <div className="hidden sm:block sm:h-9 shrink-0 bg-slate-100" />

          <div className="bg-slate-900 text-white p-3 pt-[max(env(safe-area-inset-top),0.5rem)] sm:pt-3 shadow-md">
            <div className="w-full max-w-md mx-auto flex items-center justify-between">
              <button 
                onClick={handleSaveAndReturnToLobby} 
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors shadow-sm"
                title="Spielstand wird automatisch gespeichert"
              >
                💾 Zurück
              </button>
              
              <div className="flex flex-col items-center">
                {gameMode === 'ranked' ? (
                  <>
                    <div className="font-mono text-xl font-bold tracking-wider text-emerald-400">
                      {formatTime(game.timer)}
                    </div>
                    {game.penaltySeconds > 0 && (
                      <div className="text-[10px] font-mono text-red-400 font-semibold flex gap-2">
                        {game.errorCount > 0 && <span>❌ {game.errorCount} (+{game.errorCount * 60}s)</span>}
                        {game.rescueCount > 0 && <span>🛟 {game.rescueCount} (+{game.rescueCount * 180}s)</span>}
                        {game.hintCount > 0 && <span>💡 {game.hintCount} (+{game.hintCount * 600}s)</span>}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center">
                    {showPracticeTime ? (
                      <div 
                        onClick={() => setShowPracticeTime(false)}
                        className="font-mono text-lg font-bold tracking-wider text-emerald-300 cursor-pointer"
                      >
                        {formatTime(game.timer)} 👁️
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowPracticeTime(true)}
                        className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-lg font-medium"
                      >
                        ⏱️ Zeit
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => game.setIsDualKeypad(!game.isDualKeypad)}
                  title={
                    game.isDualKeypad
                      ? 'Aktuell: 2 Zahlenreihen (Direkt-Notizen) – Klicken für 1 Reihe'
                      : 'Aktuell: 1 Zahlenreihe – Klicken für 2 Reihen (Direkt-Notizen)'
                  }
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors shadow-sm flex items-center gap-1 ${
                    game.isDualKeypad
                      ? 'bg-blue-600 hover:bg-blue-500 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  }`}
                >
                  <span>✏️</span>
                  <span className="hidden sm:inline">{game.isDualKeypad ? '2 Reihen' : '1 Reihe'}</span>
                  <span className="sm:hidden">{game.isDualKeypad ? '2×' : '1×'}</span>
                </button>

                <button 
                  onClick={() => game.status === 'paused' ? game.resumeGame() : game.pauseGame()}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors shadow-sm flex items-center gap-1"
                >
                  {game.status === 'paused' ? '▶️ Weiter' : '⏸️ Pause'}
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 relative flex flex-col p-2 justify-center bg-slate-50 overflow-y-auto">
            {game.status === 'won' && evaluation && (
              <SudokuWinScreen 
                timer={game.timer}
                penaltySeconds={game.penaltySeconds}
                errorCount={game.errorCount}
                hintCount={game.hintCount}
                rescueCount={game.rescueCount}
                coachCount={game.coachCount}
                hasUsedPause={game.hasUsedPause}
                evaluation={evaluation}
                onClose={() => setView('lobby')}
                onRetroactiveSave={handleRetroactiveSave}
              />
            )}

            {game.status === 'paused' && (
              <div className="absolute inset-0 z-20 bg-slate-900 flex flex-col items-center justify-center p-6 text-white text-center animate-in fade-in duration-200 overflow-y-auto">
                <div className="text-4xl sm:text-5xl mb-3">⏸️</div>
                <h2 className="text-xl sm:text-2xl font-black mb-1.5 tracking-wide">Spiel pausiert & gespeichert</h2>
                <p className="text-xs text-slate-300 mb-5 max-w-xs leading-relaxed">
                  Dein Spielstand ({getDifficultyLabel(game.difficulty)}) inkl. aller Bleistift-Notizen ist fest auf diesem Gerät gesichert. Du kannst zwischendurch sogar eine andere Stufe spielen!
                </p>

                {/* Eingabe-Modus Umschalter (1 Reihe vs. 2 Reihen Direkt-Notizen) */}
                <div className="w-full max-w-xs bg-slate-800/90 border border-slate-700 rounded-2xl p-3 mb-5 text-left">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
                    ⚙️ Eingabe-Modus
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-900/80 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => game.setIsDualKeypad(false)}
                      className={`py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                        !game.isDualKeypad
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      1 Reihe (Standard)
                    </button>
                    <button
                      type="button"
                      onClick={() => game.setIsDualKeypad(true)}
                      className={`py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                        game.isDualKeypad
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      2 Reihen (Notizen)
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400 leading-snug">
                    {game.isDualKeypad
                      ? 'Oben echte Zahlen / Gelb-Suche, unten Direkt-Notizen ohne Umschalten. Nach einer Notiz schaltet oben automatisch sicher auf Gelb-Suche.'
                      : 'Klassisch mit einer Ziffernreihe und Umschalt-Taste für ✏️ Notizen.'}
                  </p>
                </div>

                <div className="flex flex-col gap-3 w-full max-w-xs">
                  <button 
                    onClick={game.resumeGame}
                    className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-xl shadow-lg text-base active:scale-95 transition-transform"
                  >
                    ▶ Weiter spielen
                  </button>
                  <button 
                    onClick={handleSaveAndReturnToLobby}
                    className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl border border-slate-700 text-sm active:scale-95 transition-transform"
                  >
                    💾 Speichern & zur Lobby
                  </button>
                  <button 
                    onClick={() => handleDiscardSavedGame(game.difficulty)}
                    className="w-full py-2.5 bg-transparent hover:bg-rose-950/50 text-rose-400 font-semibold rounded-xl text-xs active:scale-95 transition-colors mt-2"
                  >
                    🗑️ Spiel endgültig abbrechen
                  </button>
                </div>
              </div>
            )}

            <div className={game.status === 'paused' ? 'invisible pointer-events-none' : ''}>
              <SudokuBoard 
                board={game.board}
                selectedCell={game.selectedCell}
                activeHighlightNumber={game.activeHighlightNumber}
                onSelectCell={game.handleSelectCell}
                disabled={game.status !== 'playing'}
                activeRowMemos={game.activeRowMemos}
                activeColMemos={game.activeColMemos}
                missingInRows={game.missingInRows}
                missingInCols={game.missingInCols}
                onToggleRowMemo={game.toggleRowMemo}
                onToggleColMemo={game.toggleColMemo}
                isNotesMode={game.isNotesMode}
                isDualKeypad={game.isDualKeypad}
                isCellArmedForValue={game.isCellArmedForValue}
                coachTargetIndex={
                  gameMode === 'practice' &&
                  coachStep &&
                  coachStep.kind !== 'ELIMINATE' &&
                  coachStep.kind !== 'SNYDER' &&
                  coachStep.targetIndex >= 0
                    ? coachStep.targetIndex
                    : null
                }
                coachHighlightIndices={gameMode === 'practice' && coachStep ? coachStep.highlightIndices : []}
                coachSourcePreviews={gameMode === 'practice' && coachStep?.sourcePreviews ? coachStep.sourcePreviews : []}
                coachBlockerIndices={gameMode === 'practice' && coachStep?.blockerIndices ? coachStep.blockerIndices : []}
                coachRayIndices={gameMode === 'practice' && coachStep?.rayIndices ? coachStep.rayIndices : []}
                coachEliminations={gameMode === 'practice' && coachStep?.eliminations ? coachStep.eliminations : []}
              />

              {gameMode === 'practice' && coachStep && (
                <div className={`w-full max-w-md mx-auto mt-3 rounded-2xl border p-3 shadow-sm ${
                  coachStep.kind === 'ERROR'
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                }`}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        coachStep.kind === 'ERROR'
                          ? 'bg-red-200 text-red-900'
                          : 'bg-emerald-200 text-emerald-900'
                      }`}>
                        🎓 {coachStep.strategyName}
                      </span>
                      <span className="text-xs font-bold">{coachStep.title}</span>
                    </div>
                    <button
                      onClick={() => setCoachStep(null)}
                      className="text-xs font-bold opacity-60 hover:opacity-100 px-1"
                      aria-label="Lern-Coach schließen"
                    >
                      ✕
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed opacity-90 mb-2">{coachStep.explanation}</p>

                  {coachStep.kind === 'PLACE' && (
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-700 mb-2">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-200 border border-emerald-600 inline-block" />
                        Zielzelle
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-200 border border-amber-500 inline-block" />
                        Sperrende Zahlen &amp; Linien
                      </span>
                    </div>
                  )}

                  {coachStep.kind === 'SNYDER' && (
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-700 mb-2">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-300 border border-amber-500 inline-block" />
                        Snyder-Paar (wird blau notiert)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-100 border border-amber-400 inline-block" />
                        Sperrende Zahlen &amp; Linien
                      </span>
                    </div>
                  )}

                  {coachStep.kind === 'ELIMINATE' && (
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-700 mb-2">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-300 border border-amber-500 inline-block" />
                        Muster / Ursache
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-rose-100 border border-rose-400 inline-block" />
                        Wird gestrichen (rot)
                      </span>
                    </div>
                  )}

                  <div className="mb-2.5">
                    <button
                      type="button"
                      onClick={() => setShowCoachDetails((prev) => !prev)}
                      className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 underline underline-offset-2 flex items-center gap-1"
                    >
                      <span>ℹ️ Was ist das &amp; warum machen wir das jetzt?</span>
                      <span>{showCoachDetails ? '▴' : '▾'}</span>
                    </button>
                    {showCoachDetails && (
                      <div className="mt-1.5 rounded-xl bg-white/80 border border-emerald-200/80 p-2.5 text-[11px] leading-relaxed text-slate-700 space-y-1.5">
                        <p>
                          <span className="font-bold text-slate-900">Strategie:</span> {coachStep.strategySummary}
                        </p>
                        <p>
                          <span className="font-bold text-slate-900">Warum jetzt?</span> {coachStep.whyNow}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {(coachStep.kind === 'PLACE' || coachStep.kind === 'FALLBACK') && coachStep.targetDigit !== undefined && (
                      <button
                        onClick={handleApplyCoachStep}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
                      >
                        ✓ Zahl {coachStep.targetDigit} eintragen
                      </button>
                    )}
                    {coachStep.kind === 'SNYDER' && (
                      <button
                        onClick={handleApplyCoachStep}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors"
                      >
                        🔵 Snyder-Paar eintragen &amp; weiter
                      </button>
                    )}
                  {coachStep.kind === 'ELIMINATE' && (
                      <button
                        onClick={handleApplyCoachStep}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
                      >
                        ✏️ Notizen aktualisieren &amp; weiter
                      </button>
                    )}
                    {coachStep.kind === 'ERROR' && (
                      <button
                        onClick={handleApplyCoachStep}
                        className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-sm transition-colors"
                      >
                        🛟 Fehler retten
                      </button>
                    )}
                  </div>
                </div>
              )}

              <SudokuControls 
                isNotesMode={game.isNotesMode}
                onToggleNotes={() => game.setIsNotesMode(!game.isNotesMode)}
                onNumberInput={game.setNumber}
                onNoteInput={game.toggleNote}
                onClearCell={game.clearCell}
                onHint={game.useHint}
                onRescue={handleRescue}
                completedNumbers={game.completedNumbers}
                activeHighlightNumber={game.activeHighlightNumber}
                onToggleHighlight={game.toggleHighlightNumber}
                hasSelectedCell={game.selectedCell !== null}
                selectedCellHasValue={game.selectedCell !== null && game.board[game.selectedCell]?.value !== null}
                isDualKeypad={game.isDualKeypad}
                isCellArmedForValue={game.isCellArmedForValue}
                disabled={game.status !== 'playing'}
                isPracticeMode={gameMode === 'practice'}
                isCoachActive={Boolean(coachStep)}
                onAskCoach={handleAskCoach}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
// --- END OF FILE ---
