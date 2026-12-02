// [2026-12-02] [10:58] - UX-IMPROVEMENT: Doppelte Karten bei gleichzeitigem eigenem Spiel und eigenem Fahr-/Betreuerdienst in der Datums-Timeline zu einer kombinierten Karte ("🏓 Spiel" + "☕ Dienst: Fahrer") zusammengeführt.
// [2026-12-02] [10:37] - UX-FEATURE: 1-Klick-Schnellfilter (Termine / Dienste / Aufgaben) mit Reset-Chip für den Kompass-Sprung in der Datums-Timeline ergänzt.
// [2026-12-01] - UX-REFACTOR: Ansichts-Steuerleiste in die gemeinsame Umschaltzeile ("Nach Themen | Nach Datum" + Einklapp-Optionen) im WelcomeDashboard zusammengeführt.
// [2026-12-01] - UX-IMPROVEMENT: Einheitliches DaysStepperInput-Feld (Variante A) für Termine & Dienste in der Datumsansicht eingebunden.
// [2026-11-26] - UX-FIX: Auswärts-Symbol einheitlich auf "🚗 " umgestellt.
// [2026-11-26] - UX-FIX: Heim-/Auswärts-Symbol ("🏠 " / "🚗 ") einheitlich wie im Kalender direkt vor den Titel verschoben statt extra Badge.
// [2026-11-26] - UX-IMPROVEMENT: Heim-/Auswärts-Kennzeichnung ("🏠 Heim" / "🚌 Auswärts") für Spiele in der Timeline ergänzt.
// [2026-11-26] - UX-IMPROVEMENT: Punktspiele (showInMatchPlan) werden in der Timeline mit eigenem Badge "🏓 Spiel" statt "📅 Termin" gekennzeichnet.
// [2026-11-26] - FEATURE: Chronologische Tages-Timeline (Termine, Dienste, Sitzungen & optional Aufgaben) für das Dashboard erstellt.
// src/features/Dashboard/components/DashboardChronologicalView.tsx
import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Coffee, CheckCircle2, Clock, ChevronRight, X } from 'lucide-react';
import type { Task } from '../../../core/types/models';

export type TimelineQuickFilter = 'ALL' | 'EVENTS' | 'SERVICES' | 'TASKS';

interface DashboardChronologicalViewProps {
  isAppUser: boolean;
  includeTasks: boolean;
  activeFilter?: TimelineQuickFilter;
  onClearFilter?: () => void;
  upcomingEvents: any[];
  upcomingServices: any[];
  myLogisticsDuties: any[];
  upcomingSessions: any[];
  myTasks: Task[];
  todayStart: number;
  onEditTask: (task: Task) => void;
  formatDate: (ms: number) => string;
}

type TimelineKind = 'MATCH' | 'EVENT' | 'SERVICE' | 'SESSION' | 'TASK';

interface TimelineEntry {
  key: string;
  kind: TimelineKind;
  time: number | null;
  dayKey: string;
  dayLabel: string;
  isOverdue: boolean;
  title: string;
  subtitle?: string;
  timeLabel: string;
  location?: string;
  driverNames?: string;
  departureTime?: string;
  myDutyRole?: string;
  onClick: () => void;
}

const getDayStartMs = (ms: number): number => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

