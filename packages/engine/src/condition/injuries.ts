import { injuryConfig as cfg } from '@fm/config';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';

/** Risiko im Vergleich zu einem durchschnittlichen, frischen Spieler. */
export function injuryRiskFactor(age: number, proneness: number, fitness: number, medicalLevel: number): number {
  const factor =
    (1 + (proneness - 40) * cfg.pronenessPerPoint) *
    (1 + Math.max(0, age - 28) * cfg.agePerYearOver28) *
    (1 + Math.max(0, 80 - fitness) * cfg.fatiguePerPointUnder80) *
    (1 - (medicalLevel - 5) * cfg.medicalPerLevel);
  return clamp(factor, cfg.factorRange[0], cfg.factorRange[1]);
}

export function drawInjury(medicalLevel: number, rng: Rng): { type: string; days: number } {
  let roll = rng.next() * cfg.types.reduce((sum, t) => sum + t.weight, 0);
  const type = cfg.types.find((t) => (roll -= t.weight) < 0) ?? cfg.types[0];
  return { type: type.key, days: Math.max(type.minDays, Math.round(rng.int(type.minDays, type.maxDays) * (1 - medicalLevel * cfg.recoveryPerLevel))) };
}
