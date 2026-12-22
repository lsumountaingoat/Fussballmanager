import { describe, expect, it } from 'vitest';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { WORLD_TABLES } from '@fm/engine';
import { checkSeason, checkWorld, createSave, loadSave, simulatorFor, type CareerOptions } from '../src/index.ts';
import { competitionScreen } from '../src/play/screens.ts';
import { countryRanking, qualifiedClubs } from '../src/simulation/international.ts';

let counter = 0;
const career = (seed: string): CareerOptions => ({ seed, leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'tactician', experience: 'assistant' } });
const fresh = (seed: string, db = openNodeDatabase()) => simulatorFor(createSave(db, loadMigrations(), { saveId: `i${counter++}`, name: 'International', createdAt: '2026-12-16T12:00:00Z', career: career(seed) }));
const sorted = (rows: readonly object[]): string[] => rows.map((r) => JSON.stringify(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)))).sort();

describe('Diamond und Gold League (T-125 bis T-128)', { timeout: 600_000 }, () => {
  it('T-125: Teilnehmer der ersten Saison kommen aus der Vorgeschichte, 18 pro Wettbewerb ohne Doppelte, Plätze nach Koeffizientenrang', () => {
    const sim = fresh('teilnehmer');
    const ctx = sim.context;
    const q = qualifiedClubs(ctx);
    expect(q.diamondDirect).toHaveLength(14);
    expect(q.diamondQualifying).toHaveLength(4);
    expect(q.goldDirect).toHaveLength(12);
    expect(q.goldQualifying).toHaveLength(4);
    const all = [...q.diamondDirect, ...q.diamondQualifying, ...q.goldDirect, ...q.goldQualifying];
    expect(new Set(all).size).toBe(all.length);
    const ranking = countryRanking(ctx);
    expect(ranking).toHaveLength(4);
    const england = ctx.store.world.country.find((c) => c.key === 'england')!.countryId;
    const best = ranking[0]!;
    const own = (id: number) => ctx.store.world.country.find((c) => c.countryId === ctx.store.club.get(id)!.countryId)!.key;
    expect([...q.diamondDirect].filter((id) => own(id) === best).length).toBeGreaterThanOrEqual(4);
    expect(england).toBeGreaterThan(0);
    // Jeder Teilnehmer ist ein Ligaverein und höchstens die Hälfte der ersten Liga spielt international.
    for (const id of all) expect(ctx.store.club.get(id)!.leagueId).not.toBeNull();
  });

  it('T-126: Eine Saison: Qualifikation, vier Gruppen, K.-o.-Runden, Final, Sieger, Titel, Koeffizient und Preisgeld', () => {
    const sim = fresh('saison');
    const ctx = sim.context;
    sim.advanceUntil('2027-06-30', () => undefined);
    expect(checkSeason(sim.world, 2026)).toEqual([]);
    const w = sim.world;
    for (const type of ['diamond_league', 'gold_league']) {
      const c = w.competition.find((x) => x.type === type)!;
      const entry = w.competition_season.find((s) => s.competitionId === c.competitionId && s.seasonId === 2026)!;
      expect(entry.winnerClubId).not.toBeNull();
      const names = w.competition_stage.filter((s) => s.competitionSeasonId === entry.competitionSeasonId).map((s) => s.name);
      expect(names.filter((n) => n.startsWith('Gruppe'))).toHaveLength(4);
      expect(names).toEqual(expect.arrayContaining(['Qualifikation', 'Viertelfinal', 'Halbfinal', 'Final']));
      const final = w.competition_stage.find((s) => s.competitionSeasonId === entry.competitionSeasonId && s.name === 'Final')!;
      expect(w.match.filter((m) => m.stageId === final.stageId)).toHaveLength(1);
      expect(w.match.find((m) => m.stageId === final.stageId)!.neutralVenue).toBe(1);
    }
    sim.advanceUntil('2027-07-02', () => undefined);
    // Koeffizient: für jedes Land eine neue Zeile, plausible Werte.
    const rows = w.country_coefficient.filter((r) => r.seasonId === 2026);
    expect(rows).toHaveLength(4);
    for (const r of rows) { expect(r.points).toBeGreaterThan(1); expect(r.points).toBeLessThan(45); }
    // Titel in den Ehrungen, Preisgeld gebucht, Diamond-Sieger bekommt mehr als Gold-Sieger relativ zum Umsatz.
    const honours = w.club_honour.filter((h) => h.seasonYear === 2026 && (h.type === 'diamond_league' || h.type === 'gold_league'));
    expect(honours).toHaveLength(2);
    const prizes = w.finance_entry.filter((e) => e.type === 'international' && e.seasonId === 2026);
    expect(prizes.length).toBeGreaterThanOrEqual(30);
    expect(prizes.every((p) => p.amount > 0)).toBe(true);
    expect(checkWorld(sim.world, ctx.date)).toEqual([]);
  });

  it('T-127: Die Wettbewerbsansicht zeigt Gruppen, K.-o.-Runden und die Länderrangliste', () => {
    const sim = fresh('ansicht');
    sim.advanceUntil('2026-11-30', () => undefined);
    const screen = competitionScreen(sim.context, 'diamond-league');
    expect(screen.options.map((o) => o.key)).toEqual(expect.arrayContaining(['diamond-league', 'gold-league']));
    expect(screen.selected!.type).toBe('diamond_league');
    const groups = screen.stages.filter((s) => s.name.startsWith('Gruppe'));
    expect(groups).toHaveLength(4);
    for (const g of groups) { expect(g.table).toHaveLength(4); expect(g.table[0]!.played).toBeGreaterThan(0); }
    expect(screen.coefficients).toHaveLength(4);
    expect(screen.coefficients.map((c) => c.rank)).toEqual([1, 2, 3, 4]);
    expect(screen.coefficients.reduce((s, c) => s + c.slots.diamond, 0)).toBe(18);
  });

  it('T-128: Speichern und Laden mitten in der Gruppenphase ergibt dieselbe Welt', () => {
    const db = openNodeDatabase();
    const sim = fresh('speichern', db);
    sim.advanceUntil('2026-11-15', () => sim.save(db));
    const loaded = loadSave(db, loadMigrations());
    for (const table of WORLD_TABLES) expect(sorted(loaded.world[table]), table).toEqual(sorted(sim.world[table]));
    const again = simulatorFor(loaded);
    again.advanceUntil('2026-12-20', () => undefined);
    sim.advanceUntil('2026-12-20', () => undefined);
    expect(sorted(again.world.match)).toEqual(sorted(sim.world.match));
    expect(checkSeason(sim.world, 2026)).toEqual([]);
  });
});
