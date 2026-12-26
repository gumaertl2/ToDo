// [2026-12-22] - FEATURE: Schwarzes Brett (DashboardBulletinWidget) oberhalb der Dashboard-Karten integriert (gesteuert über viewAppUsers / Admin).
// [2026-12-02] [10:38] - UX-FEATURE: Kompass-Links ("Termine", "Dienste", "fällige Aufgaben") steuern im Modus "Nach Datum" einen 1-Klick-Schnellfilter auf der Timeline (inkl. Singular/Plural-Feinschliff).
// [2026-12-01] - UX-IMPROVEMENT: Umschalter "Nach Themen | Nach Datum" aus dem Begrüßungs-Header direkt über den Termin-/Timeline-Bereich verschoben und Datums-Optionen hinter einem kompakten Einstellungs-Button gebündelt.
// [2026-12-01] - UX-FEATURE: Konfigurierbare Zeiträume für Geburtstage (Default 7), Ehrungen (Default 30) und Rückblick (Default 3) im WelcomeDashboard (localStorage-persistiert) ergänzt.
// [2026-12-01] - FEATURE: DashboardCelebrationsWidget für Berechtigte (viewEhrungen) oberhalb des Dashboard-Grids integriert.
// [2026-11-26] - FEATURE: 1-Klick-Umschalter ("Nach Themen" vs. "Nach Datum") inkl. Option "Aufgaben separat / in Liste" (localStorage-persistiert) im Dashboard ergänzt.
// [2026-10-18] - UX-FEATURE: Kompass-Zähler ("Termine", "Dienste", "fällige Aufgaben") im WelcomeDashboard als klickbare Smooth-Scroll-Sprungmarken zu den jeweiligen Kacheln ausgebaut (ideal für Mobile).
// [2026-10-12] - REFACTOR: WelcomeDashboard massiv verschlankt. Komplette Daten-Logik (useDashboardData) und UI-Blöcke in eigenständige Dateien/Widgets ausgelagert.
// [2026-10-11] - UX-FEATURE: Fahrer und Abfahrtszeit (departureTime) direkt in den Termin-Karten des Dashboards integriert. Bei fehlender Zeit wird bewusst keine Platzhalterzeit angezeigt.
// [2026-10-09] - BUGFIX: Deep-Link Architektur repariert. Dashboard sendet nun saubere Datenpakete (openEventSubId, openEventUid) für Abos und Logistik an den Kalender, um Race Conditions beim String-Parsing zu vermeiden.
// [2026-10-09] - UX-FIX: "Alle zeigen" Button bei Diensten als intelligenter Toggle (merkt sich den vorherigen Zeitraum und springt über "Standardansicht" wieder dorthin zurück).
// [2026-10-09] - UX-FIX: "Alle zeigen" Button für Dienste ergänzt (setzt Lookahead auf 365 Tage). Deep-Link ID für Logistik-Dienste repariert, damit sich das Kalender-Modal öffnet.
// [2026-10-09] - FEATURE: Logistik-Engine im Dashboard ergänzt. Das Dashboard scannt nun alle MatchLineup-Schattenakten und blendet zugewiesene Fahrer/Betreuer-Dienste vollautomatisch unter "Meine Dienste" als Action-Card ein.
// [2026-06-11] - ARCHITEKTUR-UPGRADE: WelcomeDashboard zur Kommandozentrale ausgebaut. "Nächste Sitzungen" und WhatsApp-Erinnerungen integriert. 
// src/features/Dashboard/WelcomeDashboard.tsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, LayoutGrid, CalendarClock, SlidersHorizontal, Layers, CheckCircle2, Pin, Gamepad2, Trophy, X } from 'lucide-react';
import { useClubStore } from '../../store/useClubStore';
import { ItemFormModal } from '../Shared/ItemFormModal';
import { DaysStepperInput } from '../Shared/DaysStepperInput';
import type { Task } from '../../core/types/models';

