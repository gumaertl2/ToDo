// src/features/MaxBlock/components/MaxBlockView.tsx
// [2026-12-25] - UX-FEATURE: Konfigurierbare Touch-Steuerung (⚙️ Steuerung in Lobby & Pause-Menü: Seiten tauschen, 2x/3x/Aus Tippen, Nach unten wischen: Sofort ablegen vs. Nur beschleunigen, localStorage-persistiert).
// [2026-10-25] - UX-FIX (iPadOS 26 vs. iPhone): 36px Top-Spacer ('hidden sm:block sm:h-9') ausschließlich ab Tablet-Größe (sm:) über die Kopfzeile gesetzt. Auf dem iPad rutscht die Kopfzeile damit komplett unter den 36px-Milchglas-Streifen der 🔴🟡🟢-Fensterampel (100% scharf), während auf dem iPhone (<640px) kein einziger Pixel für das Spielfeld verloren geht.
// [2026-10-25] - UX-FIX (iPadOS 26): Schwarze Lobby-Kopfzeile als statischen Block (shrink-0) vor den Scroll-Container (overflow-y-auto) gezogen.
// [2026-10-24] - UX-FEATURE: Pause-Button (⏸️/▶️ inkl. Pause-Overlay ohne Ausschluss von der Hall of Fame) für Rangliste & Üben sowie explizite Speicher-Auswahl ('In die Hall of Fame' vs. 'Nur lokal speichern') am Spielende integriert.
// [2026-10-24] - BUGFIX: Persönlichen Rekord ('localBest') automatisch mit den eigenen Hall-of-Fame-Scores ('maxBlockScores') synchronisiert, damit Rekorde geräteübergreifend (Mac <-> iPhone) stimmen.
// [2026-10-24] - UX-IMPROVEMENT: Kopfzeile in Lobby und Spielansicht (Score | Level | Next) auf Spielbreite (max-w-md mx-auto) zentriert und '◀ Zurück' konsistent auf die linke Seite über dem Spiel positioniert.
// [2026-10-23] - UX-FEATURE: Alert für unregistrierte Nutzer (Gäste) beim Versuch, den Score zu speichern, hinzugefügt.
// [2026-10-23] - BUGFIX: Gast-Abstürze behoben. Firebase onSnapshot und fetch-Calls fangen nun Permission-Errors (fehlender Login) sanft ab, ohne die React-Komponente zu crashen.
// [2026-10-23] - FEATURE: MaxBlock-Schwierigkeitsgrade an Sudoku angeglichen (Leicht, Mittel, Schwer, Experte) inkl. individuellem Start-Level-Stepper für Experten.
// [2026-10-23] - REFACTOR: Lobby 100% identisch zu Sudoku gemacht (extrem platzsparend, Navbar Sync, Leaderboard Design).
// [2026-10-23] - BUGFIX: Viewport-Höhe auf h-[100dvh] optimiert.
import React, { useState, useEffect, useMemo } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../../services/firebase';
import { useMaxBlockGame } from '../hooks/useMaxBlockGame';
import { MaxBlockBoard } from './MaxBlockBoard';
import {
  MaxBlockControls,
  loadMaxBlockControlSettings,
  saveMaxBlockControlSettings,
} from './MaxBlockControls';
import type { MaxBlockControlSettings, TapHardDropMode } from './MaxBlockControls';
import { MaxBlockLeaderboard } from './MaxBlockLeaderboard';
import { BLOCKS } from '../utils/blocks';
import type { BlockType } from '../utils/blocks';
import { useClubStore } from '../../../store/useClubStore';
import { evaluateMaxBlockScore } from '../utils/maxBlockScoreEvaluator';
import {
  acknowledgeArcadeRankSnapshot,
  loadArcadeRankAlarmMode,
  saveArcadeRankAlarmMode,
} from '../../../core/utils/arcadeRankAlarm';
import type { ArcadeRankAlarmMode } from '../../../core/utils/arcadeRankAlarm';

interface MaxBlockViewProps {
  onClose: () => void;
}

