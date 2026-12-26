// src/store/slices/createArcadeSlice.ts
// [2026-12-26] - FEATURE: Top-10-Speicherlimit pro Spieler & Kategorie (automatisches Pruning ab Platz 11), Listener-Filter auf 'isArchived == false' sowie 'deleteMaxBlockScore' ergänzt.
// [2026-11-06] - FEATURE: 'deleteSudokuScore' ergänzt, damit jeder Spieler ausschließlich seine eigenen Ranglisten-Einträge (score.userId === user.id) löschen kann.
// [2026-10-24] - FEATURE: saveSudokuScore um optionale Statistik-Felder (errorCount, hintCount, rescueCount) für die 2-Klassen-Wertung in der Hall of Fame erweitert.
// [2026-10-24] - DSGVO-FIX: Zentrale Alias-Auflösung in saveSudokuScore, saveMaxBlockScore und im Listener implementiert, damit in der öffentlichen Hall of Fame garantiert nur der Vereins-Alias (oder Vorname) statt des vollen Nachnamens gespeichert und angezeigt wird.
// [2026-10-23] - FEATURE: ArcadeSlice um MaxBlock erweitert (einheitlicher Listener, getrennte Arrays & Speicher-Routinen).
// [2026-10-23] - FEATURE & OPTIMIZATION: Echte Firebase-Anbindung für ArcadeScores inkl. Quoten-Schutz (Early Return) und Optimistic UI Updates.
import type { StateCreator } from 'zustand';
import type { StoreState } from '../useClubStore';
import type { ArcadeScore } from '../../core/types/models';
import { collection, onSnapshot, writeBatch, doc, deleteDoc, updateDoc, query, where } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { DataProcessor } from '../../services/DataProcessor';

export interface ArcadeSlice {
  sudokuScores: ArcadeScore[];
  maxBlockScores: ArcadeScore[];
  arcadeScoresLoaded: boolean;
  unsubArcade: (() => void) | null;
  
  fetchSudokuScores: () => Promise<void>;
  fetchMaxBlockScores: () => Promise<void>;
  
  saveSudokuScore: (scoreData: {
    userId: string;
    userName: string;
    timeInSeconds: number;
    difficulty: 'easy' | 'medium' | 'hard' | 'expert';
    date: number;
    errorCount?: number;
    hintCount?: number;
    rescueCount?: number;
  }) => Promise<void>;
  saveMaxBlockScore: (scoreData: { userId: string; userName: string; score: number; level: number; lines: number; date: number }) => Promise<void>;
  
  deleteSudokuScore: (scoreId: string) => Promise<void>;
  deleteMaxBlockScore: (scoreId: string) => Promise<void>;
  resetSudokuSeason: (difficulty: 'easy' | 'medium' | 'hard' | 'expert') => Promise<void>;
  resetMaxBlockSeason: () => Promise<void>;
}

const MAX_PERSONAL_SCORES = 10;

const hasSudokuHelp = (s: ArcadeScore): boolean =>
  (s.hintCount ?? 0) > 0 || (s.rescueCount ?? 0) > 0;

const compareSudokuScores = (a: ArcadeScore, b: ArcadeScore): number => {
  const aHelp = hasSudokuHelp(a);
  const bHelp = hasSudokuHelp(b);
  if (aHelp !== bHelp) return aHelp ? 1 : -1;
  const timeDiff = (a.timeInSeconds ?? 0) - (b.timeInSeconds ?? 0);
  if (timeDiff !== 0) return timeDiff;
  return (a.date || 0) - (b.date || 0);
};

const compareMaxBlockScores = (a: ArcadeScore, b: ArcadeScore): number => {
  if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
  if ((b.level || 0) !== (a.level || 0)) return (b.level || 0) - (a.level || 0);
  if ((b.lines || 0) !== (a.lines || 0)) return (b.lines || 0) - (a.lines || 0);
  return (a.date || 0) - (b.date || 0);
};

const removeOwnScoreFromFirestore = async (scoreId: string, userId: string): Promise<void> => {
  const docRef = doc(db, 'arcade_scores', scoreId);
  try {
    await deleteDoc(docRef);
  } catch {
    try {
      await updateDoc(docRef, {
        isArchived: true,
        archivedAt: Date.now(),
        archivedBy: userId,
      });
    } catch (fallbackErr) {
      console.error('Fehler beim Bereinigen eines eigenen Arcade-Scores:', fallbackErr);
    }
  }
};

