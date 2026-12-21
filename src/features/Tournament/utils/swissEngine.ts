// [2026-12-21] [11:20] - BUGFIX: Echte Zufallsauswahl in 'selectByeCandidateOrder' innerhalb gleicher Sieganzahl ergänzt (statt alphabetischer Reihenfolge).
// [2026-12-19] [18:06] - FEATURE: Runde 1 unterstützt optional Setzung ('useSeeding': gesetzte Hälfte gegen ungesetzte Hälfte zufällig gelost).
// [2026-12-19] [17:15] - FEATURE: Schweizer System Auslosungs-Engine (Runde 1 Zufall, Runde 2+ Top-Down + Backtracking + Bottom-Up-Fallback, Mini-K.o. Endspiele, Standings inkl. Siege/Niederlagen/Satzverhältnis).

import type {
  FinalsBracketState,
  PlayerStanding,
  TournamentMatch,
  TournamentPlayer,
  TournamentRound,
} from '../types/tournament';

/** Vorschlag gemäß BTTV-PDF: ceil(log2(N)) + 2 */
export function suggestRoundsCount(playerCount: number): number {
  if (playerCount <= 2) return 1;
  return Math.ceil(Math.log2(playerCount)) + 2;
}

/** Fisher-Yates Shuffle für faire Zufallsauslosungen */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function makeMatchId(roundNumber: number, index: number): string {
  return `r${roundNumber}-m${index}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Berechnet Siege, Niederlagen, Freilose und Satzverhältnis aus allen bisher abgeschlossenen Runden */
export function calculateStandings(
  players: TournamentPlayer[],
  rounds: TournamentRound[],
  finalPlacements: Record<string, number> = {}
): PlayerStanding[] {
  const statsMap = new Map<string, PlayerStanding>();

  for (const p of players) {
    statsMap.set(p.id, {
      player: p,
      rank: 1,
      wins: 0,
      losses: 0,
      byes: 0,
      playedGames: 0,
      setsWon: 0,
      setsLost: 0,
      finalRank: finalPlacements[p.id],
    });
  }

  for (const round of rounds) {
    for (const m of round.matches) {
      if (!m.winnerId) continue;

      if (m.isBye) {
        const s1 = statsMap.get(m.player1Id);
        if (s1) {
          s1.wins += 1;
          s1.byes += 1;
          s1.playedGames += 1;
        }
        continue;
      }

      if (!m.player2Id) continue;
      const s1 = statsMap.get(m.player1Id);
      const s2 = statsMap.get(m.player2Id);

      if (s1 && s2) {
        s1.playedGames += 1;
        s2.playedGames += 1;

        if (m.winnerId === m.player1Id) {
          s1.wins += 1;
          s2.losses += 1;
        } else if (m.winnerId === m.player2Id) {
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
    }
  }

  const list = Array.from(statsMap.values());

  // Sortierung: Falls finalPlacements vorhanden, zuerst nach finalRank, sonst nach Siegen (absteigend)
  list.sort((a, b) => {
    if (a.finalRank !== undefined && b.finalRank !== undefined) {
      return a.finalRank - b.finalRank;
    }
    if (a.finalRank !== undefined) return -1;
    if (b.finalRank !== undefined) return 1;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.player.name.localeCompare(b.player.name, 'de');
  });

  // Aktuellen Rang berechnen (geteilter Rang bei gleicher Sieganzahl ohne Final-Platzierung)
  let currentRank = 1;
  for (let i = 0; i < list.length; i++) {
    if (list[i].finalRank !== undefined) {
      list[i].rank = list[i].finalRank!;
    } else if (i > 0 && list[i - 1].finalRank === undefined && list[i].wins === list[i - 1].wins) {
      list[i].rank = list[i - 1].rank;
    } else {
      list[i].rank = currentRank;
    }
    currentRank = i + 2;
  }

  return list;
}

/** Baut eine Map aller bereits in regulären Schweizer Runden gespielten Gegner */
function buildPlayedOpponentsMap(swissRounds: TournamentRound[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const r of swissRounds) {
    if (r.type !== 'SWISS') continue;
    for (const m of r.matches) {
      if (m.isBye || !m.player2Id) continue;
      if (!map.has(m.player1Id)) map.set(m.player1Id, new Set());
      if (!map.has(m.player2Id)) map.set(m.player2Id, new Set());
      map.get(m.player1Id)!.add(m.player2Id);
      map.get(m.player2Id)!.add(m.player1Id);
    }
  }
  return map;
}

/** Prüft, wie oft jeder Spieler schon ein Freilos hatte */
function buildByeCountMap(swissRounds: TournamentRound[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of swissRounds) {
    if (r.type !== 'SWISS') continue;
    for (const m of r.matches) {
      if (m.isBye) {
        map.set(m.player1Id, (map.get(m.player1Id) ?? 0) + 1);
      }
    }
  }
  return map;
}

/** Runde 1: Reine Zufallsauslosung oder optional Hälfte setzen + andere Hälfte zulosen */
export function drawFirstRound(
  players: TournamentPlayer[],
  useSeeding: boolean = false
): TournamentRound {
  const activePlayers = players.filter((p) => !p.droppedOut);
  const matches: TournamentMatch[] = [];
  let idx = 0;

  if (useSeeding) {
    const seeded = shuffleArray(activePlayers.filter((p) => p.isSeeded));
    const unseeded = shuffleArray(activePlayers.filter((p) => !p.isSeeded));

    // Gesetzte gegen Ungesetzte paaren
    while (seeded.length > 0 && unseeded.length > 0) {
      const p1 = seeded.shift()!;
      const p2 = unseeded.shift()!;
      matches.push({
        id: makeMatchId(1, idx++),
        player1Id: p1.id,
        player2Id: p2.id,
        winnerId: null,
        isBye: false,
      });
    }

    // Restliche Spieler (falls eine Seite größer war) untereinander paaren
    const leftover = shuffleArray([...seeded, ...unseeded]);
    while (leftover.length >= 2) {
      const p1 = leftover.shift()!;
      const p2 = leftover.shift()!;
      matches.push({
        id: makeMatchId(1, idx++),
        player1Id: p1.id,
        player2Id: p2.id,
        winnerId: null,
        isBye: false,
      });
    }

    if (leftover.length === 1) {
      const byePlayer = leftover[0];
      matches.push({
        id: makeMatchId(1, idx++),
        player1Id: byePlayer.id,
        player2Id: null,
        winnerId: byePlayer.id,
        isBye: true,
      });
    }

    return {
      roundNumber: 1,
      type: 'SWISS',
      matches,
    };
  }

  const active = shuffleArray(activePlayers);

  while (active.length >= 2) {
    const p1 = active.shift()!;
    const p2 = active.shift()!;
    matches.push({
      id: makeMatchId(1, idx++),
      player1Id: p1.id,
      player2Id: p2.id,
      winnerId: null,
      isBye: false,
    });
  }

  if (active.length === 1) {
    const byePlayer = active[0];
    matches.push({
      id: makeMatchId(1, idx++),
      player1Id: byePlayer.id,
      player2Id: null,
      winnerId: byePlayer.id,
      isBye: true,
    });
  }

  return {
    roundNumber: 1,
    type: 'SWISS',
    matches,
  };
}

/**
 * Kern-Backtracking für Schweizer Paarung:
 * Versucht alle übergebenen Spieler paarweise ohne Rematch zu matchen.
 * Bevorzugt Gegner mit möglichst geringer Siegdifferenz (entsprechend der Sortierreihenfolge).
 */
function findValidPairing(
  orderedIds: string[],
  winsMap: Map<string, number>,
  playedMap: Map<string, Set<string>>,
  allowRematch: boolean
): Array<[string, string]> | null {
  if (orderedIds.length === 0) return [];
  if (orderedIds.length % 2 !== 0) return null;

  const first = orderedIds[0];
  const rest = orderedIds.slice(1);
  const firstPlayed = playedMap.get(first) ?? new Set<string>();
  const firstWins = winsMap.get(first) ?? 0;

  // Kandidaten sortieren: primär nach kleinstem Siegabstand; innerhalb gleichen Siegabstands zufällig (bereits geshuffelt)
  const candidates = rest
    .filter((cand) => allowRematch || !firstPlayed.has(cand))
    .sort((a, b) => {
      const diffA = Math.abs((winsMap.get(a) ?? 0) - firstWins);
      const diffB = Math.abs((winsMap.get(b) ?? 0) - firstWins);
      return diffA - diffB;
    });

  for (const partner of candidates) {
    const remaining = rest.filter((id) => id !== partner);
    const subResult = findValidPairing(remaining, winsMap, playedMap, allowRematch);
    if (subResult !== null) {
      return [[first, partner], ...subResult];
    }
  }

  return null;
}

/**
 * Wählt bei ungerader aktiver Spielerzahl einen Spieler für das Freilos aus:
 * Möglichst niedrige Sieganzahl und noch kein Freilos gehabt.
 */
function selectByeCandidateOrder(
  activeStandings: PlayerStanding[],
  byeCounts: Map<string, number>
): string[] {
  const minByes = Math.min(...activeStandings.map((s) => byeCounts.get(s.player.id) ?? 0));
  // Innerhalb gleicher Sieganzahl per Zufall mischen, danach von den wenigsten Siegen aufwärts sortieren
  const eligible = shuffleArray(
    activeStandings.filter((s) => (byeCounts.get(s.player.id) ?? 0) === minByes)
  ).sort((a, b) => a.wins - b.wins);

  const others = shuffleArray(
    activeStandings.filter((s) => (byeCounts.get(s.player.id) ?? 0) > minByes)
  ).sort((a, b) => a.wins - b.wins);

  return [...eligible, ...others].map((s) => s.player.id);
}

/**
 * Lost Runde 2 bis N nach vereinfachtem Schweizer System aus:
 * 1. Sortierung nach Siegen (innerhalb gleicher Sieganzahl zufällig).
 * 2. Top-Down-Auslosung ohne Rematch inkl. Runterlosen & Backtracking.
 * 3. Bottom-Up-Fallback: Falls Top-Down zu keiner spielbaren Runde führt,
 *    wird von unten (schlechtester Spieler) nach oben organisiert/ausgelost.
 */
export function drawNextSwissRound(
  players: TournamentPlayer[],
  previousRounds: TournamentRound[],
  nextRoundNumber: number
): { round: TournamentRound; usedBottomUpFallback: boolean; usedRematchFallback: boolean } {
  const swissRounds = previousRounds.filter((r) => r.type === 'SWISS');
  const standings = calculateStandings(players, swissRounds);
  const activeStandings = standings.filter((s) => !s.player.droppedOut);

  const winsMap = new Map<string, number>();
  for (const s of activeStandings) {
    winsMap.set(s.player.id, s.wins);
  }

  const playedMap = buildPlayedOpponentsMap(swissRounds);
  const byeCounts = buildByeCountMap(swissRounds);

  // Innerhalb jeder Sieggruppe zufällig mischen (Top-Down Reihenfolge)
  const groupedByWins = new Map<number, string[]>();
  for (const s of activeStandings) {
    const arr = groupedByWins.get(s.wins) ?? [];
    arr.push(s.player.id);
    groupedByWins.set(s.wins, arr);
  }
  const winLevelsDesc = Array.from(groupedByWins.keys()).sort((a, b) => b - a);
  const topDownIds: string[] = [];
  for (const w of winLevelsDesc) {
    topDownIds.push(...shuffleArray(groupedByWins.get(w)!));
  }

  // Bottom-Up Reihenfolge (schlechteste Spieler zuerst)
  const winLevelsAsc = [...winLevelsDesc].reverse();
  const bottomUpIds: string[] = [];
  for (const w of winLevelsAsc) {
    bottomUpIds.push(...shuffleArray(groupedByWins.get(w)!));
  }

  let chosenPairs: Array<[string, string]> | null = null;
  let byePlayerId: string | null = null;
  let usedBottomUpFallback = false;
  let usedRematchFallback = false;

  const isOdd = activeStandings.length % 2 === 1;
  const byeOrder = isOdd ? selectByeCandidateOrder(activeStandings, byeCounts) : [null];

  // 1. Versuch: Top-Down ohne Rematch
  for (const candidateBye of byeOrder) {
    const pool = candidateBye ? topDownIds.filter((id) => id !== candidateBye) : topDownIds;
    const pairs = findValidPairing(pool, winsMap, playedMap, false);
    if (pairs) {
      chosenPairs = pairs;
      byePlayerId = candidateBye;
      break;
    }
  }

  // 2. Versuch: Bottom-Up-Fallback (vom schlechtesten Spieler nach oben) ohne Rematch
  if (!chosenPairs) {
    for (const candidateBye of byeOrder) {
      const pool = candidateBye ? bottomUpIds.filter((id) => id !== candidateBye) : bottomUpIds;
      const pairs = findValidPairing(pool, winsMap, playedMap, false);
      if (pairs) {
        chosenPairs = pairs;
        byePlayerId = candidateBye;
        usedBottomUpFallback = true;
        break;
      }
    }
  }

  // 3. Absoluter Notfall-Fallback (nur falls bei z. B. zu vielen Runden für wenige Spieler kein rematchfreies Spiel mehr existiert)
  if (!chosenPairs) {
    const candidateBye = byeOrder[0] ?? null;
    const pool = candidateBye ? topDownIds.filter((id) => id !== candidateBye) : topDownIds;
    chosenPairs = findValidPairing(pool, winsMap, playedMap, true) ?? [];
    byePlayerId = candidateBye;
    usedRematchFallback = true;
  }

  const matches: TournamentMatch[] = chosenPairs.map(([p1, p2], idx) => ({
    id: makeMatchId(nextRoundNumber, idx),
    player1Id: p1,
    player2Id: p2,
    winnerId: null,
    isBye: false,
  }));

  if (byePlayerId) {
    matches.push({
      id: makeMatchId(nextRoundNumber, matches.length),
      player1Id: byePlayerId,
      player2Id: null,
      winnerId: byePlayerId,
      isBye: true,
    });
  }

  return {
    round: {
      roundNumber: nextRoundNumber,
      type: 'SWISS',
      matches,
    },
    usedBottomUpFallback,
    usedRematchFallback,
  };
}

/** Erzeugt aus einem Mini-K.-o.-Block die nächste Final-Runde */
function createMatchesFromBracket(
  block: FinalsBracketState,
  roundNumber: number,
  matchStartIdx: number
): TournamentMatch[] {
  const matches: TournamentMatch[] = [];
  let idx = matchStartIdx;

  // Wenn genau 2 Contender um 2 Plätze spielen (Finale oder Spiel um Platz 3)
  if (block.contenderIds.length === 2 && block.targetPlaces.length <= 2) {
    const isTop = block.targetPlaces[0] === 1;
    matches.push({
      id: makeMatchId(roundNumber, idx++),
      player1Id: block.contenderIds[0],
      player2Id: block.contenderIds[1],
      winnerId: null,
      isBye: false,
      finalBracket: isTop ? 'TOP_1_2' : 'PLACE_3_4',
      label: isTop ? 'Endspiel (Platz 1 & 2)' : 'Spiel um Platz 3 & 4',
    });
    return matches;
  }

  // Mini-K.-o. bei 3+ Spielern
  const shuffled = shuffleArray(block.contenderIds);
  const bracketType = block.targetPlaces.includes(1) ? 'TOP_1_4' : 'PLACE_3_4';
  const roundLabelPrefix = block.targetPlaces.includes(1) ? 'Entscheidungsrunde (Platz 1–4)' : 'Entscheidungsrunde (Platz 3–4)';

  let gameNo = 1;
  while (shuffled.length >= 2) {
    const p1 = shuffled.shift()!;
    const p2 = shuffled.shift()!;
    matches.push({
      id: makeMatchId(roundNumber, idx++),
      player1Id: p1,
      player2Id: p2,
      winnerId: null,
      isBye: false,
      finalBracket: bracketType,
      label: `${roundLabelPrefix} – Spiel ${gameNo++}`,
    });
  }

  if (shuffled.length === 1) {
    const byeId = shuffled[0];
    matches.push({
      id: makeMatchId(roundNumber, idx++),
      player1Id: byeId,
      player2Id: null,
      winnerId: byeId,
      isBye: true,
      finalBracket: bracketType,
      label: `${roundLabelPrefix} – Freilos`,
    });
  }

  return matches;
}

/**
 * Prüft nach Abschluss der regulären Schweizer Runden, ob Platz 1–4 eindeutig sind
 * oder ob Endspiele / Mini-K.-o.-Runden benötigt werden.
 */
export function initializeFinalsAfterSwiss(
  players: TournamentPlayer[],
  swissRounds: TournamentRound[],
  nextRoundNumber: number
): {
  isFinished: boolean;
  finalPlacements: Record<string, number>;
  blocks: FinalsBracketState[];
  firstFinalsRound: TournamentRound | null;
} {
  const standings = calculateStandings(players, swissRounds);
  const finalPlacements: Record<string, number> = {};
  const blocks: FinalsBracketState[] = [];

  // Gruppiere Spieler nach Siegen (absteigend)
  const winGroups: Array<{ wins: number; ids: string[] }> = [];
  for (const s of standings) {
    const last = winGroups[winGroups.length - 1];
    if (last && last.wins === s.wins) {
      last.ids.push(s.player.id);
    } else {
      winGroups.push({ wins: s.wins, ids: [s.player.id] });
    }
  }

  let nextRank = 1;
  for (const group of winGroups) {
    if (nextRank > 4) {
      // Ab Platz 5 keine Endspiele mehr: geteilter Platz
      for (const id of group.ids) {
        finalPlacements[id] = nextRank;
      }
      nextRank += group.ids.length;
      continue;
    }

    if (group.ids.length === 1) {
      // Eindeutiger Einzelplatz innerhalb Top 4
      finalPlacements[group.ids[0]] = nextRank;
      nextRank += 1;
    } else {
      // Gleichstand von 2+ Spielern, der in die Top 4 fällt
      const neededPlaces: number[] = [];
      for (let i = 0; i < group.ids.length; i++) {
        const p = nextRank + i;
        if (p <= 4) neededPlaces.push(p);
      }
      blocks.push({
        targetPlaces: neededPlaces,
        contenderIds: [...group.ids],
        consolationIds: [],
        resolvedRanks: {},
      });
      nextRank += group.ids.length;
    }
  }

  if (blocks.length === 0) {
    return {
      isFinished: true,
      finalPlacements,
      blocks: [],
      firstFinalsRound: null,
    };
  }

  const allMatches: TournamentMatch[] = [];
  for (const block of blocks) {
    const blockMatches = createMatchesFromBracket(block, nextRoundNumber, allMatches.length);
    allMatches.push(...blockMatches);
  }

  return {
    isFinished: false,
    finalPlacements,
    blocks,
    firstFinalsRound: {
      roundNumber: nextRoundNumber,
      type: 'FINALS',
      matches: allMatches,
    },
  };
}

/**
 * Wertet eine abgeschlossene Finalrunde aus und erzeugt bei Bedarf die nächste Mini-K.-o.-Runde
 * (z. B. Finale + Spiel um Platz 3 nach Halbfinals), bis Platz 1-4 komplett feststehen.
 */
export function advanceFinalsRound(
  currentBlocks: FinalsBracketState[],
  currentPlacements: Record<string, number>,
  lastRound: TournamentRound,
  nextRoundNumber: number
): {
  isFinished: boolean;
  finalPlacements: Record<string, number>;
  nextBlocks: FinalsBracketState[];
  nextRound: TournamentRound | null;
} {
  const nextPlacements = { ...currentPlacements };
  const nextBlocks: FinalsBracketState[] = [];
  const nextMatches: TournamentMatch[] = [];

  for (const block of currentBlocks) {
    // Finde alle Matches dieses Blocks in lastRound
    const blockSet = new Set(block.contenderIds);
    const matches = lastRound.matches.filter(
      (m) => blockSet.has(m.player1Id) && (!m.player2Id || blockSet.has(m.player2Id))
    );

    const winners: string[] = [];
    const losers: string[] = [];
    for (const m of matches) {
      if (m.isBye) {
        winners.push(m.player1Id);
      } else if (m.winnerId && m.player2Id) {
        winners.push(m.winnerId);
        losers.push(m.winnerId === m.player1Id ? m.player2Id : m.player1Id);
      }
    }

    // Fall 1: Es gab genau 1 Spiel (z. B. Endspiel um 1/2 oder Spiel um 3/4)
    if (matches.length === 1 && winners.length === 1 && losers.length === 1) {
      const pFirst = block.targetPlaces[0];
      const pSecond = block.targetPlaces[1];
      if (pFirst !== undefined) nextPlacements[winners[0]] = pFirst;
      if (pSecond !== undefined) nextPlacements[losers[0]] = pSecond;
      continue;
    }

    // Fall 2: Mini-K.-o. (3+ Spieler)
    // Wenn 2 Sieger weiterkommen und die Zielplätze 1 & 2 enthalten: Sieger -> Finale (1/2)
    // Wenn genau 2 Verlierer entstanden sind und Platz 3 (und 4) im Block vergeben werden müssen -> eigener Block für Platz 3/4
    if (winners.length >= 2) {
      const topPlaces = block.targetPlaces.filter((p) => p <= 2);
      const lowerPlaces = block.targetPlaces.filter((p) => p >= 3);

      if (topPlaces.length > 0) {
        const winnerBlock: FinalsBracketState = {
          targetPlaces: winners.length === 2 ? [1, 2] : block.targetPlaces,
          contenderIds: winners,
          consolationIds: [],
          resolvedRanks: {},
        };
        nextBlocks.push(winnerBlock);
        nextMatches.push(...createMatchesFromBracket(winnerBlock, nextRoundNumber, nextMatches.length));

        // Verlierer-Auswertung für Platz 3/4
        if (lowerPlaces.length > 0 && losers.length === 1 && winners.length === 2) {
          // 3er-Feld: 1 Freilos + 1 Halbfinale -> der eine Verlierer ist automatisch Platz 3
          nextPlacements[losers[0]] = 3;
        } else if (lowerPlaces.length > 0 && losers.length === 2) {
          // 4er-Feld: 2 Verlierer spielen Spiel um Platz 3 & 4
          const thirdBlock: FinalsBracketState = {
            targetPlaces: lowerPlaces.length >= 2 ? [3, 4] : [3],
            contenderIds: losers,
            consolationIds: [],
            resolvedRanks: {},
          };
          nextBlocks.push(thirdBlock);
          nextMatches.push(...createMatchesFromBracket(thirdBlock, nextRoundNumber, nextMatches.length));
        } else if (lowerPlaces.length > 0 && losers.length > 2) {
          // 5+ Feld: Verlierer spielen Mini-K.-o. um Platz 3/4
          const thirdBlock: FinalsBracketState = {
            targetPlaces: lowerPlaces,
            contenderIds: losers,
            consolationIds: [],
            resolvedRanks: {},
          };
          nextBlocks.push(thirdBlock);
          nextMatches.push(...createMatchesFromBracket(thirdBlock, nextRoundNumber, nextMatches.length));
        }
      } else {
        // Block war nur für Platz 3/4 mit 3+ Spielern
        if (winners.length === 2 && block.targetPlaces.length === 1 && block.targetPlaces[0] === 3) {
          // Nur Platz 3 wird noch gesucht (z. B. 3 Spieler punktgleich auf Platz 3):
          // Sieger der beiden Spiele spielen das Finale um Platz 3; der Verlierer wird 4.
          const thirdBlock: FinalsBracketState = {
            targetPlaces: [3, 4],
            contenderIds: winners,
            consolationIds: [],
            resolvedRanks: {},
          };
          nextBlocks.push(thirdBlock);
          nextMatches.push(...createMatchesFromBracket(thirdBlock, nextRoundNumber, nextMatches.length));
        } else {
          const nextLowerBlock: FinalsBracketState = {
            targetPlaces: block.targetPlaces,
            contenderIds: winners,
            consolationIds: [],
            resolvedRanks: {},
          };
          nextBlocks.push(nextLowerBlock);
          nextMatches.push(...createMatchesFromBracket(nextLowerBlock, nextRoundNumber, nextMatches.length));
        }
      }
    }
  }

  if (nextBlocks.length === 0) {
    return {
      isFinished: true,
      finalPlacements: nextPlacements,
      nextBlocks: [],
      nextRound: null,
    };
  }

  return {
    isFinished: false,
    finalPlacements: nextPlacements,
    nextBlocks,
    nextRound: {
      roundNumber: nextRoundNumber,
      type: 'FINALS',
      matches: nextMatches,
    },
  };
}
