import { aiMarketConfig, loanConfig as cfg, playerConfig } from '@fm/config';
import { canSellFrom, contractAppeal, loanEnd, loanParentAnswer, type LoanRow } from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import { weekday, type SimulationContext } from './context.ts';
import { financeOf, wagesPerWeek } from './finance.ts';
import { postMessage } from './messages.ts';
import { levelOf, refreshRoles } from './squads.ts';
import { groupCounts, groupOf, nameOf, playerContext, removeLineup, windowOpen } from './transfers.ts';

export class LoanError extends Error {}

const activeLoans = (sim: SimulationContext): LoanRow[] => sim.store.world.loan.filter((l) => l.status === 'active');
const incomingOf = (sim: SimulationContext, clubId: number): number => activeLoans(sim).filter((l) => l.loanClubId === clubId).length;
const outgoingOf = (sim: SimulationContext, clubId: number): number => activeLoans(sim).filter((l) => l.parentClubId === clubId).length;

/** Was gegen die Leihe spricht, als Text. Null = möglich. `forUser`: Der Mensch ist einer der beiden Vereine. */
export function whyNotLoan(sim: SimulationContext, playerId: number, loanClubId: number, sharePercent: number, forUser: boolean): string | null {
  const { store } = sim;
  const contract = store.contractOf.get(playerId);
  const player = store.player.get(playerId);
  if (!player || !contract || player.careerStatus !== 'active') return 'Dieser Spieler ist nicht verfügbar.';
  if (store.loanOf.has(playerId)) return 'Der Spieler ist schon verliehen.';
  const parentId = contract.clubId;
  if (parentId === loanClubId) return 'Der Spieler gehört schon zum Verein.';
  if (!windowOpen(sim.date)) return 'Leihen sind nur im Transferfenster möglich.';
  if (!cfg.wageShares.includes(sharePercent)) return 'Dieser Lohnanteil ist nicht möglich.';
  if (store.world.contract.some((c) => c.playerId === playerId && c.status === 'pre_contract')) return 'Er hat schon einen Vorvertrag bei einem anderen Verein.';
  if (store.world.transfer_offer.some((o) => o.playerId === playerId && ['pending', 'negotiation', 'accepted'].includes(o.status))) return 'Für diesen Spieler läuft ein Transferangebot.';

  const parentSquad = store.squad.get(parentId)!;
  const answer = loanParentAnswer({
    squadRole: contract.squadRole, age: ageOn(player.dateOfBirth, sim.date), isCaptain: store.club.get(parentId)!.captainId === playerId,
    parentCanSpare: parentSquad.length > playerConfig.squad.min && canSellFrom(groupCounts(sim, parentId), groupOf(sim, playerId)) && outgoingOf(sim, parentId) < cfg.maxOut,
    borrowerHasRoom: store.squad.get(loanClubId)!.length < playerConfig.squad.max && incomingOf(sim, loanClubId) < cfg.maxIn,
  });
  if (answer.kind === 'reject') return answer.reason;

  const finance = financeOf(sim, loanClubId);
  const wage = Math.round((contract.weeklySalary * sharePercent) / 100);
  if (finance.status === 'insolvent') return 'Der Leihverein ist zahlungsunfähig.';
  if (!forUser && wage > (finance.wageBudget - wagesPerWeek(sim, loanClubId)) * aiMarketConfig.wageRoomUse) return 'Das Lohnbudget des Leihvereins reicht nicht.';
  if (!forUser) {
    const level = levelOf(sim, loanClubId);
    const overall = store.state.get(playerId)!.overall;
    if (overall < level - 5 || overall > level + 1) return 'Der Spieler passt nicht zum Niveau des Leihvereins.';
  }
  const appeal = contractAppeal({ weeklySalary: contract.weeklySalary, years: 1, signingBonus: 0, appearanceBonus: 0, goalBonus: 0, releaseClause: null }, playerContext(sim, playerId, loanClubId));
  if (appeal < cfg.playerAcceptAt) return `${nameOf(sim, playerId)} will nicht zu diesem Verein: ${appeal < cfg.playerAcceptAt - 25 ? 'Der Verein ist ihm sportlich zu schwach.' : 'Er sieht dort keinen Platz in der Stammelf.'}`;
  return null;
}

/** Die Leihe selbst. Prüft nichts, das tun die Aufrufer. */
export function startLoan(sim: SimulationContext, playerId: number, loanClubId: number, sharePercent: number): LoanRow {
  const { store } = sim;
  const parent = store.contractOf.get(playerId)!;
  const parentId = parent.clubId;
  const loan: LoanRow = {
    loanId: store.nextId('loan'), playerId, parentClubId: parentId, loanClubId, startDate: sim.date, endDate: loanEnd(sim.date), wageSharePercent: sharePercent, purchasePrice: null, recallAllowed: 0, status: 'active',
  };
  removeLineup(sim, playerId, parentId);
  store.startLoan(loan);
  store.insert('transfer', { transferId: store.nextId('transfer'), playerId, fromClubId: parentId, toClubId: loanClubId, transferDate: sim.date, seasonId: sim.seasonId, type: 'loan', fee: 0, weeklySalary: null });
  store.insert('player_career_event', { careerEventId: store.nextId('player_career_event'), playerId, eventDate: sim.date, type: 'loan', clubId: loanClubId, competitionId: null, description: `Ausgeliehen an ${store.club.get(loanClubId)!.name} bis ${loan.endDate}` });
  refreshRoles(sim, parentId);
  refreshRoles(sim, loanClubId);
  const mine = parentId === sim.userClubId || loanClubId === sim.userClubId;
  if (mine) postMessage(sim, { category: 'transfers', sender: 'Transferabteilung', subject: 'Leihe vereinbart', body: `${nameOf(sim, playerId)} spielt bis ${loan.endDate} bei ${store.club.get(loanClubId)!.name}. Der Leihverein zahlt ${sharePercent} % des Lohns.`, importance: 2, playerId });
  return loan;
}

