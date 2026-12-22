import { gameBalanceConfig, worldConfig } from '@fm/config';
import { insertRows, migrate, readRows, type Migration, type SqlDriver, type SqlValue } from '@fm/db';
import { WORLD_TABLES, type WorldTables } from '@fm/engine';
import { Simulator } from './simulation/simulator.ts';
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

const LIVING = "career_status NOT IN ('retired', 'left_football')";
const THIS_SEASON = 'competition_season_id IN (SELECT competition_season_id FROM competition_season WHERE season_id = ?)';
const LAST_TWO = 'competition_season_id IN (SELECT competition_season_id FROM competition_season WHERE season_id >= ? - 1)';
const THESE_STAGES = `stage_id IN (SELECT stage_id FROM competition_stage WHERE ${THIS_SEASON})`;
const THESE_MATCHES = `match_id IN (SELECT match_id FROM match WHERE ${THIS_SEASON})`;

/**
 * Was beim Laden in den Speicher kommt. Ältere Zeilen bleiben in der Datei und werden erst gelesen, wenn eine Ansicht sie braucht.
 * Muss genau dem entsprechen, was der Saisonwechsel im Speicher behält (simulation/season.ts), sonst verläuft das Spiel nach dem Laden anders.
 * Ein `?` steht für die laufende Saison.
 */
const WINDOW: Partial<Record<keyof WorldTables, string>> = {
  player: LIVING,
  player_career_event: `player_id IN (SELECT player_id FROM player WHERE ${LIVING})`,
  contract: "status IN ('active', 'pre_contract')",
  competition_season: 'season_id >= ? - 1', competition_entry: LAST_TWO, final_standing: LAST_TWO,
  competition_stage: THIS_SEASON, match: THIS_SEASON, stage_club: THESE_STAGES, knockout_tie: THESE_STAGES, match_event: THESE_MATCHES, match_stats: THESE_MATCHES, player_match_stats: THESE_MATCHES,
  transfer: 'season_id = ?', player_season_stats: 'season_id = ?', player_development: 'season_id = ?', market_youth: 'season_id = ?', club_objective: 'season_id = ?', club_season: 'season_id = ?',
  processed_step: "game_date >= CAST(? AS INTEGER) || '-07-01'",
  player_injury: "status = 'active' OR return_date >= CAST(? AS INTEGER) || '-07-01'",
  finance_entry: 'season_id >= ? - 1',
  loan: "status = 'active'",
  transfer_offer: "status IN ('pending', 'negotiation', 'accepted') OR created_on >= CAST(? AS INTEGER) || '-07-01'",
  inbox_message: "sent_on >= (CAST(? AS INTEGER) - 1) || '-07-01'",
  player_career_goal: "status = 'active'",
  event: "status = 'open' OR created_on >= (CAST(? AS INTEGER) - 1) || '-07-01'",
  event_player: "event_id IN (SELECT event_id FROM event WHERE status = 'open' OR created_on >= (CAST(? AS INTEGER) - 1) || '-07-01')",
  manager: "career_status <> 'retired'",
  manager_tenure: "end_date IS NULL OR end_date >= CAST(? AS INTEGER) || '-06-30'",
};

function readWorld(db: SqlDriver, season: number): WorldTables {
  return Object.fromEntries(WORLD_TABLES.map((table) => {
    const where = WINDOW[table] ?? '';
    const params: SqlValue[] = where.includes('?') ? [season] : [];
    return [table, readRows(db, table, where, params)];
  })) as unknown as WorldTables;
}

/** Öffnet einen vorhandenen Spielstand, hebt ihn auf die neuste Version und liest die Welt in den Speicher. */
export function loadSave(db: SqlDriver, migrations: readonly Migration[]): LoadedSave {
  migrate(db, migrations);
  const info = readSaveInfo(db);
  const world = readWorld(db, info.currentSeasonId);
  const manager = world.manager.find((m) => m.isUser === 1)!;
  const tenure = world.manager_tenure.find((t) => t.managerId === manager.managerId && t.endDate === null);
  return { info, world, managerId: manager.managerId, clubId: tenure?.clubId ?? 0 };
}

/** Simulator für einen geladenen Spielstand. */
export function simulatorFor(save: LoadedSave): Simulator {
  return new Simulator({ world: save.world, seed: save.info.worldSeed, gameDate: save.info.gameDate, clubId: save.clubId });
}
