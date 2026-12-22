import { negotiationConfig as cfg } from '@fm/config';
import { clamp } from '../core/math.ts';
import { roundMoney } from './valuation.ts';

export interface SellerContext {
  readonly marketValue: number;
  readonly squadRole: string;
  /** 0 = bester seiner Positionsgruppe im Verein. */
  readonly rankInGroup: number;
  readonly financeStatus: string;
  readonly morale: number;
}

/** Mindestpreis, den der Verkäufer für einen Spieler verlangt. */
export function sellerMinimum(ctx: SellerContext): number {
  const s = cfg.seller;
  let factor = s.byRole[ctx.squadRole] ?? 1;
  if (ctx.rankInGroup === 0) factor += s.bestOfGroup;
  factor *= s.byFinance[ctx.financeStatus] ?? 1;
  if (ctx.morale < s.unhappyMorale) factor *= s.unhappyFactor;
  return roundMoney(Math.max(1, ctx.marketValue * factor));
}

export type ClubAnswer = { readonly kind: 'accept' } | { readonly kind: 'counter'; readonly fee: number } | { readonly kind: 'reject' };

/** Antwort des Verkäufers: annehmen, ein Gegenangebot oder ablehnen. Ab der letzten Runde gibt es kein Gegenangebot mehr. */
export function clubAnswer(offer: number, minimum: number, round: number, tolerance = 0): ClubAnswer {
  if (offer >= minimum) return { kind: 'accept' };
  if (offer >= minimum * (cfg.counterThreshold - tolerance) && round < cfg.maxRounds) return { kind: 'counter', fee: roundMoney(offer + (minimum - offer) * cfg.counterShare) };
  return { kind: 'reject' };
}

export interface ContractTerms {
  readonly weeklySalary: number;
  readonly years: number;
  readonly signingBonus: number;
  readonly appearanceBonus: number;
  readonly goalBonus: number;
  readonly releaseClause: number | null;
}

export interface PlayerContext {
  /** Was der Spieler pro Woche erwartet. */
  readonly demand: number;
  readonly overall: number;
  readonly age: number;
  readonly loyalty: number;
  /** Niveau des anbietenden Vereins in Overall-Punkten. */
  readonly clubLevel: number;
  /** Er gehörte beim Verein zur Stammelf? Nur bei Angeboten für den Kader des Käufers ausgewertet. */
  readonly wouldStart: boolean;
  /** Aktueller Verein, um die Bindung zu werten. */
  readonly leavingClub: boolean;
  /** Zuschlag in Punkten, etwa durch Überzeugungskraft des Managers. */
  readonly bonus?: number;
}

/** Wie attraktiv ein Angebot für den Spieler ist. 100 und mehr heisst Zusage. */
export function contractAppeal(terms: ContractTerms, ctx: PlayerContext): number {
  const p = cfg.player;
  const wage = (100 * terms.weeklySalary) / Math.max(1, ctx.demand);
  const levelGap = ctx.clubLevel - ctx.overall;
  const level = levelGap >= 0 ? levelGap * p.levelGain : levelGap * p.levelLoss;
  const bench = ctx.wouldStart ? 0 : -p.benchPenalty;
  const bonus = Math.min(p.signingBonusCap, (100 * terms.signingBonus) / Math.max(1, terms.weeklySalary * 52 * terms.years)) * p.signingBonusWeight;
  const loyal = ctx.leavingClub ? -ctx.loyalty * p.loyaltyPenalty : 0;
  const youth = ctx.age <= 21 ? Math.min(terms.years, 5) * p.longContractYouth / 3 : 0;
  return Math.round((wage + level + bench + bonus + loyal + youth + (ctx.bonus ?? 0)) * 10) / 10;
}

export type PlayerAnswer =
  | { readonly kind: 'accept'; readonly appeal: number }
  | { readonly kind: 'counter'; readonly appeal: number; readonly terms: ContractTerms; readonly reason: string }
  | { readonly kind: 'reject'; readonly appeal: number; readonly reason: string };

/** Antwort des Spielers auf Vertragsbedingungen. Die Nachforderung hebt das Gehalt, bis der Wert 100 erreicht. */
export function playerAnswer(terms: ContractTerms, ctx: PlayerContext, round: number): PlayerAnswer {
  const appeal = contractAppeal(terms, ctx);
  if (appeal >= cfg.player.acceptAt) return { kind: 'accept', appeal };
  const reason = reasonOf(terms, ctx);
  if (appeal < cfg.player.rejectBelow || round >= cfg.maxRounds) return { kind: 'reject', appeal, reason };
  const missing = (cfg.player.acceptAt - appeal) / 100;
  const raised = roundMoney(terms.weeklySalary + ctx.demand * missing + 1);
  return { kind: 'counter', appeal, terms: { ...terms, weeklySalary: raised }, reason };
}

function reasonOf(terms: ContractTerms, ctx: PlayerContext): string {
  if (ctx.clubLevel + 3 < ctx.overall) return 'Der Verein ist ihm sportlich zu schwach.';
  if (terms.weeklySalary < ctx.demand * 0.9) return 'Das Gehalt liegt unter seinen Vorstellungen.';
  if (!ctx.wouldStart) return 'Er sieht keinen Platz in der Stammelf.';
  return 'Das Angebot überzeugt ihn nicht.';
}

/** Gehaltsvorstellung: übliches Gehalt mal persönlicher Faktor (`unit` aus [0, 1)). */
export function wageDemand(typical: number, unit: number): number {
  const [low, high] = cfg.wageDemandSpread;
  return roundMoney(typical * (low + (high - low) * clamp(unit, 0, 1)));
}

/** Vertragsende bei Vertragsbeginn `start` (JJJJ-MM-TT) und `years` Jahren: immer der 30. Juni. */
export function contractEnd(start: string, years: number): string {
  const season = Number(start.slice(0, 4)) + (start.slice(5) >= '07-01' ? 1 : 0);
  return `${season + years - 1}-06-30`;
}

/** Prüft Bedingungen gegen die erlaubten Grenzen. Gibt die Fehlermeldung zurück oder null. */
export function validateTerms(terms: ContractTerms): string | null {
  if (!Number.isInteger(terms.years) || terms.years < cfg.years.min || terms.years > cfg.years.max) return `Die Laufzeit muss zwischen ${cfg.years.min} und ${cfg.years.max} Jahren liegen.`;
  if (!(terms.weeklySalary > 0)) return 'Das Gehalt muss über null liegen.';
  if (terms.signingBonus < 0 || terms.signingBonus > terms.weeklySalary * cfg.maxSigningBonusWeeks) return `Das Handgeld darf höchstens ${cfg.maxSigningBonusWeeks} Wochengehälter betragen.`;
  if (terms.appearanceBonus < 0 || terms.appearanceBonus > terms.weeklySalary * cfg.maxAppearanceBonusShare) return 'Die Einsatzprämie ist zu hoch.';
  if (terms.goalBonus < 0 || terms.goalBonus > terms.weeklySalary * cfg.maxAppearanceBonusShare) return 'Die Torprämie ist zu hoch.';
  if (terms.releaseClause !== null && !(terms.releaseClause > 0)) return 'Die Ausstiegsklausel muss über null liegen.';
  return null;
}
