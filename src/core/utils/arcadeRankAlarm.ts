// src/core/utils/arcadeRankAlarm.ts
// [2026-12-26] - FEATURE: Opt-in Rang-Alarm für Sudoku & MaxBlock (3-stufig: Aus | Podium 1-3 | Top 10, localStorage-basiert & quotenschonend).
import type { ArcadeScore } from '../types/models';

export type ArcadeRankAlarmMode = 'off' | 'podium' | 'top10';

export type ArcadeDisciplineKey =
  | 'sudoku_easy'
  | 'sudoku_medium'
  | 'sudoku_hard'
  | 'sudoku_expert'
  | 'maxblock';

export type ArcadeRankSnapshot = Partial<Record<ArcadeDisciplineKey, number | null>>;

export interface ArcadeRankDropAlert {
  discipline: ArcadeDisciplineKey;
  disciplineLabel: string;
  game: 'SUDOKU' | 'MAXBLOCK';
  difficulty?: 'easy' | 'medium' | 'hard' | 'expert';
  previousRank: number;
  currentRank: number | null;
  overtakenByName?: string;
}

const MAX_HOF_PER_PLAYER = 3;
const MODE_KEY_PREFIX = 'papatodo_arcade_rank_alarm_mode_';
const SNAPSHOT_KEY_PREFIX = 'papatodo_arcade_rank_snapshot_';

interface DisciplineMeta {
  key: ArcadeDisciplineKey;
  label: string;
  game: 'SUDOKU' | 'MAXBLOCK';
  difficulty?: 'easy' | 'medium' | 'hard' | 'expert';
}

const DISCIPLINES: DisciplineMeta[] = [
  { key: 'sudoku_easy', label: 'Sudoku Leicht', game: 'SUDOKU', difficulty: 'easy' },
  { key: 'sudoku_medium', label: 'Sudoku Mittel', game: 'SUDOKU', difficulty: 'medium' },
  { key: 'sudoku_hard', label: 'Sudoku Schwer', game: 'SUDOKU', difficulty: 'hard' },
  { key: 'sudoku_expert', label: 'Sudoku Experte', game: 'SUDOKU', difficulty: 'expert' },
  { key: 'maxblock', label: 'MaxBlock', game: 'MAXBLOCK' },
];

export const loadArcadeRankAlarmMode = (userId?: string): ArcadeRankAlarmMode => {
  if (!userId) return 'off';
  try {
    const raw = localStorage.getItem(`${MODE_KEY_PREFIX}${userId}`);
    if (raw === 'podium' || raw === 'top10' || raw === 'off') {
      return raw;
    }
  } catch {
    // Fallback
  }
  return 'off';
};

export const saveArcadeRankAlarmMode = (mode: ArcadeRankAlarmMode, userId?: string): void => {
  if (!userId) return;
  try {
    localStorage.setItem(`${MODE_KEY_PREFIX}${userId}`, mode);
  } catch {
    // Ignore storage errors
  }
};

