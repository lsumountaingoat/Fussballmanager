import type { Position } from '@fm/config';
import { groupBy } from './group.ts';
import type { WorldTables } from '@fm/engine';
import { ageOn } from './calendar-age.ts';
import { managerLevel, type Career } from './career.ts';

/**
 * Ansichten für die Oberfläche. Regel aus der Architektur, Abschnitt 6: kein Feld verrät das echte Potenzial.
 * Deshalb liest diese Datei `player_potential` nirgends.
 */
export interface SquadPlayerView {
  readonly playerId: number;
  readonly name: string;
  readonly age: number;
  readonly nation: string;
  readonly nationCode: string;
  readonly position: Position;
  readonly secondary: readonly Position[];
  readonly overall: number;
  readonly fitness: number;
  readonly morale: number;
  readonly role: string;
  readonly weeklySalary: number;
  readonly marketValue: number;
  readonly contractUntil: string;
  readonly isCaptain: boolean;
  readonly traits: readonly string[];
}

export interface ClubView {
  readonly clubId: number;
  readonly name: string;
  readonly shortName: string;
  readonly country: string;
  readonly region: string;
  readonly league: string;
  readonly leagueTier: number | null;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly crestSeed: string;
  readonly foundedYear: number;
  readonly reputation: number;
  readonly philosophy: string;
  readonly stadium: { readonly name: string; readonly capacity: number };
  readonly finance: { readonly balance: number; readonly debt: number; readonly transferBudget: number; readonly wageBudget: number; readonly wages: number; readonly status: string };
  readonly facilities: Readonly<Record<string, number>>;
  readonly objectives: readonly { readonly type: string; readonly targetValue: number | null }[];
  readonly rivals: readonly { readonly name: string; readonly origin: string; readonly intensity: number }[];
  readonly lastSeason: { readonly league: string; readonly position: number; readonly points: number; readonly outcome: string | null } | null;
  readonly honours: readonly { readonly year: number; readonly type: string; readonly description: string }[];
  readonly strengthRank: { readonly rank: number; readonly of: number } | null;
  readonly squad: readonly SquadPlayerView[];
  readonly youthCount: number;
}

export interface CareerView {
  readonly gameDate: string;
  readonly manager: { readonly name: string; readonly age: number; readonly nation: string; readonly profile: string; readonly reputation: number; readonly level: number; readonly skillPoints: number };
  readonly club: ClubView;
  readonly world: { readonly clubs: number; readonly players: number; readonly freeAgents: number; readonly newYouth: number };
  /** Vereinslose 18-Jährige, die diesen Sommer neu auf dem Markt sind. */
  readonly marketYouth: readonly MarketPlayerView[];
}

export interface MarketPlayerView { readonly playerId: number; readonly name: string; readonly age: number; readonly nation: string; readonly nationCode: string; readonly position: Position; readonly overall: number }

const POSITION_ORDER: readonly Position[] = ['TW', 'IV', 'LV', 'LAV', 'RV', 'RAV', 'ZDM', 'ZM', 'ZOM', 'LM', 'RM', 'LF', 'RF', 'ST'];

