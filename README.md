// [2026-12-19] [18:45] - MASTER SYNC: Turnier-Modul um das Spielsystem 'Doppel-K.o.' (`doubleKoEngine.ts`, `DoubleKoView.tsx` inkl. Winner-/Loser-Bracket, Grand Final & Reset-Finale) erweitert.
// [2026-12-19] [18:38] - MASTER SYNC: Turnier-Modul um das Spielsystem 'Gruppenphase + K.o.-Endrunde' (`groupEngine.ts`, `GroupTournamentView.tsx` inkl. Haupt- & Trostrunde, Satzdifferenz & Spiel um Platz 3) erweitert.
// [2026-12-19] [17:28] - MASTER SYNC: Vereinfachtes Schweizer-System-Turniermodul (`src/features/Tournament/` mit `swissEngine.ts`, `useTournamentState.ts` Auto-Save in `localStorage`, `TournamentSetupView.tsx`, `TournamentMatrixView.tsx`, `TournamentView.tsx`) als Tab `Turnier` in `UsersView.tsx` (nur für `manageMitglieder`) dokumentiert.
// [2026-12-12] [12:59] - MASTER SYNC: Rückmelde-Statistik für Admins (`EventPollStatsPanel.tsx` in `EventPollWidget.tsx` mit Zählern nach Aktiv/Jugend/Passiv, Option-Gruppierung + „Noch gar nicht beteiligt“, Name/Rangliste-Sortierung & Direkt-Kontakt) dokumentiert.
// [2026-12-12] [10:22] - MASTER SYNC: Direkte Kontakt-Buttons (`📞` & WhatsApp) in `MitgliederTab.tsx` und `RankingViewTable.tsx` sowie Klick-Sprung auf Spielernamen in der Rangliste direkt in die markierte Mitglieder-Zeile (`RankingOverviewModal.tsx` / `toWhatsappUrl` in `textUtils.tsx`) dokumentiert.
// [2026-12-12] [10:12] - MASTER SYNC: Direkte Synchronisation von `⭐ Stamm`-Änderungen in `TeamsTab.tsx` auf alle offenen, unversiegelten Zukunftsspiele (`match_lineups` unter Schutz vergangener/gesperrter Spiele & `WEG`-Meldungen) dokumentiert.
// [2026-12-10] [16:22] - MASTER SYNC: Vollständige Trennung von Geschäftslogik und UI im Ranglisten-Modul (`useRankingPeriodsAndImport.ts`, `useRankingInlineEditor.ts` & `RankingViewToolbar.tsx` in `components/ranking/` ergänzt; `RankingOverviewModal.tsx` auf reine Modal-Hülle reduziert).
// [2026-12-10] [16:15] - MASTER SYNC: Komplett-Kaderpflege direkt in `TeamRoundTransitionModal.tsx` (Team-Zugänge per `+ Mitglied ins Team` & Team-Abgänge per `×` inkl. Undo-Vorschau ohne Umweg über den Mitglieder-Tab) sowie aktualisierte 3-Schritte-Anleitung in `RankingTransitionGuide.tsx` & `HelpView.tsx` dokumentiert.
// [2026-12-10] [15:40] - MASTER SYNC: Modularisierung von `RankingOverviewModal.tsx` in `components/ranking/` (`rankingDraftUtils.ts`, `RankingTransitionGuide.tsx`, `RankingImportTab.tsx`, `RankingViewTable.tsx`) inkl. optischer Mannschafts-Trennlinie zwischen den Mannschaften (`1.x` / `2.x` / `3.x` …) im Datei-Lexikon dokumentiert.
// [2026-12-10] [15:23] - MASTER SYNC: Manuelle 1-Klick-Verschiebepfeile innerhalb einer Mannschaft (`↓` bei Duplikaten/Einfügungen, `↑` zum Aufrücken bei Lücken ohne Auswirkungen auf Nachbar-Mannschaften) sowie feststehende Kopf-/Bearbeitungsleiste oberhalb der scrollbaren Tabelle in `RankingOverviewModal.tsx` dokumentiert.
// [2026-12-10] [09:42] - MASTER SYNC: Direkter Inline-Ranglisteneditor in `RankingOverviewModal.tsx` (`Bearbeiten`, manuelles `Neu sortieren`, `+ Spieler hinzufügen`, Streichen per `×`, harte Duplikat-/Format-Sperre, Lücken-Erkennung wie fehlendes `1.2` zwischen `1.1` und `1.3` sowie Filter `Nur Fehler / Lücken`) dokumentiert.
// [2026-12-10] [08:48] - MASTER SYNC: Sommer-Saisonwechsel (`Neue Saison starten` bei neuer `Vorrunde` in `TeamRoundTransitionModal.tsx` & `TeamsTab.tsx` inkl. Sicherheitswarnung und automatischem Löschen abgelaufener Vorsaison-`match_lineups` via `deleteMatchLineupsBulk`), Schutz vor Geister-Ersatzspielern aus Alt-Saisons in `useMatchLineupMatrix.ts` sowie Bereinigung des Datei-Lexikons (`useRemindersData.ts`) dokumentiert.
// [2026-12-09] [16:42] - MASTER SYNC: Button 'Rangliste' in den übergeordneten Kopfbereich von 'UsersView.tsx' verschoben (sichtbar in 'Mitglieder' und 'Teams & Gruppen'), aufklappbare 4-Schritte-Anleitung für den Rundenwechsel in 'RankingOverviewModal.tsx' & 'HelpView.tsx' integriert sowie Ex-Mitglieder-Filterung bei der Rückrunden-Vorauswahl in 'TeamRoundTransitionModal.tsx' gehärtet.
// [2026-12-09] [15:54] - MASTER SYNC: Ranglisten-Architektur auf einheitliches Prinzip „Eine vereinsweit aktive Rangliste für alle Sortierungen (`activeAdultRankPeriod` / `activeYouthRankPeriod`) + Historien-Archiv im `RankingOverviewModal.tsx`“ vereinfacht (inkl. Kantenfall-Schutz für abgemeldete Spieler beim Halbserien-Wechsel & Rückbau des überflüssigen Runden-Filters in `MatchLineupMatrixModal.tsx`).
// [2026-12-09] [13:13] - MASTER SYNC: Unterscheidung zwischen Punktspiel-Mannschaften und reinen Verteiler-/Erinnerungs-Gruppen (`isGroupOnly` auf `Team`, z. B. "Abteilungsleitung" unter "Gruppen & Verteiler" ohne Saisonplanung/Stamm/Captain) sowie optimierte Karten-Ansicht (`MatchLineupCardsView.tsx` mit linksbündigem Status & Vergangenheits-Trennung) dokumentiert.
// [2026-12-09] [11:52] - MASTER SYNC: Sichtbarkeits-Steuerung für Halbjahres-Ranglisten & Rundenwechsel (`appliedRankingPeriod` auf `Team`, Einblendung erst ab eingespielter neuer Rangliste & automatisches Ausblenden nach Durchführung pro Team), Rundenwechsel-Recht für Admins/Vorstand & den jeweiligen Mannschaftsführer sowie DSGVO-konforme Spielbetriebs-Sicht auf Jugendspieler für eingetragene Captains (`createUserSlice.ts`) dokumentiert.
// [2026-12-09] [11:26] - MASTER SYNC: Halbjahres-Ranglisten-Historie (`rankAdultByPeriod` / `rankYouthByPeriod` auf `Helper`, einheitliche Perioden `Vorrunde 26/27` / `Rückrunde 26/27`, 1-Klick-Übernahme, Einzel-Löschung & spieltaggenaue Zuordnung), Rundenwechsel-Assistent (`TeamRoundTransitionModal.tsx` zum Einfrieren der Vorrunde & verlustfreien Smart-Merge der Rückrunde unter Erhalt aller Verfügbarkeiten/Logistik) sowie Runden-Filter (`Gesamt | Vorrunde | Rückrunde`) in `MatchLineupMatrixModal.tsx` dokumentiert.
// [2026-12-23] - MASTER SYNC: Optimistischer Sofort-Start bei schwachem Netz / Offline (`AuthGuard.tsx`, non-blocking `resolveUserProfile` in `createAuthSlice.ts`) & dezente Sync-Zeitstempel-Anzeige (`syncStatus.ts` in `AppLayout.tsx`) ergänzt.
// [2026-12-02] [10:45] - MASTER SYNC: Geburtstags- & Ehrungs-Radar im Dashboard (`DashboardCelebrationsWidget.tsx`, `celebrationTemplates` auf `User`, konfigurierbare Vorlauf-/Rückblick-Zeiträume, Poka-Yoke WhatsApp-Glückwünsche), einheitliches Tage-Eingabefeld (`DaysStepperInput.tsx`), 1-Klick-Schnellfilter im Dashboard-Kompass (`Nach Datum`), `Nächste zuerst`-Sortierung in `EhrungenTab.tsx`, `⭐ Meine Einsätze`-Filter (`onlyMy=1`) & Liga-Klammer-Bereinigung in `api/calendar.ts` / `useMatchLineupMatrix.ts` sowie Portal-basiertes mobiles Fahrer-/Betreuer-Top-Sheet in `MatchLineupLogisticsRow.tsx` dokumentiert.
// [2026-11-26] - MASTER SYNC: Dashboard-Chronologie-Ansicht (`DashboardChronologicalView.tsx` mit 1-Klick-Umschalter `Nach Themen` vs. `Nach Datum` & `Aufgaben separat / in Liste` in `WelcomeDashboard.tsx`) im Datei-Lexikon ergänzt.
// [2026-11-25] - MASTER SYNC: Vereins-Ranglisten-System (optionale Felder `rankAdult`/`rankYouth` auf `Helper`, `rankingCategory` auf `Team`, `RankingOverviewModal.tsx` inkl. click-TT Copy-Paste-Import, `rankingUtils.ts` sowie Sortierung in Erinnerungen, Termin-Details, Aufstellungs-Matrix & Mitgliederliste) dokumentiert.
// [2026-11-07] - MASTER SYNC: ICS-Kalender-Sync-Architektur & Vercel-Hosting-Voraussetzung (`api/ics-proxy.ts` in Region `fra1` Frankfurt für ~1s Einzel-Sync ohne CORS/Cloudflare-Blockaden, 5-Minuten-Staffelung beim 7-Tage-Auto-Sync, PWA-`navigateFallbackDenylist` für `/api/`, zeitzonensicheres Ganztages-Parsing & durchgehende Mehrtages-Balken in `CalendarMonthGridView.tsx` sowie gefiltertes `webcal://`-Abo `api/calendar.ts?filters=...`) in TEIL 2, 4 und 8 dokumentiert.
// [2026-10-23] - MASTER SYNC: Leseschonende Offline-First- & Quota-Shield-Architektur (IndexedDB Multi-Tab Cache, Single-Listener Early-Return, Multi-Slice-Verteilung, Optimistic Updates, DataProcessor Sanitization), Vereins-Arcade (Sudoku & MaxBlock inkl. Rettungsring, Hall of Fame, Saison-Archivierung, öffentlicher /pause-Route und arcade_scores / settings Collections) sowie 1-Zeilen-Agenda-Toolbar & Warm-Amber Familien-Klammer dokumentiert.
// [2026-10-23] - MASTER SYNC: Papierkorb- & Admin-Governance (Löschschutz für offene/zugewiesene/vererbte Aufgaben, Container-Kaskade im Papierkorb, Unantastbarkeit versiegelter Protokolle, Archiv-Rückführung durch Admin), rekursiver Unterbaum-Rollover beim Sitzungsabschluss, visuelle Abschluss-Validierung sowie Hierarchie-UX in TEIL 3, 4 und 8 synchronisiert.
// [2026-10-18] - MASTER SYNC: Erinnerungs-Historie (Audit-Trail: reminderSentBy/reminderAction, Mitternachts-Cutoff vs. überfällige Aufgaben), persönliches Einsatz-Highlighting im Kalender/Spielplan/Dienste (🏓, 🚗, 📋, ☕) sowie Reminders-Submodule im Datei-Lexikon ergänzt.
// [2026-10-18] - MASTER SYNC: Vollständiger Ist-Abgleich mit dem Quellcode (Tech-Stack Versionen, 4-Wege-Zuweisung, Magic-Link Auth, RBAC-Rechte inkl. viewJugend/viewAllReminders/manageMitglieder, alle Collections, Jugend-Firewall und exaktes Datei-Lexikon in TEIL 8 aktualisiert).
// [2026-10-17] - MASTER SYNC: Ghost-Data Prävention, Explicit Empty Array Rule und dynamische Team-Referenzierung via SmartEntityPicker dokumentiert.
// [2026-10-17] - MASTER SYNC: Firebase Early-Return-Pattern (Free-Tier Quoten-Schutz) und Listener-Cleanup beim Logout für Offline-First-Fähigkeit dokumentiert.
// [2026-10-15] - MASTER SYNC: Backup & Restore System (JSON-Export, Wipe/Merge, 12:00-Uhr Reminder) dokumentiert.
// [2026-10-14] - MASTER SYNC: Vollständiger Abgleich des Datei-Baums (TEIL 8) mit PAPA_MASTER_MANIFEST.md. Dashboard-Widgets, Event-Polls, Match-Lineup-Matrizen und Store-Slices vollständig dokumentiert.
// [2026-09-28] - MASTER SYNC: Datei-Baum (TEIL 8) exakt mit PAPA_MASTER_MANIFEST synchronisiert (Fehlende Modale, Tabs, HelpView und DashboardView ergänzt).
// [2026-09-28] - MASTER SYNC: Modul 'Aufstellungsplanung' (Base & Override, Lineup Matrix, WhatsApp-Kader) in Architektur & Datei-Baum dokumentiert.
// [2026-07-23] - MASTER SYNC: DSGVO Clickwrap, Nutzer-Self-Service (Mein Profil) und Auto-Benachrichtigungen für Stammdaten-Updates dokumentiert.
// [2026-07-22] - MASTER SYNC: DSGVO Passiv-Mitglieder-Firewall (gebunden an viewEhrungen) reaktiv im Store implementiert und dokumentiert.
// [2026-06-11] - MASTER SYNC: Domain-Language geklärt. Definition von 'App-Nutzer' (users) und 'Mitglieder & Helfer' (helpers) in TEIL 6 hinzugefügt, um eine saubere Trennung der UX/UI Ansichten (Dashboard) zu garantieren.
// [2026-06-11] - MASTER SYNC: Architektur-Manifest aktualisiert. Data-Dictionary in TEIL 6 hinzugefügt, um relationale Schlüssel (seriesId, baseItemId, parentItemId, eventId) für zukünftige KI-Assistenten glasklar zu definieren.
// [2026-06-11] - MASTER SYNC: Architektur-Manifest aktualisiert. Fate-Binding (isHistorical) an der korrekten Stelle (TEIL 3) integriert und vollständiges Feld-Lexikon sowie Lebenszyklus ergänzt.
// [2026-06-03] - MASTER SYNC: Architektur-Manifest aktualisiert. "Container-Swap-Prinzip" verbindlich formuliert.
// [2026-06-01] - MASTER SYNC: Architektur-Manifest aktualisiert. WhatsApp-Narrensicherung (Poka-Yoke für externe Helfer), Container-Wächter (100% Warnung bei offenen Unterpunkten) und Volltextsuche-Highlighting dokumentiert.
// [2026-05-29] - MASTER SYNC: Event-Blutlinie (seriesId) dokumentiert. Projekt-Titel sind nun mutierbar, da die Historie über die seriesId absolut stabil bleibt. UX-Architektur (Protokoll-Schnellzugriff) ergänzt.
// [2026-05-26] - MASTER SYNC: Architektur-Manifest aktualisiert. Blutlinien-Logik, Enddatum-Sicherung, Firewall & RollenTab (Kontext-Erhalt & Filter) dokumentiert. Ohne Verlust alter Power-Feature-Einträge.
// [2026-05-25] - MASTER SYNC: Architektur-Manifest aktualisiert. Container-Prinzip, Klon-Logik (Vererbung vs. Neu) & Anti-Flooding für Routinen strikt definiert.
// 2026-05-14 13:45 - MASTER SYNC: Philosophie-Manifest, Power-Features (Trash, Inline, Smart-Sorting) & vollst. Datei-Baum integriert.
# PapaToDo 🎯 - Der digitale Vereins- & Vorstands-Assistent

