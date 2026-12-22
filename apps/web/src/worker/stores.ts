import type { SAHPoolUtil, Sqlite3Static } from '@sqlite.org/sqlite-wasm';
import type { SqlDriver } from '@fm/db';
import type { StorageMode } from './protocol.ts';
import { memoryDatabase, wasmDriver } from './sqlite.ts';

/** Ablage für Spielstände. Der Rest des Spiels weiss nicht, welche Variante läuft. */
export interface SaveStore {
  readonly mode: StorageMode;
  list(): Promise<string[]>;
  /** Öffnet einen Spielstand oder legt einen leeren an. */
  open(id: string): Promise<SqlDriver>;
  /** Befüllt einen neuen Spielstand im Arbeitsspeicher und legt ihn erst fertig ab. Schneller, und nie halb geschrieben. */
  create<T>(id: string, fill: (db: SqlDriver) => T): Promise<T>;
  /** Wartet, bis alles dauerhaft gespeichert ist. */
  flush(id: string): Promise<void>;
  remove(id: string): Promise<void>;
  exportBytes(id: string): Promise<Uint8Array>;
  importBytes(id: string, bytes: Uint8Array): Promise<void>;
  size(id: string): Promise<number>;
}

function buildInMemory<T>(sqlite3: Sqlite3Static, fill: (db: SqlDriver) => T): { result: T; bytes: Uint8Array } {
  const db = memoryDatabase(sqlite3);
  const driver = wasmDriver(sqlite3, db);
  try {
    const result = fill(driver);
    return { result, bytes: sqlite3.capi.sqlite3_js_db_export(db.pointer!) };
  } finally {
    driver.close();
  }
}

const path = (id: string): string => `/${id}.sqlite`;

export async function createPersistentStore(sqlite3: Sqlite3Static): Promise<SaveStore> {
  const pool: SAHPoolUtil = await sqlite3.installOpfsSAHPoolVfs({
    name: 'football-manager',
    directory: '.football-manager',
    initialCapacity: 10,
    clearOnInit: false,
    // Ohne diese Einstellung löscht SQLite bei einem Startfehler alle Spielstände.
    preserveOnInitFailure: true,
  });
  const ids = (): string[] => pool.getFileNames().filter((n) => n.endsWith('.sqlite')).map((n) => n.slice(1, -'.sqlite'.length));
  // Pro Spielstand eine Datei und ein Journal, dazu Reserve.
  const reserve = async (): Promise<void> => {
    const missing = (ids().length + 2) * 2 + 2 - pool.getCapacity();
    if (missing > 0) await pool.addCapacity(missing);
  };
  const importBytes = async (id: string, bytes: Uint8Array): Promise<void> => {
    await reserve();
    await pool.importDb(path(id), bytes);
  };
  return {
    mode: 'persistent',
    create: async (id, fill) => {
      const { result, bytes } = buildInMemory(sqlite3, fill);
      await importBytes(id, bytes);
      return result;
    },
    list: async () => ids(),
    open: async (id) => {
      await reserve();
      return wasmDriver(sqlite3, new pool.OpfsSAHPoolDb(path(id)));
    },
    flush: async () => undefined,
    remove: async (id) => void pool.unlink(path(id)),
    exportBytes: async (id) => pool.exportFile(path(id)),
    importBytes,
    size: async (id) => pool.exportFile(path(id)).byteLength,
  };
}

const request = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error('IndexedDB-Fehler'));
  });

/** Datenbank im Arbeitsspeicher, nach jeder Transaktion als Ganzes in IndexedDB gesichert. */
export async function createSnapshotStore(sqlite3: Sqlite3Static): Promise<SaveStore> {
  const opening = indexedDB.open('football-manager', 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore('saves');
  const idb = await request(opening);
  const saves = (mode: IDBTransactionMode): IDBObjectStore => idb.transaction('saves', mode).objectStore('saves');
  const read = async (id: string): Promise<Uint8Array | undefined> => (await request(saves('readonly').get(id))) as Uint8Array | undefined;
  const write = (id: string, bytes: Uint8Array): Promise<void> =>
    new Promise((resolve, reject) => {
      const transaction = idb.transaction('saves', 'readwrite');
      transaction.objectStore('saves').put(bytes, id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = transaction.onabort = () => reject(transaction.error ?? new Error('Speichern in IndexedDB fehlgeschlagen'));
    });
  const pending = new Map<string, Promise<void>>();
  return {
    mode: 'snapshot',
    create: async (id, fill) => {
      const { result, bytes } = buildInMemory(sqlite3, fill);
      await write(id, bytes);
      return result;
    },
    list: async () => (await request(saves('readonly').getAllKeys())).map(String),
    open: async (id) => {
      const db = memoryDatabase(sqlite3, await read(id));
      return wasmDriver(sqlite3, db, () => {
        const bytes = sqlite3.capi.sqlite3_js_db_export(db.pointer!);
        const previous = pending.get(id) ?? Promise.resolve();
        const next = previous.catch(() => undefined).then(() => write(id, bytes));
        next.catch(() => undefined); // der Fehler kommt bei flush() an
        pending.set(id, next);
      });
    },
    flush: async (id) => {
      await pending.get(id);
      pending.delete(id);
    },
    remove: async (id) => void (await request(saves('readwrite').delete(id))),
    exportBytes: async (id) => {
      const bytes = await read(id);
      if (!bytes) throw new Error('Spielstand nicht gefunden.');
      return bytes;
    },
    importBytes: write,
    size: async (id) => (await read(id))?.byteLength ?? 0,
  };
}

export function createMemoryStore(sqlite3: Sqlite3Static): SaveStore {
  const files = new Map<string, Uint8Array>();
  return {
    mode: 'memory',
    create: async (id, fill) => {
      const { result, bytes } = buildInMemory(sqlite3, fill);
      files.set(id, bytes);
      return result;
    },
    list: async () => [...files.keys()],
    open: async (id) => {
      const db = memoryDatabase(sqlite3, files.get(id));
      return wasmDriver(sqlite3, db, () => void files.set(id, sqlite3.capi.sqlite3_js_db_export(db.pointer!)));
    },
    flush: async () => undefined,
    remove: async (id) => void files.delete(id),
    exportBytes: async (id) => files.get(id)!,
    importBytes: async (id, bytes) => void files.set(id, bytes),
    size: async (id) => files.get(id)?.byteLength ?? 0,
  };
}
