import { loanedOutWages } from './loans.ts';
import { financeConfig as cfg, gameBalanceConfig, rivalryConfig } from '@fm/config';
import {
  attendanceOf, budgets, internationalPrize, cupPrize, economyOfRows, expectedRevenue, financeStatus, gateIncome, homeMatchesOf, merchandisingPerWeek, prizeMoney, roundMoney, sponsoringPerWeek, ticketIncome, tvIncomePerWeek, weeklyUpkeep, yearlyOutflow,
  type ClubEconomy, type FinanceRow, type FinanceStatus, type MatchRow, type PlayerLine,
} from '@fm/engine';
import { addDays, weekday, type SimulationContext } from './context.ts';
import { postMessage } from './messages.ts';
import type { ClubRun } from './international.ts';
import { derbyIntensity } from './rivalries.ts';

/** Ein Posten: positiv = Einnahme, negativ = Ausgabe. */
export type Flow = readonly [type: string, amount: number];

export function economyOf(sim: SimulationContext, clubId: number): ClubEconomy {
  let economy = sim.economies.get(clubId);
  if (!economy) {
    const stadium = sim.store.world.stadium.find((s) => s.clubId === clubId)!;
    economy = economyOfRows(sim.store.club.get(clubId)!, stadium, sim.countryOf(clubId), sim.leagueOf(clubId)?.tier ?? null);
    sim.economies.set(clubId, economy);
  }
  return economy;
}

export const financeOf = (sim: SimulationContext, clubId: number): FinanceRow => sim.finances.get(clubId)!;

export function wagesPerWeek(sim: SimulationContext, clubId: number): number {
  return (sim.store.squad.get(clubId) ?? []).reduce((sum, c) => sum + c.weeklySalary, 0) + loanedOutWages(sim, clubId);
}

export function staffPerWeek(sim: SimulationContext, clubId: number): number {
  let sum = 0;
  for (const s of sim.store.world.staff) if (s.clubId === clubId) sum += s.weeklySalary;
  return sum;
}

const upkeepOf = (sim: SimulationContext, clubId: number) => weeklyUpkeep(economyOf(sim, clubId), sim.store.facilities.get(clubId) ?? {});

/** Ausgaben eines Jahres ohne Transfers, die Messlatte für den Finanzstatus. */
export function outflowOf(sim: SimulationContext, clubId: number): number {
  return yearlyOutflow(wagesPerWeek(sim, clubId), staffPerWeek(sim, clubId), upkeepOf(sim, clubId));
}

/** Alle regelmässigen Posten einer Woche. Ticketeinnahmen kommen spielweise, ausser bei Reservevereinen. */
export function weeklyFlows(sim: SimulationContext, clubId: number, withBonus: boolean): Flow[] {
  const e = economyOf(sim, clubId);
  const wages = wagesPerWeek(sim, clubId);
  const up = upkeepOf(sim, clubId);
  const reserve = sim.leagueOf(clubId) === null;
  const flows: Flow[] = [
    ['tv', tvIncomePerWeek(e)], ['sponsoring', Math.round(sponsoringPerWeek(e) * (clubId === sim.userClubId ? 1 + sim.effects.sponsorBoost : 1))], ['merchandising', merchandisingPerWeek(e)],
    ['playerWages', -wages], ['staffWages', -staffPerWeek(sim, clubId)],
    ['stadium', -up.stadium], ['scouting', -up.scouting], ['training', -up.training], ['youthAcademy', -up.youthAcademy], ['facilities', -up.facilities],
  ];
  if (withBonus) flows.push(['bonuses', -Math.round(wages * cfg.aiBonusShare)]);
  if (reserve) {
    flows.push(['tickets', Math.round((ticketIncome(e, e.leagueReputation) * cfg.reserveHomeMatches) / cfg.weeksPerYear)]);
    flows.push(['prizeMoney', Math.round(prizeMoney(e, 1.5, 2) / cfg.weeksPerYear)]);
  }
  return flows;
}

/** Bucht Posten, passt Konto und Status an und rettet zahlungsunfähige Vereine. `record`: Buchungen einzeln festhalten. */
export function post(sim: SimulationContext, clubId: number, date: string, flows: readonly Flow[], key: string, record: boolean): void {
  const { store } = sim;
  const finance = financeOf(sim, clubId);
  let total = 0;
  for (const [type, amount] of flows) {
    if (amount === 0) continue;
    total += amount;
    if (record) store.insert('finance_entry', { entryId: store.nextId('finance_entry'), clubId, seasonId: seasonOfDate(date), entryDate: date, type, amount, sourceKey: `${key}:${clubId}:${type}` });
  }
  finance.balance += total;
  if (finance.balance < -finance.creditLimit) rescue(sim, clubId, date, key);
  else if (finance.status !== 'insolvent') finance.status = financeStatus(finance.balance, finance.debt, outflowOf(sim, clubId));
  store.touch('club_finance', finance);
}

const seasonOfDate = (date: string): number => (date.slice(5) >= '07-01' ? Number(date.slice(0, 4)) : Number(date.slice(0, 4)) - 1);

