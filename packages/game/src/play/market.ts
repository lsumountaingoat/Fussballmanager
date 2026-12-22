import { financeConfig, negotiationConfig, SCOUTING_REGIONS, scoutingConfig, transferConfig, type Position } from '@fm/config';
import { contractAppeal, marketValue, type ContractTerms, type ScoutingReportRow } from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import type { SimulationContext } from '../simulation/context.ts';
import { financeOf, wagesPerWeek, weeklyFlows } from '../simulation/finance.ts';
import { assignmentCost, criteriaOf, scoutsOf } from '../simulation/scouting.ts';
import {
  demandFor, minimumPrice, nextWindow, offerNote, offerTerms, openOffers, playerContext, preContractOpen, standardTerms, whyNot, windowOpen,
} from '../simulation/transfers.ts';
import { clubTag, playerName, type ClubTag } from './matchday.ts';

// ─────────── Spielersuche ───────────

export interface MarketFilter {
  readonly name?: string;
  readonly position?: string;
  readonly minAge?: number;
  readonly maxAge?: number;
  readonly minOverall?: number;
  readonly maxOverall?: number;
  readonly maxValue?: number;
  readonly country?: string;
  readonly league?: string;
  readonly contract?: 'any' | 'free' | 'expiring' | 'club';
  /** Nur die neuen 18-Jährigen ohne Verein dieser Saison (E-18). */
  readonly newYouth?: boolean;
  readonly shortlistOnly?: boolean;
  readonly scoutedOnly?: boolean;
  readonly sort?: 'overall' | 'value' | 'age' | 'name' | 'tag';
  readonly offset?: number;
  readonly limit?: number;
}

export interface MarketRow {
  readonly playerId: number;
  readonly name: string;
  readonly age: number;
  readonly position: Position;
  readonly nationCode: string;
  readonly club: ClubTag | null;
  /** Genau nur für Spieler in den Ligen und Vereinslose. Für Auslandstalente nur die Spanne des Scouts. */
  readonly overall: number | null;
  readonly overallRange: readonly [number, number] | null;
  readonly potentialRange: readonly [number, number] | null;
  readonly talentTag: string | null;
  readonly marketValue: number | null;
  readonly contractUntil: string | null;
  readonly availability: 'free' | 'preContract' | 'contract' | 'abroad';
  readonly newYouth: boolean;
  readonly priority: number | null;
  readonly scouted: boolean;
}

export const TAG_LABEL: Record<string, string> = { talent: 'Talent', interesting: 'Interessant', great: 'Grosses Talent', super: 'Supertalent', exceptional: 'Aussergewöhnlich', generational: 'Generationstalent' };
const TAG_ORDER = scoutingConfig.tags.map((t) => t.key as string);

/** Marktwert für die Anzeige. Vereinslose haben keinen Vertrag, der den Wert drückt: Für sie gilt ein Vertrag über zwei Jahre. */
export function shownValue(sim: SimulationContext, playerId: number): number {
  const state = sim.store.state.get(playerId)!;
  if (sim.store.contractOf.has(playerId)) return state.marketValue;
  return marketValue(state.overall, ageOn(sim.store.player.get(playerId)!.dateOfBirth, sim.date), 24);
}

const reportOf = (sim: SimulationContext, playerId: number): ScoutingReportRow | undefined => sim.store.world.scouting_report.find((r) => r.clubId === sim.userClubId && r.playerId === playerId);

