import { LEAGUES, type CountryKey, type LeagueConfig } from '@fm/config';

export function leaguesOf(country: CountryKey): LeagueConfig[] {
  return LEAGUES.filter((league) => league.country === country).sort((a, b) => a.tier - b.tier);
}

/** Spieltage pro Verein. Bei ungerader Grösse käme je Runde ein spielfreier Tag dazu. */
export function matchdayCount(league: LeagueConfig): number {
  const perRobin = league.clubs % 2 === 0 ? league.clubs - 1 : league.clubs;
  const splitDays = league.split ? Math.max(...league.split.groupSizes) - 1 : 0;
  return perRobin * league.roundRobins + splitDays;
}

export function matchCount(league: LeagueConfig): number {
  const pairs = (n: number): number => (n * (n - 1)) / 2;
  const split = league.split?.groupSizes.reduce((sum, size) => sum + pairs(size), 0) ?? 0;
  return pairs(league.clubs) * league.roundRobins + split;
}

/** Vereine, die sicher die Liga wechseln. interTier-Duelle tauschen zusätzlich eins zu eins oder gar nicht. */
export function fixedMovement(league: LeagueConfig): { up: number; down: number } {
  return {
    up: league.directPromotion + (league.playoff?.mode === 'knockout' ? (league.playoff.winners ?? 1) : 0),
    down: league.directRelegation,
  };
}
