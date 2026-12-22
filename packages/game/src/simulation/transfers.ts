import { goalAppeal } from './goals.ts';
import { ABILITIES, aiMarketConfig, chemistryConfig, COUNTRY_START, playerConfig, negotiationConfig as cfg, squadPlanningConfig, transferConfig, type SquadGroup } from '@fm/config';
import {
  canSellFrom, chooseTarget, clubAnswer, contractAppeal, contractEnd, contractYears, GROUPS, marketValue, playerAnswer, roundMoney, sellerMinimum, squadGroupOf, typicalWage, validateTerms, wageDemand,
  type BuyerClub, type ContractTerms, type MarketTarget, type PlayerContext, type SellerContext, type TransferOfferRow,
} from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import { addDays, monthsBetween, weekday, type SimulationContext } from './context.ts';
import { financeOf, post, wagesPerWeek } from './finance.ts';
import { abilityActive } from './manager.ts';
import { postMessage } from './messages.ts';
import { levelOf, refreshRoles } from './squads.ts';

export class TransferError extends Error {}

// ─────────── Fenster und Grundwerte ───────────

export function windowOpen(date: string): boolean {
  const day = date.slice(5);
  return transferConfig.windows.some((w) => day >= w.from && day <= w.to);
}

/** Wann das nächste Fenster beginnt, als Text für Fehlermeldungen. */
export function nextWindow(date: string): string {
  const day = date.slice(5);
  const upcoming = [...transferConfig.windows].sort((a, b) => (a.from < b.from ? -1 : 1)).find((w) => w.from > day);
  const first = [...transferConfig.windows].sort((a, b) => (a.from < b.from ? -1 : 1))[0]!;
  const year = Number(date.slice(0, 4)) + (upcoming ? 0 : 1);
  return `${year}-${(upcoming ?? first).from}`;
}

export const wageFactorOf = (sim: SimulationContext, clubId: number): number => {
  const country = COUNTRY_START[sim.countryOf(clubId)];
  const league = sim.leagueOf(clubId);
  return (league ? country.leagues[league.tier - 1]! : country.reserve).wageFactor;
};

/** Gehaltsvorstellung dieses Spielers bei diesem Verein. Der persönliche Faktor bleibt über die Zeit gleich. */
export function demandFor(sim: SimulationContext, playerId: number, clubId: number): number {
  const player = sim.store.player.get(playerId)!;
  const unit = sim.rng('wage-demand', playerId).next();
  const demand = wageDemand(typicalWage(sim.store.state.get(playerId)!.overall, ageOn(player.dateOfBirth, sim.date), wageFactorOf(sim, clubId)), unit);
  return clubId === sim.userClubId ? roundMoney(demand * (1 - sim.effects.wageDiscount)) : demand;
}

/** Ablösefreier Vorvertrag möglich: in den letzten Monaten, im ersten Halbjahr, ohne schon vergebenen Vorvertrag. */
export function preContractOpen(sim: SimulationContext, playerId: number): boolean {
  const contract = sim.store.contractOf.get(playerId);
  if (!contract || sim.date.slice(5) >= '07-01' || sim.store.loanOf.has(playerId)) return false;
  return monthsBetween(sim.date, contract.endDate) <= cfg.preContractMonths && !sim.store.world.contract.some((c) => c.playerId === playerId && c.status === 'pre_contract');
}

export const groupOf = (sim: SimulationContext, playerId: number): SquadGroup => squadGroupOf(sim.store.player.get(playerId)!.primaryPosition);

export function groupCounts(sim: SimulationContext, clubId: number): Record<SquadGroup, number> {
  const counts = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<SquadGroup, number>;
  for (const c of sim.store.squad.get(clubId)!) counts[groupOf(sim, c.playerId)] += 1;
  return counts;
}

function groupOveralls(sim: SimulationContext, clubId: number): Record<SquadGroup, number[]> {
  const lists = Object.fromEntries(GROUPS.map((g) => [g, [] as number[]])) as Record<SquadGroup, number[]>;
  for (const c of sim.store.squad.get(clubId)!) lists[groupOf(sim, c.playerId)].push(sim.store.state.get(c.playerId)!.overall);
  for (const list of Object.values(lists)) list.sort((a, b) => b - a);
  return lists;
}

// ─────────── Preise und Bereitschaft ───────────

export function sellerContext(sim: SimulationContext, playerId: number): SellerContext {
  const contract = sim.store.contractOf.get(playerId)!;
  const state = sim.store.state.get(playerId)!;
  const group = groupOf(sim, playerId);
  const rank = sim.store.squad.get(contract.clubId)!.filter((c) => groupOf(sim, c.playerId) === group && sim.store.state.get(c.playerId)!.overall > state.overall).length;
  return { marketValue: state.marketValue, squadRole: contract.squadRole, rankInGroup: rank, financeStatus: financeOf(sim, contract.clubId).status, morale: state.morale };
}

/** Der Preis, ab dem der Verein verkauft. Der Mensch sieht ihn nie, nur die Antworten darauf. */
export const minimumPrice = (sim: SimulationContext, playerId: number): number => sellerMinimum(sellerContext(sim, playerId));