function rowOf(sim: SimulationContext, managerId: number, playerId: number, youth: ReadonlySet<number>): MarketRow | null {
  const { store } = sim;
  const p = store.player.get(playerId);
  const s = store.state.get(playerId);
  if (!p || !s) return null;
  const contract = store.contractOf.get(playerId);
  const report = reportOf(sim, playerId);
  const abroad = !contract && p.careerStatus === 'abroad';
  if (abroad && !report) return null;
  if (!contract && p.careerStatus !== 'free_agent' && !abroad) return null;
  const nation = store.world.country.find((c) => c.countryId === p.nationalityId)!;
  const mark = store.world.shortlist_entry.find((e) => e.managerId === managerId && e.playerId === playerId);
  return {
    playerId, name: playerName(sim, playerId), age: ageOn(p.dateOfBirth, sim.date), position: p.primaryPosition, nationCode: nation.code, club: contract ? clubTag(sim, contract.clubId) : null,
    overall: abroad ? null : s.overall, overallRange: report ? [report.overallLow, report.overallHigh] : null,
    potentialRange: report && report.potentialLow !== null && report.potentialHigh !== null ? [report.potentialLow, report.potentialHigh] : null,
    talentTag: report?.talentTag ?? null, marketValue: abroad ? null : shownValue(sim, playerId), contractUntil: contract?.endDate ?? null,
    availability: abroad ? 'abroad' : !contract ? 'free' : preContractOpen(sim, playerId) ? 'preContract' : 'contract',
    newYouth: youth.has(playerId), priority: mark?.priority ?? null, scouted: report !== undefined,
  };
}