const LOCAL_PB_KEY = 'maxBlock_local_pb';
const LOCAL_DIFF_KEY = 'maxBlock_difficulty';
const LOCAL_EXPERT_KEY = 'maxBlock_expert_level';

export const MaxBlockView: React.FC<MaxBlockViewProps> = ({ onClose }) => {
  const [view, setView] = useState<'lobby' | 'playing'>('lobby');
  const [gameMode, setGameMode] = useState<'ranked' | 'practice'>('ranked');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'expert'>('medium');
  const [expertLevel, setExpertLevel] = useState<number>(15);
  const [hasSaved, setHasSaved] = useState(false);
  const [localBest, setLocalBest] = useState<number>(0);
  const [sessionTitle, setSessionTitle] = useState<string>('Pausen-Spiele: Erste Runde');
  const [controlSettings, setControlSettings] = useState<MaxBlockControlSettings>(() =>
    loadMaxBlockControlSettings()
  );
  const [showControlSettings, setShowControlSettings] = useState<boolean>(false);

  const updateControlSettings = (patch: Partial<MaxBlockControlSettings>) => {
    setControlSettings((prev) => {
      const next = { ...prev, ...patch };
      saveMaxBlockControlSettings(next);
      return next;
    });
  };
  
  const game = useMaxBlockGame();
  
  const user = useClubStore(state => state.user);
  const sudokuScores = useClubStore(state => state.sudokuScores || []);
  const maxBlockScores = useClubStore(state => state.maxBlockScores || []);
  const arcadeScoresLoaded = useClubStore(state => Boolean(state.arcadeScoresLoaded));
  const saveMaxBlockScore = useClubStore(state => state.saveMaxBlockScore);
  const deleteMaxBlockScore = useClubStore(state => state.deleteMaxBlockScore);
  const fetchMaxBlockScores = useClubStore(state => state.fetchMaxBlockScores);

  const [rankAlarmMode, setRankAlarmMode] = useState<ArcadeRankAlarmMode>(() =>
    loadArcadeRankAlarmMode(user?.id)
  );

  useEffect(() => {
    setRankAlarmMode(loadArcadeRankAlarmMode(user?.id));
  }, [user?.id]);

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

  useEffect(() => {
    try {
      const savedPb = localStorage.getItem(LOCAL_PB_KEY);
      if (savedPb) setLocalBest(parseInt(savedPb, 10) || 0);

      const savedDiff = localStorage.getItem(LOCAL_DIFF_KEY);
      if (savedDiff && ['easy', 'medium', 'hard', 'expert'].includes(savedDiff)) {
        setDifficulty(savedDiff as any);
      }

      const savedExpert = localStorage.getItem(LOCAL_EXPERT_KEY);
      if (savedExpert) setExpertLevel(parseInt(savedExpert, 10) || 15);
    } catch (e) {
      console.error("Fehler beim Laden der MaxBlock Settings:", e);
    }
  }, []);

  // Synchronisiere den lokalen Rekord mit den eigenen Einträgen aus der Hall of Fame (Geräte-Sync Mac <-> iPhone)
  useEffect(() => {
    if (!user || !maxBlockScores || maxBlockScores.length === 0) return;
    const cloudBest = maxBlockScores
      .filter(s => s.userId === user.id)
      .reduce((max, s) => Math.max(max, s.score || 0), 0);

    if (cloudBest > localBest) {
      setLocalBest(cloudBest);
      try {
        localStorage.setItem(LOCAL_PB_KEY, cloudBest.toString());
      } catch (e) {}
    }
  }, [user, maxBlockScores, localBest]);

  useEffect(() => {
    if (fetchMaxBlockScores) {
      fetchMaxBlockScores().catch((e: any) => console.warn("Score Fetch Info:", e.message));
    }
  }, [fetchMaxBlockScores]);

  useEffect(() => {
    try {
      const unsub = onSnapshot(doc(db, 'settings', 'arcade'), (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.sudokuTitle) setSessionTitle(data.sudokuTitle);
        }
      }, (error) => {
        console.warn("Lobby Sync Info (Gast-Modus):", error.message);
      });
      return () => unsub();
    } catch (e) {
      console.warn(e);
    }
  }, []);

  // Tastatur-Shortcut (P oder Escape) zum Pausieren / Fortsetzen auf Desktop
  useEffect(() => {
    if (view !== 'playing') return;
    const handleKeyPause = (e: KeyboardEvent) => {
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (game.status === 'playing') {
          e.preventDefault();
          game.pauseGame();
        } else if (game.status === 'paused') {
          e.preventDefault();
          game.resumeGame();
        }
      }
    };
    window.addEventListener('keydown', handleKeyPause);
    return () => window.removeEventListener('keydown', handleKeyPause);
  }, [view, game.status, game.pauseGame, game.resumeGame]);

  const saveScoreLocally = (scoreToSave: number) => {
    if (scoreToSave <= 0) return;
    setLocalBest(prev => {
      const nextBest = Math.max(prev, scoreToSave);
      try {
        localStorage.setItem(LOCAL_PB_KEY, nextBest.toString());
      } catch (e) {}
      return nextBest;
    });
  };

  useEffect(() => {
    if (game.status === 'gameover' && game.score > 0 && gameMode === 'ranked') {
      saveScoreLocally(game.score);
    }
  }, [game.status, game.score, gameMode]);

  const handleDifficultyChange = (diff: 'easy' | 'medium' | 'hard' | 'expert') => {
    setDifficulty(diff);
    try {
      localStorage.setItem(LOCAL_DIFF_KEY, diff);
    } catch (e) {}
  };

  const handleExpertLevelChange = (delta: number) => {
    setExpertLevel(prev => {
      const next = Math.max(11, Math.min(50, prev + delta));
      try {
        localStorage.setItem(LOCAL_EXPERT_KEY, next.toString());
      } catch (e) {}
      return next;
    });
  };

  const handleStartGame = () => {
    setHasSaved(false);
    
    let levelToStart = 1;
    if (difficulty === 'medium') levelToStart = 5;
    if (difficulty === 'hard') levelToStart = 10;
    if (difficulty === 'expert') levelToStart = expertLevel;

    game.startGame(levelToStart);
    setView('playing');
  };

  const handleSaveScoreToHallOfFame = async () => {
    if (!user) {
      window.alert('Speichern in der Hall of Fame geht nur für angemeldete Vereinsmitglieder! Dein Rekord wurde aber lokal auf diesem Gerät gespeichert.');
      return;
    }

    if (game.score > 0 && !hasSaved && saveMaxBlockScore && gameMode === 'ranked') {
      saveScoreLocally(game.score);
      setHasSaved(true);
      try {
        await saveMaxBlockScore({
          userId: user.id,
          userName: user.name,
          score: game.score,
          lines: game.lines,
          level: game.level,
          date: Date.now()
        });
        setView('lobby');
      } catch (e: any) {
        console.warn("Speichern fehlgeschlagen (Gast-Modus):", e.message);
      }
    }
  };

  const handleSaveLocalOnly = () => {
    if (game.score > 0) {
      saveScoreLocally(game.score);
    }
    setView('lobby');
  };

  const evalResult = useMemo(() => {
    if (game.status === 'gameover') {
      return evaluateMaxBlockScore(game.score, game.level, game.lines, maxBlockScores, user?.id);
    }
    return null;
  }, [game.status, game.score, game.level, game.lines, maxBlockScores, user?.id]);

  const renderMiniBlock = (type: BlockType) => {
    const shape = BLOCKS[type].shape;
    const colorClass = BLOCKS[type].color.split(' ')[0]; 
    return (
      <div 
        className="grid gap-[1px]" 
        style={{ gridTemplateColumns: `repeat(${shape[0].length}, 1fr)`, gridTemplateRows: `repeat(${shape.length}, 1fr)` }}
      >
        {shape.map((row, y) => row.map((cell, x) => (
          <div key={`${y}-${x}`} className={`w-3 h-3 sm:w-4 sm:h-4 ${cell !== 0 ? colorClass : 'bg-transparent'}`} />
        )))}
      </div>
    );
  };

  const renderControlSettingsPanel = (dark: boolean) => {
    const boxCls = dark
      ? 'bg-slate-900 border-slate-700 text-slate-200'
      : 'bg-slate-50 border-slate-200 text-slate-700';
    const trackCls = dark ? 'bg-slate-800' : 'bg-slate-200/80';
    const activeBtnCls = dark
      ? 'bg-purple-600 text-white shadow-sm'
      : 'bg-white text-slate-900 shadow-sm border border-slate-200/60';
    const idleBtnCls = dark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800';
    const labelCls = dark ? 'text-slate-300' : 'text-slate-600';

    return (
      <div className={`rounded-xl border p-2.5 text-left space-y-2.5 ${boxCls}`}>
        <div>
          <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${labelCls}`}>
            1. Zonen (Drehen / Schieben)
          </div>
          <div className={`flex p-0.5 rounded-lg gap-1 ${trackCls}`}>
            <button
              type="button"
              onClick={() => updateControlSettings({ swapSides: false })}
              className={`flex-1 py-1.5 px-1.5 text-[11px] font-semibold rounded-md transition-all ${
                !controlSettings.swapSides ? activeBtnCls : idleBtnCls
              }`}
            >
              Links Drehen · Rechts Schieben
            </button>
            <button
              type="button"
              onClick={() => updateControlSettings({ swapSides: true })}
              className={`flex-1 py-1.5 px-1.5 text-[11px] font-semibold rounded-md transition-all ${
                controlSettings.swapSides ? activeBtnCls : idleBtnCls
              }`}
            >
              Links Schieben · Rechts Drehen
            </button>
          </div>
        </div>

        <div>
          <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${labelCls}`}>
            2. Sofort ablegen per Tippen
          </div>
          <div className={`flex p-0.5 rounded-lg gap-1 ${trackCls}`}>
            {(
              [
                { id: 'off', label: 'Aus' },
                { id: 'double', label: '2× Tippen' },
                { id: 'triple', label: '3× Tippen' },
              ] as { id: TapHardDropMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateControlSettings({ tapHardDrop: opt.id })}
                className={`flex-1 py-1.5 text-[11px] font-semibold rounded-md transition-all ${
                  controlSettings.tapHardDrop === opt.id ? activeBtnCls : idleBtnCls
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${labelCls}`}>
            3. Fallen beschleunigen (Runterziehen)
          </div>
          <div className={`flex p-0.5 rounded-lg gap-1 ${trackCls}`}>
            <button
              type="button"
              onClick={() => updateControlSettings({ swipeSoftDrop: true })}
              className={`flex-1 py-1.5 text-[11px] font-semibold rounded-md transition-all ${
                controlSettings.swipeSoftDrop ? activeBtnCls : idleBtnCls
              }`}
            >
              An
            </button>
            <button
              type="button"
              onClick={() => updateControlSettings({ swipeSoftDrop: false })}
              className={`flex-1 py-1.5 text-[11px] font-semibold rounded-md transition-all ${
                !controlSettings.swipeSoftDrop ? activeBtnCls : idleBtnCls
              }`}
            >
              Aus
            </button>
          </div>
        </div>
      </div>
    );
  };

  const rotateSideLabel = controlSettings.swapSides ? 'Rechts' : 'Links';
  const moveSideLabel = controlSettings.swapSides ? 'Links' : 'Rechts';
  const tapDropLabel =
    controlSettings.tapHardDrop === 'off'
      ? ''
      : controlSettings.tapHardDrop === 'triple'
        ? `, 3× Tippen ${moveSideLabel} (Sofort ablegen)`
        : `, 2× Tippen ${moveSideLabel} (Sofort ablegen)`;
  const swipeDownLabel = controlSettings.swipeSoftDrop ? 'Schieben / Beschleunigen' : 'Nur Schieben';

  return (
    <div className="fixed inset-0 h-[100dvh] z-[9999] flex flex-col bg-slate-100 overflow-hidden isolate">
      {view === 'lobby' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* iPadOS 26 Fenster-Ampel-Zone (nur ab sm:/Tablet sichtbar, auf dem iPhone 0px!) */}
          <div className="hidden sm:block sm:h-9 shrink-0 bg-slate-100" />

          {/* Header 100% identisch zu Sudoku - Auf dem iPhone ganz oben, auf dem iPad sauber unterhalb der 36px-Milchglas-Ampelzone */}
          <div className="bg-slate-900 text-white px-3 sm:px-4 py-2.5 pt-[max(env(safe-area-inset-top),0.5rem)] sm:pt-2.5 shadow-md shrink-0 z-20">
            <div className="w-full max-w-md mx-auto flex items-center justify-between gap-2">
              <button 
                onClick={onClose} 
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors shadow-sm shrink-0"
              >
                ◀ Zurück
              </button>
              <h1 className="text-sm sm:text-base font-bold tracking-wide truncate">☕ {sessionTitle}</h1>
            </div>
          </div>

          {/* Scrollbarer Main-Bereich startet erst UNTERHALB der Kopfzeile */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="p-3 sm:p-4 w-full max-w-md mx-auto flex flex-col">
              
              {/* Game Tabs identisch zu Sudoku */}
              <div className="flex gap-2 mb-3">
                <button 
                  onClick={onClose}
                  className="flex-1 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-bold rounded-xl transition-colors active:scale-95"
                >
                  📝 Sudoku
                </button>
                <button className="flex-1 py-2.5 bg-purple-600 text-white text-sm font-bold rounded-xl shadow-sm cursor-default">
                  🧱 MaxBlock
                </button>
              </div>

              {/* Config Box extrem komprimiert */}
              <div className="bg-white p-3 sm:p-4 rounded-2xl shadow-sm mb-3 border border-slate-200">
                <div className="relative flex items-center justify-center mb-3">
                  <h2 className="text-base font-bold text-slate-800 text-center">Neues Spiel</h2>
                  <button
                    type="button"
                    onClick={() => setShowControlSettings((prev) => !prev)}
                    className={`absolute right-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                      showControlSettings
                        ? 'bg-purple-600 text-white border-purple-700'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                    }`}
                  >
                    ⚙️ Steuerung
                  </button>
                </div>

                {showControlSettings && <div className="mb-3">{renderControlSettingsPanel(false)}</div>}
                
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

                {/* Sudoku-Style Schwierigkeits-Tabs */}
                <div className="flex bg-slate-100 p-1 rounded-xl mb-3 gap-1">
                  {[
                    { id: 'easy', label: 'Leicht' },
                    { id: 'medium', label: 'Mittel' },
                    { id: 'hard', label: 'Schwer' },
                    { id: 'expert', label: 'Experte' }
                  ].map(diff => (
                    <button
                      key={diff.id}
                      onClick={() => handleDifficultyChange(diff.id as any)}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                        difficulty === diff.id ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {diff.label}
                    </button>
                  ))}
                </div>

                {/* Dynamischer Stepper (nur sichtbar bei 'Experte') */}
                {difficulty === 'expert' && (
                  <div className="flex items-center justify-center gap-3 mb-3 bg-slate-50 p-2 rounded-xl border border-slate-100 animate-in fade-in zoom-in duration-200">
                    <button 
                      onClick={() => handleExpertLevelChange(-1)}
                      className="w-8 h-8 flex items-center justify-center bg-white border border-slate-200 text-slate-700 rounded shadow-sm hover:bg-slate-100 active:scale-95 font-bold"
                    >
                      -
                    </button>
                    <div className="text-sm font-bold text-slate-700 min-w-[70px] text-center">
                      Level {expertLevel}
                    </div>
                    <button 
                      onClick={() => handleExpertLevelChange(1)}
                      className="w-8 h-8 flex items-center justify-center bg-white border border-slate-200 text-slate-700 rounded shadow-sm hover:bg-slate-100 active:scale-95 font-bold"
                    >
                      +
                    </button>
                  </div>
                )}

                {localBest > 0 && (
                  <div className="text-center text-xs font-bold text-slate-500 mb-3">
                    Dein Rekord: <span className="text-blue-600">{localBest} Pkt</span>
                  </div>
                )}

                <button 
                  onClick={handleStartGame}
                  className={`w-full py-3 text-white font-black text-base rounded-xl shadow-sm transition-colors active:scale-95 ${
                    gameMode === 'practice' ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-blue-600 hover:bg-blue-500'
                  }`}
                >
                  ▶ Starten {gameMode === 'practice' ? '(Entspannt)' : ''}
                </button>
              </div>

              <MaxBlockLeaderboard currentUserId={user?.id} onDeleteScore={deleteMaxBlockScore} />

              {user?.id && (
                <div className="w-full mt-4 bg-white border border-slate-200 rounded-2xl p-3 shadow-xs">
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

              {/* Steuerung ultradezent als Footer-Text ohne Riesen-Box */}
              <div className="mt-4 text-[10px] text-slate-400 text-center leading-relaxed mb-6">
                <strong>Steuerung Touch:</strong> {rotateSideLabel} tippen (Drehen), {moveSideLabel} wischen ({swipeDownLabel}){tapDropLabel}.<br/>
                <strong>Desktop:</strong> Pfeiltasten/WASD (Bewegen/Drehen), Leertaste (Sofort ablegen), P (Pause).
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'playing' && (
        <div className="flex-1 h-[100dvh] flex flex-col text-white bg-slate-950">
          {/* iPadOS 26 Fenster-Ampel-Zone (nur ab sm:/Tablet sichtbar, auf dem iPhone 0px!) */}
          <div className="hidden sm:block sm:h-9 shrink-0 bg-slate-900" />

          <div className="bg-slate-900 pt-[max(env(safe-area-inset-top),0.5rem)] sm:pt-1.5 shadow-md z-10 border-b border-slate-800 px-3 sm:px-4">
            <div className="w-full max-w-md mx-auto">
              <div className="pb-1.5 flex justify-between items-center">
                <button 
                  onClick={() => {
                    if (window.confirm('Spiel wirklich abbrechen? Dein Fortschritt geht verloren.')) {
                      setView('lobby');
                    }
                  }}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg flex items-center gap-1 text-xs font-semibold transition-colors"
                >
                  ◀ Abbrechen
                </button>

                {gameMode === 'practice' && (
                  <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest bg-emerald-900/30 px-2 py-0.5 rounded">Übungsmodus</span>
                )}

                <button
                  onClick={() => game.status === 'paused' ? game.resumeGame() : game.pauseGame()}
                  disabled={game.status !== 'playing' && game.status !== 'paused'}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg flex items-center gap-1 text-xs font-semibold transition-colors disabled:opacity-40"
                >
                  {game.status === 'paused' ? '▶️ Weiter' : '⏸️ Pause'}
                </button>
              </div>
              
              <div className="pb-2.5 flex items-start justify-between">
                <div className="flex flex-col gap-0.5">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Score</div>
                  <div className="text-xl font-mono font-black text-emerald-400 leading-none">{game.score}</div>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Level</div>
                  <div className="text-lg font-black text-white leading-none">{game.level}</div>
                  <div className="text-[9px] text-slate-500 font-medium">{game.lines} Lines</div>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Next</div>
                  <div className="flex gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
                    {game.nextBlocks.map((type, i) => (
                      <div key={i} className={`flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 ${i > 0 ? 'opacity-40 scale-75' : ''}`}>
                        {renderMiniBlock(type)}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 relative flex flex-col items-center justify-center p-2 overflow-hidden bg-slate-950">
            {game.status === 'paused' && (
              <div className="absolute inset-0 z-30 bg-slate-950/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-6 text-white text-center animate-in fade-in duration-200 overflow-y-auto">
                <div className="text-4xl sm:text-5xl mb-3">⏸️</div>
                <h2 className="text-2xl font-black mb-1.5 tracking-wide">Spiel pausiert</h2>
                <p className="text-xs text-slate-400 mb-4 max-w-xs">
                  Kurze Verschnaufpause – dein Lauf zählt weiterhin regulär für die Hall of Fame!
                </p>
                <div className="w-full max-w-xs mb-4">
                  <button
                    type="button"
                    onClick={() => setShowControlSettings((prev) => !prev)}
                    className="mb-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition-colors"
                  >
                    ⚙️ Steuerung anpassen {showControlSettings ? '▴' : '▾'}
                  </button>
                  {showControlSettings && renderControlSettingsPanel(true)}
                </div>
                <button
                  onClick={game.resumeGame}
                  className="px-8 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-xl shadow-lg text-base active:scale-95 transition-transform"
                >
                  ▶ Weiter spielen
                </button>
              </div>
            )}

            {game.status === 'gameover' && evalResult && (
              <div className="absolute inset-0 z-30 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-white text-center animate-in fade-in duration-300">
                <h2 className="text-4xl font-black text-rose-500 mb-2 tracking-widest uppercase drop-shadow-md">Game Over</h2>
                <div className="text-6xl mb-2 drop-shadow-lg">
                  {evalResult.medal === 'gold' ? '🏆' : evalResult.medal === 'silver' ? '🥈' : evalResult.medal === 'bronze' ? '🥉' : '🧱'}
                </div>
                <h3 className="text-2xl font-bold text-amber-400 mb-2">{evalResult.title}</h3>
                <p className="text-slate-300 text-sm mb-5 max-w-xs leading-relaxed">
                  {gameMode === 'practice' ? 'Übung macht den Meister! Im Ranked-Modus zählt dein Score für die Hall of Fame und deinen Rekord.' : evalResult.message}
                </p>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 w-full max-w-xs mb-6">
                  <div className="text-sm text-slate-400 font-bold uppercase tracking-wider mb-1">Final Score</div>
                  <div className="text-4xl font-mono font-black text-emerald-400 mb-2">{game.score}</div>
                  {gameMode === 'ranked' && game.score >= localBest && game.score > 0 && (
                    <div className="text-xs font-bold text-amber-400 mb-3 animate-pulse">🎉 Neuer persönlicher Rekord!</div>
                  )}
                  <div className="flex justify-between text-sm font-medium text-slate-300">
                    <span>Level {game.level}</span>
                    <span>{game.lines} Lines</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2.5 w-full max-w-xs">
                  {evalResult.canRetroactivelySave && !hasSaved && gameMode === 'ranked' ? (
                    <>
                      <p className="text-xs font-semibold text-slate-300 mb-1">
                        Wo soll dein Ergebnis gespeichert werden?
                      </p>
                      <button 
                        onClick={handleSaveScoreToHallOfFame}
                        className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-amber-950 font-black text-base rounded-xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2"
                      >
                        <span>{evalResult.isPersonalOnly ? '💾' : '🏆'}</span>
                        <span>{evalResult.isPersonalOnly ? 'In meine Top 10 (& lokal)' : 'In die Hall of Fame (& lokal)'}</span>
                      </button>
                      <button 
                        onClick={handleSaveLocalOnly}
                        className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm rounded-xl border border-slate-700 transition-transform active:scale-95 flex items-center justify-center gap-2"
                      >
                        <span>📱</span> Nur lokal speichern
                      </button>
                    </>
                  ) : (
                    <button 
                      onClick={() => setView('lobby')}
                      className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-transform active:scale-95"
                    >
                      Zurück zur Lobby
                    </button>
                  )}
                </div>
              </div>
            )}
            <div className="w-full max-w-[260px] sm:max-w-[320px] aspect-[1/2] max-h-[calc(100dvh-180px)] flex items-center justify-center">
              <MaxBlockBoard 
                board={game.board}
                activeBlock={game.activeBlock}
                getGhostPieceY={game.getGhostPieceY}
                status={game.status}
                showGhost={gameMode === 'practice'}
              />
            </div>
            <div className="absolute inset-0 z-20">
              <MaxBlockControls 
                onRotate={game.rotateBlock}
                onMoveHorizontal={game.moveHorizontal}
                onMoveDown={game.moveDown}
                onHardDrop={game.hardDrop}
                disabled={game.status !== 'playing'}
                settings={controlSettings}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
// --- END OF FILE ---