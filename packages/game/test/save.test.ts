import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { WORLD_TABLES } from '@fm/engine';
import { insertRows, migrate } from '@fm/db';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { CareerInputError, simulatorFor, careerView, checkWorld, clubView, createCareer, createSave, loadSave, startClubCandidates, validateCareerOptions, type CareerOptions, type NewSave } from '../src/index.ts';

const directory = mkdtempSync(join(tmpdir(), 'fm-test-'));
afterAll(() => rmSync(directory, { recursive: true }));

const options: CareerOptions = { seed: 'karriere', leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'talentScout', experience: 'assistant' } };
const save: NewSave = { saveId: 's1', name: 'Test', createdAt: '2026-12-16T12:00:00Z', career: options };
const sorted = (rows: readonly object[]): string[] => rows.map((r) => JSON.stringify(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)))).sort();

describe('Neue Karriere', () => {
  const career = createCareer(options);

  it('setzt den Spieler bei einem schwachen Verein der gewählten Liga ein', () => {
    const candidates = startClubCandidates(career.world, 'switzerland-2');
    expect(candidates).toHaveLength(3);
    expect(candidates).toContain(career.clubId);
    expect(clubView(career.world, career.clubId, '2026-07-01').strengthRank!.rank).toBeGreaterThanOrEqual(8);
    expect(checkWorld(career.world, '2026-07-01')).toEqual([]);
  });
  it('löst den bisherigen Trainer sauber ab', () => {
    const tenures = career.world.manager_tenure.filter((t) => t.clubId === career.clubId);
    expect(tenures.filter((t) => t.endDate === null).map((t) => t.managerId)).toEqual([career.managerId]);
    const before = tenures.find((t) => t.endDate !== null)!;
    expect(before.startDate < before.endDate!).toBe(true);
    expect(career.world.manager.find((m) => m.managerId === before.managerId)!.careerStatus).toBe('unemployed');
  });
  it('verlost je nach Seed verschiedene Vereine', () => {
    const clubs = ['a', 'b', 'c', 'd', 'e', 'f'].map((seed) => { const c = createCareer({ ...options, seed }); return c.world.club.find((x) => x.clubId === c.clubId)!.name; });
    expect(new Set(clubs).size).toBeGreaterThan(3);
  });
  it('weist falsche Eingaben verständlich ab', () => {
    const bad = (change: Partial<CareerOptions['manager']>, league = options.leagueKey) => () => validateCareerOptions({ ...options, leagueKey: league, manager: { ...options.manager, ...change } });
    expect(bad({ firstName: '  ' })).toThrow(CareerInputError);
    expect(bad({ age: 12 })).toThrow(/Alter/);
    expect(bad({}, 'switzerland-1')).toThrow(/Liga/);
  });
});

describe('Speichern und Laden', () => {
  const file = join(directory, 'karriere.sqlite');
  it('übersteht einen Neustart ohne Verlust', () => {
    const db = openNodeDatabase(file);
    const generated = createCareer(options);
    const career = createSave(db, loadMigrations(), save);
    expect(careerView(career, '2026-07-01')).toEqual(careerView(generated, '2026-07-01'));
    expect(db.all('PRAGMA foreign_key_check')).toEqual([]);
    db.close();
    expect(existsSync(file)).toBe(true);

    const again = openNodeDatabase(file);
    const loaded = loadSave(again, loadMigrations());
    for (const table of WORLD_TABLES) expect(sorted(loaded.world[table]), table).toEqual(sorted(generated.world[table]));
    expect(loaded).toMatchObject({ managerId: career.managerId, clubId: career.clubId, info: { name: 'Test', worldSeed: 'karriere', gameDate: '2026-07-01', currentSeasonId: 2026 } });
    expect(loaded.world).toEqual(career.world);
    again.close();
  });
  it('hinterlässt bei einem Abbruch keinen halben Spielstand', () => {
    const db = openNodeDatabase();
    const failing = { ...db, run: (sql: string, params?: readonly (string | number | null)[]) => { if (sql.startsWith('INSERT INTO final_standing')) throw new Error('Speicher voll'); db.run(sql, params); } };
    expect(() => createSave(failing, loadMigrations(), save)).toThrow('Speicher voll');
    expect(db.all('SELECT COUNT(*) AS n FROM club')[0]!['n']).toBe(0);
    db.close();
  });
  it('öffnet einen Spielstand aus Etappe 2 und spielt ihn weiter', () => {
    const db = openNodeDatabase();
    migrate(db, loadMigrations().slice(0, 1));
    const old = createCareer(options);
    db.exec('PRAGMA foreign_keys = OFF');
    for (const table of WORLD_TABLES) insertRows(db, table, old.world[table]);
    db.run("INSERT INTO save_game (save_id, name, world_seed, world_generation_version, balance_version, created_at, game_date, current_season_id) VALUES ('alt', 'Alt', 'karriere', 1, 1, '2026-12-01', '2026-07-01', 2026)");
    db.exec('PRAGMA foreign_keys = ON');
    const simulator = simulatorFor(loadSave(db, loadMigrations()));
    simulator.advanceUntil('2026-08-10', () => simulator.save(db));
    const loaded = loadSave(db, loadMigrations());
    expect(loaded.info.gameDate).toBe('2026-08-10');
    expect(loaded.world.match.some((m) => m.status === 'played')).toBe(true);
    expect(checkWorld(loaded.world, '2026-08-10')).toEqual([]);
    expect(db.all('PRAGMA foreign_key_check')).toEqual([]);
  });
  it('lehnt fremde Dateien ab', () => {
    const db = openNodeDatabase();
    expect(() => loadSave(db, loadMigrations())).toThrow(/keinen Spielstand/);
    db.close();
  });
});

describe('Verborgenes Potenzial', () => {
  it('taucht in keiner Ansicht auf', () => {
    const career = createCareer(options);
    const view = careerView(career, '2026-07-01');
    const keys = new Set<string>();
    const visit = (value: unknown): void => {
      if (value && typeof value === 'object') for (const [key, child] of Object.entries(value)) { keys.add(key.toLowerCase()); visit(child); }
    };
    visit(view);
    expect([...keys].filter((k) => k.includes('potential') || k.includes('limit') || k.includes('rate'))).toEqual([]);
    // Ändert sich nur das Potenzial, darf sich an der Ansicht nichts ändern.
    for (const p of career.world.player_potential) p.hiddenPotential = 100;
    expect(careerView(career, '2026-07-01')).toEqual(view);
  });
});
