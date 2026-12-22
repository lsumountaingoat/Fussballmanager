import { loanConfig } from '@fm/config';
import { type LoanRow } from '@fm/engine';
import type { SimulationContext } from '../simulation/context.ts';
import { whyNotLoan } from '../simulation/loans.ts';
import { windowOpen, nextWindow } from '../simulation/transfers.ts';

export interface LoanInfo {
  readonly playerId: number;
  /** Wie der Spieler heute zur Leihe steht. */
  readonly state: 'borrowed' | 'lent' | 'own' | 'other';
  readonly loan: { readonly parent: string; readonly borrower: string; readonly endDate: string; readonly sharePercent: number } | null;
  readonly window: { readonly open: boolean; readonly next: string };
  readonly shares: readonly number[];
  /** Warum keine Leihe möglich ist, sonst null. Bei eigenen Spielern: ob überhaupt ein Verein ihn nehmen würde. */
  readonly blocked: string | null;
  /** Vereine, die den eigenen Spieler leihen würden (bei 100 % Lohnanteil). */
  readonly clubs: readonly { readonly clubId: number; readonly name: string }[];
}

const describe = (sim: SimulationContext, loan: LoanRow): NonNullable<LoanInfo['loan']> => ({
  parent: sim.store.club.get(loan.parentClubId)!.name, borrower: sim.store.club.get(loan.loanClubId)!.name, endDate: loan.endDate, sharePercent: loan.wageSharePercent,
});

export function loanInfo(sim: SimulationContext, playerId: number): LoanInfo | null {
  const { store } = sim;
  if (!store.player.has(playerId)) return null;
  const base = { playerId, window: { open: windowOpen(sim.date), next: nextWindow(sim.date) }, shares: loanConfig.wageShares };
  const loan = store.loanOf.get(playerId);
  if (loan) return { ...base, state: loan.loanClubId === sim.userClubId ? 'borrowed' : loan.parentClubId === sim.userClubId ? 'lent' : 'other', loan: describe(sim, loan), blocked: null, clubs: [] };
  const contract = store.contractOf.get(playerId);
  if (!contract || sim.userClubId === 0) return { ...base, state: 'other', loan: null, blocked: 'Dieser Spieler hat keinen Verein.', clubs: [] };
  if (contract.clubId === sim.userClubId) {
    const clubs = [...store.squad.keys()].filter((id) => id !== sim.userClubId && sim.leagueOf(id) !== null).sort((a, b) => a - b)
      .filter((id) => whyNotLoan(sim, playerId, id, 100, false) === null).map((id) => ({ clubId: id, name: store.club.get(id)!.name }));
    const own = whyNotLoan(sim, playerId, clubs[0]?.clubId ?? [...store.squad.keys()].find((id) => id !== sim.userClubId)!, 100, false);
    return { ...base, state: 'own', loan: null, blocked: clubs.length > 0 ? null : own ?? 'Kein Verein will ihn ausleihen.', clubs };
  }
  return { ...base, state: 'other', loan: null, blocked: whyNotLoan(sim, playerId, sim.userClubId, 100, true), clubs: [] };
}
