// [2026-12-01] - UX-IMPROVEMENT: Vorlaufzeiten für Geburtstage (Default 7), Runde/Jubiläen (Default 30) und Rückblick (Default 3) frei konfigurierbar gemacht.
// [2026-12-01] - UX-IMPROVEMENT: 3-Tage-Rückblick für nachträgliche Geburtstags-/Jubiläumswünsche sowie Handynummer-Erkennung (whatsappPhone) in useDashboardData ergänzt.
// [2026-12-01] - FEATURE: Geburtstage (7 Tage) sowie runde Geburtstage & Vereinsjubiläen (30 Tage) für Berechtigte (viewEhrungen) im Dashboard ergänzt.
// [2026-11-26] - UX-IMPROVEMENT: Location bei upcomingEvents für die Heim-/Auswärts-Kennzeichnung ("🏠 Heim" / "🚌 Auswärts") im Dashboard ergänzt.
// [2026-11-26] - UX-IMPROVEMENT: Bei Logistik-/Saison-Diensten im Dashboard wird nun direkt die zugehörige Mannschaft (sub.name, z. B. "J1: ...") vorangestellt.
// [2026-10-13] - BUGFIX: Dashboard an Stable-ID Architektur (generateStableEventId) angebunden, damit Fahrer/Betreuer Dienste wieder korrekt gefunden werden.
// [2026-10-12] - BUGFIX: Vergangenheits-Filter (todayStart <= eventDateStart) in pendingWhatsAppReminders nachgerüstet, um Diskrepanzen zur RemindersView/Navigation zu verhindern.
// [2026-10-12] - REFACTOR: Dashboard Daten-Logik (Events, ToDos, Dienste, Sitzungen) aus WelcomeDashboard in Custom Hook ausgelagert.
// src/features/Dashboard/hooks/useDashboardData.ts
import { useMemo, useCallback } from 'react';
import { useClubStore } from '../../../store/useClubStore';
import { generateStableEventId } from '../../Users/hooks/useMatchLineupMatrix';

export interface DashboardCelebrationItem {
  id: string;
  helperId: string;
  name: string;
  memberStatus: string;
  kind: 'BIRTHDAY' | 'ROUND_BIRTHDAY' | 'ANNIVERSARY';
  value: number;
  daysUntil: number;
  occurrenceDateLabel: string;
  occurrenceYear: number;
  whatsappPhone?: string;
}

const DEFAULT_ROUND_BIRTHDAYS = [18, 30, 40, 50, 60, 65, 70, 75, 80, 85, 90, 95, 100];
const DEFAULT_ROUND_ANNIVERSARIES = [10, 20, 25, 30, 40, 50, 60, 70, 75, 80];

