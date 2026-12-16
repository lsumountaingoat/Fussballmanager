import { DatabaseSync, type StatementSync } from 'node:sqlite';
import type { SqlDriver, SqlRow } from './driver.ts';

export function openNodeDatabase(path = ':memory:'): SqlDriver {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  const cache = new Map<string, StatementSync>();
  const prepare = (sql: string): StatementSync => {
    let statement = cache.get(sql);
    if (!statement) cache.set(sql, (statement = db.prepare(sql)));
    return statement;
  };
  return {
    exec: (sql) => db.exec(sql),
    run: (sql, params = []) => void prepare(sql).run(...params),
    all: (sql, params = []) => prepare(sql).all(...params) as SqlRow[],
    transaction: (work) => {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = work();
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => db.close(),
  };
}
