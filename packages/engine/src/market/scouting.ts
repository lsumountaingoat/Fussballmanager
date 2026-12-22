import { scoutingConfig as cfg, type TalentTag } from '@fm/config';
import type { Rng } from '../core/rng.ts';
import { clamp, round } from '../core/math.ts';

export interface ScoutAbility {
  readonly talentJudgement: number;
  readonly abilityJudgement: number;
  /** Kenntnis der Region, 0 bis 100. */
  readonly regionKnowledge: number;
}

/** Qualität des Scouts, 0 bis 100: Urteilsvermögen, gehoben oder gesenkt durch die Kenntnis der Region. */
export function scoutQuality(scout: ScoutAbility): number {
  const judgement = (scout.talentJudgement + scout.abilityJudgement) / 2;
  const region = 1 + cfg.regionWeight * ((scout.regionKnowledge - 50) / 50);
  return clamp(judgement * region, 0, 100);
}

/** Faktor des Managers aus seiner Stufe im Scouting-Baum (0 bis `maxLevel`). */
export function managerSkillFactor(level: number): number {
  return cfg.managerSkill.base + cfg.managerSkill.perLevel * clamp(level, 0, cfg.managerSkill.maxLevel);
}

/** Anteil der Genauigkeit, der nach so vielen Wochen erreicht ist. Zwischen den Stufen wird nicht gerundet, sondern die nächstkleinere genommen. */
export function timeFactor(weeks: number): number {
  let factor = 0;
  for (const step of cfg.durations) if (weeks >= step.weeks) factor = step.time;
  return factor;
}

/** ScoutingAccuracy = ScoutQuality × ManagerSkill × TimeFactor, auf 0 bis 100 begrenzt. */
export function scoutingAccuracy(scout: ScoutAbility, managerLevel: number, weeks: number): number {
  return round(clamp(scoutQuality(scout) * managerSkillFactor(managerLevel) * timeFactor(weeks), 0, 100), 1);
}

/** Halbe Breite der Spanne bei dieser Genauigkeit. */
export const spreadOf = (accuracy: number, spread: { readonly worst: number; readonly best: number }): number =>
  spread.worst + (spread.best - spread.worst) * clamp(accuracy / 100, 0, 1);

export interface Estimate { readonly low: number; readonly high: number }

/**
 * Schätzung als Spanne. Die Mitte weicht vom wahren Wert ab (`unit` aus [-1, 1]), der wahre Wert liegt aber nicht immer in der Spanne.
 * Spannen enthalten immer mindestens zwei Werte.
 */
export function estimateRange(truth: number, accuracy: number, spread: { readonly worst: number; readonly best: number }, unit: number, bounds: readonly [number, number]): Estimate {
  const half = spreadOf(accuracy, spread);
  const centre = truth + clamp(unit, -1, 1) * half * cfg.centreError;
  const low = Math.max(bounds[0], Math.round(centre - half));
  const high = Math.min(bounds[1], Math.max(low + 1, Math.round(centre + half)));
  return { low: Math.min(low, high - 1), high };
}

/** Talentindikator aus der Mitte der geschätzten Potenzialspanne. Unter der ersten Stufe gibt es keinen. */
export function talentTagOf(potential: Estimate): TalentTag | null {
  const middle = (potential.low + potential.high) / 2;
  let tag: TalentTag | null = null;
  for (const step of cfg.tags) if (middle >= step.min) tag = step.key;
  return tag;
}

/** Wie viele Spieler ein Suchauftrag findet, höchstens. */
export function discoveryCount(accuracy: number, rng: Rng): number {
  const base = cfg.discoveries.min + accuracy * cfg.discoveries.perAccuracy;
  return Math.min(cfg.discoveries.max, Math.max(cfg.discoveries.min, Math.round(base + rng.next() * 2 - 1)));
}
