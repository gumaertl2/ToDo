// [2026-12-19] [17:25] - FEATURE: Neuen Tab 'Turnier' (Schweizer System) unter 'Verein & Rechte' für Mitglieder-Verwalter ('canManageMitglieder') integriert.
// [2026-12-10] [16:48] - UX-CLEANUP: Aktive Halbserien-Anzeige ('RL: ...') einmalig und platzsparend links neben/unter der Überschrift 'Verein & Rechte' platziert; 'Rangliste'-Button rechts wieder kompakt gehalten, damit keine Nachbar-Buttons verdrängt werden.
// [2026-12-10] [16:31] - UX-IMPROVEMENT: Aktuell aktive Halbserie (z. B. 'Vorrunde 26/27' bzw. mobil 'VR 26/27') direkt im gelben 'Rangliste'-Button oben rechts sichtbar gemacht (gilt für 'Mitglieder' und 'Teams & Gruppen').
// [2026-12-09] [16:41] - UX-IMPROVEMENT: Button 'Rangliste' aus der unteren Tabellen-Filterleiste nach oben rechts in den Haupt-Header von 'Verein & Rechte' verschoben (sichtbar in 'Mitglieder' und 'Teams & Gruppen').
// [2026-12-01] - UX-MOBILE: Kopfbereich (Titel + Aktions-Buttons in einer Zeile) und Tab-Reiter (Kurzlabels auf Smartphones) für maximale Übersichtlichkeit auf dem Handy optimiert.
// [2026-12-01] - UX-IMPROVEMENT: Deep-Link Support für Tab-Navigation via location.state?.tab (z. B. direkter Sprung aus dem Dashboard in "Ehrungen & Jubiläen") ergänzt.
// [2026-10-26] - UX-UPDATE: Standard-Tab beim Öffnen auf "mitglieder" gesetzt (damit Telefonnummern/Kontaktdaten auch für Admins sofort sichtbar sind) und Tab-Bezeichnung von "Mitglieder & Helfer" auf "Mitglieder" verkürzt.
// [2026-07-23] - UX-CLEANUP: Domain-Language angepasst ("App-Nutzer" -> "Vorstand", "Gast" -> "Mitglied").
// [2026-07-23] - BUGFIX: Ungenutzte Variablen (Trash2, handleSafeDeleteHelper) nach DSGVO-Cleanup entfernt (TS6133 Fix).
// [2026-05-25] - BUGFIX: 'parentItemContext' an ItemFormModal durchgereicht. Klicks auf Unterpunkte im Tab "Rollen & Ämter" zeigen nun im Modal wieder korrekt den Link zum übergeordneten Oberpunkt (Agenda-Container) an.
// [2026-05-15] - FEATURE: Deep-Link Support (Auto-Tab-Switch bei fokussiertem Mitglied)
// [2026-05-15] - BUGFIX: fetchTeams im Lade-Zyklus ergänzt, damit Teams beim Start geladen werden
// [2026-05-15] - FEATURE: Option B - Teams Tab hinzugefügt (Gruppen-Verwaltung inkl. RBAC)
// 2026-04-18 20:30 - FIX: TypeScript Build Error (TS2339) behoben (Fallback-Objekt um 'id' erweitert)
// 2026-04-24 17:30 - FEATURE: Amtsübergabe-Assistent (UserSuccessionModal) integriert
// 2026-05-11 18:40 - LOGIK-FIX: Erstellen von Rollen hängt nun am Recht 'App Nutzer verwalten' statt 'Rollen sehen'.
// 2026-05-13 21:25 - BUGFIX: Import-Pfad für EhrungenTab korrigiert.
// 2026-05-13 22:10 - UX-CLEANUP: Toolbar zentralisiert. Doppelte Buttons entfernt & Matrix-Button restauriert.
// src/features/Users/UsersView.tsx
import React, { useEffect, useState, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useClubStore } from '../../store/useClubStore';
// CHIRURGISCHER EINGRIFF: Trash2 entfernt
import { UserPlus, Tag, Upload, Lock, Users, Award } from 'lucide-react';

