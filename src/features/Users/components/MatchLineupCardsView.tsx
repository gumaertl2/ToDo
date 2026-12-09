// [2026-12-09] [15:53] - REFACTOR: 'roundLabel'-Prop entfernt (Einsatz-Bilanz zeigt wieder einheitlich die gesamte Saison).
// [2026-12-09] [12:11] - UX-IMPROVEMENT: Status-Badges (Gespielt / Versiegelt / Offen) und Spielerzahl direkt nach links neben das Datum gezogen, klare Trennlinie & optische Abstufung zwischen bereits gespielten und kommenden Spielen eingebaut sowie doppelten Punkt im Monatskürzel behoben.
// [2026-12-09] [11:25] - UX-IMPROVEMENT: Optionales 'roundLabel' für die Kopf-Leiste der Einsatz-Bilanz (Gesamte Saison vs. Vorrunde vs. Rückrunde) ergänzt.
// [2026-11-26] - UX-FIX: Auswärts-Symbol einheitlich auf "🚗 " (statt "🚌 ") umgestellt.
// [2026-10-17] - BUGFIX: Ungenutzte Joker-Props (TS6133 Build Error) aus Interface und Signatur entfernt, da der Button nun zentral im Modal-Header lebt.
// [2026-10-17] - UX-FIX: Redundanten Joker-Button ("+ Weiterer Spieler") und zugehörigen State (openJokerCardKey) aus der Spielkarte restlos entfernt.
// [2026-10-16] - UX-REFACTOR: Aufgeräumtes 3-Zonen-Kartenlayout (Datum/Gegner oben, Logistik-Zellen im Header, sauber getrennte Spieler-Pillen im Body).
// [2026-10-14] - UX-REFACTOR: Lineares Layout von links nach rechts: Datum -> Betreuer -> Fahrer -> Uhrzeit -> Google-Icon Platzhalter -> Status.
// src/features/Users/components/MatchLineupCardsView.tsx
import React, { useEffect, useRef } from 'react';
import { format } from 'date-fns/format';
import { startOfDay } from 'date-fns/startOfDay';
import { de } from 'date-fns/locale/de';
import { Lock, Unlock, CheckSquare, Square, Users, BarChart3 } from 'lucide-react';
import type { Team, MatchLineup, Helper } from '../../../core/types/models';
import { generateStableEventId, type PlayerCategory } from '../hooks/useMatchLineupMatrix';
import { MatchLineupLogisticsRow } from './MatchLineupLogisticsRow';

export interface MatchLineupCardsViewProps {
  team: Team;
  subscriptionColor?: string;
  events: any[];
  displayMembers: { helper: Helper; category: PlayerCategory }[];
  playerGameCounts: Record<string, number>;
  myHelperId?: string | null;
  focusedEventId?: string;
  isReadOnly?: boolean;
  matchLineups: MatchLineup[];

  // States & Overrides
  localOverrides: Record<string, string[]>;
  localAvailOverrides: Record<string, Record<string, 'AVAILABLE' | 'UNAVAILABLE' | 'UNKNOWN'>>;
  localLockOverrides: Record<string, boolean>;
  localSetByMFOverrides: Record<string, Record<string, boolean>>;
  localLogisticsOverrides: Record<string, { fahrerHelperIds?: string[], betreuerHelperIds?: string[], departureTime?: string }>;
  
  openLogisticsPicker: string | null;
  setOpenLogisticsPicker: (val: string | null) => void;
  logisticsSearchTerm: string;
  setLogisticsSearchTerm: (val: string) => void;
  sortedAllHelpers: Helper[];
  filteredLogisticsHelpers: Helper[];

  // Handlers
  onTogglePlayer: (eventId: string, helperId: string, currentActiveIds: string[]) => void;
  onToggleAvailability: (eventId: string, helperId: string, isPlaying: boolean, isFrozenLocal: boolean) => void;
  onToggleLock: (eventId: string, newState: boolean) => void;
  onLogisticsAction: (eventId: string, type: 'fahrerHelperIds' | 'betreuerHelperIds', action: 'add' | 'remove' | 'takeover', targetHelperId: string, oldHelperId?: string) => void;
  onDepartureTimeChange: (eventId: string, newTime: string) => void;
}

