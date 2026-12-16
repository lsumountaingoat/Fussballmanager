import {
  ATTRIBUTES, GOALKEEPING, MENTAL, OVERALL_WEIGHTS, PHYSICAL, playerConfig, POSITION_PAIRS, TECHNICAL, worldConfig, developmentConfig,
  type Attribute, type AttributeGroup, type NationConfig, type Position, type PotentialClass,
} from '@fm/config';
import type { Rng } from '../core/rng.ts';
import { ageFactor } from '../development/formulas.ts';
import { marketValue } from '../market/valuation.ts';
import { overall, rawOverall } from '../player/overall.ts';
import type { AttributeRow, WorldTables } from './model.ts';
import type { NameFactory } from './names.ts';
import type { PotentialShare } from './talent-origin.ts';

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const round1 = (value: number): number => Math.round(value * 10) / 10;
const DAY = 86_400_000;

export function groupOf(attribute: Attribute): AttributeGroup {
  if ((TECHNICAL as readonly string[]).includes(attribute)) return 'technical';
  if ((MENTAL as readonly string[]).includes(attribute)) return 'mental';
  if ((PHYSICAL as readonly string[]).includes(attribute)) return 'physical';
  return 'goalkeeping';
}

/** Welcher Anteil der ursprünglichen Lücke zum Potenzial in einem Alter noch offen ist, 1 mit 16 Jahren. */
export function openGap(age: number): number {
  let gap = 1;
  for (let a = developmentConfig.youthIntakeAge; a < age; a++) gap *= 1 - Math.max(0, developmentConfig.growthRate * worldConfig.assumedPlayingTimeFactor * ageFactor(a, 'technical'));
  return gap;
}

/** Erwarteter Overall eines Spielers mit `potential` im Alter `age` bei durchschnittlicher Entwicklung. */
export function expectedOverall(potential: number, age: number, rng: Rng): number {
  const { base, perPotential, spread } = worldConfig.youthStart;
  const start = Math.min(potential, base + perPotential * potential + rng.normal() * spread);
  return potential - (potential - start) * openGap(age);
}

/** Umkehrung: plausibles Potenzial zu einem bekannten Overall. Nie unter der heutigen Stärke. */
export function plausiblePotential(current: number, age: number, rng: Rng): number {
  const { base, perPotential } = worldConfig.youthStart;
  const gap = openGap(age);
  const mean = (current - base * gap) / (1 - (1 - perPotential) * gap);
  // Wer heute stark ist, hatte oft schon gute Bedingungen. Deshalb zählt nur ein Teil der rechnerischen Lücke.
  const expected = current + (mean - current) * worldConfig.potentialRegression;
  const declined = Math.max(0, age - 31) * 0.9;
  const noise = rng.normal() * (1.2 + 7.5 * gap);
  return Math.round(clamp(expected + declined + noise, Math.max(playerConfig.potentialMin, current), playerConfig.potentialMax));
}

export function drawPotential(shares: PotentialShare, rng: Rng): number {
  let roll = rng.next() * 100;
  const cls = playerConfig.potentialClasses.find((c) => (roll -= shares[c.key]) < 0) ?? playerConfig.potentialClasses[0];
  return rng.int(cls.min, cls.max);
}

export function potentialClassOf(potential: number): PotentialClass {
  return playerConfig.potentialClasses.find((c) => potential <= c.max)!.key;
}

type Area = 'TW' | 'DEF' | 'AUS' | 'MID' | 'WING' | 'ST';
const AREA: Record<Position, Area> = { TW: 'TW', IV: 'DEF', LV: 'AUS', RV: 'AUS', LAV: 'AUS', RAV: 'AUS', ZDM: 'MID', ZM: 'MID', ZOM: 'MID', LM: 'WING', RM: 'WING', LF: 'WING', RF: 'WING', ST: 'ST' };
export const areaOf = (position: Position): Area => AREA[position];

/** Abstand von Nebenattributen zum Overall. Ohne Eintrag gilt -8. */
const SIDE_OFFSET: Record<Exclude<Area, 'TW'>, Partial<Record<Attribute, number>>> = {
  DEF: { shooting: -24, crossing: -18, dribbling: -18, vision: -12, aggression: 2, concentration: 0, leadership: -4, jumping: 2, agility: -10, acceleration: -8 },
  AUS: { shooting: -18, heading: -10, strength: -6, positioning: -5, ballControl: -4, concentration: -4 },
  MID: { shooting: -10, heading: -12, crossing: -8, strength: -8, jumping: -10, pace: -8, teamwork: -2, concentration: -3 },
  WING: { tackling: -24, defensiveAwareness: -24, heading: -16, strength: -12, positioning: -8, vision: -5, passing: -5 },
  ST: { tackling: -30, defensiveAwareness: -30, crossing: -14, passing: -10, vision: -10, dribbling: -5, jumping: -2, concentration: -5 },
};

