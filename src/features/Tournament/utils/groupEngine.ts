// [2026-12-19] [18:25] - FEATURE: Gruppenphase- & K.o.-Engine (Gruppenaufteilung mit optionaler Setzung, Berger-Spielplan, Sortierung Siege->Satzdiff->Direkt, K.o.-Baum inkl. Trostrunde & Platz 3).

import type {
  GroupMatch,
  GroupStanding,
  KnockoutBracket,
  KnockoutMatch,
  KnockoutRound,
  TournamentGroup,
  TournamentPlayer,
} from '../types/tournament';
import { shuffleArray } from './swissEngine';

/** Schlägt eine sinnvolle Gruppenanzahl vor (ca. 3-5 Spieler pro Gruppe) */
export function suggestGroupCount(playerCount: number): number {
  if (playerCount < 6) return 1;
  if (playerCount <= 9) return 2;
  if (playerCount <= 12) return 3;
  if (playerCount <= 20) return 4;
  return Math.max(4, Math.round(playerCount / 4));
}

/** Erzeugt Round-Robin-Paarungen (Berger-Methode) innerhalb einer Gruppe */
function buildRoundRobinMatches(groupId: string, playerIds: string[]): GroupMatch[] {
  if (playerIds.length < 2) return [];
  const list: Array<string | null> = [...playerIds];
  if (list.length % 2 === 1) {
    list.push(null); // Dummy für Spielfrei
  }

  const n = list.length;
  const totalRounds = n - 1;
  const matches: GroupMatch[] = [];
  let matchCounter = 0;

  const rotating = list.slice(1);
  const fixed = list[0];

  for (let round = 1; round <= totalRounds; round++) {
    const roundPlayers = [fixed, ...rotating];
    for (let i = 0; i < n / 2; i++) {
      const p1 = roundPlayers[i];
      const p2 = roundPlayers[n - 1 - i];
      if (p1 !== null && p2 !== null) {
        matches.push({
          id: `${groupId}-r${round}-m${matchCounter++}`,
          roundNumber: round,
          player1Id: p1,
          player2Id: p2,
          winnerId: null,
        });
      }
    }
    // Rotation gegen den Uhrzeigersinn
    const last = rotating.pop()!;
    rotating.unshift(last);
  }

  return matches;
}

/** Verteilt Spieler auf N Gruppen (optional mit Setzung ★ auf Gruppenköpfe) und erzeugt Spielpläne */
export function generateGroups(
  players: TournamentPlayer[],
  groupCount: number,
  useSeeding: boolean
): TournamentGroup[] {
  const safeCount = Math.max(1, Math.min(groupCount, Math.max(1, Math.floor(players.length / 2))));
  const buckets: string[][] = Array.from({ length: safeCount }, () => []);

  if (useSeeding) {
    const seeded = shuffleArray(players.filter((p) => p.isSeeded));
    const unseeded = shuffleArray(players.filter((p) => !p.isSeeded));
    const ordered = [...seeded, ...unseeded];
    // Snake-Verteilung (A, B, C, D, D, C, B, A...) für faire Gruppenstärken
    ordered.forEach((p, idx) => {
      const cycle = Math.floor(idx / safeCount);
      const pos = idx % safeCount;
      const bucketIdx = cycle % 2 === 0 ? pos : safeCount - 1 - pos;
      buckets[bucketIdx].push(p.id);
    });
  } else {
    const shuffled = shuffleArray(players);
    shuffled.forEach((p, idx) => {
      buckets[idx % safeCount].push(p.id);
    });
  }

  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return buckets.map((playerIds, idx) => {
    const id = `grp-${idx}`;
    const name = `Gruppe ${letters[idx] ?? idx + 1}`;
    return {
      id,
      name,
      playerIds,
      matches: buildRoundRobinMatches(id, playerIds),
    };
  });
}

