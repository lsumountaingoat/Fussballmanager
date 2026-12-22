import { developmentConfig as cfg, type AttributeGroup } from '@fm/config';

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export function ageFactor(age: number, group: AttributeGroup): number {
  const effective = age + cfg.ageShift[group];
  return cfg.ageFactors.find((band) => effective <= band.maxAge)!.factor;
}

export function playingTimeFactor(share: number): number {
  return cfg.playingTimeFactors.find((band) => share <= band.maxShare)?.factor ?? cfg.playingTimeFactors.at(-1)!.factor;
}

export interface DevelopmentInput {
  readonly age: number;
  readonly group: AttributeGroup;
  readonly value: number;
  /** Verborgenes Limit genau dieses Attributs. */
  readonly limit: number;
  readonly training: number;
  readonly playingTimeShare: number;
  readonly morale: number;
  readonly professionalism: number;
}

/** Erwartete Attributänderung pro Saison, vor Zufall. Wachstum und Abbau sind getrennt (Korrektur B-02). */
export function seasonalChange(input: DevelopmentInput): number {
  const age = ageFactor(input.age, input.group);
  if (age >= 0) {
    const gap = Math.max(0, input.limit - input.value);
    const growth = cfg.growthRate * age * gap * input.training * playingTimeFactor(input.playingTimeShare) * input.morale * input.professionalism;
    return Math.min(gap, growth);
  }
  const protection = clamp(input.training * input.professionalism, cfg.declineProtection.min, cfg.declineProtection.max);
  return (cfg.declinePoints * age) / protection;
}
