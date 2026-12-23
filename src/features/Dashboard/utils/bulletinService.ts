// [2026-12-22] - FEATURE: Schwarzes Brett Service (settings/bulletin) inkl. Zeitraum-Filter, Status-Zielgruppen & clientseitigem Gelesen-Speicher.
// src/features/Dashboard/utils/bulletinService.ts
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../../../services/firebase';
import type { Helper } from '../../../core/types/models';

export type BulletinTargetStatus = NonNullable<Helper['memberStatus']>;
export type BulletinLinkRoute =
  | '/help'
  | '/calendar'
  | '/todos'
  | '/users'
  | '/users:mitglieder'
  | '/users:teams'
  | '/users:ehrungen'
  | 'arcade';

export interface BulletinRouteMeta {
  value: BulletinLinkRoute;
  editorLabel: string;
  buttonLabel: string;
  path?: string;
  tabState?: 'mitglieder' | 'teams' | 'ehrungen';
}

export const BULLETIN_ROUTE_OPTIONS: BulletinRouteMeta[] = [
  { value: 'arcade', editorLabel: 'Spiele (Sudoku & MaxBlock)', buttonLabel: 'Zu den Spielen' },
  { value: '/help', editorLabel: 'Hilfe & Anleitung', buttonLabel: 'Zur Hilfe', path: '/help' },
  { value: '/calendar', editorLabel: 'Vereinskalender', buttonLabel: 'Zum Kalender', path: '/calendar' },
  { value: '/todos', editorLabel: 'Aufgaben', buttonLabel: 'Zu den Aufgaben', path: '/todos' },
  { value: '/users:mitglieder', editorLabel: 'Mitglieder & Rangliste', buttonLabel: 'Zu den Mitgliedern', path: '/users', tabState: 'mitglieder' },
  { value: '/users:teams', editorLabel: 'Teams & Gruppen', buttonLabel: 'Zu den Teams', path: '/users', tabState: 'teams' },
  { value: '/users:ehrungen', editorLabel: 'Ehrungen & Jubiläen', buttonLabel: 'Zu den Ehrungen', path: '/users', tabState: 'ehrungen' },
  { value: '/users', editorLabel: 'Verein & Rechte (Übersicht)', buttonLabel: 'Zu Verein & Rechte', path: '/users' },
];

export const getBulletinRouteMeta = (route?: BulletinLinkRoute): BulletinRouteMeta | undefined =>
  route ? BULLETIN_ROUTE_OPTIONS.find((opt) => opt.value === route) : undefined;

export interface BulletinItem {
  id: string;
  title: string;
  summary: string;
  details?: string;
  validFrom: string;   // YYYY-MM-DD
  validUntil: string;  // YYYY-MM-DD
  targetStatuses?: BulletinTargetStatus[]; // leer oder undefined = Alle Mitglieder
  linkedEventId?: string;
  linkedRoute?: BulletinLinkRoute;
  createdAt: number;
  authorName: string;
}

const DISMISSED_BULLETINS_STORAGE_KEY = 'papatodo_dismissed_bulletins_v1';
const CACHED_BULLETINS_STORAGE_KEY = 'papatodo_cached_bulletins_v1';

const readCachedBulletins = (): BulletinItem[] => {
  try {
    const raw = localStorage.getItem(CACHED_BULLETINS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BulletinItem[]) : [];
  } catch {
    return [];
  }
};

const writeCachedBulletins = (items: BulletinItem[]): void => {
  try {
    localStorage.setItem(CACHED_BULLETINS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // localStorage voll/gesperrt ignorieren
  }
};

export const getTodayIsoDate = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const addDaysToIsoDate = (isoDate: string, days: number): string => {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
};

export const formatShortGermanDate = (isoDate: string): string => {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
};

export const getDismissedBulletinIds = (): string[] => {
  try {
    const raw = localStorage.getItem(DISMISSED_BULLETINS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

export const dismissBulletinId = (id: string): string[] => {
  const current = getDismissedBulletinIds();
  if (current.includes(id)) return current;
  const next = [...current, id];
  try {
    localStorage.setItem(DISMISSED_BULLETINS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // localStorage voll/gesperrt ignorieren
  }
  return next;
};

export const undismissBulletinId = (id: string): string[] => {
  const current = getDismissedBulletinIds();
  if (!current.includes(id)) return current;
  const next = current.filter((x) => x !== id);
  try {
    localStorage.setItem(DISMISSED_BULLETINS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // localStorage voll/gesperrt ignorieren
  }
  return next;
};

export const isBulletinInDateRange = (item: BulletinItem, todayIso: string = getTodayIsoDate()): boolean => {
  if (!item.validFrom || !item.validUntil) return true;
  return todayIso >= item.validFrom && todayIso <= item.validUntil;
};

export const isBulletinEligibleForUser = (
  item: BulletinItem,
  userHelperStatus?: BulletinTargetStatus,
  todayIso: string = getTodayIsoDate()
): boolean => {
  if (!isBulletinInDateRange(item, todayIso)) return false;
  if (item.targetStatuses && item.targetStatuses.length > 0) {
    if (!userHelperStatus || !item.targetStatuses.includes(userHelperStatus)) {
      return false;
    }
  }
  return true;
};

export const isBulletinVisibleForUser = (
  item: BulletinItem,
  dismissedIds: string[],
  userHelperStatus?: BulletinTargetStatus,
  todayIso: string = getTodayIsoDate()
): boolean => {
  if (dismissedIds.includes(item.id)) return false;
  return isBulletinEligibleForUser(item, userHelperStatus, todayIso);
};

export const subscribeBulletinItems = (
  onUpdate: (items: BulletinItem[]) => void
): (() => void) => {
  const cached = readCachedBulletins();
  if (cached.length > 0) {
    onUpdate(cached);
  }
  try {
    return onSnapshot(
      doc(db, 'settings', 'bulletin'),
      (snap) => {
        if (!snap.exists()) {
          writeCachedBulletins([]);
          onUpdate([]);
          return;
        }
        const data = snap.data() as { items?: unknown };
        const rawItems = Array.isArray(data.items) ? data.items : [];
        const validItems = rawItems.filter(
          (entry): entry is BulletinItem =>
            Boolean(
              entry &&
                typeof entry === 'object' &&
                typeof (entry as BulletinItem).id === 'string' &&
                typeof (entry as BulletinItem).title === 'string'
            )
        );
        writeCachedBulletins(validItems);
        onUpdate(validItems);
      },
      (err) => {
        console.warn('Schwarzes Brett Sync Info:', err.message);
      }
    );
  } catch (err) {
    console.warn('Schwarzes Brett Listener Fehler:', err);
    return () => {};
  }
};

export const saveBulletinItems = async (items: BulletinItem[]): Promise<void> => {
  const sanitized = items.map((item) => {
    const clean: BulletinItem = {
      id: item.id,
      title: item.title.trim(),
      summary: item.summary.trim(),
      validFrom: item.validFrom,
      validUntil: item.validUntil,
      createdAt: item.createdAt,
      authorName: item.authorName,
    };
    if (item.details && item.details.trim()) clean.details = item.details.trim();
    if (item.targetStatuses && item.targetStatuses.length > 0) clean.targetStatuses = item.targetStatuses;
    if (item.linkedEventId) clean.linkedEventId = item.linkedEventId;
    if (item.linkedRoute) clean.linkedRoute = item.linkedRoute;
    return clean;
  });

  await setDoc(
    doc(db, 'settings', 'bulletin'),
    { items: sanitized, updatedAt: Date.now() },
    { merge: true }
  );
};
// --- END OF FILE ---
