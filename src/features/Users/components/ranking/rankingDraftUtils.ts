// [2026-12-10] [15:35] - REFACTOR: Reine Geschäfts-, Validierungs- und Verschiebelogik für den Inline-Ranglisteneditor aus RankingOverviewModal.tsx ausgelagert (strikte Trennung von Logik und UI, 0 'any').
// src/features/Users/components/ranking/rankingDraftUtils.ts
import type { Helper } from '../../../../core/types/models';
import {
  compareRankStrings,
  getHelperRank,
  type RankingCategory,
  type RankingPeriodKey
} from '../../utils/rankingUtils';

export interface ParsedStrictRank {
  canonical: string;
  team: number;
  pos: number;
}

export interface MissingRankGap {
  key: string;
  team: number;
  pos: number;
  label: string;
  contextHint: string;
  /** ID der Zeile, vor der die Lücke in der Tabelle optisch eingeschoben wird */
  anchorBeforeHelperId?: string;
}

export interface DraftDuplicateGroup {
  rank: string;
  helpers: Helper[];
}

export interface RankingDraftValidation {
  invalidHelperIds: Set<string>;
  incompleteAddedIds: Set<string>;
  duplicateHelperIds: Set<string>;
  duplicateGroups: DraftDuplicateGroup[];
  missingGaps: MissingRankGap[];
  occupiedCanonicalSet: Set<string>;
  changedCount: number;
  hardErrorCount: number;
  totalProblemCount: number;
}

/**
 * Strenge Prüfung für manuelle Rang-Eingaben:
 * erfordert zwingend "Mannschaft.Position" >= 1.1 (Komma wird zu Punkt normalisiert).
 */
export const parseStrictRank = (raw?: string): ParsedStrictRank | null => {
  if (!raw) return null;
  const cleaned = raw.trim().replace(',', '.');
  const m = /^(\d+)\.(\d+)$/.exec(cleaned);
  if (!m) return null;
  const team = parseInt(m[1], 10);
  const pos = parseInt(m[2], 10);
  if (Number.isNaN(team) || Number.isNaN(pos) || team < 1 || pos < 1) return null;
  return { canonical: `${team}.${pos}`, team, pos };
};

/**
 * Sortiert die Zeilen-IDs im Inline-Editor nach den aktuell eingetragenen Entwurfs-Rängen:
 * 1. Gültige Ränge numerisch nach Mannschaft & Position
 * 2. Nicht-leere ungültige Eingaben vor komplett leeren (gestrichenen) Zeilen
 * 3. Alphabetischer Fallback nach Spielername
 */
export const sortDraftRowOrderIds = (
  rowOrderIds: string[],
  draftRanks: Record<string, string>,
  helpersById: Map<string, Helper>
): string[] => {
  return [...rowOrderIds].sort((idA, idB) => {
    const rawA = (draftRanks[idA] ?? '').trim();
    const rawB = (draftRanks[idB] ?? '').trim();
    const parsedA = parseStrictRank(rawA);
    const parsedB = parseStrictRank(rawB);

    if (parsedA && parsedB) {
      if (parsedA.team !== parsedB.team) return parsedA.team - parsedB.team;
      if (parsedA.pos !== parsedB.pos) return parsedA.pos - parsedB.pos;
    } else if (parsedA && !parsedB) {
      return -1;
    } else if (!parsedA && parsedB) {
      return 1;
    } else {
      const nonEmptyA = rawA.length > 0;
      const nonEmptyB = rawB.length > 0;
      if (nonEmptyA && !nonEmptyB) return -1;
      if (!nonEmptyA && nonEmptyB) return 1;
    }

    const nameA = helpersById.get(idA)?.name || '';
    const nameB = helpersById.get(idB)?.name || '';
    return nameA.localeCompare(nameB, 'de');
  });
};

