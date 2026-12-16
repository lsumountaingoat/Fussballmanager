import type {
  AdvanceResult, CareerOptions, CareerView, ClubScreen, CompetitionScreen, DashboardView, LiveView, MatchPreview, MessageView, PlayerProfile, ReportView, SquadRow, TacticChange, TacticsScreen, calendarView,
} from '@fm/game';

/**
 * persistent: SQLite-Dateien direkt im privaten Dateispeicher des Browsers.
 * snapshot:   Ausweichlösung, Datenbank im Arbeitsspeicher mit Sicherung in IndexedDB.
 * memory:     nichts davon verfügbar, der Spielstand lebt nur bis zum Schliessen.
 */
export type StorageMode = 'persistent' | 'snapshot' | 'memory';

export interface SaveSummary {
  readonly id: string;
  readonly name: string;
  readonly managerName: string;
  readonly clubName: string;
  readonly leagueName: string;
  readonly gameDate: string;
  readonly createdAt: string;
  readonly sizeBytes: number;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly crestSeed: string;
  readonly shortName: string;
}

export interface StartInfo {
  readonly mode: StorageMode;
  readonly sqliteVersion: string;
  readonly saves: readonly SaveSummary[];
  /** Warum der bevorzugte Speicher nicht geht, falls er nicht geht. */
  readonly fallbackReason: string | null;
}

export interface StorageTestResult {
  readonly mode: StorageMode;
  readonly steps: readonly { readonly label: string; readonly ok: boolean; readonly ms: number; readonly detail: string }[];
}

export interface GameApi {
  start(): StartInfo;
  refreshSaves(): readonly SaveSummary[];
  createCareer(input: { name: string; createdAt: string; career: CareerOptions }): { id: string; view: CareerView };
  openSave(id: string): { id: string; view: CareerView };
  deleteSave(id: string): readonly SaveSummary[];
  exportSave(id: string): { fileName: string; bytes: Uint8Array };
  importSave(input: { bytes: Uint8Array }): readonly SaveSummary[];
  testStorage(): StorageTestResult;

  // Ansichten der laufenden Karriere
  overview(): CareerView;
  dashboard(): DashboardView;
  squad(): { players: readonly SquadRow[]; youth: number };
  player(id: number): PlayerProfile | null;
  club(id: number): ClubScreen | null;
  calendar(): ReturnType<typeof calendarView>;
  competitions(key: string | null): CompetitionScreen;
  inbox(): MessageView[];
  tactics(): TacticsScreen;
  preview(): MatchPreview | null;

  // Befehle
  setTactic(change: TacticChange): TacticsScreen;
  setLineup(starters: readonly number[], bench: readonly number[]): TacticsScreen;
  automaticLineup(): TacticsScreen;
  captain(id: number): TacticsScreen;
  markRead(ids: readonly number[] | 'all'): MessageView[];

  // Zeit und Spieltag
  advance(days: number): AdvanceResult;
  setCoach(on: boolean): void;
  startMatch(): LiveView;
  playMinutes(minutes: number, untilBreak: boolean): LiveView;
  substitute(outId: number, inId: number): LiveView;
  matchTactic(change: { mentality?: TacticChange['mentality']; style?: TacticChange['style']; instructions?: TacticChange['instructions'] }): LiveView;
  finishMatch(): ReportView;
  quickMatch(): ReportView;
}

export type Request = { [M in keyof GameApi]: { id: number; method: M; args: Parameters<GameApi[M]> } }[keyof GameApi];
export type Response = { id: number; ok: true; result: unknown } | { id: number; ok: false; message: string; expected: boolean } | { progress: string };

/** Fehler, deren Text direkt für den Spieler gedacht ist. */
export class UserFacingError extends Error {}
