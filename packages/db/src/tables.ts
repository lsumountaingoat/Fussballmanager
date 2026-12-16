import type { SqlDriver, SqlValue } from './driver.ts';

/** gkOneOnOne -> gk_one_on_one, playerAId -> player_a_id */
export const toColumn = (key: string): string => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
export const toKey = (column: string): string => column.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

const assertTable = (table: string): void => {
  if (!/^[a-z_]+$/.test(table)) throw new Error(`Ungültiger Tabellenname: ${table}`);
};

/** Fügt Zeilen ein. Alle Zeilen einer Tabelle haben dieselben Felder. */
export function insertRows(db: SqlDriver, table: string, rows: readonly object[]): void {
  assertTable(table);
  const first = rows[0];
  if (!first) return;
  const keys = Object.keys(first);
  const sql = `INSERT INTO ${table} (${keys.map(toColumn).join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`;
  for (const row of rows) db.run(sql, keys.map((key) => (row as Record<string, SqlValue>)[key]!));
}

/** Liest eine ganze Tabelle, sortiert nach Primärschlüssel, damit die Reihenfolge nie vom Zufall abhängt. */
export function readRows<T>(db: SqlDriver, table: string): T[] {
  assertTable(table);
  const info = db.all(`PRAGMA table_info(${table})`);
  const primaryKey = info.filter((c) => Number(c['pk']) > 0).sort((a, b) => Number(a['pk']) - Number(b['pk'])).map((c) => c['name']);
  const columns = info.map((c) => String(c['name']));
  const keys = columns.map(toKey);
  return db.all(`SELECT * FROM ${table} ORDER BY ${primaryKey.join(', ')}`).map((row) => {
    const result: Record<string, SqlValue> = {};
    columns.forEach((column, i) => (result[keys[i]!] = row[column]!));
    return result as T;
  });
}