export function playerContext(sim: SimulationContext, playerId: number, buyerId: number): PlayerContext {
  const player = sim.store.player.get(playerId)!;
  const state = sim.store.state.get(playerId)!;
  const own = sim.store.contractOf.get(playerId);
  const group = groupOf(sim, playerId);
  const better = sim.store.squad.get(buyerId)!.filter((c) => c.playerId !== playerId && groupOf(sim, c.playerId) === group && sim.store.state.get(c.playerId)!.overall > state.overall).length;
  return { demand: demandFor(sim, playerId, buyerId), overall: state.overall, age: ageOn(player.dateOfBirth, sim.date), loyalty: player.loyalty, clubLevel: levelOf(sim, buyerId), wouldStart: better < squadPlanningConfig.starters[group], leavingClub: own !== undefined && own.clubId !== buyerId, bonus: (buyerId === sim.userClubId ? sim.effects.persuasion + (abilityActive(sim, 'transferPersuasion') ? ABILITIES.transferPersuasion.appealBonus : 0) : 0) + goalAppeal(sim, playerId, buyerId) };
}

/** Standardbedingungen, wie die KI sie anbietet und wie der Mensch sie vorgeschlagen bekommt. */
export function standardTerms(sim: SimulationContext, playerId: number, buyerId: number, years?: number): ContractTerms {
  const player = sim.store.player.get(playerId)!;
  const age = ageOn(player.dateOfBirth, sim.date);
  const salary = demandFor(sim, playerId, buyerId);
  const forward = ['striker', 'leftWing', 'rightWing'].includes(groupOf(sim, playerId));
  const rng = sim.rng('terms', sim.date, playerId, buyerId);
  return { weeklySalary: salary, years: years ?? contractYears(age, rng), signingBonus: 0, appearanceBonus: roundMoney(salary * 0.1), goalBonus: forward ? roundMoney(salary * 0.1) : 0, releaseClause: null };
}

// ─────────── Prüfungen ───────────

/** Was gegen einen Wechsel spricht, als Text. Null = möglich. */
export function whyNot(sim: SimulationContext, buyerId: number, playerId: number, fee: number, terms: ContractTerms | null, forUser: boolean): string | null {
  const { store } = sim;
  const contract = store.contractOf.get(playerId);
  const sellerId = contract?.clubId ?? null;
  if (store.loanOf.has(playerId)) return 'Der Spieler ist verliehen.';
  if (sellerId === buyerId) return 'Der Spieler gehört schon zum Verein.';
  if (sellerId !== null && fee > 0 && !windowOpen(sim.date)) return `Das Transferfenster ist geschlossen. Das nächste öffnet am ${nextWindow(sim.date)}.`;
  const finance = financeOf(sim, buyerId);
  if (fee > 0 && finance.status === 'insolvent') return 'Der Verein ist zahlungsunfähig und darf keine Ablösen zahlen.';
  if (fee > finance.transferBudget) return forUser ? `Das Transferbudget reicht nicht: frei sind ${finance.transferBudget.toLocaleString('de-CH')} CHF.` : 'Transferbudget reicht nicht.';
  if (terms) {
    const bonus = terms.signingBonus;
    if (fee + bonus > finance.balance + finance.creditLimit) return 'Der Verein kann das nicht bezahlen.';
    if (!forUser && terms.weeklySalary > (finance.wageBudget - wagesPerWeek(sim, buyerId)) * aiMarketConfig.wageRoomUse) return 'Das Lohnbudget reicht nicht.';
  }
  if (forUser) {
    const squad = store.squad.get(buyerId)!;
    const preContract = sellerId !== null && fee === 0;
    const seasonEnd = `${Number(sim.date.slice(0, 4)) + (sim.date.slice(5) >= '07-01' ? 1 : 0)}-06-30`;
    const pending = store.world.contract.filter((c) => c.clubId === buyerId && c.status === 'pre_contract').length;
    const away = store.world.loan.filter((l) => l.status === 'active' && l.parentClubId === buyerId).length; // Verliehene kommen am Saisonende zurück.
    const size = away + (preContract ? squad.filter((c) => c.endDate > seasonEnd).length + pending : squad.length + (sim.date.slice(5) < '07-01' ? pending : 0));
    if (size >= playerConfig.squad.max) return `Dein Kader ist voll (höchstens ${playerConfig.squad.max} Spieler). Gib zuerst einen Spieler ab.`;
  }
  if (sellerId !== null && (fee > 0 || !preContractOpen(sim, playerId))) {
    if (!canSellFrom(groupCounts(sim, sellerId), groupOf(sim, playerId)) && !forUser) return 'Der Verkäufer hat zu wenig Spieler auf dieser Position.';
    if (store.squad.get(sellerId)!.length <= playerConfig.squad.min && !forUser) return 'Der Verkäufer hat zu wenig Spieler im Kader.';
  }
  return null;
}

// ─────────── Vollzug ───────────

export interface DealInput { readonly playerId: number; readonly toClubId: number; readonly fee: number; readonly terms: ContractTerms; readonly kind: 'permanent' | 'free' | 'pre_contract'; readonly offerId?: number }

