import { describe, expect, it } from 'vitest';
import { COUNTRIES, LEAGUES, NATIONS, playerConfig, worldConfig } from '@fm/config';
import { generateWorld, isReservedPerson, isReservedPlace, NAME_POOLS, NATION_POOLS, NameFactory, createRng, leaguesOf, type NamePoolKey } from '@fm/engine';
import { checkWorld } from '../src/index.ts';

const SEEDS = ['alpha', 'beta', 'gamma', 'delta', 'w7-2'];
const worlds = new Map(SEEDS.map((seed) => [seed, generateWorld(seed)]));
const TODAY = '2026-07-01';

describe('Weltgenerierung', () => {
  it.each(SEEDS)('Seed %s erfüllt alle Weltregeln', (seed) => {
    expect(checkWorld(worlds.get(seed)!, TODAY)).toEqual([]);
  });

  it('ergibt bei gleichem Seed exakt dieselbe Welt, bei anderem eine andere', () => {
    expect(generateWorld('alpha')).toEqual(worlds.get('alpha'));
    expect(worlds.get('alpha')!.club.map((c) => c.name)).not.toEqual(worlds.get('beta')!.club.map((c) => c.name));
  });

  it('die Weltprüfung schlägt bei kaputten Welten an', () => {
    const broken = structuredClone(worlds.get('alpha')!);
    broken.contract.pop();
    broken.market_youth.length = 5;
    broken.club[0]!.leagueId = null;
    const problems = checkWorld(broken, TODAY).join('\n');
    expect(problems).toMatch(/Status active passt nicht/);
    expect(problems).toMatch(/Nur 5 neue 18-Jährige/);
    expect(problems).toMatch(/19 statt 20 Vereine/);
  });

  it('trifft die Ligastärke je Land auf einen Punkt genau', () => {
    for (const world of worlds.values()) {
      const overall = new Map(world.player_state.map((s) => [s.playerId, s.overall]));
      for (const country of COUNTRIES) {
        for (const league of leaguesOf(country)) {
          const leagueId = world.league.find((l) => l.key === league.key)!.leagueId;
          const clubs = new Set(world.club.filter((c) => c.leagueId === leagueId).map((c) => c.clubId));
          const values = world.contract.filter((c) => clubs.has(c.clubId)).map((c) => overall.get(c.playerId)!);
          const mean = values.reduce((a, b) => a + b, 0) / values.length;
          expect(Math.abs(mean - worldConfig.countries[country].leagues[league.tier - 1]!.overall), league.key).toBeLessThan(1);
        }
      }
    }
  });

  it('hält Alter und Talente nahe an den Zielwerten', () => {
    for (const world of worlds.values()) {
      const pros = new Set(world.contract.map((c) => c.playerId));
      const elite = world.player_potential.filter((p) => pros.has(p.playerId) && p.hiddenPotential >= 90).length;
      expect(elite).toBeGreaterThan(50);
      expect(elite).toBeLessThan(150);
      const ages = world.player.filter((p) => pros.has(p.playerId)).map((p) => 2026 - Number(p.dateOfBirth.slice(0, 4)) - (p.dateOfBirth.slice(5) > '07-01' ? 1 : 0));
      for (const band of playerConfig.ageDistribution) {
        const share = (100 * ages.filter((a) => a >= band.min && a <= band.max).length) / ages.length;
        expect(Math.abs(share - band.share), `${band.min}-${band.max}`).toBeLessThan(3);
      }
    }
  });

  it('bringt mehr Toptalente aus starken Nationen als aus der Schweiz', () => {
    const count = new Map<string, number>();
    for (const world of worlds.values()) {
      const top = new Set(world.player_potential.filter((p) => p.hiddenPotential >= 81).map((p) => p.playerId));
      const key = new Map(world.country.map((c) => [c.countryId, c.key]));
      for (const p of world.player) if (top.has(p.playerId)) count.set(key.get(p.nationalityId)!, (count.get(key.get(p.nationalityId)!) ?? 0) + 1);
    }
    for (const nation of ['spain', 'england', 'germany', 'france', 'argentina', 'brazil']) expect(count.get(nation), nation).toBeGreaterThan(count.get('switzerland')!);
  });

  it('erzeugt 100 Vereinslose und 50 künftige Spieler zwischen 2028 und 2029', () => {
    for (const world of worlds.values()) {
      expect(world.player.filter((p) => p.careerStatus === 'free_agent')).toHaveLength(100);
      const future = world.player.filter((p) => p.careerStatus === 'future');
      expect(future).toHaveLength(50);
      for (const p of future) expect(['2028-07-01', '2029-07-01']).toContain(p.appearsOn);
    }
  });
});

