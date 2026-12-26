// src/features/MaxBlock/utils/maxBlockScoreEvaluator.ts
// [2026-12-26] - FEATURE: 3er-Spielerlimit in der Vereins-Hall-of-Fame + persönliche Top-10-Auswertung ('isPersonalOnly', Speichersperre ab eigenem Platz 11).
// [2026-10-23] - FEATURE: Auswertungslogik für MaxBlock Scores (Gamification, Titel, Medaillen).
import type { ArcadeScore } from '../../../core/types/models';

export interface MaxBlockEvaluationResult {
  rank: number;
  medal: 'gold' | 'silver' | 'bronze' | 'none';
  title: string;
  message: string;
  canRetroactivelySave: boolean;
  isPersonalOnly?: boolean;
}

const MAX_HOF_PER_PLAYER = 3;
const MAX_PERSONAL_SCORES = 10;

const isNewRunBehind = (score: number, level: number, lines: number, entry: ArcadeScore): boolean => {
  if (score < (entry.score || 0)) return true;
  if (score === (entry.score || 0) && level < (entry.level || 0)) return true;
  if (score === (entry.score || 0) && level === (entry.level || 0) && lines < (entry.lines || 0)) return true;
  return false;
};

export function evaluateMaxBlockScore(
  score: number,
  level: number,
  lines: number,
  currentLeaderboard: ArcadeScore[],
  currentUserId?: string
): MaxBlockEvaluationResult {
  // Sortiere alle aktiven Einträge (Punkte absteigend, dann Level, dann Linien)
  const allSorted = [...currentLeaderboard].sort((a, b) => {
    if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
    if ((b.level || 0) !== (a.level || 0)) return (b.level || 0) - (a.level || 0);
    if ((b.lines || 0) !== (a.lines || 0)) return (b.lines || 0) - (a.lines || 0);
    return (a.date || 0) - (b.date || 0);
  });

  // Persönlichen Rang unter den eigenen bisherigen Scores bestimmen (1..N)
  const myScores = currentUserId
    ? allSorted.filter((s) => s.userId === currentUserId)
    : [];
  let personalRank = 1;
  for (const entry of myScores) {
    if (isNewRunBehind(score, level, lines, entry)) {
      personalRank++;
    } else {
      break;
    }
  }
  const exceedsOwnTop3 = Boolean(currentUserId && personalRank > MAX_HOF_PER_PLAYER);
  const exceedsOwnTop10 = Boolean(currentUserId && personalRank > MAX_PERSONAL_SCORES);

  // Vereins-Hall-of-Fame: Max. 3 Einträge pro Spieler
  const countsByUser: Record<string, number> = {};
  const sortedLeaderboard = allSorted.filter((entry) => {
    const key = entry.userId || entry.userName;
    const count = countsByUser[key] || 0;
    if (count >= MAX_HOF_PER_PLAYER) return false;
    countsByUser[key] = count + 1;
    return true;
  });

  // Bestimme den virtuellen Rang des neuen Scores in der 3er-gedeckelten Vereinsliste
  let rank = 1;
  for (const entry of sortedLeaderboard) {
    if (isNewRunBehind(score, level, lines, entry)) {
      rank++;
    } else {
      break;
    }
  }

  let medal: 'gold' | 'silver' | 'bronze' | 'none' = 'none';
  let title = '';
  let message = '';
  let isPersonalOnly = false;

  if (exceedsOwnTop10) {
    const tenthScore = myScores[MAX_PERSONAL_SCORES - 1]?.score ?? score;
    title = level >= 5 ? 'Block-Experte' : 'Solide Runde';
    message = `Gutes Spiel! Für deine persönlichen Top 10 (Platz 10 liegt bei ${tenthScore} Pkt) hat es diesmal nicht ganz gereicht.`;
  } else if (exceedsOwnTop3) {
    isPersonalOnly = true;
    title = 'Persönliche Top 10!';
    message = `Starkes Spiel! Das ist Platz ${personalRank} in deinen persönlichen Top 10 (in der Vereins-Hall-of-Fame stehen bereits deine 3 besten Rekorde).`;
  } else if (rank === 1) {
    medal = 'gold';
    title = 'Vereinsmeister';
    message = 'Wahnsinn! Du bist der neue MaxBlock-Vereinsmeister. Die Halle verneigt sich vor dir!';
  } else if (rank === 2) {
    medal = 'silver';
    title = 'Vize-Meister';
    message = 'Knapp am Thron vorbei! Eine fantastische Leistung, die für Platz 2 reicht.';
  } else if (rank === 3) {
    medal = 'bronze';
    title = 'Podest-Stürmer';
    message = 'Starkes Spiel! Du hast dir einen Platz auf dem Treppchen gesichert.';
  } else if (rank <= 10) {
    title = 'Kreisliga-Legende';
    message = `Top 10! Mit Platz ${rank} gehörst du zur absoluten Elite des Vereins.`;
  } else if (level >= 5) {
    isPersonalOnly = Boolean(currentUserId);
    title = 'Block-Experte';
    message = `Platz ${rank} im Verein (Platz ${personalRank} deiner Top 10). Solide Leistung und Level ${level} erreicht!`;
  } else {
    isPersonalOnly = Boolean(currentUserId);
    title = 'Block-Lehrling';
    message = `Platz ${rank} im Verein. Ein guter Anfang! Mit etwas mehr Übung kletterst du weiter nach oben.`;
  }

  // Cloud-Speichern erlauben, solange Score > 0 UND der Lauf in die persönlichen Top 10 passt
  const canRetroactivelySave = score > 0 && !exceedsOwnTop10;

  return {
    rank,
    medal,
    title,
    message,
    canRetroactivelySave,
    isPersonalOnly
  };
}
// --- END OF FILE ---