export const useDashboardData = (
  eventsLookahead: number,
  servicesLookahead: number,
  tasksLookahead: number,
  birthdayLookahead: number = 7,
  anniversaryLookahead: number = 30,
  celebrationsLookback: number = 3
) => {
  const { 
    user, 
    tasks, 
    events, 
    calendarEvents,
    calendarSubscriptions,
    helpers,
    roleProfiles,
    matchLineups
  } = useClubStore();

  // RECHTE-CHECK & DOMAIN LANGUAGE (App-Nutzer vs. reiner Helfer)
  const userRoleProfile = roleProfiles?.find(p => p.id === user?.roleProfileId);
  const canManageEvents = !!(userRoleProfile?.permissions as any)?.manageEvents || !!(user?.permissions as any)?.manageEvents;
  const canManageTasks = !!(userRoleProfile?.permissions as any)?.manageTasks || !!(user?.permissions as any)?.manageTasks;
  const canViewEhrungen = !!(userRoleProfile?.permissions as any)?.viewEhrungen || !!(user?.permissions as any)?.viewEhrungen;
  const canManageMitglieder = !!(userRoleProfile?.permissions as any)?.manageMitglieder || !!(user?.permissions as any)?.manageMitglieder;
  const canViewJugend = canManageMitglieder || !!(userRoleProfile?.permissions as any)?.viewJugend || !!(user?.permissions as any)?.viewJugend;

  const isAppUser = !!user?.roleProfileId || canManageEvents || canManageTasks;

  // --- RESOLUTION ENGINE ---
  const { 
    myHelper, 
    userGroupIds, 
    todayStart, 
    eventsLookaheadDate,
    servicesLookaheadDate,
    tasksLookaheadDate
  } = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    
    const helper = helpers?.find(h => h.email?.toLowerCase() === user?.email?.toLowerCase());
    return {
      myHelper: helper,
      userGroupIds: user?.groupIds || [],
      todayStart: today,
      eventsLookaheadDate: today + (eventsLookahead * 24 * 60 * 60 * 1000),
      servicesLookaheadDate: today + (servicesLookahead * 24 * 60 * 60 * 1000),
      tasksLookaheadDate: today + (tasksLookahead * 24 * 60 * 60 * 1000)
    };
  }, [user, helpers, eventsLookahead, servicesLookahead, tasksLookahead]);

  const checkEventRelevance = useCallback((item: any) => {
    if (!user) return false;
    
    if (item.participantUserIds?.includes(user.id) || 
        item.assigneeUserIds?.includes(user.id) ||
        item.reminderRecipientUserIds?.includes(user.id)) return true;
        
    if (myHelper && (
        item.participantHelperIds?.includes(myHelper.id) || 
        item.assigneeHelperIds?.includes(myHelper.id) ||
        item.reminderRecipientHelperIds?.includes(myHelper.id)
    )) return true;
    
    if (item.participantGroupIds?.some((gId: string) => userGroupIds.includes(gId)) || 
        item.assigneeGroupIds?.some((gId: string) => userGroupIds.includes(gId)) ||
        item.reminderRecipientGroupIds?.some((gId: string) => userGroupIds.includes(gId))) return true;
        
    const itemTeamIds = [
        ...(item.participantTeamIds || []), 
        ...(item.assigneeTeamIds || []),
        ...(item.reminderRecipientTeamIds || [])
    ];
    
    if (itemTeamIds.length > 0 && myHelper) {
      const myTeamIds = myHelper.teamIds || [];
      if (itemTeamIds.some(tId => myTeamIds.includes(tId))) return true;
      
      const myStatus = myHelper.memberStatus?.toLowerCase(); 
      if (itemTeamIds.includes('vgroup-all')) return true;
      if (myStatus === 'aktiv' && itemTeamIds.includes('vgroup-aktiv')) return true;
      if (myStatus === 'passiv' && itemTeamIds.includes('vgroup-passiv')) return true;
      if (myStatus === 'jugend' && itemTeamIds.includes('vgroup-jugend')) return true;
    }
    
    return false;
  }, [user, myHelper, userGroupIds]);

  const allMyOpenTasks = useMemo(() => {
    if (!isAppUser || !user || !tasks) return [];
    
    return tasks.filter(t => {
      if (t.isTemplate) return false;
      if (t.progress === 100 || t.status === 'ERLEDIGT' || t.status === 'TRASH') return false;
      if (t.isHistorical === true) return false;

      if (t.eventId && events) {
        const parentEvent = events.find(e => e.id === t.eventId);
        if (parentEvent && (parentEvent.status === 'ABGESCHLOSSEN' || parentEvent.isArchived)) return false;
        if (parentEvent?.status === 'PLANUNG' && !parentEvent.isPublished && !t.baseItemId) return false;
      }

      if (t.isSubItem && t.parentItemId) {
          const parentTask = tasks.find(p => p.id === t.parentItemId);
          if (parentTask && (parentTask.status === 'ERLEDIGT' || parentTask.progress === 100)) return false;
      }
      
      const isAssignee = t.assigneeUserIds?.includes(user.id) || 
                         t.assigneeGroupIds?.some(g => userGroupIds.includes(g));
      
      return isAssignee;
    }).sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate - b.dueDate;
    });
  }, [tasks, user, userGroupIds, events, isAppUser]);

  const totalOpenTasksCount = allMyOpenTasks.length;

  const myTasks = useMemo(() => {
    return allMyOpenTasks.filter(t => !t.dueDate || t.dueDate <= tasksLookaheadDate);
  }, [allMyOpenTasks, tasksLookaheadDate]);

  const upcomingSessions = useMemo(() => {
    if (!isAppUser) return [];

    return events
      .filter((e) => {
        if (canManageEvents) return true;
        const isDirectParticipant = e.participantUserIds?.includes(user?.id || '');
        const isGroupParticipant = e.participantGroupIds?.some(gId => userGroupIds.includes(gId));
        return isDirectParticipant || isGroupParticipant;
      })
      .filter((e) => e.status !== 'ABGESCHLOSSEN' && !e.isArchived)
      .filter((e) => {
        const time = e.plannedStartTime || e.startDate;
        return time ? new Date(time).getTime() >= todayStart : true;
      })
      .sort((a, b) => (a.plannedStartTime || a.startDate || 0) - (b.plannedStartTime || b.startDate || 0))
      .slice(0, 3);
  }, [events, user, canManageEvents, todayStart, isAppUser, userGroupIds]);

  const upcomingEvents = useMemo(() => {
    const combinedEvents: any[] = [];
    const processedEventKeys = new Set<string>();

    if (events) {
      events.forEach(ev => {
        if (ev.status === 'ABGESCHLOSSEN' || ev.isArchived) return;
        if (!ev.plannedStartTime) return;
        
        const evTime = new Date(ev.plannedStartTime).getTime();
        const evEnd = ev.plannedEndTime ? new Date(ev.plannedEndTime).getTime() : evTime;
        
        if (evEnd >= todayStart && evTime <= eventsLookaheadDate) {
          if (checkEventRelevance(ev)) {
            const dateStr = new Date(evTime).toISOString().split('T')[0];
            const normalizedTitle = ev.title.toLowerCase().trim();
            processedEventKeys.add(`${dateStr}|${normalizedTitle}`);

            combinedEvents.push({
              id: ev.id,
              title: ev.title,
              time: evTime,
              type: 'INTERN',
              source: 'Für mich relevant'
            });
          }
        }
      });
    }

    if (calendarEvents) {
      calendarEvents.forEach(ce => {
        const ceTime = new Date(ce.startTime).getTime();
        const ceEnd = ce.endTime ? new Date(ce.endTime).getTime() : ceTime;
        
        if (ceEnd >= todayStart && ceTime <= eventsLookaheadDate && ce.eventType !== 'DIENST') {
            const dateStr = new Date(ceTime).toISOString().split('T')[0];
            const normalizedTitle = ce.title.toLowerCase().trim();
            
            let isDuplicate = false;
            for (const key of processedEventKeys) {
              const [keyDate, keyTitle] = key.split('|');
              if (keyDate === dateStr && (keyTitle.includes(normalizedTitle) || normalizedTitle.includes(keyTitle))) {
                isDuplicate = true;
                break;
              }
            }

            if (!isDuplicate && checkEventRelevance(ce)) {
              combinedEvents.push({
                id: ce.id,
                title: ce.title,
                time: ceTime,
                type: 'EXTERN',
                source: 'Für mich relevant',
                showInMatchPlan: !!ce.showInMatchPlan,
                location: ce.location || ''
              });
            }
        }
      });
    }

    if (calendarSubscriptions) {
      calendarSubscriptions.forEach(sub => {
        if (!sub.isActive || !sub.cachedEvents) return;
        
        if (checkEventRelevance(sub)) {
          sub.cachedEvents.forEach(cachedEv => {
            const evTime = new Date(cachedEv.startTime).getTime();
            const evEnd = cachedEv.endTime ? new Date(cachedEv.endTime).getTime() : evTime;
            
            if (evEnd >= todayStart && evTime <= eventsLookaheadDate) {
              const dateStr = new Date(evTime).toISOString().split('T')[0];
              const normalizedTitle = cachedEv.title.toLowerCase().trim();
              
              let isDuplicate = false;
              for (const key of processedEventKeys) {
                const [keyDate, keyTitle] = key.split('|');
                if (keyDate === dateStr && (keyTitle.includes(normalizedTitle) || normalizedTitle.includes(keyTitle))) {
                  isDuplicate = true;
                  break;
                }
              }

              if (!isDuplicate) {
                processedEventKeys.add(`${dateStr}|${normalizedTitle}`);
                
                // Logistik Info aus der Matrix laden (STABLE ID)
                let driverNames = '';
                let departureTime = '';
                
                if (sub.reminderRecipientTeamIds?.length) {
                    for (const teamId of sub.reminderRecipientTeamIds) {
                        const safeEventId = generateStableEventId(teamId, cachedEv);
                        const lineup = matchLineups?.find(m => m.id === safeEventId);
                        
                        if (lineup) {
                            if (lineup.fahrerHelperIds?.length && helpers) {
                                driverNames = lineup.fahrerHelperIds.map(id => {
                                    const h = helpers.find(x => x.id === id);
                                    return h ? (h.alias || h.name.split(' ')[0]) : '';
                                }).filter(Boolean).join(', ');
                            }
                            departureTime = lineup.departureTime || '';
                            break; 
                        }
                    }
                }

                combinedEvents.push({
                  id: `sub-${sub.id}-${cachedEv.uid}`,
                  subId: sub.id,
                  uid: cachedEv.uid,
                  title: `${sub.name}: ${cachedEv.title}`,
                  time: evTime,
                  type: 'ABO_CALENDAR',
                  source: 'Über externes Abo',
                  showInMatchPlan: !!sub.showInMatchPlan,
                  location: cachedEv.location || '',
                  driverNames,
                  departureTime
                });
              }
            }
          });
        }
      });
    }

    return combinedEvents.sort((a, b) => a.time - b.time);
  }, [events, calendarEvents, calendarSubscriptions, todayStart, eventsLookaheadDate, checkEventRelevance, matchLineups, helpers]);

  const upcomingServices = useMemo(() => {
    if (!calendarEvents) return [];
    
    return calendarEvents.filter(ce => {
      if (ce.eventType !== 'DIENST') return false;
      const ceTime = new Date(ce.startTime).getTime();
      const ceEnd = ce.endTime ? new Date(ce.endTime).getTime() : ceTime;
      
      if (ceEnd < todayStart || ceTime > servicesLookaheadDate) return false;

      return checkEventRelevance(ce);
    }).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [calendarEvents, todayStart, servicesLookaheadDate, checkEventRelevance]);

  const myLogisticsDuties = useMemo(() => {
    if (!myHelper || !calendarSubscriptions || !matchLineups) return [];
    const duties: any[] = [];
    
    calendarSubscriptions.forEach(sub => {
      if (!sub.isActive || !sub.cachedEvents) return;
      sub.cachedEvents.forEach(ce => {
         const ceTime = new Date(ce.startTime).getTime();
         const ceEnd = ce.endTime ? new Date(ce.endTime).getTime() : ceTime;
         
         if (ceEnd >= todayStart && ceTime <= servicesLookaheadDate) {
            
            if (sub.reminderRecipientTeamIds?.length) {
                for (const teamId of sub.reminderRecipientTeamIds) {
                    const safeEventId = generateStableEventId(teamId, ce);
                    const lineup = matchLineups.find(m => m.id === safeEventId);
                    
                    if (lineup) {
                      const isFahrer = lineup.fahrerHelperIds?.includes(myHelper.id);
                      const isBetreuer = lineup.betreuerHelperIds?.includes(myHelper.id);
                      
                      if (isFahrer || isBetreuer) {
                         let driverNames = '';
                         if (lineup.fahrerHelperIds?.length && helpers) {
                             driverNames = lineup.fahrerHelperIds.map(id => {
                                 const h = helpers.find(x => x.id === id);
                                 return h ? (h.alias || h.name.split(' ')[0]) : '';
                             }).filter(Boolean).join(', ');
                         }
        
                         duties.push({
                           id: `logistics-${ce.uid}`,
                           subId: sub.id,
                           uid: ce.uid,
                           title: sub.name ? `${sub.name}: ${ce.title}` : ce.title,
                           role: isFahrer && isBetreuer ? 'Fahrer & Betreuer' : (isFahrer ? 'Fahrer' : 'Betreuer'),
                           time: ceTime,
                           driverNames,
                           departureTime: lineup.departureTime || ''
                         });
                      }
                      break;
                    }
                }
            }
         }
      });
    });
    return duties.sort((a, b) => a.time - b.time);
  }, [myHelper, calendarSubscriptions, matchLineups, todayStart, servicesLookaheadDate, helpers]);

  const totalServicesCount = upcomingServices.length + myLogisticsDuties.length;

  const pendingWhatsAppReminders = useMemo(() => {
    if (!isAppUser || !user) return 0;
    
    const MS_PER_DAY = 1000 * 60 * 60 * 24;
    let count = 0;

    if (calendarEvents) {
      calendarEvents.forEach(ce => {
        if (ce.reminderSenderUserId === user.id && !ce.reminderSentAt && ce.reminderLeadDays !== undefined) {
          const eventStart = new Date(ce.startTime);
          const eventDateStart = new Date(eventStart.getFullYear(), eventStart.getMonth(), eventStart.getDate()).getTime();
          const stichtag = eventDateStart - (ce.reminderLeadDays * MS_PER_DAY);
          if (todayStart >= stichtag && todayStart <= eventDateStart) count++;
        }
      });
    }

    if (tasks) {
      tasks.forEach(t => {
        if (t.isTemplate || t.isHistorical) return;
        if (t.status === 'ERLEDIGT' || t.status === 'TRASH' || t.progress === 100) return;

        if (t.eventId) {
          const parentEvent = events?.find(e => e.id === t.eventId);
          if (parentEvent && parentEvent.status === 'PLANUNG' && !parentEvent.isPublished) return;
          if (parentEvent && (parentEvent.status === 'ABGESCHLOSSEN' || parentEvent.isArchived)) return;
        }

        if (t.isSubItem && t.parentItemId) {
          const parentTask = tasks.find(p => p.id === t.parentItemId);
          if (parentTask && parentTask.status === 'ERLEDIGT') return;
        }
        
        if (t.reminderSenderUserId === user.id && !t.reminderSentAt && t.reminderLeadDays !== undefined && t.dueDate) {
          const taskDue = new Date(t.dueDate);
          const taskDateStart = new Date(taskDue.getFullYear(), taskDue.getMonth(), taskDue.getDate()).getTime();
          const stichtag = taskDateStart - (t.reminderLeadDays * MS_PER_DAY);
          if (todayStart >= stichtag && todayStart <= taskDateStart) count++;
        }
      });
    }

    if (events) {
      events.forEach(ev => {
        const isReadyForReminder = ev.status !== 'PLANUNG' || ev.isPublished;
        if (!isReadyForReminder || ev.status === 'ABGESCHLOSSEN' || ev.isArchived) return;

        if (ev.reminderSenderUserId === user.id && !ev.reminderSentAt && ev.reminderLeadDays !== undefined && ev.plannedStartTime) {
          const eventStart = new Date(ev.plannedStartTime);
          const eventDateStart = new Date(eventStart.getFullYear(), eventStart.getMonth(), eventStart.getDate()).getTime();
          const stichtag = eventDateStart - (ev.reminderLeadDays * MS_PER_DAY);
          if (todayStart >= stichtag && todayStart <= eventDateStart) count++;
        }
      });
    }

    if (calendarSubscriptions) {
      calendarSubscriptions.forEach(sub => {
        if (sub.isActive && sub.reminderSenderUserId === user.id && sub.reminderLeadDays !== undefined && sub.cachedEvents) {
          sub.cachedEvents.forEach(cachedEv => {
            if (!cachedEv.reminderSentAt) {
              const eventStart = new Date(cachedEv.startTime);
              const eventDateStart = new Date(eventStart.getFullYear(), eventStart.getMonth(), eventStart.getDate()).getTime();
              const stichtag = eventDateStart - (sub.reminderLeadDays! * MS_PER_DAY);
              if (todayStart >= stichtag && todayStart <= eventDateStart) count++;
            }
          });
        }
      });
    }

    return count;
  }, [user, calendarEvents, tasks, events, calendarSubscriptions, todayStart, isAppUser]);

  const upcomingCelebrations = useMemo<DashboardCelebrationItem[]>(() => {
    if (!canViewEhrungen || !helpers || helpers.length === 0) return [];

    let roundBirthdays = DEFAULT_ROUND_BIRTHDAYS;
    let roundAnniversaries = DEFAULT_ROUND_ANNIVERSARIES;
    try {
      const savedB = localStorage.getItem('papatodo_round_birthdays');
      if (savedB) roundBirthdays = JSON.parse(savedB);
      const savedA = localStorage.getItem('papatodo_round_anniversaries');
      if (savedA) roundAnniversaries = JSON.parse(savedA);
    } catch {
      // Fallback auf Standard-Werte
    }

    const now = new Date();
    const currentYear = now.getFullYear();
    const todayUtc = Date.UTC(currentYear, now.getMonth(), now.getDate());
    const MS_PER_DAY = 86400000;

    const items: DashboardCelebrationItem[] = [];

    const normalizeWhatsAppPhone = (rawPhone?: string): string | undefined => {
      if (!rawPhone) return undefined;
      let cleaned = String(rawPhone).replace(/\(0\)/g, '').trim().replace(/[^0-9+]/g, '');
      if (!cleaned) return undefined;
      if (cleaned.startsWith('00')) cleaned = '+' + cleaned.substring(2);
      else if (cleaned.startsWith('0')) cleaned = '+49' + cleaned.substring(1);

      if (cleaned.startsWith('+49')) {
        return /^\+491[567]\d{6,}$/.test(cleaned) ? cleaned : undefined;
      }
      if (cleaned.startsWith('+') && cleaned.length >= 10) {
        return cleaned;
      }
      return undefined;
    };

    const computeOccurrenceInWindow = (dateStr: string | undefined, minDays: number, maxDays: number) => {
      if (!dateStr) return null;
      const parts = dateStr.split('-');
      if (parts.length !== 3) return null;
      const originYear = parseInt(parts[0], 10);
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (isNaN(originYear) || isNaN(monthIdx) || isNaN(day) || monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) {
        return null;
      }

      for (const candidateYear of [currentYear - 1, currentYear, currentYear + 1]) {
        const occUtc = Date.UTC(candidateYear, monthIdx, day);
        const daysUntil = Math.round((occUtc - todayUtc) / MS_PER_DAY);
        const value = candidateYear - originYear;
        if (value > 0 && daysUntil >= minDays && daysUntil <= maxDays) {
          const occDate = new Date(candidateYear, monthIdx, day);
          const occurrenceDateLabel = occDate
            .toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })
            .replace('.,', ',');
          return { daysUntil, value, occurrenceDateLabel, occurrenceYear: candidateYear };
        }
      }

      return null;
    };

    const safeLookback = Math.max(0, celebrationsLookback);
    const safeBdayLookahead = Math.max(0, birthdayLookahead);
    const safeAnnivLookahead = Math.max(0, anniversaryLookahead);
    const maxForwardWindow = Math.max(safeBdayLookahead, safeAnnivLookahead);

    helpers.forEach(h => {
      const status = h.memberStatus || 'AKTIV';
      if (status === 'JUGEND' && !canViewJugend) return;

      const whatsappPhone = normalizeWhatsAppPhone(h.telefon);

      const bday = computeOccurrenceInWindow(h.geburtsdatum, -safeLookback, maxForwardWindow);
      if (bday) {
        const isRound = roundBirthdays.includes(bday.value);
        if (isRound && bday.daysUntil >= -safeLookback && bday.daysUntil <= safeAnnivLookahead) {
          items.push({
            id: `r-bday-${h.id}-${bday.occurrenceYear}`,
            helperId: h.id,
            name: h.name,
            memberStatus: status,
            kind: 'ROUND_BIRTHDAY',
            value: bday.value,
            daysUntil: bday.daysUntil,
            occurrenceDateLabel: bday.occurrenceDateLabel,
            occurrenceYear: bday.occurrenceYear,
            whatsappPhone
          });
        } else if (!isRound && bday.daysUntil >= -safeLookback && bday.daysUntil <= safeBdayLookahead) {
          items.push({
            id: `bday-${h.id}-${bday.occurrenceYear}`,
            helperId: h.id,
            name: h.name,
            memberStatus: status,
            kind: 'BIRTHDAY',
            value: bday.value,
            daysUntil: bday.daysUntil,
            occurrenceDateLabel: bday.occurrenceDateLabel,
            occurrenceYear: bday.occurrenceYear,
            whatsappPhone
          });
        }
      }

      const anniv = computeOccurrenceInWindow(h.eintrittsdatum, -safeLookback, safeAnnivLookahead);
      if (anniv && roundAnniversaries.includes(anniv.value)) {
        items.push({
          id: `anniv-${h.id}-${anniv.occurrenceYear}`,
          helperId: h.id,
          name: h.name,
          memberStatus: status,
          kind: 'ANNIVERSARY',
          value: anniv.value,
          daysUntil: anniv.daysUntil,
          occurrenceDateLabel: anniv.occurrenceDateLabel,
          occurrenceYear: anniv.occurrenceYear,
          whatsappPhone
        });
      }
    });

    const kindPriority: Record<DashboardCelebrationItem['kind'], number> = {
      ROUND_BIRTHDAY: 0,
      ANNIVERSARY: 1,
      BIRTHDAY: 2
    };

    return items.sort((a, b) => {
      // Gruppen-Reihenfolge: 0 = Heute, 1 = Kommende (aufsteigend), 2 = Rückblick (-1 vor -2 vor -3)
      const groupA = a.daysUntil === 0 ? 0 : a.daysUntil > 0 ? 1 : 2;
      const groupB = b.daysUntil === 0 ? 0 : b.daysUntil > 0 ? 1 : 2;
      if (groupA !== groupB) return groupA - groupB;

      if (a.daysUntil !== b.daysUntil) {
        return groupA === 2 ? b.daysUntil - a.daysUntil : a.daysUntil - b.daysUntil;
      }
      if (kindPriority[a.kind] !== kindPriority[b.kind]) return kindPriority[a.kind] - kindPriority[b.kind];
      return a.name.localeCompare(b.name, 'de');
    });
  }, [canViewEhrungen, canViewJugend, helpers, todayStart, birthdayLookahead, anniversaryLookahead, celebrationsLookback]);

  return {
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
  };
};
// --- END OF FILE ---