// Import der neuen Hooks und Widgets
import { useDashboardData } from './hooks/useDashboardData';
import { DashboardEventsWidget } from './components/DashboardEventsWidget';
import { DashboardServicesWidget } from './components/DashboardServicesWidget';
import { DashboardSessionsWidget } from './components/DashboardSessionsWidget';
import { DashboardTasksWidget } from './components/DashboardTasksWidget';
import { DashboardChronologicalView } from './components/DashboardChronologicalView';
import type { TimelineQuickFilter } from './components/DashboardChronologicalView';
import { DashboardCelebrationsWidget } from './components/DashboardCelebrationsWidget';
import { DashboardBulletinWidget } from './components/DashboardBulletinWidget';
import {
  dismissBulletinId,
  getDismissedBulletinIds,
  isBulletinEligibleForUser,
  subscribeBulletinItems,
  undismissBulletinId,
} from './utils/bulletinService';
import type { BulletinItem } from './utils/bulletinService';
import { SudokuView } from '../Sudoku/components/SudokuView';
import type { SudokuDifficulty } from '../Sudoku/hooks/useSudokuGame';
import {
  acknowledgeArcadeRankSnapshot,
  evaluateAndSyncArcadeRankAlerts,
  loadArcadeRankAlarmMode,
} from '../../core/utils/arcadeRankAlarm';
import type { ArcadeRankAlarmMode, ArcadeRankDropAlert } from '../../core/utils/arcadeRankAlarm';

