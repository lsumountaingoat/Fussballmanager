import { loanConfig as cfg } from '@fm/config';
import { contractAppeal, marketValue, playerAnswer, roundMoney, validateTerms, type ContractTerms } from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import { monthsBetween, type SimulationContext } from './context.ts';
import { financeOf, post, wagesPerWeek } from './finance.ts';
import { postMessage } from './messages.ts';
import { demandFor, groupOf, nameOf, playerContext, TransferError } from './transfers.ts';

export interface RenewalView {
  readonly playerId: number;
  readonly monthsLeft: number;
  readonly early: boolean;
  readonly current: ContractTerms;
  /** Vorschlag mit dem Gehalt, das er erwartet. */
  readonly suggested: ContractTerms;
  readonly wageBudgetLeft: number;
}

export type RenewalResult =
  | { readonly kind: 'accepted'; readonly appeal: number }
  | { readonly kind: 'counter'; readonly appeal: number; readonly terms: ContractTerms; readonly reason: string }
  | { readonly kind: 'rejected'; readonly appeal: number; readonly reason: string };

function ownContract(sim: SimulationContext, playerId: number) {
  const contract = sim.store.contractOf.get(playerId);
  if (!contract || contract.clubId !== sim.userClubId) throw new TransferError('Das ist nicht dein Spieler.');
  if (sim.store.loanOf.has(playerId)) throw new TransferError('Ein verliehener Spieler kann erst nach der Leihe verlängern.');
  if (sim.store.world.contract.some((c) => c.playerId === playerId && c.status === 'pre_contract')) throw new TransferError('Er hat schon einen Vorvertrag bei einem anderen Verein.');
  return contract;
}

/** Ein Spieler mit langem Vertrag will einen Aufschlag, denn er hat keinen Grund zur Eile. */
const demandNow = (sim: SimulationContext, playerId: number, monthsLeft: number): number => {
  const base = demandFor(sim, playerId, sim.userClubId);
  return monthsLeft > cfg.renewal.earlyMonths ? roundMoney(base * (1 + cfg.renewal.earlyPenalty / 100)) : base;
};

export function renewalView(sim: SimulationContext, playerId: number): RenewalView {
  const contract = ownContract(sim, playerId);
  const monthsLeft = monthsBetween(sim.date, contract.endDate);
  const salary = demandNow(sim, playerId, monthsLeft);
  const forward = ['striker', 'leftWing', 'rightWing'].includes(groupOf(sim, playerId));
  const base: ContractTerms = { weeklySalary: salary, years: 3, signingBonus: 0, appearanceBonus: roundMoney(salary * 0.1), goalBonus: forward ? roundMoney(salary * 0.1) : 0, releaseClause: null };
  // Der Vorschlag ist das, womit er zusagen würde: Verlangt er mehr, steht seine Forderung schon drin.
  const first = playerAnswer(base, { ...playerContext(sim, playerId, sim.userClubId), demand: salary }, 0);
  const suggested = first.kind === 'counter' ? first.terms : base;
  return {
    playerId, monthsLeft, early: monthsLeft > cfg.renewal.earlyMonths,
    current: { weeklySalary: contract.weeklySalary, years: 0, signingBonus: 0, appearanceBonus: contract.appearanceBonus, goalBonus: contract.goalBonus, releaseClause: contract.releaseClause },
    suggested,
    wageBudgetLeft: financeOf(sim, sim.userClubId).wageBudget - wagesPerWeek(sim, sim.userClubId),
  };
}

function answerTo(sim: SimulationContext, playerId: number, terms: ContractTerms) {
  const contract = ownContract(sim, playerId);
  const monthsLeft = monthsBetween(sim.date, contract.endDate);
  const error = validateTerms(terms);
  if (error) throw new TransferError(error);
  const context = { ...playerContext(sim, playerId, sim.userClubId), demand: demandNow(sim, playerId, monthsLeft) };
  return { contract, answer: playerAnswer(terms, context, 0), appeal: contractAppeal(terms, context) };
}

/** Bewertung ohne Folgen: Wie attraktiv sind diese Bedingungen für ihn? */
export function checkRenewal(sim: SimulationContext, playerId: number, terms: ContractTerms): RenewalResult {
  const { answer } = answerTo(sim, playerId, terms);
  if (answer.kind === 'accept') return { kind: 'accepted', appeal: answer.appeal };
  if (answer.kind === 'counter') return { kind: 'counter', appeal: answer.appeal, terms: answer.terms, reason: answer.reason };
  return { kind: 'rejected', appeal: answer.appeal, reason: answer.reason };
}

/** Der Mensch bietet einen neuen Vertrag. Bei Zusage gilt er sofort, die Laufzeit zählt ab dem Ende des alten. */
export function renewContract(sim: SimulationContext, playerId: number, terms: ContractTerms): RenewalResult {
  const { store } = sim;
  const { contract } = answerTo(sim, playerId, terms);
  const result = checkRenewal(sim, playerId, terms);
  if (result.kind !== 'accepted') return result;
  const finance = financeOf(sim, sim.userClubId);
  if (terms.signingBonus > finance.balance + finance.creditLimit) throw new TransferError('Das Handgeld kann der Verein nicht bezahlen.');

  const player = store.player.get(playerId)!;
  const endDate = `${Number(contract.endDate.slice(0, 4)) + terms.years}-06-30`;
  const next = {
    contractId: store.nextId('contract'), playerId, clubId: sim.userClubId, startDate: sim.date, endDate, weeklySalary: terms.weeklySalary, squadRole: contract.squadRole, releaseClause: terms.releaseClause,
    signingBonus: terms.signingBonus, appearanceBonus: terms.appearanceBonus, goalBonus: terms.goalBonus, promotionBonus: contract.promotionBonus, status: 'active',
  };
  if (terms.signingBonus > 0) post(sim, sim.userClubId, sim.date, [['bonuses', -terms.signingBonus]], `renew${sim.date}-${playerId}`, true);
  store.endContract(contract, 'expired');
  store.archiveWhere('contract', (c) => c === contract);
  store.addContract(next as never);
  const state = store.state.get(playerId)!;
  state.marketValue = marketValue(state.overall, ageOn(player.dateOfBirth, sim.date), monthsBetween(sim.date, endDate));
  state.morale = Math.min(100, state.morale + 3);
  store.touch('player_state', state);
  store.insert('player_career_event', { careerEventId: store.nextId('player_career_event'), playerId, eventDate: sim.date, type: 'renewal', clubId: sim.userClubId, competitionId: null, description: `Vertrag verlängert bis ${endDate}` });
  postMessage(sim, { category: 'transfers', sender: 'Transferabteilung', subject: 'Vertrag verlängert', body: `${nameOf(sim, playerId)} bleibt bis ${endDate}, Lohn ${terms.weeklySalary.toLocaleString('de-CH')} CHF pro Woche.`, importance: 1, playerId });
  return result;
}

