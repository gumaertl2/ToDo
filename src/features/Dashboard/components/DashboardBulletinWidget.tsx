// [2026-12-22] - FEATURE: Schwarzes Brett Widget für den Startbildschirm (kompakte Karten, Mehr-lesen-Modal, Termin-/App-Verlinkung & Gelesen-Button).
// src/features/Dashboard/components/DashboardBulletinWidget.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pin, BookOpen, Calendar, ExternalLink, Check, Settings2, X, Gamepad2, RotateCcw } from 'lucide-react';
import type { CalendarEvent } from '../../../core/types/models';
import {
  formatShortGermanDate,
  getBulletinRouteMeta,
  isBulletinEligibleForUser,
  isBulletinVisibleForUser,
} from '../utils/bulletinService';
import type { BulletinItem, BulletinLinkRoute, BulletinTargetStatus } from '../utils/bulletinService';
import { BulletinEditorModal } from './BulletinEditorModal';
import { SudokuView } from '../../Sudoku/components/SudokuView';

interface DashboardBulletinWidgetProps {
  items: BulletinItem[];
  dismissedIds: string[];
  onDismiss: (id: string) => void;
  onUndismiss: (id: string) => void;
  calendarEvents: CalendarEvent[];
  userHelperStatus?: BulletinTargetStatus;
  canManageBulletin: boolean;
  authorName: string;
  isEditorOpen: boolean;
  onOpenEditor: () => void;
  onCloseEditor: () => void;
  isArchiveOpen: boolean;
  onCloseArchive: () => void;
}

