import type { CareerOptions, CareerView } from '@fm/game';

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
}

export type Request = { [M in keyof GameApi]: { id: number; method: M; args: Parameters<GameApi[M]> } }[keyof GameApi];
export type Response = { id: number; ok: true; result: unknown } | { id: number; ok: false; message: string; expected: boolean } | { progress: string };

/** Fehler, deren Text direkt für den Spieler gedacht ist. */
export class UserFacingError extends Error {}