Eine Serverless Progressive Web App (PWA), entwickelt mit React, TypeScript, TailwindCSS und Firebase. PapaToDo löst das "Protokoll-Dilemma" in Vereinen durch fließende Agenden, Kanban-Boards und eine strikte Participation-First Firewall.

---

## 🤖 TEIL 1: STRICT AI / LLM INSTRUCTIONS (SYSTEM PROMPT)

> **MANDATORY READING FOR ANY AI ASSISTANT MODIFYING THIS CODEBASE**
> You act as a strict, surgical "Code-Surgeon". Your primary directive is stability, strict scoping, and architectural integrity. 

### 1. The "Hard-Handshake" Protocol (NO BLIND FLIGHT)
* **Never guess code.** Never assume you know what a file looks like based on context.
* Before modifying *any* file, you MUST explicitly fetch it (e.g., via `File Fetcher` or equivalent tool).
* If the target file is not in your current context window, you MUST REFUSE the modification and state: *"Fehler: Patient fehlt. Bitte lade die Datei X hoch."*

### 2. Zero-Loss & Zero-Build-Error Output
* **Full File Output Only:** Never output partial code blocks with placeholders like `// ... rest of code`. You must output the ENTIRE file from line 1 to the end.
* **Top/Bottom Markers:** 
  * Add a comment at line 1: `// [YYYY-MM-DD] - [Reason for change]`
  * Add at the very end: `// --- END OF FILE ---`
* **Vercel / TS strictness:** Do not introduce implicitly typed variables (`any`). Handle undefined/null checks strictly.

### 3. Architectural Integrity
* **State Management (SSOT):** `useClubStore.ts` is the Single Source of Truth. No local state mutations that bypass the store. UI components ONLY trigger store actions.
* **Separation of Concerns:** Business logic lives in the store. Presentation logic lives in the React components. Do not mix them.
* **Firebase / Firestore Listeners (Quoten-Schutz):** Nutze zwingend das Early-Return-Muster in allen Slices (`if (get().unsubX) return;`), um redundante `onSnapshot`-Verbindungen und Free-Tier Überlastung zu blockieren. Beim Logout MÜSSEN alle `unsub`-Variablen im Store explizit auf `null` gesetzt werden, damit der Offline-Cache und der Re-Login fehlerfrei greifen.
* **Frictionless UI / Contextual Navigation:** 
  * Auto-focus inputs in modals.
  * Double-click to edit rows.
  * Use deep links and auto-scroll (`scrollIntoView`) when routing from Dashboard/Kanban back to a specific Agenda Item.

### 4. Data Schema & Firestore Migration Protocol
* The core types are defined in `src/core/types/models.ts`.
* **CRITICAL:** If you add a new field to a data model, it MUST be optional (`?`). 
* If a new field requires a database migration script, you must STOP and warn the user. 
* NEVER rename existing database fields. Add new ones and deprecate old ones if absolutely necessary.
* **Explicit Empty Array Rule (Ghost-Data Prevention):** Arrays (wie Empfänger-Listen oder Team-IDs) dürfen niemals als `undefined` an Firestore übergeben werden. Leere oder abgewählte Felder müssen zwingend als leeres Array (`[]`) übergeben werden, damit Firebase alte Werte restlos überschreibt.
* **Dynamic Team Reference:** Team-Auswahlen im `SmartEntityPicker` erfolgen als reine Team-ID-Referenzen. Es finden keine statischen Kader-Snapshots in die Helfer-IDs (`helperIds`) statt; die Auflösung erfolgt dynamisch zur Laufzeit.

---

## 🎨 UX & UI Design Guidelines (Strictly Follow!)

* **No UI-Clutter:** Keep the interface clean. Avoid unnecessary borders or heavy backgrounds. Use subtle shades (`bg-gray-50`, `bg-blue-50/50`) to group elements visually.
* **UI-Persistenz (Langzeitgedächtnis):** Filter- und Ansichtseinstellungen (z.B. ausgewählte Teams im Spielplan, Dienstkategorien oder eingeklappte Sitzungs-Header) MÜSSEN via `localStorage` gespeichert werden, damit der Nutzer seine Konfiguration nach einem App-Neustart nicht verliert.
* **Responsive First:** The app is used on mobile phones (during events) and on Desktop (for protocolling). 
  * Hide heavy tables on mobile.
  * Use `lg:flex` and `landscape:` media queries to optimize screen real estate.
* **Clear Interactive States:** Hover effects (`hover:bg-gray-100`), focus rings (`focus:ring-2`), and transition animations (`transition-all`, `animate-in`) are mandatory for buttons and interactive rows.
* **Color Psychology:**
  * **Blue/Indigo:** Active row focus (`isSelected`), standard actions, primary info.
  * **Warm-Amber (`amber-500` / `amber-400`):** Container hierarchy ("Familien-Klammer" connecting parent items and their sub-items), warnings, snoozed items.
  * **Emerald/Green:** Completed tasks, confirmations, personal assignment highlights (`isMyAssignment`), success.
  * **Red/Rose:** Destructive actions (Trash), validation errors, highly overdue items.

---

## 🚀 TEIL 2: Projektübersicht, Tech-Stack & Offline-First-Architektur

PapaToDo verwandelt statische PDF-Protokolle in dynamische Kanban-Workflows. 

**Technologien:**
* **Frontend:** React 19, TypeScript (~5.9), TailwindCSS 4.
* **Build-Tool:** Vite 8 (inkl. `vite-plugin-pwa`).
* **State-Management:** Zustand v5 (persistiert via LocalStorage).
* **Backend (Serverless):** Firebase v12 (Firestore mit IndexedDB Multi-Tab-Persistenz, Auth inkl. E-Mail/Passwort, Auto-Account-Provisioning & Magic-Link).
* **Hosting/Deployment:** Vercel (CI/CD Pipeline & Serverless Functions in Region `fra1` Frankfurt – **zwingende Infrastruktur-Voraussetzung** für den serverseitigen ICS-Sync-Proxy `/api/ics-proxy` und den ausgehenden `webcal://`-Abo-Feed `/api/calendar`).
* **Routing:** React Router v7 (`react-router-dom`).
* **Icons & UI-Helfer:** Lucide React, `@dnd-kit/core`, `date-fns`, `fuse.js`, `ical.js`, `react-big-calendar`, `leaflet` / `react-leaflet`, `sudoku-gen`.

### ⚡ Leseschonende (Quota-Shield) & Offline-First Datenbank-Architektur
Damit die App auch in Sporthallen ohne Empfang blitzschnell reagiert und die täglichen Lesekontingente des Firebase Spark/Free-Tiers maximal schont, arbeitet PapaToDo mit einer 5-stufigen Speicher- und Synchronisations-Architektur:

1. **Nativer IndexedDB-Cache & Multi-Tab-Synchronisation (`src/services/firebase.ts`):**
   * Firestore wird über `initializeFirestore` mit `localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })` initialisiert.
   * Einmal geladene Dokumente bleiben lokal in der IndexedDB des Browsers gespeichert und werden über mehrere geöffnete Browser-Tabs hinweg synchronisiert.
   * `experimentalForceLongPolling: true` verhindert WebSocket-Abbrüche und Safari-CORS-Timeouts in instabilen Mobilfunk- oder Hallen-WLAN-Netzen.