/** Der Wechsel selbst: Geld, Verträge, Lebenslauf, Moral. Prüft nichts, das tun die Aufrufer. */
export function completeTransfer(sim: SimulationContext, deal: DealInput): void {
  const { store } = sim;
  const { playerId, toClubId, fee, terms, kind } = deal;
  const player = store.player.get(playerId)!;
  const state = store.state.get(playerId)!;
  const old = store.contractOf.get(playerId) ?? null;
  const fromClubId = old?.clubId ?? null;
  const age = ageOn(player.dateOfBirth, sim.date);
  const start = kind === 'pre_contract' ? `${sim.date.slice(5) >= '07-01' ? Number(sim.date.slice(0, 4)) + 1 : Number(sim.date.slice(0, 4))}-07-01` : sim.date;
  const endDate = contractEnd(start, terms.years);

  const contract = {
    contractId: store.nextId('contract'), playerId, clubId: toClubId, startDate: start, endDate, weeklySalary: terms.weeklySalary, squadRole: 'rotation', releaseClause: terms.releaseClause,
    signingBonus: terms.signingBonus, appearanceBonus: terms.appearanceBonus, goalBonus: terms.goalBonus, promotionBonus: 0, status: kind === 'pre_contract' ? 'pre_contract' : 'active',
  };

  // Geld zuerst: Die Buchung kann einen Verein in die Rettung schicken, darf aber den Wechsel nicht verhindern.
  const key = `x${deal.offerId ?? `${sim.date}-${playerId}`}`;
  if (fee > 0 || terms.signingBonus > 0) {
    const out: [string, number][] = [];
    if (fee > 0) out.push(['transfers', -fee]);
    if (terms.signingBonus > 0) out.push(['bonuses', -Math.round(terms.signingBonus * (toClubId === sim.userClubId ? 1 - sim.effects.contractSavings : 1))]);
    post(sim, toClubId, sim.date, out, key, true);
    const buyer = financeOf(sim, toClubId);
    buyer.transferBudget = Math.max(0, buyer.transferBudget - fee);
    store.touch('club_finance', buyer);
  }
  if (fee > 0 && fromClubId !== null) {
    post(sim, fromClubId, sim.date, [['transfers', fee]], key, true);
    const seller = financeOf(sim, fromClubId);
    seller.transferBudget += roundMoney(fee * cfg.sellerReinvest);
    store.touch('club_finance', seller);
  }

  if (kind === 'pre_contract') {
    store.insert('contract', contract as never);
    inform(sim, toClubId, fromClubId, playerId, 'Vorvertrag', `${nameOf(sim, playerId)} wechselt am 1. Juli ablösefrei zu ${store.club.get(toClubId)!.name}.`);
    return;
  }

  if (old) {
    store.endContract(old, 'terminated');
    store.archiveWhere('contract', (c) => c === old);
    removeLineup(sim, playerId, fromClubId!);
  }
  store.addContract(contract as never);
  player.careerStatus = 'active';
  store.touch('player', player);
  state.integration = chemistryConfig.integrationStart;
  state.marketValue = marketValue(state.overall, age, monthsBetween(sim.date, endDate));
  store.touch('player_state', state);

  store.insert('transfer', { transferId: store.nextId('transfer'), playerId, fromClubId, toClubId, transferDate: sim.date, seasonId: sim.seasonId, type: kind === 'permanent' ? 'permanent' : 'free', fee, weeklySalary: terms.weeklySalary });
  store.insert('player_career_event', { careerEventId: store.nextId('player_career_event'), playerId, eventDate: sim.date, type: 'transfer', clubId: toClubId, competitionId: null, description: `Wechsel zu ${store.club.get(toClubId)!.name}${fee > 0 ? ` für ${fee.toLocaleString('de-CH')} CHF` : ' ablösefrei'}` });
  for (const clubId of [toClubId, fromClubId]) if (clubId !== null) refreshRoles(sim, clubId);
  wageStructure(sim, toClubId, playerId, terms.weeklySalary);
  sim.refreshRelationships();
  inform(sim, toClubId, fromClubId, playerId, 'Transfer abgeschlossen', `${nameOf(sim, playerId)} wechselt ${fromClubId === null ? 'ablösefrei' : `von ${store.club.get(fromClubId)!.name}`} zu ${store.club.get(toClubId)!.name}${fee > 0 ? ` (Ablöse ${fee.toLocaleString('de-CH')} CHF)` : ''}.`);
}

export const nameOf = (sim: SimulationContext, playerId: number): string => { const p = sim.store.player.get(playerId)!; return `${p.firstName} ${p.lastName}`; };

function inform(sim: SimulationContext, toClubId: number, fromClubId: number | null, playerId: number, subject: string, body: string): void {
  if (sim.userClubId !== 0 && (toClubId === sim.userClubId || fromClubId === sim.userClubId)) postMessage(sim, { category: 'transfers', sender: 'Transferabteilung', subject, body, importance: 2, playerId });
}

/** Ein deutlich schwächerer Neuzugang mit viel höherem Lohn verärgert die besseren Mitspieler (Bible 12.8). */
function wageStructure(sim: SimulationContext, clubId: number, playerId: number, salary: number): void {
  const { store } = sim;
  const w = cfg.wageStructure;
  const overall = store.state.get(playerId)!.overall;
  for (const c of store.squad.get(clubId)!) {
    if (c.playerId === playerId) continue;
    const state = store.state.get(c.playerId)!;
    if (state.overall >= overall + w.overallGap && salary > c.weeklySalary * w.salaryRatio) {
      state.morale = Math.max(0, state.morale - w.moralePenalty);
      store.touch('player_state', state);
    }
  }
}

/** Wer den Verein verlässt, steht auch nicht mehr in der eigenen Aufstellung. */
export function removeLineup(sim: SimulationContext, playerId: number, clubId: number): void {
  if (clubId !== sim.userClubId) return;
  sim.store.deleteWhere('lineup_slot', (s) => s.playerId === playerId);
}

// ─────────── Angebote ───────────

interface OfferMeta { note?: string; counterTerms?: ContractTerms }
const metaOf = (offer: TransferOfferRow): OfferMeta => (offer.bonusTerms ? (JSON.parse(offer.bonusTerms) as OfferMeta) : {});
const termsOf = (offer: TransferOfferRow): ContractTerms | null => (offer.contractTerms ? (JSON.parse(offer.contractTerms) as ContractTerms) : null);
export const offerNote = (offer: TransferOfferRow): string | null => metaOf(offer).note ?? null;
export const offerTerms = termsOf;

