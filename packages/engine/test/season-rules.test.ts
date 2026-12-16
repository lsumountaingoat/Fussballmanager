import { describe, expect, it } from 'vitest';
import { LEAGUES, playerConfig, squadPlanningConfig } from '@fm/config';
import {
  chemistryTarget, computeTable, createRng, firstPlayoffRound, GROUPS, leaguesOf, matchCount, matchdayCount, monthlyProgress, nextChemistry, nextMorale, nextPlayoffRound, overall, planSquads, recover, refuses, retirementProbability, roundRobin,
  seasonMovements, splitRound, squadRoles, type LeagueOutcome, type PlanningClub, type PoolPlayer,
} from '@fm/engine';
import { createPlayer } from '../../../tools/lib/teams.ts';

const ids = (n: number, from = 1): number[] => Array.from({ length: n }, (_, i) => from + i);

describe('Spielpläne', () => {
  it.each(LEAGUES.map((l) => [l.key, l] as const))('%s: jeder gegen jeden, Heimrecht ausgeglichen', (_, league) => {
    const rounds = roundRobin(ids(league.clubs), league.roundRobins, createRng('plan', league.key));
    const before = league.split ? league.split.groupSizes[0]! - 1 : 0;
    expect(rounds).toHaveLength(matchdayCount(league) - before);
    const pairs = new Map<string, number>();
    const home = new Map<number, number>();
    for (const round of rounds) {
      expect(new Set(round.flatMap((m) => [m.home, m.away])).size).toBe(league.clubs);
      for (const m of round) {
        const key = [m.home, m.away].sort((a, b) => a - b).join('-');
        pairs.set(key, (pairs.get(key) ?? 0) + 1);
        home.set(m.home, (home.get(m.home) ?? 0) + 1);
      }
    }
    expect([...pairs.values()].every((n) => n === league.roundRobins)).toBe(true);
    expect(Math.max(...home.values()) - Math.min(...home.values())).toBeLessThanOrEqual(1);
    if (!league.split) expect(rounds.flat()).toHaveLength(matchCount(league));
  });
  it('kein Verein spielt mehr als dreimal in Folge zu Hause oder auswärts', () => {
    for (const league of LEAGUES) {
      const rounds = roundRobin(ids(league.clubs), league.roundRobins, createRng('folge', league.key));
      for (const club of ids(league.clubs)) {
        const series = rounds.map((r) => (r.some((m) => m.home === club) ? 'H' : 'A')).join('');
        expect(series, `${league.key} ${club}`).not.toMatch(/HHHH|AAAA/);
      }
    }
  });
  it('gleicht das Heimrecht in der Finalrunde der Schweizer Liga aus', () => {
    for (let seed = 0; seed < 20; seed++) {
      const regular = roundRobin(ids(12), 3, createRng('ch', seed)).flat();
      const home = new Map(ids(12).map((id) => [id, regular.filter((m) => m.home === id).length]));
      const rounds = splitRound(ids(6), home, createRng('split', seed));
      expect(rounds).toHaveLength(5);
      for (const id of ids(6)) expect(Math.abs(2 * (home.get(id)! + rounds.flat().filter((m) => m.home === id).length) - 38)).toBeLessThanOrEqual(2);
    }
  });
});

describe('Tabelle', () => {
  it('zählt Punkte, Tordifferenz und Tore in dieser Reihenfolge', () => {
    const table = computeTable([1, 2, 3], [
      { homeClubId: 1, awayClubId: 2, homeGoals: 1, awayGoals: 0 }, { homeClubId: 2, awayClubId: 3, homeGoals: 3, awayGoals: 0 }, { homeClubId: 3, awayClubId: 1, homeGoals: 1, awayGoals: 0 },
    ]);
    expect(table.map((r) => r.clubId)).toEqual([2, 1, 3]);
    expect(table[0]).toMatchObject({ position: 1, points: 3, goalsFor: 3, goalsAgainst: 1, wins: 1, losses: 1, matchesPlayed: 2 });
  });
});

