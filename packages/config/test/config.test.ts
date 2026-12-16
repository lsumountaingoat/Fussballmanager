import { describe, expect, it } from 'vitest';
import {
  ATTRIBUTES, chemistryConfig, competitionConfig, COUNTRIES, developmentConfig, LEAGUES, managerConfig, matchConfig, NATIONS, OVERALL_WEIGHTS,
  playerConfig, POSITION_PAIRS, POSITIONS, SKILL_CATEGORIES, transferConfig,
} from '../src/index.ts';

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);
const perCategory = sum(managerConfig.skillCosts);

describe('Spieler', () => {
  it('hat 28 eindeutige Attribute', () => {
    expect(new Set(ATTRIBUTES).size).toBe(28);
  });
  it.each(POSITIONS)('Overall-Gewichte für %s ergeben 100 %%', (position) => {
    expect(sum(Object.values(OVERALL_WEIGHTS[position]))).toBe(100);
  });
  it('ordnet jedes Positionspaar höchstens einer Stufe zu', () => {
    const keys = Object.values(POSITION_PAIRS).flat().map((pair) => [...pair].sort().join('-'));
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.some((key) => key.includes('TW'))).toBe(false);
  });
  it('deckt Potenzial 40-100 lückenlos ab', () => {
    const classes = playerConfig.potentialClasses;
    expect(classes[0].min).toBe(40);
    expect(classes.at(-1)!.max).toBe(100);
    for (let i = 1; i < classes.length; i++) expect(classes[i]!.min).toBe(classes[i - 1]!.max + 1);
  });
  it('Verteilungen ergeben 100 %', () => {
    expect(sum(Object.values(playerConfig.youthPotentialShare))).toBeCloseTo(100);
    expect(sum(playerConfig.ageDistribution.map((band) => band.share))).toBe(100);
  });
  it('sieht vor jeder Saison mindestens 20 neue 18-Jährige vor', () => {
    const { age, minPerSeason, maxPerSeason } = playerConfig.marketYouth;
    expect(age).toBe(18);
    expect(minPerSeason).toBeGreaterThanOrEqual(20);
    expect(maxPerSeason).toBeGreaterThanOrEqual(minPerSeason);
  });
  it('legt mindestens 150 zusätzliche Spieler an', () => {
    expect(playerConfig.extraPool.freeAgentsAtStart + playerConfig.extraPool.futurePlayers).toBeGreaterThanOrEqual(150);
  });
});

describe('Länder', () => {
  it('heissen wie in Wirklichkeit und sind eindeutig', () => {
    const names = Object.fromEntries(NATIONS.map((n) => [n.key, n.name]));
    expect(COUNTRIES.map((key) => names[key])).toEqual(['England', 'Deutschland', 'Schweiz', 'Spanien']);
    for (const field of ['key', 'code', 'name'] as const) expect(new Set(NATIONS.map((n) => n[field])).size).toBe(NATIONS.length);
  });
  it('decken jede Scouting-Region ab', () => {
    expect(new Set(NATIONS.map((n) => n.region)).size).toBe(7);
  });
});

describe('Chemie, Match, Transfers', () => {
  it('Gewichte ergeben 100 %', () => {
    expect(sum(Object.values(chemistryConfig.weights))).toBe(100);
    expect(sum(Object.values(matchConfig.teamStrengthWeights))).toBe(100);
  });
  it('Marktwert und Chemie steigen durchgehend', () => {
    const values = transferConfig.baseValueByOverall.map(([, value]) => value);
    expect(values).toEqual([...values].sort((a, b) => a - b));
    const percents = chemistryConfig.performanceModifier.map((step) => step.percent);
    expect(percents).toEqual([...percents].sort((a, b) => a - b));
  });
});

describe('Manager', () => {
  it('hat sieben Kategorien zu je 15 Punkten', () => {
    expect(SKILL_CATEGORIES).toHaveLength(7);
    expect(perCategory).toBe(15);
  });
  it('verlangt keinen Kurs für Skillstufen, solange Kurse nur arbeitslos möglich sind', () => {
    expect(managerConfig.education.onlyWhileUnemployed && managerConfig.education.requiredForSkillStages).toBe(false);
  });
});

describe('Ligen', () => {
  it('hat die vereinbarten Ligen und Ligagrössen', () => {
    expect(Object.fromEntries(LEAGUES.map((l) => [l.key, l.clubs]))).toEqual({
      'england-1': 20, 'england-2': 24, 'england-3': 24, 'england-4': 24,
      'germany-1': 18, 'germany-2': 18, 'germany-3': 20,
      'switzerland-1': 12, 'switzerland-2': 10,
      'spain-1': 20, 'spain-2': 22, 'spain-3': 20,
    });
  });
  it('bietet in jedem Land nur untere Ligen zum Start an', () => {
    for (const country of COUNTRIES) {
      const selectable = LEAGUES.filter((l) => l.country === country && l.selectableAtStart);
      expect(selectable.length).toBeGreaterThan(0);
      expect(selectable.every((l) => l.tier > 1)).toBe(true);
    }
  });
  it('Split-Gruppen decken die ganze Liga ab', () => {
    for (const league of LEAGUES) if (league.split) expect(sum(league.split.groupSizes)).toBe(league.clubs);
  });
  it('Jugendjahrgang und Altersfaktoren decken alle Fälle ab', () => {
    expect(developmentConfig.youthIntake.at(-1)!.maxLevel).toBe(10);
    expect(developmentConfig.ageFactors.at(-1)!.maxAge).toBeGreaterThan(50);
  });
  it('der Pokal gilt pro Land über alle Ligen', () => {
    expect(competitionConfig.domesticCup.scope).toBe('country');
    expect(competitionConfig.domesticCup.legs).toBe(1);
  });
});