2. **Strict Single-Listener & Early-Return Pattern (0-Read-Navigation):**
   * Jeder Store-Slice prüft vor dem Öffnen eines Echtzeit-Listeners strikt `if (get().unsubXYZ) return;`.
   * Beim Wechsel zwischen Ansichten (Dashboard ↔ Kalender ↔ Aufgaben ↔ Sitzung ↔ Arcade) werden **niemals** neue Firestore-Listener geöffnet. Unveränderte Dokumente liefert Firestore direkt aus der lokalen IndexedDB (**0 zusätzliche Dokument-Reads**).
   * Auf einen `visibilitychange`-Refetch beim App-Wechsel auf dem Smartphone wird bewusst verzichtet, da die bestehenden `onSnapshot`-Kanäle Delta-Änderungen selbstständig und leseschonend pushen.
   * Beim `logout()` (`createAuthSlice.ts`) werden sämtliche aktiven `unsub*`-Funktionen aufgerufen und ihre Pointer explizit auf `null` zurückgesetzt (inkl. `unsubArcade`), damit ein späterer Re-Login nicht durch das Early-Return blockiert wird.
3. **Single-Stream Multi-Slice-Verteilung & Client-Side Filtering (Zero-Index-Overhead):**
   * Statt mehrerer paralleler Abfragen oder fehleranfälliger Firestore-Composite-Indizes abonniert ein Slice jeweils die gesamte Collection in einem einzigen Stream und verteilt die Daten im Arbeitsspeicher:
     * `createTaskSlice.ts` liest einmalig `agenda_items` und befüllt daraus simultan `allAgendaItems` und `tasks`.
     * `createArcadeSlice.ts` abonniert einmalig `arcade_scores` und trennt die Dokumente clientseitig in `sudokuScores` und `maxBlockScores` (inkl. Filterung archivierter Saisons `!data.isArchived`).
4. **Dual-Layer Caching (`localStorage`) & Optimistic UI Updates (`useClubStore.ts`):**
   * Über die Zustand `persist`-Middleware (`club-management-storage`) werden essenzielle Stammdaten (`user`, `roleProfiles`, `isAuthenticated`, `teams`, `groups`, `sudokuScores`) zusätzlich im `localStorage` gehalten. Das ermöglicht einen **0 ms Cold-Start** ohne Ladebildschirm.
   * Interaktive Mutationen (z.B. Aufstellungs-Klicks in `createMatchLineupSlice.ts`, Umfrage-Stimmen in `createEventPollSlice.ts` oder neue Highscores/Saison-Resets in `createArcadeSlice.ts`) aktualisieren **sofort optimistisch** den lokalen Zustand im Store, während `DataProcessor.saveDocument` oder `writeBatch` die Änderung asynchron (und offline-gepuffert) mit Firestore synchronisiert.
5. **Schreib-Hygiene & Lazy Schema-Migration (`src/services/DataProcessor.ts`):**
   * Jede Schreiboperation läuft durch `sanitizeForFirestore`: `undefined`-Felder werden vor dem Senden bereinigt (bei `partialUpdate: true` automatisch in `deleteField()` übersetzt, bei `partialUpdate: false` entfernt), während native Prototypen (`Timestamp`, `Date`) unangetastet bleiben.
   * Beim Lesen hebt `processIncomingData` ältere Dokumente (`parseFloat(data.schemaVersion) < CURRENT_SCHEMA_VERSION`) automatisch im Speicher auf das aktuelle Schema-Level, ohne unnötige Datenbank-Writes auszulösen.

---

## 🧭 TEIL 3: Die PapaToDo-Philosophie (Mindset)

Das System basiert nicht auf endlosen ToDo-Listen, sondern auf einem klaren Rhythmus (Events). Um Chaos zu vermeiden, gelten diese Leitplanken:

1. **Der Meeting-Rhythmus (Ein endloser Kreislauf):** 
   - *Vor der Sitzung:* Die lebende Agenda dient der Vorbereitung. **Wichtig:** Offene ToDos aus alten Sitzungen (Vererbte Punkte) sind hier sofort sichtbar. Neu angelegte Punkte (Entwürfe) bleiben im ToDo-Board unsichtbar, bis die Agenda offiziell veröffentlicht wird.
   - *Während der Sitzung:* Live-Protokollierung.
   - *Nach der Sitzung:* Das versiegelte Protokoll dient als unveränderliches Archiv. Dank UX-Schnellzugriff ("📜 Protokolle") sind alte Sitzungen direkt aus dem Dashboard oder der Kachel-Ansicht über Dropdowns erreichbar.
   - *Der nahtlose Neustart:* Beim Schließen wird das nächste Meeting generiert und alle offenen Themen automatisch migriert.
2. **Die Agenda ist der Herzschlag (Werkzeuge):**
   - **Agenda-Punkt (A):** Gemeinsam arbeiten & debattieren.
   - **Info-Punkt (I):** Wissen teilen (Zum Nachlesen oder Berichtspflicht).
   - **Beschluss (B):** Ergebnisse verbindlich fixieren.
   - **Aufgabe (✓):** Aktives Handeln zwischen Sitzungen (Achtung: Task-Inflation vermeiden).
3. **Ein Thema = Ein Punkt:** Titel für das absolute Kern-Thema (scannbar), Beschreibung für die Details & Notizen.
4. **DAS ARCHITEKTUR-KONZEPT (Fate-Binding & isHistorical):** Um die Revisionssicherheit zu garantieren, nutzen wir ein striktes Fate-Binding für Aufgaben. Ein abgeschlossenes Protokoll verändert sich niemals.
   
   **Das Begriffs-Lexikon (Die Bausteine)**
   * **Die Standard-Aufgabe:** Ein simpler, einmaliger Punkt.
   * **Die Routine (`isRoutine = true`):** Ein Punkt, der den zwingenden Befehl hat: "Wenn ich auf 100 % gesetzt werde, erschaffe ich sofort einen Klon von mir für die Zukunft."
   * **Der Container (`isSubItem = false` mit Kindern):** Ein Oberpunkt, der andere Aufgaben (`isSubItem = true`) bündelt.
   * **Die Container-Routine (Der "Boss"):** Ein Oberpunkt, der eine Routine ist. **Eiserne Regel:** Die Kinder erben das Schicksal des Bosses.
   * **Das Feld `isHistorical` (Die Versiegelung):**
     * `false`: Das Item ist "live" und aktiv.
     * `true`: Das Item ist eingefroren in der Vergangenheit. Es wird in aktiven Ansichten (Dashboard, aktuelles Protokoll) komplett ausgeblendet, bleibt aber in der Datenbank als unveränderlicher Beweis für alte Protokolle erhalten.

   **Der Lebenszyklus (Wann passiert was?)**
   * **Szenario A: Die Standard-Aufgabe (Keine Routine, kein Container)**
     * *Live in der Sitzung:* Slider frei beweglich (0 % - 100 %). Nichts klont sich. `isHistorical` bleibt `false`.
     * *Beim Sitzungsabschluss (Versiegelung):*
       * Aufgabe ist 100 %: Sie bekommt `isHistorical = true` und bleibt im alten Protokoll. Fertig.
       * Aufgabe ist < 100 %: Sie bekommt `isHistorical = true` (als Beweis, dass sie damals nicht fertig wurde) **UND** das System erzeugt einen sauberen, frischen Klon (Übertrag) für das neue Meeting.
   * **Szenario B: Die Einfache Routine (Kein Container)**
     * *Live in der Sitzung:* Sobald der Slider 100 % erreicht, passiert der **Point of No Return**:
       1. Die Routine erschafft sofort ihren Zukunfts-Klon (`isHistorical = false`, 0 %).
       2. Die *alte* 100 %-Aufgabe bekommt **sofort live** den Stempel `isHistorical = true` und verschwindet aus der aktuellen Ansicht.
   * **Szenario C: Die Container-Routine (Der Boss mit seinen Unterpunkten)**
     * *Live in der Sitzung:* Sobald der Boss 100 % erreicht, greift das radikale Fate-Binding:
       1. Der Boss erschafft sofort einen Zukunfts-Klon von sich **UND allen seinen Kindern** (`isHistorical = false`, alles auf 0 %).
       2. Der *alte* Boss UND alle *alten* Kinder (egal ob diese auf 0 % oder 100 % standen) bekommen **sofort live** den Stempel `isHistorical = true`. Die gesamte alte Familie ist versiegelt. Waisenkinder sind unmöglich.
   * **Szenario D: Der Standard-Container (Keine Routine)**
     * *Live in der Sitzung:* Slider frei beweglich.
     * *Beim Sitzungsabschluss (Versiegelung):*
       * Ist der **Boss (Oberpunkt) auf 100 % (`ERLEDIGT`)**, gilt das gesamte Arbeitspaket als erledigt: Boss und alle Kinder bleiben versiegelt (`isHistorical = true`) im alten Protokoll zurück und werden nicht ins neue Meeting kopiert.
       * Ist der **Boss < 100 %**, wird die alte Familie im abgeschlossenen Protokoll versiegelt (`isHistorical = true`) UND der Boss wird inklusive **aller dazugehörigen Unterpunkte** (auch bereits erledigter Teilschritte sowie mehrstufig verschachtelter Unterpunkte) rekursiv in das neue Meeting geklont, damit der Checklisten-Kontext und die Hierarchie unter dem neu nummerierten Oberpunkt vollständig erhalten bleiben.

---

## 💡 TEIL 4: Kernfunktionen & Workflow

### 1. Das fließende Protokoll & Klon-Logik
Punkte auf der Agenda wechseln fließend ihren Zustand. Ein `INFO`-Punkt kann per Dropdown zu einer `AUFGABE` werden.
*Wenn ein Event abgeschlossen wird, greift die Container-Klon-Logik:*
* Es werden alle offenen/unfertigen AUFGABEN in das nächste Meeting kopiert ("Weiterarbeiten"). Ihr Fortschritt (z.B. 50%) bleibt erhalten.
* Es werden alle INFO/AGENDA-Punkte kopiert, *sofern* sie als Routine markiert sind ("Neuer Zyklus").
* **Waisen-Schutz & Rekursiver Unterbaum-Rollover (`copySubtreeRecursive`):** Beim Klonen eines Oberpunkts werden *alle* dazugehörigen Unterpunkte (auch die bereits erledigten sowie mehrstufige Unterpunkte!) zwingend direkt unter dem neu nummerierten Oberpunkt (`parentItemId: newParentId`) mitkopiert, damit der Fortschrittsbalken, die Reihenfolge (`protocolIndex`) und der Kontext des Containers im neuen Meeting intakt bleiben.
* **Abschluss-Validierung mit Visueller Fehler-Ortung (`validateBeforeClose`):** Offene Aufgaben ohne zugewiesenen Verantwortlichen blockieren den Sitzungsabschluss, werden in der Agenda sofort rot umrandet (`⚠️ Verantwortlicher fehlt!`), eingeklappte Oberpunkte werden automatisch geöffnet und die Ansicht scrollt direkt zum ersten betroffenen Punkt. Unterpunkte, deren Oberpunkt bereits auf `100 %` (`ERLEDIGT`) steht, blockieren den Abschluss nicht.
* **Blutlinien-Logik (`baseItemId` & `seriesId`):** Siehe TEIL 6 (Datenmodell).
* **Müllabfuhr:** Beim Schließen eines Protokolls werden `TRASH`-Elemente konsequent ignoriert. Sie blockieren weder den Abschluss der Sitzung noch überschatten sie aktive Elemente bei der Blutlinien-Deduplizierung.

### 2. Routine-Aufgaben & Anti-Flooding (`isRoutine`)
Wiederkehrende Aufgaben (z.B. "Kasse prüfen wöchentlich") blähen die Datenbank nicht künstlich auf. 
* **Kein Flooding:** Die Aufgabe existiert in der aktiven ToDo-Liste *immer nur einmal* als offener Punkt.
* **Auto-Respawn:** Wird die Aufgabe auf 100% (Erledigt) gesetzt, friert sie für die Historie ein. Das System erzeugt im Hintergrund *sofort* einen neuen Klon für das nächste Intervall. (Dies verhindert, dass bei 3 Monaten Meeting-Pause plötzlich Dutzende identische ToDos entstehen).
* **Beim Protokoll-Abschluss:** 
  * Ist die Routine-Aufgabe noch *unerledigt*, wandert sie normal ins neue Protokoll. 
  * Ist sie bereits *erledigt*, ignoriert das Skript sie (da der Klon für die Zukunft ja schon existiert).
  * **Enddatum-Sicherung:** Wenn das `routineEndDate` überschritten ist, stoppt der Respawn. Wichtig: Die Routine verschwindet erst aus der UI, wenn auch die allerletzte noch offene Aufgabe dieser Blutlinie wirklich als erledigt abgehakt wurde (kein Verschwinden von Altlasten!).