export const MatchLineupCardsView: React.FC<MatchLineupCardsViewProps> = ({
  team, subscriptionColor, events, displayMembers, playerGameCounts, myHelperId, focusedEventId, isReadOnly, matchLineups,
  localOverrides, localAvailOverrides, localLockOverrides, localSetByMFOverrides, localLogisticsOverrides,
  openLogisticsPicker, setOpenLogisticsPicker, logisticsSearchTerm, setLogisticsSearchTerm,
  sortedAllHelpers, filteredLogisticsHelpers,
  onTogglePlayer, onToggleAvailability, onToggleLock, onLogisticsAction, onDepartureTimeChange
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const today = startOfDay(new Date());

  useEffect(() => {
    if (wrapperRef.current && !focusedEventId) {
      const timeoutId = setTimeout(() => {
        const wrapper = wrapperRef.current;
        if (!wrapper) return;
        const scrollContainer = wrapper.closest('.overflow-auto') || wrapper.closest('.overflow-y-auto');
        if (!scrollContainer) return;

        const targetEl = wrapper.querySelector('[data-is-future="true"]') as HTMLElement;
        if (targetEl) {
          scrollContainer.scrollTo({
            top: Math.max(0, targetEl.offsetTop - 16),
            behavior: 'smooth'
          });
        }
      }, 100);
      return () => clearTimeout(timeoutId);
    }
  }, [events, focusedEventId]);

  return (
    <div ref={wrapperRef} className="p-2 sm:p-4 space-y-4">
      
      {/* KOPF-LEISTE: EINSATZ-BILANZ */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
          <BarChart3 className="w-4 h-4 text-blue-600 shrink-0" />
          <span>Einsatz-Bilanz (Gesamte Saison)</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {displayMembers.map(({ helper: m, category }) => {
            const gameCount = playerGameCounts[m.id] || 0;
            const isMe = m.id === myHelperId;
            return (
              <div
                key={m.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${
                  isMe ? 'bg-blue-50 border-blue-200 text-blue-900 font-bold' : 'bg-gray-50 border-gray-200 text-gray-700 font-medium'
                }`}
                title={`${m.name}: ${gameCount} Nominierungen (${category})`}
              >
                <span className="truncate max-w-[120px]">{m.alias || m.name.split(' ')[0]}</span>
                <span className="text-[10px] font-bold bg-white border border-gray-200 text-gray-700 px-1.5 py-0.2 rounded-full shadow-2xs">
                  {gameCount} Sp.
                </span>
                {category === 'STAMM' && <span className="text-[9px] text-green-600 font-extrabold uppercase">Stamm</span>}
                {category === 'KADER' && <span className="text-[9px] text-blue-600 font-extrabold uppercase">Bank</span>}
                {category === 'EXTERN' && <span className="text-[9px] text-orange-500 font-extrabold uppercase">Ext.</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* SPIELPLAN KARTEN */}
      {(() => {
        const nowMs = Date.now();
        const nonFocusedEvents = events.filter(
          ev => !focusedEventId || generateStableEventId(team.id, ev) !== focusedEventId
        );
        const hasAnyPastNonFocused = nonFocusedEvents.some(ev => ev.startTime < nowMs);
        const hasAnyUpcomingNonFocused = nonFocusedEvents.some(ev => ev.startTime >= nowMs);
        let pastHeaderRendered = false;
        let upcomingDividerRendered = false;

        return events.map((event) => {
          const eventDate = new Date(event.startTime);
          const eventDay = startOfDay(eventDate);
          const isToday = eventDay.getTime() === today.getTime();
          const isFutureOrToday = eventDay.getTime() >= today.getTime();
          const isPast = event.startTime < nowMs;

          const safeEventId = generateStableEventId(team.id, event);
          const uiKey = event.uid;

          const isFocusedRow = focusedEventId === safeEventId;
          const isLockedPastCard = isPast && !isFocusedRow;
          const isPickerOpenInThisCard = openLogisticsPicker?.startsWith(uiKey);

          let showPastSectionHeader = false;
          let showUpcomingSectionDivider = false;
          if (!isFocusedRow && hasAnyPastNonFocused && hasAnyUpcomingNonFocused) {
            if (isPast && !pastHeaderRendered) {
              showPastSectionHeader = true;
              pastHeaderRendered = true;
            } else if (!isPast && !upcomingDividerRendered) {
              showUpcomingSectionDivider = true;
              upcomingDividerRendered = true;
            }
          }

          const storeLineup = matchLineups.find(m => m.id === safeEventId);
          const hasLocalOverride = localOverrides[safeEventId] !== undefined;

          let activePlayers: string[] = [];
          let isOverride = false;

          if (hasLocalOverride) {
            activePlayers = localOverrides[safeEventId];
            isOverride = true;
          } else if (storeLineup) {
            activePlayers = storeLineup.lineupHelperIds;
            isOverride = true;
          } else {
            activePlayers = team.defaultLineupHelperIds || [];
          }

          const leadDays = team.lineupFreezeLeadDays !== undefined ? team.lineupFreezeLeadDays : 7;
          const msPerDay = 1000 * 60 * 60 * 24;
          const daysUntil = (event.startTime - nowMs) / msPerDay;
          const isAutoFrozen = leadDays > 0 && daysUntil <= leadDays && daysUntil >= -1;

          const isManuallyLocked = localLockOverrides[safeEventId] !== undefined ? localLockOverrides[safeEventId] : (storeLineup?.isLocked === true);
          const isFrozen = isManuallyLocked || isAutoFrozen;

          const isHeim = event.location?.toLowerCase().includes('maisach');
          const isAuswaerts = event.location && !isHeim;
          const matchPrefix = isHeim ? '🏠 ' : (isAuswaerts ? '🚗 ' : '');
          const rawTitle = String(event.title || '');
          const displayTitle = (rawTitle.startsWith('🏠') || rawTitle.startsWith('🚗') || rawTitle.startsWith('🚌')) ? rawTitle : `${matchPrefix}${rawTitle}`;

          const timeStr = event.isAllDay ? 'Ganztägig' : `${format(eventDate, 'HH:mm')} Uhr`;
          const shortDateStr = format(eventDate, 'eee, dd. MMM', { locale: de }).replace(/\.?$/, '.');

          return (
            <React.Fragment key={uiKey}>
              {showPastSectionHeader && (
                <div className="flex items-center gap-3 pt-1">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Bereits gespielt (schreibgeschützt)
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
              )}

              {showUpcomingSectionDivider && (
                <div data-is-future="true" className="flex items-center gap-3 pt-3 pb-1">
                  <div className="h-0.5 flex-1 bg-blue-200" />
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-blue-700 bg-blue-50 border border-blue-200 px-3 py-0.5 rounded-full shadow-2xs">
                    Kommende Spiele
                  </span>
                  <div className="h-0.5 flex-1 bg-blue-200" />
                </div>
              )}

              <div
                data-is-future={!showUpcomingSectionDivider && (isFutureOrToday || !isPast) ? 'true' : 'false'}
                className={`rounded-lg shadow-sm border transition-all ${
                  isFocusedRow
                    ? 'bg-white border-blue-500 ring-2 ring-blue-200'
                    : isLockedPastCard
                      ? 'bg-slate-100/75 border-slate-200/90 opacity-75'
                      : isToday
                        ? 'bg-white border-blue-300 ring-2 ring-blue-100'
                        : 'bg-white border-gray-200'
                } ${isPickerOpenInThisCard ? 'relative z-50' : 'relative z-10'}`}
              >
                {/* KARTEN-HEADER: ALLES LINKSBÜNDIG IM BLICKFELD (Datum -> Spielerzahl & Status -> Betreuer/Fahrer) */}
                <div
                  className={`px-4 py-2 border-b rounded-t-lg flex flex-wrap items-center gap-2.5 sm:gap-3.5 ${
                    isToday || isFocusedRow
                      ? 'bg-blue-50 border-blue-100'
                      : isLockedPastCard
                        ? 'bg-slate-200/55 border-slate-200'
                        : 'bg-gray-50 border-gray-100'
                  }`}
                >
                  {/* 1. Datum */}
                  <div className="flex items-center gap-2">
                    <h3
                      className={`text-sm font-bold ${
                        isToday || isFocusedRow
                          ? 'text-blue-800'
                          : isLockedPastCard
                            ? 'text-slate-500'
                            : 'text-gray-800'
                      }`}
                    >
                      {shortDateStr}
                    </h3>
                    {isToday && (
                      <span className="text-[10px] uppercase tracking-wider font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full">
                        Heute
                      </span>
                    )}
                    {isFocusedRow && (
                      <span className="text-[10px] uppercase tracking-wider font-bold bg-blue-100 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-full">
                        Ausgewählt
                      </span>
                    )}
                  </div>

                  {/* 2. Spielerzahl & Status / Siegel direkt links neben dem Datum */}
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded border ${
                        isLockedPastCard
                          ? 'bg-slate-100 text-slate-600 border-slate-300'
                          : isOverride
                            ? 'bg-orange-50 text-orange-700 border-orange-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}
                      title={`${activePlayers.length} Spieler eingeteilt`}
                    >
                      <Users className="w-3 h-3" /> {activePlayers.length}
                    </span>

                    {isLockedPastCard ? (
                      <span
                        className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded border bg-slate-200/80 text-slate-600 border-slate-300"
                        title="Spiel liegt in der Vergangenheit und kann nicht mehr geändert werden"
                      >
                        <Lock className="w-3 h-3" /> Gespielt
                      </span>
                    ) : !isReadOnly ? (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onToggleLock(safeEventId, !isManuallyLocked); }}
                        className={`flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded border transition-colors ${
                          isManuallyLocked
                            ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                            : isAutoFrozen
                              ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                              : 'bg-emerald-50/70 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        }`}
                        title={
                          isAutoFrozen
                            ? `Auto-Freeze aktiv (${leadDays} Tage vor Spiel). Klick für manuelles Siegel.`
                            : isManuallyLocked
                              ? 'Manuell versiegelt – Klicken zum Öffnen'
                              : 'Planung offen – Klicken zum manuellen Versiegeln'
                        }
                      >
                        {isFrozen ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        {isFrozen ? 'Versiegelt' : 'Offen'}
                      </button>
                    ) : isFrozen ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded border bg-amber-50 text-amber-800 border-amber-300">
                        <Lock className="w-3 h-3" /> Versiegelt
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded border bg-emerald-50/70 text-emerald-700 border-emerald-200">
                        <Unlock className="w-3 h-3" /> Offen
                      </span>
                    )}
                  </div>

                  {/* 3. Betreuer (Platz für bis zu 2 Personen) */}
                  {team.requiresBetreuer && (
                    <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-2.5 py-1 rounded-md shadow-2xs min-w-[150px] max-w-[220px]">
                      <span className="text-xs shrink-0 select-none" title="Betreuer">🧑‍🏫</span>
                      <div className="flex-1 min-w-0">
                        <MatchLineupLogisticsRow
                          type="betreuerHelperIds"
                          label="🧑‍🏫 Betreuer"
                          event={event}
                          team={team}
                          isReadOnly={isReadOnly}
                          myHelperId={myHelperId}
                          hideIcon={true}
                          sortedAllHelpers={sortedAllHelpers}
                          filteredLogisticsHelpers={filteredLogisticsHelpers}
                          openLogisticsPicker={openLogisticsPicker}
                          setOpenLogisticsPicker={setOpenLogisticsPicker}
                          logisticsSearchTerm={logisticsSearchTerm}
                          setLogisticsSearchTerm={setLogisticsSearchTerm}
                          localLogisticsOverrides={localLogisticsOverrides}
                          matchLineups={matchLineups}
                          onLogisticsAction={onLogisticsAction}
                          onDepartureTimeChange={onDepartureTimeChange}
                        />
                      </div>
                    </div>
                  )}

                  {/* 4. Fahrer (Platz für bis zu 2 Fahrer, Abfahrtszeit und fixierter Platz für Google-Maps Icon) */}
                  {team.requiresFahrer && (
                    <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-2.5 py-1 rounded-md shadow-2xs min-w-[230px] max-w-[320px]">
                      <span className="text-xs shrink-0 select-none" title="Fahrer">🚗</span>
                      <div className="flex-1 min-w-0">
                        <MatchLineupLogisticsRow
                          type="fahrerHelperIds"
                          label="🚗 Fahrer"
                          event={event}
                          team={team}
                          isReadOnly={isReadOnly}
                          myHelperId={myHelperId}
                          hideIcon={true}
                          sortedAllHelpers={sortedAllHelpers}
                          filteredLogisticsHelpers={filteredLogisticsHelpers}
                          openLogisticsPicker={openLogisticsPicker}
                          setOpenLogisticsPicker={setOpenLogisticsPicker}
                          logisticsSearchTerm={logisticsSearchTerm}
                          setLogisticsSearchTerm={setLogisticsSearchTerm}
                          localLogisticsOverrides={localLogisticsOverrides}
                          matchLineups={matchLineups}
                          onLogisticsAction={onLogisticsAction}
                          onDepartureTimeChange={onDepartureTimeChange}
                        />
                      </div>
                      {/* Fester Platzhalter für Google-Maps Button, damit die Breite absolut identisch bleibt */}
                      {(isHeim || !event.location) && (
                        <div className="w-6 h-6 shrink-0 opacity-0 pointer-events-none" aria-hidden="true" />
                      )}
                    </div>
                  )}
                </div>

                {/* KARTEN-BODY: Uhrzeit & Spieltitel */}
                <div className="p-2">
                  <div
                    className="flex flex-col sm:flex-row sm:items-center p-2 rounded transition"
                    style={{
                      borderLeftWidth: '4px',
                      borderLeftColor: isLockedPastCard ? '#cbd5e1' : (subscriptionColor || '#3b82f6')
                    }}
                  >
                    <div className={`w-20 shrink-0 text-xs font-bold mb-1 sm:mb-0 ${isLockedPastCard ? 'text-slate-400' : 'text-gray-500'}`}>
                      {timeStr}
                    </div>
                    <div className="flex-1 min-w-0 pr-4">
                      <div className={`font-bold text-sm flex items-center gap-1.5 ${isLockedPastCard ? 'text-slate-600' : 'text-gray-900'}`}>
                        {isLockedPastCard && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                        <span>{displayTitle}</span>
                      </div>
                    </div>
                  </div>

                  {/* SPIELER-PILLEN */}
                  <div className={`mt-2 pt-2 border-t ${isLockedPastCard ? 'border-slate-200/70' : 'border-gray-100'}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      {displayMembers.map(({ helper: m, category }) => {
                        const isPlaying = activePlayers.includes(m.id);
                        const isMyColumn = m.id === myHelperId;
                        const gameCount = playerGameCounts[m.id] || 0;

                        let checkColor = 'text-blue-600';
                        if (isLockedPastCard) checkColor = 'text-slate-500';
                        else if (isOverride) checkColor = 'text-orange-500';
                        else if (category === 'STAMM') checkColor = 'text-green-600';

                    const avail = localAvailOverrides[safeEventId]?.[m.id] || storeLineup?.availabilities?.[m.id] || 'UNKNOWN';
                    const isSetByMF = localSetByMFOverrides[safeEventId]?.[m.id] !== undefined
                      ? localSetByMFOverrides[safeEventId]?.[m.id]
                      : (storeLineup?.isSetByMF?.[m.id] || false);

                    let pillBgClass = 'bg-white border-gray-200 text-gray-700';
                    if (avail === 'AVAILABLE') pillBgClass = 'bg-green-100/70 border-green-300 text-gray-900';
                    else if (avail === 'UNAVAILABLE') pillBgClass = 'bg-red-100/70 border-red-300 text-gray-900';
                    else if (isPlaying) pillBgClass = 'bg-blue-50/40 border-blue-200 text-gray-900';

                    const stripedStyle = (isSetByMF && avail !== 'UNKNOWN') ? {
                      backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.6), rgba(255,255,255,0.6) 6px, transparent 6px, transparent 12px)'
                    } : undefined;

                    const canEditAvail = (isMyColumn || !isReadOnly) && (!isPast || isFocusedRow);
                    const canTogglePlay = !isReadOnly && (!isPast || isFocusedRow);

                    let tooltipText = `${m.name} (${gameCount} Sp.)`;
                    if (canEditAvail) {
                      tooltipText = isMyColumn
                        ? "Auf Namen klicken, um deine Verfügbarkeit zu ändern (Da / Weg / ?)"
                        : "Auf Namen klicken, um Verfügbarkeit als MF zu überschreiben (Da / Weg / ?)";
                    } else if (isSetByMF) {
                      tooltipText = "Status wurde manuell vom Mannschaftsführer gesetzt";
                    }

                    return (
                      <div
                        key={m.id}
                        style={stripedStyle}
                        className={`inline-flex items-center rounded-lg border shadow-2xs transition-all select-none ${pillBgClass} ${
                          isMyColumn ? 'ring-1 ring-blue-400' : ''
                        }`}
                      >
                        <button
                          type="button"
                          disabled={!canTogglePlay}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (canTogglePlay) {
                              onTogglePlayer(safeEventId, m.id, activePlayers);
                            }
                          }}
                          className={`pl-2 pr-1.5 py-1.5 flex items-center justify-center rounded-l-lg transition-colors ${
                            canTogglePlay ? 'cursor-pointer hover:bg-black/5' : 'cursor-default'
                          }`}
                          title={canTogglePlay ? "Kader-Nominierung setzen/entfernen" : (isPlaying ? "Aufgestellt" : "Nicht aufgestellt")}
                        >
                          {isPlaying ? (
                            <CheckSquare className={`w-4 h-4 pointer-events-none ${checkColor}`} />
                          ) : (
                            <Square className={`w-4 h-4 pointer-events-none ${isReadOnly ? 'text-gray-300' : 'text-gray-400'}`} />
                          )}
                        </button>

                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            if (canEditAvail) {
                              onToggleAvailability(safeEventId, m.id, isPlaying, isFrozen);
                            }
                          }}
                          title={tooltipText}
                          className={`pr-2.5 pl-1 py-1 flex items-center gap-1.5 rounded-r-lg ${
                            canEditAvail ? 'cursor-pointer hover:bg-black/5' : 'cursor-default'
                          }`}
                        >
                          <span className={`text-xs ${isPlaying ? 'font-bold text-gray-900' : 'font-medium text-gray-600'} ${avail === 'UNAVAILABLE' && !isPlaying ? 'line-through opacity-75' : ''}`}>
                            {m.alias || m.name.split(' ')[0]}
                          </span>

                          <span className="text-[10px] text-gray-400 font-medium" title={`${gameCount} Spiele in dieser Saison`}>
                            ({gameCount})
                          </span>

                          {avail === 'AVAILABLE' && (
                            <span className="text-[9px] font-extrabold bg-green-200/80 text-green-900 px-1.5 py-0.2 rounded uppercase">
                              DA
                            </span>
                          )}
                          {avail === 'UNAVAILABLE' && (
                            <span className="text-[9px] font-extrabold bg-red-200/80 text-red-900 px-1.5 py-0.2 rounded uppercase">
                              WEG
                            </span>
                          )}
                          {avail === 'UNKNOWN' && isMyColumn && (
                            <span className="text-[9px] font-bold bg-gray-200 text-gray-600 px-1.5 py-0.2 rounded">
                              ?
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </div>
              </div>
              </div>
            </React.Fragment>
          );
        });
      })()}
    </div>
  );
};
// --- END OF FILE ---