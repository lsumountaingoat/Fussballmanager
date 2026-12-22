import { describe, expect, it } from 'vitest';
import { EVENT_DEFS, interviewConfig, rivalryConfig } from '@fm/config';
import { createRng, drawWeighted, eventCount, scaleEffects, weightOf } from '../src/index.ts';

describe('Ereigniskatalog und Gewichtung (T-129 bis T-132)', () => {
  it('T-129: mindestens 60 Ereignisse, genau 8 seltene, eindeutige Schlüssel, jede Art vertreten', () => {
    expect(EVENT_DEFS.length).toBeGreaterThanOrEqual(60);
    expect(EVENT_DEFS.filter((d) => d.type === 'rare')).toHaveLength(8);
    expect(new Set(EVENT_DEFS.map((d) => d.key)).size).toBe(EVENT_DEFS.length);
    for (const type of ['player', 'media', 'club', 'transfer', 'finance', 'injury', 'rivalry', 'rare']) expect(EVENT_DEFS.some((d) => d.type === type), type).toBe(true);
    expect(EVENT_DEFS.filter((d) => d.type === 'media').length).toBeGreaterThanOrEqual(10);
  });

  it('T-130: jede Standardantwort ist eine echte Antwort, Antwortschlüssel sind eindeutig, Schweregrad 1 bis 5', () => {
    for (const d of EVENT_DEFS) {
      const keys = d.options.map((o) => o.key);
      expect(new Set(keys).size, d.key).toBe(keys.length);
      expect(keys, d.key).toContain(d.fallback);
      expect(d.options.length, d.key).toBeGreaterThanOrEqual(1);
      if (!d.info) expect(d.options.length, d.key).toBeGreaterThanOrEqual(2);
      expect(d.severity).toBeGreaterThanOrEqual(1); expect(d.severity).toBeLessThanOrEqual(5);
      for (const o of d.options) if (o.risk) { expect(o.risk.chance).toBeGreaterThan(0); expect(o.risk.chance).toBeLessThan(1); }
    }
  });

  it('T-131: Gewicht ist 0 ohne Voraussetzung, steigt mit der Lage und hängt nur von der Lage ab', () => {
    const def = EVENT_DEFS.find((d) => d.key === 'playtimeComplaint')!;
    const calm = { startShare: 0.9, squadRank: 5, morale: 80, unhappy: 0 };
    const upset = { startShare: 0.1, squadRank: 5, morale: 40, unhappy: 10 };
    const slightlyUpset = { startShare: 0.1, squadRank: 5, morale: 60, unhappy: 2 };
    expect(weightOf(def, calm)).toBe(0);
    expect(weightOf(def, upset)).toBeGreaterThan(weightOf(def, slightlyUpset));
    expect(weightOf(def, upset)).toBe(weightOf(def, { ...upset }));
    // Ein Derby gibt es nur mit einem Derby in Sicht.
    const derby = EVENT_DEFS.find((d) => d.key === 'derbyBuildUp')!;
    expect(weightOf(derby, { derbyDays: 0 })).toBe(0);
    expect(weightOf(derby, { derbyDays: 3, derbyIntensity: 60 })).toBeGreaterThan(0);
  });

  it('T-132: Zug nach Gewicht ist deterministisch, trifft nie ein Gewicht 0 und die Wochenzahl bleibt im Rahmen', () => {
    const w = [0, 3, 0, 1, 6];
    const a = Array.from({ length: 50 }, (_, i) => drawWeighted(w, createRng('s', 'zug', i)));
    const b = Array.from({ length: 50 }, (_, i) => drawWeighted(w, createRng('s', 'zug', i)));
    expect(a).toEqual(b);
    for (const i of a) expect([1, 3, 4]).toContain(i);
    expect(drawWeighted([0, 0], createRng('s', 'zug', 1))).toBe(-1);
    let sum = 0;
    for (let i = 0; i < 400; i++) { const n = eventCount(1, 3, 1, createRng('s', 'n', i)); expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(3); sum += n; }
    expect(sum / 400).toBeGreaterThan(1.8); expect(sum / 400).toBeLessThan(2.2);
    expect(scaleEffects({ fans: 3, board: -2 }, -1)).toEqual({ fans: -3, board: 2 });
  });

  it('T-133: Interviewmatrix deckt alle Anlässe und Tonlagen ab, jeder Anlass hat ein Ereignis, Ergebnisse sind begrenzt', () => {
    const contexts = Object.keys(interviewConfig.contexts);
    expect(contexts.length).toBeGreaterThanOrEqual(10);
    for (const c of contexts) {
      expect(EVENT_DEFS.some((d) => d.key === `interview_${c}`), c).toBe(true);
      for (const t of interviewConfig.tones) {
        const row = (interviewConfig.contexts as Record<string, Record<string, readonly number[]>>)[c]![t.key]!;
        expect(row).toHaveLength(4);
        for (const v of row) expect(Math.abs(v)).toBeLessThanOrEqual(6);
      }
    }
    // Ein Titelinterview ohne Angeberei ist nie schlechter als ausweichen.
    const title = interviewConfig.contexts.title;
    expect(title.humble[1]).toBeGreaterThan(title.evasive[1]);
    expect(rivalryConfig.derbyFrom).toBeGreaterThan(rivalryConfig.removeBelow);
  });
});