/**
 * Schiebt den angeklickten Spieler sowie alle lückenlos anschließenden Plätze
 * STRIKT innerhalb derselben Mannschaft um +1 nach unten (z. B. 2.1 -> 2.2, 2.2 -> 2.3 ...).
 * Andere Mannschaften (1.x, 3.x ...) sowie ein eventueller Duplikat-Partner auf demselben Platz bleiben unberührt.
 */
export const shiftTeamDownFromRowInDraft = (
  prevRanks: Record<string, string>,
  draftRowOrderIds: string[],
  targetHelperId: string
): Record<string, string> => {
  const target = parseStrictRank(prevRanks[targetHelperId]);
  if (!target) return prevRanks;

  const occupiedPositionsInTeam = new Set<number>();
  draftRowOrderIds.forEach(id => {
    if (id === targetHelperId) return;
    const p = parseStrictRank(prevRanks[id]);
    if (p && p.team === target.team) {
      occupiedPositionsInTeam.add(p.pos);
    }
  });

  // Nur lückenlos belegte Folgeplätze innerhalb derselben Mannschaft weiterschieben,
  // damit bei einem internen Platztausch (z. B. alter 2.2 wurde zu 2.1 -> 2.2 ist frei) keine künstliche Lücke bei 2.3 entsteht.
  let cascadeEndPos = target.pos;
  while (occupiedPositionsInTeam.has(cascadeEndPos + 1)) {
    cascadeEndPos += 1;
  }

  const next = { ...prevRanks };
  draftRowOrderIds.forEach(id => {
    const p = parseStrictRank(prevRanks[id]);
    if (!p || p.team !== target.team) return;

    if (id === targetHelperId) {
      next[id] = `${target.team}.${target.pos + 1}`;
    } else if (p.pos >= target.pos + 1 && p.pos <= cascadeEndPos) {
      next[id] = `${p.team}.${p.pos + 1}`;
    }
  });

  return next;
};

/**
 * Lässt nach einer Lücke (z. B. Platz 3.1 fehlt) alle nachfolgenden Spieler
 * STRIKT innerhalb derselben Mannschaft um 1 Platz nach oben aufrücken (3.2 -> 3.1, 3.3 -> 3.2 ...).
 * Nachbar-Mannschaften (z. B. 4.1) bleiben vollständig unberührt.
 */
export const shiftTeamUpIntoGapInDraft = (
  prevRanks: Record<string, string>,
  draftRowOrderIds: string[],
  teamNum: number,
  gapPos: number
): Record<string, string> => {
  const next = { ...prevRanks };
  draftRowOrderIds.forEach(id => {
    const p = parseStrictRank(prevRanks[id]);
    if (!p || p.team !== teamNum) return;
    if (p.pos > gapPos) {
      next[id] = `${p.team}.${p.pos - 1}`;
    }
  });
  return next;
};

/**
 * Prüft alle Entwurfs-Zeilen auf Formatfehler, Duplikate, unvollständige Neu-Aufnahmen und Lücken.
 */
