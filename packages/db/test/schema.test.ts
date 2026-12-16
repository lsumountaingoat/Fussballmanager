import { beforeEach, describe, expect, it } from 'vitest';
import { ATTRIBUTES, competitionConfig, economyConfig, NATIONS, POSITIONS, SKILL_CATEGORIES } from '@fm/config';
import { migrate, SaveTooNewError, schemaVersion, type SqlDriver } from '../src/index.ts';
import { loadMigrations, openNodeDatabase } from '../src/node.ts';

let db: SqlDriver;

/** Kleinste gültige Welt: ein Land, eine Liga, vier Vereine, drei Spieler. */
function seed(): void {
  db.exec(`
    INSERT INTO country VALUES (1, 'switzerland', 'Schweiz', 'SUI', 'Europa', 1, 'west_europe', 60, 60, 65, 70);
    INSERT INTO region VALUES (1, 1, 'Bern', 500000, 1.0, 50);
    INSERT INTO season VALUES (2026, '2026-07-01', '2027-06-30', 'active'), (2027, '2027-07-01', '2028-06-30', 'upcoming');
    INSERT INTO league VALUES (1, 'switzerland-2', 1, 'Liga', 2, 40, 40);
    INSERT INTO competition VALUES (1, 'league-1', 'Liga', 'league', 1, 1, 40), (2, 'cup-1', 'Pokal', 'domestic_cup', 1, NULL, 50);
    INSERT INTO competition_season VALUES (1, 1, 2026, NULL, 'active'), (2, 2, 2026, NULL, 'active');
    INSERT INTO competition_stage VALUES (1, 1, 1, 'table', 'Hauptrunde', NULL), (2, 1, 2, 'table', 'Spitzengruppe', 1), (3, 2, 1, 'knockout', '1. Runde', NULL);
  `);
  for (let id = 1; id <= 4; id++) {
    db.run(`INSERT INTO club VALUES (?, ?, ?, 1, 1, 1, 1900, '#111111', '#eeeeee', 'x', 'secondDivision', 'youth', 40, 5000, 40, 50, '4-4-2', 'balanced', NULL)`, [id, `Verein ${id}`, `V${id}`]);
    db.run('INSERT INTO stage_club VALUES (1, ?, 0)', [id]);
  }
  db.exec('INSERT INTO stage_club VALUES (2, 1, 0), (2, 2, 0);');
  for (let id = 1; id <= 3; id++) {
    db.run(`INSERT INTO player VALUES (?, 'Max', 'Muster', '2004-01-01', 1, NULL, 1, 180, 'left', 'ZM', 50, 50, 50, 50, 50, 20, 'active', NULL, '2026-07-01', ?)`, [id, `start:${id}`]);
  }
}
const contract = (player: number, club: number, status = 'active'): void =>
  db.run(`INSERT INTO contract (player_id, club_id, start_date, end_date, weekly_salary, squad_role, status) VALUES (?, ?, '2026-07-01', '2028-06-30', 1000, 'regular', ?)`, [player, club, status]);
const play = (stage: number, date: string, home: number, away: number, hg: number, ag: number): void =>
  db.run(`INSERT INTO match (competition_season_id, stage_id, matchday, match_date, home_club_id, away_club_id, status, home_goals, away_goals) VALUES (1, ?, 1, ?, ?, ?, 'played', ?, ?)`, [stage, date, home, away, hg, ag]);

beforeEach(() => {
  db = openNodeDatabase();
  migrate(db, loadMigrations());
  seed();
});

describe('Migrationen', () => {
  it('laufen einmal und danach nicht mehr', () => {
    const migrations = loadMigrations();
    expect(schemaVersion(db)).toBe(migrations.length);
    expect(migrate(db, migrations)).toBe(migrations.length);
  });
  it('lassen den Spielstand bei einem Fehler unverändert', () => {
    const next = loadMigrations().length + 1;
    const broken = { version: next, name: 'kaputt', sql: 'CREATE TABLE neu (id INTEGER); INSERT INTO gibt_es_nicht VALUES (1);' };
    expect(() => migrate(db, [...loadMigrations(), broken])).toThrow();
    expect(schemaVersion(db)).toBe(next - 1);
    expect(db.all(`SELECT name FROM sqlite_master WHERE name = 'neu'`)).toEqual([]);
    expect(db.all('SELECT COUNT(*) AS n FROM player')[0]!['n']).toBe(3);
  });
  it('lehnen Spielstände aus einer neueren App ab', () => {
    db.exec('PRAGMA user_version = 999');
    expect(() => migrate(db, loadMigrations())).toThrow(SaveTooNewError);
  });
});