### 3. Aufgaben & 4-Wege-Zuweisung (`SmartEntityPicker`)
Aufgaben, Termine, Dienste und Team-PINs können über den `SmartEntityPicker` flexibel an vier Dimensionen zugewiesen werden:
1. **App-Nutzer (`userIds`):** Direkte Zuweisung an eine verantwortliche Person im Vorstand/Leitungsteam.
2. **Amt / Gruppe (`groupIds`):** Funktionale Zuweisung an ein Gremium (z.B. "Festausschuss").
3. **Mannschaft / Team (`teamIds`):** Dynamische Referenz auf ein Team (z.B. "Herren I") oder virtuelle Struktur-Filter (`vgroup-all`, `vgroup-aktiv`, `vgroup-passiv`, `vgroup-jugend`).
4. **Mitglied / Helfer (`helperIds`):** Direkte Zuweisung einzelner Vereinsmitglieder oder externer Helfer (z.B. für Dienste).

### 4. Participation-First Firewall (Security & "Least-to-know")
Benutzer sehen nur, was sie betrifft.
* Auf dem **Dashboard**, dem **Kanban-Board** und im **Vereinskalender** sehen Nutzer nur Aufgaben und Events, denen sie direkt oder über ihre Gruppe/ihr Amt/ihr Team zugewiesen sind.
* Interne Vorstandsprotokolle bleiben für Helfer völlig unsichtbar. Der **Access Control Guard** blockiert direkte URL-Aufrufe rigoros, wenn der User nicht Teilnehmer oder Admin ist.

### 5. WhatsApp Erinnerungs-Zentrale, Historie & Poka-Yoke
Kein automatischer E-Mail-Spam! Der User (z.B. der Vorstand) versendet Erinnerungen (an Aufgaben, Sitzungen, Spiele oder Dienste) proaktiv per WhatsApp-Deep-Link über die Reminders-Ansicht. 
* Aufgaben und Termine können mit Vorlaufzeiten (`reminderLeadDays`) versehen werden.
* Ist ein Empfänger nicht greifbar, kann die Erinnerung via **Snooze-Button** tageweise auf Wiedervorlage geschoben werden.
* **Strikte Mitternachts-Schranke vs. Überfällige Aufgaben:** Vergangene Termine, Spiele und Sitzungen verschwinden ab Mitternacht automatisch aus der aktiven Zentrale (und dem Navigations-Badge in `AppLayout`), während **unerledigte Aufgaben (`AUFGABE`)** bewusst auch nach Überschreiten der Deadline als überfällige Mahnung aktiv bleiben, bis sie erledigt oder verworfen werden.
* **Audit-Trail & Historien-Modus:** Beim Versenden oder Verwerfen einer Erinnerung wird ein Audit-Trail (`reminderSentAt`, `reminderSentBy`, `reminderAction: 'SENT' | 'DISMISSED'`) gespeichert. Über den **Historien-Umschalter** (inkl. einstellbarem Rückblick-Zeitraum in Tagen via `localStorage`) lassen sich erledigte/verworfene Erinnerungen samt Bearbeiter und Zeitstempel einsehen und bei Bedarf mit einem Klick („Wieder aktivieren“) zurück in die aktive Liste holen.
* **WhatsApp-Narrensicherung (Poka-Yoke):** Externe Betreuer (ohne App-Account) besitzen kein eigenes Dashboard. Weist man einem solchen "echten" Externen eine Aufgabe zu, aktiviert das System im Formular *automatisch* die WhatsApp-Erinnerung und trägt den Autor als Versender ein. So wird das Kommunikations-Vakuum sicher verhindert.

### 6. Wettkampf-Tresor (Team-PINs)
Sichere Ablage von Passwörtern, Zugangscodes, Spielberichts-PINs oder Ranglisten-Links (`rankingUrl`). Der Zugriff ist an strikte Berechtigungen gekoppelt (`viewTeamPins` / `manageTeamPins` sowie zugewiesene Nutzer, Gruppen, Teams oder Helfer).

### 7. Externe Kalender (ICS) & Aufstellungsplanung (Base & Override)
PapaToDo kann externe Kalender (z.B. myTischtennis, BFV oder Google) abonnieren. An diese importierten Termine (z.B. ein Auswärtsspiel) können dann intern "Dienste" (z.B. Fahren, Betreuer) angehängt und Personen zugewiesen werden.
*   **Base & Override Aufstellung, Aktive Vereins-Rangliste, Rundenwechsel & Sommer-Saisonstart (`TeamRoundTransitionModal.tsx`):** Für verknüpfte Kalender-Abos können Team-Captains (`captainHelperIds`) eine Matrix öffnen ("Saison planen"). Das System nutzt den im Team hinterlegten Stammkader (`defaultLineupHelperIds` als "Base") und erlaubt dem Captain, pro Spieltag per Klick Verfügbarkeiten (`availabilities`), Abweichungen, Logistik (`betreuerHelperIds`, `fahrerHelperIds`, `departureTime`) oder Sperren (`isLocked`, `lineupFreezeLeadDays`) als Schatten-Akte (`match_lineups`) zu speichern. Sämtliche Sortierungen und Rang-Anzeigen in der gesamten App (`MitgliederTab.tsx`, `TeamsTab.tsx`, `MatchLineupMatrixModal.tsx`, `CalendarIcsDetailModal.tsx`, `useRemindersData.ts`) orientieren sich einheitlich an **einer einzigen vereinsweit aktivierten Rangliste** (`activeAdultRankPeriod` / `activeYouthRankPeriod`, synchronisiert in `rankAdult` / `rankYouth` – inklusive striktem Zurücksetzen des aktiven Rangs bei zur Rückrunde abgemeldeten Spielern). Frühere oder vorab vorbereitete Halbjahres-Ranglisten (`rankAdultByPeriod` / `rankYouthByPeriod`, z. B. `Vorrunde 26/27`, `Rückrunde 26/27`) bleiben ausschließlich im `RankingOverviewModal.tsx` als Nachschlage-Archiv erhalten, können dort jederzeit gelöscht oder per Klick als aktuelle Rangliste aktiviert werden. Sobald eine neue Halbserien-Rangliste als **Aktuell** aktiviert wurde, unterscheidet der Assistent pro Team automatisch zwei Modi (und blendet den Kachel-Button nach Vollzug über `appliedRankingPeriod` wieder aus; Nachkorrekturen bleiben über `TeamFormModal.tsx` möglich):
    *   *Winter-Rundenwechsel (`…_RR`, z. B. `Rückrunde 26/27`):* Friert offene Vorrunden-Spiele revisionssicher mit dem bisherigen Stammkader ein und aktualisiert bereits angelegte Rückrunden-Spiele per **Smart-Merge** auf den neuen Stammkader – ohne bestehende `DA`/`WEG`-Verfügbarkeiten oder Fahrer-/Betreuer-Einteilungen zu überschreiben.
    *   *Sommer-Saisonstart (`…_VR`, z. B. `Vorrunde 27/28` – `Neue Saison starten`):* Alle Team-, Kalender-Abo- und nuScore-Namen (`H1`, `H2`…) bleiben dauerhaft erhalten. Nach einer expliziten Sicherheitswarnung bereinigt der Assistent automatisch sämtliche abgelaufenen `match_lineups`-Akten der Vorsaison aus Firestore (`deleteMatchLineupsBulk`) und richtet den neuen Stammkader & MF für die neue Saison ein (externe Ersatzspieler in `useMatchLineupMatrix.ts` werden zudem strikt nur aus den Spielen des aktiven Saison-Abos aufgelöst).
*   **Live-Integration:** Die berechnete finale Aufstellung wird automatisch in der Termin-Detailansicht für die Spieler angezeigt und bei aktivierten WhatsApp-Erinnerungen nahtlos an den Info-Text angehängt. Der öffentliche Kalender bleibt aus DSGVO-Gründen für Gäste (ohne Login) von diesen Aufstellungen isoliert.
*   **Persönliches Einsatz-Highlighting:** Im **Spielplan (`CalendarAgendaView`)**, in der **Dienste- & Terminliste (`CalendarListView`)** sowie in der **Monats-/Wochen-/Tagesansicht (`CalendarView` / `CalendarMonthGridView`)** werden Tage und Begegnungen, bei denen der eingeloggte Nutzer selbst eingeteilt ist (`useCalendarEvents.ts`), automatisch in Smaragdgrün hervorgehoben und mit kompakten Rollen-Symbolen direkt hinter dem Titel (`🏓` Spieler, `🚗` Fahrer, `📋` Betreuer, `☕` Vereinsdienst) markiert – ohne das Tabellen- oder Karten-Layout zu verschieben.
*   **Serverless ICS-Sync (`/api/ics-proxy`), 5-Minuten-Staffelung & Vercel-Infrastruktur-Voraussetzung:**
    *   **Primärweg (~1 Sekunde via Vercel `fra1`):** Externe `.ics`-Feeds (insb. Cloudflare-geschützte Quellen wie `mytischtennis.de` ohne eigene Browser-CORS-Header) werden primär über die eigene Vercel Serverless Function `api/ics-proxy.ts` im deutschen Rechenzentrum **Frankfurt (`fra1`)** abgerufen. Um Cloudflare Rate-Limits (`HTTP 429`) zu vermeiden, werden etwaige `_t`-Cache-Buster-Parameter vorab entfernt und authentische deutsche Browser-/Apple-`CalendarAgent`-Header genutzt. Ein manueller Einzel-Sync (`↻`) läuft damit in rund **1 Sekunde** durch.
    *   **Schonende 5-Minuten-Staffelung im Hintergrund (`scheduleOrRunSingleAutoSync`):** Beim automatischen 7-Tage-Hintergrund-Sync prüft `createCalendarSlice.ts` alle aktiven Abos, synchronisiert jedoch **maximal 1 fälligen Kalender alle 5 Minuten**, damit niemals 9 parallele Anfragen gleichzeitig auf denselben Zielserver treffen.
    *   **Home-Screen-PWA & Service-Worker-Schutz (`vite.config.ts`):** Über `navigateFallbackDenylist: [/^\/api\//]` in der Workbox-Konfiguration ist sichergestellt, dass der Service Worker einer auf dem Smartphone-Homescreen installierten PWA niemals `/api/*`-Aufrufe mit der `index.html` abfängt.
    *   **Zeitzonensichere Ganztages-Termine & Rollierendes Monatsgitter (`CalendarMonthGridView.tsx`):** Reine Datums-Events (`VALUE=DATE` / `isDate === true`) werden beim Sync exakt auf lokale Mitternacht (`00:00:00` Ortszeit statt UTC-Mitternacht) normiert. Exklusive iCal-Enddaten werden in `CalendarMonthGridView.tsx` und `CalendarIcsDetailModal.tsx` auf den echten inklusiven Schlusstag zurückgerechnet, sodass 1-Tages-Feiertage strikt an einem Tag stehen und mehrtägige Termine (z.B. Schulferien) als durchgehende Wochen-Balken gespannt werden.
    *   **Gefiltertes Kalender-Abonnement & „⭐ Meine Einsätze“ (`api/calendar.ts?filters=...&onlyMy=1`):** Beim Klick auf *„Kalender abonnieren“* generiert `CalendarView.tsx` aus den aktuell aktiven Filter-Häkchen eine dynamische `webcal://`- bzw. `https://`-URL (`/api/calendar?filters=manual,dienste,<subId>...`), die neben internen Terminen/Diensten/Sitzungen auch die gecachten Termine der gewählten externen ICS-Abos an Apple/Google/Outlook-Kalender ausliefert. Optional filtert `?onlyMy=1&email=...` den Feed serverseitig live auf persönliche Einsätze (inkl. Abgleich von `teams` und `match_lineups` sowie stabilen iCal-`UID`/`DTSTAMP`/`LAST-MODIFIED`-Feldern für zuverlässige Updates in Apple Kalender). Liga-Zusätze in Klammern am Titelende (z. B. `" (BKA E)"` aus `myTischtennis.de`-Updates) werden in `generateStableEventId` (`useMatchLineupMatrix.ts` & `api/calendar.ts`) automatisch bereinigt, damit bestehende `match_lineups`-Verknüpfungen stabil bleiben.
    *   **⚠️ Zwingende Vercel-Abhängigkeit:** Sowohl der eingehende Sync-Proxy (`api/ics-proxy.ts`) als auch der ausgehende Abo-Server (`api/calendar.ts`) sind **Vercel Serverless Functions** (`vercel.json`). Sie funktionieren **nur solange die App über Vercel bereitgestellt wird** (oder lokal mit `vercel dev` läuft). Auf einem reinen Static-Webspace ohne Vercel-Backend (oder lokal unter reinem `npm run dev`) stehen `/api/ics-proxy` und `/api/calendar` nicht zur Verfügung; der ICS-Sync fällt dort zwar automatisch auf die Browser-Notfallkette (`AllOrigins` → `CodeTabs` → `Direkt`) zurück, wird bei Cloudflare-geschützten Servern wie `mytischtennis.de` oder strengen Firewalls jedoch häufig blockiert.

