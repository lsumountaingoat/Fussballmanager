import { competitionConfig, COUNTRIES, LEAGUES, NATIONS, nationConfig, playerConfig, type CountryKey, type NationConfig, type PotentialClass } from '@fm/config';
import type { Rng } from '../core/rng.ts';

export type PotentialShare = Record<PotentialClass, number>;
type UpperClass = Exclude<PotentialClass, 'average'>;

/** academy = Akademie eines Vereins im Spiel, abroad = wächst in einem Land ohne Liga im Spiel auf. */
export type TalentOrigin = 'academy' | 'abroad';

export interface TalentGroup {
  readonly origin: TalentOrigin;
  readonly nation: NationConfig;
  /** Erwartete Anzahl neuer Jugendspieler pro Saison. */
  readonly players: number;
  /** Potenzialverteilung dieser Gruppe in Prozent. */
  readonly shares: PotentialShare;
}

const UPPER_CLASSES = Object.keys(nationConfig.classExponent) as UpperClass[];

/** 0 = schwächste, 1 = stärkste Fussballnation. */
export function talentIndex(nation: NationConfig): number {
  const { rankingWeight, poolWeight, minPoints, maxPoints } = nationConfig.talentIndex;
  const ranking = Math.min(1, Math.max(0, (nation.fifaPoints - minPoints) / (maxPoints - minPoints)));
  return rankingWeight * ranking + (poolWeight * (nation.pool - 1)) / 4;
}

const originWeight = (nation: NationConfig): number => nationConfig.originWeight[nation.pool - 1]! * talentIndex(nation);

function proportional(nations: readonly NationConfig[], total: number): Map<string, number> {
  const sum = nations.reduce((acc, nation) => acc + originWeight(nation), 0);
  return new Map(nations.map((nation) => [nation.key, (total * originWeight(nation)) / sum]));
}

/** Wahrscheinlichkeit je Nationalität für einen Jugendspieler einer Akademie in `country`. */
export function academyNationalities(country: CountryKey): Map<string, number> {
  const { foreignShare } = nationConfig.academy;
  const result = proportional(NATIONS.filter((nation) => nation.key !== country), foreignShare);
  return result.set(country, 1 - foreignShare);
}

/** Erwartete Auslandstalente pro Saison je Nationalität. */
export function abroadNationalities(): Map<string, number> {
  const withLeagues = new Set<string>(COUNTRIES);
  return proportional(NATIONS.filter((nation) => !withLeagues.has(nation.key)), nationConfig.abroad.playersPerSeason);
}

function academyIntake(): Map<string, number> {
  const result = new Map<string, number>();
  for (const country of COUNTRIES) {
    const clubs = LEAGUES.filter((l) => l.country === country).reduce((sum, l) => sum + l.clubs, 0) + competitionConfig.reserveClubsPerCountry;
    const players = clubs * nationConfig.academy.expectedIntakePerClub;
    for (const [key, share] of academyNationalities(country)) result.set(key, (result.get(key) ?? 0) + share * players);
  }
  return result;
}

function classFactor(origin: TalentOrigin, nation: NationConfig, key: UpperClass): number {
  const strength = (nationConfig.classBase + talentIndex(nation)) ** nationConfig.classExponent[key];
  return origin === 'abroad' ? strength * nationConfig.abroad.selection[key] : strength;
}

/**
 * Alle Jugendgruppen eines Jahrgangs mit ihrer Potenzialverteilung. Starke Nationen erhalten mehr Anteile
 * in den oberen Klassen. Über den ganzen Jahrgang ergibt sich exakt `playerConfig.youthPotentialShare`.
 */
export function talentGroups(): TalentGroup[] {
  const byKey = new Map(NATIONS.map((nation) => [nation.key, nation]));
  const groups = [
    ...[...academyIntake()].map(([key, players]) => ({ origin: 'academy' as const, nation: byKey.get(key)!, players })),
    ...[...abroadNationalities()].map(([key, players]) => ({ origin: 'abroad' as const, nation: byKey.get(key)!, players })),
  ];
  const total = groups.reduce((sum, g) => sum + g.players, 0);
  const mean = (key: UpperClass): number => groups.reduce((sum, g) => sum + g.players * classFactor(g.origin, g.nation, key), 0) / total;
  const means = new Map(UPPER_CLASSES.map((key) => [key, mean(key)]));

  return groups.map((group) => {
    const shares: PotentialShare = { average: 100, solid: 0, aboveAverage: 0, veryTalented: 0, exceptional: 0, generational: 0 };
    for (const key of UPPER_CLASSES) {
      shares[key] = (playerConfig.youthPotentialShare[key] * classFactor(group.origin, group.nation, key)) / means.get(key)!;
      shares.average -= shares[key];
    }
    return { ...group, shares };
  });
}

/** Zieht einen Schlüssel aus Gewichten. Die Gewichte müssen nicht auf 1 normiert sein. */
export function pickWeighted<K>(weights: ReadonlyMap<K, number>, rng: Rng): K {
  let roll = rng.next() * [...weights.values()].reduce((a, b) => a + b, 0);
  let last: K | undefined;
  for (const [key, weight] of weights) {
    last = key;
    roll -= weight;
    if (roll < 0) return key;
  }
  return last!;
}
