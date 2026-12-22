import { loanConfig as cfg } from '@fm/config';

export interface LoanContext {
  /** Rolle beim Stammverein. */
  readonly squadRole: string;
  readonly age: number;
  /** Bleiben nach der Leihe genug Spieler in der Gruppe und im Kader? */
  readonly parentCanSpare: boolean;
  /** Hat der Leihverein Platz (Kader, Leihgrenze)? */
  readonly borrowerHasRoom: boolean;
  readonly isCaptain: boolean;
}

export type LoanAnswer = { readonly kind: 'accept' } | { readonly kind: 'reject'; readonly reason: string };

/** Antwort des Stammvereins auf eine Leihanfrage. Reine Regel, ohne Zufall. */
export function loanParentAnswer(ctx: LoanContext): LoanAnswer {
  if (ctx.isCaptain) return { kind: 'reject', reason: 'Der Kapitän wird nicht verliehen.' };
  if (!cfg.lendableRoles.includes(ctx.squadRole)) return { kind: 'reject', reason: 'Der Verein braucht ihn als wichtigen Spieler.' };
  if (!ctx.parentCanSpare) return { kind: 'reject', reason: 'Dem Verein blieben auf dieser Position zu wenig Spieler.' };
  if (!ctx.borrowerHasRoom) return { kind: 'reject', reason: 'Beim Leihverein ist kein Platz.' };
  return { kind: 'accept' };
}

/** Lohnanteile: Was der Leihverein und was der Stammverein zahlt. Der Rest geht immer an den Stammverein. */
export function splitWage(weeklySalary: number, sharePercent: number): { readonly borrower: number; readonly parent: number } {
  const borrower = Math.round((weeklySalary * sharePercent) / 100);
  return { borrower, parent: weeklySalary - borrower };
}

/** Leihende: immer der 30. Juni der laufenden Saison. */
export function loanEnd(date: string): string {
  const season = Number(date.slice(0, 4)) + (date.slice(5) >= '07-01' ? 1 : 0);
  return `${season}-${cfg.endsOn}`;
}
