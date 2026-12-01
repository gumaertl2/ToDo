// [2026-12-01] - UX-MOBILE: Platzbedarf auf Smartphones mehr als halbiert (einzeiliger Kompakt-Header, Heute-Pill im Header nur im eingeklappten Zustand, schlanke Zeilen ohne Zeilenumbruch).
// [2026-12-01] - FEATURE: Kompaktes Dashboard-Widget für anstehende Geburtstage (7 Tage) sowie runde Geburtstage & Vereinsjubiläen (30 Tage) erstellt.
// src/features/Dashboard/components/DashboardCelebrationsWidget.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cake, Gift, Award, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import { useClubStore } from '../../../store/useClubStore';
import type { DashboardCelebrationItem } from '../hooks/useDashboardData';

interface DashboardCelebrationsWidgetProps {
  items: DashboardCelebrationItem[];
}

export const DashboardCelebrationsWidget: React.FC<DashboardCelebrationsWidgetProps> = ({ items }) => {
  const navigate = useNavigate();
  const { setFocusedHelperId } = useClubStore();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('papatodo_dashboard_celebrations_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  if (!items || items.length === 0) return null;

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    try {
      localStorage.setItem('papatodo_dashboard_celebrations_collapsed', String(next));
    } catch {
      // Ignorieren
    }
  };

  const todayCount = items.filter(i => i.daysUntil === 0).length;

  const handleItemClick = (item: DashboardCelebrationItem) => {
    if (item.kind === 'ROUND_BIRTHDAY' || item.kind === 'ANNIVERSARY') {
      navigate('/users', { state: { tab: 'ehrungen', targetYear: item.occurrenceYear } });
    } else {
      setFocusedHelperId(item.helperId);
      navigate('/users', { state: { tab: 'mitglieder' } });
    }
  };

  const formatCountdown = (item: DashboardCelebrationItem) => {
    if (item.daysUntil === 0) return `🎉 Heute · ${item.occurrenceDateLabel}`;
    if (item.daysUntil === 1) return `Morgen · ${item.occurrenceDateLabel}`;
    return `in ${item.daysUntil} Tagen · ${item.occurrenceDateLabel}`;
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-pink-100 overflow-hidden mb-5 sm:mb-8">
      <div className="px-3 sm:px-5 py-2 sm:py-3 bg-gradient-to-r from-pink-50/80 via-amber-50/50 to-blue-50/60 border-b border-pink-100/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="hidden sm:flex bg-white p-2 rounded-xl text-pink-600 shadow-xs border border-pink-100 shrink-0">
            <Cake className="w-5 h-5" />
          </div>
          <Cake className="w-4 h-4 text-pink-600 shrink-0 sm:hidden" />

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h2 className="text-sm sm:text-lg font-bold text-gray-900 truncate">
                <span className="sm:hidden">Ehrentage</span>
                <span className="hidden sm:inline">Geburtstage & Ehrungen</span>
              </h2>
              <span className="text-[11px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 shrink-0">
                {items.length}
              </span>
              {isCollapsed && todayCount > 0 && (
                <span className="text-[11px] sm:text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-400/90 text-amber-950 shadow-xs shrink-0">
                  🎉 Heute{todayCount > 1 ? ` (${todayCount})` : '!'}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 hidden sm:block">
              Geburtstage (7 Tage) · Runde Geburtstage & Vereinsjubiläen (30 Tage)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/users', { state: { tab: 'ehrungen' } })}
            className="text-xs font-bold text-pink-700 hover:text-pink-900 bg-white hover:bg-pink-50 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border border-pink-200 shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
          >
            <span>Ehrungen</span>
            <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleCollapsed}
            title={isCollapsed ? 'Anstehende Ehrentage aufklappen' : 'Anstehende Ehrentage einklappen'}
            className="p-1 sm:p-1.5 rounded-lg bg-white hover:bg-gray-50 text-gray-500 hover:text-gray-800 border border-gray-200 transition-colors cursor-pointer"
          >
            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className={`p-2.5 sm:p-4 grid grid-cols-1 ${items.length > 1 ? 'md:grid-cols-2' : ''} gap-1.5 sm:gap-2.5`}>
          {items.map(item => {
            const isToday = item.daysUntil === 0;
            const isRoundBday = item.kind === 'ROUND_BIRTHDAY';
            const isAnniv = item.kind === 'ANNIVERSARY';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleItemClick(item)}
                title={
                  isRoundBday || isAnniv
                    ? 'Klicken, um zum Reiter „Ehrungen & Jubiläen“ zu springen'
                    : 'Klicken, um direkt zum Mitglied in der Mitgliederliste zu springen'
                }
                className={`w-full text-left flex items-center justify-between gap-2 sm:gap-3 px-3 py-1.5 sm:p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isToday
                    ? 'bg-gradient-to-r from-amber-50 to-pink-50 border-pink-300 ring-1 ring-pink-200/70 shadow-xs hover:shadow-sm'
                    : isRoundBday
                    ? 'bg-pink-50/30 border-pink-100 hover:border-pink-300 hover:bg-pink-50/60'
                    : isAnniv
                    ? 'bg-blue-50/30 border-blue-100 hover:border-blue-300 hover:bg-blue-50/60'
                    : 'bg-gray-50/60 border-gray-200/80 hover:border-amber-300 hover:bg-amber-50/40'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`hidden sm:flex p-2 rounded-lg shrink-0 ${
                      isRoundBday
                        ? 'bg-pink-100 text-pink-600'
                        : isAnniv
                        ? 'bg-blue-100 text-blue-600'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {isRoundBday ? (
                      <Gift className="w-4 h-4" />
                    ) : isAnniv ? (
                      <Award className="w-4 h-4" />
                    ) : (
                      <Cake className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm text-gray-900 truncate leading-tight">{item.name}</span>
                      <span
                        className={`hidden sm:inline-block text-[9px] uppercase font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          item.memberStatus === 'PASSIV'
                            ? 'bg-gray-200/70 text-gray-600'
                            : item.memberStatus === 'JUGEND'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {item.memberStatus}
                      </span>
                    </div>
                    <p className={`text-[11px] sm:text-xs leading-tight mt-0.5 truncate ${isToday ? 'font-bold text-pink-700' : 'text-gray-500'}`}>
                      {formatCountdown(item)}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {isRoundBday ? (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-pink-100 text-pink-800 border border-pink-200 whitespace-nowrap">
                      🎁 {item.value}. Geb.
                    </span>
                  ) : isAnniv ? (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-blue-100 text-blue-800 border border-blue-200 whitespace-nowrap">
                      🏅 {item.value} J.
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-white text-amber-800 border border-amber-200 whitespace-nowrap">
                      🎂 wird {item.value}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
// --- END OF FILE ---