/** Ein Investor deckt die Lücke und schreibt sie als Schulden an. Bis zum Saisonwechsel gilt das Transferverbot des Status `insolvent`. */
function rescue(sim: SimulationContext, clubId: number, date: string, key: string): void {
  const { store } = sim;
  const finance = financeOf(sim, clubId);
  const target = roundMoney(outflowOf(sim, clubId) * cfg.rescue.balanceShareOfOutflow);
  const injection = target - finance.balance;
  finance.debt += injection;
  finance.balance = target;
  finance.status = 'insolvent';
  finance.transferBudget = 0;
  const club = store.club.get(clubId)!;
  club.reputation = Math.max(1, club.reputation - cfg.rescue.reputationPenalty);
  store.touch('club', club);
  sim.economies.delete(clubId);
  store.insert('finance_entry', { entryId: store.nextId('finance_entry'), clubId, seasonId: seasonOfDate(date), entryDate: date, type: 'investor', amount: injection, sourceKey: `${key}:${clubId}:investor` });
  if (clubId === sim.userClubId) postMessage(sim, { category: 'board', sender: 'Vorstand', subject: 'Zahlungsunfähig: Investor springt ein', body: `Das Konto war überzogen. Ein Investor hat ${injection.toLocaleString('de-CH')} CHF eingeschossen und als Schulden angeschrieben. Bis zum Saisonwechsel darf der Verein keine Ablösen zahlen.`, importance: 3 });
}

/** Zuschauer eines Spiels, aus dem Heimverein und dem Ruf des Gegners. */
export function matchAttendance(sim: SimulationContext, match: MatchRow): number {
  const economy = economyOf(sim, match.homeClubId);
  const derby = derbyIntensity(sim, match.homeClubId, match.awayClubId);
  const plain = attendanceOf(economy, sim.store.club.get(match.awayClubId)!.reputation);
  const base = derby > 0 ? Math.min(economy.capacity, Math.round(plain * (1 + rivalryConfig.attendanceBonus * derby / 100))) : plain;
  return match.homeClubId === sim.userClubId ? Math.round(base * (1 + sim.effects.fanBoost)) : base;
}

const gate = (sim: SimulationContext, match: MatchRow): number => (match.neutralVenue === 1 ? 0 : gateIncome(economyOf(sim, match.homeClubId), match.attendance ?? 0));

/** Nach den Spielen eines Tages: Eintritt und Prämien des Menschen. Die KI-Vereine rechnen monatlich ab. */
export function matchDayFinance(sim: SimulationContext, matches: readonly MatchRow[]): void {
  const user = sim.userClubId;
  if (user === 0) return;
  for (const match of matches) {
    if (match.homeClubId === user && match.neutralVenue === 0) post(sim, user, sim.date, [['tickets', gate(sim, match)]], `t${match.matchId}`, true);
  }
}

/** Prämien des Menschen für Einsätze und Tore, gebucht mit dem Spiel. */
export function userBonuses(sim: SimulationContext, match: MatchRow, lines: readonly PlayerLine[]): void {
  const user = sim.userClubId;
  let total = 0;
  for (const line of lines) {
    if (line.clubId !== user || line.minutes <= 0) continue;
    const contract = sim.store.contractOf.get(line.playerId);
    if (contract) total += contract.appearanceBonus + contract.goalBonus * line.goals;
  }
  if (total > 0) post(sim, user, sim.date, [['bonuses', -total]], `b${match.matchId}`, true);
}

/** Einmal pro Tag nach den Spielen: wöchentliche Abrechnung des Menschen, am Monatsersten die der KI-Vereine. */
export function dailyFinance(sim: SimulationContext): void {
  const user = sim.userClubId;
  if (user !== 0 && weekday(sim.date) === 1) post(sim, user, sim.date, weeklyFlows(sim, user, false), `w${sim.date}`, true);
  if (sim.date.endsWith('-01') && sim.date.slice(5) !== '07-01') {
    const last = addDays(sim.date, -1);
    bookMonth(sim, last.slice(0, 7), last);
  }
}

const START = `${gameBalanceConfig.startingYear}-07`;

/** Monatsabrechnung der KI-Vereine für den Monat `month` (JJJJ-MM): Posten pro Woche mal Tage, dazu die Eintritte der Heimspiele. */
export function bookMonth(sim: SimulationContext, month: string, entryDate: string): void {
  if (month < START) return;
  const days = Number(entryDate.slice(8));
  const gates = new Map<number, number>();
  for (let d = 1; d <= days; d++) {
    for (const match of sim.matchesByDate.get(`${month}-${String(d).padStart(2, '0')}`) ?? []) {
      if (match.status === 'played') gates.set(match.homeClubId, (gates.get(match.homeClubId) ?? 0) + gate(sim, match));
    }
  }
  for (const clubId of [...sim.store.club.keys()].sort((a, b) => a - b)) {
    if (clubId === sim.userClubId) continue;
    const flows: Flow[] = weeklyFlows(sim, clubId, true).map(([type, amount]) => [type, Math.round((amount * days) / 7)] as const);
    const tickets = gates.get(clubId);
    if (tickets) {
      const at = flows.findIndex(([type]) => type === 'tickets');
      if (at >= 0) flows[at] = ['tickets', flows[at]![1] + tickets]; else flows.push(['tickets', tickets]);
    }
    post(sim, clubId, entryDate, flows, `m${month}`, true);
  }
}

