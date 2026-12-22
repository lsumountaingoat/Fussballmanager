import { describe, expect, it } from 'vitest';
import { financeConfig } from '@fm/config';
import { generateWorld, type WorldTables } from '@fm/engine';
import { checkWorld, Simulator } from '../src/index.ts';

const USER = 5;
const copy = (world: WorldTables) => new Map(world.club_finance.map((f) => [f.clubId, f.balance]));

describe('Finanzen einer Saison (T-71 bis T-74)', { timeout: 240_000 }, () => {
  const simulator = new Simulator({ world: generateWorld('geld'), seed: 'geld', gameDate: '2026-07-01', clubId: USER });
  const { world } = simulator;
  const start = copy(world);
  const startDebt = new Map(world.club_finance.map((f) => [f.clubId, f.debt]));
  const lowest = { margin: Infinity };
  const userHome: { matchId: number; attendance: number | null; neutral: number }[] = [];
  const userAway: number[] = [];
  simulator.advanceUntil('2027-07-01', ({ matches }) => {
    for (const m of matches) {
      if (m.homeClubId === USER) userHome.push({ matchId: m.matchId, attendance: m.attendance, neutral: m.neutralVenue });
      if (m.awayClubId === USER) userAway.push(m.matchId);
    }
    simulator.discardChanges();
    for (const f of world.club_finance) lowest.margin = Math.min(lowest.margin, f.balance + f.creditLimit);
  });

  it('T-71: das Konto ändert sich genau um die Summe der Buchungen', () => {
    const sums = new Map<number, number>();
    for (const e of world.finance_entry) sums.set(e.clubId, (sums.get(e.clubId) ?? 0) + e.amount);
    for (const f of world.club_finance) expect(f.balance - start.get(f.clubId)!, `Verein ${f.clubId}`).toBe(sums.get(f.clubId) ?? 0);
  });

  it('T-72: kein Konto liegt je unter dem Kreditrahmen, und die Welt bleibt gültig', () => {
    expect(lowest.margin).toBeGreaterThanOrEqual(0);
    expect(checkWorld(world, '2027-07-01')).toEqual([]);
  });

  it('T-73: Eintritt gibt es nur bei Heimspielen ohne neutralen Platz, mit gemeldeter Zuschauerzahl', () => {
    const tickets = world.finance_entry.filter((e) => e.clubId === USER && e.type === 'tickets');
    const home = userHome.filter((m) => m.neutral === 0);
    expect(home.length).toBeGreaterThan(10);
    expect(tickets).toHaveLength(home.length);
    expect(tickets.every((t) => t.amount > 0)).toBe(true);
    for (const m of userHome) expect(m.attendance, 'Zuschauerzahl fehlt').toBeGreaterThan(0);
    const away = new Set(userAway.map((id) => `t${id}:${USER}:tickets`));
    expect(world.finance_entry.filter((e) => away.has(e.sourceKey))).toEqual([]);
  });

  it('T-74: Preisgelder gehen an alle Ligavereine, der Meister bekommt mehr als der Letzte', () => {
    const prize = new Map<number, number>();
    for (const e of world.finance_entry) if (e.type === 'prizeMoney' && e.entryDate === '2027-06-30') prize.set(e.clubId, (prize.get(e.clubId) ?? 0) + e.amount);
    const tables = new Map<number, typeof world.final_standing>();
    for (const f of world.final_standing) if (world.competition_season.find((s) => s.competitionSeasonId === f.competitionSeasonId)?.seasonId === 2026) tables.set(f.competitionSeasonId, [...(tables.get(f.competitionSeasonId) ?? []), f]);
    expect(tables.size).toBe(12);
    for (const [id, table] of tables) {
      const first = table.find((f) => f.position === 1)!;
      const last = table.find((f) => f.position === table.length)!;
      expect(prize.get(first.clubId)!, `Wettbewerb ${id}`).toBeGreaterThan(prize.get(last.clubId)!);
    }
  });

  it('die Wirtschaft ist je Liga ausgeglichen: Marge im Mittel zwischen -10 und +20 %', () => {
    for (const league of world.league) {
      const ids = world.club.filter((c) => c.leagueId === league.leagueId).map((c) => c.clubId);
      const income = world.finance_entry.filter((e) => ids.includes(e.clubId) && e.seasonId === 2026 && e.amount > 0 && e.type !== 'investor').reduce((s, e) => s + e.amount, 0);
      const out = world.finance_entry.filter((e) => ids.includes(e.clubId) && e.seasonId === 2026 && e.amount < 0).reduce((s, e) => s - e.amount, 0);
      const margin = (income - out) / income;
      expect(margin, `${league.key} Marge`).toBeGreaterThan(-0.1);
      expect(margin, `${league.key} Marge`).toBeLessThan(0.2);
    }
    expect(financeConfig.weeksPerYear).toBe(52);
    expect([...startDebt.values()].every((d) => d >= 0)).toBe(true);
  });
});
