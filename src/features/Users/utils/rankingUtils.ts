// [2026-12-10] [16:31] - UX-HELPER: 'formatActivePeriodsSummary' ergänzt (kompakte Anzeige der vereinsweit aktiven Halbserie inkl. Differenzierung falls Erwachsene und Jugend auf unterschiedlichen Halbserien stehen).
// [2026-12-09] [15:49] - REFACTOR & BUGFIX: Vereinfachung auf eine zentrale aktive Rangliste ('getActiveRankingPeriod', 'buildRankingBatchUpdates') für alle App-Sortierungen + Historien-Archiv im Ranglisten-Modal; Kantenfall abgemeldeter Spieler beim Wechsel auf eine neue Halbserie (striktes Leeren des aktiven Rangs bei Erhalt der Vorrunden-Historie) behoben.
// [2026-12-09] [11:14] - FEATURE: Halbjahres-Ranglisten-Architektur ('YYYY-YYYY_VR' / 'YYYY-YYYY_RR', z. B. 'Vorrunde 26/27', 'Rückrunde 26/27') mit verlustfreier Bestandsdaten-Migration ('2026-2027_VR') und Perioden-Abgleich ergänzt.
// [2026-11-25] - UX-IMPROVEMENT: Nachname + Vornamen-Teilwort-Matching ergänzt (z. B. "Hans Jörg Herlan" <-> "Jörg Herlan").
// [2026-11-25] - FEATURE: Zentrale Ranglisten-Logik (numerische Sortierung 1.1 < 2.1 < 10.1, Team-Kategorie-Erkennung für Erwachsene/Jugend sowie Copy-Paste-Parser für click-TT Meldungen).
// src/features/Users/utils/rankingUtils.ts
import type { Helper, Team } from '../../../core/types/models';

export type RankingCategory = 'ADULT' | 'YOUTH';
export type RankingSortMode = 'ADULT' | 'YOUTH' | 'COMBINED';
export type RankingHalfSeries = 'VR' | 'RR';
export type RankingPeriodKey = string;

/** Bestehende Ränge ohne Perioden-Map stammen aus der Einführung in der Vorrunde 2026/27. */
export const LEGACY_INITIAL_PERIOD: RankingPeriodKey = '2026-2027_VR';

export interface ParsedRankEntry {
  rank: string;
  name: string;
}

export interface RankMatchPreviewItem {
  rank: string;
  rawName: string;
  matchedHelper?: Helper;
  previousRank?: string;
  comparisonRank?: string;
  status: 'NEW' | 'CHANGED' | 'UNCHANGED' | 'UNMATCHED';
}

export interface ParsedPeriodKey {
  startYear: number;
  endYear: number;
  half: RankingHalfSeries;
}

export interface ActiveRankingPeriods {
  adultPeriod?: RankingPeriodKey;
  youthPeriod?: RankingPeriodKey;
}

export interface CategoryRankingUpdateStep {
  category: RankingCategory;
  /** Optionale Rang-Änderungen innerhalb einer Ziel-Halbserie (`null` entfernt den Spieler aus dieser Halbserie). */
  periodUpdates?: {
    periodKey: RankingPeriodKey;
    rankByHelperId: Map<string, string | null>;
  };
  /** Wenn `true`, wird `periodUpdates.periodKey` gleichzeitig als neue aktuelle Rangliste aktiviert. */
  activateUpdatedPeriod?: boolean;
  /** Explizite Wahl der aktiven Halbserie (z. B. beim manuellen Umschalten oder nach Löschen der aktiven Liste). */
  explicitActivePeriod?: RankingPeriodKey | null;
}

/** Parst einen Perioden-Schlüssel wie "2026-2027_VR" oder "2026-2027_RR". */
export const parsePeriodKey = (key?: string): ParsedPeriodKey | null => {
  if (!key) return null;
  const m = /^(\d{4})-(\d{4})_(VR|RR)$/.exec(key.trim());
  if (!m) return null;
  const startYear = parseInt(m[1], 10);
  const endYear = parseInt(m[2], 10);
  const half = m[3] as RankingHalfSeries;
  if (Number.isNaN(startYear) || Number.isNaN(endYear)) return null;
  return { startYear, endYear, half };
};

