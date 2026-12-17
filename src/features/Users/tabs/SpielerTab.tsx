// [2026-12-17] - FEATURE: Eigener Admin-Tab 'Spieler' für externe Arcade-/Spiele-Gäste ('pro-arcade') ohne Vereins-Zugriff.
// src/features/Users/tabs/SpielerTab.tsx
import React from 'react';
import { useClubStore } from '../../../store/useClubStore';
import { isArcadeOnlyUser } from '../../../core/utils/arcadeAccess';
import { Edit2, Trash2, Clock, Gamepad2 } from 'lucide-react';
import type { User } from '../../../core/types/models';

interface SpielerTabProps {
  openPlayerEditor: (u?: User) => void;
}

export const SpielerTab: React.FC<SpielerTabProps> = ({ openPlayerEditor }) => {
  const { users, deleteUser, roleProfiles, user: currentUser } = useClubStore();

  const arcadeUsers = users.filter((u) => isArcadeOnlyUser(u, roleProfiles));

  const formatLastActivity = (lastActivity?: number): { isOnline: boolean; label: string } => {
    if (!lastActivity) return { isOnline: false, label: 'Noch nie angemeldet' };
    if (Date.now() - lastActivity < 5 * 60 * 1000) {
      return { isOnline: true, label: 'Gerade online' };
    }
    const date = new Date(lastActivity);
    return {
      isOnline: false,
      label: `Zuletzt aktiv: ${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };
  };

  const handleDeletePlayer = (u: User) => {
    if (u.id === currentUser?.id) {
      window.alert('🚨 Du kannst dich nicht selbst löschen!');
      return;
    }
    if (window.confirm(`Möchtest du den Spiele-Zugang für "${u.name}" wirklich löschen?\n\nDie Person verliert sofort den Zugang zu den Spielen.`)) {
      deleteUser(u.id);
    }
  };

  return (
    <div className="overflow-x-auto">
      <div className="bg-emerald-50 border-b border-emerald-100 p-4 flex items-center gap-3">
        <Gamepad2 className="w-5 h-5 text-emerald-700 shrink-0" />
        <div>
          <h3 className="font-bold text-emerald-950 text-sm">Externe Spiele-Gäste (nur Arcade &amp; Hall of Fame)</h3>
          <p className="text-xs text-emerald-800">
            Nutzer in dieser Liste erhalten ausschließlich Zugang zu Sudoku &amp; MaxBlock inkl. Hall of Fame und erscheinen weder im Vorstand noch in Mitglieder- oder Aufgabenlisten.
          </p>
        </div>
      </div>

      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-gray-600 font-bold border-b border-gray-200">
          <tr>
            <th className="px-6 py-3">Hall-of-Fame-Alias &amp; Login</th>
            <th className="px-6 py-3">Status</th>
            <th className="px-6 py-3 text-right">Aktionen</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {arcadeUsers.length === 0 ? (
            <tr>
              <td colSpan={3} className="px-6 py-8 text-center text-gray-500 italic">
                Noch keine externen Spiele-Gäste angelegt.
              </td>
            </tr>
          ) : (
            arcadeUsers.map((u) => {
              const status = formatLastActivity(u.lastActivityAt);
              return (
                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-3">
                    <div className="font-bold text-gray-900">{u.name}</div>
                    <div className="text-xs text-gray-500">{u.email}</div>
                  </td>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-1.5 text-xs">
                      {status.isOnline ? (
                        <span className="inline-flex items-center gap-1.5 text-green-700 font-bold bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                          {status.label}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-gray-500">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          {status.label}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openPlayerEditor(u)}
                        className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title="Bearbeiten"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeletePlayer(u)}
                        className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Löschen"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};
// --- END OF FILE ---
