/** Einzige Quelle für Balancing-Werte. Keine Engine und keine Oberfläche definiert eigene Spielkonstanten. */
import { calendarConfig, competitionConfig } from './competition.ts';
import { financeConfig } from './finance.ts';
import { developmentConfig } from './development.ts';
import { eventRules, interviewConfig, rivalryConfig } from './events.ts';
import { facilityConfig } from './facilities.ts';
import { goalConfig } from './goals.ts';
import { fitnessConfig, injuryConfig, suspensionConfig } from './incidents.ts';
import { managerConfig } from './manager.ts';
import { economyConfig, transferConfig } from './market.ts';
import { chemistryConfig, matchConfig } from './match.ts';
import { nationConfig } from './nations.ts';
import { playerConfig } from './player.ts';
import { scoutingConfig } from './scouting.ts';
import { squadPlanningConfig } from './squad-planning.ts';
import { trainingConfig } from './training.ts';
import { aiMarketConfig, negotiationConfig } from './transfers.ts';
import { worldConfig } from './world.ts';

export const gameBalanceConfig = {
  /** Erhöhen, sobald sich ein Wert ändert. Wird im Spielstand gespeichert. */
  version: 1,
  startingYear: 2026,
  world: worldConfig,
  nation: nationConfig,
  squadPlanning: squadPlanningConfig,
  player: playerConfig,
  development: developmentConfig,
  chemistry: chemistryConfig,
  manager: managerConfig,
  transfer: transferConfig,
  match: matchConfig,
  injury: injuryConfig,
  fitness: fitnessConfig,
  suspension: suspensionConfig,
  facilities: facilityConfig,
  goals: goalConfig,
  events: eventRules,
  interview: interviewConfig,
  rivalry: rivalryConfig,
  competition: competitionConfig,
  calendar: calendarConfig,
  economy: economyConfig,
  finance: financeConfig,
  negotiation: negotiationConfig,
  aiMarket: aiMarketConfig,
  scouting: scoutingConfig,
  training: trainingConfig,
} as const;

export type GameBalanceConfig = typeof gameBalanceConfig;

export * from './board.ts';
export * from './competition.ts';
export * from './development.ts';
export * from './events.ts';
export * from './facilities.ts';
export * from './goals.ts';
export * from './finance.ts';
export * from './incidents.ts';
export * from './manager.ts';
export * from './market.ts';
export * from './match.ts';
export * from './nations.ts';
export * from './player.ts';
export * from './scouting.ts';
export * from './squad-planning.ts';
export * from './training.ts';
export * from './transfers.ts';
export * from './world.ts';