describe('Schema und Konfiguration stimmen überein', () => {
  const definition = (table: string): string => String(db.all('SELECT sql FROM sqlite_master WHERE name = ?', [table])[0]!['sql']);
  it('Attribute', () => {
    const columns = db.all('PRAGMA table_info(player_attributes)').map((c) => c['name']).filter((name) => name !== 'player_id');
    expect(columns).toEqual(ATTRIBUTES.map((a) => a.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)));
  });
  it('Positionen, Skillkategorien, Einrichtungen, Regionen, Finanzstatus', () => {
    for (const value of POSITIONS) expect(definition('player')).toContain(`'${value}'`);
    for (const value of SKILL_CATEGORIES) expect(definition('manager_skill')).toContain(`'${value}'`);
    for (const value of economyConfig.facilityTypes) expect(definition('club_facility')).toContain(`'${value}'`);
    for (const { region } of NATIONS) expect(definition('country')).toContain(`'${region}'`);
    for (const value of economyConfig.financialStatus) expect(definition('club_finance')).toContain(`'${value}'`);
  });
  it('alle Fremdschlüssel zeigen auf vorhandene Spalten', () => {
    for (const { name } of db.all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)) {
      for (const fk of db.all(`PRAGMA foreign_key_list(${String(name)})`)) {
        const target = db.all(`PRAGMA table_info(${String(fk['table'])})`).map((c) => c['name']);
        expect(target, `${String(name)}.${String(fk['from'])}`).toContain(fk['to']);
      }
    }
  });
});

describe('Verträge, Leihen, Transfers', () => {
  it('erlaubt nur einen aktiven Vertrag, aber einen Vorvertrag daneben', () => {
    contract(1, 1);
    expect(() => contract(1, 2)).toThrow();
    contract(1, 2, 'pre_contract');
    expect(() => contract(1, 3, 'pre_contract')).toThrow();
  });
  it('ordnet Leihspieler dem Leihverein zu, der Vertrag bleibt beim Stammverein', () => {
    contract(1, 1);
    const loan = `INSERT INTO loan (player_id, parent_club_id, loan_club_id, start_date, end_date, wage_share_percent, recall_allowed, status) VALUES (1, 1, ?, '2026-08-01', '2027-06-30', 50, 0, 'active')`;
    db.run(loan, [2]);
    expect(db.all('SELECT club_id, contract_club_id FROM squad_member WHERE player_id = 1')).toEqual([{ club_id: 2, contract_club_id: 1 }]);
    expect(() => db.run(loan, [3])).toThrow();
  });
  it('schützt abgeschlossene Transfers', () => {
    db.run(`INSERT INTO transfer (player_id, from_club_id, to_club_id, transfer_date, season_id, type, fee) VALUES (1, 1, 2, '2026-08-01', 2026, 'permanent', 5000)`);
    expect(() => db.run('UPDATE transfer SET fee = 1')).toThrow(/unveränderlich/);
    expect(() => db.run('DELETE FROM transfer')).toThrow(/unveränderlich/);
  });
});