### 8. Soft-Delete (Trash), Admin-Löschschutz & Papierkorb-Governance
Gelöschte Elemente (Agenda-Punkte, Aufgaben) werden nicht sofort physisch aus der Datenbank entfernt, sondern erhalten den Status `TRASH` (auch bei `progress === 100` bleibt `TRASH` strikt erhalten) sowie `deletedAt` und `deletedBy`. Dabei gelten vier eiserne Governance-Regeln:
* **1. Exklusives Admin-Löschrecht für Aufgaben (`AUFGABE`):** Offene (`< 100 %`), bereits zugewiesene oder aus einer Vorsitzung vererbte (`baseItemId`) Aufgaben dürfen weder in der Sitzungs-Agenda noch in der Aufgabenliste von normalen Nutzern in den Papierkorb verschoben werden. Dieses Recht liegt **exklusiv beim Admin** (`roleProfileId === 'pro-admin'`). Normale Nutzer setzen Aufgaben bei Erledigung stattdessen auf `100 % (Erledigt)`.
* **2. Container-Kaskade (Kein Waisen-Müll):** Wird ein Oberpunkt in den Papierkorb verschoben (`moveToTrash`), wiederhergestellt (`restoreFromTrash`) oder endgültig gelöscht (`deleteTask`), wandern automatisch alle dazugehörigen Unterpunkte desselben Meetings (`collectEventDescendants`) mit.
* **3. Unantastbarkeit abgeschlossener Protokolle:** Abgeschlossene Sitzungen (`status === 'ABGESCHLOSSEN'`) sind im Store gegen Lösch- und Sortier-Operationen gesperrt. Wird ein geklonter Punkt in einer *aktuellen* Sitzung gelöscht, bleibt sein historischer Vorfahre (`isHistorical: true`) im versiegelten Protokoll der Vorsitzung völlig unberührt.
* **4. Papierkorb-Sichtbarkeit & Archiv-Rückführung:** Im Papierkorb (`viewCategory === 'trash'` bzw. `OrphanCleanupModal`) werden gelöschte Elemente niemals durch Personen-, Status- oder Zeitfilter verschluckt. Auch Elemente, die aus einem archivierten Projekt im Papierkorb gelandet sind, bleiben dort für den Admin sichtbar: Nur der Admin (`canDeleteAnyItem` / `pro-admin`) darf den Papierkorb endgültig leeren (`deleteTask`) oder entscheiden, ein Element per `restoreFromTrash` wieder zurück in das (aktive oder archivierte) Projekt zu schieben.

### 9. Desktop Power-Features (1-Zeilen-Toolbar, Inline-Editoren & Familien-Klammer)
Für ein blitzschnelles, platzsparendes Arbeiten am Desktop wurden Power-Features integriert:
* **Einklappbarer Sitzungs-Header (`EventDetailHeader`):** Zeigt Titel und Status ohne Umbruch in einer sauberen Kopfzeile; Metadaten, Beschreibung und Umfragen lassen sich per Klick ein- und ausklappen (`localStorage`-persistiert unter `papa_event_header_collapsed`).
* **Konsolidierte 1-Zeilen-Agenda-Toolbar (`EventAgendaList`):**
  * *Links:* Intelligente Suche (klappt bei ausgewählter Zeile und leerem Suchfeld automatisch zur kompakten Lupe `[🔍]` zusammen), `[++ Punkt]` (neuen freien Punkt am Ende anfügen) sowie die direkten Zeilen-Werkzeuge (Neuer Punkt darunter, Ein-/Ausrücken, Pfeile, Details, Löschen).
  * *Rechts:* Detailstufen-Umschalter `[ S | M | X ]` (`S` = nur Hauptpunkte, `M` = inkl. Unterpunkte, `X` = alle Notizen/Kommentare aufgeklappt), `[ ▽ ]` Filter-Popover, `[ 🔧 ]` Hierarchie-Reparatur, `[ 🖨️ ]` Druckansicht, `[ 📜 Protokolle ]`, `[ Agenda veröffentlichen / Sitzung starten ]` und `[ < Vorlagen ]`.
* **Native Rechtsklick-Kontextmenüs (`RowContextMenu`) & Inline-Editoren (`InlineEditors`):** Bearbeitung von Titeln, Beschreibungen und Dauer direkt in der Liste. Ein Klick auf eine andere Zeile (`onClickCapture`) schaltet den Fokus sofort um.
* **Volltext- & Ähnlichkeitssuche:** Filtert den Baum in Echtzeit; Treffer in Titeln oder Notizen (`RichText`) werden visuell gelb (`<mark>`) hervorgehoben.
* **Warm-Amber Familien-Klammer & Selbstheilende Hierarchie-Sortierung:**
  * Oberpunkte mit Unterpunkten (`6.`) und ihre zugehörigen Unterpunkte (`6.1`, `6.2`) werden über eine durchgehende **Warm-Amber Familien-Klammer (`amber-500` / `amber-400`)** am linken Rand sowie eine durchgehende vertikale/horizontale Baum-Leitlinie visuell zu einer Einheit verbunden.
  * **Kräftiges Blau (`blue-600`)** ist exklusiv für die aktuell fokussierte Zeile (`isSelected`) reserviert, sodass Fokus und Familien-Zugehörigkeit auf den ersten Blick unterscheidbar sind.
  * Beim Verschieben eines Oberpunkts per Pfeiltasten (`moveAgendaItem`) wandert dessen gesamter Unterbaum (`collectSubtreeIds`) geschlossen mit. Sollte eine Reihenfolge in der Datenbank jemals verschoben sein, heilt die Agenda-Ansicht die Hierarchie automatisch (`repairEventAgendaOrder`).

### 10. Mitglieder-Self-Service, Magic-Link & Stammdaten
* **Passwortloser Login (Magic-Link), Auto-Provisioning & E-Mail-Auth:** Nutzer können sich per E-Mail/Passwort oder passwortlos per E-Mail-Magic-Link (`sendMagicLink`) anmelden. Lässt ein berechtigtes Mitglied beim ersten Login das Passwortfeld leer, legt die App den Firebase-Auth-Account im Hintergrund automatisch an (`isSilentProvisioning`) und versendet sofort den Link zum Festlegen des Passworts.
* **"Mein Profil" (Self-Service):** Mitglieder können ihre Kontaktdaten (Telefon, Adresse, E-Mail der Eltern, etc.) sowie ihre DSGVO-Einstellungen jederzeit selbstständig in der App aktualisieren.
* **Geburtstags- & Ehrungs-Radar im Dashboard (`DashboardCelebrationsWidget.tsx` & `EhrungenTab.tsx`):** Für Berechtigte mit `viewEhrungen` (unter Wahrung von `viewJugend`) zeigt das Dashboard proaktiv anstehende Geburtstage (Standard 7 Tage), runde Geburtstage & Vereinsjubiläen (Standard 30 Tage) sowie einen konfigurierbaren Rückblick (Standard 3 Tage) an – inklusive 1-Klick-Sprung zu den Kontaktdaten in `MitgliederTab.tsx` und direktem WhatsApp-Glückwunsch-Button mit Poka-Yoke-Schutz (Zukunfts-Warnung & automatischer „nachträglich“-Modus) sowie pro User in Firestore synchronisierten persönlichen Grußtext-Vorlagen (`celebrationTemplates` auf `User`). Im Reiter `EhrungenTab.tsx` stehen kommende Ehrentage dank `Nächste zuerst`-Sortierung sofort oben.
* **Transparenz nach Art. 15 DSGVO:** Nutzer haben jederzeit vollen Lese-Zugriff auf die vom Verein über sie gespeicherten Stammdaten (Name, App-Alias, Mitgliedsstatus, Geburts- und Eintrittsdatum).
* **Auto-Benachrichtigungen:** Ändert ein Mitglied seine Kontaktdaten im Self-Service, generiert das System automatisch eine In-App-Erinnerung (Aufgabe) an alle Vorstandsmitglieder (Recht: `manageMitglieder`), damit diese die Daten in externen Systemen (Kasse, DTTB) synchronisieren können.
* **Login-Sicherheit:** Das primäre E-Mail-Feld ist im Self-Service gesperrt (Read-Only), um die unzerstörbare Brücke zum Firebase-Authentication-Login zu garantieren.

### 11. Backup & Restore (Sicherung & Staging)
* **Vollständiger Export:** Mit einem Klick können Administratoren alle 12 operativen Kern-Collections (`users`, `helpers`, `groups`, `teams`, `role_profiles`, `events`, `calendar_events`, `calendar_subscriptions`, `match_lineups`, `event_poll_responses`, `agenda_items`, `team_pins`) als strukturierte `.json`-Datei exportieren (iCloud/Mac kompatibel).
* **Täglicher Reminder:** Konfigurierbare 12:00-Uhr-Erinnerung (`receiveBackupReminder`) im Dashboard, falls am aktuellen Tag noch kein Backup auf dem Gerät durchgeführt wurde.
* **Restore & Staging (2 Modi):** 
  * *Merge:* Aktualisiert und ergänzt bestehende Daten.
  * *Wipe & Replace (1:1 Spiegel):* Leert die Zieldatenbank komplett vor dem Import. Ideal, um eine Testumgebung (Staging) exakt mit den Produktivdaten zu überschreiben.
* **Auth-Brücke:** Da Benutzerzuweisungen in PapaToDo bei der Anmeldung über die E-Mail-Adresse validiert werden, funktioniert ein Datenbank-Klon auch dann nahtlos, wenn die Testumgebung völlig neue Firebase-Auth-UIDs verwendet.

### 12. Vereins-Arcade (Pausen-Spiele: Sudoku & MaxBlock)
Ein integriertes, 100 % offline-fähiges Gamification-Modul für Sitzungspausen, Auswärtsfahrten und Wartezeiten in der Sporthalle:
* **Direkt-Einstieg & Öffentliche Gast-Route (`/pause`):**
  * *Für eingeloggte Nutzer:* Direkter `🎮 Spiele`-Button oben rechts auf dem Startbildschirm (`WelcomeDashboard.tsx`) sowie Doppelklick auf das „PapaToDo“-Logo in der Desktop-Sidebar oder das Home-Icon (`Start`) in der mobilen Navigation (`AppLayout.tsx`). Für Einsteiger ohne eigenen Eintrag startet die Hall of Fame dezent eingeklappt; Wettkampf-Spieler können optional einen 3-stufigen **Rang-Alarm auf der Startseite** (`Aus | Podium 1–3 | Top 10`, `arcadeRankAlarm.ts`) einschalten.
  * *Für Gäste ohne Login:* Doppelklick auf das PapaToDo-Logo auf der Login-Maske (`LoginView.tsx`) öffnet die öffentliche Route `/pause` außerhalb des `AuthGuard`. Fehlende Firestore-Berechtigungen im Gast-Modus werden per Poka-Yoke sanft abgefangen, sodass Gäste jederzeit lokal und offline spielen können.
  * *Live-Turniertitel:* Über das Firestore-Dokument `settings/arcade` (`sudokuTitle`) können Admins den Turniernamen in der Kopfzeile live für alle Teilnehmer anpassen.
