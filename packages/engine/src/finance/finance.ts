import { COUNTRY_START, financeConfig as cfg, type ClubStrategy, type CountryKey } from '@fm/config';
import { clamp } from '../core/math.ts';
import { roundMoney } from '../market/valuation.ts';

/** Alles, was die Einnahmen eines Vereins bestimmt. Reine Werte, kein Zugriff auf die Welt. */
export interface ClubEconomy {
  readonly leagueKey: string;
  readonly country: CountryKey;
  /** Reputation der Liga, mit der der Verein verglichen wird. */
  readonly leagueReputation: number;
  readonly reputation: number;
  readonly fanbaseSize: number;
  readonly capacity: number;
  readonly ticketPrice: number;
  readonly atmosphere: number;
}

export type FinanceStatus = 'veryStable' | 'stable' | 'strained' | 'critical' | 'insolvent';

/** Schlüssel in `financeConfig.leagues`: die Liga oder der Reservepool des Landes. */
export const incomeKey = (country: CountryKey, tier: number | null): string => (tier === null ? `${country}-reserve` : `${country}-${tier}`);

export function leagueReputationOf(country: CountryKey, tier: number | null): number {
  const start = COUNTRY_START[country];
  return (tier === null ? start.reserve : start.leagues[tier - 1]!).reputation;
}

const league = (e: ClubEconomy) => cfg.leagues[e.leagueKey]!;
const weekly = (yearly: number): number => Math.round(yearly / cfg.weeksPerYear);

/** Auslastung des Stadions. */
export function fillRate(e: ClubEconomy, opponentReputation: number): number {
  const a = cfg.attendance;
  return clamp(a.base + a.perReputation * e.reputation + a.perAtmosphere * e.atmosphere + a.perOpponentReputation * opponentReputation, a.min, a.max);
}

export const attendanceOf = (e: ClubEconomy, opponentReputation: number): number => Math.round(e.capacity * fillRate(e, opponentReputation));

/** Einnahmen aus den Zuschauern eines Heimspiels in CHF. */
export const gateIncome = (e: ClubEconomy, attendance: number): number => Math.round(attendance * e.ticketPrice * league(e).ticketScale);

/** Erwartete Einnahmen aus einem Heimspiel gegen einen Gegner mit dieser Reputation. */
export const ticketIncome = (e: ClubEconomy, opponentReputation: number): number => gateIncome(e, attendanceOf(e, opponentReputation));

export const tvIncomePerWeek = (e: ClubEconomy): number => weekly(league(e).revenue * cfg.shares.tv);

export const sponsoringPerWeek = (e: ClubEconomy): number =>
  weekly(league(e).revenue * cfg.shares.sponsoring * Math.pow(Math.max(1, e.reputation) / e.leagueReputation, cfg.sponsoringExponent));

export const merchandisingPerWeek = (e: ClubEconomy): number =>
  weekly(league(e).revenue * cfg.shares.merchandising * (e.fanbaseSize / (e.capacity * 3)) * Math.pow(Math.max(1, e.reputation) / e.leagueReputation, cfg.merchandisingExponent));

/** Preisgeld nach dem Schlussrang (1 = Meister) in einer Liga mit `clubs` Vereinen. */
export function prizeMoney(e: ClubEconomy, place: number, clubs: number): number {
  const { first, last } = cfg.prizeFactors;
  const factor = first + ((last - first) * (place - 1)) / Math.max(1, clubs - 1);
  return roundMoney(league(e).revenue * cfg.shares.prizeMoney * factor);
}

/** Prämie für das Erreichen einer Pokalrunde (1 = erste Runde). */
export const cupPrize = (e: ClubEconomy, round: number): number => roundMoney(league(e).revenue * cfg.cupRoundPrize * round);

export interface InternationalRun { readonly competition: 'diamond' | 'gold'; readonly wins: number; readonly draws: number; readonly reached: 'qualifying' | 'group' | 'quarter' | 'semi' | 'final' | 'title' }

/** Preisgeld einer Saison in Diamond oder Gold League: Teilnahme, Siege, Unentschieden und die erreichte Runde. */
export function internationalPrize(e: ClubEconomy, run: InternationalRun): number {
  const p = cfg.internationalPrize[run.competition];
  const rounds = ['group', 'quarter', 'semi', 'final', 'title'] as const;
  const bonus = rounds.slice(0, rounds.indexOf(run.reached as (typeof rounds)[number]) + 1).reduce((sum, r) => sum + p[r], 0);
  return roundMoney(league(e).revenue * (p.participation + run.wins * p.win + run.draws * p.draw + (run.reached === 'qualifying' ? 0 : bonus)));
}

export interface Upkeep { readonly stadium: number; readonly scouting: number; readonly training: number; readonly youthAcademy: number; readonly facilities: number }

/** Laufende Kosten pro Woche ausser Löhnen. `levels` sind die Stufen der Einrichtungen. */
export function weeklyUpkeep(e: ClubEconomy, levels: Readonly<Record<string, number>>): Upkeep {
  const unit = league(e).revenue * cfg.facilityCostShare;
  const cost = (level: number): number => weekly(unit * level);
  return {
    stadium: weekly(e.capacity * cfg.stadiumCostPerSeat) + cost(levels['stadium'] ?? 1),
    scouting: cost(levels['scoutingNetwork'] ?? 1),
    training: cost(levels['trainingCentre'] ?? 1),
    youthAcademy: cost(levels['youthAcademy'] ?? 1),
    facilities: cost(levels['medical'] ?? 1) + cost(levels['coachingStaff'] ?? 1),
  };
}

/** Erwartete Jahreseinnahmen ohne Preisgeld, mit einem mittleren Gegner. Grundlage der Budgets. */
export function expectedRevenue(e: ClubEconomy, homeMatches: number, opponentReputation: number): number {
  const prize = league(e).revenue * cfg.shares.prizeMoney * ((cfg.prizeFactors.first + cfg.prizeFactors.last) / 2) * clamp(e.reputation / e.leagueReputation, 0.5, 1.5);
  return ticketIncome(e, opponentReputation) * homeMatches + (tvIncomePerWeek(e) + sponsoringPerWeek(e) + merchandisingPerWeek(e)) * cfg.weeksPerYear + prize;
}

export function financeStatus(balance: number, debt: number, yearlyOutflow: number): FinanceStatus {
  const cover = (balance - debt) / Math.max(1, yearlyOutflow);
  const t = cfg.status;
  return cover > t.veryStable ? 'veryStable' : cover > t.stable ? 'stable' : cover > t.strained ? 'strained' : 'critical';
}

export interface Budgets { readonly wageBudget: number; readonly transferBudget: number }

/** Neue Budgets zu Saisonbeginn. Das Transferbudget ist nicht das Konto: Rücklage und Schulden bleiben unberührt. */
export function budgets(strategy: ClubStrategy, status: FinanceStatus, expectedYearlyRevenue: number, balance: number, debt: number, yearlyOutflow: number): Budgets {
  const free = Math.max(0, balance - debt * 0.5 - yearlyOutflow * cfg.reserveShare);
  return {
    wageBudget: roundMoney((expectedYearlyRevenue * cfg.wageShare[strategy]) / cfg.weeksPerYear),
    transferBudget: roundMoney(free * cfg.transferShare[strategy] * cfg.transferBudgetByStatus[status]),
  };
}