describe('Wettbewerbe', () => {
  it('lässt nur einen Pokal pro Land zu', () => {
    expect(() => db.run(`INSERT INTO competition VALUES (3, 'cup-2', 'Zweiter Pokal', 'domestic_cup', 1, NULL, 50)`)).toThrow();
  });
  it('berechnet die Tabelle aus Resultaten mit den Punkten der Konfiguration', () => {
    play(1, '2026-08-01', 1, 2, 2, 0);
    play(1, '2026-08-08', 1, 3, 1, 1);
    play(1, '2026-08-15', 4, 1, 3, 0);
    const { win, draw, loss } = competitionConfig.points;
    expect(db.all('SELECT matches_played, wins, draws, losses, goal_difference, points FROM stage_table WHERE stage_id = 1 AND club_id = 1')).toEqual([
      { matches_played: 3, wins: 1, draws: 1, losses: 1, goal_difference: -1, points: win + draw + loss },
    ]);
  });
  it('nimmt Punkte und Abzüge in die Split-Runde mit', () => {
    play(1, '2026-08-01', 1, 2, 2, 0);
    play(2, '2027-04-03', 2, 1, 1, 1);
    db.run(`INSERT INTO points_adjustment (stage_id, club_id, points, reason) VALUES (1, 1, -2, 'Lizenz')`);
    expect(db.all('SELECT club_id, matches_played, points FROM stage_table WHERE stage_id = 2 ORDER BY club_id')).toEqual([
      { club_id: 1, matches_played: 2, points: 2 },
      { club_id: 2, matches_played: 2, points: 1 },
    ]);
  });
  it('verhindert zwei Spiele eines Vereins am selben Tag, auch heim und auswärts gemischt', () => {
    play(1, '2026-08-01', 1, 2, 0, 0);
    expect(() => play(1, '2026-08-01', 1, 3, 0, 0)).toThrow();
    expect(() => play(1, '2026-08-01', 3, 1, 0, 0)).toThrow();
    play(1, '2026-08-08', 3, 1, 0, 0);
    expect(() => db.run(`UPDATE match SET match_date = '2026-08-01' WHERE match_date = '2026-08-08'`)).toThrow();
  });
  it('ändert gespielte Resultate nicht mehr', () => {
    play(1, '2026-08-01', 1, 2, 0, 0);
    expect(() => db.run('UPDATE match SET home_goals = 5')).toThrow(/unveränderlich/);
  });
  it('kennt im K.-o.-Duell nur Beteiligte als Sieger', () => {
    expect(() => db.run('INSERT INTO knockout_tie (stage_id, club_a_id, club_b_id, legs, winner_club_id) VALUES (3, 1, 2, 1, 3)')).toThrow();
  });
});

describe('Finanzen, Manager, Ereignisse', () => {
  it('erlaubt ein Minus nur im Kreditrahmen', () => {
    const insert = `INSERT INTO club_finance (club_id, balance, credit_limit, transfer_budget, wage_budget, status) VALUES (?, ?, ?, 0, 0, 'critical')`;
    db.run(insert, [1, -500, 1000]);
    expect(() => db.run(insert, [2, -500, 0])).toThrow();
  });
  it('verbucht XP und Skillstufen korrekt', () => {
    db.run(`INSERT INTO manager (manager_id, is_user, first_name, last_name, date_of_birth, nationality_id, reputation, career_status) VALUES (1, 1, 'A', 'B', '1985-01-01', 1, 20, 'employed')`);
    const xp = `INSERT INTO manager_xp_entry VALUES ('match:1:win', 1, '2026-08-01', NULL, 10)`;
    db.run(xp);
    expect(() => db.run(xp)).toThrow();
    const skill = `INSERT INTO manager_skill VALUES (1, 'tactics', ?, '2026-08-01')`;
    expect(() => db.run(skill, [2])).toThrow(/Vorherige/);
    db.run(skill, [1]);
    db.run(skill, [2]);
  });
  it('schliesst ein Ereignis nur einmal ab', () => {
    db.run(`INSERT INTO event (dedupe_key, type, trigger_reason, probability, severity, title, description, created_on, options, status) VALUES ('k', 't', 'r', 0.5, 1, 'T', 'D', '2026-08-01', '[]', 'open')`);
    const resolve = `UPDATE event SET status = 'resolved', chosen_option = 'a', resolved_on = '2026-08-02'`;
    db.run(resolve);
    expect(() => db.run(resolve)).toThrow(/bereits/);
  });
  it('verlangt für jede Nachricht genau einen echten Anlass', () => {
    expect(() => db.run(`INSERT INTO news_article (published_on, category, headline, body) VALUES ('2026-08-01', 'x', 'H', 'B')`)).toThrow();
  });
});
