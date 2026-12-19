// [2026-12-19] [18:35] - FEATURE: Doppel-K.o.-Engine (Winner-Bracket, Loser-Bracket mit gespiegeltem Drop-in, Freilos-Handling, Grand Final + Reset-Finale, Platz 1-4).

import type {
  DoubleKoRound,
  DoubleKoState,
  KnockoutMatch,
  TournamentPlayer,
} from '../types/tournament';
import { shuffleArray } from './swissEngine';

function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

function makeDkMatch(
  id: string,
  p1: string | null,
  p2: string | null,
  label?: string
): KnockoutMatch | null {
  if (p1 === null && p2 === null) return null;
  const realP1 = p1 ?? p2!;
  const realP2 = p1 !== null ? p2 : null;
  const isBye = realP2 === null;
  return {
    id,
    player1Id: realP1,
    player2Id: realP2,
    winnerId: isBye ? realP1 : null,
    isBye,
    label,
  };
}

/** Erstellt den Startzustand für Doppel-K.o. (Winner-Bracket Runde 1, optional mit Setzung ★) */
export function createDoubleKoState(
  players: TournamentPlayer[],
  useSeeding: boolean
): DoubleKoState {
  const ordered = useSeeding
    ? [
        ...shuffleArray(players.filter((p) => p.isSeeded)),
        ...shuffleArray(players.filter((p) => !p.isSeeded)),
      ]
    : shuffleArray(players);

  const size = nextPowerOfTwo(Math.max(2, ordered.length));
  const slots: Array<string | null> = ordered.map((p) => p.id);
  while (slots.length < size) {
    slots.push(null);
  }

  // Klassische Setz-Paarung (1 vs N, 2 vs N-1, ...)
  const matches: KnockoutMatch[] = [];
  const half = size / 2;
  for (let i = 0; i < half; i++) {
    const m = makeDkMatch(`wb-r1-m${i}`, slots[i], slots[size - 1 - i]);
    if (m) matches.push(m);
  }

  const wbRound1: DoubleKoRound = {
    roundNumber: 1,
    name: half === 1 ? 'Winner-Finale' : `Winner-Runde 1`,
    matches,
  };

  return {
    wbRounds: [wbRound1],
    lbRounds: [],
    wbWinnerId: null,
    lbWinnerId: null,
    pendingWbLosers: [],
    lbSurvivors: [],
    fedWbRoundCount: 0,
    grandFinal: null,
    resetFinal: null,
    placements: {},
    isFinished: false,
  };
}

function isRoundComplete(round: DoubleKoRound | undefined): boolean {
  if (!round) return false;
  return round.matches.every((m) => m.isBye || m.winnerId !== null);
}

/** Sammelt Sieger und Verlierer einer Runde (inkl. null für Freilos-Slots) */
function extractRoundOutcomes(round: DoubleKoRound): {
  winners: Array<string | null>;
  losers: Array<string | null>;
} {
  const winners: Array<string | null> = [];
  const losers: Array<string | null> = [];
  for (const m of round.matches) {
    if (m.isBye) {
      winners.push(m.player1Id);
      losers.push(null);
    } else if (m.winnerId && m.player2Id) {
      winners.push(m.winnerId);
      losers.push(m.winnerId === m.player1Id ? m.player2Id : m.player1Id);
    }
  }
  return { winners, losers };
}

/** Paart eine Liste von Slots paarweise (0 vs 1, 2 vs 3, ...) und filtert leere Freilos-Paare */
function pairSlots(
  prefix: string,
  slots: Array<string | null>,
  label?: string
): { matches: KnockoutMatch[]; autoByes: Array<string | null> } {
  const matches: KnockoutMatch[] = [];
  const autoByes: Array<string | null> = [];
  for (let i = 0; i < slots.length; i += 2) {
    const p1 = slots[i] ?? null;
    const p2 = slots[i + 1] ?? null;
    const m = makeDkMatch(`${prefix}-m${i / 2}`, p1, p2, label);
    if (m) {
      matches.push(m);
    } else {
      autoByes.push(null);
    }
  }
  return { matches, autoByes };
}