/** Chronologische Sortierung zweier Perioden-Schlüssel (Vorrunde vor Rückrunde desselben Spieljahres). */
export const comparePeriodKeys = (a: RankingPeriodKey, b: RankingPeriodKey): number => {
  const pa = parsePeriodKey(a);
  const pb = parsePeriodKey(b);
  if (!pa && !pb) return a.localeCompare(b);
  if (!pa) return -1;
  if (!pb) return 1;
  if (pa.startYear !== pb.startYear) return pa.startYear - pb.startYear;
  if (pa.half === pb.half) return 0;
  return pa.half === 'VR' ? -1 : 1;
};

/** Formatiert z. B. "2026-2027_VR" einheitlich für Erwachsene & Jugend als "Vorrunde 26/27". */
export const formatPeriodLabel = (key: RankingPeriodKey): string => {
  const parsed = parsePeriodKey(key);
  if (!parsed) return key;
  const yy1 = String(parsed.startYear).slice(-2);
  const yy2 = String(parsed.endYear).slice(-2);
  const prefix = parsed.half === 'RR' ? 'Rückrunde' : 'Vorrunde';
  return `${prefix} ${yy1}/${yy2}`;
};

/** Kurzform z. B. "VR 26/27" oder "RR 26/27". */
export const formatPeriodShortLabel = (key: RankingPeriodKey): string => {
  const parsed = parsePeriodKey(key);
  if (!parsed) return key;
  const yy1 = String(parsed.startYear).slice(-2);
  const yy2 = String(parsed.endYear).slice(-2);
  return `${parsed.half} ${yy1}/${yy2}`;
};

/**
 * Formatiert die aktuell aktivierte Vereins-Rangliste für Header & Toolbars:
 * - Identische Halbserie (oder nur eine Kategorie befüllt): "Vorrunde 26/27" (bzw. "VR 26/27" bei shortMode=true)
 * - Abweichende Halbserien zwischen Erwachsenen & Jugend: "Erw. RR 26/27 · Jug. VR 26/27"
 */
export const formatActivePeriodsSummary = (
  activePeriods: ActiveRankingPeriods,
  shortMode = false
): string => {
  const { adultPeriod, youthPeriod } = activePeriods;
  if (!adultPeriod && !youthPeriod) return '';
  const fmt = shortMode ? formatPeriodShortLabel : formatPeriodLabel;
  if (adultPeriod && youthPeriod) {
    if (adultPeriod === youthPeriod) return fmt(adultPeriod);
    return `Erw. ${formatPeriodShortLabel(adultPeriod)} · Jug. ${formatPeriodShortLabel(youthPeriod)}`;
  }
  return fmt((adultPeriod || youthPeriod) as RankingPeriodKey);
};

/** Ermittelt die Halbserie ('VR' | 'RR') eines Kalender-/ICS-Spiels aus Beschreibung oder Datum (für den Rundenwechsel-Assistenten). */
export const detectEventHalfSeries = (event: { startTime: number; description?: string }): RankingHalfSeries => {
  const desc = (event.description || '').toLowerCase();
  if (desc.includes('rückrunde') || desc.includes('rueckrunde')) return 'RR';
  if (desc.includes('vorrunde')) return 'VR';
  const month = new Date(event.startTime).getMonth();
  return month >= 6 ? 'VR' : 'RR';
};

/** Liefert den aktuellen Standard-Periodenschlüssel anhand des heutigen Datums. */
export const getCurrentDefaultPeriodKey = (nowMs: number = Date.now()): RankingPeriodKey => {
  const d = new Date(nowMs);
  const month = d.getMonth();
  const year = d.getFullYear();
  if (month >= 6) {
    return `${year}-${year + 1}_VR`;
  }
  return `${year - 1}-${year}_RR`;
};

/** Parst einen click-TT Rang (z.B. "1.1", "10.3") in ein numerisches Paar [Mannschaft, Position]. */
export const parseRankParts = (rank?: string): [number, number] | null => {
  if (!rank) return null;
  const cleaned = rank.trim().replace(',', '.');
  const match = /^(\d+)(?:\.(\d+))?$/.exec(cleaned);
  if (!match) return null;
  const teamNum = parseInt(match[1], 10);
  const posNum = match[2] ? parseInt(match[2], 10) : 0;
  if (Number.isNaN(teamNum) || Number.isNaN(posNum)) return null;
  return [teamNum, posNum];
};