function close(sim: SimulationContext, offer: TransferOfferRow, status: TransferOfferRow['status'], note: string): void {
  offer.status = status;
  offer.bonusTerms = JSON.stringify({ ...metaOf(offer), note });
  sim.store.touch('transfer_offer', offer);
}

const OPEN = new Set(['pending', 'negotiation', 'accepted']);
export const openOffers = (sim: SimulationContext): TransferOfferRow[] => sim.store.world.transfer_offer.filter((o) => OPEN.has(o.status));

function notifyUser(sim: SimulationContext, offer: TransferOfferRow, subject: string, body: string): void {
  postMessage(sim, { category: 'transfers', sender: 'Transferabteilung', subject, body, importance: 2, playerId: offer.playerId });
}

/** Neues Angebot des Menschen für einen Spieler eines anderen Vereins oder einen Vereinslosen. */
export function makeOffer(sim: SimulationContext, buyingClubId: number, playerId: number, fee: number, kind: 'permanent' | 'free' | 'pre_contract'): TransferOfferRow {
  const { store } = sim;
  const player = store.player.get(playerId);
  if (!player) throw new TransferError('Diesen Spieler gibt es nicht.');
  if (store.world.transfer_offer.some((o) => o.playerId === playerId && o.buyingClubId === buyingClubId && OPEN.has(o.status))) throw new TransferError('Für diesen Spieler läuft schon ein Angebot.');
  const contract = store.contractOf.get(playerId);
  if (kind === 'free' && contract) throw new TransferError('Dieser Spieler hat einen Vertrag. Biete eine Ablöse.');
  if (kind === 'permanent' && !contract) throw new TransferError('Dieser Spieler ist vereinslos, dafür braucht es keine Ablöse.');
  if (kind === 'pre_contract') {
    if (!contract) throw new TransferError('Dieser Spieler ist vereinslos.');
    if (monthsBetween(sim.date, contract.endDate) > cfg.preContractMonths) throw new TransferError(`Ein Vorvertrag ist erst in den letzten ${cfg.preContractMonths} Monaten vor Vertragsende möglich.`);
    if (store.world.contract.some((c) => c.playerId === playerId && c.status === 'pre_contract')) throw new TransferError('Er hat schon einen Vorvertrag.');
  }
  if (player.careerStatus === 'abroad') {
    if (!store.world.scouting_report.some((r) => r.clubId === buyingClubId && r.playerId === playerId)) throw new TransferError('Dieser Spieler ist dir noch unbekannt. Schicke einen Scout.');
  } else if (player.careerStatus !== 'active' && player.careerStatus !== 'free_agent') throw new TransferError('Dieser Spieler ist nicht verfügbar.');
  if (kind === 'permanent' && !(fee > 0)) throw new TransferError('Die Ablöse muss über null liegen.');
  const problem = whyNot(sim, buyingClubId, playerId, kind === 'permanent' ? fee : 0, null, true);
  if (problem) throw new TransferError(problem);
  const offer: TransferOfferRow = {
    offerId: store.nextId('transfer_offer'), playerId, sellingClubId: contract?.clubId ?? null, buyingClubId, type: kind, stage: kind === 'permanent' ? 'club' : 'player', status: 'pending', fee: kind === 'permanent' ? fee : 0,
    bonusTerms: null, contractTerms: null, rounds: 0, createdOn: sim.date, expiresOn: addDays(sim.date, cfg.validityDays),
  };
  store.insert('transfer_offer', offer);
  return offer;
}

export function withdrawOffer(sim: SimulationContext, offerId: number): void {
  const offer = findOffer(sim, offerId);
  if (offer.buyingClubId !== sim.userClubId && offer.sellingClubId !== sim.userClubId) throw new TransferError('Das ist nicht dein Angebot.');
  close(sim, offer, 'cancelled', 'Zurückgezogen.');
}

/** Alle offenen Angebote eines Vereins enden, etwa wenn sein Trainer geht. */
export function closeOffersOf(sim: SimulationContext, clubId: number, note: string): void {
  for (const o of sim.store.world.transfer_offer) if (OPEN.has(o.status) && (o.buyingClubId === clubId || o.sellingClubId === clubId)) close(sim, o, 'cancelled', note);
}

function findOffer(sim: SimulationContext, offerId: number): TransferOfferRow {
  const offer = sim.store.world.transfer_offer.find((o) => o.offerId === offerId);
  if (!offer) throw new TransferError('Dieses Angebot gibt es nicht mehr.');
  if (!OPEN.has(offer.status)) throw new TransferError('Dieses Angebot ist schon abgeschlossen.');
  return offer;
}

/** Der Mensch erhöht die Ablöse oder nimmt das Gegenangebot an (`fee` gleich dem Gegenangebot). */
export function answerClub(sim: SimulationContext, offerId: number, fee: number): void {
  const offer = findOffer(sim, offerId);
  if (offer.stage !== 'club' || offer.status !== 'negotiation') throw new TransferError('Der Verein wartet nicht auf deine Antwort.');
  if (!(fee > 0)) throw new TransferError('Die Ablöse muss über null liegen.');
  const problem = whyNot(sim, offer.buyingClubId, offer.playerId, fee, null, true);
  if (problem) throw new TransferError(problem);
  if (fee === offer.fee) { offer.stage = 'player'; offer.status = 'accepted'; offer.bonusTerms = JSON.stringify({ note: 'Der Verein hat zugestimmt. Jetzt geht es um den Vertrag.' }); }
  else { offer.fee = fee; offer.status = 'pending'; }
  offer.expiresOn = addDays(sim.date, cfg.validityDays);
  sim.store.touch('transfer_offer', offer);
}

