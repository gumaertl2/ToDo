// [2026-12-23] - OFFLINE-FIX: Vollständigen, DSGVO-gefilterten Arbeits-Snapshot (helpers, users, calendarEvents, calendarSubscriptions, matchLineups, tasks, allAgendaItems, events, teamPins) mit fehlertolerantem Storage-Wrapper in partialize aufgenommen (~630 KB), damit die App auch bei totem WLAN/Funkloch sofort mit allen Inhalten startet.
// [2026-10-22] - ARCHITECTURE: ArcadeSlice in den globalen Store eingehängt, um Sudoku-Highscores und Seasons zu verwalten.
// [2026-10-08] - ARCHITECTURE: EventPollSlice in den globalen Store eingehängt, um die neue RSVP/Umfragen-Logik verfügbar zu machen.
// [2026-09-28] - ARCHITECTURE: MatchLineupSlice in den globalen Store (useClubStore) eingehängt, um die neue Aufstellungs-Logik (Base & Override) verfügbar zu machen.
// [2026-05-15] - FIX: Vercel Build Error TS2551 (Korrektur Singular/Plural von roleProfiles in partialize)
// src/store/useClubStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StateStorage } from 'zustand/middleware';

// Slice Imports (Werte/Funktionen)
import { createAuthSlice } from './slices/createAuthSlice';
import { createUserSlice } from './slices/createUserSlice';
import { createCalendarSlice } from './slices/createCalendarSlice';
import { createEventSlice } from './slices/createEventSlice';
import { createTaskSlice } from './slices/createTaskSlice';
import { createTemplateSlice } from './slices/createTemplateSlice';
import { createTeamPinsSlice } from './slices/createTeamPinsSlice';
import { createTeamSlice } from './slices/createTeamSlice';
import { createMatchLineupSlice } from './slices/createMatchLineupSlice';
import { createEventPollSlice } from './slices/createEventPollSlice';
import { createArcadeSlice } from './slices/createArcadeSlice';

// Slice Imports (Typen/Interfaces)
import type { AuthSlice } from './slices/createAuthSlice';
import type { UserSlice } from './slices/createUserSlice';
import type { CalendarSlice } from './slices/createCalendarSlice';
import type { EventSlice } from './slices/createEventSlice';
import type { TaskSlice } from './slices/createTaskSlice';
import type { TemplateSlice } from './slices/createTemplateSlice';
import type { TeamPinsSlice } from './slices/createTeamPinsSlice';
import type { TeamSlice } from './slices/createTeamSlice';
import type { MatchLineupSlice } from './slices/createMatchLineupSlice';
import type { EventPollSlice } from './slices/createEventPollSlice';
import type { ArcadeSlice } from './slices/createArcadeSlice';

export interface StoreState 
  extends AuthSlice, 
          UserSlice, 
          CalendarSlice, 
          EventSlice, 
          TaskSlice, 
          TemplateSlice, 
          TeamPinsSlice,
          TeamSlice,
          MatchLineupSlice,
          EventPollSlice,
          ArcadeSlice {}

const safeLocalStorage: StateStorage = {
  getItem: (name: string): string | null => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      localStorage.setItem(name, value);
    } catch (err) {
      console.warn('Lokaler Offline-Speicher voll oder gesperrt:', err);
    }
  },
  removeItem: (name: string): void => {
    try {
      localStorage.removeItem(name);
    } catch {
      // ignorieren
    }
  },
};

export const useClubStore = create<StoreState>()(
  persist(
    (...a) => ({
      ...createAuthSlice(...a),
      ...createUserSlice(...a),
      ...createCalendarSlice(...a),
      ...createEventSlice(...a),
      ...createTaskSlice(...a),
      ...createTemplateSlice(...a),
      ...createTeamPinsSlice(...a),
      ...createTeamSlice(...a),
      ...createMatchLineupSlice(...a),
      ...createEventPollSlice(...a),
      ...createArcadeSlice(...a),
    }),
    {
      name: 'club-management-storage',
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        // Persistenter Offline-Snapshot (beim Logout in createAuthSlice restlos auf [] geleert)
        user: state.user,
        roleProfiles: state.roleProfiles,
        isAuthenticated: state.isAuthenticated,
        users: state.users,
        helpers: state.helpers,
        teams: state.teams,
        groups: state.groups,
        events: state.events,
        tasks: state.tasks,
        allAgendaItems: state.allAgendaItems,
        calendarEvents: state.calendarEvents,
        calendarSubscriptions: state.calendarSubscriptions,
        matchLineups: state.matchLineups,
        teamPins: state.teamPins,
        sudokuScores: state.sudokuScores,
      }),
    }
  )
);
// --- END OF FILE ---
