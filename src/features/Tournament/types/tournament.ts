// [2026-12-19] [18:32] - FEATURE: Typen für Spielsystem 'DOUBLE_KO' (Winner-Bracket, Loser-Bracket, Grand Final & Reset-Finale) ergänzt.
// [2026-12-19] [18:24] - FEATURE: Typen für Spielsystem 'GROUPS_KO' (Gruppenphase, Gruppentabelle, Haupt- & Trostrunden-K.o.-Baum) ergänzt.
// [2026-12-19] [18:06] - FEATURE: Optionale Setzung für Runde 1 ('isSeeded' auf TournamentPlayer, 'useSeeding' auf TournamentState) ergänzt.
// [2026-12-19] [17:46] - FEATURE: Optionales Feld 'winningSets' (Standard 3) für automatische Satzeingabe ergänzt.
// [2026-12-19] [17:15] - FEATURE: Typdefinitionen für das vereinfachte Schweizer System Turnier-Modul in PapaToDo.

export type TournamentPhase = 'SETUP' | 'SWISS' | 'FINALS' | 'GROUPS' | 'KO' | 'DOUBLE_KO' | 'FINISHED';

export type TournamentSystem = 'SWISS' | 'GROUPS_KO' | 'DOUBLE_KO';

export type MemberSourceGroup = 'AKTIV' | 'JUGEND';

export interface TournamentPlayer {
  id: string;
  name: string;
  /** Optionaler Bezug zum PapaToDo-Mitglied (falls aus Vereinsliste übernommen) */
  helperId?: string;
  memberStatus?: 'AKTIV' | 'PASSIV' | 'JUGEND';
  /** true = Spieler ist während des Turniers ausgestiegen / hat abgebrochen */
  droppedOut: boolean;
  /** true = Spieler gehört zur gesetzten Hälfte für Runde 1 */
  isSeeded?: boolean;
}

export interface TournamentMatch {
  id: string;
  player1Id: string;
  /** null bei Freilos */
  player2Id: string | null;
  /** ID des Siegers (bei Freilos automatisch player1Id) */
  winnerId: string | null;
  isBye: boolean;
  /** true wenn ein Gegner ausgestiegen ist und das Spiel kampflos gewertet wurde */
  isWalkover?: boolean;
  /** Optionale Satzergebnisse (z. B. 3:1) */
  setsPlayer1?: number;
  setsPlayer2?: number;
  /** Für Finalrunden: Welcher Platzbereich wird hier ausgespielt */
  finalBracket?: 'TOP_1_2' | 'PLACE_3_4' | 'TOP_1_4';
  /** Label für Finalspiele (z. B. "Finale", "Spiel um Platz 3", "Halbfinale 1") */
  label?: string;
}

export interface TournamentRound {
  roundNumber: number;
  type: 'SWISS' | 'FINALS';
  matches: TournamentMatch[];
}

export interface FinalsBracketState {
  /** Zu vergebende Plätze in diesem Mini-K.-o.-Block */
  targetPlaces: number[]; // z. B. [1, 2] oder [3, 4] oder [1, 2, 3, 4]
  /** Aktuelle Kandidaten, die noch im Rennen um die oberen Plätze sind */
  contenderIds: string[];
  /** Verlierer der letzten Mini-K.-o.-Runde (falls Platz 3/4 daraus ausgespielt wird) */
  consolationIds: string[];
  /** Bereits feststehende Platzierungen aus diesem Block: rank -> playerId */
  resolvedRanks: Record<number, string>;
}

export interface GroupMatch {
  id: string;
  roundNumber: number;
  player1Id: string;
  player2Id: string;
  winnerId: string | null;
  setsPlayer1?: number;
  setsPlayer2?: number;
}

export interface TournamentGroup {
  id: string;
  name: string; // z. B. "Gruppe A"
  playerIds: string[];
  matches: GroupMatch[];
}

export interface GroupStanding {
  player: TournamentPlayer;
  rank: number;
  played: number;
  wins: number;
  losses: number;
  setsWon: number;
  setsLost: number;
  setDiff: number;
}

export interface KnockoutMatch {
  id: string;
  player1Id: string;
  player2Id: string | null;
  winnerId: string | null;
  isBye: boolean;
  setsPlayer1?: number;
  setsPlayer2?: number;
  label?: string;
}

export interface KnockoutRound {
  roundNumber: number;
  name: string; // z. B. "Viertelfinale", "Halbfinale", "Finale & Platz 3"
  matches: KnockoutMatch[];
}

export interface KnockoutBracket {
  id: 'MAIN' | 'CONSOLATION';
  title: string;
  rounds: KnockoutRound[];
  /** Wird nach Halbfinale gesetzt, wenn Platz 1-4 (oder bei Verzicht in Trostrunde Platz 1-2) feststehen */
  placements: Record<number, string>; // rank -> playerId
  isFinished: boolean;
  /** Optionales Überspringen von Spiel um Platz 3 in der Trostrunde */
  skipThirdPlace?: boolean;
}

export interface DoubleKoRound {
  roundNumber: number;
  name: string;
  matches: KnockoutMatch[];
}

export interface DoubleKoState {
  wbRounds: DoubleKoRound[];
  lbRounds: DoubleKoRound[];
  wbWinnerId: string | null;
  lbWinnerId: string | null;
  /** Verlierer der letzten WB-Runde, die noch ins Loser-Bracket eingespeist werden */
  pendingWbLosers: Array<string | null>;
  /** Sieger der letzten LB-Runde */
  lbSurvivors: Array<string | null>;
  /** Historie der WB-Runden-Indizes, deren Verlierer bereits ins LB eingespeist wurden */
  fedWbRoundCount: number;
  grandFinal: KnockoutMatch | null;
  resetFinal: KnockoutMatch | null;
  placements: Record<number, string>;
  isFinished: boolean;
}

export interface TournamentState {
  id: string;
  title: string;
  system?: TournamentSystem;
  phase: TournamentPhase;
  plannedRounds: number;
  /** Anzahl der Gewinnsätze (Standard: 3 für Best-of-5) */
  winningSets?: number;
  /** true = Hälfte setzen + andere Hälfte zulosen in Runde 1 / Gruppenköpfe setzen */
  useSeeding?: boolean;
  /** Gruppenphase-Konfiguration */
  groupCount?: number;
  qualifiersPerGroup?: number;
  enableConsolation?: boolean;
  groups?: TournamentGroup[];
  mainBracket?: KnockoutBracket | null;
  consolationBracket?: KnockoutBracket | null;
  doubleKo?: DoubleKoState | null;
  players: TournamentPlayer[];
  rounds: TournamentRound[];
  /** Aktive Final-Blöcke (z. B. Block für Platz 1/2 und/oder Block für Platz 3/4) */
  activeFinalsBlocks: FinalsBracketState[];
  /** Endgültig feststehende Platzierungen (Rang 1-4 bzw. geteilte Plätze ab 5) */
  finalPlacements: Record<string, number>;
  updatedAt: string;
}

export interface PlayerStanding {
  player: TournamentPlayer;
  rank: number;
  wins: number;
  losses: number;
  byes: number;
  playedGames: number;
  setsWon: number;
  setsLost: number;
  /** Berechneter Endrang (1-4 eindeutig nach Endspielen, ab 5 ggf. geteilt) */
  finalRank?: number;
}
