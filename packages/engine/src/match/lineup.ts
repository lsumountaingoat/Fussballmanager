import { FORMATION_SLOTS, matchConfig, SQUAD_GROUPS, type Formation, type Position } from '@fm/config';
import { round } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { fitnessFactor, overallAt } from './strength.ts';
import type { MatchPlayer } from './types.ts';

export interface LineupInput {
  /** Nur Spieler, die spielen dürfen: nicht verletzt, nicht gesperrt. */
  readonly players: readonly MatchPlayer[];
  readonly formation: Formation;
  /** Rotationsfreude des Vereins, 0 bis 100. */
  readonly rotation: number;
  /** 1 = wichtiges Spiel, 0 = klarer Favorit gegen Unterklassigen. */
  readonly importance: number;
  readonly rng: Rng;
}

export interface Lineup {
  readonly lineup: readonly { readonly player: MatchPlayer; readonly position: Position }[];
  readonly bench: readonly MatchPlayer[];
}

/** Aufstellung der KI: beste Gesamtverteilung auf die elf Plätze, nicht einfach die elf Stärksten (Bible 18.4). */
export function selectLineup({ players, formation, rotation, importance, rng }: LineupInput): Lineup {
  const cfg = matchConfig.lineup;
  const slots = FORMATION_SLOTS[formation];
  const ordered = [...players].sort((a, b) => a.playerId - b.playerId);
  const restless = (rotation / 50) * (1.4 - importance * 0.8);
  const starters = new Set([...ordered].sort((a, b) => b.overall - a.overall || a.playerId - b.playerId).slice(0, 11).map((p) => p.playerId));
  const extra = ordered.map((p) =>
    (p.form - 50) * cfg.formPerPoint + (p.morale - 50) * cfg.moralePerPoint + (p.age <= cfg.youthMaxAge ? cfg.youthBonus * (1.2 - importance) : 0)
    - Math.max(0, cfg.restBelowFitness - p.fitness) * cfg.restPenaltyPerPoint * restless - (starters.has(p.playerId) ? Math.max(0, 0.7 - importance) * cfg.restStarters * (rotation / 50) : 0) + rng.normal() * cfg.noise);
  const cost = slots.map((slot) => ordered.map((p, i) => -round(overallAt(p, slot) * fitnessFactor(p.fitness) + extra[i]!, 4)));
  const chosen = assign(cost);
  const lineup = slots.flatMap((position, i) => (chosen[i] === undefined ? [] : [{ player: ordered[chosen[i]]!, position }]));
  const used = new Set(chosen);
  return { lineup, bench: selectBench(ordered.filter((_, i) => !used.has(i))) };
}

function selectBench(rest: readonly MatchPlayer[]): MatchPlayer[] {
  const sorted = [...rest].sort((a, b) => b.overall * fitnessFactor(b.fitness) - a.overall * fitnessFactor(a.fitness) || a.playerId - b.playerId);
  const bench: MatchPlayer[] = [];
  // Zuerst ein Torwart und je ein Ersatz pro Mannschaftsteil, dann die Stärksten.
  for (const group of [SQUAD_GROUPS.goalkeeper, SQUAD_GROUPS.centreBack, SQUAD_GROUPS.centralMidfield, SQUAD_GROUPS.striker] as readonly (readonly Position[])[]) {
    const best = sorted.find((p) => group.includes(p.primary) && !bench.includes(p));
    if (best) bench.push(best);
  }
  for (const p of sorted) {
    if (bench.length >= matchConfig.benchSize) break;
    if (!bench.includes(p) && p.primary !== 'TW') bench.push(p);
  }
  return bench;
}

/** Ungarische Methode: jede Zeile bekommt eine eigene Spalte mit den kleinsten Gesamtkosten. */
export function assign(cost: readonly (readonly number[])[]): (number | undefined)[] {
  const columns = cost[0]?.length ?? 0;
  const rows = Math.min(cost.length, columns);
  const u = new Array<number>(rows + 1).fill(0);
  const v = new Array<number>(columns + 1).fill(0);
  const rowOf = new Array<number>(columns + 1).fill(0);
  const way = new Array<number>(columns + 1).fill(0);
  for (let i = 1; i <= rows; i++) {
    rowOf[0] = i;
    let column = 0;
    const min = new Array<number>(columns + 1).fill(Infinity);
    const used = new Array<boolean>(columns + 1).fill(false);
    do {
      used[column] = true;
      const row = rowOf[column]!;
      let delta = Infinity;
      let next = 0;
      for (let j = 1; j <= columns; j++) {
        if (used[j]) continue;
        const reduced = cost[row - 1]![j - 1]! - u[row]! - v[j]!;
        if (reduced < min[j]!) { min[j] = reduced; way[j] = column; }
        if (min[j]! < delta) { delta = min[j]!; next = j; }
      }
      for (let j = 0; j <= columns; j++) {
        if (used[j]) { u[rowOf[j]!]! += delta; v[j]! -= delta; } else min[j]! -= delta;
      }
      column = next;
    } while (rowOf[column] !== 0);
    do {
      const previous = way[column]!;
      rowOf[column] = rowOf[previous]!;
      column = previous;
    } while (column !== 0);
  }
  const result = new Array<number | undefined>(cost.length).fill(undefined);
  for (let j = 1; j <= columns; j++) if (rowOf[j]! > 0) result[rowOf[j]! - 1] = j - 1;
  return result;
}