* **Spiel 1: Vereins-Sudoku (`src/features/Sudoku/`):**
  * **Modi & Schwierigkeiten:** `🏆 Rangliste` (Ranked) und `🧘 Üben` (Practice mit optional einblendbarer Stoppuhr) in 4 Stufen (`Leicht`, `Mittel`, `Schwer`, `Experte`).
  * **Komfort- & Strategie-Werkzeuge:** Notiz-Modus (Bleistift inkl. Zwillings-/Snyder-Notizen in Blau; optional im Pause-Menü auf **2-Reihen-Direkt-Notizen** umschaltbar mit räumlich getrennter Zahlen-/Notizleiste und automatischem Gelb-Such-Schutz nach Notiz-Eingabe), Gelb-Highlighting gleicher Zahlen, zuschaltbare Zeilen- und Spalten-Memos für noch fehlende Ziffern, Tipp-Funktion (`💡 +600s` Strafzeit), Konflikt-Erkennung (`❌ +60s` Strafzeit) und Lern-Coach (`🎓 Coach`).
  * **Rettungsring (`handleRescue` / `rescueGame`):** Prüft das gesamte Brett auf falsch gesetzte Zahlen, zeigt vorab die genaue Fehleranzahl und Zeitstrafe (`+60s` pro Fehler) in einer Sicherheitsabfrage an und wischt alle falschen Einträge auf Wunsch vom Brett.
  * **Tischtennis-Gamification & Nachträgliches Speichern (`scoreEvaluator.ts`):** Berechnet nach dem Sieg den aktuellen Rang sowie den hypothetischen Rang ohne Strafsekunden (`rawRank` – *„Was-wäre-wenn“-Motivator*) mit Tischtennis-Sprüchen (*„Matchball verwandelt!“*, *„Kantenball ins Glück“*). Schafft ein Spieler im entspannten Übungsmodus ohne Pause eine Top-10-Zeit, bietet die App das **nachträgliche Eintragen in die Hall of Fame (`handleRetroactiveSave`)** an.
* **Spiel 2: MaxBlock (`src/features/MaxBlock/`):**
  * **Block-Puzzle-Engine:** Klassisches 10×20 Spielfeld mit fairem 7-Bag-Zufallsgenerator, 3er-Stein-Vorschau, sanft abgestimmter Fallgeschwindigkeits-Kurve und optionalem Ghost-Piece im Übungsmodus.
  * **4 Schwierigkeitsstufen inkl. Experten-Stepper:** `Leicht` (Start-Level 1), `Mittel` (Level 5), `Schwer` (Level 10) und `Experte` (frei wählbares Start-Level zwischen 11 und 50 per `+/-` Stepper, gespeichert im `localStorage`).
  * **Dual-Steuerung (Touch & Desktop):** Maßgeschneiderte Zwei-Zonen-Touch-Steuerung für Smartphones (linke Bildschirmhälfte tippen = Stein drehen; rechte Hälfte wischen = horizontal bewegen / Soft-Drop; Doppeltipp rechts = augenblicklicher Hard-Drop) sowie volle Tastatur-Steuerung (Pfeiltasten/WASD + Leertaste).
  * **Rekorde & Hall of Fame (`maxBlockScoreEvaluator.ts`):** Speichert den persönlichen Bestwert lokal (`maxBlock_local_pb`) und bewertet Spiele nach `Score > Level > Lines` mit dynamischen Vereinstiteln (*„Vereinsmeister“*, *„Podest-Stürmer“*, *„Kreisliga-Legende“*, *„Block-Experte“*).
* **Saison-Archivierung & faire Hall-of-Fame-Regel (`createArcadeSlice.ts`):** In der öffentlichen `🏆 Vereins-Top 10` zählen pro Spieler maximal seine **3 besten** Ergebnisse (damit die Top 10 vielfältig bleibt), während jeder Spieler unter `👤 Meine Top 10` seine 10 persönlichen Bestwerte pro Disziplin einsehen und verwalten kann (ältere eigene Läufe ab Platz 11 werden beim Verbessern automatisch in Firestore bereinigt; der Listener lädt nur `isArchived == false`). Admins können die Hall of Fame für einzelne Sudoku-Schwierigkeitsgrade oder für MaxBlock zurücksetzen (`resetSudokuSeason` / `resetMaxBlockSeason`), wobei alte Rekorde per `writeBatch` mit `isArchived: true`, `archivedAt` und `archivedBy` archiviert werden.

---

## 🔒 TEIL 5: Berechtigungskonzept & Rollen (RBAC)

Jeder Nutzer in PapaToDo bekommt ein Rollen-Profil (`RoleProfile` in Collection `role_profiles`, z.B. "ADMIN", "Vorstand", "Bereichsleiter", "Mannschaftsführer / Trainer", "Mitglied"), welches über ein striktes Flag-System (`RolePermissions` in `src/core/types/models.ts`) abgesichert ist:

* **Ansichts-Rechte (Navigation & Module):** `viewDashboard`, `viewEvents`, `viewTasks`, `viewCalendar`, `viewUsers`, `viewReports`, `viewReminders`, `viewTemplates`.
* **Admin- & Struktur-Rechte:**
  * `viewAppUsers`: Darf App-Nutzer (`users`) sowie Rollenprofile verwalten (Schreibrecht für Rollen ist an `viewAppUsers` gekoppelt).
  * `viewRoles`: Reines Lese-Recht für die Rollen-Matrix.
  * `manageMitglieder`: Darf Mitglieder/Helfer (`helpers`) und Teams anlegen/bearbeiten, erhält Self-Service-Änderungsmeldungen und sieht alle Mitgliederstatus-Gruppen.
  * `manageEvents`: Darf Sitzungen anlegen, Agenden veröffentlichen und Protokolle schließen.
  * `manageCalendarSetup`: Darf externe ICS-Feeds abonnieren, bearbeiten und Kalender-Strukturen verwalten.
  * `viewTeamPins` / `manageTeamPins`: Steuert Lese- und Schreibzugriff auf den Wettkampf-Tresor.
  * `deleteAnyItem`: Darf beliebige Punkte/Aufgaben endgültig löschen bzw. den Papierkorb bereinigen (ergänzt durch den exklusiven Admin-Schutz `roleProfileId === 'pro-admin'` beim Löschen offener/zugewiesene/vererbter Aufgaben).
* **DSGVO- & Datenschutz-Firewalls:**
  * `viewEhrungen`: Darf das Jubiläums-Radar einsehen UND fungiert (zusammen mit `manageMitglieder`) als strikte Store-Firewall für die Einsicht in Daten passiver Mitglieder (`memberStatus === 'PASSIV'`).
  * `viewJugend`: Strikte Store-Firewall (zusammen mit `manageMitglieder`) für den DSGVO-konformen Schutz von Minderjährigen-Daten (`memberStatus === 'JUGEND'`).
  * `viewAllReminders`: Erlaubt die Einsicht in alle Erinnerungen (ohne dieses Recht sieht ein Nutzer nur seine eigenen Erinnerungen).

*Nutzer ohne entsprechende Schreibberechtigungen verbleiben in der Read-Only (Leser) Ansicht.*

---

## 🗄️ TEIL 6: Datenmodell (NoSQL Firestore) & Relational Keys

Die Datenbank ist flach (flat-hierarchy) aufgebaut. Um die App-Logik (Klonen, Historie, Container) zu steuern, nutzen wir ein striktes Set an relationalen Schlüsseln (Foreign Keys).

**Domain-Language (Das Lexikon der Nutzer):**
Um Verwirrung in der UI und Logik zu vermeiden, gibt es eine strikte Trennung:
* **App-Nutzer (Collection: `users`):** Das sind die "Macher" (Vorstand, Teamleitung). Ein Nutzer ist **nur dann** ein echter "App-Nutzer", wenn er ein offizielles `amt` hat ODER über sein Profil (`roleProfileId`) administrative Rechte (z.B. `manageEvents`, `viewTasks`) besitzt. Nur sie haben Zugriff auf ToDo-Boards, erhalten ToDo-Zuweisungen (`assigneeUserIds`) und sehen Planungs-Sitzungen in ihrem Dashboard.
* **Mitglieder & Helfer (Collection: `helpers`):** Das ist die breite Vereins-Basis. Sie haben Felder wie `teamIds` oder `memberStatus`. Wenn sich ein Helfer in die App einloggt, bleibt er für das System ein "purer Helfer" (Rolle `Mitglied`). Das UI (Dashboard) blendet für diese Nutzer alle ToDo-Container und Sitzungen restlos aus, da sie weder Vorstands-ToDos abarbeiten können, noch zu internen Sitzungen geladen werden. Sie werden lediglich für Dienste, Aufstellungen oder Umfragen via `helperIds` / `teamIds` eingeteilt.

**Das Data-Dictionary (Die Beziehungs-Logik):**
* **`eventId` (Die Sitzungs-Zuordnung):** Verbindet ein `AgendaItem` mit einem `Event`. Ist dieses Feld leer (`null`/`undefined`), handelt es sich um eine freie "Backlog"-Aufgabe ohne festen Sitzungs-Kontext. Ist es gesetzt, teilt das Item den Lebenszyklus dieser Sitzung.
* **`seriesId` (Die Event-Blutlinie):** Wenn ein Event (Sitzung) abgeschlossen und für das nächste Meeting geklont wird, ändert sich seine `id`. Die `seriesId` bleibt jedoch über alle Generationen hinweg konstant (sie entspricht der `id` des allerersten Meetings der Serie). Dadurch können Projekttitel jederzeit geändert werden, ohne dass die Protokoll-Historie zerreißt.
* **`baseItemId` (Die Aufgaben-Blutlinie):** Der "Ghost-Scanner"-Schlüssel für Aufgaben und Routinen. Wird eine Aufgabe ins nächste Meeting geklont oder durch eine Routine neu erschaffen (Respawn), erhält sie zwingend eine neue `id`. Die `baseItemId` bleibt jedoch immer identisch zum Ursprungs-Item. Daran erkennen Zähler (wie `completedCount`) und Filter, dass es sich um dieselbe Aufgabenfamilie handelt, selbst wenn der Titel mutiert.
* **`isSubItem` & `parentItemId` (Die Container-Hierarchie):** Steuert die Verschachtelung. Ein Unterpunkt hat `isSubItem: true`. Seine `parentItemId` MUSS zwingend auf die *aktuelle* `id` des Oberpunkts zeigen (niemals auf dessen `baseItemId`!). Beim Klonen eines Containers erhalten Boss und Kinder neue IDs, und die `parentItemId` der Kinder wird vom Code sofort auf die neue ID des geklonten Bosses aktualisiert. Waisenkinder sind streng verboten.

