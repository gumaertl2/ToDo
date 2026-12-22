// [2026-12-22] - FEATURE: Verwaltungs- & Erstell-Modal für das Schwarze Brett (inkl. Zeitraum, Status-Zielgruppen, Termin- & App-Verlinkung).
// src/features/Dashboard/components/BulletinEditorModal.tsx
import React, { useState, useMemo } from 'react';
import { X, Plus, Trash2, Edit2, Save, Pin, Calendar, Link2 } from 'lucide-react';
import type { CalendarEvent } from '../../../core/types/models';
import {
  addDaysToIsoDate,
  BULLETIN_ROUTE_OPTIONS,
  formatShortGermanDate,
  getTodayIsoDate,
  isBulletinInDateRange,
  saveBulletinItems,
} from '../utils/bulletinService';
import type { BulletinItem, BulletinLinkRoute, BulletinTargetStatus } from '../utils/bulletinService';

interface BulletinEditorModalProps {
  items: BulletinItem[];
  calendarEvents: CalendarEvent[];
  authorName: string;
  onClose: () => void;
}

const STATUS_OPTIONS: { value: BulletinTargetStatus; label: string }[] = [
  { value: 'AKTIV', label: 'Aktiv' },
  { value: 'PASSIV', label: 'Passiv' },
  { value: 'JUGEND', label: 'Jugend' },
];