export const validateRankingDraft = (
  draftRowOrderIds: string[],
  draftRanks: Record<string, string>,
  addedInDraftIds: string[],
  helpersById: Map<string, Helper>,
  viewCategory: RankingCategory,
  activePeriod: RankingPeriodKey
): RankingDraftValidation => {
  const invalidHelperIds = new Set<string>();
  const incompleteAddedIds = new Set<string>();
  const byCanonicalRank = new Map<string, Helper[]>();
  const validEntries: { helper: Helper; parsed: ParsedStrictRank }[] = [];
  const addedSet = new Set(addedInDraftIds);

  draftRowOrderIds.forEach(id => {
    const h = helpersById.get(id);
    if (!h) return;
    const raw = (draftRanks[id] ?? '').trim();

    if (raw === '') {
      if (addedSet.has(id)) {
        incompleteAddedIds.add(id);
      }
      return;
    }

    const parsed = parseStrictRank(raw);
    if (!parsed) {
      invalidHelperIds.add(id);
      return;
    }

    validEntries.push({ helper: h, parsed });
    const list = byCanonicalRank.get(parsed.canonical) || [];
    list.push(h);
    byCanonicalRank.set(parsed.canonical, list);
  });

  const duplicateHelperIds = new Set<string>();
  const duplicateGroups: DraftDuplicateGroup[] = [];

  Array.from(byCanonicalRank.entries())
    .sort((a, b) => compareRankStrings(a[0], b[0]))
    .forEach(([rank, list]) => {
      if (list.length > 1) {
        duplicateGroups.push({ rank, helpers: list });
        list.forEach(h => duplicateHelperIds.add(h.id));
      }
    });

  const missingGaps: MissingRankGap[] = [];
  if (validEntries.length > 0) {
    const sortedValid = [...validEntries].sort((a, b) => {
      if (a.parsed.team !== b.parsed.team) return a.parsed.team - b.parsed.team;
      return a.parsed.pos - b.parsed.pos;
    });

    const byTeam = new Map<number, { helper: Helper; parsed: ParsedStrictRank }[]>();
    let maxTeam = 0;
    sortedValid.forEach(entry => {
      maxTeam = Math.max(maxTeam, entry.parsed.team);
      const list = byTeam.get(entry.parsed.team) || [];
      list.push(entry);
      byTeam.set(entry.parsed.team, list);
    });

    for (let t = 1; t <= maxTeam; t++) {
      const teamEntries = byTeam.get(t);
      if (!teamEntries || teamEntries.length === 0) {
        const nextExisting = sortedValid.find(e => e.parsed.team > t);
        missingGaps.push({
          key: `gap-team-${t}`,
          team: t,
          pos: 1,
          label: `Mannschaft ${t} (${t}.1…) fehlt`,
          contextHint: nextExisting
            ? `vor ${nextExisting.parsed.canonical} (${nextExisting.helper.name})`
            : '',
          anchorBeforeHelperId: nextExisting?.helper.id
        });
        continue;
      }

      const occupiedPositions = new Set(teamEntries.map(e => e.parsed.pos));
      const maxPos = Math.max(...Array.from(occupiedPositions));

      for (let p = 1; p <= maxPos; p++) {
        if (!occupiedPositions.has(p)) {
          const prevEntry = [...teamEntries].reverse().find(e => e.parsed.pos < p);
          const nextEntry = teamEntries.find(e => e.parsed.pos > p);
          let contextHint = '';
          if (prevEntry && nextEntry) {
            contextHint = `zwischen ${prevEntry.parsed.canonical} (${prevEntry.helper.name}) und ${nextEntry.parsed.canonical} (${nextEntry.helper.name})`;
          } else if (nextEntry) {
            contextHint = `vor ${nextEntry.parsed.canonical} (${nextEntry.helper.name})`;
          }
          missingGaps.push({
            key: `gap-${t}-${p}`,
            team: t,
            pos: p,
            label: `Platz ${t}.${p} fehlt`,
            contextHint,
            anchorBeforeHelperId: nextEntry?.helper.id
          });
        }
      }
    }
  }

  const changedCount = draftRowOrderIds.filter(id => {
    const h = helpersById.get(id);
    if (!h) return false;
    const orig = getHelperRank(h, viewCategory, activePeriod) || '';
    const raw = (draftRanks[id] ?? '').trim();
    const parsed = parseStrictRank(raw);
    const effective = raw === '' ? '' : parsed ? parsed.canonical : raw;
    return effective !== orig;
  }).length;

  const hardErrorCount = duplicateGroups.length + invalidHelperIds.size + incompleteAddedIds.size;
  const totalProblemCount = hardErrorCount + missingGaps.length;
  const occupiedCanonicalSet = new Set<string>(byCanonicalRank.keys());

  return {
    invalidHelperIds,
    incompleteAddedIds,
    duplicateHelperIds,
    duplicateGroups,
    missingGaps,
    occupiedCanonicalSet,
    changedCount,
    hardErrorCount,
    totalProblemCount
  };
};
// --- END OF FILE ---