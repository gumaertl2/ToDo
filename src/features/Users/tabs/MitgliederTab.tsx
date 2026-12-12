// [2026-12-12] [10:21] - UX-FEATURE: Direktes WhatsApp-Symbol (grün) neben dem blauen Telefon-Symbol in den Rufnummern-Spalten ('Telefon' & 'Tel. Eltern') ergänzt.
// [2026-12-10] [16:59] - UX-COMPACT: Status-Spalte auf 'S' mit Kurzbadges 'A'/'P'/'J' verdichtet, kompakte Spaltenbreiten ('w-px') für enge Abstände zwischen Rang/Alias/Geburt/Eintritt gesetzt, 'Akten' auf ein festes 3-Spalten-Raster (Kreise/Symbole exakt untereinander) umgestellt und Bearbeitungsspalte direkt linksbündig an 'Akten' gerückt.
// [2026-12-10] [16:50] - UX-IMPROVEMENT: Bei aktiver Ranglisten-Sortierung steht der Rangplatz direkt vor dem Namen (sofort auf dem Smartphone sichtbar, hintere 'Rang'-Spalte dann ohne Dopplung ausgeblendet); Admin-Indikatoren (App-Login, DSGVO-Papier, Jugendschutz) in eigene Spalte 'Akten' vor den Bearbeiten-Stift verschoben und 'NAME'-Kopf wieder kompakt gehalten.
// [2026-12-10] [16:31] - UX-IMPROVEMENT: Im Tabellenkopf-Badge bei aktiver Ranglisten-Sortierung wird die aktuell gültige Halbserie kompakt mit angezeigt (z. B. 'Rangliste · VR 26/27').
// [2026-12-09] [16:41] - UX-CLEANUP: Doppelten 'Rangliste'-Button aus der unteren Tabellen-Filterleiste entfernt (sitzt nun zentral oben rechts im Kopfbereich von 'UsersView.tsx').
// [2026-12-09] [15:51] - REFACTOR & BUGFIX: Rang-Anzeige, Jugend-Filter und Ranglisten-Sortierung prüfen strikt gegen die vereinsweit aktive Rangliste ('getClubActivePeriods'), sodass zur Rückrunde abgemeldete Spieler keinen Alt-Rang mehr behalten.
// [2026-12-09] [11:47] - SEC-FEATURE: Mannschaftsführer ('captainHelperIds') erhalten in der Mitglieder-Übersicht ebenfalls Spielbetriebs-Sicht auf Jugendspieler ('hasJugendAccess').
// [2026-12-09] [11:23] - FEATURE: Rang-Spalte und Jugend-Rangfilter nutzen über 'getHelperRank' automatisch die jeweils neueste befüllte Halbserien-Rangliste.
// [2026-12-01] - UX-MOBILE: Schlanke 1-Zeilen-Suchleiste mit ausklappbarem Filter-/Werkzeugbereich auf Smartphones; Überlauf beim Export-Button und Zeilenumbruch bei "Eltern-Info" behoben.
// [2026-12-01] - UX-FIX: Bei Deep-Link via focusedHelperId (z. B. aus dem Geburtstags-Widget im Dashboard) wird ein ausgeblendeter Mitgliedsstatus (z. B. PASSIV) automatisch eingeblendet und currentProfile.permissions.viewEhrungen berücksichtigt.
// [2026-11-25] - UX-IMPROVEMENT: Klick-Zyklen für NAME (Vorname A-Z -> Nachname A-Z -> Rangliste) und GEBURT (01.01.-31.12. -> Ältester zuerst -> Aktuell/Anstehend) auf jeweils 3 direkte Schritte vereinfacht.
// [2026-11-25] - UX-IMPROVEMENT: Doppelten "Nach Rangliste"-Button aus der Toolbar entfernt; Ranglisten-Sortierung direkt in den NAME-Spaltenkopf integriert (Vorname -> Nachname -> Rangliste) inkl. localStorage-Persistenz.
// [2026-11-25] - FEATURE: Spalte "Rang" (sortierbar nach Erwachsene -> Jugend -> ohne Rang) sowie Button "Rangliste" (inkl. Copy-Paste-Import) integriert.
// [2026-10-08] - BUGFIX: Vite/Oxc Parse-Error behoben. Verschachtelte Template-Strings in der handlePrintKorrektur Funktion in saubere String-Konkatenationen aufgelöst.
// [2026-10-08] - UX-FEATURE: Google-Maps Icon (📍) direkt in die Namens-Zelle der Mitglieder-Tabelle eingebaut für blitzschnelle Navigation.
// [2026-07-28] - TS-FIX: 'title'-Attribut bei Lucide-Icons (FileSignature, ShieldAlert) auf umhüllenden span-Tag verschoben (TS2322).
// [2026-07-28] - UX-FEATURE: Aktenlage-Icons (DSGVO Papier & Jugendarbeit) in der Tabelle visualisiert und in den CSV-Export/Druck integriert.
// [2026-07-27] - UX-FEATURE: Persistente Filter-Speicherung (localStorage) für die Mitgliederansicht integriert (Status, Teams, Eltern-Info).
// [2026-07-27] - SEC-FEATURE: Frontend-Türsteher für das neue Recht 'viewJugend' implementiert.
// [2026-07-26] - SEC-FIX: Harte RBAC-Filterung für passive Mitglieder im Frontend eingebaut. Normale Mitglieder ohne 'manageMitglieder' oder 'viewEhrungen' können passive Mitglieder nicht mehr sehen, selbst wenn der UI-Filter aktiv ist.
// [2026-05-15] - FEATURE: Deep-Link Auto-Scroll (Springt zu fokussiertem Mitglied & Highlight)
// [2026-05-15] - FEATURE: Option B - Bulk-Editor für Team-Zuweisung (Checkboxen ganz links neben dem Namen) integriert
// 2026-04-19 14:50 - FIX: ReferenceError (X-Icon) & RBAC-Sichtbarkeit für Geburt/Eintritt
// 2026-04-20 16:00 - FEATURE: Standard-Sortierung nach anstehenden Geburtstagen (Jahreswechsel-Logik)
// 2026-04-20 16:15 - FEATURE: Toleranz für vergangene Geburtstage (letzte 14 Tage) hinzugefügt
// 2026-04-23 15:30 - FEATURE: Feld telefonEltern integriert & "no-print" für Geburtsdaten-Hinweis
// 2026-04-23 16:00 - UX-FIX: Tel. Eltern nach rechts verschoben und ausblendbar gemacht (inkl. Druck/Export)
// 2026-04-25 11:00 - UX-FIX: Tel. Eltern Toggle-Button für ALLE Nutzer sichtbar gemacht (unabhängig von canManageMitglieder)
// 2026-04-25 11:30 - UX-FIX: Platzoptimierung für mobile Geräte (enges Padding, w-px für Name) & Click-to-Call Buttons (Phone)
// 2026-04-25 12:00 - UX-FIX: Click-to-Call Icon VOR die Nummer gesetzt & Standard-Sortierung universell auf Vorname (A-Z) geändert
// 2026-04-25 12:30 - UX-FIX: Dynamische Sortier-Icons (ArrowUp/ArrowDown) zur besseren visuellen Rückmeldung implementiert
// 2026-04-30 18:45 - FEATURE: Feld emailEltern in Suche, UI, Export und Druckfunktion integriert
// 2026-05-11 15:30 - BUGFIX: CSV Export entkoppelt vom UI-Toggle (Eltern-Daten werden nun immer fix mit exportiert)
// 2026-05-14 14:30 - FEATURE: 3-Stufen App-Zugangs-Indikator (Grau/Gelb/Grün) basierend auf nativem Gast-Login integriert
// src/features/Users/tabs/MitgliederTab.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Cake, Edit2, Trash2, Filter, Search, X, Printer, FileDown, Eye, EyeOff, Phone, MessageCircle, Users, ShieldAlert, FileSignature, MapPin } from 'lucide-react';
import { useClubStore } from '../../../store/useClubStore';
import type { Helper } from '../../../core/types/models';
import { EditableCell } from '../components/EditableCell';
import { QuickAddHelperRow } from '../components/QuickAddHelperRow';
import { toWhatsappUrl } from '../../Shared/utils/textUtils';
import {
  compareHelpersByRank,
  getClubActivePeriods,
  getHelperRank,
  parseRankParts
} from '../utils/rankingUtils';

