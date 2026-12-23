// [2026-12-09] [11:47] - SEC-FEATURE: Eingetragene Mannschaftsführer ('captainHelperIds') erhalten in der Store-Firewall Spielbetriebs-Sicht auf 'JUGEND'-Spieler (Name, Alias, Rang), während Passiv-Schutz und DSGVO-Kontaktdaten-Schwärzung strikt bestehen bleiben.
// [2026-12-09] [11:12] - FEATURE: 'updateHelpersBulk' (inkl. 400er Batch-Chunking & Sanitization) für atomare Halbjahres-Ranglisten-Importe und -Bereinigungen ergänzt.
// [2026-10-17] - OPTIMIZATION: Firebase onSnapshot Listener-Zerstörung in fetchUsersAndHelpers & fetchRoleProfiles verhindert (Early Return), um Free-Tier Lese-Quoten zu sparen.
// [2026-07-27] - SEC-FEATURE: Neues Recht 'viewJugend' in Standard-Profile und die harte Filter-Pipeline integriert (DSGVO-Schutz Minderjährige).
// [2026-07-26] - SEC-FIX: Rechte-Prüfung in updateFilteredHelpers repariert. (Fehlerhaftes Überschreiben von Rollen-Profilen durch leere User-Rechte behoben, was Admins blockiert hat).
// [2026-12-23] - FEATURE: Metadaten-Sync-Signal (fromCache === false) im schlanken role_profiles-Listener an syncStatus angebunden (0 Extra-Reads).
// [2026-07-26] - BUGFIX: Initiales Systemprofil 'pro-gast' von 'Gast' auf 'Mitglied' umbenannt.
// [2026-07-26] - SEC-FIX: Harter DSGVO-Filter eingebaut: Passive Mitglieder werden für normale App-Nutzer (ohne 'manageMitglieder' oder 'viewEhrungen') nun komplett aus dem lokalen Store gefiltert.
// [2026-07-22] - CHIRURGISCHER EINGRIFF: DSGVO Passiv-Mitglieder-Firewall (Schwärzungs-Logik) an Clickwrap-Zustimmungen gekoppelt.
// src/store/slices/createUserSlice.ts
import type { StateCreator } from 'zustand';
import type { User, Helper, Group, RoleProfile } from '../../core/types/models';
import { DataProcessor } from '../../services/DataProcessor';
import type { Result } from '../../core/types/shared';
import { collection, onSnapshot, doc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../services/firebase';
import type { StoreState } from '../useClubStore';
import { markServerSyncSuccess, markSnapshotFromCache } from '../../core/utils/syncStatus';

export interface UserSlice {
  users: User[];
  helpers: Helper[];
  groups: Group[];
  roleProfiles: RoleProfile[];
  isUsersLoading: boolean;
  focusedHelperId: string | null;
  setFocusedHelperId: (id: string | null) => void;
  unsubUsers: (() => void) | null;
  unsubHelpers: (() => void) | null;
  unsubGroups: (() => void) | null;
  unsubRoleProfiles: (() => void) | null;
  
  fetchUsersAndHelpers: () => Promise<void>;
  fetchRoleProfiles: () => Promise<void>;
  refreshHelperFirewall: () => void;
  
  addHelper: (helper: Helper) => Promise<Result<void>>;
  addHelpersBulk: (helpersList: Helper[]) => Promise<Result<void>>;
  updateHelper: (helper: Helper) => Promise<Result<void>>;
  updateHelpersBulk: (helpersList: Helper[]) => Promise<Result<void>>;
  deleteHelper: (helperId: string) => Promise<Result<void>>;
  cleanupExpiredHelpers: () => Helper[];
  
  fetchGroups: () => Promise<void>;
  createGroup: (group: Group) => Promise<Result<void>>;
  updateGroup: (group: Group) => Promise<Result<void>>;
  deleteGroup: (groupId: string) => Promise<Result<void>>;
  
  createUser: (user: User) => Promise<Result<void>>;
  updateUser: (user: User) => Promise<Result<void>>;
  deleteUser: (userId: string) => Promise<Result<void>>;
  
  saveRoleProfile: (profile: RoleProfile) => Promise<Result<void>>;
  deleteRoleProfile: (profileId: string) => Promise<Result<void>>;
}

export const createUserSlice: StateCreator<StoreState, [], [], UserSlice> = (set, get) => {
  let allHelpers: Helper[] = [];
  let hasLoadedLiveHelpers = false;

  const updateFilteredHelpers = () => {
    if (!hasLoadedLiveHelpers) return;
    const globalState = get();
    const currentUser = globalState.user;
    const myHelper = currentUser ? allHelpers.find(h => h.email?.toLowerCase() === currentUser.email?.toLowerCase()) : null;
    const isAnyTeamCaptain = !!(myHelper && (globalState.teams ?? []).some(t => t.captainHelperIds?.includes(myHelper.id)));
    
    let canSeeAllMembers = false;
    let canSeePassiv = false;
    let canSeeJugend = false;
    
    if (currentUser) {
      const profile = globalState.roleProfiles?.find(p => p.id === currentUser.roleProfileId);
      const rolePerms = profile?.permissions || {} as any;
      const userPerms = currentUser.permissions || {} as any;
      
      const hasManage = userPerms.manageMitglieder !== undefined ? !!userPerms.manageMitglieder : !!rolePerms.manageMitglieder;
      const hasEhrungen = userPerms.viewEhrungen !== undefined ? !!userPerms.viewEhrungen : !!rolePerms.viewEhrungen;
      const hasJugend = userPerms.viewJugend !== undefined ? !!userPerms.viewJugend : !!rolePerms.viewJugend;
      
      canSeePassiv = hasManage || hasEhrungen;
      canSeeJugend = hasManage || hasJugend || isAnyTeamCaptain;
      canSeeAllMembers = canSeePassiv && canSeeJugend; // Nur wer beides darf, überspringt die Filter komplett
    }

    let filtered = allHelpers;

    // 2. STUFE 1: Harte Filterung der passiven Mitglieder und Jugendlichen
    if (!canSeeAllMembers) {
      filtered = filtered.filter(h => {
        // Ausnahme: Den eigenen Datensatz darf man immer sehen
        if (myHelper && h.id === myHelper.id) return true;
        
        // Firewall-Regeln
        if (!canSeePassiv && h.memberStatus === 'PASSIV') return false;
        if (!canSeeJugend && h.memberStatus === 'JUGEND') return false;
        
        return true;
      });
    }

    // 3. STUFE 2: DSGVO Clickwrap-Schwärzung (für die aktiven Mitglieder, die durch den Filter kamen)
    if (!canSeePassiv) { // Schwärzung betrifft nur einfache Nutzer
      const myConsent = myHelper?.consentConfirmed === true;
      
      filtered = filtered.map(h => {
        if (myHelper && h.id === myHelper.id) return h;

        const canSeeDetails = myConsent && h.consentConfirmed === true;

        if (!canSeeDetails) {
          return {
            ...h,
            telefon: '',
            telefonEltern: '',
            email: '',
            emailEltern: ''
          };
        }
        
        return h;
      });
    }

    set({ helpers: filtered });
  };

  return {
    users: [],
    helpers: [],
    groups: [],
    roleProfiles: [],
    isUsersLoading: false,
    focusedHelperId: null,
    setFocusedHelperId: (id) => set({ focusedHelperId: id }),
    unsubUsers: null,
    unsubHelpers: null,
    unsubGroups: null,
    unsubRoleProfiles: null,

    refreshHelperFirewall: () => {
      updateFilteredHelpers();
    },

    fetchRoleProfiles: async () => {
      // CHIRURGISCHER EINGRIFF: Quoten-Falle geschlossen!
      if (get().unsubRoleProfiles) return;
      
      const rpSub = onSnapshot(
        collection(db, 'role_profiles'),
        { includeMetadataChanges: true },
        async (snap) => {
          if (!snap.metadata.fromCache) {
            markServerSyncSuccess();
          } else {
            markSnapshotFromCache();
          }

          if (snap.empty) {
            if (snap.metadata.fromCache) return;
            const batch = writeBatch(db);
          const defaults: RoleProfile[] = [
            { 
              id: 'pro-admin', schemaVersion: '1.0', name: 'ADMIN', isSystemRole: true, 
              permissions: { viewDashboard: true, viewEvents: true, viewTasks: true, viewCalendar: true, viewUsers: true, viewReports: true, viewReminders: true, viewTemplates: true, viewAppUsers: true, viewRoles: true, viewEhrungen: true, viewJugend: true, viewAllReminders: true, viewTeamPins: true, manageTeamPins: true, manageMitglieder: true, manageCalendarSetup: true, manageEvents: true, deleteAnyItem: true } 
            },
            { 
              id: 'pro-vorstand', schemaVersion: '1.0', name: 'Vorstand', 
              permissions: { viewDashboard: true, viewEvents: true, viewTasks: true, viewCalendar: true, viewUsers: true, viewReports: true, viewReminders: true, viewTemplates: true, viewAppUsers: false, viewRoles: false, viewEhrungen: true, viewJugend: true, viewAllReminders: true, viewTeamPins: true, manageTeamPins: true, manageMitglieder: true, manageCalendarSetup: true, manageEvents: true, deleteAnyItem: true } 
            },
            { 
              id: 'pro-bereichsleiter', schemaVersion: '1.0', name: 'Bereichsleiter', 
              permissions: { viewDashboard: true, viewEvents: true, viewTasks: true, viewCalendar: true, viewUsers: true, viewReports: true, viewReminders: true, viewTemplates: true, viewAppUsers: false, viewRoles: false, viewEhrungen: true, viewJugend: true, viewAllReminders: false, viewTeamPins: false, manageTeamPins: false, manageMitglieder: true, manageCalendarSetup: false, manageEvents: false, deleteAnyItem: false } 
            },
            { 
              id: 'pro-teamleiter', schemaVersion: '1.0', name: 'Mannschaftsführer / Trainer', 
              permissions: { viewDashboard: true, viewEvents: false, viewTasks: true, viewCalendar: true, viewUsers: true, viewReports: false, viewReminders: true, viewTemplates: false, viewAppUsers: false, viewRoles: false, viewEhrungen: false, viewJugend: true, viewAllReminders: false, viewTeamPins: true, manageTeamPins: false, manageMitglieder: false, manageCalendarSetup: false, manageEvents: false, deleteAnyItem: false } 
            },
            { 
              id: 'pro-gast', schemaVersion: '1.0', name: 'Mitglied', 
              permissions: { viewDashboard: true, viewEvents: false, viewTasks: false, viewCalendar: true, viewUsers: false, viewReports: false, viewReminders: false, viewTemplates: false, viewAppUsers: false, viewRoles: false, viewEhrungen: false, viewJugend: false, viewAllReminders: false, viewTeamPins: false, manageTeamPins: false, manageMitglieder: false, manageCalendarSetup: false, manageEvents: false, deleteAnyItem: false } 
            }
          ];
          defaults.forEach(p => batch.set(doc(db, 'role_profiles', p.id), p));
          await batch.commit();
          return;
        }
        
        const profiles: RoleProfile[] = [];
        snap.forEach((d) => profiles.push(d.data() as RoleProfile));
        set({ roleProfiles: profiles.sort((a,b) => a.name.localeCompare(b.name)) });
        updateFilteredHelpers();
      });
      
      set({ unsubRoleProfiles: rpSub });
    },

    fetchUsersAndHelpers: async () => {
      // CHIRURGISCHER EINGRIFF: Quoten-Falle geschlossen!
      if (get().unsubUsers || get().unsubHelpers) return;
      
      get().fetchRoleProfiles();
      
      if (get().helpers.length === 0) {
        set({ isUsersLoading: true });
      }
      
      const uSub = onSnapshot(collection(db, 'users'), (snap) => {
        const users: User[] = [];
        snap.forEach((d) => users.push(d.data() as User));
        set({ users });
      });

      const hSub = onSnapshot(collection(db, 'helpers'), (snap) => {
        const helpersList: Helper[] = [];
        snap.forEach((d) => helpersList.push(d.data() as Helper));
        allHelpers = helpersList;
        hasLoadedLiveHelpers = true;
        updateFilteredHelpers();
        set({ isUsersLoading: false });
      });

      set({
        unsubUsers: uSub,
        unsubHelpers: () => {
          hasLoadedLiveHelpers = false;
          allHelpers = [];
          hSub();
        },
      });
    },

    fetchGroups: async () => {
      if (get().unsubGroups) return; // Quoten-Falle auch hier schließen
      const gSub = onSnapshot(collection(db, 'groups'), (snap) => {
        const groups: Group[] = [];
        snap.forEach((d) => groups.push(d.data() as Group));
        set({ groups });
      });
      set({ unsubGroups: gSub });
    },

    addHelper: async (helper) => await DataProcessor.saveDocument<Helper>('helpers', helper.id, helper),
    
    addHelpersBulk: async (helpersList: Helper[]) => {
      try {
        const batch = writeBatch(db);
        helpersList.forEach(h => batch.set(doc(db, 'helpers', h.id), h));
        await batch.commit();
        return { success: true, data: undefined };
      } catch (error) {
        return { success: false, error: error as Error };
      }
    },
    
    updateHelper: async (helper) => await DataProcessor.saveDocument<Helper>('helpers', helper.id, helper),

    updateHelpersBulk: async (helpersList: Helper[]) => {
      if (helpersList.length === 0) return { success: true, data: undefined };
      try {
        const CHUNK_SIZE = 400;
        for (let i = 0; i < helpersList.length; i += CHUNK_SIZE) {
          const chunk = helpersList.slice(i, i + CHUNK_SIZE);
          const batch = writeBatch(db);
          chunk.forEach(h => {
            batch.set(doc(db, 'helpers', h.id), DataProcessor.cleanForBatch(h));
          });
          await batch.commit();
        }
        return { success: true, data: undefined };
      } catch (error) {
        return { success: false, error: error as Error };
      }
    },
    
    deleteHelper: async (helperId) => {
      try {
        await deleteDoc(doc(db, 'helpers', helperId));
        return { success: true, data: undefined };
      } catch (e) { return { success: false, error: e as Error }; }
    },

    cleanupExpiredHelpers: () => {
      const now = Date.now();
      return get().helpers.filter(h => h.retentionExpiresAt && h.retentionExpiresAt < now);
    },

    createGroup: async (group) => await DataProcessor.saveDocument<Group>('groups', group.id, group),
    updateGroup: async (group) => await DataProcessor.saveDocument<Group>('groups', group.id, group),
    
    deleteGroup: async (groupId) => {
      try {
        await deleteDoc(doc(db, 'groups', groupId));
        return { success: true, data: undefined };
      } catch (e) { return { success: false, error: e as Error }; }
    },

    createUser: async (user) => await DataProcessor.saveDocument<User>('users', user.id, user),
    updateUser: async (user) => await DataProcessor.saveDocument<User>('users', user.id, user),
    
    deleteUser: async (userId) => {
      try {
        await deleteDoc(doc(db, 'users', userId));
        return { success: true, data: undefined };
      } catch (e) { return { success: false, error: e as Error }; }
    },

    saveRoleProfile: async (profile) => await DataProcessor.saveDocument<RoleProfile>('role_profiles', profile.id, profile),
    
    deleteRoleProfile: async (profileId) => {
      try {
        await deleteDoc(doc(db, 'role_profiles', profileId));
        return { success: true, data: undefined };
      } catch (e) { return { success: false, error: e as Error }; }
    }
  };
};
// --- END OF FILE ---