export function clubView(world: WorldTables, clubId: number, gameDate: string): ClubView {
  const club = world.club.find((c) => c.clubId === clubId)!;
  const country = new Map(world.country.map((c) => [c.countryId, c]));
  const league = world.league.find((l) => l.leagueId === club.leagueId);
  const players = new Map(world.player.map((p) => [p.playerId, p]));
  const states = new Map(world.player_state.map((s) => [s.playerId, s]));
  const secondary = groupBy(world.player_secondary_position, (s) => s.playerId);
  const traits = groupBy(world.player_trait, (t) => t.playerId);
  const contracts = world.contract.filter((c) => c.clubId === clubId && c.status === 'active');

  const squad = contracts.map((contract): SquadPlayerView => {
    const p = players.get(contract.playerId)!;
    const s = states.get(contract.playerId)!;
    const nation = country.get(p.nationalityId)!;
    return {
      playerId: p.playerId, name: `${p.firstName} ${p.lastName}`, age: ageOn(p.dateOfBirth, gameDate), nation: nation.name, nationCode: nation.code, position: p.primaryPosition,
      secondary: (secondary.get(p.playerId) ?? []).map((x) => x.position).sort((a, b) => POSITION_ORDER.indexOf(a) - POSITION_ORDER.indexOf(b)), overall: s.overall, fitness: Math.round(s.fitness), morale: Math.round(s.morale), role: contract.squadRole,
      weeklySalary: contract.weeklySalary, marketValue: s.marketValue, contractUntil: contract.endDate, isCaptain: club.captainId === p.playerId, traits: [...(traits.get(p.playerId) ?? [])].sort((a, b) => b.strength - a.strength || (a.trait < b.trait ? -1 : 1)).map((x) => x.trait),
    };
  });
  squad.sort((a, b) => POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position) || b.overall - a.overall || a.playerId - b.playerId);

  const finance = world.club_finance.find((f) => f.clubId === clubId)!;
  const staffWages = world.staff.filter((s) => s.clubId === clubId).reduce((sum, s) => sum + s.weeklySalary, 0);
  const stadium = world.stadium.find((s) => s.clubId === clubId)!;
  const currentSeason = world.season.find((s) => s.status === 'active')!.seasonId;
  const previous = world.final_standing.find((f) => f.clubId === clubId && world.competition_season.find((s) => s.competitionSeasonId === f.competitionSeasonId)!.seasonId === currentSeason - 1);
  const previousCompetition = previous && world.competition.find((c) => c.competitionId === world.competition_season.find((s) => s.competitionSeasonId === previous.competitionSeasonId)!.competitionId)!;

  return {
    clubId, name: club.name, shortName: club.shortName, country: country.get(club.countryId)!.name, region: world.region.find((r) => r.regionId === club.regionId)!.name,
    league: league?.name ?? 'Reservepool', leagueTier: league?.divisionLevel ?? null, primaryColor: club.primaryColor, secondaryColor: club.secondaryColor, crestSeed: club.crestSeed,
    foundedYear: club.foundedYear, reputation: club.reputation, philosophy: club.philosophy, stadium: { name: stadium.name, capacity: stadium.capacity },
    finance: { balance: finance.balance, debt: finance.debt, transferBudget: finance.transferBudget, wageBudget: finance.wageBudget, wages: contracts.reduce((sum, c) => sum + c.weeklySalary, 0) + staffWages, status: finance.status },
    facilities: Object.fromEntries(world.club_facility.filter((f) => f.clubId === clubId).map((f) => [f.facilityType, f.level])),
    objectives: world.club_objective.filter((o) => o.clubId === clubId && o.seasonId === currentSeason).sort((a, b) => b.importance - a.importance || a.objectiveId - b.objectiveId).map(({ type, targetValue }) => ({ type, targetValue })),
    rivals: world.club_rivalry.filter((r) => r.clubAId === clubId || r.clubBId === clubId).sort((a, b) => b.intensity - a.intensity)
      .map((r) => ({ name: world.club.find((c) => c.clubId === (r.clubAId === clubId ? r.clubBId : r.clubAId))!.name, origin: r.origin, intensity: r.intensity })),
    lastSeason: previous ? { league: previousCompetition!.name, position: previous.position, points: previous.points, outcome: previous.outcome } : null,
    honours: world.club_honour.filter((h) => h.clubId === clubId).sort((a, b) => b.seasonYear - a.seasonYear || a.honourId - b.honourId).map((h) => ({ year: h.seasonYear, type: h.type, description: h.description })),
    strengthRank: strengthRank(world, clubId, states),
    squad, youthCount: world.player.filter((p) => p.careerStatus === 'youth' && p.youthClubId === clubId).length,
  };
}

function strengthRank(world: WorldTables, clubId: number, states: ReadonlyMap<number, { overall: number }>): { rank: number; of: number } | null {
  const leagueId = world.club.find((c) => c.clubId === clubId)!.leagueId;
  if (leagueId === null) return null;
  const peers = world.club.filter((c) => c.leagueId === leagueId).map((c) => c.clubId);
  const contracts = groupBy(world.contract.filter((c) => c.status === 'active'), (c) => c.clubId);
  const value = (id: number): number => {
    const squad = contracts.get(id) ?? [];
    return squad.reduce((sum, c) => sum + states.get(c.playerId)!.overall, 0) / squad.length;
  };
  const own = value(clubId);
  return { rank: 1 + peers.filter((id) => value(id) > own).length, of: peers.length };
}

/** Ohne Verein zeigt die Ansicht den letzten Verein des Managers. */
function lastClubOf(world: WorldTables, managerId: number): number {
  const ended = world.manager_tenure.filter((t) => t.managerId === managerId && t.endDate !== null).sort((a, b) => (a.endDate! < b.endDate! ? 1 : -1));
  return ended[0]?.clubId ?? world.club[0]!.clubId;
}

export function careerView(career: Career, gameDate: string): CareerView {
  const { world, managerId, clubId } = career;
  const manager = world.manager.find((m) => m.managerId === managerId)!;
  const country = new Map(world.country.map((c) => [c.countryId, c]));
  const states = new Map(world.player_state.map((s) => [s.playerId, s]));
  const season = world.season.find((s) => s.status === 'active')!.seasonId;
  const newcomers = new Set(world.market_youth.filter((m) => m.seasonId === season).map((m) => m.playerId));
  const visible = world.player.filter((p) => p.careerStatus !== 'future' && p.careerStatus !== 'abroad');
  return {
    gameDate,
    manager: {
      name: `${manager.firstName} ${manager.lastName}`, age: ageOn(manager.dateOfBirth, gameDate), nation: country.get(manager.nationalityId)!.name, profile: manager.startProfile!, reputation: Math.round(manager.reputation),
      ...managerLevel(manager.totalXp),
    },
    club: clubView(world, clubId || lastClubOf(world, managerId), gameDate),
    world: { clubs: world.club.length, players: visible.length, freeAgents: visible.filter((p) => p.careerStatus === 'free_agent').length, newYouth: newcomers.size },
    marketYouth: world.player.filter((p) => newcomers.has(p.playerId) && p.careerStatus === 'free_agent').map((p) => {
      const nation = country.get(p.nationalityId)!;
      return { playerId: p.playerId, name: `${p.firstName} ${p.lastName}`, age: ageOn(p.dateOfBirth, gameDate), nation: nation.name, nationCode: nation.code, position: p.primaryPosition, overall: states.get(p.playerId)!.overall };
    }).sort((a, b) => b.overall - a.overall || a.playerId - b.playerId),
  };
}
