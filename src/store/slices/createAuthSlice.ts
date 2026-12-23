// src/store/slices/createAuthSlice.ts
// [2026-12-23] - PERFORMANCE & OFFLINE-FIX: 1) Telemetrie-Writes (lastActivityAt) in resolveUserProfile entkoppelt (non-blocking), 2) Bei schwachem Netz / Offline-Cache bleibt eine lokal bestätigte Sitzung erhalten statt auf /login zurückzufallen.
// [2026-10-23] - CHIRURGISCHER EINGRIFF: unsubArcade zum Logout-Reset hinzugefügt (Offline/Quoten-Schutz).
// [2026-10-18] - UX-FEATURE: Auto-Account-Provisioning in resetPassword integriert. Existiert eine E-Mail noch nicht in Firebase Auth, wird der Account unsichtbar im Hintergrund angelegt und sofort der Passwort-Erstellen-Link per E-Mail versendet.
// [2026-10-17] - BUGFIX: Alle unsub-Listener-Variablen beim Logout explizit auf null gesetzt, um Re-Login Blockaden durch Early-Return zu verhindern.
// [2026-10-06] - UX-FIX: E-Mail als URL-Parameter im Magic Link übergeben, um das window.prompt bei leerem localStorage (z.B. Inkognito) zu umgehen.
// [2026-10-06] - UX-FIX: Stummen Türsteher gesprächig gemacht. Schlägt der Magic Link oder die Profil-Prüfung fehl, wird nun ein sichtbares window.alert ausgegeben.
// [2026-10-06] - BUGFIX: Race-Condition beim Magic Link behoben. 'isProcessingMagicLink' blockiert den AuthGuard-Rauswurf, bis der Link fertig geladen ist.
// [2026-10-06] - FEATURE: Magic Link (Passwortloser Login) Logik implementiert. 'sendMagicLink' sendet die E-Mail, 'initializeAuth' fängt den Klick-Rückkehrer ab.
// [2026-09-28] - SEC-FIX: matchLineups in den Logout-Store-Reset aufgenommen, um Geister-Daten nach Account-Wechsel zu verhindern.
// [2026-07-26] - BUGFIX: 'Gast' Hardcoding beim resolveUserProfile Fallback auf 'Mitglied' korrigiert.
import type { StateCreator } from 'zustand';
import type { User } from '../../core/types/models';
import { auth, db } from '../../services/firebase';
import { 
  onAuthStateChanged, 
  signOut, 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail, 
  createUserWithEmailAndPassword, 
  sendEmailVerification,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink
} from 'firebase/auth';
import { collection, query, where, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';
import type { Result } from '../../core/types/shared';
import type { StoreState } from '../useClubStore';
import { markServerSyncSuccess } from '../../core/utils/syncStatus';

export interface AuthSlice {
  user: User | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  initializeAuth: () => void;
  login: (email: string, pass: string) => Promise<Result<User>>;
  register: (email: string, pass: string) => Promise<Result<void>>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<Result<void>>;
  sendMagicLink: (email: string) => Promise<Result<void>>;
}

// Blockiert während der unsichtbaren Hintergrund-Account-Anlage kurzzeitig den onAuthStateChanged-Listener
let isSilentProvisioning = false;

interface ResolvedProfileResult {
  user: User | null;
  fromServer: boolean;
}

async function resolveUserProfile(firebaseUser: { uid: string; email: string | null }): Promise<ResolvedProfileResult> {
  if (!firebaseUser.email) return { user: null, fromServer: true };
  
  const normalizedEmail = firebaseUser.email.toLowerCase().trim();
  const now = Date.now();
  
  const q = query(collection(db, 'users'), where('email', '==', normalizedEmail));
  const querySnapshot = await getDocs(q);
  let sawServerResponse = !querySnapshot.metadata.fromCache;
  
  let userData: User | null = null;
  let userDocId: string | null = null;
  let helperDocId: string | null = null;

  if (!querySnapshot.empty) {
    userDocId = querySnapshot.docs[0].id;
    userData = querySnapshot.docs[0].data() as User;
  } else {
    const docRef = doc(db, 'users', firebaseUser.uid);
    const docSnap = await getDoc(docRef);
    sawServerResponse = sawServerResponse && !docSnap.metadata.fromCache;
    
    if (docSnap.exists()) {
      userDocId = firebaseUser.uid;
      userData = docSnap.data() as User;
    } else {
      const helperQ = query(collection(db, 'helpers'), where('email', '==', normalizedEmail));
      const helperSnap = await getDocs(helperQ);
      sawServerResponse = sawServerResponse && !helperSnap.metadata.fromCache;
      
      if (!helperSnap.empty) {
        helperDocId = helperSnap.docs[0].id;
        const helperData = helperSnap.docs[0].data();
        
        userData = {
          id: firebaseUser.uid,
          schemaVersion: '1.0',
          name: helperData.name || 'Helfer',
          amt: 'Externer Helfer',
          rolle: 'Mitglied',
          email: normalizedEmail,
          telefon: helperData.telefon || '',
          groupIds: [],
        } as User;
      }
    }
  }

  if (sawServerResponse) {
    markServerSyncSuccess();
  }

  if (userData) {
    const capturedUserDocId = userDocId;
    const capturedHelperDocId = helperDocId;
    // Telemetrie-Updates laufen im Hintergrund und blockieren niemals den App-Start bei schwachem Empfang
    void (async () => {
      try {
        if (capturedUserDocId) {
          await updateDoc(doc(db, 'users', capturedUserDocId), { lastActivityAt: now });
          const helperQ = query(collection(db, 'helpers'), where('email', '==', normalizedEmail));
          const helperSnap = await getDocs(helperQ);
          if (!helperSnap.empty) {
            await updateDoc(doc(db, 'helpers', helperSnap.docs[0].id), { hasAppAccess: true, lastAppLoginAt: now });
          }
        } else if (capturedHelperDocId) {
          await updateDoc(doc(db, 'helpers', capturedHelperDocId), { lastActivityAt: now, hasAppAccess: true, lastAppLoginAt: now });
        }
      } catch {
        // Offline / schwaches Netz: Telemetrie wird beim nächsten Online-Start aktualisiert
      }
    })();

    userData = { ...userData, lastActivityAt: now };
  }

  return { user: userData, fromServer: sawServerResponse };
}

export const createAuthSlice: StateCreator<StoreState, [], [], AuthSlice> = (set, get) => ({
  user: null,
  isAuthenticated: false,
  isAuthLoading: true,

  initializeAuth: () => {
    let isProcessingMagicLink = false;

    if (isSignInWithEmailLink(auth, window.location.href)) {
      isProcessingMagicLink = true;
      let emailForSignIn = window.localStorage.getItem('emailForSignIn');
      
      if (!emailForSignIn) {
        const searchParams = new URLSearchParams(window.location.search);
        emailForSignIn = searchParams.get('email');
      }
      
      if (!emailForSignIn) {
        emailForSignIn = window.prompt('Sicherheitsprüfung: Bitte bestätige deine E-Mail-Adresse für den Login:');
      }
      
      if (emailForSignIn) {
        signInWithEmailLink(auth, emailForSignIn, window.location.href)
          .then(() => {
            window.localStorage.removeItem('emailForSignIn');
            window.history.replaceState(null, '', window.location.pathname);
          })
          .catch((error) => {
            console.error("Magic Link Fehler:", error);
            window.alert("Fehler beim Magic Link Login: " + error.message + "\n(Tipp: Der Link wurde eventuell schon einmal geklickt oder ist abgelaufen. Fordere einfach einen neuen an.)");
            set({ isAuthLoading: false }); 
          });
      } else {
        isProcessingMagicLink = false;
        set({ isAuthLoading: false });
      }
    }

    onAuthStateChanged(auth, async (firebaseUser) => {
      if (isSilentProvisioning) {
        return;
      }

      if (isProcessingMagicLink && !firebaseUser) {
        return;
      }

      const existingUser = get().user;
      const hasMatchingCachedUser = Boolean(
        get().isAuthenticated &&
          existingUser &&
          firebaseUser?.email &&
          existingUser.email.toLowerCase().trim() === firebaseUser.email.toLowerCase().trim()
      );

      if (!hasMatchingCachedUser) {
        set({ isAuthLoading: true });
      }
      
      if (firebaseUser && firebaseUser.email) {
        if (!firebaseUser.emailVerified) {
          console.warn("Zugriff blockiert: E-Mail noch nicht verifiziert.");
          await signOut(auth);
          set({ user: null, isAuthenticated: false, isAuthLoading: false });
          return;
        }

        try {
          const { user: userData, fromServer } = await resolveUserProfile(firebaseUser);
          
          if (userData) {
            set({ user: userData, isAuthenticated: true, isAuthLoading: false });
          } else if (!fromServer && hasMatchingCachedUser) {
            // Leerer Offline-Cache (z. B. bei schwachem Empfang): bekannte lokale Sitzung behalten!
            set({ isAuthLoading: false });
          } else {
            console.error(`Kein Profil für die E-Mail ${firebaseUser.email} gefunden.`);
            window.alert(`Zugriff verweigert: Die E-Mail ${firebaseUser.email} steht nicht auf der offiziellen Vereinsliste. Du wurdest aus Sicherheitsgründen abgemeldet.`);
            await signOut(auth);
            set({ user: null, isAuthenticated: false, isAuthLoading: false });
          }
        } catch (e) {
          console.warn("Netzwerk-/Offline-Fallback beim Laden des User-Profils:", e);
          if (hasMatchingCachedUser) {
            set({ isAuthLoading: false });
          } else {
            set({ user: null, isAuthenticated: false, isAuthLoading: false });
          }
        }
      } else {
        set({ user: null, isAuthenticated: false, isAuthLoading: false });
      }
    });
  },

  sendMagicLink: async (email) => {
    try {
      const returnUrl = new URL(window.location.href);
      returnUrl.searchParams.set('email', email);
      
      const actionCodeSettings = {
        url: returnUrl.toString(), 
        handleCodeInApp: true,
      };
      await sendSignInLinkToEmail(auth, email, actionCodeSettings);
      window.localStorage.setItem('emailForSignIn', email);
      return { success: true, data: undefined };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e : new Error(String(e)) };
    }
  },

  login: async (email, pass) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, pass);
      
      if (!userCredential.user.emailVerified) {
        try {
          await sendEmailVerification(userCredential.user);
        } catch (e) {
        }
        await signOut(auth);
        throw new Error("Dein Account ist noch nicht aktiviert. Wir haben dir gerade einen NEUEN Bestätigungslink gesendet! (Bitte prüfe auch deinen Spam-Ordner).");
      }

      const { user: userData } = await resolveUserProfile(userCredential.user);
      
      if (!userData) {
        await signOut(auth);
        throw new Error(`Zugriff verweigert: Deine E-Mail (${email}) steht nicht auf der Helfer- oder Vorstandsliste.`);
      }

      set({ user: userData, isAuthenticated: true });
      return { success: true, data: userData };
    } catch (e: any) {
      if (e?.code === 'auth/invalid-credential' || e?.code === 'auth/wrong-password' || e?.code === 'auth/user-not-found') {
        return {
          success: false,
          error: new Error('Passwort falsch oder noch keines vergeben. Tipp: Lass das Passwort-Feld einfach leer und klicke nochmal auf den Button, um dir einen Link für ein neues Passwort per E-Mail zu senden!')
        };
      }
      return { success: false, error: e instanceof Error ? e : new Error(String(e)) };
    }
  },

  register: async (email, pass) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
      await sendEmailVerification(userCredential.user);
      await signOut(auth);
      return { success: true, data: undefined };
    } catch (e: any) {
      if (e.code === 'auth/email-already-in-use') {
        return { 
          success: false, 
          error: new Error('Diese E-Mail ist bereits registriert! Bitte wechsle auf "Mit E-Mail Anmelden". Falls dir der Link fehlt, logge dich einfach ein – wir senden dir dann automatisch einen neuen.') 
        };
      }
      return { success: false, error: e instanceof Error ? e : new Error(String(e)) };
    }
  },

  logout: async () => {
    const store = get() as any;
    
    Object.keys(store).forEach(key => {
      if (key.startsWith('unsub') && typeof store[key] === 'function') {
        store[key]();
      }
    });
    
    await signOut(auth);
    
    set({ 
      user: null, 
      isAuthenticated: false,
      tasks: [],
      events: [],
      eventAgenda: [],
      currentEvent: null,
      users: [],
      helpers: [],
      groups: [],
      templates: [],
      calendarEvents: [],
      calendarSubscriptions: [],
      matchLineups: [],
      teamPins: [],
      allAgendaItems: [],
      // CHIRURGISCHER EINGRIFF: Alle unsub-Pointer beim Logout explizit auf null setzen, 
      // damit das Early-Return beim Re-Login die Listener nicht fälschlicherweise blockiert.
      unsubTasks: null,
      unsubEvents: null,
      unsubEventDetails: null,
      unsubEventAgenda: null,
      unsubCalendarEvents: null,
      unsubCalendarSubs: null,
      unsubUsers: null,
      unsubHelpers: null,
      unsubGroups: null,
      unsubRoleProfiles: null,
      unsubTeamPins: null,
      unsubMatchLineups: null,
      unsubTemplates: null,
      unsubArcade: null // Hinzugefügt für Arcade/Sudoku
    });
  },

  resetPassword: async (email) => {
    const normalizedEmail = email.toLowerCase().trim();
    try {
      // 1. Versuchen, den Account im Hintergrund anzulegen, falls der Nutzer komplett neu ist
      isSilentProvisioning = true;
      const randomInitPassword = `Init!${Math.random().toString(36).slice(2)}_${Date.now()}A9#`;
      try {
        await createUserWithEmailAndPassword(auth, normalizedEmail, randomInitPassword);
        await signOut(auth);
      } catch (createErr: any) {
        // Wenn 'auth/email-already-in-use', existiert der Account bereits -> perfekt, weiter zu Schritt 2!
        if (createErr?.code !== 'auth/email-already-in-use') {
          throw createErr;
        }
      } finally {
        isSilentProvisioning = false;
      }

      // 2. Offiziellen Passwort-Erstellen / Passwort-Reset Link per E-Mail senden
      await sendPasswordResetEmail(auth, normalizedEmail);
      return { success: true, data: undefined };
    } catch (e) {
      isSilentProvisioning = false;
      return { success: false, error: e instanceof Error ? e : new Error(String(e)) };
    }
  },
});
// --- END OF FILE ---
