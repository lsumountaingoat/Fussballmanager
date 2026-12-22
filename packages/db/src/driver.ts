/** Kleinster gemeinsamer Nenner zwischen SQLite im Browser (WASM) und SQLite in Node (Tests, Langzeitläufe). */
export type SqlValue = string | number | null;
export type SqlRow = Record<string, SqlValue>;

export interface SqlDriver {
  exec(sql: string): void;
  run(sql: string, params?: readonly SqlValue[]): void;
  all(sql: string, params?: readonly SqlValue[]): SqlRow[];
  /** Führt `work` ganz oder gar nicht aus. */
  transaction<T>(work: () => T): T;
  close(): void;
}
