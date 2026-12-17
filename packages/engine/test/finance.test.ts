import { describe, expect, it } from 'vitest';
import { financeConfig } from '@fm/config';
import { attendanceOf, budgets, cupPrize, fillRate, financeStatus, prizeMoney, sponsoringPerWeek, ticketIncome, weeklyUpkeep, type ClubEconomy } from '../src/index.ts';

const club = (over: Partial<ClubEconomy> = {}): ClubEconomy => ({ leagueKey: 'switzerland-1', country: 'switzerland', leagueReputation: 60, reputation: 60, fanbaseSize: 30_000, capacity: 10_000, ticketPrice: 40, atmosphere: 60, ...over });

describe('Wirtschaftsformeln (T-70)', () => {
  it('die Auslastung bleibt zwischen Mindest- und Höchstwert', () => {
    expect(fillRate(club({ reputation: 1, atmosphere: 0 }), 1)).toBeGreaterThanOrEqual(financeConfig.attendance.min);
    expect(fillRate(club({ reputation: 100, atmosphere: 100 }), 100)).toBeLessThanOrEqual(financeConfig.attendance.max);
  });

  it('mehr Ruf bringt mehr Zuschauer, mehr Sponsoring und mehr Eintritt', () => {
    const small = club({ reputation: 40 });
    const big = club({ reputation: 80 });
    expect(attendanceOf(big, 50)).toBeGreaterThan(attendanceOf(small, 50));
    expect(sponsoringPerWeek(big)).toBeGreaterThan(sponsoringPerWeek(small));
    expect(ticketIncome(big, 50)).toBeGreaterThan(ticketIncome(small, 50));
  });

  it('ein Spitzenreiter bekommt mehr Preisgeld als der Letzte, dazwischen sinkt es stetig', () => {
    const e = club();
    const money = Array.from({ length: 12 }, (_, i) => prizeMoney(e, i + 1, 12));
    expect(money).toEqual([...money].sort((a, b) => b - a));
    expect(money[0]!).toBeGreaterThan(money[11]! * 3);
    expect(cupPrize(e, 4)).toBeGreaterThan(cupPrize(e, 1));
  });

  it('Unterhalt wächst mit den Stufen der Einrichtungen', () => {
    const low = weeklyUpkeep(club(), { stadium: 2, scoutingNetwork: 2, trainingCentre: 2, youthAcademy: 2, medical: 2, coachingStaff: 2 });
    const high = weeklyUpkeep(club(), { stadium: 8, scoutingNetwork: 8, trainingCentre: 8, youthAcademy: 8, medical: 8, coachingStaff: 8 });
    expect(high.training).toBeGreaterThan(low.training);
    expect(high.stadium).toBeGreaterThan(low.stadium);
  });

  it('der Finanzstatus folgt dem Polster, und schwache Lage sperrt das Transferbudget', () => {
    expect(financeStatus(5_000_000, 0, 10_000_000)).toBe('veryStable');
    expect(financeStatus(1_000_000, 0, 10_000_000)).toBe('stable');
    expect(financeStatus(0, 500_000, 10_000_000)).toBe('strained');
    expect(financeStatus(-1_000_000, 1_000_000, 10_000_000)).toBe('critical');
    const rich = budgets('ambitious', 'veryStable', 12_000_000, 6_000_000, 0, 10_000_000);
    const strained = budgets('ambitious', 'strained', 12_000_000, 6_000_000, 0, 10_000_000);
    const critical = budgets('ambitious', 'critical', 12_000_000, 6_000_000, 0, 10_000_000);
    expect(rich.transferBudget).toBeGreaterThan(strained.transferBudget);
    expect(strained.transferBudget).toBeGreaterThan(0);
    expect(critical.transferBudget).toBe(0);
    expect(rich.wageBudget).toBe(critical.wageBudget);
  });

  it('Sparvereine geben weniger fürs Lohnbudget frei als ambitionierte', () => {
    const thrifty = budgets('thrifty', 'stable', 10_000_000, 0, 0, 8_000_000);
    const ambitious = budgets('ambitious', 'stable', 10_000_000, 0, 0, 8_000_000);
    expect(thrifty.wageBudget).toBeLessThan(ambitious.wageBudget);
  });
});
