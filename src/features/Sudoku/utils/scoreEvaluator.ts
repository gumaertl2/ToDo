// src/features/Sudoku/utils/scoreEvaluator.ts
// [2026-12-26] - FEATURE: 3er-Spielerlimit in der Vereins-Hall-of-Fame + persönliche Top-10-Auswertung ('personalRank', 'isPersonalOnly') integriert.
// [2026-12-15] - FEATURE: Hall-of-Fame-Sperre im Üben-Modus, sobald Lern-Coach, Fehler oder Hilfen genutzt wurden.
// [2026-10-24] - FEATURE: 2-Klassen-Wertung ('Ohne Hilfe schlägt immer Mit Hilfe') in die Rang- und Medaillen-Berechnung integriert.
// [2026-10-23] - BUGFIX: Null-Safing für optionales 'timeInSeconds' im ArcadeScore hinzugefügt, um Build-Fehler zu beheben.
// [2026-10-23] - FEATURE: Logik-Engine für Sudoku Gamification (Rang-Berechnung & Motivations-Sprüche).
import type { ArcadeScore } from '../../../core/types/models';

export interface EvaluationResult {
  rank: number;
  rawRank: number;
  medal: 'gold' | 'silver' | 'bronze' | null;
  message: string;
  canRetroactivelySave: boolean;
  isPersonalOnly?: boolean;
}

const MAX_HOF_PER_PLAYER = 3;
const MAX_PERSONAL_SCORES = 10;

