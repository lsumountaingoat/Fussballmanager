import { captainChangeEffect } from '../simulation/training.ts';
import { FORMATION_SLOTS, FORMATIONS, matchConfig, MENTALITIES, STYLES, type Formation, type Mentality, type PlayingStyle } from '@fm/config';
import { assign, fitnessFactor, overallAt, round, type Instructions } from '@fm/engine';
import { forgetTactic, matchPlayer } from '../simulation/match-day.ts';
import type { SimulationContext } from '../simulation/context.ts';

/** Meldung, die der Spieler direkt sieht. */
export class PlayError extends Error {}

export interface TacticChange {
  readonly formation?: Formation;
  readonly style?: PlayingStyle;
  readonly mentality?: Mentality;
  readonly instructions?: Partial<Instructions>;
}

const INSTRUCTION_KEYS = ['pressing', 'defensiveLine', 'directness', 'tempo', 'width'] as const;

/** Spieler, die zum eigenen Verein gehören. */
export function ownSquad(sim: SimulationContext): Set<number> {
  return new Set((sim.store.squad.get(sim.userClubId) ?? []).map((c) => c.playerId));
}

/** Ändert Formation, Spielstil, Mentalität und Anweisungen. Ein Formationswechsel ordnet die Startelf neu zu. */
export function changeTactic(sim: SimulationContext, change: TacticChange): void {
  const clubId = sim.userClubId;
  const row = sim.store.world.club_tactic.find((t) => t.clubId === clubId);
  if (!row) throw new PlayError('Ohne Verein gibt es keine Taktik.');
  if (change.formation !== undefined && !FORMATIONS.includes(change.formation)) throw new PlayError('Diese Formation gibt es nicht.');
  if (change.style !== undefined && !STYLES.includes(change.style)) throw new PlayError('Diesen Spielstil gibt es nicht.');
  if (change.mentality !== undefined && !MENTALITIES.includes(change.mentality)) throw new PlayError('Diese Mentalität gibt es nicht.');
  const instructions = { ...(JSON.parse(row.instructions) as Instructions) };
  for (const key of INSTRUCTION_KEYS) {
    const value = change.instructions?.[key];
    if (value === undefined) continue;
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new PlayError('Anweisungen liegen zwischen 0 und 100.');
    instructions[key] = Math.round(value);
  }
  const before = row.formation as Formation;
  row.formation = change.formation ?? row.formation;
  row.style = change.style ?? row.style;
  row.mentality = change.mentality ?? row.mentality;
  row.instructions = JSON.stringify(instructions);
  sim.store.touch('club_tactic', row);
  forgetTactic(sim, clubId);
  if (row.formation !== before) {
    ensureFamiliarity(sim, clubId, row.formation as Formation);
    reassign(sim, row.formation as Formation);
  }
}

function ensureFamiliarity(sim: SimulationContext, clubId: number, formation: Formation): void {
  if (sim.store.world.tactic_familiarity.some((f) => f.clubId === clubId && f.formation === formation)) return;
  sim.store.insert('tactic_familiarity', { clubId, formation, value: 20 + (clubId === sim.userClubId ? sim.effects.newFormationStart : 0) });
}

/** Behält dieselben elf Spieler, verteilt sie aber auf die Plätze der neuen Formation. */
function reassign(sim: SimulationContext, formation: Formation): void {
  const slots = savedSlots(sim);
  if (slots.length === 0) return;
  const starters = slots.filter((s) => s.slot <= 11).map((s) => matchPlayer(sim, s.playerId));
  const bench = slots.filter((s) => s.slot > 11).map((s) => s.playerId);
  const positions = FORMATION_SLOTS[formation];
  const cost = positions.map((position) => starters.map((p) => -round(overallAt(p, position) * fitnessFactor(p.fitness), 4)));
  const chosen = assign(cost);
  const ordered = positions.map((_, i) => (chosen[i] === undefined ? undefined : starters[chosen[i]!]?.playerId));
  writeSlots(sim, ordered.filter((id): id is number => id !== undefined), bench);
}

export const savedSlots = (sim: SimulationContext) => sim.store.world.lineup_slot.filter((l) => l.clubId === sim.userClubId).sort((a, b) => a.slot - b.slot);

/**
 * Legt die Aufstellung fest: genau elf Startspieler in der Reihenfolge der Formation (Torwart zuerst) und bis zu neun auf der Bank.
 * Ungeeignete Positionen sind erlaubt und führen zu Warnungen, nicht zu Fehlern.
 */
export function setLineup(sim: SimulationContext, starters: readonly number[], bench: readonly number[]): void {
  const squad = ownSquad(sim);
  if (starters.length !== 11) throw new PlayError('Die Startelf braucht genau elf Spieler.');
  if (bench.length > matchConfig.benchSize) throw new PlayError(`Auf die Bank passen höchstens ${matchConfig.benchSize} Spieler.`);
  const all = [...starters, ...bench];
  if (new Set(all).size !== all.length) throw new PlayError('Jeder Spieler darf nur einmal vorkommen.');
  for (const id of all) if (!squad.has(id)) throw new PlayError('Ein Spieler gehört nicht zu deinem Kader.');
  writeSlots(sim, starters, bench);
}

function writeSlots(sim: SimulationContext, starters: readonly number[], bench: readonly number[]): void {
  const clubId = sim.userClubId;
  const formation = sim.store.world.club_tactic.find((t) => t.clubId === clubId)!.formation as Formation;
  const positions = FORMATION_SLOTS[formation];
  // Zuerst löschen, dann neu schreiben: Spieler und Plätze sind je einmalig, ein Tausch würde sonst kurz doppelt belegt.
  sim.store.deleteWhere('lineup_slot', (l) => l.clubId === clubId);
  [...starters, ...bench].forEach((playerId, i) => sim.store.insert('lineup_slot', { clubId, slot: i + 1, playerId, position: i < 11 ? positions[i]! : null, duties: null }));
}

/** Zurück zur Automatik: Der Assistent stellt vor jedem Spiel selbst auf. */
export function useAutomaticLineup(sim: SimulationContext): void {
  sim.store.deleteWhere('lineup_slot', (l) => l.clubId === sim.userClubId);
}

export function setCaptain(sim: SimulationContext, playerId: number): void {
  if (!ownSquad(sim).has(playerId)) throw new PlayError('Ein Spieler gehört nicht zu deinem Kader.');
  const club = sim.store.club.get(sim.userClubId)!;
  if (club.captainId === playerId) return;
  const old = club.captainId;
  club.captainId = playerId;
  captainChangeEffect(sim, old, playerId);
  sim.store.touch('club', club);
}