/**
 * Liefert die bereinigte Perioden-Map eines Mitglieds für Erwachsene oder Jugend.
 * Bestandsdaten ohne 'rankAdultByPeriod'/'rankYouthByPeriod' werden verlustfrei als '2026-2027_VR' interpretiert.
 */
export const getHelperPeriodRankMap = (helper: Helper, category: RankingCategory): Record<string, string> => {
  const rawMap = category === 'YOUTH' ? helper.rankYouthByPeriod : helper.rankAdultByPeriod;
  const legacyRank = category === 'YOUTH' ? helper.rankYouth : helper.rankAdult;

  if (rawMap !== undefined) {
    const clean: Record<string, string> = {};
    Object.entries(rawMap).forEach(([k, v]) => {
      if (v && parseRankParts(v)) {
        clean[k] = v.trim();
      }
    });
    return clean;
  }

  if (legacyRank && parseRankParts(legacyRank)) {
    return { [LEGACY_INITIAL_PERIOD]: legacyRank.trim() };
  }

  return {};
};

/** Alle Perioden, für die in dieser Kategorie mindestens 1 Mitglied einen Rang besitzt (chronologisch sortiert). */
export const getPopulatedPeriods = (helpers: Helper[], category: RankingCategory): RankingPeriodKey[] => {
  const set = new Set<string>();
  (helpers ?? []).forEach(h => {
    const map = getHelperPeriodRankMap(h, category);
    Object.keys(map).forEach(k => set.add(k));
  });
  return Array.from(set).sort(comparePeriodKeys);
};

/** Die zeitlich neueste befüllte Halbserie einer Kategorie (oder undefined, falls noch komplett leer). */
export const getLatestPopulatedPeriod = (helpers: Helper[], category: RankingCategory): RankingPeriodKey | undefined => {
  const populated = getPopulatedPeriods(helpers, category);
  return populated.length > 0 ? populated[populated.length - 1] : undefined;
};

/**
 * Ermittelt die vereinsweit als "Aktuell" aktivierte Halbserie einer Kategorie:
 * - Nutzt vorrangig die explizit gespeicherte Wahl ('activeAdultRankPeriod' / 'activeYouthRankPeriod'), sofern diese befüllt existiert.
 * - Fällt für Bestandsdaten ohne explizite Wahl automatisch auf die zeitlich neueste befüllte Halbserie zurück.
 */
export const getActiveRankingPeriod = (
  helpers: Helper[],
  category: RankingCategory
): RankingPeriodKey | undefined => {
  const populated = getPopulatedPeriods(helpers, category);
  if (populated.length === 0) return undefined;

  const populatedSet = new Set(populated);
  const stats = new Map<string, { count: number; latestTs: number }>();

  (helpers ?? []).forEach(h => {
    const candidate = category === 'YOUTH' ? h.activeYouthRankPeriod : h.activeAdultRankPeriod;
    if (!candidate || !populatedSet.has(candidate)) return;
    const prev = stats.get(candidate) || { count: 0, latestTs: 0 };
    stats.set(candidate, {
      count: prev.count + 1,
      latestTs: Math.max(prev.latestTs, h.lastActivityAt || 0)
    });
  });

  if (stats.size > 0) {
    let bestPeriod: string | undefined;
    let bestTs = -1;
    let bestCount = -1;
    stats.forEach((val, key) => {
      if (val.latestTs > bestTs || (val.latestTs === bestTs && val.count > bestCount)) {
        bestPeriod = key;
        bestTs = val.latestTs;
        bestCount = val.count;
      }
    });
    if (bestPeriod) return bestPeriod;
  }

  return populated[populated.length - 1];
};

/** Liefert beide vereinsweit aktiven Halbserien (Erwachsene & Jugend) gebündelt für Sortierungen & Anzeigen. */
export const getClubActivePeriods = (helpers: Helper[]): ActiveRankingPeriods => ({
  adultPeriod: getActiveRankingPeriod(helpers, 'ADULT'),
  youthPeriod: getActiveRankingPeriod(helpers, 'YOUTH')
});

