import { describe, expect, it } from 'vitest';
import { negotiationConfig } from '@fm/config';
import { clubAnswer, contractAppeal, contractEnd, playerAnswer, sellerMinimum, validateTerms, wageDemand, type ContractTerms, type PlayerContext } from '../src/index.ts';

const seller = { marketValue: 1_000_000, squadRole: 'starter', rankInGroup: 2, financeStatus: 'stable', morale: 70 };
const terms: ContractTerms = { weeklySalary: 10_000, years: 3, signingBonus: 0, appearanceBonus: 0, goalBonus: 0, releaseClause: null };
const player: PlayerContext = { demand: 10_000, overall: 60, age: 26, loyalty: 10, clubLevel: 60, wouldStart: true, leavingClub: false };

describe('Verhandlung (T-75)', () => {
  it('der Mindestpreis steigt für den Besten seiner Gruppe und sinkt bei schwacher Finanzlage', () => {
    const base = sellerMinimum(seller);
    expect(sellerMinimum({ ...seller, rankInGroup: 0 })).toBeGreaterThan(base);
    expect(sellerMinimum({ ...seller, financeStatus: 'critical' })).toBeLessThan(base);
  });

  it('der Verein nimmt an, kontert oder lehnt ab, in der letzten Runde ohne Gegenangebot', () => {
    expect(clubAnswer(1_000_000, 1_000_000, 0).kind).toBe('accept');
    const counter = clubAnswer(900_000, 1_000_000, 0);
    expect(counter.kind).toBe('counter');
    if (counter.kind === 'counter') expect(counter.fee).toBeGreaterThan(900_000);
    expect(clubAnswer(900_000, 1_000_000, negotiationConfig.maxRounds).kind).toBe('reject');
    expect(clubAnswer(500_000, 1_000_000, 0).kind).toBe('reject');
  });

  it('der Spieler sagt zu, fordert nach oder lehnt ab', () => {
    expect(contractAppeal(terms, player)).toBeGreaterThanOrEqual(100);
    expect(playerAnswer(terms, player, 0).kind).toBe('accept');
    const lower = { ...terms, weeklySalary: 8_800 };
    const answer = playerAnswer(lower, player, 0);
    expect(answer.kind).toBe('counter');
    if (answer.kind === 'counter') expect(playerAnswer(answer.terms, player, 1).kind).toBe('accept');
    expect(playerAnswer({ ...terms, weeklySalary: 5_000 }, player, 0).kind).toBe('reject');
  });

  it('ein Platz auf der Bank und ein schwacher Verein senken die Attraktivität', () => {
    const base = contractAppeal(terms, player);
    expect(contractAppeal(terms, { ...player, wouldStart: false })).toBeLessThan(base);
    expect(contractAppeal(terms, { ...player, clubLevel: 50 })).toBeLessThan(base);
  });

  it('Bedingungen werden gegen die Grenzen geprüft', () => {
    expect(validateTerms(terms)).toBeNull();
    expect(validateTerms({ ...terms, years: 0 })).not.toBeNull();
    expect(validateTerms({ ...terms, years: 6 })).not.toBeNull();
    expect(validateTerms({ ...terms, weeklySalary: 0 })).not.toBeNull();
    expect(validateTerms({ ...terms, signingBonus: terms.weeklySalary * 40 })).not.toBeNull();
    expect(validateTerms({ ...terms, appearanceBonus: terms.weeklySalary })).not.toBeNull();
  });

  it('Vertragsende ist immer der 30. Juni der passenden Saison', () => {
    expect(contractEnd('2026-07-01', 3)).toBe('2029-06-30');
    expect(contractEnd('2027-01-15', 1)).toBe('2027-06-30');
    expect(contractEnd('2027-01-15', 2)).toBe('2028-06-30');
  });

  it('die Gehaltsvorstellung bleibt in der Spanne', () => {
    const [low, high] = negotiationConfig.wageDemandSpread;
    expect(wageDemand(10_000, 0)).toBe(Math.round(10_000 * low));
    expect(wageDemand(10_000, 0.999)).toBeLessThanOrEqual(Math.ceil(10_000 * high));
  });
});
