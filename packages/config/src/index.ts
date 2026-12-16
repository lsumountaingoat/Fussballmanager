/** Einzige Quelle für Balancing-Werte. Keine Engine und keine Oberfläche definiert eigene Spielkonstanten. */
import { calendarConfig, competitionConfig } from './competition.ts';
import { developmentConfig } from './development.ts';
import { eventConfig, injuryConfig } from './incidents.ts';
import { managerConfig } from './manager.ts';
import { economyConfig, transferConfig } from './market.ts';
import { chemistryConfig, matchConfig } from './match.ts';
import { nationConfig } from './nations.ts';
import { playerConfig } from './player.ts';
import { worldConfig } from './world.ts';

export const gameBalanceConfig = {
  /** Erhöhen, sobald sich ein Wert ändert. Wird im Spielstand gespeichert. */
  version: 1,
  startingYear: 2026,
  world: worldConfig,
  nation: nationConfig,
  player: playerConfig,
  development: developmentConfig,
  chemistry: chemistryConfig,
  manager: managerConfig,
  transfer: transferConfig,
  match: matchConfig,
  injury: injuryConfig,
  event: eventConfig,
  competition: competitionConfig,
  calendar: calendarConfig,
  economy: economyConfig,
} as const;

export type GameBalanceConfig = typeof gameBalanceConfig;

export * from './competition.ts';
export * from './development.ts';
export * from './incidents.ts';
export * from './manager.ts';
export * from './market.ts';
export * from './match.ts';
export * from './nations.ts';
export * from './player.ts';
export * from './world.ts';
