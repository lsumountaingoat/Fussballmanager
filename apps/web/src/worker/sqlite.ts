import type { Database, Sqlite3Static } from '@sqlite.org/sqlite-wasm';
import type { SqlDriver, SqlRow, SqlValue } from '@fm/db';

interface Prepared {
  readonly statement: ReturnType<Database['prepare']>;
  readonly pointer: number;
  readonly columns: readonly string[];
}

/**
 * Verbindet die SQLite-Version für den Browser mit der gemeinsamen Schnittstelle `SqlDriver`.
 * Werte gehen direkt über die C-Funktionen statt über die bequemere Objektschicht: Beim Anlegen einer Welt
 * sind das über eine Million Werte, und jeder Umweg kostet auf dem Handy Sekunden.
 */
export function wasmDriver(sqlite3: Sqlite3Static, db: Database, onCommit?: () => void): SqlDriver {
  const { capi, wasm } = sqlite3;
  const { SQLITE_ROW, SQLITE_DONE, SQLITE_INTEGER, SQLITE_FLOAT, SQLITE_TEXT, SQLITE_NULL } = capi;
  // 32 MB Zwischenspeicher: eine ganze Welt passt hinein, dadurch seltener auf das Gerät schreiben.
  db.exec('PRAGMA foreign_keys = ON; PRAGMA cache_size = -32000;');
  const cache = new Map<string, Prepared>();
  const prepare = (sql: string): Prepared => {
    let entry = cache.get(sql);
    if (!entry) {
      const statement = db.prepare(sql);
      entry = { statement, pointer: statement.pointer as unknown as number, columns: statement.columnCount > 0 ? statement.getColumnNames([]) : [] };
      cache.set(sql, entry);
    }
    return entry;
  };
  // sqlite3_bind_text nimmt laut Doku auch JS-Text an, wirft in 3.54.1 aber «pMem is not defined». Deshalb selbst kopieren.
  const bindText = (pointer: number, index: number, value: string): number => {
    const [text, length] = wasm.allocCString(value, true);
    return capi.sqlite3_bind_text(pointer, index, text, length, capi.SQLITE_WASM_DEALLOC);
  };
  const bind = ({ pointer }: Prepared, params: readonly SqlValue[]): void => {
    for (let i = 0; i < params.length; i++) {
      const value = params[i]!;
      const code =
        value === null ? capi.sqlite3_bind_null(pointer, i + 1)
        : typeof value === 'string' ? bindText(pointer, i + 1, value)
        : (value | 0) === value ? capi.sqlite3_bind_int(pointer, i + 1, value)
        : capi.sqlite3_bind_double(pointer, i + 1, value);
      if (code !== 0) db.checkRc(code);
    }
  };
  const step = ({ pointer }: Prepared): boolean => {
    const code = capi.sqlite3_step(pointer);
    if (code === SQLITE_ROW) return true;
    if (code !== SQLITE_DONE) db.checkRc(code);
    return false;
  };
  const release = ({ pointer }: Prepared): void => {
    capi.sqlite3_reset(pointer);
    capi.sqlite3_clear_bindings(pointer);
  };
  const column = (pointer: number, i: number): SqlValue => {
    switch (capi.sqlite3_column_type(pointer, i)) {
      case SQLITE_INTEGER:
      case SQLITE_FLOAT:
        return capi.sqlite3_column_double(pointer, i);
      case SQLITE_TEXT:
        return capi.sqlite3_column_text(pointer, i) as unknown as string;
      case SQLITE_NULL:
        return null;
      default:
        throw new Error('Binärdaten sind in Spielständen nicht vorgesehen.');
    }
  };
  return {
    exec: (sql) => void db.exec(sql),
    run: (sql, params = []) => {
      const entry = prepare(sql);
      try {
        bind(entry, params);
        step(entry);
      } finally {
        release(entry);
      }
    },
    all: (sql, params = []) => {
      const entry = prepare(sql);
      const rows: SqlRow[] = [];
      try {
        bind(entry, params);
        while (step(entry)) {
          const row: SqlRow = {};
          for (let i = 0; i < entry.columns.length; i++) row[entry.columns[i]!] = column(entry.pointer, i);
          rows.push(row);
        }
      } finally {
        release(entry);
      }
      return rows;
    },
    transaction: (work) => {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = work();
        db.exec('COMMIT');
        onCommit?.();
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => {
      for (const { statement } of cache.values()) statement.finalize();
      cache.clear();
      db.close();
    },
  };
}

/** Öffnet eine Datenbank im Arbeitsspeicher, auf Wunsch mit vorhandenem Inhalt. */
export function memoryDatabase(sqlite3: Sqlite3Static, bytes?: Uint8Array): Database {
  const db = new sqlite3.oo1.DB(':memory:', 'c');
  if (!bytes) return db;
  const pointer = sqlite3.wasm.allocFromTypedArray(bytes);
  const flags = sqlite3.capi.SQLITE_DESERIALIZE_FREEONCLOSE | sqlite3.capi.SQLITE_DESERIALIZE_RESIZEABLE;
  db.checkRc(sqlite3.capi.sqlite3_deserialize(db.pointer!, 'main', pointer, bytes.byteLength, bytes.byteLength, flags));
  return db;
}