const formatDayGroupLabel = (dayMs: number, todayStart: number): string => {
  const oneDay = 24 * 60 * 60 * 1000;
  if (dayMs < todayStart) return 'Überfällig';
  if (dayMs === todayStart) return 'Heute';
  if (dayMs === todayStart + oneDay) return 'Morgen';
  return new Date(dayMs).toLocaleDateString('de-DE', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

const formatTimeOnly = (ms: number): string => {
  return new Date(ms).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
};

export const DashboardChronologicalView: React.FC<DashboardChronologicalViewProps> = ({
  isAppUser,
  includeTasks,
  activeFilter = 'ALL',
  onClearFilter,
  upcomingEvents,
  upcomingServices,
  myLogisticsDuties,
  upcomingSessions,
  myTasks,
  todayStart,
  onEditTask
}) => {
  const navigate = useNavigate();

  const groupedTimeline = useMemo(() => {
    const items: TimelineEntry[] = [];
    const aboMatchByKey = new Map<string, TimelineEntry>();

    // 1. Vereinstermine & Punktspiele
    upcomingEvents.forEach(ev => {
      const ms = Number(ev.time || 0);
      if (!ms) return;
      const dayMs = getDayStartMs(ms);
      const isMatch = !!ev.showInMatchPlan;
      const entry: TimelineEntry = {
        key: `ev-${ev.id}`,
        kind: isMatch ? 'MATCH' : 'EVENT',
        time: ms,
        dayKey: String(dayMs),
        dayLabel: formatDayGroupLabel(dayMs, todayStart),
        isOverdue: false,
        title: ev.title,
        subtitle: ev.type === 'INTERN' ? 'Interne Sitzung' : isMatch ? 'Punktspiel' : 'Vereinstermin',
        timeLabel: formatTimeOnly(ms),
        location: ev.location,
        driverNames: ev.driverNames,
        departureTime: ev.departureTime,
        onClick: () => {
          if (ev.type === 'INTERN') {
            navigate(`/events/${ev.id}`);
          } else if (ev.type === 'ABO_CALENDAR') {
            navigate('/calendar', { state: { openEventSubId: ev.subId, openEventUid: ev.uid, targetDate: ev.time } });
          } else {
            navigate('/calendar', { state: { openEventId: ev.id, targetDate: ev.time } });
          }
        }
      };
      items.push(entry);
      if (ev.subId && ev.uid) {
        aboMatchByKey.set(`${ev.subId}|${ev.uid}`, entry);
      }
    });

    // 2. Kalender-Dienste
    upcomingServices.forEach(srv => {
      const ms = new Date(srv.startTime).getTime();
      if (!ms) return;
      const dayMs = getDayStartMs(ms);
      items.push({
        key: `srv-${srv.id}`,
        kind: 'SERVICE',
        time: ms,
        dayKey: String(dayMs),
        dayLabel: formatDayGroupLabel(dayMs, todayStart),
        isOverdue: false,
        title: srv.title,
        subtitle: 'Vereinsdienst',
        timeLabel: srv.isAllDay ? 'Ganztägig' : formatTimeOnly(ms),
        onClick: () => navigate('/calendar', { state: { openEventId: srv.id, targetDate: ms } })
      });
    });

    // 3. Logistik-Dienste (Fahrer / Betreuer)
    myLogisticsDuties.forEach(duty => {
      const ms = Number(duty.time || 0);
      if (!ms) return;
      const existingMatch = duty.subId && duty.uid ? aboMatchByKey.get(`${duty.subId}|${duty.uid}`) : undefined;
      if (existingMatch) {
        existingMatch.myDutyRole = duty.role || 'Saison-Dienst';
        existingMatch.driverNames = existingMatch.driverNames || duty.driverNames;
        existingMatch.departureTime = existingMatch.departureTime || duty.departureTime;
        return;
      }
      const dayMs = getDayStartMs(ms);
      items.push({
        key: `log-${duty.id}`,
        kind: 'SERVICE',
        time: ms,
        dayKey: String(dayMs),
        dayLabel: formatDayGroupLabel(dayMs, todayStart),
        isOverdue: false,
        title: duty.title,
        subtitle: duty.role || 'Saison-Dienst',
        timeLabel: formatTimeOnly(ms),
        driverNames: duty.driverNames,
        departureTime: duty.departureTime,
        onClick: () =>
          navigate('/calendar', {
            state: { openEventSubId: duty.subId, openEventUid: duty.uid, targetDate: ms }
          })
      });
    });

    // 4. Nächste Sitzungen (sofern App-Nutzer und nicht bereits als INTERN-Termin vorhanden)
    if (isAppUser) {
      const seenEventIds = new Set(upcomingEvents.filter(e => e.type === 'INTERN').map(e => e.id));
      upcomingSessions.forEach(sess => {
        if (seenEventIds.has(sess.id)) return;
        const ms = Number(sess.plannedStartTime || sess.startDate || 0);
        const dayMs = ms ? getDayStartMs(ms) : Number.MAX_SAFE_INTEGER;
        items.push({
          key: `sess-${sess.id}`,
          kind: 'SESSION',
          time: ms || null,
          dayKey: ms ? String(dayMs) : 'nodate',
          dayLabel: ms ? formatDayGroupLabel(dayMs, todayStart) : 'Ohne festes Datum',
          isOverdue: false,
          title: sess.title,
          subtitle: 'Sitzung',
          timeLabel: ms ? formatTimeOnly(ms) : 'Offen',
          onClick: () => navigate(`/events/${sess.id}`)
        });
      });
    }

    // 5. Optional: Aufgaben in Timeline einbeziehen
    if (isAppUser && includeTasks) {
      myTasks.forEach(task => {
        const ms = task.dueDate ? Number(task.dueDate) : null;
        const dayMs = ms ? getDayStartMs(ms) : Number.MAX_SAFE_INTEGER;
        const isOverdue = !!(ms && dayMs < todayStart);
        items.push({
          key: `task-${task.id}`,
          kind: 'TASK',
          time: ms,
          dayKey: isOverdue ? 'overdue' : ms ? String(dayMs) : 'nodate',
          dayLabel: isOverdue ? 'Überfällig' : ms ? formatDayGroupLabel(dayMs, todayStart) : 'Aufgaben ohne Frist',
          isOverdue,
          title: task.title,
          subtitle: `Fortschritt: ${task.progress || 0}%`,
          timeLabel: ms ? new Date(ms).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) : 'Ohne Frist',
          onClick: () => onEditTask(task)
        });
      });
    }

    // Chronologisch sortieren (Überfällig zuerst, dann nach Timestamp, ohne Datum am Ende)
    items.sort((a, b) => {
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      if (a.time === null && b.time === null) return a.title.localeCompare(b.title, 'de');
      if (a.time === null) return 1;
      if (b.time === null) return -1;
      return a.time - b.time;
    });

    const filteredItems = items.filter(item => {
      if (activeFilter === 'EVENTS') return item.kind === 'MATCH' || item.kind === 'EVENT' || item.kind === 'SESSION';
      if (activeFilter === 'SERVICES') return item.kind === 'SERVICE' || !!item.myDutyRole;
      if (activeFilter === 'TASKS') return item.kind === 'TASK';
      return true;
    });

    const groups: { key: string; label: string; isOverdue: boolean; isToday: boolean; items: TimelineEntry[] }[] = [];
    const groupMap = new Map<string, (typeof groups)[number]>();

    filteredItems.forEach(item => {
      let grp = groupMap.get(item.dayKey);
      if (!grp) {
        grp = {
          key: item.dayKey,
          label: item.dayLabel,
          isOverdue: item.isOverdue,
          isToday: item.dayKey === String(todayStart),
          items: []
        };
        groupMap.set(item.dayKey, grp);
        groups.push(grp);
      }
      grp.items.push(item);
    });

    return groups;
  }, [
    upcomingEvents,
    upcomingServices,
    myLogisticsDuties,
    upcomingSessions,
    myTasks,
    isAppUser,
    includeTasks,
    activeFilter,
    todayStart,
    navigate,
    onEditTask
  ]);

  const badgeConfig: Record<TimelineKind, { label: string; className: string; icon: React.ReactNode }> = {
    MATCH: {
      label: 'Spiel',
      className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      icon: <span className="text-[11px] leading-none">🏓</span>
    },
    EVENT: {
      label: 'Termin',
      className: 'bg-blue-100 text-blue-800 border-blue-200',
      icon: <Calendar className="w-3 h-3" />
    },
    SERVICE: {
      label: 'Dienst',
      className: 'bg-purple-100 text-purple-800 border-purple-200',
      icon: <Coffee className="w-3 h-3" />
    },
    SESSION: {
      label: 'Sitzung',
      className: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      icon: <Clock className="w-3 h-3" />
    },
    TASK: {
      label: 'Aufgabe',
      className: 'bg-amber-100 text-amber-900 border-amber-200',
      icon: <CheckCircle2 className="w-3 h-3" />
    }
  };

  const filterBannerMeta: Record<Exclude<TimelineQuickFilter, 'ALL'>, { label: string; classes: string; btnClasses: string }> = {
    EVENTS: {
      label: 'Gefiltert: Nur Termine & Spiele',
      classes: 'bg-blue-50 border-blue-200 text-blue-800',
      btnClasses: 'bg-white text-blue-700 border-blue-200 hover:bg-blue-100'
    },
    SERVICES: {
      label: 'Gefiltert: Nur deine Dienste',
      classes: 'bg-purple-50 border-purple-200 text-purple-800',
      btnClasses: 'bg-white text-purple-700 border-purple-200 hover:bg-purple-100'
    },
    TASKS: {
      label: 'Gefiltert: Nur fällige Aufgaben',
      classes: 'bg-red-50 border-red-200 text-red-800',
      btnClasses: 'bg-white text-red-700 border-red-200 hover:bg-red-100'
    }
  };

  return (
    <section className="space-y-4">
      {activeFilter !== 'ALL' && (
        <div className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-bold shadow-2xs ${filterBannerMeta[activeFilter].classes}`}>
          <span>{filterBannerMeta[activeFilter].label}</span>
          {onClearFilter && (
            <button
              type="button"
              onClick={onClearFilter}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors cursor-pointer shrink-0 ${filterBannerMeta[activeFilter].btnClasses}`}
            >
              <X className="w-3.5 h-3.5" />
              Alle zeigen
            </button>
          )}
        </div>
      )}

      {/* TIMELINE */}
      {groupedTimeline.length === 0 ? (
        <div className="bg-white border border-gray-200 p-8 rounded-xl text-center text-gray-500 text-sm">
          Keine anstehenden Einträge im gewählten Zeitraum.
        </div>
      ) : (
        <div className="space-y-5">
          {groupedTimeline.map(group => (
            <div key={group.key} className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <span
                  className={`text-xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                    group.isOverdue
                      ? 'bg-red-100 text-red-800 border-red-200'
                      : group.isToday
                        ? 'bg-blue-600 text-white border-blue-700'
                        : 'bg-gray-100 text-gray-700 border-gray-200'
                  }`}
                >
                  {group.label}
                </span>
                <div className="h-px bg-gray-200 flex-1" />
              </div>

              <div className="space-y-2">
                {group.items.map(item => {
                  const cfg = badgeConfig[item.kind];
                  const locLower = (item.location || '').toLowerCase();
                  const isHome = item.kind === 'MATCH' && locLower.includes('maisach');
                  const isAway = item.kind === 'MATCH' && !!item.location && !isHome;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={item.onClick}
                      className={`w-full text-left bg-white border p-3.5 rounded-xl shadow-xs hover:shadow-md transition-all group flex items-center justify-between gap-3 ${
                        item.isOverdue
                          ? 'border-red-200 hover:border-red-400 bg-red-50/30'
                          : 'border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border ${cfg.className}`}>
                            {cfg.icon}
                            {cfg.label}
                          </span>
                          {item.myDutyRole && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border bg-purple-100 text-purple-800 border-purple-200">
                              <Coffee className="w-3 h-3" />
                              Dienst: {item.myDutyRole}
                            </span>
                          )}
                          <span className="text-xs font-bold text-gray-500">{item.timeLabel}</span>
                          {item.subtitle && item.kind === 'SERVICE' && (
                            <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                              {item.subtitle}
                            </span>
                          )}
                          {item.subtitle && item.kind === 'TASK' && (
                            <span className="text-[11px] font-semibold text-gray-500">{item.subtitle}</span>
                          )}
                        </div>

                        <h3 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors leading-snug truncate">
                          {isHome ? '🏠 ' : isAway ? '🚗 ' : ''}{item.title}
                        </h3>

                        {(item.departureTime || item.driverNames) && (
                          <div className="mt-1.5 text-xs text-gray-600 flex items-center bg-gray-50 border border-gray-200 px-2 py-1 rounded-md w-max">
                            <span className="mr-1.5">🚗</span>
                            {item.departureTime ? (
                              <span>
                                Abfahrt: <strong className="text-gray-900">{item.departureTime} Uhr</strong>
                                {item.driverNames ? ` (${item.driverNames})` : ''}
                              </span>
                            ) : (
                              <span>
                                Fahrer: <strong className="text-gray-900">{item.driverNames}</strong>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-blue-500 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
// --- END OF FILE ---
