import type { Rng } from '../core/rng.ts';

export interface Fixture { readonly home: number; readonly away: number }

/** Einfache Runde jeder gegen jeden (Kreismethode). Heim und auswärts wechseln sich möglichst ab. Index = Platz im Kreis. */
function circle(size: number): Fixture[][] {
  const n = size + (size % 2);
  const rounds: Fixture[][] = [];
  for (let round = 0; round < n - 1; round++) {
    const pairs: Fixture[] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = i === 0 ? n - 1 : (round + i) % (n - 1);
      const b = (round + n - 1 - i) % (n - 1);
      if (a >= size || b >= size) continue;
      const swap = i === 0 ? round % 2 === 1 : i % 2 === 1;
      pairs.push(swap ? { home: b, away: a } : { home: a, away: b });
    }
    rounds.push(pairs);
  }
  return rounds;
}

/**
 * Spielplan einer Liga. Jede zweite Runde dreht das Heimrecht um. Bei ungerader Rundenzahl (Schweiz: 3)
 * hat am Ende jeder Verein höchstens ein Heimspiel mehr als auswärts.
 */
export function roundRobin(clubIds: readonly number[], roundRobins: number, rng: Rng): Fixture[][] {
  const clubs = rng.shuffle([...clubIds].sort((a, b) => a - b));
  const base = circle(clubs.length);
  return Array.from({ length: roundRobins }, (_, leg) =>
    base.map((pairs) => pairs.map(({ home, away }) => (leg % 2 === 0 ? { home: clubs[home]!, away: clubs[away]! } : { home: clubs[away]!, away: clubs[home]! }))),
  ).flat();
}

/** Finalrunde nach dem Split: wer bisher weniger Heimspiele hatte, bekommt jetzt mehr. */
export function splitRound(clubIds: readonly number[], homeGames: ReadonlyMap<number, number>, rng: Rng): Fixture[][] {
  let best: Fixture[][] = [];
  let bestScore = Infinity;
  for (let attempt = 0; attempt < 80 && bestScore > 0; attempt++) {
    const rounds = roundRobin(clubIds, 1, rng);
    const count = new Map(clubIds.map((id) => [id, homeGames.get(id) ?? 0]));
    for (const { home } of rounds.flat()) count.set(home, count.get(home)! + 1);
    const values = [...count.values()];
    const score = Math.max(...values) - Math.min(...values);
    if (score < bestScore) { best = rounds; bestScore = score; }
  }
  return best;
}
