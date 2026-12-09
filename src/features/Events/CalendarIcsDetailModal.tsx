// [2026-12-09] [11:23] - FEATURE: Kader-Sortierung und Ranglisten-Button nutzen automatisch die zum jeweiligen Spiel gehörende Halbserien-Rangliste (z. B. 'Vorrunde 26/27' vs. 'Rückrunde 26/27').
// [2026-11-25] - FEATURE: Kader-Anzeige nach Team-Rangliste sortiert sowie direkter Button zum Öffnen der kompletten In-App-Rangliste (RankingOverviewModal) ergänzt.
// [2026-11-07] - BUGFIX: Exklusives iCal-Enddatum bei Ganztagesterminen (00:00 sowie 01:00/02:00 UTC-Versatz) in renderTimeDetails sauber auf den inklusiven Endtag zurückgerechnet (behebt "Silvester bis 1. Januar" / "Ferien bis 9. Januar").
// [2026-10-26] - BUGFIX: nuScore Scanner nutzt nun den reinen Original-Titel (ohne vorangestelltes Abo-Kürzel wie H1/H3) und prüft Orts-/Vereinsnamen mit Wortgrenzen, damit "Puchheim" nicht mit "Puchheim-Ort" verwechselt wird.
// [2026-10-13] - FEATURE: nuScore Scanner sucht nun nach den Vereinsnamen (Heim vs Gast) statt nach dem Datum, wodurch die Codes auch bei Spielverlegungen robust gefunden werden.
// [2026-10-13] - BUGFIX: sanitizeId durch generateStableEventId ersetzt, um Kader- und Logistik-Daten aus der Schattenakte wieder korrekt zu verknüpfen.
// [2026-10-12] - FEATURE: Zentralen Ranglisten-Link (global_ranking) als Pokal-Icon (Trophy) in der Detailansicht integriert (SSOT für den gesamten Verein).
// [2026-10-12] - FEATURE: Heimspiel-Logik für Fahrer-Anzeige implementiert. Fahrer werden bei Heimspielen (Ort enthält 'maisach') in der Detailansicht ausgeblendet, solange niemand eingetragen ist.
// [2026-10-11] - BUGFIX: Guard-Clause in sanitizeId eingebaut, um TypeError (undefined is not an object) bei Events ohne UID abzufangen.
// [2026-10-11] - UX-FIX: Abfahrtszeit im Detail-Modal für normale Nutzer als reinen Text gerendert. Verhindert iOS-Ghost-Zeiten (12:30 PM) bei deaktivierten Zeitfeldern.
// [2026-10-11] - BUGFIX: 24h-Format (hour12: false und lang="de-DE") für Zeitangaben und Input-Felder erzwungen, um AM/PM-Anzeigen bei abweichenden OS-Locales zu verhindern.
// [2026-10-11] - FEATURE: Abfahrtszeit (departureTime) in Logistik-Block integriert (Anzeige und direkte Bearbeitung für Admins/Captains).
// [2026-10-09] - UX-FEATURE: Interaktive Logistik (Self-Service) auch direkt im Kalender-Detail-Modal verfügbar gemacht (+ Ich und Tausch-Logik).
// [2026-10-09] - FEATURE: Logistik-Integration (Fahrer/Betreuer). Helfer sehen eingeteilte Logistik direkt in den Termindetails und können über den neuen Button in den Matrix-Self-Service (Tauschbörse) abspringen.
// [2026-10-08] - FEATURE: EventPollWidget (WhatsApp-Style RSVP/Umfrage) im Termin-Detail eingebunden.
// [2026-10-06] - FEATURE: nuScore Scanner eingebaut. Extrahiert Spiel-Codes und Unterschriften-PINs dynamisch per Mustererkennung aus dem Wettkampf-Tresor und zeigt sie mit Copy-Button im Termin-Detail an.
// [2026-09-28] - UX-FEATURE: Read-Only Modus der Aufstellungs-Matrix auch im Kalender-Detail für reguläre Teammitglieder freigeschaltet.
// [2026-09-28] - BUGFIX: Titel-Abgleich repariert. (Emojis wie 🏠/🚌 aus dem Kalender verhinderten den exakten Titel-Match, wodurch die Schatten-Akte nicht gefunden wurde).
// [2026-09-28] - UX-FIX: Das vollständige Datum wird nun wieder prominent direkt unter dem Titel angezeigt.
// [2026-09-28] - FEATURE: Lineup-Integration (Aufstellung) implementiert. Zeigt nun für Matches den Kader (Base & Overrides) an.
// [2026-09-28] - FEATURE: WhatsApp-Share Funktion (inklusive berechnetem Kader) hinzugefügt.
// src/features/Events/CalendarIcsDetailModal.tsx
import React, { useState } from 'react';
import { useClubStore } from '../../store/useClubStore';
import { X, MapPin, AlignLeft, Calendar as CalIcon, Clock, Info, Edit3, UserPlus, Users, MessageCircle, Key, Copy, Check, Truck, Trophy, Award } from 'lucide-react';
import { MatchLineupMatrixModal } from '../Users/components/MatchLineupMatrixModal';
import { RankingOverviewModal } from '../Users/components/RankingOverviewModal';
import {
  compareHelpersByRank,
  getEventRankingPeriod,
  inferTeamRankingCategory,
  resolveEffectivePeriodForTarget
} from '../Users/utils/rankingUtils';
import { EventPollWidget } from './components/EventPollWidget';
import type { MatchLineup } from '../../core/types/models';
import { generateStableEventId } from '../Users/hooks/useMatchLineupMatrix';