export const DashboardBulletinWidget: React.FC<DashboardBulletinWidgetProps> = ({
  items,
  dismissedIds,
  onDismiss,
  onUndismiss,
  calendarEvents,
  userHelperStatus,
  canManageBulletin,
  authorName,
  isEditorOpen,
  onOpenEditor,
  onCloseEditor,
  isArchiveOpen,
  onCloseArchive,
}) => {
  const navigate = useNavigate();
  const [readingItem, setReadingItem] = useState<BulletinItem | null>(null);
  const [isArcadeOpen, setIsArcadeOpen] = useState(false);

  const visibleItems = items.filter((item) =>
    isBulletinVisibleForUser(item, dismissedIds, userHelperStatus)
  );
  const dismissedActiveItems = items.filter(
    (item) => dismissedIds.includes(item.id) && isBulletinEligibleForUser(item, userHelperStatus)
  );

  if (visibleItems.length === 0 && !isEditorOpen && !isArchiveOpen && !readingItem && !isArcadeOpen) {
    return null;
  }

  const handleOpenLinkedEvent = (linkedEventId: string) => {
    const ev = calendarEvents.find((c) => c.id === linkedEventId);
    if (!ev) return;
    navigate('/calendar', { state: { openEventId: ev.id, targetDate: ev.startTime } });
  };

  const handleOpenLinkedRoute = (route: BulletinLinkRoute) => {
    const meta = getBulletinRouteMeta(route);
    if (!meta) return;
    if (meta.value === 'arcade') {
      setIsArcadeOpen(true);
      return;
    }
    if (meta.path) {
      navigate(meta.path, meta.tabState ? { state: { tab: meta.tabState } } : undefined);
    }
  };

  return (
    <>
      {visibleItems.length > 0 && (
        <div className="mb-6 space-y-3">
          {visibleItems.map((item, idx) => {
            const linkedEvent = item.linkedEventId
              ? calendarEvents.find((c) => c.id === item.linkedEventId)
              : undefined;
            const routeMeta = getBulletinRouteMeta(item.linkedRoute);

            return (
              <div
                key={item.id}
                className="bg-gradient-to-br from-amber-50 via-white to-orange-50/40 border border-amber-200 rounded-2xl p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0 mt-0.5">
                      <Pin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                          Schwarzes Brett · {formatShortGermanDate(item.validFrom)}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold text-gray-900 mt-0.5">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-700 mt-1 leading-relaxed whitespace-pre-line">
                        {item.summary}
                      </p>
                    </div>
                  </div>

                  {canManageBulletin && idx === 0 && (
                    <button
                      type="button"
                      onClick={onOpenEditor}
                      title="Schwarzes Brett verwalten"
                      className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-100 transition-colors shrink-0"
                    >
                      <Settings2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 mt-3 pt-2.5 border-t border-amber-100">
                  {item.details && (
                    <button
                      type="button"
                      onClick={() => setReadingItem(item)}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Mehr lesen
                    </button>
                  )}
                  {linkedEvent && (
                    <button
                      type="button"
                      onClick={() => handleOpenLinkedEvent(linkedEvent.id)}
                      title={linkedEvent.title}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs max-w-full"
                    >
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate max-w-[220px]">{linkedEvent.title}</span>
                    </button>
                  )}
                  {routeMeta && (
                    <button
                      type="button"
                      onClick={() => handleOpenLinkedRoute(routeMeta.value)}
                      className={`px-3 py-1.5 rounded-lg text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs ${
                        routeMeta.value === 'arcade'
                          ? 'bg-amber-600 hover:bg-amber-700'
                          : 'bg-slate-800 hover:bg-slate-900'
                      }`}
                    >
                      {routeMeta.value === 'arcade' ? (
                        <Gamepad2 className="w-3.5 h-3.5" />
                      ) : (
                        <ExternalLink className="w-3.5 h-3.5" />
                      )}
                      {routeMeta.buttonLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDismiss(item.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Gelesen
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {readingItem && (() => {
        const readingLinkedEvent = readingItem.linkedEventId
          ? calendarEvents.find((c) => c.id === readingItem.linkedEventId)
          : undefined;
        const readingRouteMeta = getBulletinRouteMeta(readingItem.linkedRoute);
        return (
          <div className="fixed inset-0 z-[95] bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
              <div className="p-4 border-b border-gray-200 bg-amber-50 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 min-w-0">
                  <Pin className="w-4 h-4 text-amber-600 shrink-0 mt-1" />
                  <h3 className="font-bold text-gray-900 leading-snug">{readingItem.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReadingItem(null)}
                  className="p-1 text-gray-500 hover:bg-white rounded-lg shrink-0"
                  aria-label="Schließen"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto space-y-3 text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                <p className="font-semibold text-gray-900">{readingItem.summary}</p>
                {readingItem.details && <p>{readingItem.details}</p>}
                <div className="pt-2 text-xs text-gray-400">
                  {formatShortGermanDate(readingItem.validFrom)} · {readingItem.authorName}
                </div>
              </div>
              <div className="p-3 border-t border-gray-100 bg-gray-50 flex flex-wrap justify-end gap-2">
                {readingLinkedEvent && (
                  <button
                    type="button"
                    onClick={() => {
                      setReadingItem(null);
                      handleOpenLinkedEvent(readingLinkedEvent.id);
                    }}
                    title={readingLinkedEvent.title}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 max-w-full"
                  >
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate max-w-[200px]">{readingLinkedEvent.title}</span>
                  </button>
                )}
                {readingRouteMeta && (
                  <button
                    type="button"
                    onClick={() => {
                      setReadingItem(null);
                      handleOpenLinkedRoute(readingRouteMeta.value);
                    }}
                    className={`px-3.5 py-2 rounded-lg text-white text-xs font-bold inline-flex items-center gap-1.5 ${
                      readingRouteMeta.value === 'arcade'
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-slate-800 hover:bg-slate-900'
                    }`}
                  >
                    {readingRouteMeta.value === 'arcade' ? (
                      <Gamepad2 className="w-3.5 h-3.5" />
                    ) : (
                      <ExternalLink className="w-3.5 h-3.5" />
                    )}
                    {readingRouteMeta.buttonLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onDismiss(readingItem.id);
                    setReadingItem(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Als gelesen ausblenden
                </button>
                <button
                  type="button"
                  onClick={() => setReadingItem(null)}
                  className="px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-100"
                >
                  Schließen
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {isArchiveOpen && (
        <div className="fixed inset-0 z-[95] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-gray-200 bg-amber-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pin className="w-4 h-4 text-amber-600" />
                <h3 className="font-bold text-gray-900">Gelesene Mitteilungen</h3>
              </div>
              <button
                type="button"
                onClick={onCloseArchive}
                className="p-1 text-gray-500 hover:bg-white rounded-lg"
                aria-label="Schließen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3">
              {dismissedActiveItems.length === 0 ? (
                <p className="text-xs text-gray-500 italic text-center py-6">
                  Keine ausgeblendeten aktuellen Mitteilungen vorhanden.
                </p>
              ) : (
                dismissedActiveItems.map((item) => {
                  const linkedEvent = item.linkedEventId
                    ? calendarEvents.find((c) => c.id === item.linkedEventId)
                    : undefined;
                  const routeMeta = getBulletinRouteMeta(item.linkedRoute);
                  return (
                    <div key={item.id} className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                        Schwarzes Brett · {formatShortGermanDate(item.validFrom)}
                      </div>
                      <div className="font-bold text-sm text-gray-900">{item.title}</div>
                      <p className="text-xs text-gray-700 whitespace-pre-line">{item.summary}</p>
                      <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-amber-100">
                        {item.details && (
                          <button
                            type="button"
                            onClick={() => {
                              onCloseArchive();
                              setReadingItem(item);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-white hover:bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold inline-flex items-center gap-1"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            Mehr lesen
                          </button>
                        )}
                        {linkedEvent && (
                          <button
                            type="button"
                            onClick={() => {
                              onCloseArchive();
                              handleOpenLinkedEvent(linkedEvent.id);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span className="truncate max-w-[180px]">{linkedEvent.title}</span>
                          </button>
                        )}
                        {routeMeta && (
                          <button
                            type="button"
                            onClick={() => {
                              onCloseArchive();
                              handleOpenLinkedRoute(routeMeta.value);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-white text-xs font-bold inline-flex items-center gap-1 ${
                              routeMeta.value === 'arcade'
                                ? 'bg-amber-600 hover:bg-amber-700'
                                : 'bg-slate-800 hover:bg-slate-900'
                            }`}
                          >
                            {routeMeta.buttonLabel}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onUndismiss(item.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Wieder anheften
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {isEditorOpen && (
        <BulletinEditorModal
          items={items}
          calendarEvents={calendarEvents}
          authorName={authorName}
          onClose={onCloseEditor}
        />
      )}

      {isArcadeOpen && <SudokuView onClose={() => setIsArcadeOpen(false)} />}
    </>
  );
};
// --- END OF FILE ---
