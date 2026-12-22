import type { LeagueConfig } from '@fm/config';

export interface LeagueOutcome {
  readonly league: LeagueConfig;
  /** Vereine nach Schlussrang. */
  readonly standing: readonly number[];
  /** Sieger der Aufstiegsspiele. Bei `interTier` kann das auch der Verein der oberen Liga sein. */
  readonly playoffWinners: readonly number[];
}

export interface Movement { readonly up: readonly number[]; readonly down: readonly number[] }

/**
 * Auf- und Absteiger je Ligenpaar eines Landes, oberste Liga zuerst. `movements[i].up` steigt aus Liga i+1 in Liga i auf,
 * `movements[i].down` geht den umgekehrten Weg. Das letzte Paar ist die unterste Liga mit dem Reservepool.
 */
export function seasonMovements(outcomes: readonly LeagueOutcome[], reservePromotions: readonly number[]): Movement[] {
  return outcomes.map(({ league, standing }, i) => {
    const down = standing.slice(standing.length - league.directRelegation);
    const lower = outcomes[i + 1];
    if (!lower) return { up: reservePromotions.slice(0, league.directRelegation), down };
    const up = lower.standing.slice(0, lower.league.directPromotion);
    const { playoff } = lower.league;
    if (playoff?.mode === 'knockout') up.push(...lower.playoffWinners);
    else if (playoff?.mode === 'interTier') {
      const winner = lower.playoffWinners[0]!;
      // Nur wenn der Unterklassige gewinnt, tauschen die beiden die Liga.
      if (lower.standing.includes(winner)) { up.push(winner); down.unshift(standing[league.relegationPlayoffPlace! - 1]!); }
    }
    if (up.length !== down.length) throw new Error(`${league.key}: ${up.length} Aufsteiger, aber ${down.length} Absteiger.`);
    return { up, down };
  });
}