/** Bedingungen für den Spieler. Bei einer Nachforderung kann der Mensch sie mit denselben Werten bestätigen. */
export function submitTerms(sim: SimulationContext, offerId: number, terms: ContractTerms): void {
  const offer = findOffer(sim, offerId);
  if (offer.stage !== 'player') throw new TransferError('Zuerst muss der Verein zustimmen.');
  if (offer.buyingClubId !== sim.userClubId) throw new TransferError('Das ist nicht dein Angebot.');
  const error = validateTerms(terms);
  if (error) throw new TransferError(error);
  const problem = whyNot(sim, offer.buyingClubId, offer.playerId, offer.fee, terms, true);
  if (problem && !problem.startsWith('Das Transferfenster')) throw new TransferError(problem);
  offer.contractTerms = JSON.stringify(terms);
  offer.status = 'pending';
  offer.expiresOn = addDays(sim.date, cfg.validityDays);
  sim.store.touch('transfer_offer', offer);
}

/** Einschätzung für den Menschen: Wie attraktiv sind diese Bedingungen? Ab 100 sagt er zu. */
export function appealOf(sim: SimulationContext, offerOrPlayer: { playerId: number; clubId: number }, terms: ContractTerms): number {
  return contractAppealFor(sim, offerOrPlayer.playerId, offerOrPlayer.clubId, terms);
}

const contractAppealFor = (sim: SimulationContext, playerId: number, clubId: number, terms: ContractTerms): number => contractAppeal(terms, playerContext(sim, playerId, clubId));

/** Tägliche Bearbeitung der offenen Angebote: Antworten der Vereine und Spieler, Ablauf. */
export function processOffers(sim: SimulationContext): void {
  for (const offer of [...sim.store.world.transfer_offer].sort((a, b) => a.offerId - b.offerId)) {
    if (!OPEN.has(offer.status)) continue;
    if (offer.expiresOn < sim.date) { close(sim, offer, 'cancelled', 'Das Angebot ist abgelaufen.'); continue; }
    const mine = offer.buyingClubId === sim.userClubId;
    const incoming = offer.sellingClubId === sim.userClubId && offer.sellingClubId !== null;
    if (offer.status === 'pending' && mine && offer.stage === 'club') clubResponds(sim, offer);
    else if (offer.status === 'pending' && mine && offer.stage === 'player' && offer.contractTerms) playerResponds(sim, offer);
    else if (offer.status === 'pending' && incoming && offer.stage === 'club' && offer.rounds > 0) aiBuyerResponds(sim, offer);
  }
}

function clubResponds(sim: SimulationContext, offer: TransferOfferRow): void {
  const fx = sim.effects;
  const minimum = Math.max(1, Math.round(minimumPrice(sim, offer.playerId) * (1 - fx.feeDiscount)));
  const answer = clubAnswer(offer.fee, minimum, offer.rounds, fx.counterTolerance);
  const seller = sim.store.club.get(offer.sellingClubId!)!.name;
  const name = nameOf(sim, offer.playerId);
  const problem = sellerProblem(sim, offer);
  if (problem) { close(sim, offer, 'rejected', problem); notifyUser(sim, offer, `${seller} lehnt ab`, `${name}: ${problem}`); return; }
  offer.rounds += 1;
  if (answer.kind === 'accept') {
    offer.stage = 'player'; offer.status = 'accepted';
    offer.bonusTerms = JSON.stringify({ note: `${seller} ist mit ${offer.fee.toLocaleString('de-CH')} CHF einverstanden.` });
    notifyUser(sim, offer, `${seller} stimmt zu`, `${name}: Der Verein ist mit ${offer.fee.toLocaleString('de-CH')} CHF einverstanden. Jetzt kannst du dem Spieler einen Vertrag anbieten.`);
  } else if (answer.kind === 'counter') {
    offer.fee = answer.fee; offer.status = 'negotiation';
    offer.bonusTerms = JSON.stringify({ note: `${seller} verlangt ${answer.fee.toLocaleString('de-CH')} CHF.` });
    notifyUser(sim, offer, `${seller} macht ein Gegenangebot`, `${name}: Der Verein verlangt ${answer.fee.toLocaleString('de-CH')} CHF. Du kannst zustimmen, erhöhen oder zurückziehen.`);
  } else {
    close(sim, offer, 'rejected', 'Das Angebot ist zu tief.');
    notifyUser(sim, offer, `${seller} lehnt ab`, `${name}: Das Angebot von ${offer.fee.toLocaleString('de-CH')} CHF ist dem Verein deutlich zu tief.`);
  }
  sim.store.touch('transfer_offer', offer);
}

/** Dinge, die der Verkäufer unabhängig vom Preis nicht mitmacht. */
function sellerProblem(sim: SimulationContext, offer: TransferOfferRow): string | null {
  const sellerId = offer.sellingClubId!;
  if (!sim.store.contractOf.get(offer.playerId) || sim.store.contractOf.get(offer.playerId)!.clubId !== sellerId) return 'Der Spieler gehört dem Verein nicht mehr.';
  const clause = sim.store.contractOf.get(offer.playerId)!.releaseClause;
  if (clause !== null && cfg.releaseClauseOverridesClub && offer.fee >= clause) return null;
  if (!canSellFrom(groupCounts(sim, sellerId), groupOf(sim, offer.playerId))) return 'Der Verein hat sonst zu wenig Spieler auf dieser Position und gibt ihn nicht ab.';
  if (sim.store.squad.get(sellerId)!.length <= playerConfig.squad.min) return 'Der Verein hat nicht genug Spieler im Kader.';
  return null;
}