const resolveSafeAlias = (state: StoreState, userId: string, rawUserName: string): string => {
  const currentUser = state.user;
  const targetUser = state.users?.find(u => u.id === userId) || (currentUser?.id === userId ? currentUser : null);
  const email = targetUser?.email?.toLowerCase().trim();

  const matchedHelper = state.helpers?.find(
    h => (email && h.email?.toLowerCase().trim() === email) || h.id === userId
  );

  if (matchedHelper?.alias?.trim()) {
    return matchedHelper.alias.trim();
  }

  return (rawUserName || '').trim().split(/\s+/)[0] || 'Spieler';
};

export const createArcadeSlice: StateCreator<
  StoreState,
  [],
  [],
  ArcadeSlice
> = (set, get) => ({
  sudokuScores: [],
  maxBlockScores: [],
  arcadeScoresLoaded: false,
  unsubArcade: null,

  fetchSudokuScores: async () => {
    // CHIRURGISCHER EINGRIFF: Quoten-Falle geschlossen!
    if (get().unsubArcade) return;
    set({ arcadeScoresLoaded: false });

    // Ein einziger Listener lädt nur aktive Scores (isArchived == false) und verteilt sie clientseitig.
    // Das spart Firebase-Reads (archivierte Alt-Saisons werden gar nicht erst geladen).
    const activeScoresQuery = query(
      collection(db, 'arcade_scores'),
      where('isArchived', '==', false)
    );
    const unsub = onSnapshot(activeScoresQuery, (snap) => {
      const state = get();
      const sScores: ArcadeScore[] = [];
      const mScores: ArcadeScore[] = [];
      
      snap.forEach((d) => {
        const data = d.data() as ArcadeScore;
        if (!data.isArchived) {
          const safeName = resolveSafeAlias(state, data.userId, data.userName);
          const sanitizedScore: ArcadeScore = { ...data, id: d.id, userName: safeName };
          if (data.game === 'SUDOKU') sScores.push(sanitizedScore);
          if (data.game === 'MAXBLOCK') mScores.push(sanitizedScore);
        }
      });
      
      set({ sudokuScores: sScores, maxBlockScores: mScores, arcadeScoresLoaded: true });
    }, (error) => {
      console.error("Fehler beim Laden der Arcade-Scores:", error);
    });

    set({ unsubArcade: unsub });
  },

  // Da beide Spiele auf dieselbe Collection zugreifen, können wir denselben Listener nutzen.
  fetchMaxBlockScores: async () => {
    get().fetchSudokuScores();
  },

  saveSudokuScore: async (scoreData) => {
    const state = get();
    const safeAlias = resolveSafeAlias(state, scoreData.userId, scoreData.userName);
    const newId = doc(collection(db, 'arcade_scores')).id;
    const newScore: ArcadeScore = {
      id: newId,
      schemaVersion: '1.0',
      game: 'SUDOKU',
      createdAt: Date.now(),
      isArchived: false,
      ...scoreData,
      userName: safeAlias
    };

    // Persönliches Top-10-Limit je Spieler & Schwierigkeitsstufe prüfen
    const myCategoryScores = state.sudokuScores.filter(
      (s) => !s.isArchived && s.difficulty === scoreData.difficulty && s.userId === scoreData.userId
    );
    const rankedOwn = [...myCategoryScores, newScore].sort(compareSudokuScores);
    const keepOwn = rankedOwn.slice(0, MAX_PERSONAL_SCORES);
    const excessOwn = rankedOwn.slice(MAX_PERSONAL_SCORES);

    // Ist der neue Lauf schlechter als die eigenen Top 10 -> gar nicht erst in Firestore schreiben!
    if (!keepOwn.some((s) => s.id === newId)) {
      return;
    }

    const excessIds = new Set(excessOwn.map((s) => s.id));
    
    // Optimistic UI Update: Sofort in die Liste aufnehmen & eigene Überhänge (> Top 10) entfernen
    set((prev) => ({
      sudokuScores: [...prev.sudokuScores.filter((s) => !excessIds.has(s.id)), newScore]
    }));

    try {
      await DataProcessor.saveDocument<ArcadeScore>('arcade_scores', newId, newScore, false);
      if (excessOwn.length > 0) {
        await Promise.all(
          excessOwn.map((oldScore) => removeOwnScoreFromFirestore(oldScore.id, scoreData.userId))
        );
      }
    } catch (error) {
      console.error("Fehler beim Speichern des Sudoku-Scores:", error);
    }
  },

  saveMaxBlockScore: async (scoreData) => {
    const state = get();
    const safeAlias = resolveSafeAlias(state, scoreData.userId, scoreData.userName);
    const newId = doc(collection(db, 'arcade_scores')).id;
    const newScore: ArcadeScore = {
      id: newId,
      schemaVersion: '1.0',
      game: 'MAXBLOCK',
      createdAt: Date.now(),
      isArchived: false,
      ...scoreData,
      userName: safeAlias
    };

    // Persönliches Top-10-Limit je Spieler für MaxBlock prüfen
    const myScores = state.maxBlockScores.filter(
      (s) => !s.isArchived && s.userId === scoreData.userId
    );
    const rankedOwn = [...myScores, newScore].sort(compareMaxBlockScores);
    const keepOwn = rankedOwn.slice(0, MAX_PERSONAL_SCORES);
    const excessOwn = rankedOwn.slice(MAX_PERSONAL_SCORES);

    // Ist der neue Score schlechter als die eigenen Top 10 -> kein Firestore-Write!
    if (!keepOwn.some((s) => s.id === newId)) {
      return;
    }

    const excessIds = new Set(excessOwn.map((s) => s.id));
    
    // Optimistic UI Update
    set((prev) => ({
      maxBlockScores: [...prev.maxBlockScores.filter((s) => !excessIds.has(s.id)), newScore]
    }));

    try {
      await DataProcessor.saveDocument<ArcadeScore>('arcade_scores', newId, newScore, false);
      if (excessOwn.length > 0) {
        await Promise.all(
          excessOwn.map((oldScore) => removeOwnScoreFromFirestore(oldScore.id, scoreData.userId))
        );
      }
    } catch (error) {
      console.error("Fehler beim Speichern des MaxBlock-Scores:", error);
    }
  },

  deleteSudokuScore: async (scoreId) => {
    const { user, sudokuScores } = get();
    if (!user?.id) return;

    const targetScore = sudokuScores.find(s => s.id === scoreId);
    // Strikte Prüfung: Jeder Nutzer darf ausschließlich seine eigenen Einträge löschen!
    if (!targetScore || targetScore.userId !== user.id) return;

    // Optimistic UI Update: Sofort aus der lokalen Rangliste entfernen
    set((state) => ({
      sudokuScores: state.sudokuScores.filter(s => s.id !== scoreId)
    }));

    await removeOwnScoreFromFirestore(scoreId, user.id);
  },

  deleteMaxBlockScore: async (scoreId) => {
    const { user, maxBlockScores } = get();
    if (!user?.id) return;

    const targetScore = maxBlockScores.find(s => s.id === scoreId);
    // Strikte Prüfung: Jeder Nutzer darf ausschließlich seine eigenen Einträge löschen!
    if (!targetScore || targetScore.userId !== user.id) return;

    set((state) => ({
      maxBlockScores: state.maxBlockScores.filter(s => s.id !== scoreId)
    }));

    await removeOwnScoreFromFirestore(scoreId, user.id);
  },

  resetSudokuSeason: async (difficulty) => {
    const { user, sudokuScores } = get();
    
    const scoresToArchive = sudokuScores.filter(score => score.difficulty === difficulty && !score.isArchived);
    if (scoresToArchive.length === 0) return;

    const now = Date.now();
    const currentUserId = user?.id || 'unknown';

    // Lokales Optimistic Update
    set((state) => ({
      sudokuScores: state.sudokuScores.map(score => 
        (score.difficulty === difficulty && !score.isArchived)
          ? { ...score, isArchived: true, archivedAt: now, archivedBy: currentUserId }
          : score
      )
    }));

    // Firebase Batch-Update für Konsistenz
    try {
      const batch = writeBatch(db);
      scoresToArchive.forEach(score => {
        const docRef = doc(db, 'arcade_scores', score.id);
        batch.update(docRef, { 
          isArchived: true, 
          archivedAt: now, 
          archivedBy: currentUserId 
        });
      });
      await batch.commit();
    } catch (error) {
      console.error(`Fehler beim Season-Reset für Sudoku (${difficulty}):`, error);
    }
  },

  resetMaxBlockSeason: async () => {
    const { user, maxBlockScores } = get();
    
    const scoresToArchive = maxBlockScores.filter(score => !score.isArchived);
    if (scoresToArchive.length === 0) return;

    const now = Date.now();
    const currentUserId = user?.id || 'unknown';

    // Lokales Optimistic Update
    set((state) => ({
      maxBlockScores: state.maxBlockScores.map(score => 
        (!score.isArchived)
          ? { ...score, isArchived: true, archivedAt: now, archivedBy: currentUserId }
          : score
      )
    }));

    // Firebase Batch-Update
    try {
      const batch = writeBatch(db);
      scoresToArchive.forEach(score => {
        const docRef = doc(db, 'arcade_scores', score.id);
        batch.update(docRef, { 
          isArchived: true, 
          archivedAt: now, 
          archivedBy: currentUserId 
        });
      });
      await batch.commit();
    } catch (error) {
      console.error(`Fehler beim Season-Reset für MaxBlock:`, error);
    }
  }
});
// --- END OF FILE ---