/** Berechnet Gruppentabelle: 1. Siege -> 2. Satzdifferenz -> 3. Direkter Vergleich */
export function calculateGroupStandings(
  group: TournamentGroup,
  allPlayers: TournamentPlayer[]
): GroupStanding[] {
  const playerMap = new Map(allPlayers.map((p) => [p.id, p]));
  const stats = new Map<string, GroupStanding>();

  for (const pid of group.playerIds) {
    const player = playerMap.get(pid);
    if (!player) continue;
    stats.set(pid, {
      player,
      rank: 1,
      played: 0,
      wins: 0,
      losses: 0,
      setsWon: 0,
      setsLost: 0,
      setDiff: 0,
    });
  }

  for (const m of group.matches) {
    if (!m.winnerId) continue;
    const s1 = stats.get(m.player1Id);
    const s2 = stats.get(m.player2Id);
    if (!s1 || !s2) continue;

    s1.played += 1;
    s2.played += 1;
    if (m.winnerId === m.player1Id) {
      s1.wins += 1;
      s2.losses += 1;
    } else {
      s2.wins += 1;
      s1.losses += 1;
    }

    if (typeof m.setsPlayer1 === 'number' && typeof m.setsPlayer2 === 'number') {
      s1.setsWon += m.setsPlayer1;
      s1.setsLost += m.setsPlayer2;
      s2.setsWon += m.setsPlayer2;
      s2.setsLost += m.setsPlayer1;
    }
  }

  for (const s of stats.values()) {
    s.setDiff = s.setsWon - s.setsLost;
  }

  // Direkter Vergleich zwischen zwei Spielern
  const getDirectWinner = (idA: string, idB: string): string | null => {
    const match = group.matches.find(
      (m) =>
        m.winnerId &&
        ((m.player1Id === idA && m.player2Id === idB) ||
          (m.player1Id === idB && m.player2Id === idA))
    );
    return match?.winnerId ?? null;
  };

  const list = Array.from(stats.values());
  list.sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.setDiff !== a.setDiff) return b.setDiff - a.setDiff;
    if (b.setsWon !== a.setsWon) return b.setsWon - a.setsWon;
    const direct = getDirectWinner(a.player.id, b.player.id);
    if (direct === a.player.id) return -1;
    if (direct === b.player.id) return 1;
    return a.player.name.localeCompare(b.player.name, 'de');
  });

  list.forEach((s, idx) => {
    s.rank = idx + 1;
  });

  return list;
}

function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

function getRoundName(matchCount: number, isFinalWithThirdPlace: boolean = false): string {
  if (matchCount === 1 && !isFinalWithThirdPlace) return 'Finale';
  if (matchCount === 2 && isFinalWithThirdPlace) return 'Finale & Spiel um Platz 3';
  if (matchCount === 2) return 'Halbfinale';
  if (matchCount === 4) return 'Viertelfinale';
  if (matchCount === 8) return 'Achtelfinale';
  return `K.-o.-Runde (${matchCount} Spiele)`;
}

/**
 * Erstellt die erste K.-o.-Runde aus einer geordneten Seed-Liste
 * (bei mehr als 2 Spielern inkl. automatischer Freilose auf die nächste 2er-Potenz).
 */
export function buildKnockoutBracket(
  id: 'MAIN' | 'CONSOLATION',
  title: string,
  seededPlayerIds: string[]
): KnockoutBracket | null {
  if (seededPlayerIds.length === 0) return null;

  if (seededPlayerIds.length === 1) {
    return {
      id,
      title,
      rounds: [],
      placements: { 1: seededPlayerIds[0] },
      isFinished: true,
    };
  }

  const size = nextPowerOfTwo(seededPlayerIds.length);
  const slots: Array<string | null> = [...seededPlayerIds];
  while (slots.length < size) {
    slots.push(null);
  }

  // Klassische Überkreuz-Paarung (1 vs. Letzter, 2 vs. Vorletzter, ...)
  const matches: KnockoutMatch[] = [];
  const half = size / 2;
  for (let i = 0; i < half; i++) {
    const p1 = slots[i];
    const p2 = slots[size - 1 - i];
    if (p1 === null && p2 === null) continue;
    const realP1 = p1 ?? p2!;
    const realP2 = p1 !== null ? p2 : null;
    const isBye = realP2 === null;
    matches.push({
      id: `${id}-r1-m${i}`,
      player1Id: realP1,
      player2Id: realP2,
      winnerId: isBye ? realP1 : null,
      isBye,
      label: size === 2 ? 'Finale' : undefined,
    });
  }

  const round1: KnockoutRound = {
    roundNumber: 1,
    name: getRoundName(matches.length, false),
    matches,
  };

  return {
    id,
    title,
    rounds: [round1],
    placements: {},
    isFinished: false,
  };
}

/**
 * Erzeugt die nächste K.-o.-Runde (inkl. Spiel um Platz 3 nach dem Halbfinale)
 * oder schließt den K.-o.-Baum ab.
 */