function playerResponds(sim: SimulationContext, offer: TransferOfferRow): void {
  const terms = termsOf(offer)!;
  const name = nameOf(sim, offer.playerId);
  const buyer = sim.store.club.get(offer.buyingClubId)!.name;
  const problem = whyNot(sim, offer.buyingClubId, offer.playerId, offer.fee, terms, true);
  if (problem) { if (problem.startsWith('Das Transferfenster')) return; close(sim, offer, 'cancelled', problem); return; }
  const answer = playerAnswer(terms, playerContext(sim, offer.playerId, offer.buyingClubId), offer.rounds);
  offer.rounds += 1;
  if (answer.kind === 'accept') {
    completeTransfer(sim, { playerId: offer.playerId, toClubId: offer.buyingClubId, fee: offer.fee, terms, kind: offer.type as 'permanent' | 'free' | 'pre_contract', offerId: offer.offerId });
    close(sim, offer, 'completed', 'Der Wechsel ist vollzogen.');
  } else if (answer.kind === 'counter') {
    offer.status = 'negotiation';
    offer.contractTerms = JSON.stringify(answer.terms);
    offer.bonusTerms = JSON.stringify({ note: `${answer.reason} Er verlangt ${answer.terms.weeklySalary.toLocaleString('de-CH')} CHF pro Woche.`, counterTerms: answer.terms });
    notifyUser(sim, offer, `${name} verlangt mehr`, `${answer.reason} Er verlangt ${answer.terms.weeklySalary.toLocaleString('de-CH')} CHF pro Woche für ${buyer}.`);
    sim.store.touch('transfer_offer', offer);
  } else {
    close(sim, offer, 'rejected', answer.reason);
    notifyUser(sim, offer, `${name} lehnt ab`, answer.reason);
  }
}

/** Der Mensch bestätigt die Nachforderung des Spielers. */
export function acceptCounterTerms(sim: SimulationContext, offerId: number): void {
  const offer = findOffer(sim, offerId);
  const counter = metaOf(offer).counterTerms;
  if (offer.stage !== 'player' || offer.status !== 'negotiation' || !counter) throw new TransferError('Der Spieler wartet nicht auf deine Antwort.');
  submitTerms(sim, offerId, counter);
}

// ─────────── Angebote an den Menschen ───────────

/** Der Mensch beantwortet das Angebot eines KI-Vereins: annehmen, ablehnen oder mit einer höheren Ablöse zurückspielen. */
export function answerIncoming(sim: SimulationContext, offerId: number, answer: 'accept' | 'reject' | { counter: number }): void {
  const offer = findOffer(sim, offerId);
  if (offer.sellingClubId !== sim.userClubId || offer.stage !== 'club') throw new TransferError('Das ist kein Angebot für deinen Verein.');
  if (answer === 'reject') { close(sim, offer, 'rejected', 'Du hast abgelehnt.'); return; }
  if (answer !== 'accept') {
    if (!(answer.counter > offer.fee)) throw new TransferError('Das Gegenangebot muss über dem Angebot liegen.');
    offer.fee = answer.counter; offer.rounds += 1; offer.status = 'pending'; offer.expiresOn = addDays(sim.date, cfg.validityDays);
    sim.store.touch('transfer_offer', offer);
    return;
  }
  const buyerId = offer.buyingClubId;
  const terms = standardTerms(sim, offer.playerId, buyerId);
  const problem = whyNot(sim, buyerId, offer.playerId, offer.fee, terms, false);
  if (problem) { close(sim, offer, 'cancelled', problem); throw new TransferError(`Der Wechsel kommt nicht zustande: ${problem}`); }
  const result = playerAnswer(terms, playerContext(sim, offer.playerId, buyerId), 0);
  if (result.kind === 'reject') { close(sim, offer, 'cancelled', 'Der Spieler will nicht wechseln.'); throw new TransferError(`${nameOf(sim, offer.playerId)} will nicht wechseln: ${result.reason}`); }
  const final = result.kind === 'counter' ? result.terms : terms;
  completeTransfer(sim, { playerId: offer.playerId, toClubId: buyerId, fee: offer.fee, terms: final, kind: 'permanent', offerId: offer.offerId });
  close(sim, offer, 'completed', 'Der Wechsel ist vollzogen.');
}

/** Gegenangebot des Menschen: Der KI-Verein zahlt höchstens `maxPremium` mal Marktwert. */
function aiBuyerResponds(sim: SimulationContext, offer: TransferOfferRow): void {
  const value = sim.store.state.get(offer.playerId)!.marketValue;
  const ceiling = value * aiMarketConfig.counterPremium;
  if (offer.fee <= ceiling && !whyNot(sim, offer.buyingClubId, offer.playerId, offer.fee, null, false)) {
    offer.status = 'negotiation'; // Der Mensch muss noch bestätigen.
    offer.bonusTerms = JSON.stringify({ note: `${sim.store.club.get(offer.buyingClubId)!.name} geht auf ${offer.fee.toLocaleString('de-CH')} CHF ein.` });
    postMessage(sim, { category: 'transfers', sender: 'Transferabteilung', subject: `${sim.store.club.get(offer.buyingClubId)!.name} akzeptiert dein Gegenangebot`, body: `${nameOf(sim, offer.playerId)}: ${offer.fee.toLocaleString('de-CH')} CHF. Bestätige den Verkauf.`, importance: 2, playerId: offer.playerId });
    sim.store.touch('transfer_offer', offer);
  } else close(sim, offer, 'rejected', 'Der Verein geht auf dein Gegenangebot nicht ein.');
}

// ─────────── KI-Markt ───────────

