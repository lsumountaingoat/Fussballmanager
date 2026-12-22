import { describe, expect, it } from 'vitest';
import { competitionConfig, COUNTRIES } from '@fm/config';
import { allocateInternationalSlots, createRng, drawGroups, pairUp, participantsOf, qualifyingPairs, quarterPairs, rankCountries, internationalPrize, type SlotAllocation } from '../src/index.ts';

const slots = (o: Partial<SlotAllocation>): SlotAllocation => ({ diamondDirect: 0, diamondQualifying: 0, goldCup: 0, goldDirect: 0, goldQualifying: 0, ...o });

describe('Internationale Wettbewerbe (T-122 bis T-124)', () => {
  it('T-122: Die Länderrangliste folgt den Punkten der letzten Saisons, bei Gleichstand der Startrangliste', () => {
    const points = new Map([['england', [10, 10]], ['spain', [12, 9]], ['germany', [5, 5]], ['switzerland', [20, 5]]] as const);
    expect(rankCountries(points as never)).toEqual(['switzerland', 'spain', 'england', 'germany']);
    const tie = new Map([['england', [1]], ['spain', [1]], ['germany', [1]], ['switzerland', [1]]] as const);
    expect(rankCountries(tie as never)).toEqual([...competitionConfig.international.initialRanking]);
  });

  it('T-123: Startplätze: Pokalsieger rückt nach, wenn er schon dabei ist, und Pokalsieger aus tieferer Liga ist dabei', () => {
    const table = Array.from({ length: 12 }, (_, i) => 100 + i);
    const a = participantsOf(slots({ diamondDirect: 2, diamondQualifying: 1, goldCup: 1, goldDirect: 2, goldQualifying: 1 }), { table, cupWinner: 101 });
    expect(a.diamondDirect).toEqual([100, 101]);
    expect(a.diamondQualifying).toEqual([102]);
    expect(a.goldDirect).toEqual([103, 104, 105]);
    expect(a.goldQualifying).toEqual([106]);
    const b = participantsOf(slots({ diamondDirect: 2, goldCup: 1, goldDirect: 2, goldQualifying: 1 }), { table, cupWinner: 999 });
    expect(b.goldDirect).toEqual([999, 102, 103]);
    const c = participantsOf(slots({ diamondDirect: 1, goldCup: 1, goldDirect: 1 }), { table, cupWinner: 105 });
    expect(c.goldDirect).toEqual([105, 101]);
    const all = [...c.diamondDirect, ...c.goldDirect];
    expect(new Set(all).size).toBe(all.length);
    // Alle Ranglisten ergeben genau 18 Diamond- und 18 Gold-Vereine, ohne Doppelte.
    const orders = [['england', 'spain', 'germany', 'switzerland'], ['switzerland', 'germany', 'spain', 'england'], ['germany', 'england', 'switzerland', 'spain']] as const;
    for (const order of orders) {
      const allocation = allocateInternationalSlots(order);
      const d: number[] = []; const g: number[] = []; let next = 0;
      for (const country of order) {
        const list = Array.from({ length: 20 }, () => ++next);
        const p = participantsOf(allocation.get(country)!, { table: list, cupWinner: list[7]! });
        d.push(...p.diamondDirect, ...p.diamondQualifying); g.push(...p.goldDirect, ...p.goldQualifying);
      }
      expect(d).toHaveLength(18);
      expect(g).toHaveLength(16);
      expect(new Set([...d, ...g]).size).toBe(34);
    }
    expect(COUNTRIES).toHaveLength(4);
  });

  it('T-124: Auslosung: Töpfe, Qualifikationspaare, Viertelfinal ohne Gruppenduell, Preisgeld Diamond über Gold', () => {
    const clubs = Array.from({ length: 16 }, (_, i) => ({ clubId: i + 1, rating: 100 - i }));
    const groups = drawGroups(clubs, createRng('t', 'groups'));
    expect(groups).toHaveLength(4);
    groups.forEach((g) => { expect(g).toHaveLength(4); expect(new Set(g.map((id) => Math.floor((id - 1) / 4))).size).toBe(4); });
    expect(qualifyingPairs(clubs.slice(0, 4))).toEqual([[4, 1], [3, 2]]);
    const q = quarterPairs([1, 2, 3, 4], [5, 6, 7, 8]);
    expect(q.map(([second, first]) => [second, first])).toEqual([[6, 1], [5, 2], [8, 3], [7, 4]]);
    const pairs = pairUp([1, 2, 3, 4], createRng('t', 'pairs'));
    expect(pairs.flat().sort()).toEqual([1, 2, 3, 4]);
    const e = { leagueKey: 'england-1' } as never;
    const run = (competition: 'diamond' | 'gold', reached: 'qualifying' | 'group' | 'quarter' | 'semi' | 'final' | 'title') => internationalPrize(e, { competition, wins: 3, draws: 1, reached });
    expect(run('diamond', 'title')).toBeGreaterThan(run('diamond', 'final'));
    expect(run('diamond', 'group')).toBeGreaterThan(run('diamond', 'qualifying'));
    expect(run('diamond', 'group')).toBeGreaterThan(2 * run('gold', 'group'));
    expect(run('diamond', 'title')).toBeGreaterThan(2 * run('gold', 'title'));
  });
});