export function marketSearch(sim: SimulationContext, managerId: number, filter: MarketFilter): { readonly rows: readonly MarketRow[]; readonly total: number } {
  const { store } = sim;
  const youth = new Set(store.world.market_youth.filter((m) => m.seasonId === sim.seasonId).map((m) => m.playerId));
  const leagueCountry = filter.league ? store.world.league.find((l) => l.key === filter.league) : undefined;
  const rows: MarketRow[] = [];
  const needle = filter.name?.trim().toLowerCase();
  for (const p of store.world.player) {
    if (store.contractOf.get(p.playerId)?.clubId === sim.userClubId) continue;
    if (filter.newYouth && !youth.has(p.playerId)) continue;
    if (p.careerStatus !== 'active' && p.careerStatus !== 'free_agent' && p.careerStatus !== 'abroad') continue;
    if (needle && !`${p.firstName} ${p.lastName}`.toLowerCase().includes(needle)) continue;
    if (filter.position && p.primaryPosition !== filter.position) continue;
    const row = rowOf(sim, managerId, p.playerId, youth);
    if (!row) continue;
    if (filter.minAge !== undefined && row.age < filter.minAge) continue;
    if (filter.maxAge !== undefined && row.age > filter.maxAge) continue;
    const level = row.overall ?? ((row.overallRange?.[0] ?? 0) + (row.overallRange?.[1] ?? 0)) / 2;
    if (filter.minOverall !== undefined && level < filter.minOverall) continue;
    if (filter.maxOverall !== undefined && level > filter.maxOverall) continue;
    if (filter.maxValue !== undefined && (row.marketValue === null || row.marketValue > filter.maxValue)) continue;
    if (filter.country && row.nationCode !== filter.country) continue;
    if (leagueCountry && (!row.club || store.club.get(row.club.clubId)!.countryId !== leagueCountry.countryId || sim.leagueOf(row.club.clubId)?.key !== leagueCountry.key)) continue;
    if (filter.contract === 'free' && row.availability !== 'free' && row.availability !== 'abroad') continue;
    if (filter.contract === 'expiring' && row.availability !== 'preContract' && row.availability !== 'free') continue;
    if (filter.contract === 'club' && !row.club) continue;
    if (filter.shortlistOnly && row.priority === null) continue;
    if (filter.scoutedOnly && !row.scouted) continue;
    rows.push(row);
  }
  const sorter: Record<NonNullable<MarketFilter['sort']>, (a: MarketRow, b: MarketRow) => number> = {
    overall: (a, b) => (b.overall ?? b.overallRange?.[1] ?? 0) - (a.overall ?? a.overallRange?.[1] ?? 0),
    value: (a, b) => (b.marketValue ?? 0) - (a.marketValue ?? 0),
    age: (a, b) => a.age - b.age,
    name: (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
    tag: (a, b) => TAG_ORDER.indexOf(b.talentTag ?? '') - TAG_ORDER.indexOf(a.talentTag ?? ''),
  };
  rows.sort((a, b) => sorter[filter.sort ?? 'overall'](a, b) || a.playerId - b.playerId);
  const offset = Math.max(0, filter.offset ?? 0);
  return { rows: rows.slice(offset, offset + Math.min(200, filter.limit ?? 50)), total: rows.length };
}

// ─────────── Transferseite eines Spielers ───────────

export interface TransferInfo {
  readonly playerId: number;
  readonly window: { readonly open: boolean; readonly next: string };
  readonly kind: 'permanent' | 'free' | 'pre_contract' | null;
  /** Warum kein Angebot möglich ist, sonst null. */
  readonly blocked: string | null;
  readonly weeklyDemand: number;
  readonly suggested: ContractTerms | null;
  readonly report: { readonly overall: readonly [number, number]; readonly potential: readonly [number, number] | null; readonly tag: string | null; readonly accuracy: number; readonly weeks: number; readonly updatedOn: string; readonly wage: readonly [number | null, number | null] } | null;
  readonly offerId: number | null;
  readonly releaseClause: number | null;
  readonly transferBudget: number;
  /** Manager-Skill Transfers Stufe 5: Spanne, in der der Verkäufer verkauft. Sonst null. */
  readonly askingRange: readonly [number, number] | null;
}

export function transferInfo(sim: SimulationContext, playerId: number): TransferInfo | null {
  const { store } = sim;
  const p = store.player.get(playerId);
  if (!p) return null;
  const contract = store.contractOf.get(playerId);
  const report = reportOf(sim, playerId);
  const own = contract?.clubId === sim.userClubId;
  let kind: TransferInfo['kind'] = null;
  let blocked: string | null = null;
  if (own) blocked = 'Der Spieler gehört schon zu deinem Verein.';
  else if (!contract) {
    kind = 'free';
    if (p.careerStatus === 'abroad' && !report) blocked = 'Dieser Spieler ist dir noch unbekannt. Schicke einen Scout.';
    else if (p.careerStatus !== 'free_agent' && p.careerStatus !== 'abroad') blocked = 'Dieser Spieler ist nicht verfügbar.';
  } else if (preContractOpen(sim, playerId) && !windowOpen(sim.date)) kind = 'pre_contract';
  else {
    kind = 'permanent';
    if (!windowOpen(sim.date)) blocked = preContractOpen(sim, playerId) ? null : `Das Transferfenster ist geschlossen. Das nächste öffnet am ${nextWindow(sim.date)}.`;
  }
  if (!blocked && kind !== null && sim.userClubId !== 0) blocked = whyNot(sim, sim.userClubId, playerId, 0, null, true);
  const offer = openOffers(sim).find((o) => o.playerId === playerId && o.buyingClubId === sim.userClubId);
  const finance = financeOf(sim, sim.userClubId);
  return {
    playerId, window: { open: windowOpen(sim.date), next: nextWindow(sim.date) }, kind, blocked, weeklyDemand: demandFor(sim, playerId, sim.userClubId),
    suggested: !own && sim.userClubId !== 0 ? standardTerms(sim, playerId, sim.userClubId) : null,
    report: report ? { overall: [report.overallLow, report.overallHigh], potential: report.potentialLow !== null && report.potentialHigh !== null ? [report.potentialLow, report.potentialHigh] : null, tag: report.talentTag, accuracy: report.accuracy, weeks: report.weeksObserved, updatedOn: report.updatedOn, wage: [report.wageLow, report.wageHigh] } : null,
    offerId: offer?.offerId ?? null, releaseClause: contract?.releaseClause ?? null, transferBudget: finance.transferBudget,
    askingRange: sim.effects.valueInsight > 0 && contract && !own && !store.loanOf.has(playerId) ? [Math.round(minimumPrice(sim, playerId) * 0.9), Math.round(minimumPrice(sim, playerId) * 1.1)] : null,
  };
}

// ─────────── Angebote ───────────

export type OfferNeeds = 'club' | 'terms' | 'confirm' | 'incoming' | null;

export interface OfferView {
  readonly offerId: number;
  readonly direction: 'out' | 'in';
  readonly player: { readonly playerId: number; readonly name: string; readonly position: Position; readonly age: number; readonly overall: number | null };
  readonly other: ClubTag | null;
  readonly type: string;
  readonly stage: string;
  readonly status: string;
  readonly fee: number;
  readonly rounds: number;
  readonly createdOn: string;
  readonly expiresOn: string;
  readonly note: string | null;
  readonly terms: ContractTerms | null;
  readonly counter: ContractTerms | null;
  readonly needs: OfferNeeds;
}

const parse = <T>(text: string | null): T | null => (text ? (JSON.parse(text) as T) : null);

export function offerViews(sim: SimulationContext): OfferView[] {
  const { store } = sim;
  return store.world.transfer_offer.filter((o) => o.buyingClubId === sim.userClubId || o.sellingClubId === sim.userClubId)
    .sort((a, b) => b.offerId - a.offerId).slice(0, 80).map((o): OfferView => {
      const mine = o.buyingClubId === sim.userClubId;
      const p = store.player.get(o.playerId)!;
      const meta = parse<{ counterTerms?: ContractTerms }>(o.bonusTerms);
      const open = o.status === 'pending' || o.status === 'negotiation' || o.status === 'accepted';
      let needs: OfferNeeds = null;
      if (open && mine && o.stage === 'club' && o.status === 'negotiation') needs = 'club';
      else if (open && mine && o.stage === 'player' && (o.status === 'accepted' || (o.status === 'negotiation' && !meta?.counterTerms))) needs = 'terms';
      else if (open && mine && o.stage === 'player' && o.status === 'negotiation' && meta?.counterTerms) needs = 'confirm';
      else if (open && !mine && o.stage === 'club' && ((o.status === 'pending' && o.rounds === 0) || o.status === 'negotiation')) needs = 'incoming';
      const otherId = mine ? o.sellingClubId : o.buyingClubId;
      const state = store.state.get(o.playerId);
      return {
        offerId: o.offerId, direction: mine ? 'out' : 'in', player: { playerId: o.playerId, name: playerName(sim, o.playerId), position: p.primaryPosition, age: ageOn(p.dateOfBirth, sim.date), overall: mine && !store.contractOf.has(o.playerId) && p.careerStatus === 'abroad' ? null : (state?.overall ?? null) },
        other: otherId !== null ? clubTag(sim, otherId) : null, type: o.type, stage: o.stage, status: o.status, fee: o.fee, rounds: o.rounds, createdOn: o.createdOn, expiresOn: o.expiresOn,
        note: offerNote(o), terms: offerTerms(o), counter: meta?.counterTerms ?? null, needs,
      };
    });
}

export interface TermsCheck {
  readonly appeal: number;
  /** Was der Spieler dazu sagen würde, in Worten. */
  readonly verdict: 'accepts' | 'wantsMore' | 'refuses';
  readonly wageBudgetLeft: number;
  readonly error: string | null;
}

/** Einschätzung für den Menschen, bevor er Bedingungen abschickt. Berührt nichts im Spiel. */
export function checkTerms(sim: SimulationContext, offerId: number, terms: ContractTerms): TermsCheck {
  const offer = sim.store.world.transfer_offer.find((o) => o.offerId === offerId);
  const finance = financeOf(sim, sim.userClubId);
  const left = finance.wageBudget - wagesPerWeek(sim, sim.userClubId);
  if (!offer) return { appeal: 0, verdict: 'refuses', wageBudgetLeft: left, error: 'Dieses Angebot gibt es nicht mehr.' };
  const appeal = contractAppeal(terms, playerContext(sim, offer.playerId, sim.userClubId));
  const verdict = appeal >= negotiationConfig.player.acceptAt ? 'accepts' : appeal >= negotiationConfig.player.rejectBelow ? 'wantsMore' : 'refuses';
  return { appeal: Math.round(appeal), verdict, wageBudgetLeft: left, error: null };
}

export const suggestPrice = (sim: SimulationContext, playerId: number): number => Math.max(1, Math.round(shownValue(sim, playerId) / 1000) * 1000);
/** Nur für Tests und die KI: der echte Mindestpreis. Die Oberfläche sieht ihn nie. */
export const _hiddenMinimum = minimumPrice;

// ─────────── Finanzen ───────────

export interface FinanceView {
  readonly balance: number;
  readonly debt: number;
  readonly creditLimit: number;
  /** Prognose (Manager-Skill Wirtschaft Stufe 4): Kontostand in 13 Wochen bei gleichbleibenden Wochenposten, sonst null. */
  readonly forecast: number | null;
  readonly status: string;
  readonly transferBudget: number;
  readonly wageBudget: number;
  readonly wagesPerWeek: number;
  readonly months: readonly { readonly month: string; readonly income: number; readonly expenses: number; readonly balanceAfter: number }[];
  readonly byType: readonly { readonly type: string; readonly amount: number }[];
  readonly lastSeasonByType: readonly { readonly type: string; readonly amount: number }[];
  readonly transferBalance: { readonly spent: number; readonly earned: number };
  readonly ticketing: { readonly homeMatches: number; readonly income: number; readonly perMatch: number };
  readonly sponsoring: number;
  readonly recent: readonly { readonly date: string; readonly type: string; readonly amount: number }[];
}

export function financeView(sim: SimulationContext): FinanceView {
  const f = financeOf(sim, sim.userClubId);
  const entries = sim.store.world.finance_entry.filter((e) => e.clubId === sim.userClubId);
  const monthly = new Map<string, { income: number; expenses: number }>();
  for (const e of entries) {
    const key = e.entryDate.slice(0, 7);
    const m = monthly.get(key) ?? { income: 0, expenses: 0 };
    if (e.amount >= 0) m.income += e.amount; else m.expenses -= e.amount;
    monthly.set(key, m);
  }
  const keys = [...monthly.keys()].sort();
  let balance = f.balance;
  const net = keys.map((k) => monthly.get(k)!.income - monthly.get(k)!.expenses);
  // Kontostand am Ende des Monats, rückwärts aus dem heutigen Stand.
  const after: number[] = new Array(keys.length);
  for (let i = keys.length - 1; i >= 0; i--) { after[i] = balance; balance -= net[i]!; }
  const months = keys.map((month, i) => ({ month, income: monthly.get(month)!.income, expenses: monthly.get(month)!.expenses, balanceAfter: after[i]! })).slice(-24);
  const total = (season: number) => {
    const sums = new Map<string, number>();
    for (const e of entries) if (e.seasonId === season) sums.set(e.type, (sums.get(e.type) ?? 0) + e.amount);
    return [...sums].map(([type, amount]) => ({ type, amount })).sort((a, b) => b.amount - a.amount || (a.type < b.type ? -1 : 1));
  };
  const thisSeason = total(sim.seasonId);
  const sumOf = (list: readonly { type: string; amount: number }[], type: string) => list.find((x) => x.type === type)?.amount ?? 0;
  const tickets = entries.filter((e) => e.seasonId === sim.seasonId && e.type === 'tickets');
  const incomeTickets = tickets.reduce((s, e) => s + e.amount, 0);
  const fees = entries.filter((e) => e.seasonId === sim.seasonId && e.type === 'transfers');
  return {
    balance: f.balance, debt: f.debt, creditLimit: f.creditLimit, forecast: sim.effects.financeForecast > 0 ? f.balance + weeklyFlows(sim, sim.userClubId, false).reduce((sum, [, amount]) => sum + amount, 0) * financeConfig.forecastWeeks : null, status: f.status, transferBudget: f.transferBudget, wageBudget: f.wageBudget, wagesPerWeek: wagesPerWeek(sim, sim.userClubId),
    months, byType: thisSeason, lastSeasonByType: total(sim.seasonId - 1),
    transferBalance: { spent: -fees.filter((e) => e.amount < 0).reduce((s, e) => s + e.amount, 0), earned: fees.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0) },
    ticketing: { homeMatches: tickets.length, income: incomeTickets, perMatch: tickets.length === 0 ? 0 : Math.round(incomeTickets / tickets.length) },
    sponsoring: sumOf(thisSeason, 'sponsoring'),
    recent: [...entries].sort((a, b) => (a.entryDate < b.entryDate ? 1 : a.entryDate > b.entryDate ? -1 : b.entryId - a.entryId)).slice(0, 30).map((e) => ({ date: e.entryDate, type: e.type, amount: e.amount })),
  };
}

