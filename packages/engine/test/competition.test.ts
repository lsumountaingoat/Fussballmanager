import { describe, expect, it } from 'vitest';
import { calendarConfig, competitionConfig, COUNTRIES, LEAGUES, type CountryKey } from '@fm/config';
import {
  allocateInternationalSlots, createRng, cupDates, cupRoundCount, drawCupRound, fixedMovement, internationalDates, internationalLimit,
  leagueMatchDates, leaguesOf, matchCount, matchdayCount, totalSlots, type CupClub, type SlotAllocation,
} from '../src/index.ts';

const SEASONS = Array.from({ length: 50 }, (_, i) => 2026 + i);

function cupField(country: CountryKey): CupClub[] {
  let id = 0;
  return leaguesOf(country).flatMap((league) => Array.from({ length: league.clubs }, () => ({ clubId: ++id, tier: league.tier, nationalRank: id })));
}

describe('Landespokal', () => {
  it.each([['england', 92, 7], ['germany', 56, 6], ['switzerland', 22, 5], ['spain', 62, 6]] as const)(
    '%s: %i Vereine aller Ligen, %i Runden, ein Sieger',
    (country, clubCount, rounds) => {
      const field = cupField(country);
      expect(field).toHaveLength(clubCount);
      expect(cupRoundCount(clubCount)).toBe(rounds);

      const rng = createRng('test', 'cup', country);
      let alive = field;
      let matches = 0;
      let played = 0;
      while (alive.length > 1) {
        const round = drawCupRound(alive, rng);
        played += 1;
        matches += round.pairings.length;
        const drawn = [...round.byes, ...round.pairings.flatMap((p) => [p.home, p.away])].map((c) => c.clubId);
        expect(new Set(drawn).size).toBe(alive.length);
        if (played > 1) expect(round.byes).toHaveLength(0);
        alive = [...round.byes, ...round.pairings.map((p) => (rng.chance(0.5) ? p.home : p.away))];
      }
      expect(alive).toHaveLength(1);
      expect(played).toBe(rounds);
      expect(matches).toBe(clubCount - 1);
    },
  );

  it('mischt die Ligen und gibt dem Unterklassigen Heimrecht', () => {
    const first = drawCupRound(cupField('germany'), createRng('test', 'draw'));
    expect(first.pairings.some((p) => p.home.tier !== p.away.tier)).toBe(true);
    for (const p of first.pairings) expect(p.home.tier).toBeGreaterThanOrEqual(p.away.tier);
  });

  it('gibt Freilose nur den bestplatzierten Vereinen', () => {
    const { byes } = drawCupRound(cupField('england'), createRng('test', 'byes'));
    expect(byes.map((c) => c.nationalRank)).toEqual(Array.from({ length: 36 }, (_, i) => i + 1));
  });

  it('lost bei gleichem Seed gleich', () => {
    const draw = (seed: string) => drawCupRound(cupField('spain'), createRng(seed, 'cup', 2026, 1));
    expect(draw('a')).toEqual(draw('a'));
    expect(draw('a')).not.toEqual(draw('b'));
  });
});

describe('Auf- und Abstieg', () => {
  it.each(COUNTRIES)('%s: Ligagrössen bleiben jede Saison erhalten', (country) => {
    const leagues = leaguesOf(country);
    leagues.slice(1).forEach((lower, i) => {
      const upper = leagues[i]!;
      expect(fixedMovement(lower).up).toBe(fixedMovement(upper).down);
      expect(lower.playoff?.mode === 'interTier').toBe(upper.relegationPlayoffPlace !== undefined);
    });
    expect(leagues[0]!.directPromotion).toBe(0);
    expect(fixedMovement(leagues.at(-1)!).down).toBeLessThanOrEqual(competitionConfig.reserveClubsPerCountry);
    expect(leagues.at(-1)!.relegationPlayoffPlace).toBeUndefined();
  });

  it('Direktplätze, Playoff-Plätze und Abstiegsplätze überschneiden sich nicht', () => {
    for (const l of LEAGUES) {
      if (l.playoff) expect(Math.min(...l.playoff.places)).toBe(l.directPromotion + 1);
      const topEnd = Math.max(l.directPromotion, ...(l.playoff?.places ?? []));
      const bottomStart = l.relegationPlayoffPlace ?? l.clubs - l.directRelegation + 1;
      expect(topEnd).toBeLessThan(bottomStart);
      if (l.relegationPlayoffPlace) expect(l.relegationPlayoffPlace).toBe(l.clubs - l.directRelegation);
    }
  });
});

describe('Internationale Startplätze', () => {
  const permutations = <T>(items: readonly T[]): T[][] =>
    items.length < 2 ? [[...items]] : items.flatMap((item, i) => permutations(items.filter((_, j) => j !== i)).map((rest) => [item, ...rest]));
  const total = (allocation: Map<CountryKey, SlotAllocation>, type: keyof SlotAllocation): number => [...allocation.values()].reduce((sum, slots) => sum + slots[type], 0);

  it.each(permutations(COUNTRIES).map((ranking) => [ranking.join(' > '), ranking] as const))('%s', (_, ranking) => {
    const allocation = allocateInternationalSlots(ranking);
    // Qualifikation: vier Teams um zwei Plätze, je Wettbewerb. Diamond-Verlierer spielen in der Gold League.
    expect(total(allocation, 'diamondQualifying')).toBe(4);
    expect(total(allocation, 'goldQualifying')).toBe(4);
    expect(total(allocation, 'diamondDirect') + 2).toBe(competitionConfig.international.diamondLeague.groupStageClubs);
    expect(total(allocation, 'goldCup') + total(allocation, 'goldDirect') + 2 + 2).toBe(competitionConfig.international.goldLeague.groupStageClubs);
    for (const [country, slots] of allocation) {
      expect(totalSlots(slots)).toBeLessThanOrEqual(internationalLimit(country));
      expect(slots.goldCup).toBe(1);
      expect(slots.diamondDirect).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('Kalender', () => {
  it('kennt die richtige Anzahl Spieltage und Spiele', () => {
    const days = Object.fromEntries(LEAGUES.map((l) => [l.key, matchdayCount(l)]));
    expect(days).toMatchObject({ 'switzerland-1': 38, 'switzerland-2': 36, 'spain-3': 38, 'england-2': 46, 'spain-2': 42, 'germany-1': 34 });
    expect(LEAGUES.reduce((sum, l) => sum + matchCount(l), 0)).toBe(4658);
  });

  it('bringt 50 Saisons ohne Terminkollision unter', () => {
    for (const year of SEASONS) {
      for (const league of LEAGUES) {
        const clubs = leaguesOf(league.country).reduce((sum, l) => sum + l.clubs, 0);
        const all = [...leagueMatchDates(league, year), ...cupDates(cupRoundCount(clubs), year), ...internationalDates(year)];
        expect(new Set(all).size, `${league.key} ${year}`).toBe(all.length);
        expect(leagueMatchDates(league, year)).toHaveLength(matchdayCount(league));
        expect([...all].sort()[0]! > `${year}-${calendarConfig.seasonStart}`).toBe(true);
        expect([...all].sort().at(-1)! < `${year + 1}-${calendarConfig.playoffWindow.from}`).toBe(true);
      }
    }
  });
});
