import { aiMarketConfig as cfg, playerConfig, squadPlanningConfig, type ClubStrategy, type SquadGroup } from '@fm/config';
import type { Rng } from '../core/rng.ts';
import { GROUPS, perceivedValue, refuses } from '../squad/planning.ts';
import { roundMoney } from './valuation.ts';

export interface BuyerClub {
  readonly clubId: number;
  readonly strategy: ClubStrategy;
  readonly level: number;
  readonly scoutingLevel: number;
  readonly transferBudget: number;
  /** Frei im Lohnbudget pro Woche. */
  readonly wageRoom: number;
  /** Lohnfaktor der Liga des Vereins. */
  readonly wageFactor: number;
  readonly squadSize: number;
  readonly counts: Readonly<Record<SquadGroup, number>>;
  /** Overall der Spieler je Gruppe, absteigend. */
  readonly overalls: Readonly<Record<SquadGroup, readonly number[]>>;
}

export interface MarketTarget {
  readonly playerId: number;
  readonly clubId: number | null;
  readonly group: SquadGroup;
  readonly overall: number;
  readonly potential: number;
  readonly age: number;
  readonly marketValue: number;
  /** Mindestpreis des Verkäufers. Das KI-Käuferteam kennt ihn aus früheren Verhandlungen. */
  readonly asking: number;
  /** Vertrag läuft in den nächsten Monaten aus: ablösefreier Vorvertrag möglich. */
  readonly preContract: boolean;
  /** Lohn, den der Spieler in einer Liga mit Lohnfaktor 1 fordert. */
  readonly baseWage: number;
}

export interface Purchase { readonly target: MarketTarget; readonly fee: number; readonly kind: 'gap' | 'upgrade' }

/** Positionsgruppen, in denen der Verein Bedarf hat. Lücken zuerst, danach Verbesserungen. */
export function wantedGroups(club: BuyerClub): { group: SquadGroup; kind: 'gap' | 'upgrade'; weakest: number }[] {
  const wanted: { group: SquadGroup; kind: 'gap' | 'upgrade'; weakest: number }[] = [];
  for (const group of GROUPS) {
    const list = club.overalls[group];
    const weakest = list[squadPlanningConfig.starters[group] - 1] ?? 0;
    if (club.counts[group] < squadPlanningConfig.targets[group]) wanted.push({ group, kind: 'gap', weakest });
    else wanted.push({ group, kind: 'upgrade', weakest });
  }
  return wanted.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'gap' ? -1 : 1));
}

/** Der Verein wählt unter den Kandidaten den passendsten Zugang, den er sich leisten kann. Null = diese Woche kein Kauf. */
export function chooseTarget(club: BuyerClub, candidates: readonly MarketTarget[], rng: Rng): Purchase | null {
  const strategy = cfg.strategies[club.strategy];
  const full = club.squadSize >= playerConfig.squad.max;
  const [lowWindow, highWindow] = cfg.levelWindow;
  let best: { purchase: Purchase; score: number } | null = null;
  for (const { group, kind, weakest } of wantedGroups(club)) {
    // Lücken füllt jeder, Verbesserungen nur Vereine mit Ehrgeiz und nur manchmal.
    if (kind === 'upgrade' && !rng.chance(strategy.activity * 0.5)) continue;
    if (kind === 'gap' && full) continue;
    for (const c of candidates) {
      if (c.group !== group || c.overall > club.level + highWindow || refuses(c.overall, club.level)) continue;
      if (kind === 'gap' ? c.overall < club.level + lowWindow : c.overall < weakest + Math.max(1, strategy.upgradeMargin)) continue;
      const free = c.clubId === null || c.preContract;
      const fee = free ? 0 : roundMoney(c.asking * (1 + 0.06 * rng.next()));
      if (!free && fee > c.marketValue * strategy.maxPremium) continue;
      if (fee > club.transferBudget * strategy.maxBudgetShare || c.baseWage * club.wageFactor > club.wageRoom) continue;
      const perceived = perceivedValue(c, club.scoutingLevel, rng);
      const score = perceived + strategy.potentialWeight * (perceived - c.overall) - strategy.agePenalty * Math.max(0, Math.abs(c.age - strategy.preferredAge) - 2)
        - (fee / Math.max(1, club.transferBudget)) * 4 + (free && strategy.prefersFree ? 1.5 : 0) + (kind === 'gap' ? 2 : 0);
      if (!best || score > best.score) best = { purchase: { target: c, fee, kind }, score };
    }
  }
  return best?.purchase ?? null;
}

/** Darf ein Verein einen Spieler dieser Gruppe verkaufen, ohne unter das Minimum zu fallen? */
export const canSellFrom = (counts: Readonly<Record<SquadGroup, number>>, group: SquadGroup): boolean => counts[group] - 1 >= squadPlanningConfig.minimumAfterSale[group];
