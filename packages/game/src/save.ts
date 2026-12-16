import { gameBalanceConfig, worldConfig } from '@fm/config';
import { insertRows, migrate, readRows, type Migration, type SqlDriver } from '@fm/db';
import { WORLD_TABLES, type WorldTables } from '@fm/engine';
import { createCareer, type Career, type CareerOptions } from './career.ts';

export interface SaveInfo {
  readonly saveId: string;
  readonly name: string;
  readonly worldSeed: string;
  readonly worldGenerationVersion: number;
  readonly balanceVersion: number;
  readonly createdAt: string;
  readonly gameDate: string;
  readonly currentSeasonId: number;
}

export interface NewSave {
  readonly saveId: string;
  readonly name: string;
  /** Echte Uhrzeit, kommt von aussen, damit das Spiel selbst keine Systemzeit liest. */
  readonly createdAt: string;
  readonly career: CareerOptions;
}

/**
 * Legt einen neuen Spielstand in einer leeren Datenbank an, entweder vollständig oder gar nicht.
 * Gibt den zurückgelesenen Stand zurück: So spielt man ab dem ersten Tag mit genau dem, was nach einem Neustart geladen wird.
 */
export function createSave(db: SqlDriver, migrations: readonly Migration[], options: NewSave): LoadedSave {
  const career = createCareer(options.career);
  migrate(db, migrations);
  // Beim Befüllen prüft SQLite die Fremdschlüssel erst am Schluss alle zusammen. Das ist gleich streng, aber viel schneller.
  db.exec('PRAGMA foreign_keys = OFF');
  try {
    db.transaction(() => {
      for (const table of WORLD_TABLES) insertRows(db, table, career.world[table]);
      const year = gameBalanceConfig.startingYear;
      db.run(
        'INSERT INTO save_game (save_id, name, world_seed, world_generation_version, balance_version, created_at, game_date, current_season_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [options.saveId, options.name, options.career.seed, worldConfig.generationVersion, gameBalanceConfig.version, options.createdAt, `${year}-07-01`, year],
      );
      const broken = db.all('PRAGMA foreign_key_check');
      if (broken.length > 0) throw new Error(`Die neue Welt hat ${broken.length} ungültige Verweise, zuerst in ${String(broken[0]!['table'])}.`);
    });
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
  return loadSave(db, migrations);
}

export type LoadedSave = Career & { readonly info: SaveInfo };

export function readSaveInfo(db: SqlDriver): SaveInfo {
  const info = readRows<SaveInfo>(db, 'save_game')[0];
  if (!info) throw new Error('Diese Datei enthält keinen Spielstand.');
  return info;
}

/** Öffnet einen vorhandenen Spielstand, hebt ihn auf die neuste Version und liest die Welt in den Speicher. */
export function loadSave(db: SqlDriver, migrations: readonly Migration[]): LoadedSave {
  migrate(db, migrations);
  const info = readSaveInfo(db);
  const world = Object.fromEntries(WORLD_TABLES.map((table) => [table, readRows(db, table)])) as unknown as WorldTables;
  const manager = world.manager.find((m) => m.isUser === 1)!;
  const tenure = world.manager_tenure.find((t) => t.managerId === manager.managerId && t.endDate === null);
  return { info, world, managerId: manager.managerId, clubId: tenure?.clubId ?? 0 };
}