interface Props {
  event: any; // Das AdaptedEvent aus dem Kalender
  onClose: () => void;
  canEdit?: boolean;
  onEdit?: () => void;
  canTakeOver?: boolean;
  onTakeOver?: () => void;
}

export const CalendarIcsDetailModal: React.FC<Props> = ({ 
  event, 
  onClose, 
  canEdit, 
  onEdit, 
  canTakeOver, 
  onTakeOver 
}) => {
  const { user, teams, helpers, calendarSubscriptions, matchLineups, teamPins, saveMatchLineup } = useClubStore();
  const [isMatrixOpen, setIsMatrixOpen] = useState(false);
  const [isRankingOpen, setIsRankingOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!event) return null;

  // --- LINEUP LOGIC ---
  const sub = calendarSubscriptions.find(s => s.id === event.sourceId);
  const teamId = sub?.reminderRecipientTeamIds?.[0];
  const teamContext = teamId ? teams.find(t => t.id === teamId) : null;
  
  const myHelper = helpers.find(h => h.email?.toLowerCase() === user?.email?.toLowerCase());
  const myHelperId = myHelper?.id;
  
  const isAdmin = user?.roleProfileId === 'pro-admin';
  const isCaptain = teamContext?.captainHelperIds?.includes(myHelperId || '');
  const canManageLineup = isAdmin || isCaptain;
  const isTeamMember = myHelperId && teamContext ? myHelper?.teamIds?.includes(teamContext.id) : false;

  const cachedEvent = sub?.cachedEvents?.find(ce => 
    ce.startTime === event.start.getTime() && 
    event.title.includes(ce.title.replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim()) // Fallback-Sicherheit für Emojis
  );
  
  // HIER IST DER FIX: Wir nutzen den neuen unzerstörbaren Schlüssel!
  const safeEventId = teamContext && (cachedEvent || event.sourceEvent) 
      ? generateStableEventId(teamContext.id, cachedEvent || event.sourceEvent) 
      : null;

  const storeLineup = matchLineups.find(m => m.id === safeEventId);
  const activePlayerIds = storeLineup ? storeLineup.lineupHelperIds : (teamContext?.defaultLineupHelperIds || []);
  
  const teamRankingCategory = inferTeamRankingCategory(teamContext);
  const eventForPeriod = cachedEvent || (event.sourceEvent?.startTime ? event.sourceEvent : {
    startTime: event.start.getTime(),
    description: event.description
  });
  const eventRankingPeriod = getEventRankingPeriod(eventForPeriod);
  const effectiveAdultPeriod = resolveEffectivePeriodForTarget(helpers, 'ADULT', eventRankingPeriod);
  const effectiveYouthPeriod = resolveEffectivePeriodForTarget(helpers, 'YOUTH', eventRankingPeriod);

  const activePlayers = helpers
    .filter(h => activePlayerIds.includes(h.id))
    .sort((a, b) =>
      compareHelpersByRank(a, b, teamRankingCategory, {
        adultPeriod: effectiveAdultPeriod,
        youthPeriod: effectiveYouthPeriod
      })
    );
  // ---------------------

  // --- HEIMSPIEL & LOGISTIK SICHTBARKEIT ---
  const isHomeGame = event.location?.toLowerCase().includes('maisach') || false;
  const hasAssignedDrivers = (storeLineup?.fahrerHelperIds?.length || 0) > 0;
  
  const showBetreuer = teamContext?.requiresBetreuer;
  const showFahrer = teamContext?.requiresFahrer && (!isHomeGame || hasAssignedDrivers);
  const showLogisticsBlock = showBetreuer || showFahrer;
  const showMatrixButton = canManageLineup || isTeamMember || showLogisticsBlock;
  // ---------------------

  // --- LOGISTIK ENGINE (INTERAKTIV) ---
  const handleLogisticsAction = async (type: 'fahrerHelperIds' | 'betreuerHelperIds', action: 'add' | 'remove' | 'takeover', targetHelperId: string, oldHelperId?: string) => {
    if (!safeEventId || !teamContext) return;

    const currentLineup = matchLineups.find(m => m.id === safeEventId);
    const currentIds = currentLineup?.[type] || [];
    let newIds = [...currentIds];

    if (action === 'add') {
      if (!newIds.includes(targetHelperId)) newIds.push(targetHelperId);
    } else if (action === 'remove') {
      newIds = newIds.filter(id => id !== targetHelperId);
    } else if (action === 'takeover' && oldHelperId) {
      newIds = newIds.filter(id => id !== oldHelperId);
      if (!newIds.includes(targetHelperId)) newIds.push(targetHelperId);
    }

    const newLineup: MatchLineup = {
      id: safeEventId,
      schemaVersion: '1.0',
      teamId: teamContext.id,
      lineupHelperIds: currentLineup?.lineupHelperIds || teamContext.defaultLineupHelperIds || [],
      availabilities: currentLineup?.availabilities || {},
      isSetByMF: currentLineup?.isSetByMF || {},
      isLocked: currentLineup?.isLocked,
      betreuerHelperIds: type === 'betreuerHelperIds' ? newIds : (currentLineup?.betreuerHelperIds || []),
      fahrerHelperIds: type === 'fahrerHelperIds' ? newIds : (currentLineup?.fahrerHelperIds || []),
      departureTime: currentLineup?.departureTime,
      updatedAt: Date.now()
    };

    await saveMatchLineup(newLineup);
  };

  const handleDepartureTimeChange = async (newTime: string) => {
    if (!safeEventId || !teamContext) return;
    
    const currentLineup = matchLineups.find(m => m.id === safeEventId);
    
    const newLineup: MatchLineup = {
      id: safeEventId,
      schemaVersion: '1.0',
      teamId: teamContext.id,
      lineupHelperIds: currentLineup?.lineupHelperIds || teamContext.defaultLineupHelperIds || [],
      availabilities: currentLineup?.availabilities || {},
      isSetByMF: currentLineup?.isSetByMF || {},
      isLocked: currentLineup?.isLocked,
      betreuerHelperIds: currentLineup?.betreuerHelperIds || [],
      fahrerHelperIds: currentLineup?.fahrerHelperIds || [],
      departureTime: newTime,
      updatedAt: Date.now()
    };

    await saveMatchLineup(newLineup);
  };

  const renderLogistics = (type: 'fahrerHelperIds' | 'betreuerHelperIds', label: string) => {
    const ids = storeLineup?.[type] || [];
    const isPast = event.start.getTime() < Date.now();

    return (
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">{label}</span>
          
          {/* ABFAHRTSZEIT (Nur bei Fahrern) */}
          {type === 'fahrerHelperIds' && (
            (canManageLineup && !isPast) ? (
              <div className="flex items-center gap-1.5" title="Abfahrtszeit bearbeiten">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Abfahrt:</span>
                <input
                  type="time"
                  lang="de-DE"
                  value={storeLineup?.departureTime || ''}
                  onChange={(e) => handleDepartureTimeChange(e.target.value)}
                  className="text-xs font-bold px-1 py-0.5 rounded border bg-white border-gray-300 text-gray-900 shadow-sm hover:border-gray-400 focus:border-blue-500 cursor-pointer outline-none transition-colors"
                />
              </div>
            ) : (
              storeLineup?.departureTime && (
                <div className="flex items-center gap-1.5" title="Abfahrtszeit">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Abfahrt:</span>
                  <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded border border-gray-200">{storeLineup.departureTime} Uhr</span>
                </div>
              )
            )
          )}
        </div>
        
        <div className="flex flex-wrap items-center gap-1.5">
          {ids.map(id => {
            const h = helpers.find(x => x.id === id);
            if (!h) return null;
            const isMe = id === myHelperId;

            return (
              <button
                key={id}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isPast) return;
                  if (canManageLineup) {
                    if (window.confirm(`Möchtest du ${h.name} als ${label.split(' ')[1]} entfernen?`)) {
                      handleLogisticsAction(type, 'remove', id);
                    }
                  } else if (!isMe) {
                    if (window.confirm(`Möchtest du den Dienst von ${h.name} wirklich übernehmen?`)) {
                      if (myHelperId) handleLogisticsAction(type, 'takeover', myHelperId, id);
                    }
                  }
                }}
                disabled={isPast || (!canManageLineup && isMe)}
                className={`inline-block px-2 py-1.5 rounded text-xs font-bold shadow-sm transition-colors ${isMe ? 'bg-purple-100 text-purple-800 border border-purple-200' : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'}`}
                title={canManageLineup ? "Klicken zum Entfernen" : (!isMe ? "Klicken zum Übernehmen (Tauschen)" : "Du bist fest eingeteilt")}
              >
                {h.alias || h.name.split(' ')[0]}
              </button>
            );
          })}

          {/* Action-Button: Hinzufügen / Ich */}
          {!isPast && myHelperId && !ids.includes(myHelperId) && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Möchtest du dich verbindlich als ${label.split(' ')[1]} eintragen?`)) {
                  handleLogisticsAction(type, 'add', myHelperId);
                }
              }}
              className="text-[11px] font-bold bg-white border border-dashed border-gray-300 text-gray-500 rounded px-2.5 py-1.5 hover:bg-gray-50 hover:border-gray-400 transition-colors shadow-sm"
              title="Dienst verbindlich übernehmen"
            >
              + Ich
            </button>
          )}

          {ids.length === 0 && (!myHelperId || ids.includes(myHelperId)) && (
            <span className="text-xs text-gray-500 italic py-1">Noch offen</span>
          )}
        </div>
      </div>
    );
  };
  // ---------------------

  // --- NEUER NUSCORE SCANNER (Namen statt Datum, ohne Abo-Präfix & mit Wortgrenzen!) ---
  const teamPin = teamContext ? teamPins.find(p => p.teamName === teamContext.name) : null;
  const globalRankingUrl = teamPins.find(p => p.id === 'global_ranking')?.rankingUrl;

  // Nutze primär den reinen Original-Titel aus dem ICS-Feed (ohne "🚌 " und ohne Abo-Präfix "H3 ")
  const rawMatchTitle = cachedEvent?.title || event.sourceEvent?.title || event.title;

  const extractCodeByTeams = (text: string | undefined, eventTitle: string) => {
    if (!text || !eventTitle) return null;
    
    // 1. Bereinige Titel von Emojis, Zusätzen in Klammern und evtl. vorangestelltem Abo-Namen (z.B. "H3 ")
    let cleanTitle = eventTitle
      .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
      .replace(/\s\([^)]+\)$/, '')
      .trim();

    if (sub?.name) {
      const prefix = sub.name.trim();
      if (prefix && cleanTitle.toLowerCase().startsWith(prefix.toLowerCase() + ' ')) {
        cleanTitle = cleanTitle.slice(prefix.length).trim();
      }
    }
    
    // 2. Splitte in Heim vs Gast
    const parts = cleanTitle.split(/\s+vs\.?\s+|\s+-\s+/i);
    if (parts.length < 2) return null; // Kein Spiel, vermutlich Training
    
    const homeTeam = parts[0].trim().toLowerCase();
    const awayTeam = parts[1].trim().toLowerCase();
    
    // 3. Filtere unnötige Vereinspräfixe heraus, behalte signifikante Orts-/Vereinsnamen (inkl. Bindestrich wie "puchheim-ort")
    const getKeywords = (name: string) =>
      name
        .split(/\s+/)
        .filter(w => w.length > 3 && !['tsv', 'ttc', 'sc', 'fc', 'sv', 'ttv', 'mtv', 'vfl', 'spvgg', 'djk'].includes(w));
    
    const homeKw = getKeywords(homeTeam);
    const awayKw = getKeywords(awayTeam);

    const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Prüft, ob ein Keyword als eigenständiges Wort in der Zeile steht (damit "puchheim" NICHT in "puchheim-ort" matcht!)
    const indexOfWholeWord = (lineLower: string, word: string): number => {
      const regex = new RegExp(`(?:^|\\s)(${escapeRegExp(word)})(?=\\s|$)`, 'i');
      const m = regex.exec(lineLower);
      if (!m || m.index === undefined) return -1;
      return m.index + (m[0].startsWith(' ') ? 1 : 0);
    };

    const lines = text.split('\n');
    
    const match = lines.find(line => {
      const l = line.toLowerCase();
      
      const homeIndices = homeKw.length > 0
        ? homeKw.map(w => indexOfWholeWord(l, w)).filter(i => i >= 0)
        : [l.indexOf(homeTeam)].filter(i => i >= 0);

      const awayIndices = awayKw.length > 0
        ? awayKw.map(w => indexOfWholeWord(l, w)).filter(i => i >= 0)
        : [l.indexOf(awayTeam)].filter(i => i >= 0);
      
      if (homeIndices.length > 0 && awayIndices.length > 0) {
        // Prüfe Heimrecht: Das Heimteam muss vor dem Gastteam im String stehen
        const hIdx = Math.min(...homeIndices);
        const aIdx = Math.min(...awayIndices);
        return hIdx < aIdx;
      }
      return false;
    });

    if (match) {
      const words = match.trim().split(/\s+/);
      return words[words.length - 1]; // Code oder PIN am Ende der Zeile
    }
    return null;
  };

  const gameCode = teamPin ? extractCodeByTeams(teamPin.gameEntryPinsText, rawMatchTitle) : null;
  const signaturePin = teamPin ? extractCodeByTeams(teamPin.signaturePinsText, rawMatchTitle) : null;
  
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };
  // ---------------------

  const formatDateTime = (date: Date, allDay: boolean) => {
    const dateStr = date.toLocaleDateString('de-DE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    if (allDay) return dateStr;
    const timeStr = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${dateStr}, ${timeStr} Uhr`;
  };

  const renderTimeDetails = () => {
    const startStr = formatDateTime(event.start, event.allDay);
    
    if (event.end && event.end.getTime() > event.start.getTime()) {
      let visualEnd = event.end;
      // Exklusives iCal-Enddatum (00:00 Ortszeit bzw. 01:00/02:00 aus altem UTC-Import) auf den echten letzten Kalendertag zurücksetzen
      if (event.allDay && event.end.getMinutes() === 0 && event.end.getHours() <= 3) {
        visualEnd = new Date(event.end.getTime() - 4 * 60 * 60 * 1000); 
      }
      
      const startDayStr = event.start.toLocaleDateString('de-DE');
      const endDayStr = visualEnd.toLocaleDateString('de-DE');
      
      if (startDayStr !== endDayStr) {
        return (
          <>
            <p className="text-sm mt-0.5">{startStr}</p>
            <p className="text-sm text-gray-500">bis {formatDateTime(visualEnd, event.allDay)}</p>
          </>
        );
      } else if (!event.allDay) {
        return (
          <p className="text-sm mt-0.5">
            {startStr.split(',')[0]}, {event.start.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', hour12: false })} - {event.end.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', hour12: false })} Uhr
          </p>
        );
      }
    }
    return <p className="text-sm mt-0.5">{startStr}</p>;
  };

  const handleWhatsAppShare = () => {
    let timeStr = formatDateTime(event.start, event.allDay);
    if (!event.allDay && event.end && event.end.getTime() > event.start.getTime()) {
       timeStr += ` - ${event.end.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', hour12: false })} Uhr`;
    }

    // Departure time for WhatsApp if available
    let departureInfo = '';
    if (teamContext?.requiresFahrer && storeLineup?.departureTime) {
      departureInfo = `\n🚗 Abfahrt: ${storeLineup.departureTime} Uhr`;
    }

    const text = `📅 *${event.title.replace(/\s\([^)]+\)$/, '')}*\n⏰ ${timeStr}${departureInfo}\n📍 ${event.location || 'Kein Ort angegeben'}\n\n👟 *Kader (${activePlayers.length}):*\n${activePlayers.map(p => p.alias || p.name.split(' ')[0]).join(', ')}\n\n(Bitte sagt rechtzeitig ab, falls sich etwas ändert!)`;
    
    window.open(`whatsapp://send?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
          
          <div className="p-4 border-b border-gray-200 flex items-center justify-between" style={{ backgroundColor: event.color || '#10b981', color: 'white' }}>
            <h2 className="text-lg font-bold flex items-center">
              <Info className="w-5 h-5 mr-2" />
              Termin-Details
            </h2>
            <div className="flex items-center gap-2">
              {canEdit && (
                <button onClick={onEdit} className="p-1.5 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-colors" title="Termin bearbeiten">
                  <Edit3 className="w-4 h-4" />
                </button>
              )}
              <button onClick={onClose} className="p-1.5 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>
          
          <div className="p-6 overflow-y-auto space-y-6 bg-gray-50/50">
            
            {/* Header: Titel & Datum */}
            <div>
              <h3 className="text-xl font-bold text-gray-900 leading-tight">
                {event.title.replace(/\s\([^)]+\)$/, '')}
              </h3>
              
              <p className="text-xs font-bold text-gray-500 mt-1.5 uppercase tracking-wider">
                {event.start.toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
              </p>
              
              <span className="inline-block mt-3 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-200 text-gray-700">
                {event.title.match(/\(([^)]+)\)$/)?.[1] || 'Abonnierter Kalender'}
              </span>
            </div>

            <div className="flex items-start text-gray-700">
              {event.allDay ? <CalIcon className="w-5 h-5 mr-3 mt-0.5 text-gray-400 shrink-0" /> : <Clock className="w-5 h-5 mr-3 mt-0.5 text-gray-400 shrink-0" />}
              <div>
                <p className="font-medium text-sm">Zeitpunkt</p>
                {renderTimeDetails()}
              </div>
            </div>

            {event.location && (
              <div className="flex items-start text-gray-700">
                <MapPin className="w-5 h-5 mr-3 mt-0.5 text-gray-400 shrink-0" />
                <div>
                  <p className="font-medium text-sm">Ort / Halle</p>
                  <p className="text-sm mt-0.5 whitespace-pre-wrap">{event.location}</p>
                  <a 
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 mr-1.5" />
                    In Google Maps öffnen
                  </a>
                </div>
              </div>
            )}

            {/* Die integrierte Spielerliste (Nur intern sichtbar, wenn Team verknüpft) */}
            {teamContext && (
              <>
                {/* CHIRURGISCHER EINGRIFF: nuScore Wettkampf-Codes & Globale Rangliste */}
                {(gameCode || signaturePin || globalRankingUrl) && (
                  <div className="flex items-start text-gray-700 pt-6 border-t border-gray-200">
                    <Key className="w-5 h-5 mr-3 mt-0.5 text-gray-400 shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium text-sm">Wettkampf & Tabelle</p>
                        {globalRankingUrl && (
                          <a 
                            href={globalRankingUrl} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 p-1.5 rounded-lg transition-colors flex items-center shadow-sm" 
                            title="Tabelle / Rangliste öffnen"
                          >
                            <Trophy className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                      
                      {(gameCode || signaturePin) && (
                        <div className="flex flex-wrap gap-2">
                          {gameCode && (
                            <button 
                              onClick={() => handleCopy(gameCode, 'game')}
                              className="flex items-center bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-1.5 rounded-lg text-sm font-mono font-bold transition-colors border border-gray-300"
                              title="Spiel-Code kopieren"
                            >
                              <span className="text-gray-500 mr-2 font-sans text-xs uppercase tracking-wider">Spiel:</span>
                              {gameCode}
                              {copiedId === 'game' ? <Check className="w-3.5 h-3.5 ml-2 text-green-600" /> : <Copy className="w-3.5 h-3.5 ml-2 text-gray-400" />}
                            </button>
                          )}
                          {signaturePin && (
                            <button 
                              onClick={() => handleCopy(signaturePin, 'sig')}
                              className="flex items-center bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-1.5 rounded-lg text-sm font-mono font-bold transition-colors border border-gray-300"
                              title="Unterschriften-PIN kopieren"
                            >
                              <span className="text-gray-500 mr-2 font-sans text-xs uppercase tracking-wider">PIN:</span>
                              {signaturePin}
                              {copiedId === 'sig' ? <Check className="w-3.5 h-3.5 ml-2 text-green-600" /> : <Copy className="w-3.5 h-3.5 ml-2 text-gray-400" />}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="flex items-start text-gray-700 pt-6 border-t border-gray-200">
                  <Users className="w-5 h-5 mr-3 mt-0.5 text-gray-400 shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium text-sm">Aufstellung / Kader ({activePlayers.length})</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setIsRankingOpen(true)}
                          className="text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 p-1.5 rounded-lg transition-colors flex items-center border border-amber-200"
                          title="Komplette Vereins-Rangliste öffnen"
                        >
                          <Award className="w-4 h-4 mr-1" />
                          <span className="text-xs font-bold">Rangliste</span>
                        </button>
                        <button onClick={handleWhatsAppShare} className="text-green-600 hover:text-green-700 hover:bg-green-50 p-1.5 rounded-lg transition-colors flex items-center" title="Über WhatsApp in der Mannschaftsgruppe teilen">
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        
                        {showMatrixButton && (
                          <button 
                            onClick={() => setIsMatrixOpen(true)} 
                            className={`p-1.5 rounded-lg transition-colors flex items-center ${canManageLineup ? 'text-blue-600 hover:text-blue-700 hover:bg-blue-50' : 'text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50'}`} 
                            title={canManageLineup ? "Aufstellung ändern (Matrix öffnen)" : "Saison-Übersicht ansehen"}
                          >
                            {canManageLineup ? <Edit3 className="w-4 h-4 mr-1.5" /> : <CalIcon className="w-4 h-4 mr-1.5" />}
                            <span className="text-xs font-bold">{canManageLineup ? 'Ändern' : 'Ansicht'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activePlayers.length === 0 ? (
                        <span className="text-sm text-gray-500 italic">Keine Spieler eingeteilt.</span>
                      ) : (
                        activePlayers.map(p => (
                          <span key={p.id} className="inline-block bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1 rounded text-xs font-bold shadow-sm">
                            {p.alias || p.name.split(' ')[0]}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* LOGISTIK & BETREUUNG (INTERAKTIV) */}
                {showLogisticsBlock && (
                  <div className="flex items-start text-gray-700 pt-6 border-t border-gray-200">
                    <Truck className="w-5 h-5 mr-3 mt-0.5 text-gray-400 shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-3">
                        <p className="font-medium text-sm">Logistik & Betreuung</p>
                      </div>
                      
                      <div className="flex flex-col gap-3">
                        {showBetreuer && renderLogistics('betreuerHelperIds', '🧑‍🏫 Betreuer')}
                        {showFahrer && renderLogistics('fahrerHelperIds', '🚗 Fahrer')}
                      </div>
                      
                      <button 
                        onClick={() => setIsMatrixOpen(true)}
                        className="mt-4 w-full py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-bold rounded-lg transition-colors border border-blue-200 flex justify-center items-center shadow-sm"
                      >
                        Vollständigen Saison-Fahrplan öffnen
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {event.description && (
              <div className="flex items-start text-gray-700 pt-6 border-t border-gray-200">
                <AlignLeft className="w-5 h-5 mr-3 mt-0.5 text-gray-400 shrink-0" />
                <div className="flex-1">
                  <p className="font-medium text-sm">Details</p>
                  <div className="text-sm mt-1.5 bg-white p-3 border border-gray-200 rounded-lg whitespace-pre-wrap leading-relaxed shadow-sm">
                    {event.description}
                  </div>
                </div>
              </div>
            )}
            
            {event.sourceEvent?.pollConfig?.isActive && (
              <EventPollWidget 
                eventId={event.sourceEvent.id} 
                pollConfig={event.sourceEvent.pollConfig} 
              />
            )}
            
          </div>

          <div className="p-4 border-t border-gray-200 bg-gray-50 flex flex-wrap-reverse justify-end gap-3">
            <button onClick={onClose} className="px-5 py-2 bg-gray-200 text-gray-800 hover:bg-gray-300 rounded-lg font-medium transition-colors">
              Schließen
            </button>
            {canTakeOver && (
              <button onClick={onTakeOver} className="px-5 py-2 bg-purple-600 text-white hover:bg-purple-700 rounded-lg font-bold flex items-center transition-colors shadow-sm">
                <UserPlus className="w-4 h-4 mr-2" />
                Dienst übernehmen
              </button>
            )}
          </div>
        </div>
      </div>

      {/* MATRIX MODAL RENDERER */}
      {isMatrixOpen && teamContext && (
        <MatchLineupMatrixModal 
          team={teamContext} 
          focusedEventId={safeEventId || undefined} 
          isReadOnly={!canManageLineup}
          onClose={() => setIsMatrixOpen(false)} 
        />
      )}

      {/* RANGLISTEN MODAL RENDERER */}
      {isRankingOpen && (
        <RankingOverviewModal
          initialCategory={teamRankingCategory}
          initialPeriod={eventRankingPeriod}
          onClose={() => setIsRankingOpen(false)}
        />
      )}
    </>
  );
};
// --- END OF FILE ---
