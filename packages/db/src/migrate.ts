import type { SqlDriver } from './driver.ts';

export interface Migration {
  readonly version: number;
  readonly name: string;
  readonly sql: string;
}

export class SaveTooNewError extends Error {}

export function schemaVersion(db: SqlDriver): number {
  return Number(db.all('PRAGMA user_version')[0]!['user_version']);
}

/**
 * Hebt einen Spielstand auf die neuste Version. Jede Migration läuft in einer eigenen Transaktion;
 * scheitert sie, bleibt der Spielstand auf dem letzten gültigen Stand.
 */
export function migrate(db: SqlDriver, migrations: readonly Migration[]): number {
  migrations.forEach((migration, i) => {
    if (migration.version !== i + 1) throw new Error(`Migration ${migration.name}: Nummern müssen lückenlos sein.`);
  });
  const current = schemaVersion(db);
  if (current > migrations.length) {
    throw new SaveTooNewError(`Spielstand hat Version ${current}, diese App kennt nur ${migrations.length}.`);
  }
  for (const migration of migrations.slice(current)) {
    db.transaction(() => {
      db.exec(migration.sql);
      const broken = db.all('PRAGMA foreign_key_check');
      if (broken.length > 0) throw new Error(`Migration ${migration.name} verletzt Fremdschlüssel.`);
      db.exec(`PRAGMA user_version = ${migration.version}`);
    });
  }
  return schemaVersion(db);
}