// ─────────── Scouting ───────────

export interface ScoutingView {
  readonly scouts: readonly { readonly staffId: number; readonly name: string; readonly role: string; readonly talent: number; readonly ability: number; readonly experience: number; readonly regions: readonly { readonly key: string; readonly name: string; readonly knowledge: number }[]; readonly busyUntil: string | null; readonly task: string | null }[];
  readonly regions: readonly { readonly key: string; readonly name: string; readonly costPerWeek: number }[];
  readonly durations: readonly { readonly weeks: number; readonly label: string; readonly searchCost: number }[];
  readonly assignments: readonly { readonly assignmentId: number; readonly scout: string; readonly region: string; readonly target: string | null; readonly status: string; readonly endDate: string; readonly cost: number }[];
  readonly reports: readonly MarketRow[];
  readonly shortlist: readonly MarketRow[];
  readonly scoutingLevel: number;
}

const DURATION_LABEL: Record<number, string> = { 1: 'Erste Einschätzung', 2: 'Grundlegende Bewertung', 4: 'Gute Bewertung', 8: 'Sehr genaue Bewertung' };

export function scoutingView(sim: SimulationContext, managerId: number): ScoutingView {
  const { store } = sim;
  const regionName = (key: string) => SCOUTING_REGIONS.find((r) => r.key === key)?.name ?? key;
  const active = store.world.scouting_assignment.filter((a) => a.clubId === sim.userClubId && a.status === 'active');
  const scouts = scoutsOf(sim, sim.userClubId).map((s) => {
    const profile = store.world.scout_profile.find((x) => x.staffId === s.staffId)!;
    const knowledge = JSON.parse(profile.regionKnowledge) as Record<string, number>;
    const job = active.find((a) => a.staffId === s.staffId);
    return {
      staffId: s.staffId, name: `${s.firstName} ${s.lastName}`, role: s.role, talent: profile.talentJudgement, ability: profile.abilityJudgement, experience: profile.experience,
      regions: SCOUTING_REGIONS.map((r) => ({ key: r.key, name: r.name, knowledge: Math.round(knowledge[r.key] ?? 0) })),
      busyUntil: job?.endDate ?? null, task: job ? (job.targetPlayerId !== null ? `Beobachtet ${playerName(sim, job.targetPlayerId)}` : `Sucht in ${regionName(criteriaOf(job).region ?? '')}`) : null,
    };
  });
  const youth = new Set(store.world.market_youth.filter((m) => m.seasonId === sim.seasonId).map((m) => m.playerId));
  const reports = store.world.scouting_report.filter((r) => r.clubId === sim.userClubId).sort((a, b) => (a.updatedOn < b.updatedOn ? 1 : -1))
    .map((r) => rowOf(sim, managerId, r.playerId, youth)).filter((r): r is MarketRow => r !== null);
  const shortlist = store.world.shortlist_entry.filter((e) => e.managerId === managerId).sort((a, b) => a.priority - b.priority || a.playerId - b.playerId)
    .map((e) => rowOf(sim, managerId, e.playerId, youth)).filter((r): r is MarketRow => r !== null);
  const staff = new Map(store.world.staff.map((s) => [s.staffId, `${s.firstName} ${s.lastName}`]));
  return {
    scouts, regions: SCOUTING_REGIONS.map((r) => ({ key: r.key, name: r.name, costPerWeek: assignmentCost(r.key, 1, true) })),
    durations: scoutingConfig.durations.map((d) => ({ weeks: d.weeks, label: DURATION_LABEL[d.weeks] ?? `${d.weeks} Wochen`, searchCost: assignmentCost('west_europe', d.weeks, true) })),
    assignments: store.world.scouting_assignment.filter((a) => a.clubId === sim.userClubId).sort((a, b) => b.assignmentId - a.assignmentId).slice(0, 20)
      .map((a) => ({ assignmentId: a.assignmentId, scout: staff.get(a.staffId) ?? '', region: regionName(criteriaOf(a).region ?? ''), target: a.targetPlayerId !== null ? playerName(sim, a.targetPlayerId) : null, status: a.status, endDate: a.endDate, cost: a.cost })),
    reports, shortlist, scoutingLevel: sim.store.facilities.get(sim.userClubId)?.['scoutingNetwork'] ?? 0,
  };
}

export const WINDOWS = transferConfig.windows;