export function advanceKnockoutBracket(bracket: KnockoutBracket): KnockoutBracket {
  if (bracket.isFinished || bracket.rounds.length === 0) return bracket;

  const lastRound = bracket.rounds[bracket.rounds.length - 1];
  const isComplete = lastRound.matches.every((m) => m.isBye || m.winnerId !== null);
  if (!isComplete) return bracket;

  const nextPlacements = { ...bracket.placements };

  // Fall 1: Letzte Runde war bereits "Finale & Spiel um Platz 3" oder reines "Finale"
  const finalMatch = lastRound.matches.find((m) => m.label === 'Finale');
  const thirdMatch = lastRound.matches.find((m) => m.label === 'Spiel um Platz 3');

  if (finalMatch) {
    if (finalMatch.winnerId) {
      nextPlacements[1] = finalMatch.winnerId;
      if (finalMatch.player2Id) {
        nextPlacements[2] =
          finalMatch.winnerId === finalMatch.player1Id
            ? finalMatch.player2Id
            : finalMatch.player1Id;
      }
    }
    if (thirdMatch && thirdMatch.winnerId) {
      nextPlacements[3] = thirdMatch.winnerId;
      if (thirdMatch.player2Id) {
        nextPlacements[4] =
          thirdMatch.winnerId === thirdMatch.player1Id
            ? thirdMatch.player2Id
            : thirdMatch.player1Id;
      }
    }
    return {
      ...bracket,
      placements: nextPlacements,
      isFinished: true,
    };
  }

  // Sieger & Verlierer der letzten Runde sammeln
  const winners: string[] = [];
  const losers: string[] = [];
  for (const m of lastRound.matches) {
    if (m.isBye) {
      winners.push(m.player1Id);
    } else if (m.winnerId && m.player2Id) {
      winners.push(m.winnerId);
      losers.push(m.winnerId === m.player1Id ? m.player2Id : m.player1Id);
    }
  }

  const nextRoundNum = lastRound.roundNumber + 1;

  // Fall 2: Halbfinale abgeschlossen -> Finale + Spiel um Platz 3 (außer skipThirdPlace)
  if (winners.length === 2) {
    const nextMatches: KnockoutMatch[] = [
      {
        id: `${bracket.id}-r${nextRoundNum}-final`,
        player1Id: winners[0],
        player2Id: winners[1],
        winnerId: null,
        isBye: false,
        label: 'Finale',
      },
    ];

    if (losers.length === 2 && !bracket.skipThirdPlace) {
      nextMatches.push({
        id: `${bracket.id}-r${nextRoundNum}-third`,
        player1Id: losers[0],
        player2Id: losers[1],
        winnerId: null,
        isBye: false,
        label: 'Spiel um Platz 3',
      });
    } else if (losers.length === 1) {
      nextPlacements[3] = losers[0];
    }

    return {
      ...bracket,
      placements: nextPlacements,
      rounds: [
        ...bracket.rounds,
        {
          roundNumber: nextRoundNum,
          name: getRoundName(nextMatches.length, nextMatches.length === 2),
          matches: nextMatches,
        },
      ],
    };
  }

  // Fall 3: Frühere K.-o.-Runden (Viertelfinale, Achtelfinale, ...)
  const nextMatches: KnockoutMatch[] = [];
  for (let i = 0; i < winners.length; i += 2) {
    const p1 = winners[i];
    const p2 = winners[i + 1] ?? null;
    nextMatches.push({
      id: `${bracket.id}-r${nextRoundNum}-m${i / 2}`,
      player1Id: p1,
      player2Id: p2,
      winnerId: p2 === null ? p1 : null,
      isBye: p2 === null,
    });
  }

  return {
    ...bracket,
    rounds: [
      ...bracket.rounds,
      {
        roundNumber: nextRoundNum,
        name: getRoundName(nextMatches.length, false),
        matches: nextMatches,
      },
    ],
  };
}

/**
 * Erstellt aus den abgeschlossenen Gruppen die geordneten Teilnehmerlisten für Hauptrunde & Trostrunde
 * (Überkreuz-Logik: alle Gruppenersten, dann Gruppenzweiten umgekehrt, usw.).
 */
export function buildQualifiersFromGroups(
  groups: TournamentGroup[],
  allPlayers: TournamentPlayer[],
  qualifiersPerGroup: number,
  enableConsolation: boolean
): { mainSeeds: string[]; consolationSeeds: string[] } {
  const standingsByGroup = groups.map((g) => calculateGroupStandings(g, allPlayers));
  const maxGroupSize = Math.max(...standingsByGroup.map((s) => s.length), 0);

  const mainSeeds: string[] = [];
  const consolationSeeds: string[] = [];

  for (let rankIdx = 0; rankIdx < maxGroupSize; rankIdx++) {
    // Bei jedem Rang abwechselnde Gruppenreihenfolge für Überkreuz-Begegnungen (A1 vs B2 etc.)
    const groupIndices =
      rankIdx % 2 === 0
        ? standingsByGroup.map((_, i) => i)
        : standingsByGroup.map((_, i) => standingsByGroup.length - 1 - i);

    for (const gIdx of groupIndices) {
      const entry = standingsByGroup[gIdx]?.[rankIdx];
      if (!entry) continue;
      if (rankIdx < qualifiersPerGroup) {
        mainSeeds.push(entry.player.id);
      } else if (enableConsolation) {
        consolationSeeds.push(entry.player.id);
      }
    }
  }

  return { mainSeeds, consolationSeeds };
}