/** Der Mensch verleiht einen eigenen Spieler an einen KI-Verein. */
export function lendPlayer(sim: SimulationContext, playerId: number, loanClubId: number, sharePercent: number): LoanRow {
  const contract = sim.store.contractOf.get(playerId);
  if (!contract || contract.clubId !== sim.userClubId) throw new LoanError('Das ist nicht dein Spieler.');
  if (loanClubId === sim.userClubId) throw new LoanError('Wähle einen anderen Verein.');
  const problem = whyNotLoan(sim, playerId, loanClubId, sharePercent, false);
  if (problem) throw new LoanError(problem);
  return startLoan(sim, playerId, loanClubId, sharePercent);
}

/** Der Mensch leiht einen Spieler eines anderen Vereins aus. */
export function borrowPlayer(sim: SimulationContext, playerId: number, sharePercent: number): LoanRow {
  const contract = sim.store.contractOf.get(playerId);
  if (!contract) throw new LoanError('Dieser Spieler hat keinen Verein.');
  const problem = whyNotLoan(sim, playerId, sim.userClubId, sharePercent, true);
  if (problem) throw new LoanError(problem);
  return startLoan(sim, playerId, sim.userClubId, sharePercent);
}

/** Saisonende: Alle Leihen enden, die Spieler kehren zum Stammverein zurück. */
export function endLoans(sim: SimulationContext): void {
  const { store } = sim;
  for (const loan of activeLoans(sim).sort((a, b) => a.loanId - b.loanId)) {
    removeLineup(sim, loan.playerId, loan.loanClubId);
    store.endLoan(loan);
    store.insert('transfer', { transferId: store.nextId('transfer'), playerId: loan.playerId, fromClubId: loan.loanClubId, toClubId: loan.parentClubId, transferDate: sim.date, seasonId: sim.seasonId, type: 'loan_return', fee: 0, weeklySalary: null });
    refreshRoles(sim, loan.parentClubId);
    refreshRoles(sim, loan.loanClubId);
    if (loan.parentClubId === sim.userClubId || loan.loanClubId === sim.userClubId) postMessage(sim, { category: 'transfers', sender: 'Transferabteilung', subject: 'Leihe beendet', body: `${nameOf(sim, loan.playerId)} kehrt zu ${store.club.get(loan.parentClubId)!.name} zurück.`, importance: 1, playerId: loan.playerId });
  }
  store.archiveWhere('loan', (l) => l.status === 'ended');
}

/** Lohn, den der Stammverein für verliehene Spieler weiter zahlt, pro Woche. */
export function loanedOutWages(sim: SimulationContext, clubId: number): number {
  let sum = 0;
  for (const loan of activeLoans(sim)) {
    if (loan.parentClubId !== clubId) continue;
    const parent = sim.store.parentContractOf.get(loan.playerId);
    if (parent) sum += parent.weeklySalary - Math.round((parent.weeklySalary * loan.wageSharePercent) / 100);
  }
  return sum;
}

/** Einmal pro Woche im Fenster: KI-Vereine verleihen Nachwuchs und Ersatzspieler an schwächere Vereine, die sie brauchen. */
export function aiLoans(sim: SimulationContext): void {
  if (weekday(sim.date) !== aiMarketConfig.weekday || !windowOpen(sim.date)) return;
  const { store } = sim;
  const rng = sim.rng('ai-loans', sim.date);
  const window = sim.date.slice(5) >= '07-01' ? `${sim.date.slice(0, 4)}-07-01` : `${sim.date.slice(0, 4)}-01-01`;
  const leagueClubs = [...store.squad.keys()].filter((id) => id !== sim.userClubId && sim.leagueOf(id) !== null).sort((a, b) => a - b);
  const startedBy = (id: number): number => activeLoans(sim).filter((l) => l.startDate >= window && (l.parentClubId === id || l.loanClubId === id)).length;
  let done = 0;
  for (const parentId of rng.shuffle([...leagueClubs])) {
    if (done >= cfg.ai.maxPerWeek) break;
    if (startedBy(parentId) >= cfg.ai.maxPerWindowAndClub) continue;
    const parentLevel = levelOf(sim, parentId);
    const candidates = store.squad.get(parentId)!
      .filter((c) => !store.loanOf.has(c.playerId) && (c.squadRole === 'talent' || c.squadRole === 'backup') && ageOn(store.player.get(c.playerId)!.dateOfBirth, sim.date) <= cfg.ai.youngMaxAge)
      .sort((a, b) => store.state.get(b.playerId)!.overall - store.state.get(a.playerId)!.overall || a.playerId - b.playerId);
    const candidate = candidates[0];
    if (!candidate || !rng.chance(0.35)) continue;
    const overall = store.state.get(candidate.playerId)!.overall;
    const borrowers = leagueClubs.filter((id) => id !== parentId && levelOf(sim, id) < parentLevel && startedBy(id) < cfg.ai.maxPerWindowAndClub);
    for (const borrowerId of rng.shuffle(borrowers).slice(0, 6)) {
      const share = cfg.wageShares[rng.int(0, cfg.wageShares.length - 1)]!;
      if (overall < levelOf(sim, borrowerId) - 5) continue;
      if (whyNotLoan(sim, candidate.playerId, borrowerId, share, false)) continue;
      startLoan(sim, candidate.playerId, borrowerId, share);
      done += 1;
      break;
    }
  }
}
