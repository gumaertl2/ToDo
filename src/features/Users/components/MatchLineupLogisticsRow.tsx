// [2026-12-02] [10:15] - UX/MOBILE-FIX: Spieler-Auswahl (Fahrer/Betreuer) via createPortal aus Tabellen-Overflow befreit; auf Smartphones als kompaktes Top-Sheet oberhalb der Bildschirmtastatur dargestellt.
// [2026-10-14] - BUGFIX: Safari/Chrome Autofill (Überlagerung des Dropdowns) blockiert, indem dem Input-Feld ein dynamisches 'name' Attribut und autoComplete="off" zugewiesen wurde.
// [2026-10-14] - UX-FEATURE: 'hideIcon' Prop hinzugefügt, um das Emoji (🚗/🧑‍🏫) in sehr kompakten Listen flexibel ausblenden zu können.
// [2026-10-13] - BUGFIX: pickerKey nutzt jetzt wieder event.uid statt safeEventId.
// [2026-10-13] - REFACTOR: sanitizeId durch generateStableEventId ersetzt.
// [2026-10-12] - BUGFIX: e.stopPropagation() beim Google Maps Link ergänzt.
// [2026-10-12] - REFACTOR: Logistik-Reihe aus MatchLineupMatrixModal ausgelagert.
// src/features/Users/components/MatchLineupLogisticsRow.tsx
import React, { useRef, useState, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, Clock, Map, X } from 'lucide-react';
import type { Team, MatchLineup, Helper } from '../../../core/types/models';
import { generateStableEventId } from '../hooks/useMatchLineupMatrix';

interface MatchLineupLogisticsRowProps {
  type: 'fahrerHelperIds' | 'betreuerHelperIds';
  label: string;
  event: any;
  team: Team;
  isReadOnly?: boolean;
  myHelperId?: string | null;
  hideIcon?: boolean; 
  sortedAllHelpers: Helper[];
  filteredLogisticsHelpers: Helper[];
  openLogisticsPicker: string | null;
  setOpenLogisticsPicker: (val: string | null) => void;
  logisticsSearchTerm: string;
  setLogisticsSearchTerm: (val: string) => void;
  localLogisticsOverrides: Record<string, { fahrerHelperIds?: string[], betreuerHelperIds?: string[], departureTime?: string }>;
  matchLineups: MatchLineup[];
  onLogisticsAction: (eventId: string, type: 'fahrerHelperIds' | 'betreuerHelperIds', action: 'add' | 'remove' | 'takeover', targetHelperId: string, oldHelperId?: string) => void;
  onDepartureTimeChange: (eventId: string, newTime: string) => void;
}