/** Liefert die im Import-Dropdown auswählbaren Halbserien (vorhandene Historie + aktuelles & nächstes Spieljahr). */
export const getSelectablePeriods = (
  helpers: Helper[],
  category: RankingCategory,
  includePeriod?: RankingPeriodKey,
  nowMs: number = Date.now()
): RankingPeriodKey[] => {
  const set = new Set<string>(getPopulatedPeriods(helpers, category));
  if (includePeriod && parsePeriodKey(includePeriod)) {
    set.add(includePeriod);
  }

  const d = new Date(nowMs);
  const month = d.getMonth();
  const year = d.getFullYear();
  const currentSeasonStart = month >= 6 ? year : year - 1;

  set.add(`${currentSeasonStart}-${currentSeasonStart + 1}_VR`);
  set.add(`${currentSeasonStart}-${currentSeasonStart + 1}_RR`);
  set.add(`${currentSeasonStart + 1}-${currentSeasonStart + 2}_VR`);
  set.add(`${currentSeasonStart + 1}-${currentSeasonStart + 2}_RR`);

  return Array.from(set).sort(comparePeriodKeys);
};

/**
 * Liest den Rang eines Mitglieds:
 * - Mit `periodKey`: strikt aus genau dieser Halbserie (ist der Spieler dort abgemeldet, liefert die Funktion `undefined` – niemals einen Alt-Rang aus der Vorrunde!).
 * - Ohne `periodKey`: aus der aktuell aktivierten Rangliste (`activeAdultRankPeriod`/`activeYouthRankPeriod` bzw. `rankAdult`/`rankYouth`).
 */
export const getHelperRank = (
  helper: Helper,
  category: RankingCategory,
  periodKey?: RankingPeriodKey
): string | undefined => {
  const map = getHelperPeriodRankMap(helper, category);
  if (periodKey !== undefined) {
    return map[periodKey];
  }
  const explicitActive = category === 'YOUTH' ? helper.activeYouthRankPeriod : helper.activeAdultRankPeriod;
  if (explicitActive) {
    return map[explicitActive];
  }
  const direct = category === 'YOUTH' ? helper.rankYouth : helper.rankAdult;
  return direct && parseRankParts(direct) ? direct.trim() : undefined;
};

const areRankMapsEqual = (a: Record<string, string> | undefined, b: Record<string, string>): boolean => {
  if (!a) return false;
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  return bKeys.every(k => (a[k] || '').trim() === b[k]);
};

/**
 * Berechnet alle geänderten Helper-Dokumente für einen Ranglisten-Import, eine 1-Klick-Übernahme,
 * einen Wechsel der aktiven Halbserie oder das Löschen einer Halbserie.
 *
 * Kantenfall-Schutz ("abgemeldeter Spieler"):
 * Sobald eine neue Halbserie als "Aktuell" aktiviert wird, wird `rankAdult` bzw. `rankYouth` bei ALLEN Mitgliedern
 * strikt gegen diese aktive Halbserie abgeglichen. Ein Spieler aus der Vorrunde, der in der Rückrunde nicht mehr
 * gemeldet ist, behält seinen Vorrunden-Eintrag im Archiv (`rank*ByPeriod`), bekommt aber `rankAdult: ""` gesetzt
 * und steht in allen aktiven Listen ohne Rang am Ende.
 */
