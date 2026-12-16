import { OVERALL_WEIGHTS, playerConfig, POSITION_MALUS, POSITION_PAIRS, type Attribute, type Compatibility, type Position } from '@fm/config';

export type Attributes = Readonly<Record<Attribute, number>>;

/** Gewichteter Durchschnitt der Attribute einer Position, ungerundet (Bible 2.3). */
export function rawOverall(attributes: Attributes, position: Position): number {
  let sum = 0;
  for (const [attribute, weight] of Object.entries(OVERALL_WEIGHTS[position])) sum += attributes[attribute as Attribute] * weight;
  return sum / 100;
}

export const overall = (attributes: Attributes, position: Position): number => Math.round(rawOverall(attributes, position));

const compatibility = new Map<string, Compatibility>();
for (const [level, pairs] of Object.entries(POSITION_PAIRS)) {
  for (const [a, b] of pairs) {
    compatibility.set(`${a}-${b}`, level as Compatibility);
    compatibility.set(`${b}-${a}`, level as Compatibility);
  }
}

export function positionCompatibility(own: Position, played: Position): Compatibility {
  return own === played ? 'main' : (compatibility.get(`${own}-${played}`) ?? 'unsuitable');
}

/** Overall-Abzug auf einer Position. Eigene Nebenpositionen kosten höchstens `secondaryPositionMaxMalus`. */
export function positionMalus(primary: Position, secondary: readonly Position[], played: Position): number {
  const malus = POSITION_MALUS[positionCompatibility(primary, played)];
  return secondary.includes(played) ? Math.min(malus, playerConfig.secondaryPositionMaxMalus) : malus;
}