export const MatchLineupLogisticsRow: React.FC<MatchLineupLogisticsRowProps> = ({
  type,
  label,
  event,
  team,
  isReadOnly,
  myHelperId,
  hideIcon,
  sortedAllHelpers,
  filteredLogisticsHelpers,
  openLogisticsPicker,
  setOpenLogisticsPicker,
  logisticsSearchTerm,
  setLogisticsSearchTerm,
  localLogisticsOverrides,
  matchLineups,
  onLogisticsAction,
  onDepartureTimeChange
}) => {
  const safeEventId = generateStableEventId(team.id, event);
  const uiKey = event.uid; 
  
  const pickerKey = `${uiKey}-${type}`;
  const isPickerOpen = openLogisticsPicker === pickerKey;

  const plusBtnRef = useRef<HTMLButtonElement>(null);
  const [popoverCoords, setPopoverCoords] = useState<{ top: number; left: number; openUpward: boolean; isMobile: boolean }>({
    top: 64,
    left: 16,
    openUpward: false,
    isMobile: false
  });

  useLayoutEffect(() => {
    if (!isPickerOpen) return;
    const updatePosition = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 640;
      if (isMobile || !plusBtnRef.current) {
        setPopoverCoords({ top: 56, left: 12, openUpward: false, isMobile: true });
        return;
      }
      const rect = plusBtnRef.current.getBoundingClientRect();
      const dropdownWidth = 264;
      const estimatedHeight = 250;
      const openUpward = rect.bottom + estimatedHeight > vh && rect.top > estimatedHeight;
      const clampedLeft = Math.max(12, Math.min(rect.left, vw - dropdownWidth - 12));
      setPopoverCoords({
        top: openUpward ? rect.top - 6 : rect.bottom + 6,
        left: clampedLeft,
        openUpward,
        isMobile: false
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isPickerOpen]);
  
  const storeLineup = matchLineups.find(m => m.id === safeEventId);
  const isPast = event.startTime < Date.now();
  
  const ids = localLogisticsOverrides[safeEventId]?.[type] !== undefined 
    ? localLogisticsOverrides[safeEventId][type]! 
    : (storeLineup?.[type] || []);

  const currentDepartureTime = localLogisticsOverrides[safeEventId]?.departureTime !== undefined
    ? localLogisticsOverrides[safeEventId].departureTime!
    : (storeLineup?.departureTime || '');

  const [emoji, ...textParts] = label.split(' ');
  const roleName = textParts.join(' ');
  
  const isHomeGame = event.location?.toLowerCase().includes('maisach') || false;

  return (
    <div className="flex flex-row items-center gap-1.5">
      {!hideIcon && (
        <span className="text-base cursor-help shrink-0 w-6 text-center" title={roleName}>{emoji}</span>
      )}
      <div className="flex flex-wrap items-center gap-1.5 flex-1 relative">
        {ids.map(id => {
          const h = sortedAllHelpers.find(x => x.id === id);
          if (!h) return null;
          const isMe = id === myHelperId;
          
          return (
            <button
              key={id}
              onClick={(e) => {
                e.stopPropagation();
                if (isPast) return;
                if (!isReadOnly) {
                  if (window.confirm(`Möchtest du ${h.name} als ${roleName} entfernen?`)) {
                     onLogisticsAction(safeEventId, type, 'remove', id);
                  }
                } else if (!isMe) {
                  if (window.confirm(`Möchtest du den Dienst von ${h.name} wirklich übernehmen?`)) {
                     if (myHelperId) onLogisticsAction(safeEventId, type, 'takeover', myHelperId, id);
                  }
                }
              }}
              disabled={isPast || (isReadOnly && isMe)}
              className={`text-[11px] font-bold px-2 py-0.5 rounded border transition-colors shadow-sm ${isMe ? 'bg-purple-100 text-purple-800 border-purple-200' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}
              title={!isReadOnly ? "Klicken zum Entfernen" : (!isMe ? "Klicken zum Übernehmen (Tauschen)" : "Du bist fest eingeteilt")}
            >
              {h.alias || h.name.split(' ')[0]}
            </button>
          );
        })}
        
        {!isPast && (
          !isReadOnly ? (
            <div className="relative">
              <button
                ref={plusBtnRef}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenLogisticsPicker(isPickerOpen ? null : pickerKey);
                  setLogisticsSearchTerm('');
                }}
                className="text-[14px] leading-none font-bold bg-white border border-dashed border-gray-300 text-gray-500 rounded w-6 h-6 flex items-center justify-center hover:bg-gray-50 hover:border-gray-400 transition-colors shadow-sm cursor-pointer"
                title={`${roleName} zuweisen`}
              >
                +
              </button>

              {isPickerOpen && typeof document !== 'undefined' && createPortal(
                <div onClick={(e) => e.stopPropagation()}>
                  <div
                    className={`fixed inset-0 z-[190] ${popoverCoords.isMobile ? 'bg-black/40 backdrop-blur-[1px]' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenLogisticsPicker(null);
                    }}
                  />
                  <div
                    style={
                      popoverCoords.isMobile
                        ? undefined
                        : {
                            top: popoverCoords.top,
                            left: popoverCoords.left,
                            transform: popoverCoords.openUpward ? 'translateY(-100%)' : undefined
                          }
                    }
                    className={
                      popoverCoords.isMobile
                        ? 'fixed inset-x-3 top-12 z-[200] bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[46vh]'
                        : 'fixed w-64 z-[200] bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col'
                    }
                  >
                    {popoverCoords.isMobile && (
                      <div className="px-3.5 py-2.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-2 shrink-0">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-gray-900 truncate">
                            {emoji} {roleName} zuweisen
                          </p>
                          {event.title && (
                            <p className="text-[11px] text-gray-500 truncate">{event.title}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenLogisticsPicker(null);
                          }}
                          className="p-1 rounded-lg bg-white border border-gray-200 text-gray-500 hover:text-gray-800 shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <div className="p-2 border-b border-gray-100 bg-gray-50/70 flex items-center relative shrink-0">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-4" />
                      {/* HIER IST DER ANTI-AUTOFILL FIX */}
                      <input
                        autoFocus
                        type="text"
                        name={`search-dummy-${pickerKey}`}
                        placeholder="Name suchen..."
                        value={logisticsSearchTerm}
                        onChange={(e) => setLogisticsSearchTerm(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        className="w-full pl-7 pr-2 py-1.5 sm:py-1 text-sm sm:text-xs bg-white border border-gray-200 rounded-lg sm:rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="overflow-y-auto p-1 custom-scrollbar flex-1 max-h-48">
                      {filteredLogisticsHelpers.length === 0 ? (
                        <div className="p-3 text-center text-xs text-gray-500">Keine Spieler gefunden.</div>
                      ) : (
                        filteredLogisticsHelpers.map(h => (
                          <button
                            key={h.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onLogisticsAction(safeEventId, type, 'add', h.id);
                              setOpenLogisticsPicker(null);
                            }}
                            className="w-full text-left px-3 sm:px-2 py-2 sm:py-1.5 text-sm sm:text-xs text-gray-800 hover:bg-blue-50 active:bg-blue-100 hover:text-blue-700 rounded-lg sm:rounded transition-colors flex items-center justify-between cursor-pointer"
                          >
                            <span className="font-medium truncate">{h.name}</span>
                            {h.alias && <span className="text-[11px] sm:text-[10px] text-gray-400 ml-2 shrink-0">{h.alias}</span>}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>,
                document.body
              )}
            </div>
          ) : (
            myHelperId && !ids.includes(myHelperId) && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm(`Möchtest du dich verbindlich als ${roleName} eintragen?`)) {
                    onLogisticsAction(safeEventId, type, 'add', myHelperId);
                  }
                }}
                className="text-[14px] leading-none font-bold bg-white border border-dashed border-gray-300 text-gray-500 rounded w-6 h-6 flex items-center justify-center hover:bg-gray-50 hover:border-gray-400 transition-colors shadow-sm"
                title="Dienst verbindlich übernehmen (Ich)"
              >
                +
              </button>
            )
          )
        )}
        
        {ids.length === 0 && isReadOnly && (!myHelperId || ids.includes(myHelperId)) && (
           <span className="text-[10px] text-gray-400 italic py-0.5">Noch offen</span>
        )}

        {/* Abfahrtszeit Input & Google Maps Link */}
        {type === 'fahrerHelperIds' && (ids.length > 0 || !isReadOnly) && (
          <div className="flex items-center ml-1 border-l border-gray-200/60 pl-1 shrink-0 gap-1">
             <Clock className="w-3 h-3 text-gray-400" />
             <input
               type="time"
               lang="de-DE"
               value={currentDepartureTime}
               onChange={(e) => onDepartureTimeChange(safeEventId, e.target.value)}
               disabled={isReadOnly || isPast}
               className={`text-[11px] font-bold p-0.5 rounded border shadow-sm outline-none transition-colors ${isReadOnly || isPast ? 'bg-transparent border-transparent text-gray-600' : 'bg-white border-gray-300 text-gray-900 hover:border-gray-400 focus:border-blue-500 cursor-pointer'}`}
               title="Abfahrtszeit"
             />
             {!isHomeGame && event.location && (
               <a 
                 href={`https://www.google.com/maps/dir/?api=1${team.homeArenaAddress ? `&origin=${encodeURIComponent(team.homeArenaAddress)}` : ''}&destination=${encodeURIComponent(event.location)}`}
                 target="_blank"
                 rel="noopener noreferrer"
                 onClick={(e) => e.stopPropagation()}
                 title="Fahrzeit in Google Maps berechnen (Start: Heimhalle / Treffpunkt)"
                 className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 transition-colors"
               >
                 <Map className="w-3 h-3" />
               </a>
             )}
          </div>
        )}
      </div>
    </div>
  );
};
// --- END OF FILE ---