export const buildRankingBatchUpdates = (
  helpers: Helper[],
  steps: CategoryRankingUpdateStep[],
  nowMs: number = Date.now()
): Helper[] => {
  let workingHelpers = [...(helpers ?? [])];
  const changedIds = new Set<string>();

  for (const step of steps) {
    const { category, periodUpdates, activateUpdatedPeriod, explicitActivePeriod } = step;
    const tempMaps = new Map<string, Record<string, string>>();
    const populatedSet = new Set<string>();

    workingHelpers.forEach(h => {
      const nextMap = { ...getHelperPeriodRankMap(h, category) };
      if (periodUpdates && periodUpdates.rankByHelperId.has(h.id)) {
        const candidateRank = periodUpdates.rankByHelperId.get(h.id);
        if (candidateRank && parseRankParts(candidateRank)) {
          nextMap[periodUpdates.periodKey] = candidateRank.trim();
        } else {
          delete nextMap[periodUpdates.periodKey];
        }
      }
      tempMaps.set(h.id, nextMap);
      Object.keys(nextMap).forEach(k => populatedSet.add(k));
    });

    const nextPopulated = Array.from(populatedSet).sort(comparePeriodKeys);
    const latestRemaining = nextPopulated.length > 0 ? nextPopulated[nextPopulated.length - 1] : undefined;
    const prevActive = getActiveRankingPeriod(workingHelpers, category);

    let targetActivePeriod: RankingPeriodKey | undefined;
    if (explicitActivePeriod !== undefined) {
      targetActivePeriod =
        explicitActivePeriod && populatedSet.has(explicitActivePeriod)
          ? explicitActivePeriod
          : latestRemaining;
    } else if (activateUpdatedPeriod && periodUpdates) {
      targetActivePeriod = populatedSet.has(periodUpdates.periodKey)
        ? periodUpdates.periodKey
        : latestRemaining;
    } else if (prevActive && populatedSet.has(prevActive)) {
      targetActivePeriod = prevActive;
    } else {
      targetActivePeriod = latestRemaining;
    }

    workingHelpers = workingHelpers.map(h => {
      const nextMap = tempMaps.get(h.id) || {};
      const prevRawMap = category === 'YOUTH' ? h.rankYouthByPeriod : h.rankAdultByPeriod;
      const prevRank = (category === 'YOUTH' ? h.rankYouth : h.rankAdult) || '';
      const prevActiveField = (category === 'YOUTH' ? h.activeYouthRankPeriod : h.activeAdultRankPeriod) || '';

      const nextActiveRank = targetActivePeriod ? (nextMap[targetActivePeriod] || '') : '';
      const hasAnyCategoryData =
        Object.keys(nextMap).length > 0 ||
        Boolean(prevRank) ||
        Boolean(prevActiveField) ||
        Boolean(prevRawMap && Object.keys(prevRawMap).length > 0);

      if (!hasAnyCategoryData) {
        return h;
      }

      const nextActiveField = Object.keys(nextMap).length > 0 && targetActivePeriod ? targetActivePeriod : (targetActivePeriod || '');
      const mapChanged = !areRankMapsEqual(prevRawMap, nextMap);
      const rankChanged = prevRank !== nextActiveRank;
      const activePeriodChanged = prevActiveField !== nextActiveField;

      if (!mapChanged && !rankChanged && !activePeriodChanged) {
        return h;
      }

      changedIds.add(h.id);
      if (category === 'YOUTH') {
        return {
          ...h,
          rankYouthByPeriod: nextMap,
          rankYouth: nextActiveRank,
          activeYouthRankPeriod: nextActiveField,
          lastActivityAt: nowMs
        };
      }
      return {
        ...h,
        rankAdultByPeriod: nextMap,
        rankAdult: nextActiveRank,
        activeAdultRankPeriod: nextActiveField,
        lastActivityAt: nowMs
      };
    });
  }

  return workingHelpers.filter(h => changedIds.has(h.id));
};

/** Synchronisiert manuelle Einzel-Änderungen im Mitglieds-Formular mit der aktuell aktiven Halbserien-Map. */
export const syncManualHelperRankFields = (
  existingHelper: Helper | undefined,
  allHelpers: Helper[],
  manualAdultRank: string,
  manualYouthRank: string
): Pick<
  Helper,
  'rankAdult' | 'rankYouth' | 'rankAdultByPeriod' | 'rankYouthByPeriod' | 'activeAdultRankPeriod' | 'activeYouthRankPeriod'
