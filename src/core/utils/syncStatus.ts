// [2026-12-23] - FEATURE: Leichtgewichtiger Sync-Status-Tracker (Server-Snapshot vs. Offline-Cache inkl. Zeitstempel im localStorage).
// src/core/utils/syncStatus.ts
import { useSyncExternalStore } from 'react';

const LAST_SYNC_STORAGE_KEY = 'papatodo_last_sync_at';

export interface SyncStatusSnapshot {
  lastSyncedAt: number | null;
  isLiveSynced: boolean;
  isOnline: boolean;
}

const readStoredLastSync = (): number | null => {
  try {
    const raw = localStorage.getItem(LAST_SYNC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
};

let currentSnapshot: SyncStatusSnapshot = {
  lastSyncedAt: typeof window !== 'undefined' ? readStoredLastSync() : null,
  isLiveSynced: false,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
};

const listeners = new Set<() => void>();

const emitChange = () => {
  listeners.forEach((listener) => listener());
};

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    currentSnapshot = { ...currentSnapshot, isOnline: true };
    emitChange();
  });
  window.addEventListener('offline', () => {
    currentSnapshot = { ...currentSnapshot, isOnline: false, isLiveSynced: false };
    emitChange();
  });
}

export const markServerSyncSuccess = (): void => {
  const now = Date.now();
  try {
    localStorage.setItem(LAST_SYNC_STORAGE_KEY, String(now));
  } catch {
    // localStorage gesperrt/voll ignorieren
  }
  currentSnapshot = {
    lastSyncedAt: now,
    isLiveSynced: true,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  };
  emitChange();
};

export const markSnapshotFromCache = (): void => {
  if (currentSnapshot.isLiveSynced) {
    currentSnapshot = {
      ...currentSnapshot,
      isLiveSynced: false,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    };
    emitChange();
  }
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = (): SyncStatusSnapshot => currentSnapshot;

export const useSyncStatus = (): SyncStatusSnapshot =>
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

export const formatSyncTimestamp = (timestamp: number | null): string => {
  if (!timestamp) return 'noch nie';
  const date = new Date(timestamp);
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timeStr = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  if (isToday) return timeStr;

  const dayStr = date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
  return `${dayStr} ${timeStr}`;
};

export const formatSyncStatusLabel = (status: SyncStatusSnapshot): string => {
  const timePart = formatSyncTimestamp(status.lastSyncedAt);
  if (!status.isOnline) {
    return `🟠 Offline (${timePart})`;
  }
  if (status.isLiveSynced) {
    return `🟢 ${timePart}`;
  }
  return status.lastSyncedAt ? `🟡 Cache (${timePart})` : '🟡 Verbinde...';
};
// --- END OF FILE ---