function buyerOf(sim: SimulationContext, clubId: number): BuyerClub {
  const finance = financeOf(sim, clubId);
  const strategy = sim.store.world.club_ai_profile.find((p) => p.clubId === clubId)!.strategy as BuyerClub['strategy'];
  return {
    clubId, strategy, level: levelOf(sim, clubId), scoutingLevel: sim.store.facilities.get(clubId)!['scoutingNetwork']!, transferBudget: finance.status === 'insolvent' ? 0 : finance.transferBudget,
    wageRoom: (finance.wageBudget - wagesPerWeek(sim, clubId)) * aiMarketConfig.wageRoomUse, wageFactor: wageFactorOf(sim, clubId), squadSize: sim.store.squad.get(clubId)!.length, counts: groupCounts(sim, clubId), overalls: groupOveralls(sim, clubId),
  };
}

/** Alle Spieler, die ein KI-Verein kaufen könnte: Vertragsspieler anderer Vereine und Vereinslose. */
function marketPool(sim: SimulationContext, includeUser: boolean): MarketTarget[] {
  const { store } = sim;
  const pool: MarketTarget[] = [];
  const add = (playerId: number, clubId: number | null): void => {
    const p = store.player.get(playerId)!;
    const state = store.state.get(playerId)!;
    pool.push({
      playerId, clubId, preContract: clubId !== null && preContractOpen(sim, playerId), group: squadGroupOf(p.primaryPosition), overall: state.overall, potential: store.potential.get(playerId)!.hiddenPotential, age: ageOn(p.dateOfBirth, sim.date), marketValue: state.marketValue, asking: clubId === null ? 0 : minimumPrice(sim, playerId),
      baseWage: wageDemand(typicalWage(state.overall, ageOn(p.dateOfBirth, sim.date), 1), sim.rng('wage-demand', playerId).next()),
    });
  };
  for (const [clubId, squad] of [...store.squad].sort((a, b) => a[0] - b[0])) {
    if (clubId === sim.userClubId && !includeUser) continue;
    for (const c of squad) if (!store.loanOf.has(c.playerId)) add(c.playerId, clubId);
  }
  for (const p of store.world.player) if (p.careerStatus === 'free_agent' && !store.contractOf.has(p.playerId)) add(p.playerId, null);
  return pool;
}

/** Einmal pro Woche: KI-Vereine suchen Verstärkung und handeln unter sich. Angebote an den Menschen entstehen auch hier. */
export function aiMarket(sim: SimulationContext): void {
  if (weekday(sim.date) !== aiMarketConfig.weekday) return;
  const inWindow = windowOpen(sim.date);
  const { store } = sim;
  const pool = marketPool(sim, true);
  const rng = sim.rng('ai-market', sim.date);
  const free = new Set(pool.filter((c) => sellable(sim, c)).map((c) => c.playerId));
  let deals = 0;
  for (const clubId of rng.shuffle([...store.squad.keys()].sort((a, b) => a - b))) {
    if (deals >= aiMarketConfig.maxDealsPerWeek) break;
    if (clubId === sim.userClubId || sim.leagueOf(clubId) === null) continue; // Reservevereine kaufen nicht: Ihr Niveau legt die Welt fest.
    const buyer = buyerOf(sim, clubId);
    const strategy = aiMarketConfig.strategies[buyer.strategy];
    if (!rng.chance(inWindow ? strategy.activity : aiMarketConfig.freeAgentChance)) { continue; }
    if (incomingThisWindow(sim, clubId) >= aiMarketConfig.maxIncomingPerWindow) { continue; }
    const candidates = pool.filter((c) => c.clubId !== clubId && (c.clubId === null || c.preContract || free.has(c.playerId)) && (inWindow || c.clubId === null || c.preContract) && (c.clubId !== sim.userClubId || rng.chance(0.12)));
    const purchase = chooseTarget(buyer, candidates, rng);
    if (!purchase) { continue; }
    const { target, fee } = purchase;
    const current = store.contractOf.get(target.playerId);
    if ((target.clubId === null) !== (current === undefined) || (current && current.clubId !== target.clubId)) continue; // Im Lauf der Woche schon woanders
    const terms = standardTerms(sim, target.playerId, clubId);
    if (target.clubId === sim.userClubId && !target.preContract) { offerToUser(sim, clubId, target.playerId, fee); deals += 1; continue; }
    if (target.preContract && store.world.contract.some((c) => c.playerId === target.playerId && c.status === 'pre_contract')) continue;
    const why = whyNot(sim, clubId, target.playerId, fee, terms, false);
    if (why) continue;
    if (target.clubId !== null && !target.preContract) {
      const clause = store.contractOf.get(target.playerId)!.releaseClause;
      const viaClause = clause !== null && fee >= clause;
      if (!viaClause && fee < minimumPrice(sim, target.playerId)) { continue; }
    }
    let finalTerms = terms;
    let answer = playerAnswer(finalTerms, playerContext(sim, target.playerId, clubId), 0);
    for (let round = 1; answer.kind === 'counter' && round <= cfg.maxRounds; round++) {
      finalTerms = answer.terms;
      if (whyNot(sim, clubId, target.playerId, fee, finalTerms, false)) break;
      answer = playerAnswer(finalTerms, playerContext(sim, target.playerId, clubId), round);
    }
    if (answer.kind !== 'accept') { continue; }
    completeTransfer(sim, { playerId: target.playerId, toClubId: clubId, fee, terms: finalTerms, kind: target.clubId === null ? 'free' : target.preContract ? 'pre_contract' : 'permanent' });
    if (!target.preContract) trimSquad(sim, clubId);
    pool.splice(pool.findIndex((c) => c.playerId === target.playerId), 1);
    deals += 1;
  }
}

