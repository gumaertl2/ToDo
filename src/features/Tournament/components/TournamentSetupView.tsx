// [2026-12-19] [18:10] - FEATURE: Optionaler Setz-Umschalter ('Reiner Zufall' vs. 'Hälfte setzen') inkl. manuellem ★-Toggle pro Spieler in der Teilnehmerliste.
// [2026-12-19] [17:47] - FEATURE: Eingabe für 'Gewinnsätze' (Standard 3) im Turnier-Setup ergänzt.
// [2026-12-19] [17:27] - UX-IMPROVEMENT: Teilnehmerliste kompakter (py-1, 2-spaltig ab Tablet/Desktop) für bessere Übersicht bei 16+ Spielern.
// [2026-12-19] [17:20] - FEATURE: Turnier-Setup-Ansicht mit automatischem Mitglieder-Vorschlag (Aktive/Jugend), Entfernen-Funktion, manueller Eingabe und Rundenanzahl-Vorschlag (x+2).

import React, { useMemo, useState } from 'react';
import { Play, Plus, Shuffle, Star, Trash2, UserCheck, Users } from 'lucide-react';
import type { Helper } from '../../../core/types/models';
import type { MemberSourceGroup, TournamentPlayer } from '../types/tournament';
import { suggestRoundsCount } from '../utils/swissEngine';

interface TournamentSetupViewProps {
  title: string;
  plannedRounds: number;
  winningSets: number;
  useSeeding: boolean;
  players: TournamentPlayer[];
  helpers: Helper[];
  onTitleChange: (title: string) => void;
  onPlannedRoundsChange: (rounds: number) => void;
  onWinningSetsChange: (sets: number) => void;
  onUseSeedingChange: (enabled: boolean) => void;
  onTogglePlayerSeed: (playerId: string) => void;
  onApplySuggestions: (helpers: Helper[], selectedGroups: MemberSourceGroup[]) => void;
  onAddManualPlayer: (name: string) => void;
  onRemovePlayer: (playerId: string) => void;
  onStartFirstRound: () => void;
}