/**
 * Schaltet den Doppel-K.o.-Baum einen Schritt weiter:
 * - Erzeugt nächste WB-Runde (falls aktuelle komplett & noch >1 Spieler)
 * - Speist WB-Verlierer ins LB ein bzw. führt LB-Konsolidierungsrunden durch
 * - Erzeugt Grand Final und bei Niederlage des WB-Siegers das 2. Entscheidungsspiel (Reset-Finale)
 */
export function advanceDoubleKo(state: DoubleKoState): DoubleKoState {
  if (state.isFinished) return state;

  const next = {
    ...state,
    wbRounds: [...state.wbRounds],
    lbRounds: [...state.lbRounds],
    placements: { ...state.placements },
  };

  // 1. Falls Reset-Finale läuft und entschieden ist -> Turnierende
  if (next.resetFinal) {
    if (next.resetFinal.winnerId && next.resetFinal.player2Id) {
      const winner = next.resetFinal.winnerId;
      const loser =
        winner === next.resetFinal.player1Id
          ? next.resetFinal.player2Id
          : next.resetFinal.player1Id;
      next.placements[1] = winner;
      next.placements[2] = loser;
      next.isFinished = true;
    }
    return next;
  }

  // 2. Falls Grand Final läuft und entschieden ist
  if (next.grandFinal) {
    if (next.grandFinal.winnerId && next.grandFinal.player2Id) {
      const winner = next.grandFinal.winnerId;
      const loser =
        winner === next.grandFinal.player1Id
          ? next.grandFinal.player2Id
          : next.grandFinal.player1Id;

      if (winner === next.wbWinnerId) {
        // WB-Sieger bleibt ungeschlagen -> direkt Turniersieg
        next.placements[1] = winner;
        next.placements[2] = loser;
        next.isFinished = true;
      } else {
        // LB-Sieger hat das 1. Finale gewonnen -> 2. Entscheidungsspiel (Bracket Reset)
        next.resetFinal = {
          id: 'dk-reset-final',
          player1Id: next.wbWinnerId!,
          player2Id: next.lbWinnerId!,
          winnerId: null,
          isBye: false,
          label: 'Entscheidungsspiel (2. Finale)',
        };
      }
    }
    return next;
  }

  // 3. Aktuelle WB-Runde prüfen & ggf. weiterschalten
  const lastWb = next.wbRounds[next.wbRounds.length - 1];
  if (!next.wbWinnerId && isRoundComplete(lastWb)) {
    const { winners, losers } = extractRoundOutcomes(lastWb);

    // WB-Verlierer für LB vormerken, falls diese WB-Runde noch nicht eingespeist wurde
    if (next.fedWbRoundCount < next.wbRounds.length) {
      next.pendingWbLosers = losers;
      next.fedWbRoundCount = next.wbRounds.length;
    }

    if (winners.filter(Boolean).length === 1) {
      next.wbWinnerId = winners.find((w) => w !== null) ?? null;
    } else if (winners.length >= 2) {
      const nextWbNum = next.wbRounds.length + 1;
      const { matches } = pairSlots(`wb-r${nextWbNum}`, winners);
      if (matches.length > 0) {
        next.wbRounds.push({
          roundNumber: nextWbNum,
          name: matches.length === 1 ? 'Winner-Finale' : `Winner-Runde ${nextWbNum}`,
          matches,
        });
      }
    }
  }

  // 4. Loser-Bracket fortschalten
  const lastLb = next.lbRounds[next.lbRounds.length - 1];
  const lbReady = next.lbRounds.length === 0 || isRoundComplete(lastLb);

  if (!next.lbWinnerId && lbReady) {
    // Falls eine LB-Runde gerade beendet wurde, deren Sieger und Platzierungen erfassen
    if (lastLb && next.lbRounds.length > 0) {
      const { winners, losers } = extractRoundOutcomes(lastLb);
      const realLosers = losers.filter((id): id is string => id !== null);
      const realWinners = winners.filter((id): id is string => id !== null);

      // Platz 3 & 4 aus LB-Finale / LB-Halbfinale festhalten
      if (lastLb.matches.length === 1 && realWinners.length === 1 && next.pendingWbLosers.length === 0 && next.wbWinnerId) {
        next.lbWinnerId = realWinners[0];
        if (realLosers[0]) next.placements[3] = realLosers[0];
      } else {
        if (realWinners.length === 2 && next.pendingWbLosers.length === 0 && next.wbWinnerId) {
          if (realLosers[0] && !next.placements[4]) next.placements[4] = realLosers[0];
        } else if (realWinners.length === 1 && next.pendingWbLosers.length > 0) {
          if (realLosers[0] && !next.placements[4]) next.placements[4] = realLosers[0];
        } else if (realWinners.length === 1 && realLosers.length === 1 && next.wbWinnerId && next.pendingWbLosers.length === 0) {
          next.lbWinnerId = realWinners[0];
          next.placements[3] = realLosers[0];
        }
      }

      next.lbSurvivors = winners;
    }

    // Nächste LB-Runde erzeugen, sofern LB-Sieger noch nicht feststeht
    if (!next.lbWinnerId) {
      const realSurvivors = next.lbSurvivors.filter((id): id is string => id !== null);
      const realPending = next.pendingWbLosers.filter((id): id is string => id !== null);

      if (next.lbRounds.length === 0 && realPending.length > 0) {
        // LB Runde 1 aus den WB-R1-Verlierern
        const { matches } = pairSlots('lb-r1', next.pendingWbLosers);
        next.pendingWbLosers = [];
        if (matches.length > 0) {
          next.lbRounds.push({
            roundNumber: 1,
            name: 'Loser-Runde 1',
            matches,
          });
        } else if (realPending.length === 1) {
          next.lbSurvivors = [realPending[0]];
        }
      } else if (realSurvivors.length > 0 && realPending.length > 0 && realSurvivors.length <= realPending.length) {
        // Drop-in-Runde: LB-Überlebende gegen gespiegelte WB-Verlierer
        const reversedPending = [...realPending].reverse();
        const combined: Array<string | null> = [];
        const maxLen = Math.max(realSurvivors.length, reversedPending.length);
        for (let i = 0; i < maxLen; i++) {
          combined.push(realSurvivors[i] ?? null);
          combined.push(reversedPending[i] ?? null);
        }
        const nextLbNum = next.lbRounds.length + 1;
        const { matches } = pairSlots(`lb-r${nextLbNum}`, combined);
        next.pendingWbLosers = [];
        if (matches.length > 0) {
          const isLbFinal = matches.length === 1 && Boolean(next.wbWinnerId);
          next.lbRounds.push({
            roundNumber: nextLbNum,
            name: isLbFinal ? 'Loser-Finale' : `Loser-Runde ${nextLbNum}`,
            matches,
          });
        }
      } else if (realSurvivors.length >= 2) {
        // Konsolidierungs-Runde innerhalb LB
        const nextLbNum = next.lbRounds.length + 1;
        const { matches } = pairSlots(`lb-r${nextLbNum}`, realSurvivors);
        if (matches.length > 0) {
          const isLbFinal = matches.length === 1 && Boolean(next.wbWinnerId) && realPending.length === 0;
          next.lbRounds.push({
            roundNumber: nextLbNum,
            name: isLbFinal ? 'Loser-Finale' : `Loser-Runde ${nextLbNum}`,
            matches,
          });
        }
      } else if (realSurvivors.length === 1 && realPending.length === 0 && next.wbWinnerId) {
        // Sonderfall z. B. bei 3 oder 4 Spielern: einziger LB-Überlebender zieht ins Grand Final ein
        next.lbWinnerId = realSurvivors[0];
      }
    }
  }

  // 5. Grand Final ansetzen, sobald WB-Sieger und LB-Sieger feststehen
  if (next.wbWinnerId && next.lbWinnerId && !next.grandFinal) {
    next.grandFinal = {
      id: 'dk-grand-final',
      player1Id: next.wbWinnerId,
      player2Id: next.lbWinnerId,
      winnerId: null,
      isBye: false,
      label: 'Grand Final (WB-Sieger vs. LB-Sieger)',
    };
  }

  return next;
}