describe('Aufstiegsspiele und Ligawechsel', () => {
  const league = (key: string) => LEAGUES.find((l) => l.key === key)!;
  it('England 2: sechs Teams, Plätze 3 und 4 steigen erst im Halbfinal ein', () => {
    const l = league('england-2');
    const standing = ids(24);
    const first = firstPlayoffRound(l, standing, null, 2027)!;
    expect(first.ties.map((t) => [t.clubA, t.clubB])).toEqual([[5, 8], [6, 7]]);
    const semi = nextPlayoffRound(l, standing, first.name, [8, 6], 2027)!;
    expect(semi.ties.map((t) => [t.clubA, t.clubB, t.dates.length])).toEqual([[8, 3, 2], [6, 4, 2]]);
    const final = nextPlayoffRound(l, standing, semi.name, [3, 6], 2027)!;
    expect(final.ties).toEqual([{ clubA: 3, clubB: 6, dates: ['2027-06-15'], neutral: true }]);
    expect(nextPlayoffRound(l, standing, final.name, [6], 2027)).toBeNull();
  });
  it('Spanien 3 hat keinen Final, beide Halbfinalsieger steigen auf', () => {
    const l = league('spain-3');
    const semi = firstPlayoffRound(l, ids(20), null, 2027)!;
    expect(semi.name).toMatch(/Halbfinal/);
    expect(nextPlayoffRound(l, ids(20), semi.name, [3, 5], 2027)).toBeNull();
  });
  it('in der Relegation wird nur getauscht, wenn der Unterklassige gewinnt', () => {
    const outcomes = (winner: (upper: number[], lower: number[]) => number): LeagueOutcome[] => {
      const leagues = leaguesOf('switzerland');
      const standings = leagues.map((l, i) => ids(l.clubs, i * 100 + 1));
      return leagues.map((l, i) => ({ league: l, standing: standings[i]!, playoffWinners: i === 0 ? [] : [winner(standings[0]!, standings[1]!)] }));
    };
    const reserve = ids(8, 901);
    expect(seasonMovements(outcomes((upper) => upper[10]!), reserve)).toEqual([{ up: [101], down: [12] }, { up: [901], down: [110] }]);
    expect(seasonMovements(outcomes((_, lower) => lower[1]!), reserve)).toEqual([{ up: [101, 102], down: [11, 12] }, { up: [901], down: [110] }]);
  });
});

describe('Zustand der Spieler', () => {
  it('Fitness erholt sich in wenigen Tagen, Ältere brauchen länger', () => {
    const days = (age: number): number => { let f = 84; let n = 0; while (f < 99) { f = recover(f, age, 5); n += 1; } return n; };
    expect(days(24)).toBeGreaterThanOrEqual(3);
    expect(days(24)).toBeLessThanOrEqual(6);
    expect(days(36)).toBeGreaterThan(days(24));
  });
  it('Moral bleibt auch bei langen Serien in Grenzen und findet zurück', () => {
    let up = 58;
    let down = 58;
    for (let i = 0; i < 100; i++) { up = nextMorale(up, 'win', 90, 'regular'); down = nextMorale(down, 'loss', 0, 'regular'); }
    expect(up).toBeLessThanOrEqual(100);
    expect(down).toBeGreaterThan(15);
    for (let i = 0; i < 60; i++) up = nextMorale(up, 'draw', 0, 'backup');
    expect(up).toBeLessThan(65);
  });
  it('wer nicht spielt, obwohl er Stammspieler ist, wird unzufriedener als ein Ersatzspieler', () => {
    expect(nextMorale(58, 'draw', 0, 'regular')).toBeLessThan(nextMorale(58, 'draw', 0, 'backup'));
  });
  it('Teamchemie ändert sich langsam', () => {
    const target = chemistryTarget({ relationshipSum: 0, squadSize: 24, integration: [100], morale: [60], leadership: [70], familiarity: 60 });
    expect(target).toBeGreaterThan(50);
    expect(target).toBeLessThan(80);
    expect(nextChemistry(20, target)).toBeCloseTo(20.8, 5);
  });
});

describe('Entwicklung', () => {
  const player = createPlayer('ZM', 55);
  const base = { position: 'ZM' as const, attributes: player.attributes, hiddenPotential: 80, developmentRate: 1, declineRate: 1, peakAge: 28, training: 1, playingTimeShare: 0.7, morale: 60, professionalism: 50, seasonFactor: 1 };
  const run = (age: number, limit: number, months = 12): number => {
    let { attributes } = player;
    for (let m = 0; m < months; m++) attributes = monthlyProgress({ ...base, hiddenPotential: limit, attributes, age, limits: Object.keys(attributes).map(() => limit) })?.attributes ?? attributes;
    return overall(attributes, 'ZM');
  };
  it('junge Talente wachsen, alte Spieler bauen ab', () => {
    expect(run(19, 80)).toBeGreaterThan(57);
    expect(run(37, 80)).toBeLessThan(54);
  });
  it('niemand übertrifft sein Potenzial', () => {
    for (const limit of [56, 60, 70]) expect(run(18, limit, 240)).toBeLessThanOrEqual(limit);
  });
  it('mit 41 hören fast alle auf, mit 25 niemand', () => {
    expect(retirementProbability(25, false, true)).toBe(0);
    expect(retirementProbability(42, true, false)).toBe(1);
    expect(retirementProbability(34, false, false)).toBeGreaterThan(retirementProbability(34, true, false));
  });
});