describe('Vorgeschichte', () => {
  it('Schlusstabellen 2025/26 gehen auf und passen zu den heutigen Ligen', () => {
    for (const world of worlds.values()) {
      for (const league of LEAGUES) {
        const competitionId = world.competition.find((c) => c.key === league.key)!.competitionId;
        const season = world.competition_season.find((s) => s.competitionId === competitionId && s.seasonId === 2025)!;
        const table = world.final_standing.filter((f) => f.competitionSeasonId === season.competitionSeasonId).sort((a, b) => a.position - b.position);
        expect(table).toHaveLength(league.clubs);
        const sum = (f: (r: (typeof table)[number]) => number): number => table.reduce((s, r) => s + f(r), 0);
        expect(sum((r) => r.wins)).toBe(sum((r) => r.losses));
        expect(sum((r) => r.goalsFor)).toBe(sum((r) => r.goalsAgainst));
        for (let i = 1; i < table.length; i++) expect(table[i - 1]!.points).toBeGreaterThanOrEqual(table[i]!.points);
        expect(season.winnerClubId).toBe(table[0]!.clubId);

        const today = (clubId: number): number => world.league.find((l) => l.leagueId === world.club.find((c) => c.clubId === clubId)!.leagueId)?.divisionLevel ?? leaguesOf(league.country).length + 1;
        for (const row of table) {
          const expected = row.outcome === 'promoted' ? league.tier - 1 : row.outcome === 'relegated' ? league.tier + 1 : league.tier;
          expect(today(row.clubId), `${league.key} Rang ${row.position}`).toBe(expected);
        }
        expect(table.slice(-league.directRelegation).every((r) => r.outcome === 'relegated')).toBe(true);
        expect(table.slice(0, league.directPromotion).every((r) => r.outcome === 'promoted')).toBe(true);
      }
    }
  });

  it('jeder Aufsteiger hat seinen Aufstieg in der Vereinsgeschichte, auch aus dem Reservepool', () => {
    for (const world of worlds.values()) {
      const season2025 = new Set(world.competition_season.filter((s) => s.seasonId === 2025).map((s) => s.competitionSeasonId));
      const listed = new Set(world.final_standing.filter((f) => season2025.has(f.competitionSeasonId)).map((f) => f.clubId));
      const fromReserve = world.club.filter((c) => c.leagueId !== null && !listed.has(c.clubId));
      expect(fromReserve).toHaveLength(2 + 4 + 1 + 4);
      for (const club of fromReserve) expect(world.club_honour.some((h) => h.clubId === club.clubId && h.type === 'promotion' && h.seasonYear === 2025), club.name).toBe(true);
    }
  });

  it('grosse Titel gehen fast nur an Vereine mit hoher Reputation und nie vor die Gründung', () => {
    for (const world of worlds.values()) {
      const club = new Map(world.club.map((c) => [c.clubId, c]));
      for (const h of world.club_honour) expect(h.seasonYear).toBeGreaterThan(club.get(h.clubId)!.foundedYear);
      const titles = world.club_honour.filter((h) => h.type === 'diamond_league').map((h) => club.get(h.clubId)!.reputation);
      expect(Math.min(...titles)).toBeGreaterThan(45);
      expect(world.club_honour.filter((h) => h.type === 'cup')).toHaveLength(4 * 30);
    }
  });
});

describe('Namen', () => {
  it('jedes Land hat Namenslisten', () => {
    for (const nation of NATIONS) {
      const pools = Object.keys(NATION_POOLS[nation.key] ?? {}) as NamePoolKey[];
      expect(pools.length, nation.name).toBeGreaterThan(0);
      for (const key of pools) expect(NAME_POOLS[key].first.length * NAME_POOLS[key].last.length).toBeGreaterThan(300);
    }
  });
  it('erkennt reale Spieler und Orte, auch ohne Akzente', () => {
    expect(isReservedPerson('Granit', 'Xhaka')).toBe(true);
    expect(isReservedPerson('Luka', 'Modric')).toBe(true);
    expect(isReservedPerson('THOMAS', 'Muller')).toBe(true);
    expect(isReservedPerson('Urs', 'Zbinden')).toBe(false);
    expect(isReservedPlace('Zurich')).toBe(true);
    expect(isReservedPlace('Málaga')).toBe(true);
    expect(isReservedPlace('Heronmere')).toBe(false);
  });
  it('vergibt 3000 englische Namen ohne Wiederholung', () => {
    const names = new NameFactory(createRng('namen'));
    const all = Array.from({ length: 3000 }, () => names.next('england')).map((n) => `${n.first} ${n.last}`);
    expect(new Set(all).size).toBe(3000);
  });
});