/** Saisonende: der Juni, dann Preisgelder für den Schlussrang und die erreichte Pokalrunde. `places`: Schlussrang und Ligagrösse je Verein. */
export function closeSeasonFinance(sim: SimulationContext, places: ReadonlyMap<number, { readonly place: number; readonly clubs: number }>, runs: readonly ClubRun[] = []): void {
  const { store } = sim;
  bookMonth(sim, sim.date.slice(0, 7), sim.date);
  const cupRound = new Map<number, number>();
  const cups = new Set(store.world.competition_season.filter((s) => s.seasonId === sim.seasonId && store.world.competition.find((c) => c.competitionId === s.competitionId)?.key.endsWith('-cup')).map((s) => s.competitionSeasonId));
  for (const s of store.world.stage_club) {
    const stage = sim.stages.get(s.stageId);
    if (stage && cups.has(stage.competitionSeasonId)) cupRound.set(s.clubId, Math.max(cupRound.get(s.clubId) ?? 0, stage.stageOrder));
  }
  for (const clubId of [...store.club.keys()].sort((a, b) => a - b)) {
    const e = economyOf(sim, clubId);
    const place = places.get(clubId);
    const flows: Flow[] = [];
    if (place) flows.push(['prizeMoney', prizeMoney(e, place.place, place.clubs)]);
    const round = cupRound.get(clubId);
    if (round) flows.push(['prizeMoney', cupPrize(e, round)]);
    const international = runs.filter((r) => r.clubId === clubId).reduce((sum, r) => sum + internationalPrize(e, r), 0);
    if (international > 0) post(sim, clubId, sim.date, [['international', international]], `i${sim.seasonId}`, true);
    if (flows.length === 0) continue;
    const total = flows.reduce((sum, [, amount]) => sum + amount, 0);
    post(sim, clubId, sim.date, [['prizeMoney', total]], `p${sim.seasonId}`, true);
  }
}

/** Saisonbeginn: Schulden tilgen, Kreditrahmen, Status und Budgets neu festlegen. Wirkt auf alles, was danach in dieser Saison passiert. */
export function openSeasonFinance(sim: SimulationContext): void {
  const { store } = sim;
  sim.economies.clear();
  for (const club of [...store.club.values()].sort((a, b) => a.clubId - b.clubId)) {
    const { clubId } = club;
    const finance = financeOf(sim, clubId);
    const outflow = outflowOf(sim, clubId);
    const reserve = outflow * cfg.reserveShare;
    const repay = Math.min(finance.debt, Math.max(0, Math.round((finance.balance - reserve) * cfg.debtRepayShare)));
    if (repay > 0) {
      finance.balance -= repay;
      finance.debt -= repay;
      store.insert('finance_entry', { entryId: store.nextId('finance_entry'), clubId, seasonId: sim.seasonId, entryDate: sim.date, type: 'debtRepayment', amount: -repay, sourceKey: `r${sim.seasonId}:${clubId}:debt` });
    }
    const payout = Math.round(Math.max(0, finance.balance - outflow * cfg.surplus.capShare) * cfg.surplus.share);
    if (payout > 0) {
      finance.balance -= payout;
      store.insert('finance_entry', { entryId: store.nextId('finance_entry'), clubId, seasonId: sim.seasonId, entryDate: sim.date, type: 'ownerPayout', amount: -payout, sourceKey: `o${sim.seasonId}:${clubId}:payout` });
    }
    const e = economyOf(sim, clubId);
    const league = sim.leagueOf(clubId);
    const revenue = expectedRevenue(e, homeMatchesOf(league), e.leagueReputation);
    finance.creditLimit = Math.max(roundMoney(outflow * cfg.creditLimitShare * (clubId === sim.userClubId ? 1 + sim.effects.crisisCredit : 1)), finance.balance < 0 ? -finance.balance : 0);
    finance.status = financeStatus(finance.balance, finance.debt, outflow);
    const strategy = store.world.club_ai_profile.find((p) => p.clubId === clubId)!.strategy as keyof typeof cfg.wageShare;
    const next = budgets(strategy, finance.status as FinanceStatus, revenue, finance.balance, finance.debt, outflow);
    finance.wageBudget = Math.max(next.wageBudget, finance.status === 'critical' ? 0 : roundMoney(wagesPerWeek(sim, clubId)));
    finance.transferBudget = clubId === sim.userClubId ? roundMoney(next.transferBudget * (1 + sim.effects.budgetHeadroom)) : next.transferBudget;
    store.touch('club_finance', finance);
  }
}