describe('KI-Kaderplanung', () => {
  const empty = (): PlanningClub['counts'] => Object.fromEntries(GROUPS.map((g) => [g, 0])) as PlanningClub['counts'];
  const clubs: PlanningClub[] = [70, 62, 55].map((level, i) => ({ clubId: i + 1, countryId: 1, level, scoutingLevel: 5, counts: empty() }));
  const positions = ['TW', 'IV', 'LV', 'RV', 'ZDM', 'ZM', 'LF', 'RF', 'ST'] as const;
  const pool: PoolPlayer[] = Array.from({ length: 270 }, (_, i) => ({ playerId: i + 1, position: positions[i % 9]!, overall: 45 + ((i * 7) % 33), potential: 80, age: 26, loyalty: 50, nationalityId: 1, formerClubId: null, needsScouting: false }));
  const plan = planSquads(clubs, pool, createRng('plan'));
  const squad = (clubId: number): PoolPlayer[] => plan.signings.filter((s) => s.clubId === clubId).map((s) => pool.find((p) => p.playerId === s.playerId)!);
  it('füllt jeden Kader in den erlaubten Grenzen, niemand unterschreibt zweimal', () => {
    expect(new Set(plan.signings.map((s) => s.playerId)).size).toBe(plan.signings.length);
    for (const club of clubs) {
      expect(squad(club.clubId).length).toBeGreaterThanOrEqual(playerConfig.squad.min);
      expect(squad(club.clubId).length).toBeLessThanOrEqual(playerConfig.squad.max);
      expect(squad(club.clubId).filter((p) => p.position === 'TW').length).toBeGreaterThanOrEqual(2);
    }
  });
  it('starke Vereine bekommen die stärkeren Spieler', () => {
    const average = (id: number): number => squad(id).reduce((sum, p) => sum + p.overall, 0) / squad(id).length;
    expect(average(1)).toBeGreaterThan(average(2));
    expect(average(2)).toBeGreaterThan(average(3));
  });
  it('überschreitet auch mit vielen laufenden Verträgen nie 26 Spieler', () => {
    const counts = { ...empty(), goalkeeper: 0, centralMidfield: 12, striker: 7, centreBack: 4 };
    const full = planSquads([{ ...clubs[1]!, counts }], pool, createRng('voll'));
    expect(23 + full.signings.length).toBeLessThanOrEqual(playerConfig.squad.max + 3);
    expect(full.signings.filter((s) => pool[s.playerId - 1]!.position === 'TW').length).toBeGreaterThanOrEqual(2);
  });
  it('meldet Plätze, für die es niemanden gibt', () => {
    expect(planSquads([clubs[0]!], pool.filter((p) => p.position !== 'TW'), createRng('leer')).unfilled.filter((u) => u.group === 'goalkeeper')).toHaveLength(2);
  });
  it('wer viel besser ist als der Verein, sagt ab, Stars aber nie wegen zu kleiner Auswahl', () => {
    expect(refuses(60, 50)).toBe(true);
    expect(refuses(52, 50)).toBe(false);
    expect(refuses(90, 75)).toBe(false);
  });
  it('vergibt genau eine Kapitänsrolle und höchstens drei Führungsspieler', () => {
    const roles = [...squadRoles(ids(24).map((i) => ({ playerId: i, overall: 50 + i, age: 18 + (i % 16), leadership: 40 + i }))).values()];
    expect(roles.filter((r) => r === 'team_leader')).toHaveLength(1);
    expect(roles.filter((r) => r === 'leader').length).toBeLessThanOrEqual(3);
  });
  it('Wunschkader ergibt 24 Plätze', () => {
    expect(Object.values(squadPlanningConfig.targets).reduce((a, b) => a + b, 0)).toBe(24);
  });
});
