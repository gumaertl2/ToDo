// [2026-12-01] - UX-FEATURE: Alle drei Zeiträume (Geburtstage Default 7, Runde/Jubiläen Default 30, Rückblick Default 3) direkt im Untertitel (PC) und im Einstellungs-Panel (Mobile) variabel einstellbar gemacht.
// [2026-12-01] - UX-IMPROVEMENT: Durchgehende "Bereits gewesen"-Trennlinie vor vergangenen Ehrentagen (3-Tage-Rückblick) analog zum Ehrungen-Reiter ergänzt.
// [2026-12-01] - FEATURE: Poka-Yoke für WhatsApp-Glückwünsche (Zukunfts-Warnung & Vergangenheits-Hinweis mit automatischem "nachträglich"-Text) sowie benutzereigene Grußtext-Vorlagen (pro User in Firebase synchronisiert) ergänzt.
// [2026-12-01] - UX-IMPROVEMENT: Klick auf jede Personenkarte springt direkt zu den Kontaktdaten in der Mitgliederliste; zusätzlich 1-Klick-WhatsApp-Glückwunschbutton (bei hinterlegter Handynummer) ergänzt.
// [2026-12-01] - UX-MOBILE: Platzbedarf auf Smartphones mehr als halbiert (einzeiliger Kompakt-Header, Heute-Pill im Header nur im eingeklappten Zustand, schlanke Zeilen ohne Zeilenumbruch).
// [2026-12-01] - FEATURE: Kompaktes Dashboard-Widget für anstehende Geburtstage (7 Tage) sowie runde Geburtstage & Vereinsjubiläen (30 Tage) erstellt.
// src/features/Dashboard/components/DashboardCelebrationsWidget.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cake, Gift, Award, ChevronDown, ChevronUp, ArrowRight, MessageCircle, Edit3, Check, RotateCcw } from 'lucide-react';
import { useClubStore } from '../../../store/useClubStore';
import type { DashboardCelebrationItem } from '../hooks/useDashboardData';
import type { CelebrationTemplates } from '../../../core/types/models';

