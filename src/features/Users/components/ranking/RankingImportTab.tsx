// [2026-12-10] [15:36] - REFACTOR: Kompletter Click-TT Import-Reiter (Erwachsene & Jugend inkl. 1:1-Übernahme, Aktivierungs-Checkbox & manueller Zuordnung) aus RankingOverviewModal.tsx ausgelagert (1:1 Substanz-Erhalt).
// src/features/Users/components/ranking/RankingImportTab.tsx
import React from 'react';
import { Copy } from 'lucide-react';
import type { Helper } from '../../../../core/types/models';
import {
  formatPeriodLabel,
  type RankMatchPreviewItem,
  type RankingCategory,
  type RankingPeriodKey
} from '../../utils/rankingUtils';

interface RankingImportTabProps {
  activateOnImport: boolean;
  onChangeActivateOnImport: (val: boolean) => void;
  importAdultPeriod: RankingPeriodKey;
  onChangeImportAdultPeriod: (period: RankingPeriodKey) => void;
  importYouthPeriod: RankingPeriodKey;
  onChangeImportYouthPeriod: (period: RankingPeriodKey) => void;
  adultPeriodOptions: RankingPeriodKey[];
  youthPeriodOptions: RankingPeriodKey[];
  clubActiveAdultPeriod?: RankingPeriodKey;
  clubActiveYouthPeriod?: RankingPeriodKey;
  adultComparisonPeriod?: RankingPeriodKey;
  youthComparisonPeriod?: RankingPeriodKey;
  countForPeriod: (category: RankingCategory, period: RankingPeriodKey) => number;
  onCopyFromPreviousPeriod: (
    category: RankingCategory,
    sourcePeriod: RankingPeriodKey,
    targetPeriod: RankingPeriodKey
  ) => void;
  isSaving: boolean;
  adultPasteText: string;
  onChangeAdultPasteText: (val: string) => void;
  youthPasteText: string;
  onChangeYouthPasteText: (val: string) => void;
  adultPreview: RankMatchPreviewItem[];
  youthPreview: RankMatchPreviewItem[];
  manualAdultMatches: Record<string, string>;
  onChangeManualAdultMatch: (rank: string, helperId: string) => void;
  manualYouthMatches: Record<string, string>;
  onChangeManualYouthMatch: (rank: string, helperId: string) => void;
  sortedHelperOptions: Helper[];
}