const formatShortTime = (totalSeconds: number): string => {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const s = (totalSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const hasUsedHelp = (score: { hintCount?: number; rescueCount?: number }): boolean => {
  return (score.hintCount ?? 0) > 0 || (score.rescueCount ?? 0) > 0;
};

export const evaluateScore = (
  timeInSeconds: number,
  penaltySeconds: number,
  difficulty: 'easy' | 'medium' | 'hard' | 'expert',
  gameMode: 'ranked' | 'practice',
  hasUsedPause: boolean,
  allScores: ArcadeScore[],
  hintCount: number = 0,
  rescueCount: number = 0,
  coachCount: number = 0,
  currentUserId?: string
): EvaluationResult => {
  const currentUsedHelp = hintCount > 0 || rescueCount > 0;

  // 1. Relevante Scores filtern und nach 2-Klassen-Regel sortieren:
  // Klasse 1 (Ohne Hilfe: hintCount=0 & rescueCount=0) steht IMMER vor Klasse 2 (Mit Hilfe), danach zählt die Zeit.
  const allSorted = allScores
    .filter(s => s.game === 'SUDOKU' && s.difficulty === difficulty && !s.isArchived)
    .sort((a, b) => {
      const aHelp = hasUsedHelp(a);
      const bHelp = hasUsedHelp(b);
      if (aHelp !== bHelp) return aHelp ? 1 : -1;
      const diff = (a.timeInSeconds ?? 0) - (b.timeInSeconds ?? 0);
      if (diff !== 0) return diff;
      return (a.date || 0) - (b.date || 0);
    });

  // Persönlichen Rang unter den eigenen bisherigen Läufen bestimmen (1..N)
  const myScores = currentUserId
    ? allSorted.filter((s) => s.userId === currentUserId)
    : [];
  let personalRank = 1;
  for (const s of myScores) {
    const sHelp = hasUsedHelp(s);
    const sTime = s.timeInSeconds ?? 0;
    if (!currentUsedHelp && sHelp) break;
    if (currentUsedHelp === sHelp && timeInSeconds <= sTime) break;
    personalRank++;
  }
  const exceedsOwnTop3 = Boolean(currentUserId && personalRank > MAX_HOF_PER_PLAYER);
  const exceedsOwnTop10 = Boolean(currentUserId && personalRank > MAX_PERSONAL_SCORES);

  // Vereins-Hall-of-Fame: Max. 3 Einträge pro Spieler zulassen
  const countsByUser: Record<string, number> = {};
  const activeScores = allSorted.filter((s) => {
    const key = s.userId || s.userName;
    const count = countsByUser[key] || 0;
    if (count >= MAX_HOF_PER_PLAYER) return false;
    countsByUser[key] = count + 1;
    return true;
  });

  // 2. Echten Rang berechnen (unter Berücksichtigung der 2-Klassen-Regel)
  let rank = 1;
  for (const s of activeScores) {
    const sHelp = hasUsedHelp(s);
    const sTime = s.timeInSeconds ?? 0;

    if (!currentUsedHelp && sHelp) {
      // Aktueller Lauf ist ohne Hilfe und trifft auf ersten Lauf mit Hilfe -> wir stehen davor!
      break;
    }
    if (currentUsedHelp === sHelp && timeInSeconds <= sTime) {
      // Gleiche Klasse (beide ohne oder beide mit Hilfe) und unsere Zeit ist schneller/gleich -> davor!
      break;
    }
    rank++;
  }

  // 3. Potenziellen Rang berechnen (Was-wäre-wenn: komplett ohne Strafen und ohne Hilfe in Klasse 1!)
  const rawTime = Math.max(0, timeInSeconds - penaltySeconds);
  let rawRank = 1;
  for (const s of activeScores) {
    const sHelp = hasUsedHelp(s);
    const sTime = s.timeInSeconds ?? 0;
    if (sHelp) break; // Ohne Hilfe schlägt jeden Lauf mit Hilfe
    if (rawTime <= sTime) break;
    rawRank++;
  }

  // 4. Medaillen-Zuweisung (nur wenn der Lauf auch in die eigenen Top 3 für die Hall of Fame kommt)
  let medal: 'gold' | 'silver' | 'bronze' | null = null;
  if (!exceedsOwnTop3) {
    if (rank === 1) medal = 'gold';
    else if (rank === 2) medal = 'silver';
    else if (rank === 3) medal = 'bronze';
  }

  // 5. Deltas berechnen (Abstand zu Platz 1, 2 und 3)
  const deltaTo1 = activeScores[0] ? Math.max(1, timeInSeconds - (activeScores[0].timeInSeconds ?? 0)) : 0;
  const deltaTo3 = activeScores[2] ? Math.max(1, timeInSeconds - (activeScores[2].timeInSeconds ?? 0)) : 0;

  // 6. Nachrichten generieren
  let message = '';
  let canRetroactivelySave = false;
  let isPersonalOnly = false;

  if (hasUsedPause) {
    message = 'Du hast pausiert. Ohne Pause wärst du auf Platz ' + rank + ' gelandet!';
  } else if (gameMode === 'practice') {
    const isPurePracticeRun = coachCount === 0 && penaltySeconds === 0 && !currentUsedHelp;
    if (!isPurePracticeRun) {
      canRetroactivelySave = false;
      if (coachCount > 0) {
        message = `Sauber gelöst mit dem Lern-Coach (${coachCount}×)! Übungsrunden mit Coach bleiben privat und werden nicht in die Hall of Fame gewertet.`;
      } else {
        message = 'Gutes Training! Da in dieser Übungsrunde Fehler oder Hilfen aufgetreten sind, bleibt sie eine reine Trainingswertung ohne Hall-of-Fame-Eintrag.';
      }
    } else if (!exceedsOwnTop3 && rank <= 10) {
      canRetroactivelySave = true;
      if (rank <= 3) {
        message = `Undercover unterwegs? Deine 'Trainingsrunde' war komplett fehlerfrei sowie ohne Coach und reicht direkt für Platz ${rank}! Sollen wir das offiziell werten?`;
      } else {
        message = `Trainingsweltmeister! Komplett fehlerfrei und ohne Coach reicht diese Zeit auf Anhieb für Platz ${rank}. Sollen wir das Ergebnis in die Hall of Fame eintragen?`;
      }
    } else if (!exceedsOwnTop10 && currentUserId) {
      canRetroactivelySave = true;
      isPersonalOnly = true;
      message = `Starke fehlerfreie Trainingsrunde! Das ist Platz ${personalRank} in deinen persönlichen Top 10 (in der Vereins-Hall-of-Fame stehen bereits deine 3 Bestzeiten). Sollen wir den Lauf speichern?`;
    } else {
      message = `Gutes Training! Für die Top 10 musst du allerdings noch etwas schneller werden.`;
    }
  } else {
    // Ranked Modus
    if (exceedsOwnTop10) {
      const tenthTime = myScores[MAX_PERSONAL_SCORES - 1]?.timeInSeconds ?? timeInSeconds;
      message = `Solide Runde! Für deine persönlichen Top 10 (Platz 10 liegt bei ${formatShortTime(tenthTime)}) hat es diesmal nicht ganz gereicht.`;
    } else if (exceedsOwnTop3) {
      isPersonalOnly = true;
      message = `👤 Starkes Spiel – Platz ${personalRank} in deinen persönlichen Top 10! (In der Vereins-Hall-of-Fame zählen deine 3 noch schnelleren Bestzeiten.)`;
    } else if (penaltySeconds > 0 && rawRank < rank) {
      // Der "Was-wäre-wenn" Motivator
      if (currentUsedHelp) {
        message = `Mit ${hintCount > 0 ? 'Tipp' : 'Rettungsring'} sicher ins Ziel gebracht (Platz ${rank})! Ohne Hilfe und Strafzeit wärst du mit deiner reinen Spielzeit sogar auf Platz ${rawRank} gelandet!`;
      } else if (rawRank <= 3) {
        message = `Zu schnell geklickt! Deine reine Spielzeit war gigantisch. Ohne die ${penaltySeconds} Sekunden Fehlerstrafe wärst du jetzt auf Platz ${rawRank} gelandet. Nächstes Mal mit mehr Schnitt und weniger Fehlern!`;
      } else {
        message = `Deine Tippfehler haben dich ein bisschen Zeit gekostet (wie ein leichter Aufschlagfehler). Ohne Strafzeit hättest du direkt Platz ${rawRank} geholt. Du hast das absolut drauf!`;
      }
    } else {
      // Reguläres Podium & Top 10
      if (rank === 1) {
        message = activeScores.length === 0 
          ? '🏆 Matchball verwandelt! Du bist der erste Vereinsmeister in dieser Schwierigkeitsstufe!'
          : '🏆 Matchball verwandelt! Ein lupenreiner Topspin-Sieg – du bist der neue Vereinsmeister!';
      } else if (rank === 2) {
        message = `🥈 Silber! Was für ein starker Auftritt. Nur noch ${deltaTo1} Sekunden fehlen zum Meistertitel – im nächsten Satz holst du dir Gold!`;
      } else if (rank === 3) {
        message = '🥉 Bronze! Ein echter Kantenball ins Glück. Super Leistung, du hast dir das Treppchen absolut verdient!';
      } else if (rank === 4) {
        message = `Uff! So knapp wie ein Netzroller: Nur ${deltaTo3} Sekunden schneller und du wärst direkt in die Medaillenränge (Platz 3) gerutscht. Das hast du beim nächsten Mal!`;
      } else if (rank <= 10) {
        message = `🏅 Platz ${rank}! Starker Aufschlag, du hast dich offiziell in die Top 10 gespielt. Das Treppchen ist in Sichtweite!`;
      } else {
        message = `Solide Leistung auf Platz ${rank} (gespeichert in deinen Top 10)! Bleib dran, mit ein bisschen Training knackst du bald die Vereins-Top-10.`;
      }
    }
  }

  return {
    rank,
    rawRank,
    medal,
    message,
    canRetroactivelySave,
    isPersonalOnly
  };
};
// --- END OF FILE ---
