import { FORMATION_SLOTS, FORMATIONS, matchConfig as cfg, chemistryConfig, SECTOR_WEIGHTS, TACTICAL_INTERACTIONS, type Attribute, type Mentality, type Position } from '@fm/config';
import { clamp, mean } from '../core/math.ts';
import { interpolate } from '../market/valuation.ts';
import { overall, positionMalus } from '../player/overall.ts';
import type { MatchPlayer, Tactic } from './types.ts';

/** Overall eines Spielers auf einer Position. Das Tor ist ein eigener Beruf und wird aus den Attributen gerechnet. */
export function overallAt(player: Pick<MatchPlayer, 'primary' | 'secondary' | 'attributes' | 'overall'>, position: Position): number {
  if ((player.primary === 'TW') !== (position === 'TW')) return overall(player.attributes, position);
  return Math.max(player.overall * cfg.ratingFactors.position.min, player.overall - positionMalus(player.primary, player.secondary, position));
}

export const fitnessFactor = (fitness: number): number => interpolate(cfg.ratingFactors.fitness, fitness);

/** Wie gut ein Spieler zum Spielstil passt. */
export function styleFactor(player: MatchPlayer, style: Tactic['style']): number {
  const attributes: readonly Attribute[] = cfg.styleAttributes[style];
  if (attributes.length === 0 || player.primary === 'TW') return 1;
  const fit = mean(attributes.map((a) => player.attributes[a])) - player.overall - cfg.styleBaseline[style];
  return clamp(1 + (fit * cfg.fitStrength) / 100, cfg.ratingFactors.tactical.min, cfg.ratingFactors.tactical.max);
}

/** Alles ausser Fitness. Die ändert sich während des Spiels. */
export function staticRating(player: MatchPlayer, position: Position, style: Tactic['style']): number {
  return overallAt(player, position) * interpolate(cfg.ratingFactors.morale, player.morale) * interpolate(cfg.ratingFactors.form, player.form) * styleFactor(player, style);
}

/** Chemie und Eingespieltheit wirken nur hier, einmal auf das ganze Team (B-05). */
export const chemistryPercent = (chemistry: number): number => interpolate(chemistryConfig.performanceModifier.map((m) => [m.chemistry, m.percent] as const), chemistry);

export function teamFactor(chemistry: number, familiarity: number, hasHomeAdvantage: boolean): number {
  const chemistryPercent_ = chemistryPercent(chemistry);
  const { min, max } = cfg.familiarityPercent;
  return (1 + chemistryPercent_ / 100) * (1 + (min + ((max - min) * familiarity) / 100) / 100) * (hasHomeAdvantage ? 1 + cfg.homeAdvantagePercent / 100 : 1);
}

export interface Sectors { readonly attack: number; readonly midfield: number; readonly defence: number; readonly goalkeeper: number }

const referencePresence = [0, 1, 2].map((sector) => mean(FORMATIONS.map((f) => FORMATION_SLOTS[f].reduce((sum, position) => sum + SECTOR_WEIGHTS[position][sector]!, 0))));

export interface OnPitch { readonly player: MatchPlayer; readonly position: Position; readonly rating: number }

export function sectorStrength(eleven: readonly OnPitch[], benchAverage: number, factor: number, tactic: Tactic): Sectors {
  const average = mean(eleven.map((p) => p.rating));
  const { startingEleven, bench } = cfg.teamStrengthWeights;
  const depth = average > 0 ? (startingEleven + (bench * benchAverage) / average) / 100 : 1;
  const sector = (index: 0 | 1 | 2): number => {
    let weighted = 0;
    let presence = 0;
    for (const p of eleven) {
      const weight = SECTOR_WEIGHTS[p.position][index];
      weighted += weight * p.rating;
      presence += weight;
    }
    if (presence === 0) return average * 0.5;
    return (weighted / presence) * (1 + cfg.presence * (presence / referencePresence[index]! - 1)) * depth * factor;
  };
  const mentality = cfg.mentality[tactic.mentality];
  return {
    attack: sector(0) * (1 + mentality.attack / 100),
    midfield: sector(1) + (tactic.instructions.pressing - 50) * cfg.instructions.pressingMidfield,
    defence: sector(2) * (1 + mentality.defence / 100),
    goalkeeper: (eleven.find((p) => p.position === 'TW')?.rating ?? 10) * factor,
  };
}

function areaAverage(eleven: readonly OnPitch[], area: 'attack' | 'midfield' | 'defence' | 'all', attributes: readonly Attribute[]): number {
  let sum = 0;
  let weights = 0;
  for (const p of eleven) {
    if (p.position === 'TW') continue;
    const weight = area === 'all' ? 1 : SECTOR_WEIGHTS[p.position][area === 'attack' ? 0 : area === 'midfield' ? 1 : 2];
    if (weight < 0.3) continue;
    sum += weight * mean(attributes.map((a) => p.player.attributes[a]));
    weights += weight;
  }
  return weights === 0 ? 0 : sum / weights;
}

/** Vorteil in Prozent auf Anzahl und Güte der eigenen Chancen, der nur aus dem Zusammenspiel beider Taktiken entsteht. */
export function tacticalEdge(own: { tactic: Tactic; eleven: readonly OnPitch[] }, opponent: { tactic: Tactic; eleven: readonly OnPitch[] }): { volume: number; quality: number } {
  const edge = { volume: 0, quality: 0 };
  const { basePercent, percentPerPoint, maxPercent } = cfg.interaction;
  for (const rule of TACTICAL_INTERACTIONS) {
    if (rule.style !== own.tactic.style) continue;
    const { style, lineAtLeast, lineAtMost } = rule.against;
    const line = opponent.tactic.instructions.defensiveLine;
    if (style !== undefined && style !== opponent.tactic.style) continue;
    if (lineAtLeast !== undefined && line < lineAtLeast) continue;
    if (lineAtMost !== undefined && line > lineAtMost) continue;
    const difference = areaAverage(own.eleven, rule.ownArea, rule.own) - areaAverage(opponent.eleven, rule.opposingArea, rule.opposing);
    edge[rule.effect] += basePercent + difference * percentPerPoint;
  }
  return { volume: clamp(edge.volume, -maxPercent, maxPercent), quality: clamp(edge.quality, -maxPercent, maxPercent) };
}

const ORDER = Object.keys(cfg.mentality) as Mentality[];
export const shiftMentality = (mentality: Mentality, steps: number): Mentality => ORDER[clamp(ORDER.indexOf(mentality) + steps, 0, ORDER.length - 1)]!;