> => {
  const cleanAdult = parseRankParts(manualAdultRank) ? manualAdultRank.trim() : '';
  const cleanYouth = parseRankParts(manualYouthRank) ? manualYouthRank.trim() : '';

  const activeAdultPeriod = getActiveRankingPeriod(allHelpers, 'ADULT') || (cleanAdult ? getCurrentDefaultPeriodKey() : undefined);
  const activeYouthPeriod = getActiveRankingPeriod(allHelpers, 'YOUTH') || (cleanYouth ? getCurrentDefaultPeriodKey() : undefined);

  const adultMap = existingHelper ? { ...getHelperPeriodRankMap(existingHelper, 'ADULT') } : {};
  if (activeAdultPeriod) {
    if (cleanAdult) adultMap[activeAdultPeriod] = cleanAdult;
    else delete adultMap[activeAdultPeriod];
  }

  const youthMap = existingHelper ? { ...getHelperPeriodRankMap(existingHelper, 'YOUTH') } : {};
  if (activeYouthPeriod) {
    if (cleanYouth) youthMap[activeYouthPeriod] = cleanYouth;
    else delete youthMap[activeYouthPeriod];
  }

  const result: Pick<
    Helper,
    'rankAdult' | 'rankYouth' | 'rankAdultByPeriod' | 'rankYouthByPeriod' | 'activeAdultRankPeriod' | 'activeYouthRankPeriod'
  > = {
    rankAdult: cleanAdult,
    rankYouth: cleanYouth
  };

  if (Object.keys(adultMap).length > 0 || existingHelper?.rankAdultByPeriod !== undefined) {
    result.rankAdultByPeriod = adultMap;
    if (activeAdultPeriod) result.activeAdultRankPeriod = activeAdultPeriod;
  }
  if (Object.keys(youthMap).length > 0 || existingHelper?.rankYouthByPeriod !== undefined) {
    result.rankYouthByPeriod = youthMap;
    if (activeYouthPeriod) result.activeYouthRankPeriod = activeYouthPeriod;
  }

  return result;
};

/** Vergleicht zwei Rang-Strings numerisch (1.1 < 1.2 < 2.1 < 10.1). Fehlendes Feld landet am Ende. */
export const compareRankStrings = (rankA?: string, rankB?: string): number => {
  const partsA = parseRankParts(rankA);
  const partsB = parseRankParts(rankB);
  if (!partsA && !partsB) return 0;
  if (!partsA) return 1;
  if (!partsB) return -1;
  if (partsA[0] !== partsB[0]) return partsA[0] - partsB[0];
  if (partsA[1] !== partsB[1]) return partsA[1] - partsB[1];
  return 0;
};

/** Ermittelt, ob ein Team zur Jugend- oder Erwachsenen-Rangliste gehört (explizit oder per Namensmuster J1/J2/Jugend). */
export const inferTeamRankingCategory = (team?: Pick<Team, 'name' | 'rankingCategory'> | null): RankingCategory => {
  if (team?.rankingCategory === 'YOUTH' || team?.rankingCategory === 'ADULT') {
    return team.rankingCategory;
  }
  const name = (team?.name || '').trim().toLowerCase();
  if (/^j\s*\d+/.test(name) || /jugend|jungen|mädchen|maedchen|u\d{2}/.test(name)) {
    return 'YOUTH';
  }
  return 'ADULT';
};

