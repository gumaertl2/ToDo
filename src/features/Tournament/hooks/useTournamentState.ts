// [2026-12-19] [18:38] - FEATURE: State & Actions für 'DOUBLE_KO' ('startDoubleKoPhase', 'setDoubleKoMatchResult', 'advanceDoubleKoStep', 'stepBackDoubleKo') ergänzt.
// [2026-12-19] [18:27] - FEATURE: State & Actions für 'GROUPS_KO' (Gruppenphase, Hauptrunde & optionale Trostrunde inkl. Auto-Save) ergänzt.
// [2026-12-19] [18:08] - FEATURE: Setzung für Runde 1 ('setUseSeeding' mit optionalem Ranglisten-Vorschlag aus PapaToDo + 'togglePlayerSeed').
// [2026-12-19] [17:46] - FEATURE: 'winningSets' (Standard 3) inkl. 'setWinningSets' im Turnier-State ergänzt.
// [2026-12-19] [17:27] - FEATURE: 'swapPlayersInRound' ergänzt, um zwei Spieler in der aktuellen Runde manuell zu tauschen (inkl. Rematch-Hinweis).
// [2026-12-19] [17:17] - FEATURE: Turnier-State-Management mit sofortigem Auto-Save im localStorage, Runden-Undo und Auslosungs-Steuerung.

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Helper } from '../../../core/types/models';
import {
  compareHelpersByRank,
  getClubActivePeriods,
  getHelperRank,
  parseRankParts,
} from '../../Users/utils/rankingUtils';
import type {
  MemberSourceGroup,
  TournamentPlayer,
  TournamentState,
  TournamentSystem,
} from '../types/tournament';
import {
  advanceFinalsRound,
  calculateStandings,
  drawFirstRound,
  drawNextSwissRound,
  initializeFinalsAfterSwiss,
  suggestRoundsCount,
} from '../utils/swissEngine';
import {
  advanceKnockoutBracket,
  buildKnockoutBracket,
  buildQualifiersFromGroups,
  generateGroups,
  suggestGroupCount,
} from '../utils/groupEngine';
import { advanceDoubleKo, createDoubleKoState } from '../utils/doubleKoEngine';

const STORAGE_KEY = 'papatodo_swiss_tournament_v1';

function createInitialState(): TournamentState {
  return {
    id: `t-${Date.now()}`,
    title: 'Vereinsturnier',
    system: 'SWISS',
    phase: 'SETUP',
    plannedRounds: 6,
    winningSets: 3,
    useSeeding: false,
    groupCount: 4,
    qualifiersPerGroup: 2,
    enableConsolation: true,
    groups: [],
    mainBracket: null,
    consolationBracket: null,
    doubleKo: null,
    players: [],
    rounds: [],
    activeFinalsBlocks: [],
    finalPlacements: {},
    updatedAt: new Date().toISOString(),
  };
}

function loadFromStorage(): TournamentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<TournamentState>;
    if (!parsed || !Array.isArray(parsed.players) || !Array.isArray(parsed.rounds)) {
      return createInitialState();
    }
    return {
      id: parsed.id ?? `t-${Date.now()}`,
      title: parsed.title ?? 'Vereinsturnier',
      system: parsed.system ?? 'SWISS',
      phase: parsed.phase ?? 'SETUP',
      plannedRounds: typeof parsed.plannedRounds === 'number' ? parsed.plannedRounds : 6,
      winningSets: typeof parsed.winningSets === 'number' ? parsed.winningSets : 3,
      useSeeding: Boolean(parsed.useSeeding),
      groupCount: typeof parsed.groupCount === 'number' ? parsed.groupCount : 4,
      qualifiersPerGroup: typeof parsed.qualifiersPerGroup === 'number' ? parsed.qualifiersPerGroup : 2,
      enableConsolation: parsed.enableConsolation !== undefined ? parsed.enableConsolation : true,
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      mainBracket: parsed.mainBracket ?? null,
      consolationBracket: parsed.consolationBracket ?? null,
      doubleKo: parsed.doubleKo ?? null,
      players: parsed.players,
      rounds: parsed.rounds,
      activeFinalsBlocks: parsed.activeFinalsBlocks ?? [],
      finalPlacements: parsed.finalPlacements ?? {},
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return createInitialState();
  }
}