export const RankingImportTab: React.FC<RankingImportTabProps> = ({
  activateOnImport,
  onChangeActivateOnImport,
  importAdultPeriod,
  onChangeImportAdultPeriod,
  importYouthPeriod,
  onChangeImportYouthPeriod,
  adultPeriodOptions,
  youthPeriodOptions,
  clubActiveAdultPeriod,
  clubActiveYouthPeriod,
  adultComparisonPeriod,
  youthComparisonPeriod,
  countForPeriod,
  onCopyFromPreviousPeriod,
  isSaving,
  adultPasteText,
  onChangeAdultPasteText,
  youthPasteText,
  onChangeYouthPasteText,
  adultPreview,
  youthPreview,
  manualAdultMatches,
  onChangeManualAdultMatch,
  manualYouthMatches,
  onChangeManualYouthMatch,
  sortedHelperOptions
}) => {
  const adultExistingCount = countForPeriod('ADULT', importAdultPeriod);
  const youthExistingCount = countForPeriod('YOUTH', importYouthPeriod);

  const adultMatchedCount = adultPreview.filter(i => !!i.matchedHelper).length;
  const adultAllMatched = adultMatchedCount === adultPreview.length;

  const youthMatchedCount = youthPreview.filter(i => !!i.matchedHelper).length;
  const youthAllMatched = youthMatchedCount === youthPreview.length;

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 leading-relaxed">
        <strong>So funktioniert&apos;s:</strong> Wähle die <strong>Ziel-Halbserie</strong> (z. B.{' '}
        <em>Rückrunde 26/27</em>) und füge die Tabelle aus click-TT / myTischtennis unter{' '}
        <em>Mannschaftsmeldungen</em> (
        <kbd className="px-1 py-0.5 bg-white border border-blue-200 rounded">Cmd+C</kbd>) unten ein. Bestehende
        Ranglisten anderer Halbserien (z. B. <em>Vorrunde 26/27</em>) bleiben im Archiv erhalten.
      </div>

      {/* Option: Direkt als aktuelle Rangliste aktivieren vs. nur im Archiv vorbereiten */}
      <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer">
        <input
          type="checkbox"
          checked={activateOnImport}
          onChange={e => onChangeActivateOnImport(e.target.checked)}
          className="mt-0.5 w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 cursor-pointer"
        />
        <div className="text-xs text-emerald-950 leading-snug">
          <span className="font-bold">Direkt als aktuelle Rangliste aktivieren</span>
          <p className="text-emerald-800 mt-0.5">
            {activateOnImport
              ? 'Alle Sortierungen in der App (Mitglieder, Teams, Saisonplanung, Kalender) nutzen sofort diese neue Rangliste; abgemeldete Spieler werden automatisch ohne aktiven Rang ans Ende sortiert.'
              : 'Die Liste wird zunächst nur im Archiv gespeichert – aktuelle Sortierungen und Rundenwechsel-Hinweise ändern sich erst, wenn du sie im Reiter „Ansehen“ aktivierst.'}
          </p>
        </div>
      </label>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* FELD 1: ERWACHSENE */}
        <div className="border border-gray-200 rounded-xl p-3.5 bg-gray-50/50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-blue-900">1. Rangliste Erwachsene</h3>
            <select
              value={importAdultPeriod}
              onChange={e => onChangeImportAdultPeriod(e.target.value)}
              className="text-xs font-bold bg-white border border-blue-200 text-blue-900 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
              title="Ziel-Halbserie für Erwachsene"
            >
              {adultPeriodOptions.map(p => {
                const cnt = countForPeriod('ADULT', p);
                const isClubActive = p === clubActiveAdultPeriod && cnt > 0;
                return (
                  <option key={p} value={p}>
                    {formatPeriodLabel(p)} {cnt > 0 ? `(${cnt}${isClubActive ? ' · Aktuell' : ''})` : '(neu)'}
                  </option>
                );
              })}
            </select>
          </div>

          {adultExistingCount > 0 ? (
            <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              <strong>{formatPeriodLabel(importAdultPeriod)}</strong> enthält bereits {adultExistingCount} Einträge.
              Für eine neue Halbserie oben umschalten.
            </div>
          ) : adultComparisonPeriod ? (
            <div className="flex items-center justify-between gap-2 bg-white border border-blue-200 rounded-lg px-2.5 py-1.5">
              <span className="text-[11px] text-gray-600">Unveränderte Meldung?</span>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => onCopyFromPreviousPeriod('ADULT', adultComparisonPeriod, importAdultPeriod)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:text-blue-900 disabled:opacity-50"
              >
                <Copy className="w-3 h-3" />
                1:1 aus {formatPeriodLabel(adultComparisonPeriod)} übernehmen
              </button>
            </div>
          ) : null}

          {adultPreview.length > 0 && (
            <div className="flex justify-end">
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  adultAllMatched ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {adultMatchedCount} / {adultPreview.length} erkannt
              </span>
            </div>
          )}

          <textarea
            value={adultPasteText}
            onChange={e => onChangeAdultPasteText(e.target.value)}
            rows={5}
            placeholder={
              'Hier Tabelle aus click-TT einfügen...\nz. B.\n1.1\t1493\tMax Ertl\n1.2\t1490\tDirk Klapproth'
            }
            className="w-full p-2.5 text-xs font-mono border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          {adultPreview.length > 0 && (
            <div className="max-h-52 overflow-y-auto border border-gray-200 rounded-lg bg-white divide-y divide-gray-100 text-xs">
              {adultPreview.map((item, idx) => {
                const refRank = item.previousRank ?? item.comparisonRank;
                return (
                  <div key={`a-${idx}`} className="pl-2.5 pr-4 py-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-blue-700 shrink-0">{item.rank}</span>
                      <span className="truncate font-medium text-gray-800">{item.rawName}</span>
                    </div>
                    {item.status === 'UNMATCHED' ? (
                      <select
                        value={manualAdultMatches[item.rank] || ''}
                        onChange={e => onChangeManualAdultMatch(item.rank, e.target.value)}
                        className="max-w-[140px] text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-300 rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-amber-500 shrink-0"
                      >
                        <option value="">Zuordnen…</option>
                        {sortedHelperOptions.map(h => (
                          <option key={h.id} value={h.id}>
                            {h.name}
                          </option>
                        ))}
                      </select>
                    ) : item.status === 'UNCHANGED' ? (
                      <span className="text-[10px] text-gray-400 shrink-0">Unverändert</span>
                    ) : refRank === item.rank ? (
                      <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded shrink-0">
                        Übernahme: {item.rank}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded shrink-0">
                        {refRank ? `${refRank} → ${item.rank}` : `Neu: ${item.rank}`}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* FELD 2: JUGEND */}
        <div className="border border-gray-200 rounded-xl p-3.5 bg-gray-50/50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-purple-900">2. Rangliste Jugend</h3>
            <select
              value={importYouthPeriod}
              onChange={e => onChangeImportYouthPeriod(e.target.value)}
              className="text-xs font-bold bg-white border border-purple-200 text-purple-900 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-purple-400 cursor-pointer"
              title="Ziel-Halbserie für Jugend"
            >
              {youthPeriodOptions.map(p => {
                const cnt = countForPeriod('YOUTH', p);
                const isClubActive = p === clubActiveYouthPeriod && cnt > 0;
                return (
                  <option key={p} value={p}>
                    {formatPeriodLabel(p)} {cnt > 0 ? `(${cnt}${isClubActive ? ' · Aktuell' : ''})` : '(neu)'}
                  </option>
                );
              })}
            </select>
          </div>

          {youthExistingCount > 0 ? (
            <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              <strong>{formatPeriodLabel(importYouthPeriod)}</strong> enthält bereits {youthExistingCount} Einträge.
              Für eine neue Halbserie oben umschalten.
            </div>
          ) : youthComparisonPeriod ? (
            <div className="flex items-center justify-between gap-2 bg-white border border-purple-200 rounded-lg px-2.5 py-1.5">
              <span className="text-[11px] text-gray-600">Unveränderte Meldung?</span>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => onCopyFromPreviousPeriod('YOUTH', youthComparisonPeriod, importYouthPeriod)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 hover:text-purple-900 disabled:opacity-50"
              >
                <Copy className="w-3 h-3" />
                1:1 aus {formatPeriodLabel(youthComparisonPeriod)} übernehmen
              </button>
            </div>
          ) : null}

          {youthPreview.length > 0 && (
            <div className="flex justify-end">
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  youthAllMatched ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {youthMatchedCount} / {youthPreview.length} erkannt
              </span>
            </div>
          )}

          <textarea
            value={youthPasteText}
            onChange={e => onChangeYouthPasteText(e.target.value)}
            rows={5}
            placeholder={
              'Hier Jugend-Tabelle aus click-TT einfügen...\nz. B.\n1.1\t1304\tKorbinian Leitmeier\n1.2\t939\tStefan Kellerer'
            }
            className="w-full p-2.5 text-xs font-mono border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          />

          {youthPreview.length > 0 && (
            <div className="max-h-52 overflow-y-auto border border-gray-200 rounded-lg bg-white divide-y divide-gray-100 text-xs">
              {youthPreview.map((item, idx) => {
                const refRank = item.previousRank ?? item.comparisonRank;
                return (
                  <div key={`y-${idx}`} className="pl-2.5 pr-4 py-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-purple-700 shrink-0">{item.rank}</span>
                      <span className="truncate font-medium text-gray-800">{item.rawName}</span>
                    </div>
                    {item.status === 'UNMATCHED' ? (
                      <select
                        value={manualYouthMatches[item.rank] || ''}
                        onChange={e => onChangeManualYouthMatch(item.rank, e.target.value)}
                        className="max-w-[140px] text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-300 rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-amber-500 shrink-0"
                      >
                        <option value="">Zuordnen…</option>
                        {sortedHelperOptions.map(h => (
                          <option key={h.id} value={h.id}>
                            {h.name}
                          </option>
                        ))}
                      </select>
                    ) : item.status === 'UNCHANGED' ? (
                      <span className="text-[10px] text-gray-400 shrink-0">Unverändert</span>
                    ) : refRank === item.rank ? (
                      <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded shrink-0">
                        Übernahme: {item.rank}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded shrink-0">
                        {refRank ? `${refRank} → ${item.rank}` : `Neu: ${item.rank}`}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
// --- END OF FILE ---