**Alle Firestore-Collections (12 operative Kern-Collections + Arcade-Collections):**
1. `users`: App-Benutzerprofile (Vorstand/Funktionäre), verknüpft über E-Mail / Firebase Auth-ID.
2. `helpers`: Vereinsmitglieder & Helfer inkl. DSGVO-Status, Kontaktdaten, `memberStatus` und `teamIds`.
3. `groups`: Ämter & Arbeitsgruppen (z.B. "Festausschuss").
4. `teams`: Mannschaften inkl. Stammkader (`defaultLineupHelperIds`), Captains (`captainHelperIds`), Logistik-Flags, Heimhalle (`homeArenaAddress`), Rundenstand (`appliedRankingPeriod`) sowie optionalem Flag `isGroupOnly` für reine Verteiler-/Erinnerungs-Gruppen ohne Spielbetrieb.
5. `role_profiles`: Berechtigungs-Matrix (Templates für Nutzerrechte).
6. `events`: Sitzungen, Meetings und Projekte (Header-Daten inkl. optionaler `pollConfig`).
7. `agenda_items`: Jeder Punkt, jede Aufgabe, jeder Beschluss und jede Vorlage (`VORLAGE` / `isTemplate`) einer Sitzung (`templates` werden per Query aus `agenda_items` geladen).
8. `calendar_events`: Interne Kalender-Einträge und Dienste (inkl. optionaler `pollConfig`).
9. `calendar_subscriptions`: Abonnierte externe ICS-Feeds inkl. gecachter Events (`cachedEvents`) und Sync-Diagnose (`lastSyncedAt`, `lastSyncAttemptAt`, `lastSyncBy`, `lastSyncError`).
10. `team_pins`: Der Passwort- & Wettkampf-Tresor.
11. `match_lineups`: Schatten-Akten (Overrides) für dynamische Aufstellungs-Matrizen, Verfügbarkeiten und Fahrtdienste an Spieltagen.
12. `event_poll_responses`: Schatten-Akten für Abstimmungen und RSVP (WhatsApp-Style).
13. `arcade_scores` *(Vereins-Arcade)*: Highscore- und Hall-of-Fame-Einträge (`ArcadeScore`) für `SUDOKU` (Zeit, Schwierigkeitsgrad) und `MAXBLOCK` (Score, Level, Lines) inkl. Saison-Archivierungs-Flags (`isArchived`, `archivedAt`, `archivedBy`).
14. `settings` *(Dokument `arcade`)*: Globale Live-Konfiguration für den Turniertitel (`sudokuTitle`) der Pausen-Spiele.

---

## 🛡️ TEIL 7: DSGVO, Datenschutz & Abgrenzung

Die App ist streng nach dem Grundsatz *Privacy by Design* und den Vorgaben der europäischen Datenschutzgrundverordnung (DSGVO) aufgebaut:

*   **Digitaler Clickwrap:** Beim ersten Login (oder nach einer Aktualisierung der Richtlinien in `src/config/dsgvoConfig.ts`) muss jeder Nutzer aktiv der App-Sichtbarkeit zustimmen oder diese ablehnen. 
*   **Lückenloser Audit-Trail:** Jede DSGVO-Entscheidung wird mit einem präzisen Zeitstempel (`consentConfirmedAt`), der Version (`dsgvoConsentVersion`) und dem Akteur (`USER` oder `ADMIN`) manipulationssicher in der Datenbank protokolliert. Zusätzlich können Papier-Einwilligungen (`hasWrittenDsgvoConsent`) und Jugend-Unbedenklichkeitsbescheinigungen (`hasYouthWorkClearance`) dokumentiert werden.
*   **Opt-In Sichtbarkeit:** Lehnt ein Nutzer die Sichtbarkeit ab, werden seine Kontaktdaten für andere einfache Nutzer strikt geschwärzt (Read-Only Firewall in `createUserSlice.ts`). Die App bleibt für ihn jedoch vollumfänglich nutzbar (den eigenen Datensatz sieht man immer ungeschwärzt).
*   **Admin-Override & Reset:** Admins können analog vorliegende (papierhafte) Zustimmungen im System erfassen oder den DSGVO-Status eines Mitglieds komplett zurücksetzen, um bei dessen nächstem Login einen neuen Clickwrap zu erzwingen.
*   **Einfacher Widerruf:** Die DSGVO-Zustimmung kann vom Nutzer jederzeit mit einem Klick über das eigene Profil widerrufen oder nachträglich erteilt werden (Art. 7 Abs. 3 DSGVO).
*   **Passiv- & Jugend-Mitglieder-Firewall:** Aus DSGVO- und Jugendschutz-Gründen werden im `useClubStore` (`createUserSlice.ts`) zwei harte Filterstufen reaktiv durchgesetzt:
    1. Passive Mitglieder (`memberStatus === 'PASSIV'`) werden komplett herausgefiltert, sofern der Nutzer weder `viewEhrungen` noch `manageMitglieder` besitzt.
    2. Jugendliche (`memberStatus === 'JUGEND'`) werden komplett herausgefiltert, sofern der Nutzer weder `viewJugend`, `manageMitglieder` noch eine aktive Mannschaftsführer-Rolle (`captainHelperIds`, für den Spielbetrieb erforderlich; Passiv-Schutz und Kontaktdaten-Schwärzung ohne Clickwrap bleiben aktiv) besitzt.
    Diese Filterung darf niemals in die UI-Schicht verlagert werden, um unbeabsichtigte Datenlecks zu verhindern.
*   **Ehrungen & Mitgliedsdaten:** PapaToDo ist KEINE vollumfängliche Vereinsverwaltung (dafür gibt es WISO, SPG etc.). Das Tab "Ehrungen" dient *nur* dem Jubiläums-Radar (z.B. "Wer hat dieses Jahr 25-jähriges?"), damit der Vorstand frühzeitig reagieren kann.
*   **Umgebungs-Trennung (Prod vs. Staging):** Produktiv- und Testdatenbanken werden sauber über separate Firebase-Projekte (`.env.development`, `.env.local`, `.env.production`) getrennt und können über den Backup/Restore-Service (`wipe`-Modus) gespiegelt werden.

---

## 📂 TEIL 8: Vollständiges Datei-Lexikon (Orientierung)

### Root & Infrastruktur
* `.gitignore`, `eslint.config.js`, `package.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vercel.json`, `vite.config.ts`, `firestore.rules`: Standard Vite/Node, TypeScript, Firestore-Security und Vercel Deployment-Konfigurationen.
* `api/calendar.ts`: Serverless Vercel Function (Backend, Region `fra1`) zum Generieren und Ausliefern des ausgehenden `.ics` Vereinskalender-Feeds (`webcal://` / `https://`) für Apple, Google & Outlook – unterstützt dynamische Filterung (`?filters=manual,dienste,<subId>...`) sowie persönliche Einsatz-Abos (`?onlyMy=1&email=...`) inklusive gecachter externer Abo-Termine (**erfordert Vercel-Hosting**).
* `api/ics-proxy.ts`: Serverless Vercel Function (Backend, Region `fra1` Frankfurt) als eigener, SSRF-geschützter Server-Proxy zum sekundenschnellen Abrufen externer `.ics` Kalender-Feeds (umgeht Browser-CORS-Sperren und Cloudflare-Blockaden auf `mytischtennis.de`; **erfordert Vercel-Hosting**).

### Core, Config, Services & State Management (Store)
* `src/config/dsgvoConfig.ts`: Zentrale Konfiguration und Versionierung der DSGVO-Einwilligungstexte.
* `src/core/types/models.ts`: SSOT TypeScript Typendefinitionen für alle Datenmodelle (inkl. `ArcadeScore`, Ranglisten-Felder und `CelebrationTemplates`).
* `src/core/types/shared.ts`: Gemeinsame Result-Wrapper-Typen (`Result<T>`, `AsyncResult<T>`).
* `src/services/firebase.ts`: Firebase & Firestore Initialisierung inkl. IndexedDB Multi-Tab-Offline-Cache (`persistentLocalCache`, `persistentMultipleTabManager`) und `experimentalForceLongPolling`.
* `src/services/DataProcessor.ts`: Zentrale Firestore Lese-/Schreib-Engine inkl. `sanitizeForFirestore` und abwärtskompatibler Lazy-Schema-Migration.
* `src/services/backupService.ts`: Backup & Restore Logik für alle 12 operativen Kern-Collections (JSON-Export, Chunked Batch-Writes, 12:00-Uhr-Reminder).
* `src/store/useClubStore.ts`: Der Master-Zustand (Zustand Store mit `persist`-Middleware für 0ms Cold-Start).
* `src/store/slices/*`: Modulare Store-Fragmente:
  * `createArcadeSlice.ts` (Single-Listener für `arcade_scores`, Sudoku- & MaxBlock-Highscores, Saison-Archivierung), `createAuthSlice.ts` (Auth, Magic-Link, Silent-Account-Provisioning & vollständiger Listener-Cleanup beim Logout), `createCalendarSlice.ts`, `createEventPollSlice.ts` (Abstimmungslogik), `createEventSlice.ts`, `createMatchLineupSlice.ts` (Schatten-Akten & Optimistic Updates), `createTaskSlice.ts`, `createTeamPinsSlice.ts`, `createTeamSlice.ts`, `createTemplateSlice.ts`, `createUserSlice.ts`.

### Features & UI Components

* **Admin (`src/features/Admin/`):** `OrphanCleanupModal.tsx` (Papierkorb-Verwaltung und Soft-Delete Cleanup).
* **Auth & Datenschutz (`src/features/Auth/`):** `AuthGuard.tsx`, `LoginView.tsx` (inkl. Logo-Doppelklick-Easter-Egg auf `/pause`), `DsgvoClickwrap.tsx`.
* **Dashboard (`src/features/Dashboard/`):** 
  * `DashboardView.tsx`, `WelcomeDashboard.tsx` (Rollenbasierte Kommandozentrale mit `Nach Themen | Nach Datum`-Umschaltung, 1-Klick-Schnellfilter im Kompass & Schwarzes Brett).
  * `hooks/useDashboardData.ts` (Daten-Beschaffer inkl. Geburtstags- & Ehrungs-Berechnung), `utils/bulletinService.ts` (Schwarzes Brett über `settings/bulletin` mit Zeitraum, Status-Zielgruppe & `localStorage`-Gelesen-Speicher).
  * `components/`: `DashboardBulletinWidget.tsx` & `BulletinEditorModal.tsx` (Schwarzes Brett inkl. „Mehr lesen“-Modal, Termin-/App-Verlinkung & Admin-Verwaltung über `viewAppUsers`), `DashboardCelebrationsWidget.tsx` (Geburtstags- & Ehrungs-Radar mit Poka-Yoke WhatsApp-Glückwünschen & persönlichen Grußtext-Vorlagen), `DashboardChronologicalView.tsx` (Chronologische Tages-Timeline inkl. Aufgaben-Toggle & Schnellfilter), `DashboardEventsWidget.tsx`, `DashboardServicesWidget.tsx`, `DashboardSessionsWidget.tsx`, `DashboardTasksWidget.tsx`.
* **Events & Kalender (`src/features/Events/`):** 
  * `CalendarView.tsx` (Haupt-Kalender-Hub inkl. dynamischem `webcal://`-Abo-Generator und Einsatz-Highlighting in der Monats-/Wochen-/Tagesansicht).
  * `components/CalendarMonthGridView.tsx` (Rollierendes 5-Wochen-Monatsgitter mit durchgehenden Mehrtages-Balken für Ferien, 1-Tages-Feiertags-Korrektur, Einsatz-Highlighting und `🏠`/`🚗`-Badges).
  * `components/CalendarListView.tsx` (Listen- & Agenda-Ansicht für Termine/Dienste inkl. Admin-Cockpit, SmartLogistics, Einsatz-Highlighting und LocalStorage-Persistenz).
  * `components/CalendarAgendaView.tsx` (Eigenständiger Spielplan im Karten-Look mit Sticky-Toolbar-Filter, Einsatz-Highlighting und LocalStorage-Persistenz).
  * `components/EventPollWidget.tsx` (Live-Abstimmungen in Terminen und Agenden) & `components/EventPollStatsPanel.tsx` (Admin-Rückmelde-Statistik nach Aktiv/Jugend/Passiv inkl. „Noch gar nicht beteiligt“, Antwort-Optionen, Name-/Ranglisten-Sortierung, Direkt-Kontakt & WhatsApp-Zwischenablage-Export).
  * `EventDetailView.tsx`, `ProtocolEditor.tsx`, `EventsView.tsx`, `EventAgendaList.tsx` (1-Zeilen-Toolbar mit Smart-Search & `[ S | M | X ]`), `EventDetailHeader.tsx` (einklappbarer Header), `EventTemplateSidebar.tsx`, `PublicCalendarEmbed.tsx`.
  * Modals in `src/features/Events/`: `CalendarBulkEventModal.tsx`, `CalendarEventFormModal.tsx`, `CalendarExportModal.tsx`, `CalendarIcsDetailModal.tsx`, `CalendarSubscriptionModal.tsx`, `EventFormModal.tsx`.
  * `hooks/useCalendarEvents.ts` (Daten-Mapping & persönliche Einsatz-Erkennung `isMyAssignment` / `myAssignmentIcons`).