/** Der Verkäufer darf den Spieler abgeben, ohne Kadergrösse oder Positionsminimum zu verletzen. */
function sellable(sim: SimulationContext, c: MarketTarget): boolean {
  if (c.clubId === null || c.clubId === sim.userClubId) return true;
  if (sim.store.loanOf.has(c.playerId)) return false;
  return sim.store.squad.get(c.clubId)!.length > playerConfig.squad.min && canSellFrom(groupCounts(sim, c.clubId), groupOf(sim, c.playerId));
}

function incomingThisWindow(sim: SimulationContext, clubId: number): number {
  return sim.store.world.transfer.filter((t) => t.toClubId === clubId && t.type === 'permanent' && windowOf(t.transferDate) === windowOf(sim.date)).length;
}
const windowOf = (date: string): string => `${date.slice(0, 4)}-${date.slice(5) >= '07-01' ? 's' : 'w'}`;

/** Zu grosse Kader: der Schwächste verlässt den Verein ablösefrei. */
export function trimSquad(sim: SimulationContext, clubId: number): void {
  const { store } = sim;
  const squad = store.squad.get(clubId)!;
  while (squad.length > playerConfig.squad.max) {
    const counts = groupCounts(sim, clubId);
    const weakest = [...squad].filter((c) => !store.loanOf.has(c.playerId) && canSellFrom(counts, groupOf(sim, c.playerId))).sort((a, b) => store.state.get(a.playerId)!.overall - store.state.get(b.playerId)!.overall || a.playerId - b.playerId)[0];
    if (!weakest) return;
    store.endContract(weakest, 'terminated');
    store.archiveWhere('contract', (c) => c === weakest);
    const player = store.player.get(weakest.playerId)!;
    player.careerStatus = 'free_agent';
    store.touch('player', player);
    store.insert('transfer', { transferId: store.nextId('transfer'), playerId: weakest.playerId, fromClubId: clubId, toClubId: null, transferDate: sim.date, seasonId: sim.seasonId, type: 'contract_termination', fee: 0, weeklySalary: null });
    refreshRoles(sim, clubId);
  }
}

/** Ein KI-Verein will einen Spieler des Menschen und macht ein Angebot. */
function offerToUser(sim: SimulationContext, buyingClubId: number, playerId: number, fee: number): void {
  const { store } = sim;
  if (store.world.transfer_offer.some((o) => o.playerId === playerId && OPEN.has(o.status))) return;
  const buyer = store.club.get(buyingClubId)!.name;
  const offer: TransferOfferRow = {
    offerId: store.nextId('transfer_offer'), playerId, sellingClubId: sim.userClubId, buyingClubId, type: 'permanent', stage: 'club', status: 'pending', fee: Math.max(1, fee), bonusTerms: JSON.stringify({ note: `${buyer} möchte ${nameOf(sim, playerId)} kaufen.` }),
    contractTerms: null, rounds: 0, createdOn: sim.date, expiresOn: addDays(sim.date, cfg.validityDays),
  };
  store.insert('transfer_offer', offer);
  postMessage(sim, { category: 'transfers', sender: 'Transferabteilung', subject: `Angebot von ${buyer}`, body: `${buyer} bietet ${offer.fee.toLocaleString('de-CH')} CHF für ${nameOf(sim, playerId)}. Das Angebot gilt bis ${offer.expiresOn}.`, importance: 3, playerId });
}

/** Saisonbeginn: Vorverträge treten in Kraft. Der alte Vertrag ist abgelaufen, der Spieler wechselt ablösefrei. */
export function activatePreContracts(sim: SimulationContext, former: ReadonlyMap<number, number>): void {
  const { store } = sim;
  const joined = new Set<number>();
  for (const contract of store.world.contract.filter((c) => c.status === 'pre_contract').sort((a, b) => a.contractId - b.contractId)) {
    const player = store.player.get(contract.playerId);
    if (contract.startDate > sim.date) continue;
    if (!player || player.careerStatus === 'retired' || store.contractOf.has(contract.playerId)) { contract.status = 'terminated'; store.touch('contract', contract); continue; }
    contract.status = 'active';
    store.touch('contract', contract);
    store.contractOf.set(contract.playerId, contract);
    joined.add(contract.clubId);
    const squad = store.squad.get(contract.clubId)!;
    squad.push(contract);
    squad.sort((a, b) => a.playerId - b.playerId);
    player.careerStatus = 'active';
    store.touch('player', player);
    const state = store.state.get(contract.playerId)!;
    state.integration = chemistryConfig.integrationStart;
    state.marketValue = marketValue(state.overall, ageOn(player.dateOfBirth, sim.date), monthsBetween(sim.date, contract.endDate));
    store.touch('player_state', state);
    const from = former.get(contract.playerId) ?? null;
    store.insert('transfer', { transferId: store.nextId('transfer'), playerId: contract.playerId, fromClubId: from, toClubId: contract.clubId, transferDate: sim.date, seasonId: sim.seasonId, type: 'pre_contract', fee: 0, weeklySalary: contract.weeklySalary });
    store.insert('player_career_event', { careerEventId: store.nextId('player_career_event'), playerId: contract.playerId, eventDate: sim.date, type: 'transfer', clubId: contract.clubId, competitionId: null, description: `Wechsel zu ${store.club.get(contract.clubId)!.name} per Vorvertrag` });
  }
  for (const clubId of [...joined].sort((a, b) => a - b)) if (clubId !== sim.userClubId) trimSquad(sim, clubId);
}