function saveToStorage(state: TournamentState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Fallback bei vollem Speicher ignorieren
  }
}

export function useTournamentState() {
  const [state, setState] = useState<TournamentState>(() => loadFromStorage());
  const [lastDrawNotice, setLastDrawNotice] = useState<string | null>(null);

  // Sofortiges Auto-Save bei jeder Änderung
  useEffect(() => {
    saveToStorage(state);
  }, [state]);

  const updateAndSave = useCallback((updater: (prev: TournamentState) => TournamentState) => {
    setState((prev) => {
      const next = updater(prev);
      const stamped: TournamentState = {
        ...next,
        updatedAt: new Date().toISOString(),
      };
      saveToStorage(stamped);
      return stamped;
    });
  }, []);

  const setTitle = useCallback(
    (title: string) => {
      updateAndSave((prev) => ({ ...prev, title }));
    },
    [updateAndSave]
  );

  const setPlannedRounds = useCallback(
    (rounds: number) => {
      const clamped = Math.max(1, Math.min(20, rounds));
      updateAndSave((prev) => ({ ...prev, plannedRounds: clamped }));
    },
    [updateAndSave]
  );

  const setSystem = useCallback(
    (system: TournamentSystem) => {
      updateAndSave((prev) => ({ ...prev, system }));
    },
    [updateAndSave]
  );

  const setGroupCount = useCallback(
    (count: number) => {
      const clamped = Math.max(1, Math.min(8, count));
      updateAndSave((prev) => ({ ...prev, groupCount: clamped }));
    },
    [updateAndSave]
  );

  const setQualifiersPerGroup = useCallback(
    (count: number) => {
      const clamped = Math.max(1, Math.min(4, count));
      updateAndSave((prev) => ({ ...prev, qualifiersPerGroup: clamped }));
    },
    [updateAndSave]
  );

  const setEnableConsolation = useCallback(
    (enabled: boolean) => {
      updateAndSave((prev) => ({ ...prev, enableConsolation: enabled }));
    },
    [updateAndSave]
  );

  const setWinningSets = useCallback(
    (sets: number) => {
      const clamped = Math.max(1, Math.min(5, sets));
      updateAndSave((prev) => ({ ...prev, winningSets: clamped }));
    },
    [updateAndSave]
  );

  /** Übernimmt vorgeschlagene Vereinsmitglieder (Aktive / Jugend), ohne Duplikate anzulegen */
  const applyMemberSuggestions = useCallback(
    (helpers: Helper[], selectedGroups: MemberSourceGroup[]) => {
      updateAndSave((prev) => {
        if (prev.phase !== 'SETUP') return prev;
        const groupSet = new Set<string>(selectedGroups);
        const manualPlayers = prev.players.filter((p) => !p.helperId);
        const suggestedPlayers: TournamentPlayer[] = helpers
          .filter((h) => h.memberStatus && groupSet.has(h.memberStatus))
          .sort((a, b) => a.name.localeCompare(b.name, 'de'))
          .map((h) => ({
            id: `h-${h.id}`,
            name: h.name,
            helperId: h.id,
            memberStatus: h.memberStatus,
            droppedOut: false,
          }));

        const combined = [...suggestedPlayers, ...manualPlayers];
        return {
          ...prev,
          players: combined,
          plannedRounds: suggestRoundsCount(combined.length),
          groupCount: suggestGroupCount(combined.length),
        };
      });
    },
    [updateAndSave]
  );

  const addManualPlayer = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      updateAndSave((prev) => {
        if (prev.phase !== 'SETUP') return prev;
        const newPlayer: TournamentPlayer = {
          id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: trimmed,
          droppedOut: false,
        };
        const players = [...prev.players, newPlayer];
        return {
          ...prev,
          players,
          plannedRounds: suggestRoundsCount(players.length),
          groupCount: suggestGroupCount(players.length),
        };
      });
    },
    [updateAndSave]
  );

  const removePlayerInSetup = useCallback(
    (playerId: string) => {
      updateAndSave((prev) => {
        if (prev.phase !== 'SETUP') return prev;
        const players = prev.players.filter((p) => p.id !== playerId);
        return {
          ...prev,
          players,
          plannedRounds: suggestRoundsCount(players.length),
          groupCount: suggestGroupCount(players.length),
        };
      });
    },
    [updateAndSave]
  );

  const setUseSeeding = useCallback(
    (enabled: boolean, helpers: Helper[]) => {
      updateAndSave((prev) => {
        if (prev.phase !== 'SETUP') return prev;
        if (!enabled) {
          return { ...prev, useSeeding: false };
        }

        // Wenn noch kein Spieler manuell gesetzt wurde, prüfen ob eine Vereins-Rangliste existiert
        const hasAnySeed = prev.players.some((p) => p.isSeeded);
        if (hasAnySeed || prev.players.length === 0) {
          return { ...prev, useSeeding: true };
        }

        const activePeriods = getClubActivePeriods(helpers);
        const helperById = new Map<string, Helper>();
        for (const h of helpers) {
          helperById.set(h.id, h);
        }

        const rankedPlayers = prev.players.filter((p) => {
          const h = p.helperId ? helperById.get(p.helperId) : undefined;
          if (!h) return false;
          const rAdult = parseRankParts(getHelperRank(h, 'ADULT', activePeriods.adultPeriod));
          const rYouth = parseRankParts(getHelperRank(h, 'YOUTH', activePeriods.youthPeriod));
          return Boolean(rAdult || rYouth);
        });

        // Falls keine Rangliste vorhanden ist -> alles manuell lassen
        if (rankedPlayers.length === 0) {
          return { ...prev, useSeeding: true };
        }

        const targetSeedCount = Math.ceil(prev.players.length / 2);
        const sortedHelpers = rankedPlayers
          .map((p) => ({
            playerId: p.id,
            helper: helperById.get(p.helperId!)!,
          }))
          .sort((a, b) => compareHelpersByRank(a.helper, b.helper, 'COMBINED', activePeriods));

        const topIds = new Set(sortedHelpers.slice(0, targetSeedCount).map((x) => x.playerId));

        return {
          ...prev,
          useSeeding: true,
          players: prev.players.map((p) => ({
            ...p,
            isSeeded: topIds.has(p.id),
          })),
        };
      });
    },
    [updateAndSave]
  );

  const togglePlayerSeed = useCallback(
    (playerId: string) => {
      updateAndSave((prev) => {
        if (prev.phase !== 'SETUP') return prev;
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.id === playerId ? { ...p, isSeeded: !p.isSeeded } : p
          ),
        };
      });
    },
    [updateAndSave]
  );

  const startFirstRound = useCallback(() => {
    setLastDrawNotice(null);
    updateAndSave((prev) => {
      if (prev.phase !== 'SETUP' || prev.players.length < 2) return prev;
      const r1 = drawFirstRound(prev.players, Boolean(prev.useSeeding));
      return {
        ...prev,
        phase: 'SWISS',
        rounds: [r1],
        activeFinalsBlocks: [],
        finalPlacements: {},
      };
    });
  }, [updateAndSave]);

  const setMatchResult = useCallback(
    (
      roundNumber: number,
      matchId: string,
      winnerId: string | null,
      setsPlayer1?: number,
      setsPlayer2?: number
    ) => {
      updateAndSave((prev) => ({
        ...prev,
        rounds: prev.rounds.map((r) => {
          if (r.roundNumber !== roundNumber) return r;
          return {
            ...r,
            matches: r.matches.map((m) => {
              if (m.id !== matchId || m.isBye) return m;
              return {
                ...m,
                winnerId,
                setsPlayer1,
                setsPlayer2,
              };
            }),
          };
        }),
      }));
    },
    [updateAndSave]
  );

  /** Setzt einen Spieler auf Ausgestiegen / Aktiv und wertet offene Spiele der aktuellen Runde kampflos */
  const togglePlayerDropOut = useCallback(
    (playerId: string) => {
      updateAndSave((prev) => {
        const target = prev.players.find((p) => p.id === playerId);
        if (!target) return prev;
        const nextDropped = !target.droppedOut;

        const updatedPlayers = prev.players.map((p) =>
          p.id === playerId ? { ...p, droppedOut: nextDropped } : p
        );

        // Falls der Spieler aussteigt: in der aktuell letzten Runde offene Matches gegen ihn kampflos für den Gegner werten
        const updatedRounds = prev.rounds.map((r, idx) => {
          if (!nextDropped || idx !== prev.rounds.length - 1) return r;
          return {
            ...r,
            matches: r.matches.map((m) => {
              if (m.isBye || m.winnerId !== null) return m;
              if (m.player1Id === playerId && m.player2Id) {
                return { ...m, winnerId: m.player2Id, isWalkover: true };
              }
              if (m.player2Id === playerId) {
                return { ...m, winnerId: m.player1Id, isWalkover: true };
              }
              return m;
            }),
          };
        });

        return {
          ...prev,
          players: updatedPlayers,
          rounds: updatedRounds,
        };
      });
    },
    [updateAndSave]
  );

  /** Löst die nächste Runde aus (Schweizer Runde, Übergang in Endspiele oder Turnierende) */
  const proceedToNextRound = useCallback(() => {
    setLastDrawNotice(null);
    updateAndSave((prev) => {
      const currentRound = prev.rounds[prev.rounds.length - 1];
      if (!currentRound) return prev;

      const hasUnfinished = currentRound.matches.some((m) => !m.isBye && !m.winnerId);
      if (hasUnfinished) return prev;

      const nextRoundNumber = currentRound.roundNumber + 1;

      if (prev.phase === 'SWISS') {
        const swissRoundsCount = prev.rounds.filter((r) => r.type === 'SWISS').length;

        if (swissRoundsCount < prev.plannedRounds) {
          const { round, usedBottomUpFallback, usedRematchFallback } = drawNextSwissRound(
            prev.players,
            prev.rounds,
            nextRoundNumber
          );
          if (usedRematchFallback) {
            setLastDrawNotice(
              'Hinweis: Alle rematchfreien Paarungen waren erschöpft – eine Wiederholung war unvermeidbar.'
            );
          } else if (usedBottomUpFallback) {
            setLastDrawNotice(
              'Hinweis: Paarungen wurden per Bottom-Up-Auslosung (vom schlechtesten Spieler nach oben) optimiert, um Rematches zu vermeiden.'
            );
          }
          return {
            ...prev,
            rounds: [...prev.rounds, round],
          };
        }

        // Reguläre Schweizer Runden beendet -> Endspiele / Mini-K.o. prüfen
        const finalsInit = initializeFinalsAfterSwiss(
          prev.players,
          prev.rounds,
          nextRoundNumber
        );

        if (finalsInit.isFinished || !finalsInit.firstFinalsRound) {
          return {
            ...prev,
            phase: 'FINISHED',
            activeFinalsBlocks: [],
            finalPlacements: finalsInit.finalPlacements,
          };
        }

        return {
          ...prev,
          phase: 'FINALS',
          activeFinalsBlocks: finalsInit.blocks,
          finalPlacements: finalsInit.finalPlacements,
          rounds: [...prev.rounds, finalsInit.firstFinalsRound],
        };
      }

      if (prev.phase === 'FINALS') {
        const finalsStep = advanceFinalsRound(
          prev.activeFinalsBlocks,
          prev.finalPlacements,
          currentRound,
          nextRoundNumber
        );

        if (finalsStep.isFinished || !finalsStep.nextRound) {
          return {
            ...prev,
            phase: 'FINISHED',
            activeFinalsBlocks: [],
            finalPlacements: finalsStep.finalPlacements,
          };
        }

        return {
          ...prev,
          activeFinalsBlocks: finalsStep.nextBlocks,
          finalPlacements: finalsStep.finalPlacements,
          rounds: [...prev.rounds, finalsStep.nextRound],
        };
      }

      return prev;
    });
  }, [updateAndSave]);

  /** Geht eine Runde zurück (verwirft die letzte Runde, damit Vorrunde korrigiert & neu ausgelost werden kann) */
  const stepBackOneRound = useCallback(() => {
    setLastDrawNotice(null);
    updateAndSave((prev) => {
      if (prev.phase === 'SETUP') return prev;

      if (prev.phase === 'FINISHED') {
        // Zurück in die letzte gespielte Runde (ENTWEDER FINALS oder SWISS)
        const lastRound = prev.rounds[prev.rounds.length - 1];
        if (!lastRound) return { ...prev, phase: 'SETUP' };
        return {
          ...prev,
          phase: lastRound.type === 'FINALS' ? 'FINALS' : 'SWISS',
          finalPlacements: lastRound.type === 'SWISS' ? {} : prev.finalPlacements,
        };
      }

      if (prev.rounds.length <= 1) {
        // Zurück ins Setup
        return {
          ...prev,
          phase: 'SETUP',
          rounds: [],
          activeFinalsBlocks: [],
          finalPlacements: {},
        };
      }

      const trimmedRounds = prev.rounds.slice(0, -1);
      const newLast = trimmedRounds[trimmedRounds.length - 1];
      return {
        ...prev,
        phase: newLast.type === 'FINALS' ? 'FINALS' : 'SWISS',
        rounds: trimmedRounds,
        finalPlacements: newLast.type === 'SWISS' ? {} : prev.finalPlacements,
        activeFinalsBlocks: newLast.type === 'SWISS' ? [] : prev.activeFinalsBlocks,
      };
    });
  }, [updateAndSave]);

  /** Tauscht zwei Spieler innerhalb einer Runde (z. B. zur manuellen Anpassung von Begegnungen) */
  const swapPlayersInRound = useCallback(
    (
      roundNumber: number,
      matchAId: string,
      sideA: 'p1' | 'p2',
      matchBId: string,
      sideB: 'p1' | 'p2'
    ) => {
      if (matchAId === matchBId && sideA === sideB) return;
      setLastDrawNotice(null);

      updateAndSave((prev) => {
        const targetRound = prev.rounds.find((r) => r.roundNumber === roundNumber);
        if (!targetRound) return prev;

        const matchA = targetRound.matches.find((m) => m.id === matchAId);
        const matchB = targetRound.matches.find((m) => m.id === matchBId);
        if (!matchA || !matchB) return prev;

        const idA = sideA === 'p1' ? matchA.player1Id : matchA.player2Id;
        const idB = sideB === 'p1' ? matchB.player1Id : matchB.player2Id;
        if (!idA || !idB) return prev;

        const updatedMatches = targetRound.matches.map((m) => {
          let nextP1 = m.player1Id;
          let nextP2 = m.player2Id;
          let touched = false;

          if (m.id === matchAId) {
            if (sideA === 'p1') nextP1 = idB;
            else nextP2 = idB;
            touched = true;
          }
          if (m.id === matchBId) {
            if (sideB === 'p1') nextP1 = idA;
            else nextP2 = idA;
            touched = true;
          }

          if (!touched) return m;

          return {
            ...m,
            player1Id: nextP1,
            player2Id: nextP2,
            winnerId: m.isBye ? nextP1 : null,
            setsPlayer1: undefined,
            setsPlayer2: undefined,
            isWalkover: undefined,
          };
        });

        // Prüfen, ob durch den manuellen Tausch in einer Schweizer Runde ein Rematch entstanden ist
        if (targetRound.type === 'SWISS') {
          const prevPairs = new Set<string>();
          for (const r of prev.rounds) {
            if (r.type !== 'SWISS' || r.roundNumber === roundNumber) continue;
            for (const m of r.matches) {
              if (m.isBye || !m.player2Id) continue;
              const key = [m.player1Id, m.player2Id].sort().join('__');
              prevPairs.add(key);
            }
          }
          const hasRematch = updatedMatches.some((m) => {
            if (m.isBye || !m.player2Id) return false;
            const key = [m.player1Id, m.player2Id].sort().join('__');
            return prevPairs.has(key);
          });
          if (hasRematch) {
            setLastDrawNotice(
              'Hinweis: Durch die manuelle Änderung tritt eine Paarung auf, die es in diesem Turnier bereits gab.'
            );
          }
        }

        return {
          ...prev,
          rounds: prev.rounds.map((r) =>
            r.roundNumber === roundNumber ? { ...r, matches: updatedMatches } : r
          ),
        };
      });
    },
    [updateAndSave]
  );

  // === GRUPPENPHASE + K.O. ACTIONS ===

  const startGroupsPhase = useCallback(() => {
    setLastDrawNotice(null);
    updateAndSave((prev) => {
      if (prev.phase !== 'SETUP' || prev.players.length < 2) return prev;
      const gCount = prev.groupCount ?? suggestGroupCount(prev.players.length);
      const groups = generateGroups(prev.players, gCount, Boolean(prev.useSeeding));
      return {
        ...prev,
        system: 'GROUPS_KO',
        phase: 'GROUPS',
        groups,
        mainBracket: null,
        consolationBracket: null,
      };
    });
  }, [updateAndSave]);

  const setGroupMatchResult = useCallback(
    (
      groupId: string,
      matchId: string,
      winnerId: string | null,
      setsPlayer1?: number,
      setsPlayer2?: number
    ) => {
      updateAndSave((prev) => ({
        ...prev,
        groups: (prev.groups ?? []).map((g) => {
          if (g.id !== groupId) return g;
          return {
            ...g,
            matches: g.matches.map((m) =>
              m.id === matchId ? { ...m, winnerId, setsPlayer1, setsPlayer2 } : m
            ),
          };
        }),
      }));
    },
    [updateAndSave]
  );

  const startKnockoutPhase = useCallback(() => {
    updateAndSave((prev) => {
      const groups = prev.groups ?? [];
      if (groups.length === 0) return prev;
      const quals = prev.qualifiersPerGroup ?? 2;
      const enableConsolation = prev.enableConsolation !== false;
      const { mainSeeds, consolationSeeds } = buildQualifiersFromGroups(
        groups,
        prev.players,
        quals,
        enableConsolation
      );

      const mainBracket = buildKnockoutBracket('MAIN', 'Hauptrunde', mainSeeds);
      const consolationBracket = enableConsolation
        ? buildKnockoutBracket('CONSOLATION', 'Trostrunde', consolationSeeds)
        : null;

      return {
        ...prev,
        phase: 'KO',
        mainBracket,
        consolationBracket,
      };
    });
  }, [updateAndSave]);

  const setKnockoutMatchResult = useCallback(
    (
      bracketId: 'MAIN' | 'CONSOLATION',
      roundNumber: number,
      matchId: string,
      winnerId: string | null,
      setsPlayer1?: number,
      setsPlayer2?: number
    ) => {
      updateAndSave((prev) => {
        const key = bracketId === 'MAIN' ? 'mainBracket' : 'consolationBracket';
        const bracket = prev[key];
        if (!bracket) return prev;

        const updatedBracket = {
          ...bracket,
          rounds: bracket.rounds.map((r) => {
            if (r.roundNumber !== roundNumber) return r;
            return {
              ...r,
              matches: r.matches.map((m) =>
                m.id === matchId && !m.isBye
                  ? { ...m, winnerId, setsPlayer1, setsPlayer2 }
                  : m
              ),
            };
          }),
        };

        return {
          ...prev,
          [key]: updatedBracket,
        };
      });
    },
    [updateAndSave]
  );

  const advanceBracketRound = useCallback(
    (bracketId: 'MAIN' | 'CONSOLATION') => {
      updateAndSave((prev) => {
        const key = bracketId === 'MAIN' ? 'mainBracket' : 'consolationBracket';
        const bracket = prev[key];
        if (!bracket) return prev;
        const nextBracket = advanceKnockoutBracket(bracket);

        const nextMain = bracketId === 'MAIN' ? nextBracket : prev.mainBracket;
        const nextCons = bracketId === 'CONSOLATION' ? nextBracket : prev.consolationBracket;

        const mainDone = !nextMain || nextMain.isFinished;
        const consDone = !nextCons || nextCons.isFinished;

        return {
          ...prev,
          [key]: nextBracket,
          phase: mainDone && consDone ? 'FINISHED' : prev.phase,
        };
      });
    },
    [updateAndSave]
  );

  /** Ermöglicht das Überspringen des Spiels um Platz 3 in der Trostrunde */
  const finishConsolationWithoutThirdPlace = useCallback(() => {
    updateAndSave((prev) => {
      const bracket = prev.consolationBracket;
      if (!bracket || bracket.rounds.length === 0) return prev;
      const lastRound = bracket.rounds[bracket.rounds.length - 1];
      const finalMatch = lastRound.matches.find((m) => m.label === 'Finale');
      if (!finalMatch || !finalMatch.winnerId) return prev;

      const placements = { ...bracket.placements };
      placements[1] = finalMatch.winnerId;
      if (finalMatch.player2Id) {
        placements[2] =
          finalMatch.winnerId === finalMatch.player1Id
            ? finalMatch.player2Id
            : finalMatch.player1Id;
      }

      const nextCons = {
        ...bracket,
        placements,
        isFinished: true,
        skipThirdPlace: true,
      };

      const mainDone = !prev.mainBracket || prev.mainBracket.isFinished;
      return {
        ...prev,
        consolationBracket: nextCons,
        phase: mainDone ? 'FINISHED' : prev.phase,
      };
    });
  }, [updateAndSave]);

  const stepBackInGroupsOrKo = useCallback(() => {
    updateAndSave((prev) => {
      if (prev.phase === 'FINISHED' && prev.system === 'GROUPS_KO') {
        return { ...prev, phase: 'KO' };
      }
      if (prev.phase === 'KO') {
        return {
          ...prev,
          phase: 'GROUPS',
          mainBracket: null,
          consolationBracket: null,
        };
      }
      if (prev.phase === 'GROUPS') {
        return {
          ...prev,
          phase: 'SETUP',
          groups: [],
        };
      }
      return prev;
    });
  }, [updateAndSave]);

  // === DOPPEL-K.O. ACTIONS ===

  const startDoubleKoPhase = useCallback(() => {
    setLastDrawNotice(null);
    updateAndSave((prev) => {
      if (prev.phase !== 'SETUP' || prev.players.length < 2) return prev;
      const doubleKo = createDoubleKoState(prev.players, Boolean(prev.useSeeding));
      return {
        ...prev,
        system: 'DOUBLE_KO',
        phase: 'DOUBLE_KO',
        doubleKo,
      };
    });
  }, [updateAndSave]);

  const setDoubleKoMatchResult = useCallback(
    (
      section: 'WB' | 'LB' | 'GRAND_FINAL' | 'RESET_FINAL',
      roundNumber: number,
      matchId: string,
      winnerId: string | null,
      setsPlayer1?: number,
      setsPlayer2?: number
    ) => {
      updateAndSave((prev) => {
        const dk = prev.doubleKo;
        if (!dk) return prev;

        if (section === 'GRAND_FINAL' && dk.grandFinal) {
          return {
            ...prev,
            doubleKo: {
              ...dk,
              grandFinal: { ...dk.grandFinal, winnerId, setsPlayer1, setsPlayer2 },
            },
          };
        }

        if (section === 'RESET_FINAL' && dk.resetFinal) {
          return {
            ...prev,
            doubleKo: {
              ...dk,
              resetFinal: { ...dk.resetFinal, winnerId, setsPlayer1, setsPlayer2 },
            },
          };
        }

        const key = section === 'WB' ? 'wbRounds' : 'lbRounds';
        return {
          ...prev,
          doubleKo: {
            ...dk,
            [key]: dk[key].map((r) => {
              if (r.roundNumber !== roundNumber) return r;
              return {
                ...r,
                matches: r.matches.map((m) =>
                  m.id === matchId && !m.isBye
                    ? { ...m, winnerId, setsPlayer1, setsPlayer2 }
                    : m
                ),
              };
            }),
          },
        };
      });
    },
    [updateAndSave]
  );

  const advanceDoubleKoStep = useCallback(() => {
    updateAndSave((prev) => {
      if (!prev.doubleKo) return prev;
      const nextDk = advanceDoubleKo(prev.doubleKo);
      return {
        ...prev,
        doubleKo: nextDk,
        phase: nextDk.isFinished ? 'FINISHED' : 'DOUBLE_KO',
      };
    });
  }, [updateAndSave]);

  const stepBackDoubleKo = useCallback(() => {
    updateAndSave((prev) => {
      if (prev.system !== 'DOUBLE_KO') return prev;
      return {
        ...prev,
        phase: 'SETUP',
        doubleKo: null,
      };
    });
  }, [updateAndSave]);

  const resetTournament = useCallback(() => {
    setLastDrawNotice(null);
    const fresh = createInitialState();
    saveToStorage(fresh);
    setState(fresh);
  }, []);

  const standings = useMemo(
    () => calculateStandings(state.players, state.rounds, state.finalPlacements),
    [state.players, state.rounds, state.finalPlacements]
  );

  const currentRound = state.rounds[state.rounds.length - 1] ?? null;
  const isCurrentRoundComplete =
    currentRound !== null && currentRound.matches.every((m) => m.isBye || m.winnerId !== null);

  return {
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
  };
}
