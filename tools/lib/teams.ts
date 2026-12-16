/** Künstliche Teams mit genau festgelegter Stärke, für Messungen und Tests. */
import { FORMATION_SLOTS, NATIONS, type Position } from '@fm/config';
import { createRng, generateWorld, NameFactory, PlayerFactory, type Attributes, type MatchPlayer, type MatchTeam, type Tactic } from '@fm/engine';

const world = generateWorld('teams');
const factory = new PlayerFactory(world, new NameFactory(createRng('teams', 'names'), world.player.map((p) => `${p.firstName} ${p.lastName}`)));
const nation = NATIONS.find((n) => n.key === 'germany')!;
const nationId = world.country.find((c) => c.key === 'germany')!.countryId;
const BENCH: readonly Position[] = ['TW', 'IV', 'LV', 'RV', 'ZDM', 'ZM', 'LF', 'RF', 'ST'];

export const NEUTRAL_TACTIC: Tactic = { formation: '4-4-2', style: 'balanced', mentality: 'balanced', instructions: { pressing: 50, defensiveLine: 50, directness: 50, tempo: 50, width: 50 } };

let counter = 0;
export function createPlayer(position: Position, overall: number, overrides: Partial<MatchPlayer> = {}): MatchPlayer {
  const rng = createRng('teams', 'player', counter++);
  const id = factory.create({ nation, nationId, regionId: null, age: 25, position, overall, potential: overall, careerStatus: 'free_agent', youthClubId: null, appearsOn: '2026-07-01', ageOn: '2026-07-01', generationKey: `t${counter}`, contractMonths: 0 }, rng);
  const { playerId: _, ...attributes } = world.player_attributes.at(-1)!;
  return { playerId: id, primary: position, secondary: [], attributes: attributes as Attributes, overall: world.player_state.at(-1)!.overall, fitness: 100, morale: 58, form: 50, age: 25, injuryProneness: 40, ...overrides };
}

export function createTeam(clubId: number, strength: number, tactic: Partial<Tactic> = {}, team: Partial<MatchTeam> = {}): MatchTeam {
  const full = { ...NEUTRAL_TACTIC, ...tactic };
  return {
    clubId, tactic: full, chemistry: 60, familiarity: 60, medicalLevel: 5, tacticalRisk: 50, aiCoach: true,
    lineup: FORMATION_SLOTS[full.formation].map((position) => ({ position, player: createPlayer(position, strength) })), bench: BENCH.map((p) => createPlayer(p, strength - 4)), ...team,
  };
}