export const TournamentSetupView: React.FC<TournamentSetupViewProps> = ({
  title,
  plannedRounds,
  winningSets,
  useSeeding,
  players,
  helpers,
  onTitleChange,
  onPlannedRoundsChange,
  onWinningSetsChange,
  onUseSeedingChange,
  onTogglePlayerSeed,
  onApplySuggestions,
  onAddManualPlayer,
  onRemovePlayer,
  onStartFirstRound,
}) => {
  const [selectedGroups, setSelectedGroups] = useState<MemberSourceGroup[]>([]);
  const [manualName, setManualName] = useState('');

  const aktivCount = useMemo(
    () => helpers.filter((h) => h.memberStatus === 'AKTIV').length,
    [helpers]
  );
  const jugendCount = useMemo(
    () => helpers.filter((h) => h.memberStatus === 'JUGEND').length,
    [helpers]
  );

  const suggestedRounds = useMemo(
    () => suggestRoundsCount(players.length),
    [players.length]
  );

  const seededCount = useMemo(
    () => players.filter((p) => p.isSeeded).length,
    [players]
  );
  const targetSeedCount = Math.ceil(players.length / 2);

  const toggleGroup = (group: MemberSourceGroup) => {
    const next = selectedGroups.includes(group)
      ? selectedGroups.filter((g) => g !== group)
      : [...selectedGroups, group];
    setSelectedGroups(next);
    onApplySuggestions(helpers, next);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) return;
    onAddManualPlayer(manualName);
    setManualName('');
  };

  return (
    <div className="p-3 sm:p-5 space-y-5 max-w-4xl mx-auto">
      {/* Turniername & Rundenanzahl */}
      <div className="bg-gray-50 rounded-xl p-4 border border-gray-200/80 space-y-4">
        <div className="flex items-center gap-2 text-gray-900 font-bold text-base">
          <Shuffle className="w-5 h-5 text-blue-600 shrink-0" />
          <span>Turnier einrichten (Schweizer System)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Turnier-Titel
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="z. B. Vereinsmeisterschaft 2026"
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Anzahl Runden{' '}
              <span className="text-blue-600 font-normal">
                (Vorschlag: {suggestedRounds})
              </span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={20}
                value={plannedRounds}
                onChange={(e) => onPlannedRoundsChange(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {plannedRounds !== suggestedRounds && players.length >= 2 && (
                <button
                  type="button"
                  onClick={() => onPlannedRoundsChange(suggestedRounds)}
                  className="px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg whitespace-nowrap"
                  title="Empfohlene Rundenanzahl (x + 2) übernehmen"
                >
                  {suggestedRounds} setzen
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Gewinnsätze
            </label>
            <input
              type="number"
              min={1}
              max={5}
              value={winningSets}
              onChange={(e) => onWinningSetsChange(Number(e.target.value) || 3)}
              title="Anzahl der benötigten Gewinnsätze (Standard: 3)"
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Automatischer Vorschlag aus Vereinsmitgliedern */}
      <div className="bg-blue-50/50 rounded-xl p-4 border border-blue-200/70 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <Users className="w-4 h-4 text-blue-600" />
            <span>Spieler-Vorschlag aus Vereinsliste laden</span>
          </div>
          <span className="text-xs text-gray-500">
            Danach einfach abwesende Spieler wieder entfernen
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => toggleGroup('AKTIV')}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
              selectedGroups.includes('AKTIV')
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Aktive ({aktivCount})</span>
          </button>

          <button
            type="button"
            onClick={() => toggleGroup('JUGEND')}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
              selectedGroups.includes('JUGEND')
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Jugend ({jugendCount})</span>
          </button>
        </div>
      </div>

      {/* Manuell Spieler hinzufügen */}
      <form onSubmit={handleManualSubmit} className="flex gap-2">
        <input
          type="text"
          value={manualName}
          onChange={(e) => setManualName(e.target.value)}
          placeholder="Spieler / Gast manuell hinzufügen (Name)..."
          className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={!manualName.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-sm font-semibold rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Hinzufügen</span>
        </button>
      </form>

      {/* Teilnehmerliste */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs sm:text-sm font-bold text-gray-800">
              Teilnehmerliste ({players.length} Spieler)
            </span>
            {players.length % 2 === 1 && players.length > 0 && (
              <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Ungerade → 1 Freilos pro Runde
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {useSeeding && players.length > 0 && (
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                  seededCount === targetSeedCount
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {seededCount} / {targetSeedCount} gesetzt
              </span>
            )}
            <div className="inline-flex items-center rounded-lg border border-gray-300 bg-white p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onUseSeedingChange(false)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  !useSeeding ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Reiner Zufall
              </button>
              <button
                type="button"
                onClick={() => onUseSeedingChange(true)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  useSeeding ? 'bg-amber-500 text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Hälfte setzen
              </button>
            </div>
          </div>
        </div>

        {players.length === 0 ? (
          <div className="p-6 text-center text-sm text-gray-500">
            Noch keine Spieler ausgewählt. Wähle oben „Aktive“ / „Jugend“ als Vorschlag oder füge Spieler manuell hinzu.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-x-4 sm:gap-y-0.5 p-2 max-h-[420px] overflow-y-auto">
            {players.map((p, idx) => (
              <div
                key={p.id}
                className={`px-2.5 py-1 rounded-lg flex items-center justify-between gap-2 transition-colors ${
                  useSeeding && p.isSeeded ? 'bg-amber-50/70' : 'hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {useSeeding && (
                    <button
                      type="button"
                      onClick={() => onTogglePlayerSeed(p.id)}
                      title={p.isSeeded ? 'Gesetzt (klicken zum Abwählen)' : 'Ungesetzt (klicken zum Setzen)'}
                      className={`p-0.5 rounded transition-colors shrink-0 ${
                        p.isSeeded
                          ? 'text-amber-500 hover:text-amber-600'
                          : 'text-gray-300 hover:text-amber-400'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${p.isSeeded ? 'fill-amber-400' : ''}`} />
                    </button>
                  )}
                  <span className="text-[11px] font-mono text-gray-400 w-5 text-right shrink-0">
                    {idx + 1}.
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                    {p.name}
                  </span>
                  {p.memberStatus && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 shrink-0">
                      {p.memberStatus}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onRemovePlayer(p.id)}
                  title="Spieler entfernen (nicht anwesend)"
                  className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Start-Button */}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onStartFirstRound}
          disabled={players.length < 2}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
        >
          <Play className="w-4 h-4" />
          <span>
            {useSeeding
              ? `1. Runde mit Setzung auslosen (${players.length} Spieler)`
              : `1. Runde per Zufall auslosen (${players.length} Spieler)`}
          </span>
        </button>
      </div>
    </div>
  );
};