import { HelperFormModal } from './HelperFormModal';
import { UserFormModal } from './UserFormModal';
import { GroupFormModal } from './GroupFormModal';
import { ItemFormModal } from '../Shared/ItemFormModal';
import { CsvImportModal } from './CsvImportModal';
import { RoleMatrixModal } from './RoleMatrixModal';
import { UserSuccessionModal } from './UserSuccessionModal'; 
import { TeamFormModal } from './TeamFormModal'; 
import { RankingOverviewModal } from './components/RankingOverviewModal'; 
import { formatActivePeriodsSummary, getClubActivePeriods } from './utils/rankingUtils';

import { AppUserTab } from './tabs/AppUserTab';
import { SpielerTab } from './tabs/SpielerTab';
import { MitgliederTab } from './tabs/MitgliederTab';
import { RollenTab } from './tabs/RollenTab';
import { EhrungenTab } from './tabs/EhrungenTab';
import { TeamsTab } from './tabs/TeamsTab';
import { TournamentView } from '../Tournament/components/TournamentView';

import type { Helper, User, Group, AgendaItem, Team } from '../../core/types/models'; 

export const UsersView: React.FC = () => {
  const location = useLocation();
  const { 
    user, helpers, roleProfiles, groups, fetchUsersAndHelpers, fetchTemplatesAndRoutines, fetchEvents, fetchTasks, fetchTeams,
    saveAgendaItem, isUsersLoading,
    focusedHelperId, 
    allAgendaItems 
  } = useClubStore(); // CHIRURGISCHER EINGRIFF: deleteHelper entfernt

  const activePeriods = useMemo(() => getClubActivePeriods(helpers), [helpers]);
  const activePeriodLabel = useMemo(() => formatActivePeriodsSummary(activePeriods, false), [activePeriods]);
  
  const requestedTab = (location.state as { tab?: 'appusers' | 'spieler' | 'mitglieder' | 'teams' | 'rollen' | 'ehrungen' | 'turnier'; targetYear?: number } | null)?.tab;
  const requestedTargetYear = (location.state as { targetYear?: number } | null)?.targetYear;

  const [activeTab, setActiveTab] = useState<'appusers' | 'spieler' | 'mitglieder' | 'teams' | 'rollen' | 'ehrungen' | 'turnier'>(requestedTab || 'mitglieder');
  
  const [isHelperModalOpen, setIsHelperModalOpen] = useState(false);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [editingHelper, setEditingHelper] = useState<Helper | undefined>(undefined);
  
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isArcadeUserModal, setIsArcadeUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | undefined>(undefined);
  const [successionUser, setSuccessionUser] = useState<User | null>(null);
  
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | undefined>(undefined);

  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | undefined>(undefined);
  
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<AgendaItem | null>(null);

  const [isMatrixModalOpen, setIsMatrixModalOpen] = useState(false);
  const [isRankingModalOpen, setIsRankingModalOpen] = useState(false);
  
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const currentProfile = useMemo(() => {
    return roleProfiles.find(p => p.id === user?.roleProfileId) || 
           // CHIRURGISCHER EINGRIFF: 'Gast' zu 'Mitglied' geändert
           roleProfiles.find(p => p.name === 'Mitglied') || 
           { id: '', permissions: {} as any };
  }, [user, roleProfiles]);
  
  const perms = currentProfile.permissions || {};
  const isSysAdmin = currentProfile.id === 'pro-admin';
  const canManageAppUsers = perms.viewAppUsers !== undefined ? perms.viewAppUsers : isSysAdmin;
  const canViewRoles = perms.viewRoles !== undefined ? perms.viewRoles : isSysAdmin;
  const canManageMitglieder = !!perms.manageMitglieder;

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab, location.key]);

  useEffect(() => {
    if (focusedHelperId) {
      setActiveTab('mitglieder');
    }
  }, [focusedHelperId]);

  useEffect(() => {
    fetchUsersAndHelpers();
    fetchTemplatesAndRoutines();
    fetchEvents();
    fetchTasks();
    fetchTeams(); 
  }, [fetchUsersAndHelpers, fetchTemplatesAndRoutines, fetchEvents, fetchTasks, fetchTeams]);

  const openHelperEditor = (h?: Helper) => { setEditingHelper(h); setIsHelperModalOpen(true); };
  const openUserEditor = (u?: User) => { setEditingUser(u); setIsArcadeUserModal(false); setIsUserModalOpen(true); };
  const openPlayerEditor = (u?: User) => { setEditingUser(u); setIsArcadeUserModal(true); setIsUserModalOpen(true); };
  const openGroupEditor = (g?: Group) => { setEditingGroup(g); setIsGroupModalOpen(true); };
  const openTaskEditor = (t: AgendaItem) => { setEditingTask(t); setIsTaskModalOpen(true); };
  const openTeamEditor = (t?: Team) => { setEditingTeam(t); setIsTeamModalOpen(true); };

  // CHIRURGISCHER EINGRIFF: handleSafeDeleteHelper restlos entfernt

  const toggleGroupExpanded = (id: string) => {
    const next = new Set(expandedGroups);
    if (next.has(id)) next.delete(id); else next.add(id);
    setExpandedGroups(next);
  };

  const toggleAllGroups = () => {
    if (expandedGroups.size === groups.length && groups.length > 0) {
      setExpandedGroups(new Set());
    } else {
      setExpandedGroups(new Set(groups.map(g => g.id)));
    }
  };

  const availableTabs = [
    { id: 'mitglieder', label: 'Mitglieder', shortLabel: 'Mitglieder', show: true }, 
    { id: 'teams', label: 'Teams & Gruppen', shortLabel: 'Teams', show: true }, 
    { id: 'ehrungen', label: 'Ehrungen & Jubiläen', shortLabel: 'Ehrungen', show: !!perms.viewEhrungen || !!(user?.permissions as any)?.viewEhrungen },
    { id: 'turnier', label: 'Turnier', shortLabel: 'Turnier', show: canManageMitglieder },
    // CHIRURGISCHER EINGRIFF: 'App-Nutzer' zu 'Vorstand' geändert
    { id: 'appusers', label: 'Vorstand', shortLabel: 'Vorstand', show: canManageAppUsers }, 
    { id: 'spieler', label: 'Spieler', shortLabel: 'Spieler', show: canManageAppUsers },
    { id: 'rollen', label: 'Rollen & Ämter', shortLabel: 'Rollen', show: canViewRoles },  
  ].filter(tab => tab.show);

  useEffect(() => {
    if (roleProfiles.length > 0 && !availableTabs.find(t => t.id === activeTab) && availableTabs.length > 0) {
      setActiveTab(availableTabs[0].id as any);
    }
  }, [availableTabs, activeTab, roleProfiles.length]);

  const editingParentTask = editingTask?.parentItemId ? allAgendaItems.find(t => t.id === editingTask.parentItemId) : undefined;

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-start sm:items-center justify-between gap-2 mb-2 sm:mb-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5 min-w-0">
          {/* CHIRURGISCHER EINGRIFF: Überschrift angepasst */}
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">Verein & Rechte</h1>
          {(activeTab === 'mitglieder' || activeTab === 'teams') && activePeriodLabel && (
            <button
              type="button"
              onClick={() => setIsRankingModalOpen(true)}
              title="Aktuell aktive Rangliste für alle Sortierungen (klicken zum Ansehen/Umschalten)"
              className="self-start sm:self-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 hover:bg-amber-100 transition-colors max-w-full truncate"
            >
              <span className="truncate">RL: {activePeriodLabel}</span>
            </button>
          )}
        </div>
        
        <div className="flex items-center gap-1.5 sm:gap-3 justify-end shrink-0">
          {(activeTab === 'mitglieder' || activeTab === 'teams') && (
            <button
              type="button"
              onClick={() => setIsRankingModalOpen(true)}
              title="Vereins-Rangliste ansehen, aktivieren oder aus click-TT importieren"
              className="flex items-center px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-amber-50 text-amber-800 font-bold border border-amber-200 rounded-lg shadow-sm hover:bg-amber-100 transition whitespace-nowrap"
            >
              <Award className="w-4 h-4 mr-1 sm:mr-1.5 text-amber-600 shrink-0" />
              <span>Rangliste</span>
            </button>
          )}

          {activeTab === 'mitglieder' && canManageMitglieder && (
            <>
              <button onClick={() => setIsCsvModalOpen(true)} title="CSV Import" className="flex items-center px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-white text-gray-700 font-bold border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 transition whitespace-nowrap">
                <Upload className="w-4 h-4 sm:mr-2 text-blue-600" />
                <span className="hidden sm:inline">CSV Import</span>
              </button>
              <button onClick={() => openHelperEditor()} className="flex items-center px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-blue-600 text-white font-bold rounded-lg shadow hover:bg-blue-700 transition whitespace-nowrap">
                <UserPlus className="w-4 h-4 mr-1.5 sm:mr-2" />
                <span className="sm:hidden">Neu</span>
                <span className="hidden sm:inline">Mitglied anlegen</span>
              </button>
            </>
          )}

          {activeTab === 'teams' && canManageMitglieder && (
            <button onClick={() => openTeamEditor()} className="flex items-center px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-blue-600 text-white font-bold rounded-lg shadow hover:bg-blue-700 transition whitespace-nowrap">
              <Users className="w-4 h-4 mr-1.5 sm:mr-2" />
              <span className="sm:hidden">Neu</span>
              <span className="hidden sm:inline">Team anlegen</span>
            </button>
          )}

          {activeTab === 'appusers' && canManageAppUsers && (
            <>
              <button onClick={() => setIsMatrixModalOpen(true)} title="Rechte-Matrix öffnen" className="flex items-center px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-white text-gray-700 font-bold border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 transition whitespace-nowrap">
                <Lock className="w-4 h-4 sm:mr-2 text-blue-600" />
                <span className="hidden sm:inline">Rechte-Matrix öffnen</span>
              </button>
              <button onClick={() => openUserEditor()} className="flex items-center px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-blue-600 text-white font-bold rounded-lg shadow hover:bg-blue-700 transition whitespace-nowrap">
                {/* CHIRURGISCHER EINGRIFF: Button Text angepasst */}
                <UserPlus className="w-4 h-4 mr-1.5 sm:mr-2" />
                <span className="sm:hidden">Neu</span>
                <span className="hidden sm:inline">Vorstand anlegen</span>
              </button>
            </>
          )}

          {activeTab === 'spieler' && canManageAppUsers && (
            <button onClick={() => openPlayerEditor()} className="flex items-center px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-emerald-600 text-white font-bold rounded-lg shadow hover:bg-emerald-700 transition whitespace-nowrap">
              <UserPlus className="w-4 h-4 mr-1.5 sm:mr-2" />
              <span className="sm:hidden">Neu</span>
              <span className="hidden sm:inline">Spieler anlegen</span>
            </button>
          )}

          {activeTab === 'rollen' && canViewRoles && (
            <>
              <button onClick={toggleAllGroups} className="flex items-center justify-center w-8 h-8 bg-white text-gray-700 border border-gray-300 font-mono font-bold text-sm rounded-lg hover:bg-gray-50 shadow-sm transition-colors" title="Alle Daueraufgaben ein-/ausblenden">+/-</button>
              {canManageAppUsers && (
                <button onClick={() => openGroupEditor()} className="flex items-center px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-blue-600 text-white font-bold rounded-lg shadow hover:bg-blue-700 transition whitespace-nowrap">
                  <Tag className="w-4 h-4 mr-1.5 sm:mr-2" />
                  <span className="sm:hidden">Neu</span>
                  <span className="hidden sm:inline">Rolle anlegen</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex border-b border-gray-200 mb-2 sm:mb-3 overflow-x-auto text-xs sm:text-sm">
        {availableTabs.map(tab => (
          <button 
            key={tab.id} 
            onClick={() => setActiveTab(tab.id as any)} 
            className={`py-2 px-2.5 sm:px-4 font-semibold sm:font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <span className="sm:hidden">{tab.shortLabel}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className={`bg-white rounded-xl shadow-sm border border-gray-200 flex-1 overflow-hidden flex flex-col ${activeTab === 'ehrungen' ? 'bg-transparent border-none shadow-none' : ''}`}>
        {isUsersLoading ? (
          <div className="p-8 text-center text-gray-500 animate-pulse font-bold">Lade Daten...</div>
        ) : (
          <div className="divide-y divide-gray-200 flex-1 overflow-y-auto">
            {activeTab === 'appusers' && (
              <AppUserTab 
                openUserEditor={openUserEditor} 
                openMatrixEditor={() => setIsMatrixModalOpen(true)} 
                openSuccessionEditor={(u: User) => setSuccessionUser(u)} 
                isAdmin={canManageAppUsers} 
              />
            )}
            {activeTab === 'spieler' && <SpielerTab openPlayerEditor={openPlayerEditor} />}
            {activeTab === 'mitglieder' && <MitgliederTab openHelperEditor={openHelperEditor} canManageMitglieder={canManageMitglieder} />}
            {activeTab === 'teams' && <TeamsTab openTeamEditor={openTeamEditor} canManageMitglieder={canManageMitglieder} />}
            {activeTab === 'rollen' && <RollenTab isAdmin={canManageAppUsers} expandedGroups={expandedGroups} toggleGroupExpanded={toggleGroupExpanded} openGroupEditor={openGroupEditor} openTaskEditor={openTaskEditor} />}
            {activeTab === 'ehrungen' && <EhrungenTab initialYear={requestedTargetYear} />}
            {activeTab === 'turnier' && <TournamentView />}
          </div>
        )}
      </div>

      {isHelperModalOpen && <HelperFormModal onClose={() => setIsHelperModalOpen(false)} existingHelper={editingHelper} />}
      {isUserModalOpen && <UserFormModal onClose={() => setIsUserModalOpen(false)} existingUser={editingUser} arcadeOnlyMode={isArcadeUserModal} />}
      {isGroupModalOpen && <GroupFormModal onClose={() => setIsGroupModalOpen(false)} existingGroup={editingGroup} />}
      {isTeamModalOpen && <TeamFormModal onClose={() => setIsTeamModalOpen(false)} existingTeam={editingTeam} />}
      
      {isTaskModalOpen && editingTask && (
        <ItemFormModal 
          isOpen={isTaskModalOpen} 
          existingItem={editingTask} 
          parentItemContext={editingParentTask}
          onNavigateToParent={() => {}} 
          onClose={() => setIsTaskModalOpen(false)} 
          onSave={async (data) => { await saveAgendaItem(data); fetchTasks(); setIsTaskModalOpen(false); }} 
        />
      )}
      
      {isCsvModalOpen && <CsvImportModal onClose={() => setIsCsvModalOpen(false)} />}
      {isMatrixModalOpen && <RoleMatrixModal onClose={() => setIsMatrixModalOpen(false)} />}
      {isRankingModalOpen && <RankingOverviewModal canManage={canManageMitglieder} onClose={() => setIsRankingModalOpen(false)} />}
      {successionUser && <UserSuccessionModal sourceUser={successionUser} onClose={() => setSuccessionUser(null)} />}
    </div>
  );
};
// --- END OF FILE ---