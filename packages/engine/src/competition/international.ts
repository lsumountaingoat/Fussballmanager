import { competitionConfig, type CountryKey } from '@fm/config';
import type { Rng } from '../core/rng.ts';
import type { SlotAllocation } from './international-slots.ts';

export interface CountryList {
  /** Erstligisten des Landes in der Reihenfolge der letzten Schlusstabelle. */
  readonly table: readonly number[];
  readonly cupWinner: number | null;
}

export interface Participants {
  readonly diamondDirect: number[];
  readonly diamondQualifying: number[];
  readonly goldDirect: number[];
  readonly goldQualifying: number[];
}

/** Rangliste der Länder: Summe der Punkte der letzten Saisons, bei Gleichstand gilt die Startrangliste. */
export function rankCountries(points: ReadonlyMap<CountryKey, readonly number[]>): CountryKey[] {
  const order = competitionConfig.international.initialRanking;
  const sum = (country: CountryKey): number => (points.get(country) ?? []).reduce((a, b) => a + b, 0);
  return [...order].sort((a, b) => sum(b) - sum(a) || order.indexOf(a) - order.indexOf(b));
}

/**
 * Verteilt die Startplätze eines Landes auf seine Vereine. Reihenfolge: Diamond direkt, Diamond-Qualifikation,
 * Pokalsieger (ist er schon dabei, rückt der nächste Verein der Tabelle nach), Gold direkt, Gold-Qualifikation.
 */
export function participantsOf(slots: SlotAllocation, list: CountryList): Participants {
  const out: Participants = { diamondDirect: [], diamondQualifying: [], goldDirect: [], goldQualifying: [] };
  const queue = [...list.table];
  const take = (n: number, into: number[]): void => { for (let i = 0; i < n && queue.length > 0; i++) into.push(queue.shift()!); };
  take(slots.diamondDirect, out.diamondDirect);
  take(slots.diamondQualifying, out.diamondQualifying);
  const taken = new Set([...out.diamondDirect, ...out.diamondQualifying]);
  let cup: number | null = null;
  if (slots.goldCup > 0) {
    if (list.cupWinner !== null && !taken.has(list.cupWinner)) cup = list.cupWinner;
    else if (queue.length > 0) cup = queue.shift()!;
  }
  if (cup !== null) { const at = queue.indexOf(cup); if (at >= 0) queue.splice(at, 1); out.goldDirect.push(cup); }
  take(slots.goldDirect, out.goldDirect);
  take(slots.goldQualifying, out.goldQualifying);
  return out;
}

export interface Seeded { readonly clubId: number; readonly rating: number }

/** Vier Töpfe nach Stärke, jede Gruppe bekommt aus jedem Topf einen Verein. */
export function drawGroups(clubs: readonly Seeded[], rng: Rng, groups = 4): number[][] {
  if (clubs.length % groups !== 0) throw new Error('Die Zahl der Vereine passt nicht zu den Gruppen.');
  const sorted = [...clubs].sort((a, b) => b.rating - a.rating || a.clubId - b.clubId);
  const size = clubs.length / groups;
  const result: number[][] = Array.from({ length: groups }, () => []);
  for (let pot = 0; pot < size; pot++) {
    const drawn = rng.shuffle(sorted.slice(pot * groups, (pot + 1) * groups));
    drawn.forEach((c, g) => result[g]!.push(c.clubId));
  }
  return result;
}

/** Zwei Paarungen aus vier Vereinen: stärkster gegen schwächsten, die beiden anderen gegeneinander. Erster der Paarung ist der Schwächere. */
export function qualifyingPairs(clubs: readonly Seeded[]): [number, number][] {
  const s = [...clubs].sort((a, b) => b.rating - a.rating || a.clubId - b.clubId);
  return [[s[3]!.clubId, s[0]!.clubId], [s[2]!.clubId, s[1]!.clubId]];
}

/** Viertelfinal: Gruppensieger gegen den Zweiten einer anderen Gruppe. Erster der Paarung ist der Zweite, er hat das Heimrecht im Hinspiel. */
export function quarterPairs(winners: readonly number[], runnersUp: readonly number[]): [number, number][] {
  return [[runnersUp[1]!, winners[0]!], [runnersUp[0]!, winners[1]!], [runnersUp[3]!, winners[2]!], [runnersUp[2]!, winners[3]!]];
}

export function pairUp(clubs: readonly number[], rng: Rng): [number, number][] {
  const s = rng.shuffle([...clubs]);
  return Array.from({ length: s.length / 2 }, (_, i): [number, number] => [s[2 * i]!, s[2 * i + 1]!]);
}
