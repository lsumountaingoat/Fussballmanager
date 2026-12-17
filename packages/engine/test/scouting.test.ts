import { describe, expect, it } from 'vitest';
import { estimateRange, scoutingAccuracy, scoutQuality, spreadOf, talentTagOf, timeFactor } from '../src/index.ts';
import { scoutingConfig } from '@fm/config';

const scout = { talentJudgement: 70, abilityJudgement: 70, regionKnowledge: 80 };

describe('Scouting-Formeln (T-82)', () => {
  it('längere Aufträge sind genauer, gedeckelt bei 100', () => {
    const values = [1, 2, 4, 8].map((w) => scoutingAccuracy(scout, 0, w));
    for (let i = 1; i < values.length; i++) expect(values[i]!).toBeGreaterThan(values[i - 1]!);
    expect(scoutingAccuracy({ talentJudgement: 100, abilityJudgement: 100, regionKnowledge: 100 }, 5, 8)).toBeLessThanOrEqual(100);
    expect(timeFactor(0)).toBe(0);
    expect(timeFactor(3)).toBe(scoutingConfig.durations[1]!.time);
  });

  it('Regionskenntnis und Manager heben die Qualität', () => {
    expect(scoutQuality({ ...scout, regionKnowledge: 95 })).toBeGreaterThan(scoutQuality({ ...scout, regionKnowledge: 10 }));
    expect(scoutingAccuracy(scout, 3, 4)).toBeGreaterThan(scoutingAccuracy(scout, 0, 4));
  });

  it('die Spanne wird mit der Genauigkeit enger, bleibt aber immer mindestens zwei breit', () => {
    expect(spreadOf(90, scoutingConfig.potentialSpread)).toBeLessThan(spreadOf(20, scoutingConfig.potentialSpread));
    for (const accuracy of [0, 30, 60, 100]) for (const unit of [-1, 0, 1]) {
      const r = estimateRange(80, accuracy, scoutingConfig.potentialSpread, unit, [40, 100]);
      expect(r.high - r.low).toBeGreaterThanOrEqual(1);
      expect(r.low).toBeGreaterThanOrEqual(40);
      expect(r.high).toBeLessThanOrEqual(100);
    }
  });

  it('der Talentindikator folgt der Mitte der Spanne', () => {
    expect(talentTagOf({ low: 50, high: 60 })).toBeNull();
    expect(talentTagOf({ low: 88, high: 94 })).toBe('exceptional');
    expect(talentTagOf({ low: 94, high: 99 })).toBe('generational');
  });
});