type SortDirection = 'asc' | 'desc' | 'md-asc' | 'md-desc' | 'ln-asc' | 'ln-desc' | 'cal-asc';

interface MitgliederTabProps {
  openHelperEditor: (h?: Helper) => void;
  canManageMitglieder: boolean;
}

export const MitgliederTab: React.FC<MitgliederTabProps> = ({ openHelperEditor, canManageMitglieder }) => {
  const { helpers, updateHelper, deleteHelper, addHelper, user, teams, focusedHelperId, setFocusedHelperId, roleProfiles } = useClubStore();
  
  const [sortConfig, setSortConfig] = useState<{ key: keyof Helper; direction: SortDirection }>(() => {
    try {
      const saved = localStorage.getItem('papatodo_mitglieder_sortConfig');
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignorieren
    }
    return { key: 'name', direction: 'asc' };
  });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('papatodo_mitglieder_sortConfig', JSON.stringify(sortConfig));
    } catch {
      // Ignorieren
    }
  }, [sortConfig]);
  
  const [statusFilter, setStatusFilter] = useState<Set<'AKTIV' | 'PASSIV' | 'JUGEND'>>(() => {
    const saved = localStorage.getItem('papatodo_mitglieder_statusFilter');
    if (saved) return new Set(JSON.parse(saved));
    return new Set(['AKTIV', 'PASSIV', 'JUGEND']);
  });
  
  const [selectedTeamFilter, setSelectedTeamFilter] = useState(() => localStorage.getItem('papatodo_mitglieder_selectedTeamFilter') || '');
  const [showParentInfo, setShowParentInfo] = useState(() => localStorage.getItem('papatodo_mitglieder_showParentInfo') === 'true');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  useEffect(() => { localStorage.setItem('papatodo_mitglieder_statusFilter', JSON.stringify(Array.from(statusFilter))); }, [statusFilter]);
  useEffect(() => { localStorage.setItem('papatodo_mitglieder_selectedTeamFilter', selectedTeamFilter); }, [selectedTeamFilter]);
  useEffect(() => { localStorage.setItem('papatodo_mitglieder_showParentInfo', String(showParentInfo)); }, [showParentInfo]);

  const currentMonth = new Date().getMonth() + 1;

  const currentProfile = useMemo(() => {
    return roleProfiles.find(p => p.id === user?.roleProfileId) || 
           roleProfiles.find(p => p.name === 'Mitglied') || 
           { permissions: {} as any };
  }, [user, roleProfiles]);
  
  const hasSensitiveAccess = canManageMitglieder || !!user?.permissions?.viewEhrungen || !!currentProfile.permissions.viewEhrungen;

  const isAnyTeamCaptain = useMemo(() => {
    const myEmail = user?.email?.toLowerCase();
    if (!myEmail) return false;
    const myHelper = helpers.find(h => h.email?.toLowerCase() === myEmail);
    if (!myHelper) return false;
    return teams.some(t => t.captainHelperIds?.includes(myHelper.id));
  }, [user, helpers, teams]);

  const hasJugendAccess = canManageMitglieder || isAnyTeamCaptain || !!user?.permissions?.viewJugend || !!currentProfile.permissions.viewJugend;

  useEffect(() => {
    if (focusedHelperId) {
      const targetHelper = helpers.find(h => h.id === focusedHelperId);
      if (targetHelper) {
        const targetStatus = (targetHelper.memberStatus || 'AKTIV') as 'AKTIV' | 'PASSIV' | 'JUGEND';
        setStatusFilter(prev => {
          if (prev.has(targetStatus)) return prev;
          const next = new Set(prev);
          next.add(targetStatus);
          return next;
        });
        setSearchTerm('');
      }

      setTimeout(() => {
        const rowElement = document.getElementById(`helper-row-${focusedHelperId}`);
        if (rowElement) {
          rowElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          rowElement.classList.add('bg-yellow-100', 'transition-all', 'duration-500');
          setTimeout(() => {
            rowElement.classList.remove('bg-yellow-100');
            setFocusedHelperId(null); 
          }, 2000);
        }
      }, 150);
    }
  }, [focusedHelperId, setFocusedHelperId, helpers]);

  const getDaysUntilBirthday = (geburtsdatum?: string): number => {
    if (!geburtsdatum) return 9999;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const parts = geburtsdatum.split('-');
    if (parts.length !== 3) return 9999;
    
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    
    let bdayThisYear = new Date(today.getFullYear(), month, day);
    let diffTime = bdayThisYear.getTime() - today.getTime();
    let diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < -14) {
      let bdayNextYear = new Date(today.getFullYear() + 1, month, day);
      diffTime = bdayNextYear.getTime() - today.getTime();
      diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }
    
    return diffDays;
  };

  const handleSort = (key: keyof Helper) => {
    setSortConfig(prev => {
      if (prev.key === key) {
        if (key === 'geburtsdatum') {
          if (prev.direction === 'cal-asc') return { key, direction: 'asc' };
          if (prev.direction === 'asc') return { key, direction: 'md-asc' };
          return { key, direction: 'cal-asc' };
        } else if (key === 'eintrittsdatum') {
          if (prev.direction === 'asc') return { key, direction: 'desc' };
          if (prev.direction === 'desc') return { key, direction: 'md-asc' };
          if (prev.direction === 'md-asc') return { key, direction: 'md-desc' };
          return { key, direction: 'asc' };
        } else if (key === 'name') {
          if (prev.direction === 'asc') return { key, direction: 'ln-asc' };
          return { key: 'rankAdult', direction: 'asc' };
        } else {
          return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
        }
      }
      if (key === 'name' && prev.key === 'rankAdult') {
        return { key: 'name', direction: 'asc' };
      }
      if (key === 'geburtsdatum') {
        return { key, direction: 'cal-asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  const activePeriods = useMemo(() => getClubActivePeriods(helpers), [helpers]);

  const filteredAndSortedHelpers = useMemo(() => {
    const myEmail = user?.email?.toLowerCase() || '';
    const myHelperId = helpers.find(h => h.email?.toLowerCase() === myEmail)?.id;

    const filtered = helpers.filter(h => {
      const isMyOwnRecord = myHelperId && h.id === myHelperId;

      if (!hasSensitiveAccess && h.memberStatus === 'PASSIV' && !isMyOwnRecord) return false;
      if (!hasJugendAccess && h.memberStatus === 'JUGEND' && !isMyOwnRecord) return false;

      const matchStatus = statusFilter.has(h.memberStatus || 'AKTIV');
      const matchesYouthRank = hasJugendAccess && statusFilter.has('JUGEND') && !!parseRankParts(getHelperRank(h, 'YOUTH', activePeriods.youthPeriod));
      if (!matchStatus && !matchesYouthRank && !isMyOwnRecord) return false;
      
      if (!searchTerm.trim()) return true;
      const lowerSearch = searchTerm.toLowerCase();
      return (
        (h.name || '').toLowerCase().includes(lowerSearch) ||
        (h.alias || '').toLowerCase().includes(lowerSearch) ||
        (h.email || '').toLowerCase().includes(lowerSearch) ||
        (h.emailEltern || '').toLowerCase().includes(lowerSearch) ||
        (h.telefon || '').includes(lowerSearch) ||
        (h.telefonEltern || '').includes(lowerSearch)
      );
    });

    const sortable = [...filtered];
    sortable.sort((a, b) => {
      if (selectedTeamFilter) {
        const aInTeam = a.teamIds?.includes(selectedTeamFilter) ? 1 : 0;
        const bInTeam = b.teamIds?.includes(selectedTeamFilter) ? 1 : 0;
        if (aInTeam !== bInTeam) {
          return bInTeam - aInTeam; 
        }
      }

      const valA = a[sortConfig.key] || '';
      const valB = b[sortConfig.key] || '';

      if (sortConfig.key === 'rankAdult') {
        const onlyYouthFilter = statusFilter.has('JUGEND') && !statusFilter.has('AKTIV');
        const cmp = compareHelpersByRank(a, b, onlyYouthFilter ? 'YOUTH' : 'COMBINED', activePeriods);
        return sortConfig.direction === 'asc' ? cmp : -cmp;
      }

      if (sortConfig.key === 'geburtsdatum' || sortConfig.key === 'eintrittsdatum') {
        if (!valA && valB) return 1;
        if (valA && !valB) return -1;
        if (!valA && !valB) return 0;
        if (sortConfig.direction === 'cal-asc') {
          const mdA = valA.toString().substring(5);
          const mdB = valB.toString().substring(5);
          if (mdA < mdB) return -1;
          if (mdA > mdB) return 1;
          return 0;
        }
        if (sortConfig.direction.startsWith('md-')) {
          if (sortConfig.key === 'geburtsdatum') {
            const daysA = getDaysUntilBirthday(valA.toString());
            const daysB = getDaysUntilBirthday(valB.toString());
            if (daysA !== daysB) {
              return sortConfig.direction === 'md-asc' ? daysA - daysB : daysB - daysA;
            }
            return 0;
          } else {
            const mdA = valA.toString().substring(5);
            const mdB = valB.toString().substring(5);
            if (mdA < mdB) return sortConfig.direction === 'md-asc' ? -1 : 1;
            if (mdA > mdB) return sortConfig.direction === 'md-asc' ? 1 : -1;
            return 0;
          }
        }
      }

      if (sortConfig.key === 'name' && sortConfig.direction.startsWith('ln-')) {
        const getLastName = (n: string) => {
          const parts = n.trim().split(' ');
          return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : n.trim().toLowerCase();
        };
        const lnA = getLastName(valA.toString());
        const lnB = getLastName(valB.toString());
        if (lnA < lnB) return sortConfig.direction === 'ln-asc' ? -1 : 1;
        if (lnA > lnB) return sortConfig.direction === 'ln-asc' ? 1 : -1;
        const fnA = valA.toString().toLowerCase();
        const fnB = valB.toString().toLowerCase();
        if (fnA < fnB) return sortConfig.direction === 'ln-asc' ? -1 : 1;
        if (fnA > fnB) return sortConfig.direction === 'ln-asc' ? 1 : -1;
        return 0;
      }

      const aVal = valA.toString().toLowerCase();
      const bVal = valB.toString().toLowerCase();
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return sortable;
  }, [helpers, sortConfig, statusFilter, searchTerm, selectedTeamFilter, hasSensitiveAccess, hasJugendAccess, user, activePeriods]);

  const handleInlineUpdateHelper = async (h: Helper, field: keyof Helper, newValue: string) => {
    let safeVal = newValue.trim();
    if (field === 'name' && !safeVal) return;
    if (field === 'name' && safeVal.includes(',')) {
      const parts = safeVal.split(',');
      if (parts.length === 2) safeVal = `${parts[1].trim()} ${parts[0].trim()}`;
    }
    if (field === 'alias') {
      if (!safeVal) { alert('Der Alias darf nicht leer sein!'); return; }
      if (helpers.some(x => x.id !== h.id && (x.alias || '').toLowerCase() === safeVal.toLowerCase())) {
        alert(`Der Alias "${safeVal}" wird bereits verwendet!`); return;
      }
    }
    if (h[field] === safeVal) return;
    const updatedData = { ...h, [field]: safeVal || undefined };
    
    if ((field === 'telefon' || field === 'telefonEltern') && safeVal) {
      let f = safeVal.replace(/[^0-9+]/g, '');
      if (f.startsWith('00')) f = '+' + f.substring(2);
      else if (f.startsWith('0') && !f.startsWith('00')) f = '+49' + f.substring(1);
      (updatedData as any)[field] = f;
    }
    
    if (!safeVal && ['bezug', 'email', 'emailEltern', 'telefon', 'telefonEltern', 'geburtsdatum', 'eintrittsdatum'].includes(field as string)) {
      (updatedData as any)[field] = '';
    }
    updatedData.lastActivityAt = Date.now();
    await updateHelper(updatedData);
  };

  const handleToggleTeamMembership = async (h: Helper) => {
    if (!selectedTeamFilter) return;
    const currentTeamIds = h.teamIds || [];
    let newTeamIds;
    if (currentTeamIds.includes(selectedTeamFilter)) {
      newTeamIds = currentTeamIds.filter(id => id !== selectedTeamFilter);
    } else {
      newTeamIds = [...currentTeamIds, selectedTeamFilter];
    }
    await updateHelper({ ...h, teamIds: newTeamIds, lastActivityAt: Date.now() });
  };

  const handleQuickAddHelper = async (data: Partial<Helper>) => {
    const now = Date.now();
    const oneYear = 365 * 24 * 60 * 60 * 1000;
    const rawHelper: any = { id: `helper-${now}`, schemaVersion: '1.0', lastActivityAt: now, retentionExpiresAt: now + oneYear, ...data };
    const safeHelper = Object.fromEntries(Object.entries(rawHelper).filter(([_, v]) => v !== undefined)) as unknown as Helper;
    
    if (selectedTeamFilter) {
      safeHelper.teamIds = [selectedTeamFilter];
    }
    
    await addHelper(safeHelper);
  };

  const handleSafeDeleteHelper = async (h: Helper) => {
    if (window.confirm(`Möchtest du das Mitglied "${h.name}" wirklich löschen?`)) {
      if (h.id) await deleteHelper(h.id);
    }
  };

  const handleExportCSV = () => {
    let csv = '\uFEFF' + "Name;Telefon;Email;Status;Alias;Tel. Eltern;Email Eltern";
    if (hasSensitiveAccess) csv += ";Geburt;Eintritt;DSGVO Papier;Erw. Führungszeugnis;Strasse;PLZ;Ort";
    csv += "\n";
    filteredAndSortedHelpers.forEach(h => {
       csv += `${h.name || ''};${h.telefon || ''};${h.email || ''};${h.memberStatus || 'AKTIV'};${h.alias || ''};${h.telefonEltern || ''};${h.emailEltern || ''}`;
       if (hasSensitiveAccess) {
         csv += `;${h.geburtsdatum || ''};${h.eintrittsdatum || ''};${h.hasWrittenDsgvoConsent ? 'Ja' : 'Nein'};${h.hasYouthWorkClearance ? 'Ja' : 'Nein'};${h.strasse || ''};${h.plz || ''};${h.ort || ''}`;
       }
       csv += "\n";
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Mitgliederliste_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintKorrektur = () => {
    // FIX: String-Konkatenation statt fehleranfälliger Template-Verschachtelungen
    let html = `<html><head><title>Korrekturliste</title><style>body{font-family:sans-serif;padding:20px;}h1{font-size:18px;border-bottom:1px solid #000;padding-bottom:10px;}table{width:100%;border-collapse:collapse;margin-top:20px;}th,td{border:1px solid #ccc;padding:8px;text-align:left;font-size:11px;}th{background:#f0f0f0;}.corr{width:25%;}@media print{@page{size:landscape;} .no-print{display:none;}}</style></head><body><h1>Korrekturliste Mitglieder (Stand: ${new Date().toLocaleDateString()})</h1><p>Bitte Daten prüfen und Korrekturen rechts eintragen. <span class="no-print">Geburtsdaten sind hier ausgeblendet.</span></p><table><thead><tr><th>Name</th><th>Telefon</th><th>Email</th><th>Status</th><th>Alias</th>`;
    
    if (showParentInfo) {
      html += `<th>Tel. Eltern</th><th>Email Eltern</th>`;
    }
    
    html += `<th class="corr">Korrekturen / Unterschrift</th></tr></thead><tbody>`;
    
    filteredAndSortedHelpers.forEach(h => {
      html += `<tr>`;
      html += `<td><strong>${h.name}</strong></td>`;
      html += `<td>${h.telefon || ''}</td>`;
      html += `<td>${h.email || ''}</td>`;
      html += `<td>${h.memberStatus || 'AKTIV'}</td>`;
      html += `<td>${h.alias || ''}</td>`;
      
      if (showParentInfo) {
        html += `<td>${h.telefonEltern || ''}</td>`;
        html += `<td>${h.emailEltern || ''}</td>`;
      }
      
      html += `<td></td></tr>`;
    });
    
    html += `</tbody></table><script>window.onload=function(){window.print();window.close();}</script></body></html>`;
    
    const w = window.open('', '_blank');
    if(w){ w.document.write(html); w.document.close(); }
  };

  const renderSortIcon = (key: keyof Helper) => {
    if (sortConfig.key !== key) {
      return <ArrowUpDown className="w-3 h-3 text-gray-300 opacity-50" />;
    }
    const isAsc = sortConfig.direction.endsWith('asc');
    return isAsc ? <ArrowUp className="w-3 h-3 text-blue-600" /> : <ArrowDown className="w-3 h-3 text-blue-600" />;
  };

  const renderAppAccessIndicator = (h: Helper) => {
    if (!canManageMitglieder) return null;

    if (!h.hasAppAccess) {
      return (
        <div 
          className="w-2.5 h-2.5 rounded-full bg-gray-200 border border-gray-300 shrink-0 cursor-help" 
          title="Kein App-Zugang"
        />
      );
    }

    const lastActive = h.lastAppLoginAt || 0;
    const daysSinceActive = (Date.now() - lastActive) / (1000 * 60 * 60 * 24);

    if (lastActive > 0 && daysSinceActive <= 30) {
      return (
        <div 
          className="w-2.5 h-2.5 rounded-full bg-green-500 shrink-0 shadow-sm cursor-help" 
          title={`App-Zugang aktiv (Zuletzt online: ${new Date(lastActive).toLocaleDateString()})`}
        />
      );
    }

    return (
      <div 
        className="w-2.5 h-2.5 rounded-full bg-yellow-400 shrink-0 shadow-sm cursor-help" 
        title={lastActive > 0 ? `Inaktiv (Zuletzt online: ${new Date(lastActive).toLocaleDateString()})` : "Hat App-Zugang, aber noch nie eingeloggt"}
      />
    );
  };

  // Hilfsfunktion: Map-URL generieren
  const getMapsUrl = (h: Helper) => {
    const fullAddress = [h.strasse, h.plz, h.ort].filter(Boolean).join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;
  };

  const expectedDefaultStatuses = 1 + (hasSensitiveAccess ? 1 : 0) + (hasJugendAccess ? 1 : 0);
  const activeVisibleStatuses =
    (statusFilter.has('AKTIV') ? 1 : 0) +
    (hasSensitiveAccess && statusFilter.has('PASSIV') ? 1 : 0) +
    (hasJugendAccess && statusFilter.has('JUGEND') ? 1 : 0);
  const hasActiveFilterHighlight = !!selectedTeamFilter || showParentInfo || activeVisibleStatuses !== expectedDefaultStatuses;
  const isSortedByRanking = sortConfig.key === 'rankAdult';
  const onlyYouthFilterActive = statusFilter.has('JUGEND') && !statusFilter.has('AKTIV');

  const renderHelperRankBadges = (h: Helper, compactPrefixFallback = false) => {
    const activeAdultRank = getHelperRank(h, 'ADULT', activePeriods.adultPeriod);
    const activeYouthRank = getHelperRank(h, 'YOUTH', activePeriods.youthPeriod);

    if (compactPrefixFallback && onlyYouthFilterActive) {
      return activeYouthRank ? (
        <span className="px-1.5 py-0.5 rounded text-[11px] bg-purple-50 text-purple-700 border border-purple-200 font-mono font-bold shrink-0">
          {activeYouthRank}
        </span>
      ) : (
        <span className="px-1.5 py-0.5 rounded text-[11px] font-mono text-gray-300 bg-gray-50 border border-gray-200 shrink-0">
          —
        </span>
      );
    }

    return (
      <div
        onClick={
          canManageMitglieder && !compactPrefixFallback
            ? () => openHelperEditor(h)
            : undefined
        }
        className={`flex items-center gap-1 shrink-0 ${canManageMitglieder && !compactPrefixFallback ? 'cursor-pointer' : ''}`}
        title={canManageMitglieder && !compactPrefixFallback ? 'Klicken zum Bearbeiten der Rangnummern' : undefined}
      >
        {activeAdultRank && (
          <span className="px-1.5 py-0.5 rounded text-[11px] bg-blue-50 text-blue-700 border border-blue-200 font-mono font-bold">
            {activeYouthRank ? `E ${activeAdultRank}` : activeAdultRank}
          </span>
        )}
        {activeYouthRank && (
          <span className="px-1.5 py-0.5 rounded text-[11px] bg-purple-50 text-purple-700 border border-purple-200 font-mono font-bold">
            J {activeYouthRank}
          </span>
        )}
        {!activeAdultRank && !activeYouthRank && (
          compactPrefixFallback ? (
            <span className="px-1.5 py-0.5 rounded text-[11px] font-mono text-gray-300 bg-gray-50 border border-gray-200">
              —
            </span>
          ) : (
            <span className="text-gray-300">—</span>
          )
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* KOMPAKTE MOBILE-/TABLET-LEISTE (< lg) */}
      <div className="lg:hidden m-2 bg-white p-2 rounded-xl border border-gray-200 shadow-xs shrink-0 space-y-2">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Mitglied suchen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 text-xs border border-gray-200 rounded-lg focus:border-blue-400 focus:ring-1 focus:ring-blue-100 outline-none transition-all"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMobileFilters(prev => !prev)}
            title="Filter & Werkzeuge ein-/ausblenden"
            className={`relative flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showMobileFilters
                ? 'bg-blue-600 text-white border-blue-700'
                : hasActiveFilterHighlight
                ? 'bg-blue-50 text-blue-700 border-blue-300'
                : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter</span>
            {hasActiveFilterHighlight && !showMobileFilters && (
              <span className="w-2 h-2 rounded-full bg-blue-600 ml-0.5" />
            )}
          </button>
        </div>

        {showMobileFilters && (
          <div className="pt-2 border-t border-gray-100 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['AKTIV', 'PASSIV', 'JUGEND'] as const).map(status => {
                if (status === 'PASSIV' && !hasSensitiveAccess) return null;
                if (status === 'JUGEND' && !hasJugendAccess) return null;

                const isActive = statusFilter.has(status);
                const activeClass = isActive
                  ? status === 'PASSIV'
                    ? 'bg-gray-200 text-gray-700 border-gray-300 shadow-xs'
                    : status === 'JUGEND'
                    ? 'bg-purple-100 text-purple-700 border-purple-200 shadow-xs'
                    : 'bg-green-100 text-green-700 border-green-200 shadow-xs'
                  : 'bg-white border-gray-200 text-gray-400 hover:bg-gray-50';
                return (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(prev => { const n = new Set(prev); if (n.has(status)) n.delete(status); else n.add(status); return n; })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors flex items-center whitespace-nowrap ${activeClass}`}
                  >
                    {status} {isActive && <span className="ml-1 text-[10px]">✓</span>}
                  </button>
                );
              })}

              {canManageMitglieder && teams.length > 0 && (
                <div className="relative flex items-center flex-1 min-w-[130px]">
                  <select
                    value={selectedTeamFilter}
                    onChange={(e) => setSelectedTeamFilter(e.target.value)}
                    className={`w-full text-xs border rounded-lg outline-none transition-all py-1 pl-2.5 pr-7 appearance-none shadow-xs cursor-pointer ${
                      selectedTeamFilter
                        ? 'bg-blue-50 border-blue-300 text-blue-800 font-bold'
                        : 'bg-white border-gray-200 text-gray-600'
                    }`}
                  >
                    <option value="">Alle Teams...</option>
                    {teams.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                  <Users className={`absolute right-2 w-3.5 h-3.5 pointer-events-none ${selectedTeamFilter ? 'text-blue-600' : 'text-gray-400'}`} />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-gray-100">
              <button
                onClick={() => setShowParentInfo(!showParentInfo)}
                className={`flex items-center px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors shadow-xs border whitespace-nowrap ${showParentInfo ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'}`}
                title="Eltern-Kontaktdaten ein-/ausblenden"
              >
                {showParentInfo ? <EyeOff className="w-3.5 h-3.5 mr-1.5" /> : <Eye className="w-3.5 h-3.5 mr-1.5" />}
                Eltern-Info
              </button>

              {canManageMitglieder && (
                <>
                  <button onClick={handlePrintKorrektur} className="flex items-center px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 hover:bg-slate-200 rounded-lg transition-colors shadow-xs whitespace-nowrap">
                    <Printer className="w-3.5 h-3.5 mr-1.5" />
                    Drucken
                  </button>
                  <button onClick={handleExportCSV} className="flex items-center px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 rounded-lg transition-colors shadow-xs whitespace-nowrap">
                    <FileDown className="w-3.5 h-3.5 mr-1.5" />
                    Export
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* DESKTOP-LEISTE (ab lg – strikt einzeilig) */}
      <div className="hidden lg:flex lg:flex-row lg:items-center justify-between gap-2 m-3 bg-white px-2.5 py-2 rounded-xl border border-gray-200 shadow-sm shrink-0">
        <div className="flex items-center gap-1.5 xl:gap-2 flex-1 min-w-0">
          <Filter className="w-4 h-4 text-gray-400 ml-0.5 shrink-0" />
          {(['AKTIV', 'PASSIV', 'JUGEND'] as const).map(status => {
            if (status === 'PASSIV' && !hasSensitiveAccess) return null;
            if (status === 'JUGEND' && !hasJugendAccess) return null;

            const isActive = statusFilter.has(status);
            let activeClass = isActive ? (status === 'PASSIV' ? 'bg-gray-200 text-gray-700 border-gray-300 shadow-sm' : status === 'JUGEND' ? 'bg-purple-100 text-purple-700 border-purple-200 shadow-sm' : 'bg-green-100 text-green-700 border-green-200 shadow-sm') : 'bg-white border-gray-200 text-gray-400 hover:bg-gray-50';
            return (
              <button key={status} onClick={() => setStatusFilter(prev => { const n = new Set(prev); if (n.has(status)) n.delete(status); else n.add(status); return n; })} className={`px-2.5 xl:px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center shadow-sm whitespace-nowrap shrink-0 ${activeClass}`}>
                {status} {isActive && <span className="ml-1 text-[10px]">✓</span>}
              </button>
            );
          })}

          {canManageMitglieder && teams.length > 0 && (
            <div className="relative flex items-center shrink-0">
              <select
                value={selectedTeamFilter}
                onChange={(e) => setSelectedTeamFilter(e.target.value)}
                className={`max-w-[135px] xl:max-w-[170px] text-xs border rounded-lg outline-none transition-all py-1.5 pl-2 pr-7 appearance-none shadow-sm cursor-pointer truncate ${
                  selectedTeamFilter 
                    ? 'bg-blue-50 border-blue-300 text-blue-800 font-bold' 
                    : 'bg-white border-gray-200 text-gray-600'
                }`}
              >
                <option value="">Alle Teams...</option>
                {teams.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <Users className={`absolute right-2 w-3.5 h-3.5 pointer-events-none ${selectedTeamFilter ? 'text-blue-600' : 'text-gray-400'}`} />
            </div>
          )}
          
          <div className="relative flex-1 min-w-[100px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Suchen..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 text-xs border border-gray-200 rounded-lg focus:border-blue-400 focus:ring-1 focus:ring-blue-100 outline-none transition-all"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
          <button 
            onClick={() => setShowParentInfo(!showParentInfo)} 
            className={`flex items-center px-2.5 xl:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors shadow-sm border whitespace-nowrap ${showParentInfo ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'}`}
            title="Eltern-Kontaktdaten ein-/ausblenden"
          >
            {showParentInfo ? <EyeOff className="w-3.5 h-3.5 mr-1 xl:mr-1.5" /> : <Eye className="w-3.5 h-3.5 mr-1 xl:mr-1.5" />}
            Eltern-Info
          </button>
          
          {canManageMitglieder && (
            <>
              <button onClick={handlePrintKorrektur} className="flex items-center px-2.5 xl:px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 hover:bg-slate-200 rounded-lg transition-colors shadow-sm whitespace-nowrap">
                <Printer className="w-3.5 h-3.5 mr-1 xl:mr-1.5" />
                Drucken
              </button>
              <button onClick={handleExportCSV} className="flex items-center px-2.5 xl:px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 rounded-lg transition-colors shadow-sm whitespace-nowrap">
                <FileDown className="w-3.5 h-3.5 mr-1 xl:mr-1.5" />
                Export
              </button>
            </>
          )}
        </div>

      </div>

      <div className="overflow-x-auto flex-1 custom-scrollbar">
        <table className="min-w-full divide-y divide-gray-200 pb-20">
          <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
            <tr>
              <th onClick={() => handleSort('name')} className="px-2 sm:px-3 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors w-px">
                <div className="flex items-center gap-1">
                  {selectedTeamFilter && canManageMitglieder && (
                    <span className="w-5 flex justify-center text-blue-600 mr-1" title="Team-Zuweisung"><Users className="w-4 h-4" /></span>
                  )}
                  Name 
                  {(sortConfig.key === 'name' || sortConfig.key === 'rankAdult') && (
                    <span className="text-[9px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded ml-1 whitespace-nowrap">
                      {sortConfig.key === 'rankAdult'
                        ? 'Rangliste'
                        : sortConfig.direction.startsWith('ln-')
                          ? 'Nachname'
                          : 'Vorname'}
                    </span>
                  )}
                  {sortConfig.key === 'rankAdult' ? renderSortIcon('rankAdult') : renderSortIcon('name')}
                </div>
              </th>
              <th onClick={() => handleSort('telefon')} className="px-2 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap w-px">
                <div className="flex items-center gap-1">Telefon {renderSortIcon('telefon')}</div>
              </th>
              <th onClick={() => handleSort('email')} className="px-2 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap w-px">
                <div className="flex items-center gap-1">E-Mail {renderSortIcon('email')}</div>
              </th>
              <th
                onClick={() => handleSort('memberStatus')}
                className="px-1.5 py-2 text-center text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap w-px"
                title="Status sortieren (A = Aktiv, P = Passiv, J = Jugend)"
              >
                <div className="inline-flex items-center justify-center gap-0.5">S {renderSortIcon('memberStatus')}</div>
              </th>
              {!isSortedByRanking && (
                <th onClick={() => handleSort('rankAdult')} className="px-2 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap w-px" title="Erst Erwachsene, dann Jugend">
                  <div className="flex items-center gap-1">Rang {renderSortIcon('rankAdult')}</div>
                </th>
              )}
              <th onClick={() => handleSort('alias')} className="px-2 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap w-px">
                <div className="flex items-center gap-1">Alias {renderSortIcon('alias')}</div>
              </th>
              
              {showParentInfo && (
                <>
                  <th onClick={() => handleSort('telefonEltern')} className="px-2 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap w-px">
                    <div className="flex items-center gap-1">Tel. Eltern {renderSortIcon('telefonEltern')}</div>
                  </th>
                  <th onClick={() => handleSort('emailEltern')} className="px-2 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap w-px">
                    <div className="flex items-center gap-1">E-Mail Eltern {renderSortIcon('emailEltern')}</div>
                  </th>
                </>
              )}

              {hasSensitiveAccess && (
                <th onClick={() => handleSort('geburtsdatum')} className="px-2 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap w-px">
                  <div className="flex items-center gap-1">
                    Geburt 
                    {sortConfig.key === 'geburtsdatum' && (
                      <span className="text-[9px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded ml-1">
                        {sortConfig.direction === 'cal-asc'
                          ? '01.01.–31.12.'
                          : sortConfig.direction.startsWith('md-')
                            ? 'Aktuell'
                            : 'Ältester'}
                      </span>
                    )}
                    {renderSortIcon('geburtsdatum')}
                  </div>
                </th>
              )}
              {hasSensitiveAccess && (
                <th onClick={() => handleSort('eintrittsdatum')} className="px-2 py-2 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap w-px">
                  <div className="flex items-center gap-1">
                    Eintritt 
                    {sortConfig.key === 'eintrittsdatum' && (
                      <span className="text-[9px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded ml-1">
                        {sortConfig.direction.startsWith('md-') ? 'Tag/Monat' : 'Dauer'}
                      </span>
                    )}
                    {renderSortIcon('eintrittsdatum')}
                  </div>
                </th>
              )}
              {canManageMitglieder && (
                <th
                  className="px-2 py-2 text-center text-xs font-bold text-gray-500 uppercase tracking-wider whitespace-nowrap w-px"
                  title="Spalte 1: App-Zugang (Grün/Gelb/Grau) · Spalte 2: Schriftliche DSGVO-Erklärung · Spalte 3: Jugendschutz"
                >
                  Akten
                </th>
              )}
              {canManageMitglieder && <th className="pl-1.5 pr-3 py-2 text-left"></th>}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAndSortedHelpers.map(h => {
              const isBirthdayMonth = h.geburtsdatum?.split('-')[1] === currentMonth.toString().padStart(2, '0');
              const isSelectedTeamMember = selectedTeamFilter && h.teamIds?.includes(selectedTeamFilter);
              const hasAddress = !!(h.strasse || h.plz || h.ort);
              
              return (
                <tr 
                  key={h.id} 
                  id={`helper-row-${h.id}`}
                  className={`transition-colors ${isSelectedTeamMember ? 'bg-blue-50/40 hover:bg-blue-50' : 'hover:bg-gray-50'}`}
                >
                  <td className="px-2 sm:px-3 py-1.5 whitespace-nowrap w-px">
                    <div className="flex items-center gap-2">
                      {selectedTeamFilter && canManageMitglieder && (
                        <input 
                          type="checkbox"
                          checked={isSelectedTeamMember || false}
                          onChange={() => handleToggleTeamMembership(h)}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer shrink-0"
                          title={`${h.name} zum Team hinzufügen/entfernen`}
                        />
                      )}

                      {isSortedByRanking && renderHelperRankBadges(h, true)}

                      <EditableCell value={h.name} onSave={val => handleInlineUpdateHelper(h, 'name', val)} disabled={!canManageMitglieder} placeholder="Vorname Nachname" />
                      
                      {/* NEU: Das Google Maps Icon (Direkt neben dem Namen) */}
                      {hasAddress && (
                        <a 
                          href={getMapsUrl(h)} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="ml-1 text-blue-500 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 p-1 rounded-full transition-colors flex shrink-0" 
                          title={`Route planen:\n${[h.strasse, h.plz, h.ort].filter(Boolean).join(', ')}`}
                        >
                          <MapPin className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </td>
                  
                  <td className="px-2 py-1.5 whitespace-nowrap w-px">
                    <div className="flex items-center gap-1.5">
                      {h.telefon && (() => {
                        const waUrl = toWhatsappUrl(h.telefon);
                        return (
                          <div className="flex items-center gap-1 shrink-0">
                            <a href={`tel:${h.telefon}`} className="text-blue-600 bg-blue-50 p-1.5 rounded-full hover:bg-blue-100 transition-colors shadow-sm" title="Anrufen">
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            {waUrl && (
                              <a href={waUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-600 bg-emerald-50 p-1.5 rounded-full hover:bg-emerald-100 transition-colors shadow-sm" title="WhatsApp schreiben">
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        );
                      })()}
                      <EditableCell value={h.telefon || ''} type="tel" onSave={val => handleInlineUpdateHelper(h, 'telefon', val)} disabled={!canManageMitglieder} className="font-mono text-gray-700" placeholder="--" />
                    </div>
                  </td>
                  
                  <td className="px-2 py-1.5 whitespace-nowrap w-px">
                    <EditableCell value={h.email || ''} type="email" onSave={val => handleInlineUpdateHelper(h, 'email', val)} disabled={!canManageMitglieder} placeholder="--" />
                  </td>
                  
                  <td className="px-1.5 py-1.5 whitespace-nowrap text-center text-xs font-bold text-gray-600 w-px">
                    {(() => {
                      const fullStatus = h.memberStatus || 'AKTIV';
                      const shortStatus = fullStatus === 'PASSIV' ? 'P' : fullStatus === 'JUGEND' ? 'J' : 'A';
                      const colorClass =
                        fullStatus === 'PASSIV'
                          ? 'bg-gray-100 text-gray-500'
                          : fullStatus === 'JUGEND'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-green-100 text-green-700';
                      return (
                        <span
                          onClick={() => { if (canManageMitglieder) openHelperEditor(h); }}
                          title={`Status: ${fullStatus}`}
                          className={`${canManageMitglieder ? 'cursor-pointer hover:opacity-80' : 'cursor-default'} inline-flex items-center justify-center w-6 h-5 rounded-full text-[11px] font-extrabold ${colorClass}`}
                        >
                          {shortStatus}
                        </span>
                      );
                    })()}
                  </td>

                  {!isSortedByRanking && (
                    <td className="px-2 py-1.5 whitespace-nowrap text-xs w-px">
                      {renderHelperRankBadges(h, false)}
                    </td>
                  )}
                  
                  <td className="px-2 py-1.5 whitespace-nowrap w-px">
                    <EditableCell value={h.alias} onSave={val => handleInlineUpdateHelper(h, 'alias', val)} disabled={!canManageMitglieder} placeholder="Pflichtfeld" className="font-bold text-blue-700" />
                  </td>
                  
                  {showParentInfo && (
                    <>
                      <td className="px-2 py-1.5 whitespace-nowrap w-px">
                        <div className="flex items-center gap-1.5">
                          {h.telefonEltern && (() => {
                            const waUrl = toWhatsappUrl(h.telefonEltern);
                            return (
                              <div className="flex items-center gap-1 shrink-0">
                                <a href={`tel:${h.telefonEltern}`} className="text-blue-600 bg-blue-50 p-1.5 rounded-full hover:bg-blue-100 transition-colors shadow-sm" title="Anrufen">
                                  <Phone className="w-3.5 h-3.5" />
                                </a>
                                {waUrl && (
                                  <a href={waUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-600 bg-emerald-50 p-1.5 rounded-full hover:bg-emerald-100 transition-colors shadow-sm" title="WhatsApp schreiben">
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            );
                          })()}
                          <EditableCell value={h.telefonEltern || ''} type="tel" onSave={val => handleInlineUpdateHelper(h, 'telefonEltern', val)} disabled={!canManageMitglieder} className="font-mono text-gray-700" placeholder="--" />
                        </div>
                      </td>
                      <td className="px-2 py-1.5 whitespace-nowrap w-px">
                        <EditableCell value={h.emailEltern || ''} type="email" onSave={val => handleInlineUpdateHelper(h, 'emailEltern', val)} disabled={!canManageMitglieder} placeholder="--" />
                      </td>
                    </>
                  )}

                  {hasSensitiveAccess && (
                    <td className={`px-2 py-1.5 whitespace-nowrap w-px ${isBirthdayMonth ? 'bg-yellow-50' : ''}`}>
                      <div className="flex flex-col">
                        <div className="flex items-center">
                          {isBirthdayMonth && <Cake className="w-4 h-4 text-orange-500 mr-1.5 animate-pulse" />}
                          <EditableCell value={h.geburtsdatum || ''} type="date" onSave={val => handleInlineUpdateHelper(h, 'geburtsdatum', val)} disabled={!canManageMitglieder} placeholder="--" className={isBirthdayMonth ? 'font-bold text-orange-700' : ''} />
                        </div>
                        {h.geburtsdatum && (
                          <div className="text-[10px] mt-0.5 ml-5">
                            {(() => {
                              const d = getDaysUntilBirthday(h.geburtsdatum);
                              if (d === 0) return <span className="text-pink-600 font-bold">Heute! 🎉</span>;
                              if (d === 1) return <span className="text-orange-600 font-medium">Morgen</span>;
                              if (d === -1) return <span className="text-purple-600 font-medium">Gestern</span>;
                              if (d < 0 && d >= -14) return <span className="text-purple-600 font-medium">vor {Math.abs(d)} Tagen</span>;
                              if (d > 1 && d <= 14) return <span className="text-blue-600 font-medium">in {d} Tagen</span>;
                              return null;
                            })()}
                          </div>
                        )}
                      </div>
                    </td>
                  )}
                  {hasSensitiveAccess && (
                    <td className="px-2 py-1.5 whitespace-nowrap w-px"><EditableCell value={h.eintrittsdatum || ''} type="date" onSave={val => handleInlineUpdateHelper(h, 'eintrittsdatum', val)} disabled={!canManageMitglieder} placeholder="--" /></td>
                  )}

                  {canManageMitglieder && (
                    <td className="px-2 py-1.5 whitespace-nowrap text-center w-px">
                      <div className="inline-grid grid-cols-3 items-center justify-items-center w-[54px]">
                        <span className="flex items-center justify-center w-4 h-4">
                          {renderAppAccessIndicator(h)}
                        </span>
                        <span className="flex items-center justify-center w-4 h-4">
                          {h.hasWrittenDsgvoConsent ? (
                            <span title="Schriftliche DSGVO-Erklärung liegt vor" className="flex items-center">
                              <FileSignature className="w-3.5 h-3.5 text-slate-400" />
                            </span>
                          ) : null}
                        </span>
                        <span className="flex items-center justify-center w-4 h-4">
                          {h.hasYouthWorkClearance ? (
                            <span title="Unbedenklichkeitsbescheinigung Jugendarbeit liegt vor" className="flex items-center">
                              <ShieldAlert className="w-3.5 h-3.5 text-blue-400" />
                            </span>
                          ) : null}
                        </span>
                      </div>
                    </td>
                  )}

                  {canManageMitglieder && (
                    <td className="pl-1.5 pr-3 py-1.5 whitespace-nowrap text-left">
                      <div className="flex items-center gap-1 justify-start">
                        <button onClick={() => openHelperEditor(h)} className="text-gray-400 hover:text-blue-600 p-1 rounded hover:bg-blue-50" title="Bearbeiten"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleSafeDeleteHelper(h)} className="text-red-400 hover:text-red-600 p-1 rounded hover:bg-red-50" title="Löschen"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
            
            {canManageMitglieder && (
              <QuickAddHelperRow
                onAdd={handleQuickAddHelper}
                existingAliases={helpers.map(h => h.alias)}
                hasSensitiveAccess={hasSensitiveAccess}
                showRankColumn={!isSortedByRanking}
                showParentInfo={showParentInfo}
              />
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
// --- END OF FILE ---