function makeAttributes(target: number, position: Position, rng: Rng): Record<Attribute, number> {
  const weights = OVERALL_WEIGHTS[position];
  const area = AREA[position];
  const result = {} as Record<Attribute, number>;
  for (const attribute of ATTRIBUTES) {
    const isGoalkeeping = (GOALKEEPING as readonly string[]).includes(attribute);
    let value: number;
    if (weights[attribute] !== undefined) value = target + rng.normal() * 5.5;
    else if (area === 'TW') value = groupOf(attribute) === 'technical' ? target * 0.35 + rng.normal() * 5 : target - 12 + rng.normal() * 8;
    else if (isGoalkeeping) value = 9 + rng.normal() * 3;
    else value = target + (SIDE_OFFSET[area][attribute] ?? -8) + rng.normal() * 7;
    result[attribute] = clamp(value, 3, 99);
  }
  // Relevante Attribute verschieben, bis der Overall stimmt.
  for (let pass = 0; pass < 6; pass++) {
    const diff = target - rawOverall(result, position);
    for (const attribute of Object.keys(weights) as Attribute[]) result[attribute] = clamp(result[attribute] + diff, 3, 99);
  }
  for (const attribute of ATTRIBUTES) result[attribute] = round1(result[attribute]);
  return result;
}

function makeLimits(attributes: Record<Attribute, number>, position: Position, potential: number, rng: Rng): number[] {
  const gap = Math.max(0, potential - rawOverall(attributes, position));
  // Jede Gruppe wächst verschieden weit: technisch stark heisst nicht körperlich stark.
  const groupShare: Record<AttributeGroup, number> = { technical: 1 + rng.normal() * 0.2, mental: 1 + rng.normal() * 0.2, physical: 1 + rng.normal() * 0.25, goalkeeping: 1 };
  const limits = {} as Record<Attribute, number>;
  for (const attribute of ATTRIBUTES) {
    const relevant = OVERALL_WEIGHTS[position][attribute] !== undefined;
    const share = Math.max(0.1, groupShare[groupOf(attribute)] + rng.normal() * 0.15) * (relevant ? 1 : 0.6);
    const isForeignSkill = groupOf(attribute) === 'goalkeeping' && position !== 'TW';
    limits[attribute] = isForeignSkill ? attributes[attribute] : attributes[attribute] + gap * share;
  }
  for (let pass = 0; pass < 6; pass++) {
    const diff = potential - rawOverall(limits, position);
    for (const attribute of Object.keys(OVERALL_WEIGHTS[position]) as Attribute[]) limits[attribute] = clamp(limits[attribute] + diff, attributes[attribute], 100);
  }
  return ATTRIBUTES.map((attribute) => Math.round(limits[attribute]));
}

const HEIGHT: Record<Area, number> = { TW: 190, DEF: 187, AUS: 179, MID: 180, WING: 177, ST: 183 };

export interface PlayerSpec {
  readonly nation: NationConfig;
  readonly nationId: number;
  readonly regionId: number | null;
  readonly age: number;
  readonly position: Position;
  readonly overall: number;
  readonly potential: number;
  readonly careerStatus: 'future' | 'youth' | 'abroad' | 'active' | 'free_agent';
  readonly youthClubId: number | null;
  readonly appearsOn: string;
  /** Alter bezieht sich auf diesen Tag, immer ein 1. Juli. */
  readonly ageOn: string;
  readonly generationKey: string;
  readonly contractMonths: number;
}

/** Legt Spieler mit allen abhängigen Zeilen an und vergibt fortlaufende IDs. */
export class PlayerFactory {
  #nextId: number;
  #nextGoalId: number;
  readonly #world: WorldTables;
  readonly #names: NameFactory;

  /** `next` sind die nächsten freien Nummern. In einer leeren Welt beginnen beide bei 1. */
  constructor(world: WorldTables, names: NameFactory, next?: { readonly playerId: number; readonly goalId: number }) {
    this.#world = world;
    this.#names = names;
    this.#nextId = next?.playerId ?? world.player.reduce((max, p) => Math.max(max, p.playerId), 0) + 1;
    this.#nextGoalId = next?.goalId ?? world.player_career_goal.reduce((max, g) => Math.max(max, g.goalId), 0) + 1;
  }

