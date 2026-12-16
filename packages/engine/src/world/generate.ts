import { gameBalanceConfig } from '@fm/config';
import { createRng } from '../core/rng.ts';
import { createClubs, createFinances, createFrame, type ClubDraft } from './clubs.ts';
import { createHistory } from './history.ts';
import { emptyWorld, type WorldTables } from './model.ts';
import { NameFactory } from './names.ts';
import { PlayerFactory } from './player-factory.ts';
import { createAcademies, createClubSeason, createOutsidePlayers, createSquads, createStaff } from './squads.ts';

/**
 * Erzeugt die komplette Ausgangswelt. Gleicher Seed und gleiche Version ergeben immer dieselbe Welt.
 * Reihenfolge nach Database-Spec 11.1; jeder Abschnitt hat seinen eigenen Zufallsstrom.
 */
export function generateWorld(worldSeed: string): WorldTables {
  const startYear = gameBalanceConfig.startingYear;
  const world = emptyWorld();
  createFrame(world, startYear);
  const drafts: ClubDraft[] = createClubs(world, worldSeed, createRng(worldSeed, 'clubs'));
  const names = new NameFactory(createRng(worldSeed, 'names'));
  const players = new PlayerFactory(world, names);
  const ctx = { world, seed: worldSeed, startYear, players };
  createSquads(ctx, drafts);
  createAcademies(ctx, drafts);
  createOutsidePlayers(ctx);
  createStaff(world, drafts, names, startYear, createRng(worldSeed, 'staff'));
  createFinances(world, drafts);
  createHistory(world, drafts, startYear, names, createRng(worldSeed, 'history'));
  createClubSeason(world, drafts, startYear, createRng(worldSeed, 'club-season'));
  return world;
}
