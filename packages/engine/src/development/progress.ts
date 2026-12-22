import { ATTRIBUTES, developmentConfig as cfg, OVERALL_WEIGHTS, type Attribute, type AttributeGroup, type Position } from '@fm/config';
import { clamp, round } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { overall, type Attributes } from '../player/overall.ts';
import { groupOf } from '../world/player-factory.ts';
import { seasonalChange } from './formulas.ts';

const GROUP_BY_ATTRIBUTE = ATTRIBUTES.map((a): AttributeGroup => groupOf(a));

export interface ProgressInput {
  readonly position: Position;
  readonly attributes: Attributes;
  /** Verborgene Limits in der Reihenfolge von ATTRIBUTES. */
  readonly limits: readonly number[];
  readonly hiddenPotential: number;
  readonly developmentRate: number;
  readonly declineRate: number;
  readonly peakAge: number;
  readonly age: number;
  /** 0.5 bis 1.5, aus Einrichtungen und Trainingsplan. */
  readonly training: number;
  readonly playingTimeShare: number;
  readonly morale: number;
  readonly professionalism: number;
  /** Persönlicher Saisonfaktor: manche Jahre laufen besser als andere. */
  readonly seasonFactor: number;
  /** Zuschlag auf positive Veränderungen je Attribut (Trainingsplan, Einzeltraining). Negativ bremst. Fehlt ein Attribut, gilt 0. */
  readonly boosts?: Partial<Record<Attribute, number>>;
  /** Spitzenbremse 0.3 bis 1, nur für Wachstum. Fehlt sie, gilt 1. Siehe `starBrake`. */
  readonly eliteBrake?: number;
}

export const trainingQuality = (trainingCentre: number, coachingStaff: number): number =>
  clamp(cfg.trainingFromFacilities.base + (cfg.trainingFromFacilities.perLevel * (trainingCentre + coachingStaff)) / 2, cfg.trainingQuality.min, cfg.trainingQuality.max);

/** Wachstumsfaktor für Spieler ab `starBrake.fromOverall`, abhängig davon, wie viele Spieler heute Overall 90+ haben. */
export const starBrake = (eliteCount: number): number => {
  const b = cfg.starBrake;
  return clamp(1 - b.perExtra * Math.max(0, eliteCount - b.targetElite), b.min, 1);
};

export const seasonFactor = (rng: Rng): number => clamp(1 + rng.normal() * cfg.seasonNoise, 0.6, 1.5);

const between = (range: { min: number; max: number }, value: number): number => range.min + ((range.max - range.min) * clamp(value, 0, 100)) / 100;

/** Ein Monat Entwicklung. Gibt die neuen Attribute zurück, oder null, wenn sich nichts ändert. */
export function monthlyProgress(input: ProgressInput): { attributes: Record<Attribute, number>; overall: number } | null {
  // Frühe und späte Höhepunkte verschieben die Alterskurve. Torhüter sind schon über ihre Attributgruppe später dran.
  const age = input.age - (input.peakAge - (input.position === 'TW' ? 31 : 28));
  const morale = between(cfg.moraleFactor, input.morale);
  const professionalism = between(cfg.professionalismFactor, input.professionalism);
  const next = {} as Record<Attribute, number>;
  let changed = false;
  ATTRIBUTES.forEach((attribute, i) => {
    const value = input.attributes[attribute];
    const group = GROUP_BY_ATTRIBUTE[i]!;
    const foreign = group === 'goalkeeping' && input.position !== 'TW';
    if (foreign) { next[attribute] = value; return; }
    const change = seasonalChange({ age, group, value, limit: input.limits[i]!, training: input.training, playingTimeShare: input.playingTimeShare, morale, professionalism });
    const boost = change > 0 ? (1 + (input.boosts?.[attribute] ?? 0)) * (input.eliteBrake ?? 1) : 1;
    const rate = change >= 0 ? (input.developmentRate * input.seasonFactor) * boost : input.declineRate / input.seasonFactor;
    const result = round(clamp(value + (change * rate) / cfg.stepsPerSeason, 1, 100), 3);
    next[attribute] = result;
    if (result !== value) changed = true;
  });
  if (!changed) return null;
  const rating = overall(next, input.position);
  if (rating <= input.hiddenPotential) return { attributes: next, overall: rating };
  // Das Potenzial ist eine harte Grenze: was zum Overall zählt, bleibt diesen Monat stehen.
  for (const attribute of Object.keys(OVERALL_WEIGHTS[input.position]) as Attribute[]) next[attribute] = Math.min(next[attribute], input.attributes[attribute]);
  return { attributes: next, overall: overall(next, input.position) };
}

/** Karriereende am Saisonende. */
export function retirementProbability(age: number, hasClub: boolean, wantsToRetire: boolean): number {
  const base = cfg.retirement.find((band) => age <= band.maxAge)!.probability;
  if (age < 30) return base;
  return clamp(base + (hasClub ? 0 : cfg.retirementWithoutClub) + (wantsToRetire && age >= 33 ? cfg.retirementGoal : 0), 0, 1);
}