/** Sortiert zwei Mitglieder nach der aktuell gültigen Vereins-Rangliste (ADULT, YOUTH oder COMBINED). */
export const compareHelpersByRank = (
  a: Helper,
  b: Helper,
  mode: RankingSortMode = 'ADULT',
  activePeriods?: ActiveRankingPeriods
): number => {
  const adultPeriod = activePeriods?.adultPeriod;
  const youthPeriod = activePeriods?.youthPeriod;

  if (mode === 'COMBINED') {
    const rankAAdult = getHelperRank(a, 'ADULT', adultPeriod);
    const rankBAdult = getHelperRank(b, 'ADULT', adultPeriod);
    const aAdult = parseRankParts(rankAAdult);
    const bAdult = parseRankParts(rankBAdult);
    if (aAdult && bAdult) {
      const cmp = compareRankStrings(rankAAdult, rankBAdult);
      if (cmp !== 0) return cmp;
    } else if (aAdult && !bAdult) {
      return -1;
    } else if (!aAdult && bAdult) {
      return 1;
    } else {
      const rankAYouth = getHelperRank(a, 'YOUTH', youthPeriod);
      const rankBYouth = getHelperRank(b, 'YOUTH', youthPeriod);
      const aYouth = parseRankParts(rankAYouth);
      const bYouth = parseRankParts(rankBYouth);
      if (aYouth && bYouth) {
        const cmp = compareRankStrings(rankAYouth, rankBYouth);
        if (cmp !== 0) return cmp;
      } else if (aYouth && !bYouth) {
        return -1;
      } else if (!aYouth && bYouth) {
        return 1;
      }
    }
    return (a.name || '').localeCompare(b.name || '', 'de');
  }

  const primaryPeriod = mode === 'YOUTH' ? youthPeriod : adultPeriod;
  const fallbackPeriod = mode === 'YOUTH' ? adultPeriod : youthPeriod;

  const primaryA = getHelperRank(a, mode === 'YOUTH' ? 'YOUTH' : 'ADULT', primaryPeriod);
  const primaryB = getHelperRank(b, mode === 'YOUTH' ? 'YOUTH' : 'ADULT', primaryPeriod);
  const hasPrimaryA = !!parseRankParts(primaryA);
  const hasPrimaryB = !!parseRankParts(primaryB);

  if (hasPrimaryA && hasPrimaryB) {
    const cmp = compareRankStrings(primaryA, primaryB);
    if (cmp !== 0) return cmp;
    return (a.name || '').localeCompare(b.name || '', 'de');
  }
  if (hasPrimaryA) return -1;
  if (hasPrimaryB) return 1;

  // Fallback auf die jeweils andere aktive Rangliste, falls nur dort ein Rang gepflegt ist
  const fallbackA = getHelperRank(a, mode === 'YOUTH' ? 'ADULT' : 'YOUTH', fallbackPeriod);
  const fallbackB = getHelperRank(b, mode === 'YOUTH' ? 'ADULT' : 'YOUTH', fallbackPeriod);
  const cmpFallback = compareRankStrings(fallbackA, fallbackB);
  if (cmpFallback !== 0) return cmpFallback;

  return (a.name || '').localeCompare(b.name || '', 'de');
};

const normalizePersonName = (raw: string): string => {
  let clean = (raw || '').trim();
  if (clean.includes(',')) {
    const parts = clean.split(',');
    if (parts.length === 2) {
      clean = `${parts[1].trim()} ${parts[0].trim()}`;
    }
  }
  return clean
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/\s+/g, ' ')
    .trim();
};

/** Parst kopierte click-TT-Meldungstabellen (Rang, Q-TTR, Name, Status). */
export const parseClickTtRankingText = (rawText: string): ParsedRankEntry[] => {
  if (!rawText || !rawText.trim()) return [];
  const lines = rawText.split(/\r?\n/);
  const entries: ParsedRankEntry[] = [];
  const seenRanks = new Set<string>();

  const cleanPlayerName = (candidate: string): string => {
    // Entfernt nachgestellte Status-Spalten (RES, SBEM, WES, Nachmeldung ab ...) falls per Leerzeichen statt Tab getrennt
    let name = candidate
      .replace(/\s+(?:RES|SBEM|WES|JES|SPV|A|S|Nachmeldung\b.*)$/i, '')
      .trim();
    // Falls am Anfang versehentlich ein Q-TTR-Wert oder Bindestrich steht
    name = name.replace(/^(?:\d{3,4}|-|–)\s+/, '').trim();
    return name;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // 1. Tab-separiertes Standardformat aus Browser-Copy-Paste: "1.1\t1493\tMax Ertl\t..."
    if (line.includes('\t')) {
      const cols = line.split('\t').map(c => c.trim());
      const rankMatch = /^(\d+\.\d+)$/.exec(cols[0] || '');
      if (rankMatch) {
        const rank = rankMatch[1];
        // Name ist meist Spalte 2 (nach Q-TTR), oder Spalte 1 falls kein Q-TTR vorhanden
        let rawName = '';
        for (let c = 1; c < cols.length; c++) {
          const cell = cols[c];
          if (!cell || /^\d{3,4}$/.test(cell) || cell === '-' || cell === '–') continue;
          if (/^(RES|SBEM|WES|JES|SPV)$/i.test(cell)) continue;
          rawName = cell;
          break;
        }
        const cleanedName = cleanPlayerName(rawName);
        if (cleanedName && !seenRanks.has(rank)) {
          seenRanks.add(rank);
          entries.push({ rank, name: cleanedName });
        }
        continue;
      }
    }

    // 2. Leerzeichen-separiertes Format: "1.1 1493 Max Ertl RES" oder "1.1 Max Ertl"
    const spaceMatch = /^(\d+\.\d+)\s+(?:(?:\d{3,4}|-|–)\s+)?(.+)$/.exec(line);
    if (spaceMatch) {
      const rank = spaceMatch[1];
      const cleanedName = cleanPlayerName(spaceMatch[2]);
      if (cleanedName && !/^(Q-TTR|Name|Status)$/i.test(cleanedName) && !seenRanks.has(rank)) {
        seenRanks.add(rank);
        entries.push({ rank, name: cleanedName });
      }
      continue;
    }

    // 3. Mehrzeiliges Copy-Paste (Rang alleine auf Zeile, darunter Q-TTR und Name)
    if (/^(\d+\.\d+)$/.test(line)) {
      const rank = line;
      let rawName = '';
      for (let lookahead = 1; lookahead <= 3 && i + lookahead < lines.length; lookahead++) {
        const nextLine = lines[i + lookahead].trim();
        if (!nextLine || /^\d{3,4}$/.test(nextLine) || nextLine === '-' || nextLine === '–') continue;
        if (/^\d+\.\d+$/.test(nextLine)) break;
        rawName = nextLine;
        break;
      }
      const cleanedName = cleanPlayerName(rawName);
      if (cleanedName && !seenRanks.has(rank)) {
        seenRanks.add(rank);
        entries.push({ rank, name: cleanedName });
      }
    }
  }

  return entries.sort((a, b) => compareRankStrings(a.rank, b.rank));
};

