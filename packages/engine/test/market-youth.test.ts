import { describe, expect, it } from 'vitest';
import { playerConfig } from '@fm/config';
import { createRng, selectMarketYouth, type MarketYouthCandidate, type TalentOrigin } from '../src/index.ts';

const { minPerSeason, maxPerSeason } = playerConfig.marketYouth;
const pool = (count: number, origin: TalentOrigin, firstId: number): MarketYouthCandidate[] =>
  Array.from({ length: count }, (_, i) => ({ playerId: firstId + i, origin, overall: 35 + (i % 20) }));
const pick = (candidates: readonly MarketYouthCandidate[], season: number) => selectMarketYouth(candidates, createRng('test', 'market', season));

describe('Neue 18-Jährige auf dem Markt', () => {
  it('sind in jeder von 100 Saisons mindestens 20, ohne Doppelte', () => {
    const candidates = [...pool(700, 'academy', 1), ...pool(400, 'abroad', 10_001)];
    for (let season = 2026; season < 2126; season++) {
      const { playerIds, missing } = pick(candidates, season);
      expect(missing).toBe(0);
      expect(playerIds.length).toBeGreaterThanOrEqual(minPerSeason);
      expect(playerIds.length).toBeLessThanOrEqual(maxPerSeason);
      expect(new Set(playerIds).size).toBe(playerIds.length);
    }
  });

  it('füllen aus der anderen Quelle auf, wenn eine fehlt', () => {
    expect(pick(pool(50, 'academy', 1), 2026).playerIds.length).toBeGreaterThanOrEqual(minPerSeason);
    expect(pick(pool(50, 'abroad', 1), 2026).playerIds.length).toBeGreaterThanOrEqual(minPerSeason);
  });

  it('melden genau, wie viele neu erzeugt werden müssen', () => {
    for (const available of [0, 7, 19]) {
      const { playerIds, missing } = pick(pool(available, 'academy', 1), 2026);
      expect(playerIds).toHaveLength(available);
      expect(playerIds.length + missing).toBe(minPerSeason);
    }
  });

  it('hängen nur vom Seed ab, nicht von der Reihenfolge der Kandidaten', () => {
    const candidates = [...pool(100, 'academy', 1), ...pool(100, 'abroad', 1001)];
    expect(pick([...candidates].reverse(), 2027)).toEqual(pick(candidates, 2027));
  });
});