const loadSnapshot = (userId: string): ArcadeRankSnapshot => {
  try {
    const raw = localStorage.getItem(`${SNAPSHOT_KEY_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as ArcadeRankSnapshot;
    }
  } catch {
    // Fallback
  }
  return {};
};

const saveSnapshot = (userId: string, snapshot: ArcadeRankSnapshot): void => {
  try {
    localStorage.setItem(`${SNAPSHOT_KEY_PREFIX}${userId}`, JSON.stringify(snapshot));
  } catch {
    // Ignore storage errors
  }
};

const hasSudokuHelp = (s: ArcadeScore): boolean =>
  (s.hintCount ?? 0) > 0 || (s.rescueCount ?? 0) > 0;

const getClubTop10ForDiscipline = (
  meta: DisciplineMeta,
  sudokuScores: ArcadeScore[],
  maxBlockScores: ArcadeScore[]
): ArcadeScore[] => {
  const sorted: ArcadeScore[] =
    meta.game === 'SUDOKU'
      ? sudokuScores
          .filter((s) => !s.isArchived && s.difficulty === meta.difficulty)
          .sort((a, b) => {
            const aHelp = hasSudokuHelp(a);
            const bHelp = hasSudokuHelp(b);
            if (aHelp !== bHelp) return aHelp ? 1 : -1;
            const diff = (a.timeInSeconds ?? 0) - (b.timeInSeconds ?? 0);
            if (diff !== 0) return diff;
            return (a.date || 0) - (b.date || 0);
          })
      : maxBlockScores
          .filter((s) => !s.isArchived)
          .sort((a, b) => {
            if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
            if ((b.level || 0) !== (a.level || 0)) return (b.level || 0) - (a.level || 0);
            if ((b.lines || 0) !== (a.lines || 0)) return (b.lines || 0) - (a.lines || 0);
            return (a.date || 0) - (b.date || 0);
          });

  const countsByUser: Record<string, number> = {};
  const eligible = sorted.filter((entry) => {
    const key = entry.userId || entry.userName;
    const count = countsByUser[key] || 0;
    if (count >= MAX_HOF_PER_PLAYER) return false;
    countsByUser[key] = count + 1;
    return true;
  });

  return eligible.slice(0, 10);
};

export const computeCurrentUserBestRanks = (
  userId: string,
  sudokuScores: ArcadeScore[],
  maxBlockScores: ArcadeScore[]
): Record<ArcadeDisciplineKey, { rank: number | null; top10: ArcadeScore[] }> => {
  const result = {} as Record<ArcadeDisciplineKey, { rank: number | null; top10: ArcadeScore[] }>;
  for (const meta of DISCIPLINES) {
    const top10 = getClubTop10ForDiscipline(meta, sudokuScores, maxBlockScores);
    const idx = top10.findIndex((s) => s.userId === userId);
    result[meta.key] = {
      rank: idx >= 0 ? idx + 1 : null,
      top10,
    };
  }
  return result;
};

export const acknowledgeArcadeRankSnapshot = (
  userId: string,
  sudokuScores: ArcadeScore[],
  maxBlockScores: ArcadeScore[]
): void => {
  if (!userId) return;
  const current = computeCurrentUserBestRanks(userId, sudokuScores, maxBlockScores);
  const nextSnapshot: ArcadeRankSnapshot = {};
  for (const meta of DISCIPLINES) {
    nextSnapshot[meta.key] = current[meta.key].rank;
  }
  saveSnapshot(userId, nextSnapshot);
};

export const evaluateAndSyncArcadeRankAlerts = (
  userId: string,
  mode: ArcadeRankAlarmMode,
  sudokuScores: ArcadeScore[],
  maxBlockScores: ArcadeScore[]
): ArcadeRankDropAlert[] => {
  if (!userId || mode === 'off') return [];

  const savedSnapshot = loadSnapshot(userId);
  const current = computeCurrentUserBestRanks(userId, sudokuScores, maxBlockScores);
  const nextSnapshot: ArcadeRankSnapshot = { ...savedSnapshot };
  let snapshotChanged = false;
  const alerts: ArcadeRankDropAlert[] = [];

  for (const meta of DISCIPLINES) {
    const { rank: currentRank, top10 } = current[meta.key];

    // Leere Liste (z. B. nach Saison-Reset) -> Basiszustand still auf null setzen
    if (top10.length === 0) {
      if (savedSnapshot[meta.key] !== null) {
        nextSnapshot[meta.key] = null;
        snapshotChanged = true;
      }
      continue;
    }

    // Erstmalige Erfassung dieser Disziplin -> Referenzwert still merken
    if (!(meta.key in savedSnapshot)) {
      nextSnapshot[meta.key] = currentRank;
      snapshotChanged = true;
      continue;
    }

    const previousRank = savedSnapshot[meta.key] ?? null;

    // Neu eingestiegen oder eigenen Bestplatz gehalten/verbessert -> Referenzwert still nachziehen
    if (
      (previousRank === null && currentRank !== null) ||
      (previousRank !== null && currentRank !== null && currentRank <= previousRank)
    ) {
      if (nextSnapshot[meta.key] !== currentRank) {
        nextSnapshot[meta.key] = currentRank;
        snapshotChanged = true;
      }
      continue;
    }

    // Rangverlust festgestellt (previousRank war 1..10, jetzt schlechter oder rausgefallen)
    if (previousRank !== null && (currentRank === null || currentRank > previousRank)) {
      const shouldAlert = mode === 'podium' ? previousRank <= 3 : previousRank <= 10;
      if (shouldAlert) {
        const holderAtOldSpot = top10[previousRank - 1];
        const overtakenByName =
          holderAtOldSpot && holderAtOldSpot.userId !== userId
            ? holderAtOldSpot.userName
            : undefined;

        alerts.push({
          discipline: meta.key,
          disciplineLabel: meta.label,
          game: meta.game,
          difficulty: meta.difficulty,
          previousRank,
          currentRank,
          overtakenByName,
        });
      } else {
        // Außerhalb der gewählten Alarm-Schwelle (z. B. Platz 5 -> 6 bei 'podium') -> still nachziehen
        nextSnapshot[meta.key] = currentRank;
        snapshotChanged = true;
      }
    }
  }

  if (snapshotChanged) {
    saveSnapshot(userId, nextSnapshot);
  }

  return alerts;
};
