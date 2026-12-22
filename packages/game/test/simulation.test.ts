import { describe, expect, it } from 'vitest';
import { COUNTRIES, LEAGUES } from '@fm/config';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { generateWorld, WORLD_TABLES, type WorldTables } from '@fm/engine';
import { addDays, checkSeason, checkWorld, createSave, loadSave, Simulator, simulatorFor, standingOf, type CareerOptions } from '../src/index.ts';

const career: CareerOptions = { seed: 'saison', leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'talentScout', experience: 'assistant' } };
const save = { saveId: 's1', name: 'Test', createdAt: '2026-12-16T12:00:00Z', career };
const sorted = (rows: readonly object[]): string[] => rows.map((r) => JSON.stringify(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)))).sort();
const expectSameWorld = (actual: WorldTables, expected: WorldTables): void => {
  for (const table of WORLD_TABLES) expect(sorted(actual[table]), table).toEqual(sorted(expected[table]));
};

describe('Eine Saison', { timeout: 180_000 }, () => {
  it.each(['eins', 'zwei', 'drei'])('Seed %s: alle Wettbewerbe gehen auf, die Welt bleibt jeden Monat gültig', (seed) => {
    const simulator = new Simulator({ world: generateWorld(seed), seed, gameDate: '2026-07-01', clubId: 5 });
    const { world } = simulator;
    const problems: string[] = [];
    const leagueBefore = new Map(world.club.map((c) => [c.clubId, c.leagueId]));
    simulator.advanceUntil('2027-06-30', ({ date }) => {
      simulator.discardChanges();
      if (date.endsWith('-01') || date.endsWith('-31')) problems.push(...checkWorld(world, addDays(date, 1)).map((p) => `${date}: ${p}`), ...checkSeason(world, 2026));
    });
    expect(problems).toEqual([]);
    expect(checkSeason(world, 2026)).toEqual([]);

    const cups = world.competition.filter((c) => c.type === 'domestic_cup');
    expect(cups).toHaveLength(4);
    for (const cup of cups) {
      const entry = world.competition_season.find((s) => s.competitionId === cup.competitionId && s.seasonId === 2026)!;
      const ties = world.knockout_tie.filter((t) => simulator.context.stages.get(t.stageId)!.competitionSeasonId === entry.competitionSeasonId);
      const clubs = world.club.filter((c) => c.countryId === cup.countryId && c.leagueId !== null).length;
      expect(ties, cup.name).toHaveLength(clubs - 1);
      expect(new Set(ties.map((t) => (t.winnerClubId === t.clubAId ? t.clubBId : t.clubAId))).size, 'jeder verliert höchstens einmal').toBe(clubs - 1);
      expect(entry.winnerClubId).not.toBeNull();
    }
    // Details nur für den eigenen Verein.
    const own = new Set(world.match.filter((m) => m.homeClubId === 5 || m.awayClubId === 5).map((m) => m.matchId));
    expect(new Set(world.match_stats.map((m) => m.matchId))).toEqual(own);

    const tables = new Map(LEAGUES.map((l) => [l.key, standingOf(simulator.context, l)]));
    simulator.advanceDay();
    expect(simulator.date).toBe('2027-07-01');
    expect(checkWorld(world, '2027-07-01')).toEqual([]);
    for (const [i, league] of LEAGUES.entries()) {
      const table = tables.get(league.key)!;
      for (const row of table.slice(-league.directRelegation)) expect(world.club.find((c) => c.clubId === row.clubId)!.leagueId, league.key).not.toBe(i + 1);
      for (const row of table.slice(0, league.directPromotion)) expect(world.club.find((c) => c.clubId === row.clubId)!.leagueId, league.key).toBe(i);
    }
    expect([...leagueBefore].filter(([id, before]) => world.club.find((c) => c.clubId === id)!.leagueId !== before).length).toBeGreaterThan(40);

    // Neue Saison: Spielpläne stehen, 18-Jährige sind ohne Verein auf dem Markt.
    expect(world.season.filter((s) => s.status === 'active').map((s) => s.seasonId)).toEqual([2027]);
    expect(checkSeason(world, 2027)).toEqual([]);
    expect(world.match.every((m) => m.status === 'scheduled' && m.matchDate >= '2027-07-01')).toBe(true);
    expect(world.market_youth.length).toBeGreaterThanOrEqual(20);
    for (const m of world.market_youth) expect(world.player.find((p) => p.playerId === m.playerId)!.careerStatus).toBe('free_agent');
    expect(COUNTRIES.length).toBe(4);
  });
});

describe('Speichern während der Saison (T-28)', { timeout: 180_000 }, () => {
  it('Schliessen und Weiterspielen ergibt dieselbe Welt wie ohne Unterbruch, auch über den Saisonwechsel', () => {
    const db = openNodeDatabase();
    const continuous = simulatorFor(createSave(openNodeDatabase(), loadMigrations(), save));
    let interrupted = simulatorFor(createSave(db, loadMigrations(), save));
    for (const stop of ['2026-07-02', '2026-08-20', '2026-12-28', '2027-06-08', '2027-07-01', '2027-09-30']) {
      continuous.advanceUntil(stop);
      interrupted.advanceUntil(stop, () => interrupted.save(db));
      const loaded = loadSave(db, loadMigrations());
      expect(loaded.info.gameDate).toBe(stop);
      expectSameWorld(loaded.world, interrupted.world);
      expectSameWorld(loaded.world, continuous.world);
      interrupted = simulatorFor(loaded);
    }
    expect(db.all('PRAGMA foreign_key_check')).toEqual([]);
    expect(db.all('PRAGMA integrity_check')[0]!['integrity_check']).toBe('ok');
    // Die alte Saison steht noch in der Datei, nur nicht mehr im Speicher.
    expect(Number(db.all('SELECT COUNT(*) AS n FROM match WHERE match_date < ?', ['2027-07-01'])[0]!['n'])).toBeGreaterThan(4500);
    expect(interrupted.world.match.some((m) => m.matchDate < '2027-07-01')).toBe(false);
  });

  it('ein Abbruch beim Speichern lässt den letzten Tag unversehrt', () => {
    const db = openNodeDatabase();
    const simulator = simulatorFor(createSave(db, loadMigrations(), save));
    simulator.advanceDay();
    simulator.save(db);
    simulator.advanceDay();
    const failing = { ...db, run: (sql: string, params?: readonly (string | number | null)[]) => { if (sql.startsWith('UPDATE save_game')) throw new Error('Speicher voll'); db.run(sql, params); } };
    expect(() => simulator.save(failing)).toThrow('Speicher voll');
    expect(loadSave(db, loadMigrations()).info.gameDate).toBe('2026-07-02');
    // Die Änderungen sind nicht verloren: der nächste Versuch holt alles nach.
    simulator.save(db);
    expectSameWorld(loadSave(db, loadMigrations()).world, simulator.world);
  });
});