export const BulletinEditorModal: React.FC<BulletinEditorModalProps> = ({
  items,
  calendarEvents,
  authorName,
  onClose,
}) => {
  const todayIso = getTodayIsoDate();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [validFrom, setValidFrom] = useState(todayIso);
  const [validUntil, setValidUntil] = useState(addDaysToIsoDate(todayIso, 14));
  const [targetStatuses, setTargetStatuses] = useState<BulletinTargetStatus[]>([]);
  const [linkedEventId, setLinkedEventId] = useState('');
  const [linkedRoute, setLinkedRoute] = useState<'' | BulletinLinkRoute>('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upcomingCalendarEvents = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return calendarEvents
      .filter((ev) => ev.startTime >= startOfToday.getTime())
      .sort((a, b) => a.startTime - b.startTime)
      .slice(0, 80);
  }, [calendarEvents]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSummary('');
    setDetails('');
    setValidFrom(todayIso);
    setValidUntil(addDaysToIsoDate(todayIso, 14));
    setTargetStatuses([]);
    setLinkedEventId('');
    setLinkedRoute('');
    setError(null);
  };

  const handleEdit = (item: BulletinItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setSummary(item.summary);
    setDetails(item.details || '');
    setValidFrom(item.validFrom || todayIso);
    setValidUntil(item.validUntil || addDaysToIsoDate(todayIso, 14));
    setTargetStatuses(item.targetStatuses || []);
    setLinkedEventId(item.linkedEventId || '');
    setLinkedRoute(item.linkedRoute || '');
    setError(null);
  };

  const toggleStatus = (status: BulletinTargetStatus) => {
    setTargetStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) {
      setError('Bitte Titel und Kurztext ausfüllen.');
      return;
    }
    if (!validFrom || !validUntil || validUntil < validFrom) {
      setError('Das Enddatum muss am oder nach dem Startdatum liegen.');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const existing = editingId ? items.find((x) => x.id === editingId) : undefined;
      const nextItem: BulletinItem = {
        id: existing?.id || `bul-${Date.now()}`,
        title: title.trim(),
        summary: summary.trim(),
        details: details.trim() || undefined,
        validFrom,
        validUntil,
        targetStatuses: targetStatuses.length > 0 ? targetStatuses : undefined,
        linkedEventId: linkedEventId || undefined,
        linkedRoute: linkedRoute || undefined,
        createdAt: existing?.createdAt || Date.now(),
        authorName: existing?.authorName || authorName,
      };

      const nextList = existing
        ? items.map((x) => (x.id === existing.id ? nextItem : x))
        : [nextItem, ...items];

      await saveBulletinItems(nextList);
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Speichern fehlgeschlagen.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: BulletinItem) => {
    if (!window.confirm(`Mitteilung "${item.title}" wirklich löschen?`)) return;
    setIsSaving(true);
    try {
      await saveBulletinItems(items.filter((x) => x.id !== item.id));
      if (editingId === item.id) resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Löschen fehlgeschlagen.');
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusBadge = (item: BulletinItem): { label: string; className: string } => {
    if (isBulletinInDateRange(item, todayIso)) {
      return { label: 'Aktiv', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    }
    if (todayIso < item.validFrom) {
      return { label: 'Geplant', className: 'bg-blue-100 text-blue-800 border-blue-200' };
    }
    return { label: 'Abgelaufen', className: 'bg-gray-100 text-gray-600 border-gray-200' };
  };

  return (
    <div className="fixed inset-0 z-[95] bg-black/60 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-amber-50/70 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Pin className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-bold text-gray-900">Schwarzes Brett verwalten</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-500 hover:bg-white rounded-lg transition-colors"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
          <form onSubmit={handleSave} className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-amber-600" />
                {editingId ? 'Mitteilung bearbeiten' : 'Neue Mitteilung ans Schwarze Brett'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-800 underline"
                >
                  Abbrechen &amp; Neu anlegen
                </button>
              )}
            </div>

            {error && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Überschrift *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z.B. Grillfest-Anmeldung oder Neue Sudoku-Funktion"
                maxLength={90}
                className="w-full p-2 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Kurztext (auf dem Startbildschirm) *</label>
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Kurze, knackige Info für den Startbildschirm (1–2 Sätze)..."
                rows={3}
                maxLength={240}
                className="w-full p-2 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 outline-none resize-y"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Ausführlicher Text (optional – erscheint beim Klick auf „Mehr lesen“)
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Hier kannst du längere Erklärungen (z. B. zu neuen Funktionen oder zum Ablauf) hinterlegen..."
                rows={3}
                className="w-full p-2 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Sichtbar ab *</label>
                <input
                  type="date"
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                  className="w-full p-2 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Sichtbar bis *</label>
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="w-full p-2 text-sm bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Zielgruppe</label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTargetStatuses([])}
                  className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                    targetStatuses.length === 0
                      ? 'bg-amber-600 text-white border-amber-700'
                      : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  Alle Mitglieder
                </button>
                {STATUS_OPTIONS.map((opt) => {
                  const active = targetStatuses.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleStatus(opt.value)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                        active
                          ? 'bg-amber-600 text-white border-amber-700'
                          : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  Optional: Auf Termin verlinken
                </label>
                <select
                  value={linkedEventId}
                  onChange={(e) => setLinkedEventId(e.target.value)}
                  className="w-full p-2 text-xs bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 outline-none"
                >
                  <option value="">-- Kein Termin verlinkt --</option>
                  {upcomingCalendarEvents.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {new Date(ev.startTime).toLocaleDateString('de-DE')} – {ev.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <Link2 className="w-3.5 h-3.5 text-emerald-600" />
                  Optional: Auf App-Bereich verlinken
                </label>
                <select
                  value={linkedRoute}
                  onChange={(e) => setLinkedRoute(e.target.value as '' | BulletinLinkRoute)}
                  className="w-full p-2 text-xs bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 outline-none"
                >
                  <option value="">-- Kein direkter App-Link --</option>
                  {BULLETIN_ROUTE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.editorLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold rounded-lg shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Speichere...' : editingId ? 'Änderungen speichern' : 'Mitteilung veröffentlichen'}
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Hinterlegte Mitteilungen ({items.length})
            </h3>
            {items.length === 0 ? (
              <p className="text-xs text-gray-500 italic py-4 text-center">
                Noch keine Mitteilungen am Schwarzen Brett vorhanden.
              </p>
            ) : (
              items.map((item) => {
                const badge = getStatusBadge(item);
                const targetLabel =
                  item.targetStatuses && item.targetStatuses.length > 0
                    ? item.targetStatuses.join(', ')
                    : 'Alle';
                return (
                  <div
                    key={item.id}
                    className="p-3 bg-white border border-gray-200 rounded-xl flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${badge.className}`}>
                          {badge.label}
                        </span>
                        <span className="text-[11px] text-gray-500 font-medium">
                          {formatShortGermanDate(item.validFrom)} – {formatShortGermanDate(item.validUntil)}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded font-semibold">
                          {targetLabel}
                        </span>
                      </div>
                      <div className="font-bold text-sm text-gray-900 truncate">{item.title}</div>
                      <div className="text-xs text-gray-600 line-clamp-2 mt-0.5">{item.summary}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Bearbeiten"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Löschen"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
// --- END OF FILE ---