export const WelcomeDashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    helpers,
    roleProfiles,
    calendarEvents,
    saveAgendaItem,
    fetchTasks,
    events,
    sudokuScores,
    maxBlockScores,
    arcadeScoresLoaded,
    fetchSudokuScores,
  } = useClubStore();

  const [arcadeLaunch, setArcadeLaunch] = useState<{
    open: boolean;
    initialGame?: 'SUDOKU' | 'MAXBLOCK';
    initialDifficulty?: SudokuDifficulty;
  }>({ open: false });
  const [rankAlarmMode, setRankAlarmMode] = useState<ArcadeRankAlarmMode>(() =>
    loadArcadeRankAlarmMode(user?.id)
  );
  const [rankAlertAckTick, setRankAlertAckTick] = useState(0);

  useEffect(() => {
    setRankAlarmMode(loadArcadeRankAlarmMode(user?.id));
  }, [user?.id, arcadeLaunch.open]);

  // Quoten-Schutz: Arcade-Scores auf dem Startbildschirm NUR laden, wenn der Nutzer den Rang-Alarm aktiv eingeschaltet hat!
  useEffect(() => {
    if (user?.id && rankAlarmMode !== 'off') {
      fetchSudokuScores().catch(() => {});
    }
  }, [user?.id, rankAlarmMode, fetchSudokuScores]);

  const rankAlerts = useMemo<ArcadeRankDropAlert[]>(() => {
    if (!user?.id || rankAlarmMode === 'off' || !arcadeScoresLoaded) return [];
    return evaluateAndSyncArcadeRankAlerts(user.id, rankAlarmMode, sudokuScores, maxBlockScores);
  }, [user?.id, rankAlarmMode, arcadeScoresLoaded, sudokuScores, maxBlockScores, rankAlertAckTick]);

  const handleDismissRankAlerts = () => {
    if (!user?.id) return;
    acknowledgeArcadeRankSnapshot(user.id, sudokuScores, maxBlockScores);
    setRankAlertAckTick((t) => t + 1);
  };

  const handleCounterRankAlert = (alertItem: ArcadeRankDropAlert) => {
    if (user?.id) {
      acknowledgeArcadeRankSnapshot(user.id, sudokuScores, maxBlockScores);
      setRankAlertAckTick((t) => t + 1);
    }
    setArcadeLaunch({
      open: true,
      initialGame: alertItem.game,
      initialDifficulty: alertItem.difficulty,
    });
  };

  const [bulletinItems, setBulletinItems] = useState<BulletinItem[]>([]);
  const [dismissedBulletinIds, setDismissedBulletinIds] = useState<string[]>(() => getDismissedBulletinIds());
  const [isBulletinEditorOpen, setIsBulletinEditorOpen] = useState(false);
  const [isBulletinArchiveOpen, setIsBulletinArchiveOpen] = useState(false);

  useEffect(() => {
    const unsub = subscribeBulletinItems(setBulletinItems);
    return () => unsub();
  }, []);

  const currentProfile = roleProfiles.find((p) => p.id === user?.roleProfileId);
  const canManageBulletin = Boolean(
    user?.roleProfileId === 'pro-admin' ||
      user?.rolle === 'ADMIN' ||
      currentProfile?.permissions?.viewAppUsers ||
      user?.permissions?.canManageUsers
  );
  const userHelperStatus = helpers.find(
    (h) => h.email && user?.email && h.email.toLowerCase() === user.email.toLowerCase()
  )?.memberStatus;
  const dismissedActiveBulletinCount = bulletinItems.filter(
    (item) => dismissedBulletinIds.includes(item.id) && isBulletinEligibleForUser(item, userHelperStatus)
  ).length;

  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Task | null>(null);

  const eventsSectionRef = useRef<HTMLDivElement>(null);
  const servicesSectionRef = useRef<HTMLDivElement>(null);
  const tasksSectionRef = useRef<HTMLDivElement>(null);

  const scrollToSection = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // --- DYNAMISCHE LOOKAHEAD STATES (mit LocalStorage Persistenz) ---
  const [eventsLookahead, setEventsLookahead] = useState<number>(() => {
    const saved = localStorage.getItem('dashboard_events_lookahead');
    return saved !== null ? parseInt(saved, 10) : 14;
  });

  const [servicesLookahead, setServicesLookahead] = useState<number>(() => {
    const saved = localStorage.getItem('dashboard_services_lookahead');
    return saved !== null ? parseInt(saved, 10) : 14;
  });
  
  const [previousServicesLookahead, setPreviousServicesLookahead] = useState<number>(14);

  const [tasksLookahead, setTasksLookahead] = useState<number>(() => {
    const saved = localStorage.getItem('dashboard_tasks_lookahead');
    return saved !== null ? parseInt(saved, 10) : 14;
  });

  const [birthdayLookahead, setBirthdayLookahead] = useState<number>(() => {
    const saved = localStorage.getItem('dashboard_birthday_lookahead');
    const parsed = saved !== null ? parseInt(saved, 10) : NaN;
    return !isNaN(parsed) ? parsed : 7;
  });

  const [anniversaryLookahead, setAnniversaryLookahead] = useState<number>(() => {
    const saved = localStorage.getItem('dashboard_anniversary_lookahead');
    const parsed = saved !== null ? parseInt(saved, 10) : NaN;
    return !isNaN(parsed) ? parsed : 30;
  });

  const [celebrationsLookback, setCelebrationsLookback] = useState<number>(() => {
    const saved = localStorage.getItem('dashboard_celebrations_lookback');
    const parsed = saved !== null ? parseInt(saved, 10) : NaN;
    return !isNaN(parsed) ? parsed : 3;
  });

  const [viewMode, setViewMode] = useState<'topics' | 'date'>(() => {
    try {
      return localStorage.getItem('papatodo_dashboard_view_mode') === 'date' ? 'date' : 'topics';
    } catch {
      return 'topics';
    }
  });

  const [includeTasksInTimeline, setIncludeTasksInTimeline] = useState<boolean>(() => {
    try {
      return localStorage.getItem('papatodo_dashboard_timeline_tasks') === 'true';
    } catch {
      return false;
    }
  });

  const [showTimelineSettings, setShowTimelineSettings] = useState<boolean>(false);
  const [timelineFilter, setTimelineFilter] = useState<TimelineQuickFilter>('ALL');

  const handleCompassJump = (target: 'EVENTS' | 'SERVICES' | 'TASKS') => {
    if (viewMode === 'topics') {
      if (target === 'EVENTS') scrollToSection(eventsSectionRef);
      else if (target === 'SERVICES') scrollToSection(servicesSectionRef);
      else scrollToSection(tasksSectionRef);
      return;
    }

    // Modus "Nach Datum"
    if (target === 'TASKS' && !includeTasksInTimeline) {
      setTimelineFilter('ALL');
      scrollToSection(tasksSectionRef);
      return;
    }

    setTimelineFilter(prev => (prev === target ? 'ALL' : target));
    scrollToSection(eventsSectionRef);
  };

  useEffect(() => { localStorage.setItem('dashboard_events_lookahead', eventsLookahead.toString()); }, [eventsLookahead]);
  useEffect(() => { localStorage.setItem('dashboard_services_lookahead', servicesLookahead.toString()); }, [servicesLookahead]);
  useEffect(() => { localStorage.setItem('dashboard_tasks_lookahead', tasksLookahead.toString()); }, [tasksLookahead]);
  useEffect(() => { localStorage.setItem('dashboard_birthday_lookahead', birthdayLookahead.toString()); }, [birthdayLookahead]);
  useEffect(() => { localStorage.setItem('dashboard_anniversary_lookahead', anniversaryLookahead.toString()); }, [anniversaryLookahead]);
  useEffect(() => { localStorage.setItem('dashboard_celebrations_lookback', celebrationsLookback.toString()); }, [celebrationsLookback]);
  useEffect(() => {
    try { localStorage.setItem('papatodo_dashboard_view_mode', viewMode); } catch { /* ignore */ }
    if (viewMode === 'topics') setTimelineFilter('ALL');
  }, [viewMode]);
  useEffect(() => {
    try { localStorage.setItem('papatodo_dashboard_timeline_tasks', String(includeTasksInTimeline)); } catch { /* ignore */ }
    if (!includeTasksInTimeline && timelineFilter === 'TASKS') setTimelineFilter('ALL');
  }, [includeTasksInTimeline, timelineFilter]);
  
  const handleToggleServicesLookahead = () => {
    if (servicesLookahead === 365) {
      setServicesLookahead(previousServicesLookahead);
    } else {
      setPreviousServicesLookahead(servicesLookahead);
      setServicesLookahead(365);
    }
  };

  const formatDate = (ms: number) => {
    const d = new Date(ms);
    return d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  // --- GEHIRN (DATEN-LOGIK) ---
  const {
    isAppUser,
    canViewEhrungen,
    upcomingCelebrations,
    myTasks,
    totalOpenTasksCount,
    upcomingEvents,
    upcomingServices,
    myLogisticsDuties,
    totalServicesCount,
    upcomingSessions,
    pendingWhatsAppReminders,
    todayStart
  } = useDashboardData(
    eventsLookahead,
    servicesLookahead,
    tasksLookahead,
    birthdayLookahead,
    anniversaryLookahead,
    celebrationsLookback
  );

  const handleEditTask = (task: Task) => {
    setEditingItem(task);
    setIsItemModalOpen(true);
  };

  const renderViewModeControls = () => (
    <div className="space-y-2.5 mb-4">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center bg-white p-1 rounded-xl border border-gray-200 shadow-xs shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('topics')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'topics' ? 'bg-blue-600 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Nach Themen
          </button>
          <button
            type="button"
            onClick={() => setViewMode('date')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'date' ? 'bg-blue-600 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            Nach Datum
          </button>
        </div>

        {viewMode === 'date' && (
          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline text-xs text-gray-500 truncate">
              Termine {eventsLookahead}T · Dienste {servicesLookahead}T
              {isAppUser ? (includeTasksInTimeline ? ' · inkl. Aufgaben' : ' · Aufgaben separat') : ''}
            </span>
            <button
              type="button"
              onClick={() => setShowTimelineSettings(prev => !prev)}
              title="Zeitraum & Aufgaben-Anzeige anpassen"
              className={`p-1.5 sm:p-2 rounded-xl border shadow-xs transition-colors cursor-pointer shrink-0 ${
                showTimelineSettings
                  ? 'bg-blue-600 text-white border-blue-700'
                  : 'bg-white hover:bg-blue-50 text-blue-700 border-gray-200'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {viewMode === 'date' && showTimelineSettings && (
        <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <DaysStepperInput
              value={eventsLookahead}
              onValueChange={setEventsLookahead}
              min={1}
              max={365}
              color="blue"
              prefix="Termine:"
              title="Vorschau Termine in Tagen"
            />
            <DaysStepperInput
              value={servicesLookahead}
              onValueChange={setServicesLookahead}
              min={1}
              max={365}
              color="purple"
              prefix="Dienste:"
              title="Vorschau Dienste in Tagen"
            />
          </div>

          {isAppUser && (
            <div className="inline-flex items-center bg-gray-100 p-0.5 rounded-lg border border-gray-200">
              <button
                type="button"
                onClick={() => setIncludeTasksInTimeline(false)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  !includeTasksInTimeline ? 'bg-white text-blue-700 shadow-2xs' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Layers className="w-3 h-3" />
                Aufgaben separat
              </button>
              <button
                type="button"
                onClick={() => setIncludeTasksInTimeline(true)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  includeTasksInTimeline ? 'bg-white text-blue-700 shadow-2xs' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                Aufgaben in Liste
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">Hallo {user?.name.split(' ')[0] || 'Gast'}! 👋</h1>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setArcadeLaunch({ open: true })}
                title="Pausen-Spiele (Sudoku & MaxBlock) öffnen"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-gray-700 hover:text-blue-700 border border-gray-200 text-xs font-bold transition-colors shadow-2xs cursor-pointer"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Spiele</span>
              </button>
              {dismissedActiveBulletinCount > 0 && (
                <button
                  type="button"
                  onClick={() => setIsBulletinArchiveOpen(true)}
                  title="Ausgeblendete aktuelle Mitteilungen anzeigen"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold transition-colors shadow-2xs"
                >
                  <Pin className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Gelesen ({dismissedActiveBulletinCount})</span>
                  <span className="sm:hidden">({dismissedActiveBulletinCount})</span>
                </button>
              )}
              {canManageBulletin && (
                <button
                  type="button"
                  onClick={() => setIsBulletinEditorOpen(true)}
                  title="Schwarzes Brett verwalten"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors shadow-2xs"
                >
                  <Pin className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Schwarzes Brett</span>
                  <span className="sm:hidden">Brett</span>
                </button>
              )}
            </div>
          </div>
          <p className="text-lg text-gray-600 mt-2">
            Hier ist dein Kompass. In deinem eingestellten Zeitraum stehen{' '}
            <button
              type="button"
              onClick={() => handleCompassJump('EVENTS')}
              title={viewMode === 'date' ? 'Klicken zum Filtern auf Termine & Spiele' : 'Zu deinen Terminen springen'}
              className={`font-bold transition-all cursor-pointer ${
                viewMode === 'date' && timelineFilter === 'EVENTS'
                  ? 'bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded-md ring-1 ring-blue-300'
                  : 'text-blue-600 underline decoration-blue-300 underline-offset-4 hover:text-blue-800 hover:decoration-blue-600'
              }`}
            >
              {upcomingEvents.length} {upcomingEvents.length === 1 ? 'Termin' : 'Termine'}
            </button>
            {isAppUser ? (
              <>
                ,{' '}
                <button
                  type="button"
                  onClick={() => handleCompassJump('SERVICES')}
                  title={viewMode === 'date' ? 'Klicken zum Filtern auf deine Dienste' : 'Zu deinen Diensten springen'}
                  className={`font-bold transition-all cursor-pointer ${
                    viewMode === 'date' && timelineFilter === 'SERVICES'
                      ? 'bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded-md ring-1 ring-purple-300'
                      : 'text-purple-600 underline decoration-purple-300 underline-offset-4 hover:text-purple-800 hover:decoration-purple-600'
                  }`}
                >
                  {totalServicesCount} {totalServicesCount === 1 ? 'Dienst' : 'Dienste'}
                </button>{' '}
                und{' '}
                <button
                  type="button"
                  onClick={() => handleCompassJump('TASKS')}
                  title={viewMode === 'date' && includeTasksInTimeline ? 'Klicken zum Filtern auf fällige Aufgaben' : 'Zu deinen Aufgaben springen'}
                  className={`font-bold transition-all cursor-pointer ${
                    viewMode === 'date' && includeTasksInTimeline && timelineFilter === 'TASKS'
                      ? 'bg-red-100 text-red-800 px-1.5 py-0.5 rounded-md ring-1 ring-red-300'
                      : 'text-red-600 underline decoration-red-300 underline-offset-4 hover:text-red-800 hover:decoration-red-600'
                  }`}
                >
                  {myTasks.length} {myTasks.length === 1 ? 'fällige Aufgabe' : 'fällige Aufgaben'}
                </button>{' '}
                für dich an.
              </>
            ) : (
              <>
                {' '}und{' '}
                <button
                  type="button"
                  onClick={() => handleCompassJump('SERVICES')}
                  title={viewMode === 'date' ? 'Klicken zum Filtern auf deine Dienste' : 'Zu deinen Diensten springen'}
                  className={`font-bold transition-all cursor-pointer ${
                    viewMode === 'date' && timelineFilter === 'SERVICES'
                      ? 'bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded-md ring-1 ring-purple-300'
                      : 'text-purple-600 underline decoration-purple-300 underline-offset-4 hover:text-purple-800 hover:decoration-purple-600'
                  }`}
                >
                  {totalServicesCount} {totalServicesCount === 1 ? 'Dienst' : 'Dienste'}
                </button>{' '}
                für dich an.
              </>
            )}
          </p>

          {rankAlerts.length > 0 && (
            <div className="mt-3 flex flex-col gap-1.5">
              {rankAlerts.map((alertItem) => {
                const rankChangeText =
                  alertItem.currentRank !== null
                    ? `Platz ${alertItem.previousRank} → jetzt Platz ${alertItem.currentRank}`
                    : `von Platz ${alertItem.previousRank} aus den Top 10 verdrängt`;
                const headline = alertItem.overtakenByName
                  ? `${alertItem.overtakenByName} hat dich bei ${alertItem.disciplineLabel} überholt (${rankChangeText})`
                  : `Rangwechsel bei ${alertItem.disciplineLabel} (${rankChangeText})`;

                return (
                  <div
                    key={alertItem.discipline}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-blue-50/80 border border-blue-200 text-xs text-blue-950 shadow-2xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Trophy className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="font-medium truncate">{headline}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCounterRankAlert(alertItem)}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] transition-colors cursor-pointer"
                      >
                        Kontern
                      </button>
                      <button
                        type="button"
                        onClick={handleDismissRankAlerts}
                        title="Hinweis ausblenden"
                        className="p-1 rounded-lg text-blue-400 hover:text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Schwarzes Brett (befristete Vereins-Infos & App-Neuigkeiten) */}
        <DashboardBulletinWidget
          items={bulletinItems}
          dismissedIds={dismissedBulletinIds}
          onDismiss={(id) => setDismissedBulletinIds(dismissBulletinId(id))}
          onUndismiss={(id) => setDismissedBulletinIds(undismissBulletinId(id))}
          calendarEvents={calendarEvents}
          userHelperStatus={userHelperStatus}
          canManageBulletin={canManageBulletin}
          authorName={user?.name || 'Vorstand'}
          isEditorOpen={isBulletinEditorOpen}
          onOpenEditor={() => setIsBulletinEditorOpen(true)}
          onCloseEditor={() => setIsBulletinEditorOpen(false)}
          isArchiveOpen={isBulletinArchiveOpen}
          onCloseArchive={() => setIsBulletinArchiveOpen(false)}
        />

        {/* WhatsApp Reminder Alert */}
        {isAppUser && pendingWhatsAppReminders > 0 && (
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl shadow-md p-4 sm:p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center">
              <div className="bg-white/20 p-3 rounded-full mr-4 shrink-0">
                <MessageCircle className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Erinnerungen versenden</h2>
                <p className="text-green-50 text-sm mt-0.5 max-w-md">Es gibt anstehende Termine oder Aufgaben, für die du eine WhatsApp-Benachrichtigung an die Verantwortlichen schicken musst.</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/reminders')}
              className="w-full sm:w-auto px-5 py-2.5 bg-white text-green-700 font-bold rounded-lg shadow-sm hover:bg-green-50 transition-colors flex items-center justify-center shrink-0"
            >
              <span className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full mr-2">{pendingWhatsAppReminders}</span>
              Jetzt erledigen
            </button>
          </div>
        )}

        {/* Geburtstage & Ehrungen (nur für Berechtigte; blendet sich bei 0 Einträgen außerhalb des Edit-Modus von selbst aus) */}
        {canViewEhrungen && (
          <DashboardCelebrationsWidget
            items={upcomingCelebrations}
            birthdayLookahead={birthdayLookahead}
            onBirthdayLookaheadChange={setBirthdayLookahead}
            anniversaryLookahead={anniversaryLookahead}
            onAnniversaryLookaheadChange={setAnniversaryLookahead}
            celebrationsLookback={celebrationsLookback}
            onCelebrationsLookbackChange={setCelebrationsLookback}
          />
        )}

        {/* DASHBOARD GRID */}
        {viewMode === 'date' ? (
          <div className={`grid grid-cols-1 ${isAppUser && !includeTasksInTimeline ? 'lg:grid-cols-12' : ''} gap-6 lg:gap-8`}>
            <div ref={eventsSectionRef} className={`${isAppUser && !includeTasksInTimeline ? 'lg:col-span-7' : 'w-full max-w-4xl'} scroll-mt-4`}>
              {renderViewModeControls()}
              <DashboardChronologicalView
                isAppUser={isAppUser}
                includeTasks={includeTasksInTimeline}
                activeFilter={timelineFilter}
                onClearFilter={() => setTimelineFilter('ALL')}
                upcomingEvents={upcomingEvents}
                upcomingServices={upcomingServices}
                myLogisticsDuties={myLogisticsDuties}
                upcomingSessions={upcomingSessions}
                myTasks={myTasks}
                todayStart={todayStart}
                onEditTask={handleEditTask}
                formatDate={formatDate}
              />
            </div>

            {isAppUser && !includeTasksInTimeline && (
              <div ref={tasksSectionRef} className="lg:col-span-5 scroll-mt-4">
                <DashboardTasksWidget
                  tasksLookahead={tasksLookahead}
                  onLookaheadChange={setTasksLookahead}
                  totalOpenTasksCount={totalOpenTasksCount}
                  myTasks={myTasks}
                  onEditTask={handleEditTask}
                  user={user}
                  todayStart={todayStart}
                />
              </div>
            )}
          </div>
        ) : (
          <div className={`grid grid-cols-1 ${isAppUser ? 'lg:grid-cols-12' : ''} gap-6 lg:gap-8`}>
            
            {/* LINKE SPALTE */}
            <div className={`${isAppUser ? 'lg:col-span-7' : 'w-full max-w-3xl'} space-y-8`}>
              
              <div ref={eventsSectionRef} className="scroll-mt-4">
                {renderViewModeControls()}
                <DashboardEventsWidget 
                  eventsLookahead={eventsLookahead}
                  onLookaheadChange={setEventsLookahead}
                  upcomingEvents={upcomingEvents}
                  formatDate={formatDate}
                />
              </div>

              <div ref={servicesSectionRef} className="scroll-mt-4">
                <DashboardServicesWidget 
                  servicesLookahead={servicesLookahead}
                  onLookaheadChange={setServicesLookahead}
                  onToggleServicesLookahead={handleToggleServicesLookahead}
                  totalServicesCount={totalServicesCount}
                  upcomingServices={upcomingServices}
                  myLogisticsDuties={myLogisticsDuties}
                  formatDate={formatDate}
                />
              </div>
              
              {isAppUser && (
                <DashboardSessionsWidget 
                  upcomingSessions={upcomingSessions}
                  events={events}
                />
              )}
            </div>

            {/* RECHTE SPALTE (ToDos) */}
            {isAppUser && (
              <div ref={tasksSectionRef} className="lg:col-span-5 scroll-mt-4">
                <DashboardTasksWidget 
                  tasksLookahead={tasksLookahead}
                  onLookaheadChange={setTasksLookahead}
                  totalOpenTasksCount={totalOpenTasksCount}
                  myTasks={myTasks}
                  onEditTask={handleEditTask}
                  user={user}
                  todayStart={todayStart}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODALS */}
      {isAppUser && editingItem && (
        <ItemFormModal
          key={editingItem.id}
          isOpen={isItemModalOpen}
          existingItem={editingItem}
          isFixedType={true}
          onClose={() => { setIsItemModalOpen(false); setEditingItem(null); }}
          onSave={async (data) => {
            const result = await saveAgendaItem(data);
            if (!result || (result && !result.success)) {
              throw new Error(result?.error?.message || "Fehler beim Speichern in Firebase.");
            }
            if (typeof fetchTasks === 'function') {
               await fetchTasks();
            }
            setIsItemModalOpen(false);
            setEditingItem(null);
          }}
        />
      )}
      {arcadeLaunch.open && (
        <SudokuView
          initialGame={arcadeLaunch.initialGame}
          initialDifficulty={arcadeLaunch.initialDifficulty}
          onClose={() => setArcadeLaunch({ open: false })}
        />
      )}
    </div>
  );
};
// --- END OF FILE ---