/** Gleicht geparste Einträge gegen vorhandene Mitglieder (helpers) für eine Ziel-Halbserie ab. */
export const matchRankingEntriesToHelpers = (
  entries: ParsedRankEntry[],
  helpers: Helper[],
  category: RankingCategory,
  targetPeriod?: RankingPeriodKey,
  comparisonPeriod?: RankingPeriodKey
): RankMatchPreviewItem[] => {
  const helperByNormName = new Map<string, Helper>();
  const helpersByLastName = new Map<string, Helper[]>();

  helpers.forEach(h => {
    const norm = normalizePersonName(h.name || '');
    if (!norm) return;
    helperByNormName.set(norm, h);
    const tokens = norm.split(' ');
    const lastName = tokens[tokens.length - 1];
    if (lastName) {
      const list = helpersByLastName.get(lastName) || [];
      list.push(h);
      helpersByLastName.set(lastName, list);
    }
  });

  const findFuzzyMatch = (normEntry: string): Helper | undefined => {
    const exact = helperByNormName.get(normEntry);
    if (exact) return exact;

    const entryTokens = normEntry.split(' ').filter(Boolean);
    if (entryTokens.length < 2) return undefined;
    const entryLastName = entryTokens[entryTokens.length - 1];
    const entryFirstTokens = entryTokens.slice(0, -1);

    const candidates = helpersByLastName.get(entryLastName) || [];
    const matchingCandidates = candidates.filter(candidate => {
      const candTokens = normalizePersonName(candidate.name || '').split(' ').filter(Boolean);
      if (candTokens.length < 2) return false;
      const candFirstTokens = candTokens.slice(0, -1);
      // Mindestens ein Vorname-Wort stimmt exakt überein (z.B. "Hans Jörg Herlan" <-> "Jörg Herlan")
      return entryFirstTokens.some(t => candFirstTokens.includes(t));
    });

    return matchingCandidates.length === 1 ? matchingCandidates[0] : undefined;
  };

  return entries.map(entry => {
    const normEntry = normalizePersonName(entry.name);
    const matched = findFuzzyMatch(normEntry);
    if (!matched) {
      return {
        rank: entry.rank,
        rawName: entry.name,
        status: 'UNMATCHED'
      };
    }

    const previousRank = targetPeriod ? getHelperRank(matched, category, targetPeriod) : getHelperRank(matched, category);
    const comparisonRank = comparisonPeriod ? getHelperRank(matched, category, comparisonPeriod) : previousRank;

    let status: RankMatchPreviewItem['status'] = 'NEW';
    if (previousRank === entry.rank) {
      status = 'UNCHANGED';
    } else if (previousRank) {
      status = 'CHANGED';
    }

    return {
      rank: entry.rank,
      rawName: entry.name,
      matchedHelper: matched,
      previousRank,
      comparisonRank,
      status
    };
  });
};
// --- END OF FILE ---
