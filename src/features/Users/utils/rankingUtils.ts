// [2026-12-09] [11:14] - FEATURE: Halbjahres-Ranglisten-Architektur ('YYYY-YYYY_VR' / 'YYYY-YYYY_RR', z. B. 'Vorrunde 26/27', 'Rückrunde 26/27') mit automatischer Spieltags-Zuordnung, verlustfreier Bestandsdaten-Migration ('2026-2027_VR') und Perioden-Abgleich ergänzt.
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

/** Ermittelt die Halbserie ('VR' | 'RR') eines Kalender-/ICS-Spiels aus Beschreibung oder Datum. */
export const detectEventHalfSeries = (event: { startTime: number; description?: string }): RankingHalfSeries => {
  const desc = (event.description || '').toLowerCase();
  if (desc.includes('rückrunde') || desc.includes('rueckrunde')) return 'RR';
  if (desc.includes('vorrunde')) return 'VR';
  const month = new Date(event.startTime).getMonth();
  return month >= 6 ? 'VR' : 'RR';
};

/** Ermittelt den exakten Perioden-Schlüssel (z. B. "2026-2027_VR" oder "2026-2027_RR") eines Spiels. */
export const getEventRankingPeriod = (event: { startTime: number; description?: string }): RankingPeriodKey => {
  const date = new Date(event.startTime);
  const month = date.getMonth(); // 0 = Jan, 6 = Jul (Saisonwechsel im Tischtennis)
  const year = date.getFullYear();
  const season = month >= 6 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
  const half = detectEventHalfSeries(event);
  return `${season}_${half}`;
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

/** Liefert die im Dropdown auswählbaren Halbserien (alle vorhandenen Historien-Perioden + aktuelles & nächstes Spieljahr). */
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
 * Löst für einen Ziel-Zeitpunkt (z. B. Kalenderspiel) die anzuzeigende Halbserie auf:
 * - Exakter Treffer, falls diese Halbserie bereits eingespielt ist.
 * - Liegt das Spiel in einer noch NICHT eingespielten Zukunfts-Halbserie, wird auf die zuletzt gültige Liste zurückgefallen.
 * - Wurde eine alte historische Halbserie bewusst gelöscht, bleibt sie ehrlich leer (kein Unterschieben neuerer Listen).
 */
export const resolveEffectivePeriodForTarget = (
  helpers: Helper[],
  category: RankingCategory,
  targetPeriod?: RankingPeriodKey
): RankingPeriodKey | undefined => {
  const populated = getPopulatedPeriods(helpers, category);
  if (!targetPeriod) {
    return populated.length > 0 ? populated[populated.length - 1] : undefined;
  }
  if (populated.includes(targetPeriod)) {
    return targetPeriod;
  }
  const latest = populated.length > 0 ? populated[populated.length - 1] : undefined;
  if (latest && comparePeriodKeys(targetPeriod, latest) > 0) {
    return latest;
  }
  return targetPeriod;
};

/** Liest den Rang eines Mitglieds (entweder für eine konkrete Halbserie oder den aktuell neuesten aktiven Rang). */
export const getHelperRank = (
  helper: Helper,
  category: RankingCategory,
  periodKey?: RankingPeriodKey
): string | undefined => {
  const map = getHelperPeriodRankMap(helper, category);
  if (periodKey) {
    return map[periodKey];
  }
  const keys = Object.keys(map).sort(comparePeriodKeys);
  if (keys.length > 0) {
    return map[keys[keys.length - 1]];
  }
  const direct = category === 'YOUTH' ? helper.rankYouth : helper.rankAdult;
  return direct && parseRankParts(direct) ? direct.trim() : undefined;
};

/**
 * Erzeugt ein aktualisiertes Helper-Objekt nach Setzen/Löschen eines Rangs in einer bestimmten Halbserie
 * und synchronisiert 'rankAdult'/'rankYouth' automatisch mit der neuesten befüllten Halbserie dieses Mitglieds.
 */
export const buildHelperWithUpdatedPeriodRank = (
  helper: Helper,
  category: RankingCategory,
  periodKey: RankingPeriodKey,
  newRank: string | null
): Helper => {
  const nextMap = { ...getHelperPeriodRankMap(helper, category) };
  if (newRank && parseRankParts(newRank)) {
    nextMap[periodKey] = newRank.trim();
  } else {
    delete nextMap[periodKey];
  }

  const remainingKeys = Object.keys(nextMap).sort(comparePeriodKeys);
  const latestRank = remainingKeys.length > 0 ? nextMap[remainingKeys[remainingKeys.length - 1]] : '';

  if (category === 'YOUTH') {
    return {
      ...helper,
      rankYouthByPeriod: nextMap,
      rankYouth: latestRank,
      lastActivityAt: Date.now()
    };
  }

  return {
    ...helper,
    rankAdultByPeriod: nextMap,
    rankAdult: latestRank,
    lastActivityAt: Date.now()
  };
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

/** Sortiert zwei Mitglieder nach Rangliste (ADULT, YOUTH oder COMBINED; optional für eine bestimmte Halbserie). */
export const compareHelpersByRank = (
  a: Helper,
  b: Helper,
  mode: RankingSortMode = 'ADULT',
  periodOptions?: { adultPeriod?: RankingPeriodKey; youthPeriod?: RankingPeriodKey }
): number => {
  const adultPeriod = periodOptions?.adultPeriod;
  const youthPeriod = periodOptions?.youthPeriod;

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

  // Fallback auf die jeweils andere Rangliste, falls nur dort ein Rang gepflegt ist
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

    const previousRank = getHelperRank(matched, category, targetPeriod);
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