* **Help (`src/features/Help/`):** `HelpView.tsx` (Integriertes Handbuch mit Leitfaden zu Filtern, Rollen und Admin-Cockpit).
* **Layout (`src/features/Layout/`):** `AppLayout.tsx` (Responsive Shell, Navigation, Live-Badges, Backup-Reminder-Banner & Arcade-Easter-Egg-Trigger).
* **Vereins-Arcade: Sudoku (`src/features/Sudoku/`):**
  * `components/`: `SudokuView.tsx` (Lobby, Modus-/Schwierigkeitswahl, Pause-Menü inkl. Eingabe-Modus-Umschalter `1 Reihe | 2 Reihen`, Live-Turniertitel, Lern-Coach-Banner & Wechsel Rangliste→Üben), `SudokuBoard.tsx` (9×9 Grid inkl. Zeilen-/Spalten-Memos, blauem Notiz-Modus-Rahmen, 2-stufigem Fokus im 2-Reihen-Modus & Coach-Markierungen), `SudokuControls.tsx` (1-Reihen-Standard oder 2-Reihen-Direkt-Notizen mit Werkzeugleiste als Puffer, Tipp/`🎓 Coach` & Rettungsring), `SudokuLeaderboard.tsx` (Top-10 Hall of Fame, Sticky-Rank & Admin-Saison-Reset), `SudokuWinScreen.tsx` (Sieger-Overlay & nachträgliches Speichern). Externe Spiele-Gäste werden getrennt im Admin-Tab `Spieler` (`pro-arcade`) verwaltet und erscheinen weder im Vorstand noch in Vereinslisten.
  * `hooks/useSudokuGame.ts` (Sudoku-Engine, Konflikt- & Sofort-Lösungsfehlerprüfung im `🧘 Üben`-Modus, Notiz-Bereinigung, Timer/Strafzeiten, Coach-/Snyder-Helfer & `rescueGame`).
  * `utils/`: `scoreEvaluator.ts` (Tischtennis-Gamification, Medaillen-, `rawRank`-Berechnung & Hall-of-Fame-Sperre bei Coach-/Fehlernutzung im Üben-Modus), `sudokuCoach.ts` (Regelbasierter Lern-Coach für 10 Strategien mit Snyder-First-Stufenfolge: Singles → Snyder-Paare/Pointing → Voll-Kandidaten für Claiming, Naked/Hidden Pair, X-Wing, Naked/Hidden Triple & XY-Wing inkl. visueller Sperr-Linien & aufklappbarer Strategie-Erklärung).
* **Vereins-Arcade: MaxBlock (`src/features/MaxBlock/`):**
  * `components/`: `MaxBlockView.tsx` (Lobby, Schwierigkeitswahl inkl. Experten-Level-Stepper, Steuerungs-Konfiguration in Lobby & Pause-Menü, Game-Over-Auswertung & Score-Speicherung), `MaxBlockBoard.tsx` (10×20 Spielfeld & Ghost-Piece), `MaxBlockControls.tsx` (Zwei-Zonen-Touch- & Tastatur-Steuerung mit Achsen-Sperre, 2×/3×/Aus-Tipp-Drop, Wisch-Modus & Zonen-Tausch), `MaxBlockLeaderboard.tsx` (Top-10 Hall of Fame nach `Score > Level > Lines`).
  * `hooks/useMaxBlockGame.ts` (Block-Engine, Kollisionsprüfung, Rotation mit Wall-Kick, Hard-Drop & Level-Kurve).
  * `utils/`: `blocks.ts` (Tetromino-Formen, Farben & 7-Bag-Generator), `maxBlockScoreEvaluator.ts` (Rang-, Medaillen- & Titel-Auswertung).
* **Reminders (`src/features/Reminders/`):** 
  * `RemindersView.tsx` (WhatsApp-Kommandozentrale, Meine/Verein-Filter & Historien-Modus).
  * `components/ReminderCard.tsx` (Karten-UI inkl. Snooze, Audit-Banner & „Wieder aktivieren“).
  * `hooks/useRemindersData.ts` (Daten-Aggregation, WhatsApp-Text- & Auto-Kader-Generator, Mitternachts-Schranke, Überfälligkeits-Logik & Historien-Filter).
* **Reports (`src/features/Reports/`):** 
  * `ReportsView.tsx` (Hauptansicht für Auswertungen & Datensicherung).
  * `ReportsDashboardTab.tsx` (Statistik & Fristen-Radar).
  * `DataExplorerTab.tsx` & `ColumnMappingPopover.tsx` (Tabellarischer Daten-Explorer & Spalten-Konfiguration).
  * `BackupRestoreTab.tsx` (UI für Datensicherung & Test-Datenbank Klonen).
* **Tasks (`src/features/Tasks/`):** `TasksView.tsx`, `KanbanBoard.tsx`, `TasksListView.tsx`, `TaskCard.tsx`, `TasksToolbar.tsx`, `TaskHistoryModal.tsx`.
* **TeamPins (`src/features/TeamPins/`):** `TeamPinsView.tsx` (Wettkampf-Tresor & PIN-Freigabe).
* **Templates (`src/features/Templates/`):** `TemplatesView.tsx` (Vorlagen-Management).
* **Tournament (`src/features/Tournament/`):** Turnier-Modul (Schweizer System, Gruppenphase + K.o. & Doppel-K.o., lokal mit Auto-Save in `localStorage`, integriert als Tab `Turnier` in `UsersView.tsx` für `manageMitglieder`):
  * `types/tournament.ts`, `utils/swissEngine.ts`, `utils/groupEngine.ts`, `utils/doubleKoEngine.ts` (Winner- & Loser-Bracket inkl. Grand Final & Reset-Finale), `hooks/useTournamentState.ts`.
  * `components/`: `TournamentSetupView.tsx`, `TournamentMatrixView.tsx`, `GroupTournamentView.tsx`, `DoubleKoView.tsx`, `BracketTreeView.tsx` (klassischer horizontaler Turnierbaum), `TournamentView.tsx`.
* **Users & Aufstellungsplanung (`src/features/Users/`):** 
  * `UsersView.tsx`, `MyProfileModal.tsx`, `RoleMatrixModal.tsx`.
  * `tabs/`: `AppUserTab.tsx`, `EhrungenTab.tsx`, `MitgliederTab.tsx` (Mitglieder-Tabelle inkl. direkter Anruf-/WhatsApp-Links, kompakter Status-/Akten-Spalten & Rang-Vorsatz), `RollenTab.tsx`, `TeamsTab.tsx` (Team- & Verteiler-Kacheln inkl. direkter `⭐ Stamm`-Synchronisation auf offene Zukunftsspiele), `VorstandTab.tsx`.
  * `components/`: `EditableCell.tsx`, `MatchLineupCardsView.tsx` (Mobile/Karten-Ansicht für Aufstellungen), `MatchLineupLogisticsRow.tsx` (Logistik-Kommandozentrale für Fahrer, Betreuer & Abfahrtszeit inkl. Portal-basiertem Mobile-Top-Sheet oberhalb der Bildschirmtastatur), `MatchLineupMatrixTable.tsx`, `QuickAddHelperRow.tsx`, `RankingOverviewModal.tsx` (Schlanke Modal-Hülle der Halbjahres-Rangliste für Erwachsene & Jugend), `TeamRoundTransitionModal.tsx` (Runden- & Saisonwechsel-Assistent inkl. direkter Team-Zugänge & -Abgänge zum Einfrieren der Vorrunde, verlustfreien Smart-Merge der Rückrunde sowie Bereinigen abgelaufener Vorsaisons).
  * `components/ranking/`: `useRankingPeriodsAndImport.ts` (Hook für Halbserien-Auswahl, Click-TT-Preview & Batch-Operationen), `useRankingInlineEditor.ts` (Hook für State, Validierung, Shifts & Speichern des Inline-Editors), `rankingDraftUtils.ts` (reine Validierungs-, Duplikat-/Lücken- und mannschaftsinterne `↑`/`↓`-Verschiebelogik), `RankingViewToolbar.tsx` (feststehende Kopf- & Bearbeitungsleiste), `RankingViewTable.tsx` (Lese- & Inline-Editor-Tabelle inkl. optischer Mannschafts-Trennlinien, Direkt-Anruf/WhatsApp & Namens-Sprung in den Mitglieder-Tab), `RankingImportTab.tsx` (click-TT Copy-Paste-Import & 1:1-Übernahme), `RankingTransitionGuide.tsx` (aufklappbare Admin-Anleitung für Winter-Rundenwechsel & Sommer-Saisonwechsel).
  * Modals in `src/features/Users/`: `CsvImportModal.tsx`, `GroupFormModal.tsx`, `HelperFormModal.tsx`, `MatchLineupMatrixModal.tsx` (Base & Override Planungs-Matrix für Captains), `TeamFormModal.tsx`, `UserFormModal.tsx`, `UserSuccessionModal.tsx`.
  * `hooks/useMatchLineupMatrix.ts`, `utils/rankingUtils.ts` (numerische Ranglisten-Sortierung & click-TT-Parser).
* **Shared UI & Utils (`src/features/Shared/`):** 
  * `DaysStepperInput.tsx` (Einheitliches, ruhiges Tage-Eingabefeld mit aufklappbaren `−/+` Tipp-Buttons für PC & Smartphone), `ItemFormModal.tsx`, `AgendaItemRow.tsx` (inkl. Warm-Amber Familien-Klammer & Baum-Leitlinie), `ItemCard.tsx`, `RichText.tsx`.
  * `components/SmartEntityPicker.tsx`.
  * `components/AgendaItem/`: `InlineEditors.tsx`, `ItemMetadata.tsx`, `ItemStatusSection.tsx`, `RowContextMenu.tsx`.
  * `components/ItemForm/`: `AssigneePicker.tsx`, `ReminderSettings.tsx`, `RoutineSettings.tsx`.
  * `utils/textUtils.tsx`.

---

## 💻 TEIL 9: Quickstart für Entwickler

1.  **Repository klonen**
2.  `npm install` ausführen.
3.  **Firebase konfigurieren:** Die Datei `src/services/firebase.ts` erwartet Umgebungsvariablen. Erstelle eine `.env.local` (bzw. `.env.development` / `.env.production`) im Root mit den `VITE_FIREBASE_...` Keys.
4.  `npm run dev` startet den lokalen Vite-Server (oder per Doppelklick auf `node starten.command`).
5.  `npm run build` führt einen strengen TypeScript Check (`tsc -b`) aus und baut das Production-Bundle.

*Stand: 10.12.2026 - Protokoll: Vollständiger Code-, Offline-Architektur-, Arcade-, Halbjahres-Ranglisten-, Runden-/Saisonwechsel-, Dashboard- & ICS-Sync-Abgleich (Geburtstags- & Ehrungs-Radar `DashboardCelebrationsWidget.tsx`, `DaysStepperInput.tsx`, Kompass-Schnellfilter, Halbjahres-Rangliste inkl. Inline-Editor & `TeamRoundTransitionModal.tsx`, `⭐ Meine Einsätze`-iCal-Feed, Vercel Serverless Proxy `api/ics-proxy.ts` in `fra1` & aktuelles Datei-Lexikon)*
// --- END OF FILE ---