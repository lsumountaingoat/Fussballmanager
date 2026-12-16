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

/** Spalten des Primärschlüssels in Reihenfolge, als Feldnamen. */
function primaryKeyOf(db: SqlDriver, table: string): string[] {
  return db.all(`PRAGMA table_info(${table})`).filter((c) => Number(c['pk']) > 0).sort((a, b) => Number(a['pk']) - Number(b['pk'])).map((c) => toKey(String(c['name'])));
}

/** Schreibt geänderte Zeilen zurück. Die Zeilen müssen schon in der Tabelle stehen. */
export function updateRows(db: SqlDriver, table: string, rows: readonly object[]): void {
  assertTable(table);
  const first = rows[0];
  if (!first) return;
  const primaryKey = primaryKeyOf(db, table);
  const keys = Object.keys(first).filter((key) => !primaryKey.includes(key));
  const sql = `UPDATE ${table} SET ${keys.map((key) => `${toColumn(key)} = ?`).join(', ')} WHERE ${primaryKey.map((key) => `${toColumn(key)} = ?`).join(' AND ')}`;
  const order = [...keys, ...primaryKey];
  for (const row of rows) db.run(sql, order.map((key) => (row as Record<string, SqlValue>)[key]!));
}

export function deleteRows(db: SqlDriver, table: string, rows: readonly object[]): void {
  assertTable(table);
  if (rows.length === 0) return;
  const primaryKey = primaryKeyOf(db, table);
  const sql = `DELETE FROM ${table} WHERE ${primaryKey.map((key) => `${toColumn(key)} = ?`).join(' AND ')}`;
  for (const row of rows) db.run(sql, primaryKey.map((key) => (row as Record<string, SqlValue>)[key]!));
}

/**
 * Liest eine Tabelle, sortiert nach Primärschlüssel, damit die Reihenfolge nie vom Zufall abhängt.
 * `where` schränkt ein; dort stehen nur feste Bedingungen aus dem Code, Werte kommen über `params`.
 */
export function readRows<T>(db: SqlDriver, table: string, where = '', params: readonly SqlValue[] = []): T[] {
  assertTable(table);
  const columns = db.all(`PRAGMA table_info(${table})`).map((c) => String(c['name']));
  const keys = columns.map(toKey);
  const order = primaryKeyOf(db, table).map(toColumn).join(', ');
  return db.all(`SELECT * FROM ${table}${where ? ` WHERE ${where}` : ''} ORDER BY ${order}`, params).map((row) => {
    const result: Record<string, SqlValue> = {};
    columns.forEach((column, i) => (result[keys[i]!] = row[column]!));
    return result as T;
  });
}