  create(spec: PlayerSpec, rng: Rng): number {
    const playerId = this.#nextId++;
    const name = this.#names.next(spec.nation.key);
    const attributes = makeAttributes(clamp(spec.overall, 12, 97), spec.position, rng);
    const current = overall(attributes, spec.position);
    const potential = Math.round(clamp(Math.max(spec.potential, current), playerConfig.potentialMin, playerConfig.potentialMax));
    const birth = Date.UTC(Number(spec.ageOn.slice(0, 4)) - spec.age, 6, 1) - rng.int(0, 364) * DAY;
    const trait = (): number => Math.round(clamp(50 + rng.normal() * 18, 1, 100));
    const character = { ambition: trait(), professionalism: trait(), loyalty: trait(), adaptability: trait() };
    const area = AREA[spec.position];
    const left = ['LV', 'LAV', 'LM', 'LF'].includes(spec.position);
    const right = ['RV', 'RAV', 'RM', 'RF'].includes(spec.position);
    const leftChance = left ? 0.8 : right ? 0.06 : 0.24;

    this.#world.player.push({
      playerId, firstName: name.first, lastName: name.last, dateOfBirth: new Date(birth).toISOString().slice(0, 10),
      nationalityId: spec.nationId, secondNationalityId: name.heritage ? this.#world.country.find((c) => c.key === name.heritage)!.countryId : null, birthplaceRegionId: spec.regionId,
      heightCm: Math.round(clamp(HEIGHT[area] + rng.normal() * 5, 163, 204)),
      preferredFoot: rng.chance(0.06) ? 'both' : rng.chance(leftChance) ? 'left' : 'right',
      primaryPosition: spec.position, ...character,
      injuryProneness: Math.round(clamp(40 + rng.normal() * 18, 1, 100)),
      reputation: Math.round(clamp((current - 35) * 1.5 + (spec.age - 24) * 0.6, 1, 100)),
      careerStatus: spec.careerStatus, youthClubId: spec.youthClubId, appearsOn: spec.appearsOn, generationKey: spec.generationKey,
    });
    this.#world.player_attributes.push({ playerId, ...attributes } as AttributeRow);
    this.#world.player_potential.push({
      playerId, hiddenPotential: potential, developmentRate: round1(clamp(1 + rng.normal() * 0.15, 0.6, 1.4)), declineRate: round1(clamp(1 + rng.normal() * 0.15, 0.6, 1.4)),
      peakAge: Math.round(clamp(28 + rng.normal() * 1.5 + (area === 'TW' ? 3 : 0), 24, 35)),
      attributeLimits: JSON.stringify(makeLimits(attributes, spec.position, potential, rng)),
    });
    this.#world.player_state.push({
      playerId, overall: current, fitness: rng.int(86, 100), morale: rng.int(50, 70), form: 50,
      marketValue: spec.contractMonths > 0 ? marketValue(current, spec.age, spec.contractMonths) : 0, integration: 100,
    });
    this.#addSecondaryPositions(playerId, spec.position, rng);
    this.#addTraits(playerId, character, attributes.leadership, attributes.teamwork, rng);
    this.#addGoal(playerId, spec, character, rng);
    return playerId;
  }

  #addSecondaryPositions(playerId: number, position: Position, rng: Rng): void {
    const partners = (level: 'similar' | 'neighbour'): Position[] => POSITION_PAIRS[level].flatMap(([a, b]) => (a === position ? [b] : b === position ? [a] : []));
    const chosen = [...partners('similar').filter(() => rng.chance(0.55)), ...partners('neighbour').filter(() => rng.chance(0.14))].slice(0, playerConfig.maxSecondaryPositions);
    for (const secondary of chosen) this.#world.player_secondary_position.push({ playerId, position: secondary });
  }

  #addTraits(playerId: number, c: { ambition: number; professionalism: number; loyalty: number }, leadership: number, teamwork: number, rng: Rng): void {
    const candidates: [string, number][] = [
      ['ambitious', c.ambition], ['professional', c.professionalism], ['loyal', c.loyalty], ['leader', leadership + rng.int(-5, 20)], ['teamplayer', teamwork + rng.int(-10, 20)],
      ['egoistic', rng.int(1, 85)], ['sensitive', rng.int(1, 85)], ['money_driven', rng.int(1, 88) - (c.loyalty > 65 ? 25 : 0)], ['disciplined', rng.int(1, 60) + (c.professionalism > 60 ? 25 : 0)],
      ['unpredictable', rng.int(1, 80) - (c.professionalism > 60 ? 30 : 0)], ['grounded', rng.int(1, 85)],
    ];
    const excluded: Record<string, string> = { teamplayer: 'egoistic', egoistic: 'teamplayer', loyal: 'money_driven', money_driven: 'loyal', disciplined: 'unpredictable', unpredictable: 'disciplined' };
    const taken = new Set<string>();
    for (const [trait, strength] of candidates.sort((a, b) => b[1] - a[1])) {
      if (taken.size >= 3 || (taken.size > 0 && strength < 62)) break;
      if (taken.has(excluded[trait] ?? '')) continue;
      taken.add(trait);
      this.#world.player_trait.push({ playerId, trait, strength: Math.round(clamp(strength, 1, 100)) });
    }
  }

  #addGoal(playerId: number, spec: PlayerSpec, c: { ambition: number; loyalty: number }, rng: Rng): void {
    const { age } = spec;
    const type =
      age <= 21 ? 'regular_starter'
      : age >= 34 ? (rng.chance(0.4) ? 'retire' : 'home_club')
      : age >= 30 ? (c.loyalty > 60 ? 'home_club' : rng.chance(0.6) ? 'win_title' : 'more_salary')
      : c.ambition > 65 ? (spec.overall >= 64 ? 'international' : 'higher_league')
      : rng.chance(0.4) ? 'more_salary' : 'regular_starter';
    this.#world.player_career_goal.push({ goalId: this.#nextGoalId++, playerId, type, priority: c.ambition > 60 ? 1 : 2, status: 'active', createdOn: spec.appearsOn });
  }
}
