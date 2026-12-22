import { describe, expect, it } from 'vitest';
import { createRng, levelForXp, seasonalChange, skillPointsForLevel, xpForNextLevel, type DevelopmentInput } from '../src/index.ts';

const base: DevelopmentInput = { age: 20, group: 'technical', value: 50, limit: 80, training: 1, playingTimeShare: 0.6, morale: 1, professionalism: 1 };

describe('Entwicklung und Alterung', () => {
  it('besseres Training hilft Jungen und bremst den Abbau der Älteren', () => {
    expect(seasonalChange({ ...base, training: 1.3 })).toBeGreaterThan(seasonalChange({ ...base, training: 0.7 }));
    const old = { ...base, age: 35, value: 70 };
    expect(seasonalChange(old)).toBeLessThan(0);
    expect(seasonalChange({ ...old, training: 1.3 })).toBeGreaterThan(seasonalChange({ ...old, training: 0.7 }));
  });
  it('überschreitet nie das Limit', () => {
    expect(seasonalChange({ ...base, value: 80 })).toBe(0);
    expect(seasonalChange({ ...base, value: 79.9, training: 50 })).toBeCloseTo(0.1);
  });
  it('wächst mit mehr Entwicklungsspielraum stärker', () => {
    expect(seasonalChange({ ...base, limit: 90 })).toBeGreaterThan(seasonalChange({ ...base, value: 80, limit: 82 }));
  });
  it('Tempo baut früher ab als Übersicht', () => {
    const at32 = { ...base, age: 32, value: 70, limit: 80 };
    expect(seasonalChange({ ...at32, group: 'physical' })).toBeLessThan(0);
    expect(seasonalChange({ ...at32, group: 'mental' })).toBeGreaterThan(0);
  });
});

describe('Manager-Level', () => {
  it('steigt ohne Obergrenze und wird teurer', () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(xpForNextLevel(1) - 1)).toBe(1);
    expect(levelForXp(xpForNextLevel(1))).toBe(2);
    expect(xpForNextLevel(40)).toBeGreaterThan(xpForNextLevel(39));
    expect(levelForXp(1_000_000)).toBeGreaterThan(100);
  });
  it('erlaubt eine volle Kategorie nach rund zehn soliden Saisons, aber nie alle sieben', () => {
    const points = (seasons: number): number => skillPointsForLevel(levelForXp(729 * seasons));
    expect(points(10)).toBeGreaterThanOrEqual(13);
    expect(points(10)).toBeLessThanOrEqual(18);
    expect(points(50)).toBeLessThan(105 / 2);
  });
});

describe('Zufall', () => {
  it('ist je Seed und Strom reproduzierbar und getrennt', () => {
    const take = (...key: Array<string | number>): number[] => {
      const rng = createRng('welt', ...key);
      return Array.from({ length: 5 }, () => rng.next());
    };
    expect(take('match', 1)).toEqual(take('match', 1));
    expect(take('match', 1)).not.toEqual(take('match', 2));
    expect(take('a', 'bc')).not.toEqual(take('ab', 'c'));
  });
  it('liefert auf jeder Plattform dieselbe Folge', () => {
    const rng = createRng('golden', 'stream', 1);
    expect(Array.from({ length: 4 }, () => rng.int(0, 999_999))).toMatchInlineSnapshot(`
      [
        49351,
        654910,
        660704,
        313885,
      ]
    `);
  });
  it('ist gleichverteilt', () => {
    const rng = createRng('verteilung');
    const buckets = new Array<number>(10).fill(0);
    for (let i = 0; i < 100_000; i++) buckets[rng.int(0, 9)]! += 1;
    for (const count of buckets) expect(Math.abs(count - 10_000)).toBeLessThan(400);
    const starts = Array.from({ length: 20_000 }, (_, i) => createRng('s', 'match', i).next());
    expect(starts.reduce((a, b) => a + b, 0) / starts.length).toBeCloseTo(0.5, 1);
  });
});