interface DashboardCelebrationsWidgetProps {
  items: DashboardCelebrationItem[];
  birthdayLookahead: number;
  onBirthdayLookaheadChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  anniversaryLookahead: number;
  onAnniversaryLookaheadChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  celebrationsLookback: number;
  onCelebrationsLookbackChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const DashboardCelebrationsWidget: React.FC<DashboardCelebrationsWidgetProps> = ({
  items,
  birthdayLookahead,
  onBirthdayLookaheadChange,
  anniversaryLookahead,
  onAnniversaryLookaheadChange,
  celebrationsLookback,
  onCelebrationsLookbackChange
}) => {
  const navigate = useNavigate();
  const { user, users, updateUser, setFocusedHelperId } = useClubStore();

  const currentUserRecord = users.find(u => u.id === user?.id) || user;
  const senderFirstName = currentUserRecord?.name?.trim().split(/\s+/)[0] || '';
  const signatureSuffix = senderFirstName ? ` Viele Grüße, ${senderFirstName}` : '';

  const defaultBirthdayTpl = `Hallo {vorname}, ich gratuliere Dir herzlich zu Deinem {zahl}. Geburtstag und wünsche Dir alles Gute! 🎉🎂${signatureSuffix}`;
  const defaultBirthdayBelatedTpl = `Hallo {vorname}, ich gratuliere Dir herzlich nachträglich zu Deinem {zahl}. Geburtstag und wünsche Dir alles Gute! 🎉🎂${signatureSuffix}`;
  const defaultAnniversaryTpl = `Hallo {vorname}, herzlichen Glückwunsch und vielen Dank für {zahl} Jahre Treue im Verein! 🏓🏅${signatureSuffix}`;

  const storageKey = `papatodo_celebration_templates_${user?.id || 'guest'}`;

  const loadEffectiveTemplates = (): Required<CelebrationTemplates> => {
    let localSaved: CelebrationTemplates = {};
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) localSaved = JSON.parse(raw);
    } catch {
      // Ignorieren
    }
    const remoteSaved = currentUserRecord?.celebrationTemplates || {};
    return {
      birthday: remoteSaved.birthday || localSaved.birthday || defaultBirthdayTpl,
      birthdayBelated: remoteSaved.birthdayBelated || localSaved.birthdayBelated || defaultBirthdayBelatedTpl,
      anniversary: remoteSaved.anniversary || localSaved.anniversary || defaultAnniversaryTpl
    };
  };

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('papatodo_dashboard_celebrations_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [isEditingTemplates, setIsEditingTemplates] = useState(false);
  const [draftTemplates, setDraftTemplates] = useState<Required<CelebrationTemplates>>(loadEffectiveTemplates);
  const [isSavingTemplates, setIsSavingTemplates] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);

  useEffect(() => {
    if (!isEditingTemplates) {
      setDraftTemplates(loadEffectiveTemplates());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserRecord?.celebrationTemplates, senderFirstName, isEditingTemplates]);

  if ((!items || items.length === 0) && !isEditingTemplates && !isInputFocused) return null;

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    if (next) setIsEditingTemplates(false);
    try {
      localStorage.setItem('papatodo_dashboard_celebrations_collapsed', String(next));
    } catch {
      // Ignorieren
    }
  };

  const handleSaveTemplates = async () => {
    const cleaned: CelebrationTemplates = {
      birthday: draftTemplates.birthday.trim() || defaultBirthdayTpl,
      birthdayBelated: draftTemplates.birthdayBelated.trim() || defaultBirthdayBelatedTpl,
      anniversary: draftTemplates.anniversary.trim() || defaultAnniversaryTpl
    };

    setIsSavingTemplates(true);
    try {
      localStorage.setItem(storageKey, JSON.stringify(cleaned));
      const fullUserInStore = users.find(u => u.id === user?.id);
      if (fullUserInStore) {
        await updateUser({
          ...fullUserInStore,
          celebrationTemplates: cleaned
        });
      }
      setIsEditingTemplates(false);
    } finally {
      setIsSavingTemplates(false);
    }
  };

  const handleResetTemplates = () => {
    setDraftTemplates({
      birthday: defaultBirthdayTpl,
      birthdayBelated: defaultBirthdayBelatedTpl,
      anniversary: defaultAnniversaryTpl
    });
  };

  const todayCount = items.filter(i => i.daysUntil === 0).length;

  const handleItemClick = (item: DashboardCelebrationItem) => {
    setFocusedHelperId(item.helperId);
    navigate('/users', { state: { tab: 'mitglieder' } });
  };

  const buildGreetingMessage = (item: DashboardCelebrationItem): string => {
    const tpls = loadEffectiveTemplates();
    const firstName = item.name.trim().split(/\s+/)[0] || item.name;
    const isPast = item.daysUntil < 0;

    let rawTpl = '';
    if (item.kind === 'ANNIVERSARY') {
      rawTpl = tpls.anniversary;
      if (isPast && !/nachträglich/i.test(rawTpl)) {
        if (/herzlichen glückwunsch/i.test(rawTpl)) {
          rawTpl = rawTpl.replace(/herzlichen glückwunsch/i, match => `${match} nachträglich`);
        } else {
          rawTpl = `Nachträglich: ${rawTpl}`;
        }
      }
    } else {
      rawTpl = isPast ? tpls.birthdayBelated : tpls.birthday;
    }

    return rawTpl
      .replace(/\{vorname\}/gi, firstName)
      .replace(/\{zahl\}/gi, String(item.value));
  };

  const handleWhatsAppClick = (e: React.MouseEvent, item: DashboardCelebrationItem) => {
    e.stopPropagation();
    if (!item.whatsappPhone) return;

    const eventTypeLabel = item.kind === 'ANNIVERSARY' ? 'Das Vereinsjubiläum' : 'Der Geburtstag';

    if (item.daysUntil > 0) {
      const whenText =
        item.daysUntil === 1
          ? `erst morgen (${item.occurrenceDateLabel})`
          : `erst in ${item.daysUntil} Tagen (${item.occurrenceDateLabel})`;
      const proceed = window.confirm(
        `⚠️ Achtung: ${eventTypeLabel} von ${item.name} ist ${whenText}!\n\nVorher gratulieren bringt bekanntlich Unglück 😉 – möchtest du WhatsApp trotzdem schon öffnen?`
      );
      if (!proceed) return;
    } else if (item.daysUntil < 0) {
      const daysAgo = Math.abs(item.daysUntil);
      const agoText =
        daysAgo === 1
          ? `bereits gestern (${item.occurrenceDateLabel})`
          : `bereits vor ${daysAgo} Tagen (${item.occurrenceDateLabel})`;
      const proceed = window.confirm(
        `ℹ️ Hinweis: ${eventTypeLabel} von ${item.name} war ${agoText}.\n\nWhatsApp jetzt mit deinem Text für nachträgliche Glückwünsche öffnen?`
      );
      if (!proceed) return;
    }

    const text = buildGreetingMessage(item);
    const cleanDigits = item.whatsappPhone.replace(/^\+/, '');
    window.open(`https://wa.me/${cleanDigits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const formatCountdown = (item: DashboardCelebrationItem) => {
    if (item.daysUntil === 0) return `🎉 Heute · ${item.occurrenceDateLabel}`;
    if (item.daysUntil === 1) return `Morgen · ${item.occurrenceDateLabel}`;
    if (item.daysUntil > 1) return `in ${item.daysUntil} Tagen · ${item.occurrenceDateLabel}`;
    if (item.daysUntil === -1) return `⏪ Gestern · ${item.occurrenceDateLabel}`;
    return `⏪ vor ${Math.abs(item.daysUntil)} Tagen · ${item.occurrenceDateLabel}`;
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
            <div className="hidden sm:flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-gray-500 mt-0.5">
              <span className="inline-flex items-center gap-1">
                Geburtstage
                <span className="inline-flex items-center bg-white border border-pink-200 rounded-md px-1.5 py-0.5 shadow-2xs" title="Vorschau für normale Geburtstage in Tagen">
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={birthdayLookahead}
                    onChange={onBirthdayLookaheadChange}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => setIsInputFocused(false)}
                    className="w-8 text-center text-xs font-bold text-pink-700 outline-none bg-transparent"
                  />
                  <span className="text-[9px] uppercase font-bold text-gray-400 ml-0.5">Tage</span>
                </span>
              </span>
              <span className="text-gray-300">·</span>
              <span className="inline-flex items-center gap-1">
                Runde & Jubiläen
                <span className="inline-flex items-center bg-white border border-pink-200 rounded-md px-1.5 py-0.5 shadow-2xs" title="Vorschau für runde Geburtstage & Vereinsjubiläen in Tagen">
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={anniversaryLookahead}
                    onChange={onAnniversaryLookaheadChange}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => setIsInputFocused(false)}
                    className="w-9 text-center text-xs font-bold text-pink-700 outline-none bg-transparent"
                  />
                  <span className="text-[9px] uppercase font-bold text-gray-400 ml-0.5">Tage</span>
                </span>
              </span>
              <span className="text-gray-300">·</span>
              <span className="inline-flex items-center gap-1">
                Rückblick
                <span className="inline-flex items-center bg-white border border-amber-200 rounded-md px-1.5 py-0.5 shadow-2xs" title="Rückblick für nachträgliche Glückwünsche in Tagen (0 = aus)">
                  <input
                    type="number"
                    min="0"
                    max="90"
                    value={celebrationsLookback}
                    onChange={onCelebrationsLookbackChange}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => setIsInputFocused(false)}
                    className="w-8 text-center text-xs font-bold text-amber-700 outline-none bg-transparent"
                  />
                  <span className="text-[9px] uppercase font-bold text-gray-400 ml-0.5">Tage</span>
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (isCollapsed) setIsCollapsed(false);
              setIsEditingTemplates(prev => !prev);
            }}
            title="Zeiträume & persönlichen WhatsApp-Grußtext anpassen"
            className={`p-1 sm:p-1.5 rounded-lg border transition-colors cursor-pointer ${
              isEditingTemplates
                ? 'bg-emerald-600 text-white border-emerald-700'
                : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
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

      {isEditingTemplates && !isCollapsed && (
        <div className="p-3 sm:p-4 bg-emerald-50/50 border-b border-emerald-100 space-y-2.5">
          <div className="sm:hidden pb-2.5 border-b border-emerald-100">
            <p className="text-[11px] font-bold text-emerald-950 mb-1.5">Zeiträume (in Tagen)</p>
            <div className="grid grid-cols-3 gap-2">
              <label className="bg-white border border-pink-200 rounded-lg px-2 py-1 flex flex-col">
                <span className="text-[10px] font-bold text-gray-500">Geburtstage</span>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={birthdayLookahead}
                  onChange={onBirthdayLookaheadChange}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => setIsInputFocused(false)}
                  className="text-xs font-bold text-pink-700 outline-none bg-transparent mt-0.5"
                />
              </label>
              <label className="bg-white border border-pink-200 rounded-lg px-2 py-1 flex flex-col">
                <span className="text-[10px] font-bold text-gray-500">Ehrungen</span>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={anniversaryLookahead}
                  onChange={onAnniversaryLookaheadChange}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => setIsInputFocused(false)}
                  className="text-xs font-bold text-pink-700 outline-none bg-transparent mt-0.5"
                />
              </label>
              <label className="bg-white border border-amber-200 rounded-lg px-2 py-1 flex flex-col">
                <span className="text-[10px] font-bold text-gray-500">Rückblick</span>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={celebrationsLookback}
                  onChange={onCelebrationsLookbackChange}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => setIsInputFocused(false)}
                  className="text-xs font-bold text-amber-700 outline-none bg-transparent mt-0.5"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-emerald-950">
                Mein persönlicher WhatsApp-Grußtext ({senderFirstName || 'Mein Account'})
              </h3>
              <p className="text-[11px] text-emerald-800/80">
                Nur für dich gespeichert · Platzhalter: <code className="font-mono font-bold">{'{vorname}'}</code> und <code className="font-mono font-bold">{'{zahl}'}</code>
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetTemplates}
              className="text-[11px] font-semibold text-gray-600 hover:text-gray-900 bg-white px-2 py-1 rounded border border-gray-200 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Standard
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-0.5">Geburtstag (am Ehrentag)</label>
              <input
                type="text"
                value={draftTemplates.birthday}
                onChange={e => setDraftTemplates(prev => ({ ...prev, birthday: e.target.value }))}
                className="w-full text-xs px-2.5 py-1.5 bg-white border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-0.5">Geburtstag (nachträglich)</label>
              <input
                type="text"
                value={draftTemplates.birthdayBelated}
                onChange={e => setDraftTemplates(prev => ({ ...prev, birthdayBelated: e.target.value }))}
                className="w-full text-xs px-2.5 py-1.5 bg-white border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-0.5">Vereinsjubiläum</label>
              <input
                type="text"
                value={draftTemplates.anniversary}
                onChange={e => setDraftTemplates(prev => ({ ...prev, anniversary: e.target.value }))}
                className="w-full text-xs px-2.5 py-1.5 bg-white border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditingTemplates(false)}
              className="text-xs font-semibold text-gray-600 hover:text-gray-900 px-3 py-1.5 rounded-lg bg-white border border-gray-200 cursor-pointer"
            >
              Abbrechen
            </button>
            <button
              type="button"
              disabled={isSavingTemplates}
              onClick={handleSaveTemplates}
              className="text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-3 py-1.5 rounded-lg shadow-xs flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isSavingTemplates ? 'Speichert...' : 'Für mich speichern'}</span>
            </button>
          </div>
        </div>
      )}

      {!isCollapsed && (
        items.length === 0 ? (
          <div className="p-4 text-center text-xs text-gray-500">
            Keine Ehrentage im gewählten Zeitraum.
          </div>
        ) : (
        <div className={`p-2.5 sm:p-4 grid grid-cols-1 ${items.length > 1 ? 'md:grid-cols-2' : ''} gap-1.5 sm:gap-2.5`}>
          {items.map((item, idx) => {
            const isToday = item.daysUntil === 0;
            const isPast = item.daysUntil < 0;
            const isRoundBday = item.kind === 'ROUND_BIRTHDAY';
            const isAnniv = item.kind === 'ANNIVERSARY';
            const showPastDivider = isPast && (idx === 0 || items[idx - 1].daysUntil >= 0);

            return (
              <React.Fragment key={item.id}>
                {showPastDivider && (
                  <div className="col-span-full flex items-center gap-2 pt-1.5 pb-0.5">
                    <div className="h-px bg-gray-200 flex-1" />
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Bereits gewesen
                    </span>
                    <div className="h-px bg-gray-200 flex-1" />
                  </div>
                )}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => handleItemClick(item)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleItemClick(item);
                  }
                }}
                title="Klicken, um direkt zu den Kontaktdaten in der Mitgliederliste zu springen"
                className={`w-full text-left flex items-center justify-between gap-2 sm:gap-3 px-3 py-1.5 sm:p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isToday
                    ? 'bg-gradient-to-r from-amber-50 to-pink-50 border-pink-300 ring-1 ring-pink-200/70 shadow-xs hover:shadow-sm'
                    : isPast
                    ? 'bg-amber-50/30 border-amber-200/70 opacity-85 hover:opacity-100 hover:border-amber-300'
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
                    <p
                      className={`text-[11px] sm:text-xs leading-tight mt-0.5 truncate ${
                        isToday ? 'font-bold text-pink-700' : isPast ? 'font-medium text-amber-800' : 'text-gray-500'
                      }`}
                    >
                      {formatCountdown(item)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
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
                      🎂 {isPast ? `wurde ${item.value}` : `wird ${item.value}`}
                    </span>
                  )}

                  {item.whatsappPhone && (
                    <button
                      type="button"
                      onClick={e => handleWhatsAppClick(e, item)}
                      title={
                        isToday
                          ? `WhatsApp-Glückwunsch an ${item.name} senden`
                          : isPast
                          ? `Nachträglichen WhatsApp-Glückwunsch an ${item.name} vorbereiten`
                          : `Ehrentag liegt noch in der Zukunft (${item.occurrenceDateLabel})`
                      }
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                        isToday
                          ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-xs'
                          : isPast
                          ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 opacity-80'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              </React.Fragment>
            );
          })}
        </div>
        )
      )}
    </div>
  );
};
// --- END OF FILE ---
