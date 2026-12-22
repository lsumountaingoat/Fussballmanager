import { ATTRIBUTES, competitionConfig, GOALKEEPING, LEAGUES, MENTAL, PHYSICAL, TECHNICAL, type Attribute, type Formation, type Position } from '@fm/config';
import { goalViews } from '../simulation/goals.ts';
import { eventView, type EventView } from '../simulation/events.ts';
import { allocateInternationalSlots, xpForNextLevel, type MatchRow, type StageRow, type TableRow } from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import { managerLevel } from '../career.ts';
import { standingOf } from '../simulation/competitions.ts';
import { countryRanking, groupTable } from '../simulation/international.ts';
import { postMessage } from '../simulation/messages.ts';
import type { SimulationContext } from '../simulation/context.ts';
import { savedSlots } from './commands.ts';
import { shownValue } from './market.ts';
import {
  availability, clubTag, leaguePosition, lineupPlayer, lineupView, lineupWarnings, nextUserMatch, playerName, recentForm, tacticView,
  type ClubTag, type FormEntry, type LineupView, type TacticView,
} from './matchday.ts';

const POSITION_ORDER: readonly Position[] = ['TW', 'IV', 'LV', 'LAV', 'RV', 'RAV', 'ZDM', 'ZM', 'ZOM', 'LM', 'RM', 'LF', 'RF', 'ST'];
const round1 = (x: number): number => Math.round(x * 10) / 10;
const competitionOf = (sim: SimulationContext, competitionSeasonId: number) => {
  const entry = sim.store.world.competition_season.find((s) => s.competitionSeasonId === competitionSeasonId)!;
  return sim.store.world.competition.find((c) => c.competitionId === entry.competitionId)!;
};

// ─────────── Dashboard ───────────

export interface Task { readonly level: 'info' | 'warning' | 'danger'; readonly text: string; readonly target: string }
export interface ResultView { readonly matchId: number; readonly date: string; readonly competition: string; readonly home: string; readonly away: string; readonly score: string; readonly mine: 'S' | 'U' | 'N' | null; readonly homeId: number; readonly awayId: number }

export interface DashboardView {
  readonly date: string;
  readonly club: ClubTag & { readonly league: string; readonly position: ReturnType<typeof leaguePosition>; readonly reputation: number };
  readonly manager: { readonly name: string; readonly level: number; readonly xpInLevel: number; readonly xpForNext: number; readonly reputation: number };
  readonly next: { readonly matchId: number; readonly date: string; readonly daysAway: number; readonly competition: string; readonly stage: string; readonly home: boolean; readonly opponent: ClubTag & { readonly position: ReturnType<typeof leaguePosition>; readonly form: readonly FormEntry[] }; readonly myForm: readonly FormEntry[] } | null;
  readonly table: readonly TableLine[];
  readonly results: readonly ResultView[];
  readonly tasks: readonly Task[];
  readonly messages: readonly MessageView[];
  readonly finance: { readonly balance: number; readonly wageBudget: number; readonly wages: number; readonly status: string };
  readonly squadCondition: { readonly morale: number; readonly fitness: number; readonly injured: number; readonly suspended: number };
  readonly objectives: readonly { readonly type: string; readonly targetValue: number | null; readonly status: string }[];
}

export interface TableLine { readonly position: number; readonly club: ClubTag; readonly played: number; readonly wins: number; readonly draws: number; readonly losses: number; readonly goalsFor: number; readonly goalsAgainst: number; readonly points: number; readonly mine: boolean }

function xpInLevel(totalXp: number, level: number): number {
  let spent = 0;
  for (let l = 1; l < level; l++) spent += xpForNextLevel(l);
  return totalXp - spent;
}

const daysBetween = (a: string, b: string): number => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function dashboardView(sim: SimulationContext, managerId: number): DashboardView {
  const { world } = sim.store;
  const club = sim.store.club.get(sim.userClubId)!;
  const manager = world.manager.find((m) => m.managerId === managerId)!;
  const level = managerLevel(manager.totalXp);
  const next = nextUserMatch(sim);
  const opponentId = next ? (next.homeClubId === sim.userClubId ? next.awayClubId : next.homeClubId) : 0;
  const squad = sim.store.squad.get(sim.userClubId) ?? [];
  const states = squad.map((c) => sim.store.state.get(c.playerId)!);
  const finance = world.club_finance.find((f) => f.clubId === sim.userClubId)!;
  const staffWages = world.staff.filter((s) => s.clubId === sim.userClubId).reduce((sum, s) => sum + s.weeklySalary, 0);
  const league = world.league.find((l) => l.leagueId === club.leagueId);
  return {
    date: sim.date,
    club: { ...clubTag(sim, club.clubId), league: league?.name ?? 'Reservepool', position: leaguePosition(sim, club.clubId), reputation: club.reputation },
    manager: { name: `${manager.firstName} ${manager.lastName}`, level: level.level, xpInLevel: xpInLevel(manager.totalXp, level.level), xpForNext: xpForNextLevel(level.level), reputation: Math.round(manager.reputation) },
    next: next ? {
      matchId: next.matchId, date: next.matchDate, daysAway: daysBetween(sim.date, next.matchDate), competition: competitionOf(sim, next.competitionSeasonId).name, stage: sim.stages.get(next.stageId)!.name, home: next.homeClubId === sim.userClubId,
      opponent: { ...clubTag(sim, opponentId), position: leaguePosition(sim, opponentId), form: recentForm(sim, opponentId) }, myForm: recentForm(sim, sim.userClubId),
    } : null,
    table: tableAround(sim, 5),
    results: recentResults(sim, sim.userClubId, 5),
    tasks: tasksOf(sim),
    messages: inboxMessages(sim).slice(0, 4),
    finance: { balance: finance.balance, wageBudget: finance.wageBudget, wages: squad.reduce((sum, c) => sum + c.weeklySalary, 0) + staffWages, status: finance.status },
    squadCondition: {
      morale: states.length === 0 ? 0 : Math.round(states.reduce((sum, s) => sum + s.morale, 0) / states.length),
      fitness: states.length === 0 ? 0 : Math.round(states.reduce((sum, s) => sum + s.fitness, 0) / states.length),
      injured: squad.filter((c) => sim.injuries.has(c.playerId)).length,
      suspended: squad.filter((c) => (sim.suspensions.get(c.playerId) ?? []).some((s) => s.matchesRemaining > 0)).length,
    },
    objectives: world.club_objective.filter((o) => o.clubId === sim.userClubId && o.seasonId === sim.seasonId).sort((a, b) => b.importance - a.importance || a.objectiveId - b.objectiveId).map((o) => ({ type: o.type, targetValue: o.targetValue, status: o.status })),
  };
}

function tableLines(sim: SimulationContext, rows: readonly TableRow[]): TableLine[] {
  return rows.map((r) => ({ position: r.position, club: clubTag(sim, r.clubId), played: r.matchesPlayed, wins: r.wins, draws: r.draws, losses: r.losses, goalsFor: r.goalsFor, goalsAgainst: r.goalsAgainst, points: r.points, mine: r.clubId === sim.userClubId }));
}

function tableAround(sim: SimulationContext, count: number): TableLine[] {
  const league = sim.leagueOf(sim.userClubId);
  if (!league) return [];
  const rows = standingOf(sim, league);
  const index = rows.findIndex((r) => r.clubId === sim.userClubId);
  const start = Math.max(0, Math.min(rows.length - count, index - Math.floor(count / 2)));
  return tableLines(sim, rows.slice(start, start + count));
}

export function recentResults(sim: SimulationContext, clubId: number, count: number): ResultView[] {
  return sim.store.world.match.filter((m) => m.status === 'played' && (m.homeClubId === clubId || m.awayClubId === clubId))
    .sort((a, b) => (a.matchDate < b.matchDate ? 1 : a.matchDate > b.matchDate ? -1 : b.matchId - a.matchId)).slice(0, count).map((m) => resultView(sim, m, clubId));
}

function resultView(sim: SimulationContext, m: MatchRow, clubId: number | null): ResultView {
  const home = m.homeClubId === clubId;
  const own = clubId === null ? 0 : (home ? m.homeGoals : m.awayGoals)!;
  const against = clubId === null ? 0 : (home ? m.awayGoals : m.homeGoals)!;
  const penalty = clubId === null || m.homePenalties === null ? 0 : (home ? m.homePenalties - m.awayPenalties! : m.awayPenalties! - m.homePenalties);
  const score = m.homeGoals === null ? '–' : `${m.homeGoals}:${m.awayGoals}${m.homePenalties !== null ? ` (${m.homePenalties}:${m.awayPenalties} n. E.)` : m.wentToExtraTime ? ' n. V.' : ''}`;
  return {
    matchId: m.matchId, date: m.matchDate, competition: competitionOf(sim, m.competitionSeasonId).name, home: sim.store.club.get(m.homeClubId)!.shortName, away: sim.store.club.get(m.awayClubId)!.shortName, score,
    mine: clubId === null || m.homeGoals === null ? null : own > against || penalty > 0 ? 'S' : own < against || penalty < 0 ? 'N' : 'U', homeId: m.homeClubId, awayId: m.awayClubId,
  };
}

/** Dinge, die der Manager erledigen oder wissen sollte. Nur was die Spiellogik wirklich kennt. */
export function tasksOf(sim: SimulationContext): Task[] {
  const tasks: Task[] = [];
  const squad = sim.store.squad.get(sim.userClubId) ?? [];
  const top = [...squad].sort((a, b) => sim.store.state.get(b.playerId)!.overall - sim.store.state.get(a.playerId)!.overall).slice(0, 14).map((c) => c.playerId);
  for (const id of top) {
    const a = availability(sim, id, null);
    if (a.status === 'injured') tasks.push({ level: 'danger', text: `${playerName(sim, id)} fällt aus (${a.note}).`, target: `player:${id}` });
    else if (a.status === 'suspended') tasks.push({ level: 'warning', text: `${playerName(sim, id)} ist gesperrt (${a.note}).`, target: `player:${id}` });
  }
  const next = nextUserMatch(sim);
  if (next) {
    const days = daysBetween(sim.date, next.matchDate);
    if (days <= 1) tasks.push({ level: 'info', text: days === 0 ? 'Heute ist Spieltag.' : 'Morgen ist Spieltag. Prüfe die Aufstellung.', target: 'tactics' });
    for (const warning of lineupWarnings(lineupView(sim, null)).slice(0, 2)) if (savedSlots(sim).length > 0) tasks.push({ level: 'warning', text: warning, target: 'tactics' });
  }
  const expiring = squad.filter((c) => c.endDate <= `${sim.seasonId + 1}-06-30`).length;
  if (expiring > 0) tasks.push({ level: 'info', text: `${expiring} Verträge laufen am Saisonende aus.`, target: 'squad' });
  const low = squad.filter((c) => sim.store.state.get(c.playerId)!.morale < 35).length;
  if (low >= 3) tasks.push({ level: 'warning', text: `Bei ${low} Spielern ist die Moral schlecht.`, target: 'squad' });
  return tasks.slice(0, 8);
}

// ─────────── Inbox ───────────

export interface MessageView { readonly messageId: number; readonly category: string; readonly sender: string; readonly subject: string; readonly body: string; readonly date: string; readonly importance: 1 | 2 | 3; readonly read: boolean; readonly playerId: number | null; readonly event: EventView | null }

function eventOf(sim: SimulationContext, eventId: number): EventView | null {
  const e = sim.store.world.event.find((x) => x.eventId === eventId);
  return e ? eventView(e) : null;
}

export function inboxMessages(sim: SimulationContext): MessageView[] {
  return sim.store.world.inbox_message.filter((m) => m.clubId === sim.userClubId || m.clubId === null)
    .sort((a, b) => (a.sentOn < b.sentOn ? 1 : a.sentOn > b.sentOn ? -1 : b.messageId - a.messageId))
    .map((m) => ({ messageId: m.messageId, category: m.category, sender: m.sender, subject: m.subject, body: m.body, date: m.sentOn, importance: m.importance, read: m.readOn !== null, playerId: m.playerId, event: m.eventId !== null ? eventOf(sim, m.eventId) : null }));
}

export { postMessage };

// ─────────── Kader und Spielerprofil ───────────

export interface SquadRow {
  readonly playerId: number; readonly name: string; readonly age: number; readonly nation: string; readonly nationCode: string; readonly position: Position; readonly secondary: readonly Position[];
  readonly overall: number; readonly fitness: number; readonly morale: number; readonly form: number; readonly marketValue: number; readonly weeklySalary: number; readonly contractUntil: string;
  readonly role: string; readonly isCaptain: boolean; readonly status: 'ok' | 'injured' | 'suspended' | 'tired'; readonly note: string | null;
  readonly appearances: number; readonly goals: number; readonly assists: number; readonly averageRating: number | null; readonly inLineup: 'start' | 'bench' | null;
}

export function squadView(sim: SimulationContext): { readonly players: readonly SquadRow[]; readonly youth: number } {
  const club = sim.store.club.get(sim.userClubId)!;
  const slots = new Map(savedSlots(sim).map((l) => [l.playerId, l.slot <= 11 ? 'start' as const : 'bench' as const]));
  const players = (sim.store.squad.get(sim.userClubId) ?? []).map((contract): SquadRow => {
    const p = sim.store.player.get(contract.playerId)!;
    const s = sim.store.state.get(contract.playerId)!;
    const nation = sim.store.world.country.find((c) => c.countryId === p.nationalityId)!;
    const a = availability(sim, contract.playerId, null);
    const stats = seasonTotals(sim, contract.playerId);
    return {
      playerId: p.playerId, name: playerName(sim, p.playerId), age: ageOn(p.dateOfBirth, sim.date), nation: nation.name, nationCode: nation.code, position: p.primaryPosition,
      secondary: [...(sim.store.secondary.get(p.playerId) ?? [])].sort((x, y) => POSITION_ORDER.indexOf(x) - POSITION_ORDER.indexOf(y)), overall: s.overall, fitness: Math.round(s.fitness), morale: Math.round(s.morale), form: Math.round(s.form),
      marketValue: s.marketValue, weeklySalary: contract.weeklySalary, contractUntil: contract.endDate, role: contract.squadRole, isCaptain: club.captainId === p.playerId, status: a.status, note: a.note,
      appearances: stats.appearances, goals: stats.goals, assists: stats.assists, averageRating: stats.appearances === 0 ? null : round1(stats.ratingSum / stats.appearances), inLineup: slots.get(p.playerId) ?? null,
    };
  }).sort((a, b) => POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position) || b.overall - a.overall || a.playerId - b.playerId);
  return { players, youth: sim.store.world.player.filter((p) => p.careerStatus === 'youth' && p.youthClubId === sim.userClubId).length };
}

function seasonTotals(sim: SimulationContext, playerId: number): { appearances: number; goals: number; assists: number; ratingSum: number; minutes: number; yellow: number; red: number } {
  const t = { appearances: 0, goals: 0, assists: 0, ratingSum: 0, minutes: 0, yellow: 0, red: 0 };
  for (const s of sim.store.world.player_season_stats) {
    if (s.playerId !== playerId || s.seasonId !== sim.seasonId) continue;
    t.appearances += s.appearances; t.goals += s.goals; t.assists += s.assists; t.ratingSum += s.ratingSum; t.minutes += s.minutesPlayed; t.yellow += s.yellowCards; t.red += s.redCards;
  }
  return t;
}

export interface PlayerProfile {
  readonly playerId: number; readonly name: string; readonly age: number; readonly birthDate: string; readonly nation: string; readonly nationCode: string; readonly foot: string; readonly height: number;
  readonly position: Position; readonly secondary: readonly Position[]; readonly overall: number; readonly marketValue: number;
  readonly club: ClubTag | null; readonly own: boolean; readonly status: string; readonly note: string | null;
  readonly condition: { readonly fitness: number; readonly morale: number; readonly form: number };
  readonly traits: readonly string[];
  /** Karriereziele, nur bei eigenen Spielern. */
  readonly goals: readonly { readonly type: string; readonly priority: number; readonly state: 'met' | 'unmet' | 'neutral' }[] | null;
  readonly contract: { readonly weeklySalary: number; readonly start: string; readonly end: string; readonly role: string; readonly releaseClause: number | null; readonly signingBonus: number; readonly appearanceBonus: number; readonly goalBonus: number } | null;
  /** Nur für eigene Spieler. Bei fremden Spielern bleibt die Liste leer, bis Scouting Berichte liefert (Etappe 5). */
  readonly attributes: readonly { readonly group: 'technical' | 'mental' | 'physical' | 'goalkeeping'; readonly attribute: Attribute; readonly value: number }[] | null;
  readonly seasonStats: readonly { readonly competition: string; readonly appearances: number; readonly starts: number; readonly minutes: number; readonly goals: number; readonly assists: number; readonly yellow: number; readonly red: number; readonly rating: number | null }[];
  readonly recent: readonly { readonly date: string; readonly opponent: string; readonly rating: number; readonly goals: number; readonly assists: number; readonly minutes: number }[];
  readonly development: readonly { readonly season: number; readonly overall: number }[];
  readonly career: readonly { readonly date: string; readonly type: string; readonly description: string }[];
  readonly injuries: readonly { readonly type: string; readonly from: string; readonly to: string; readonly active: boolean }[];
}

const GROUP_OF = new Map<Attribute, 'technical' | 'mental' | 'physical' | 'goalkeeping'>([
  ...TECHNICAL.map((a): [Attribute, 'technical'] => [a, 'technical']), ...MENTAL.map((a): [Attribute, 'mental'] => [a, 'mental']),
  ...PHYSICAL.map((a): [Attribute, 'physical'] => [a, 'physical']), ...GOALKEEPING.map((a): [Attribute, 'goalkeeping'] => [a, 'goalkeeping']),
]);

export function playerProfile(sim: SimulationContext, playerId: number): PlayerProfile | null {
  const p = sim.store.player.get(playerId);
  const s = sim.store.state.get(playerId);
  if (!p || !s) return null;
  const contract = sim.store.contractOf.get(playerId) ?? null;
  const own = contract?.clubId === sim.userClubId;
  const nation = sim.store.world.country.find((c) => c.countryId === p.nationalityId)!;
  const a = availability(sim, playerId, null);
  const attributes = sim.store.attributes.get(playerId)!;
  const stats = sim.store.world.player_season_stats.filter((x) => x.playerId === playerId && x.seasonId === sim.seasonId);
  const competitions = new Map(sim.store.world.competition.map((c) => [c.competitionId, c.name]));
  const played = sim.store.world.player_match_stats.filter((x) => x.playerId === playerId);
  const matches = new Map(sim.store.world.match.map((m) => [m.matchId, m]));
  return {
    playerId, name: playerName(sim, playerId), age: ageOn(p.dateOfBirth, sim.date), birthDate: p.dateOfBirth, nation: nation.name, nationCode: nation.code, foot: p.preferredFoot, height: p.heightCm,
    position: p.primaryPosition, secondary: sim.store.secondary.get(playerId) ?? [], overall: s.overall, marketValue: shownValue(sim, playerId),
    club: contract ? clubTag(sim, contract.clubId) : p.youthClubId !== null ? clubTag(sim, p.youthClubId) : null, own, status: a.status, note: a.note,
    condition: { fitness: Math.round(s.fitness), morale: Math.round(s.morale), form: Math.round(s.form) },
    traits: [...sim.store.world.player_trait.filter((t) => t.playerId === playerId)].sort((x, y) => y.strength - x.strength || (x.trait < y.trait ? -1 : 1)).map((t) => t.trait),
    goals: own ? goalViews(sim, playerId) : null,
    contract: contract ? { weeklySalary: contract.weeklySalary, start: contract.startDate, end: contract.endDate, role: contract.squadRole, releaseClause: contract.releaseClause, signingBonus: contract.signingBonus, appearanceBonus: contract.appearanceBonus, goalBonus: contract.goalBonus } : null,
    attributes: own ? ATTRIBUTES.map((attribute) => ({ group: GROUP_OF.get(attribute)!, attribute, value: Math.round(attributes[attribute]) })) : null,
    seasonStats: stats.map((x) => ({ competition: competitions.get(x.competitionId) ?? '', appearances: x.appearances, starts: x.starts, minutes: x.minutesPlayed, goals: x.goals, assists: x.assists, yellow: x.yellowCards, red: x.redCards, rating: x.appearances === 0 ? null : round1(x.ratingSum / x.appearances) })),
    recent: played.map((x) => ({ x, m: matches.get(x.matchId) })).filter((x): x is { x: typeof x.x; m: MatchRow } => x.m !== undefined)
      .sort((u, v) => (u.m.matchDate < v.m.matchDate ? 1 : -1)).slice(0, 8)
      .map(({ x, m }) => ({ date: m.matchDate, opponent: sim.store.club.get(m.homeClubId === x.clubId ? m.awayClubId : m.homeClubId)!.shortName, rating: x.rating, goals: x.goals, assists: x.assists, minutes: x.minutesPlayed })),
    development: sim.store.world.player_development.filter((d) => d.playerId === playerId).sort((x, y) => x.seasonId - y.seasonId).map((d) => ({ season: d.seasonId, overall: d.overall })),
    career: sim.store.world.player_career_event.filter((e) => e.playerId === playerId).sort((x, y) => (x.eventDate < y.eventDate ? 1 : -1)).map((e) => ({ date: e.eventDate, type: e.type, description: e.description })),
    injuries: sim.store.world.player_injury.filter((i) => i.playerId === playerId).sort((x, y) => (x.startDate < y.startDate ? 1 : -1)).map((i) => ({ type: i.type, from: i.startDate, to: i.returnDate, active: i.status === 'active' })),
  };
}

// ─────────── Taktik ───────────

export interface TacticsScreen {
  readonly tactic: TacticView;
  readonly lineup: LineupView;
  readonly formations: readonly { readonly formation: Formation; readonly familiarity: number }[];
  readonly chemistry: number;
  readonly squad: readonly ReturnType<typeof lineupPlayer>[];
  readonly captainId: number | null;
  readonly warnings: readonly string[];
}

export function tacticsScreen(sim: SimulationContext, automaticLineup: LineupView): TacticsScreen {
  const row = sim.store.world.club_tactic.find((t) => t.clubId === sim.userClubId)!;
  return {
    tactic: tacticView(sim, sim.userClubId), lineup: automaticLineup,
    formations: sim.store.world.tactic_familiarity.filter((f) => f.clubId === sim.userClubId).map((f) => ({ formation: f.formation as Formation, familiarity: Math.round(f.value) })),
    chemistry: Math.round(row.chemistry),
    squad: (sim.store.squad.get(sim.userClubId) ?? []).map((c) => lineupPlayer(sim, c.playerId, sim.store.player.get(c.playerId)!.primaryPosition, null))
      .sort((a, b) => POSITION_ORDER.indexOf(a.natural) - POSITION_ORDER.indexOf(b.natural) || b.overall - a.overall || a.playerId - b.playerId),
    captainId: sim.store.club.get(sim.userClubId)!.captainId, warnings: lineupWarnings(automaticLineup),
  };
}

// ─────────── Wettbewerbe ───────────

export interface CompetitionOption { readonly key: string; readonly name: string; readonly type: string; readonly mine: boolean; readonly country: string }
export interface FixtureView { readonly matchId: number; readonly date: string; readonly matchday: number; readonly home: ClubTag; readonly away: ClubTag; readonly score: string | null; readonly mine: boolean }
export interface TieView { readonly tieId: number; readonly a: ClubTag; readonly b: ClubTag; readonly winnerId: number | null; readonly decidedBy: string | null; readonly results: readonly string[]; readonly date: string | null; readonly mine: boolean }
export interface CompetitionScreen {
  readonly options: readonly CompetitionOption[];
  readonly selected: { readonly key: string; readonly name: string; readonly type: string; readonly status: string; readonly winner: ClubTag | null } | null;
  readonly stages: readonly { readonly name: string; readonly type: 'table' | 'knockout'; readonly table: readonly TableLine[]; readonly rounds: readonly TieView[]; readonly byes: readonly ClubTag[] }[];
  readonly fixtures: readonly FixtureView[];
  readonly zones: { readonly promotion: number; readonly playoffPlaces: readonly number[]; readonly relegation: number } | null;
  readonly coefficients: readonly CoefficientLine[];
}

export interface CoefficientLine { readonly rank: number; readonly country: string; readonly sum: number; readonly seasons: readonly number[]; readonly slots: { readonly diamond: number; readonly gold: number }; readonly mine: boolean }

/** Länderrangliste der letzten fünf Saisons mit den Startplätzen der kommenden. */
export function coefficientLines(sim: SimulationContext): CoefficientLine[] {
  const { world } = sim.store;
  const ranking = countryRanking(sim);
  const slots = allocateInternationalSlots(ranking);
  const own = sim.store.club.get(sim.userClubId)?.countryId;
  return ranking.map((key, i) => {
    const country = world.country.find((c) => c.key === key)!;
    const seasons = world.country_coefficient.filter((r) => r.countryId === country.countryId && r.seasonId >= sim.seasonId - competitionConfig.international.coefficientSeasons && r.seasonId < sim.seasonId).sort((a, b) => a.seasonId - b.seasonId).map((r) => r.points);
    const sl = slots.get(key)!;
    return { rank: i + 1, country: country.name, sum: Math.round(seasons.reduce((a, b) => a + b, 0) * 10) / 10, seasons, slots: { diamond: sl.diamondDirect + sl.diamondQualifying, gold: sl.goldCup + sl.goldDirect + sl.goldQualifying }, mine: country.countryId === own };
  });
}

export function competitionScreen(sim: SimulationContext, key: string | null): CompetitionScreen {
  const { world } = sim.store;
  const country = world.country.find((c) => c.countryId === sim.store.club.get(sim.userClubId)!.countryId)!;
  const inInternational = (competitionId: number): boolean => world.competition_season.some((s) => s.competitionId === competitionId && s.seasonId === sim.seasonId && world.competition_entry.some((e) => e.competitionSeasonId === s.competitionSeasonId && e.clubId === sim.userClubId));
  const options: CompetitionOption[] = world.competition.filter((c) => c.countryId === country.countryId || c.countryId === null).sort((a, b) => (a.countryId === null ? 1 : 0) - (b.countryId === null ? 1 : 0) || a.competitionId - b.competitionId)
    .map((c) => ({ key: c.key, name: c.name, type: c.type, mine: c.countryId === null ? inInternational(c.competitionId) : c.leagueId !== null && c.leagueId === sim.store.club.get(sim.userClubId)!.leagueId || c.type === 'domestic_cup', country: c.countryId === null ? 'International' : country.name }));
  const chosen = key ?? options.find((o) => o.mine && o.type !== 'domestic_cup')?.key ?? options[0]?.key ?? null;
  const competition = chosen ? world.competition.find((c) => c.key === chosen) : undefined;
  if (!competition) return { options, selected: null, stages: [], fixtures: [], zones: null, coefficients: [] };
  const entry = world.competition_season.find((s) => s.competitionId === competition.competitionId && s.seasonId === sim.seasonId);
  if (!entry) return { options, selected: null, stages: [], fixtures: [], zones: null, coefficients: [] };
  const league = LEAGUES.find((l) => l.key === competition.key);
  const stages = [...sim.stages.values()].filter((s) => s.competitionSeasonId === entry.competitionSeasonId).sort((a, b) => a.stageOrder - b.stageOrder || a.stageId - b.stageId);
  const matchesOfStage = (stage: StageRow): MatchRow[] => sim.matchesByStage.get(stage.stageId) ?? [];
  const tableStages = stages.filter((s) => s.type === 'table');
  const tables = new Map<number, TableLine[]>();
  if (league && tableStages.length > 0) {
    const full = standingOf(sim, league);
    const groups = tableStages.filter((s) => s.carriesPointsFrom !== null);
    if (groups.length === 0) tables.set(tableStages[0]!.stageId, tableLines(sim, full));
    else {
      let offset = 0;
      for (const group of groups) {
        const size = world.stage_club.filter((c) => c.stageId === group.stageId).length;
        tables.set(group.stageId, tableLines(sim, full.slice(offset, offset + size)));
        offset += size;
      }
    }
  }
  if (!league && competition.countryId === null) for (const g of tableStages) tables.set(g.stageId, tableLines(sim, groupTable(sim, g.stageId)));
  const shownStages = stages.filter((s) => s.type === 'knockout' || tables.has(s.stageId)).map((stage) => {
    const ties = (sim.tiesByStage.get(stage.stageId) ?? []).map((t): TieView => {
      const legs = matchesOfStage(stage).filter((m) => m.tieId === t.tieId).sort((a, b) => a.leg - b.leg);
      return {
        tieId: t.tieId, a: clubTag(sim, t.clubAId), b: clubTag(sim, t.clubBId), winnerId: t.winnerClubId, decidedBy: t.decidedBy,
        results: legs.map((m) => resultView(sim, m, null).score), date: legs[0]?.matchDate ?? null, mine: t.clubAId === sim.userClubId || t.clubBId === sim.userClubId,
      };
    }).sort((a, b) => Number(b.mine) - Number(a.mine) || a.tieId - b.tieId);
    return {
      name: stage.name, type: stage.type, table: tables.get(stage.stageId) ?? [], rounds: ties,
      byes: world.stage_club.filter((c) => c.stageId === stage.stageId && c.hasBye === 1).map((c) => clubTag(sim, c.clubId)),
    };
  });
  const regular = competition.countryId === null ? undefined : tableStages[0];
  const fixtures = competition.countryId === null ? [...sim.matchesByStage.entries()].filter(([id]) => stages.some((st) => st.stageId === id)).flatMap(([, list]) => list).filter((m) => m.homeClubId === sim.userClubId || m.awayClubId === sim.userClubId).sort((a, b) => (a.matchDate < b.matchDate ? -1 : 1))
    .map((m): FixtureView => ({ matchId: m.matchId, date: m.matchDate, matchday: m.matchday, home: clubTag(sim, m.homeClubId), away: clubTag(sim, m.awayClubId), score: m.homeGoals === null ? null : `${m.homeGoals}:${m.awayGoals}`, mine: true })) : regular ? matchesOfStage(regular).sort((a, b) => (a.matchDate < b.matchDate ? -1 : a.matchDate > b.matchDate ? 1 : a.matchId - b.matchId)).filter((m) => m.homeClubId === sim.userClubId || m.awayClubId === sim.userClubId)
    .map((m): FixtureView => ({ matchId: m.matchId, date: m.matchDate, matchday: m.matchday, home: clubTag(sim, m.homeClubId), away: clubTag(sim, m.awayClubId), score: m.homeGoals === null ? null : `${m.homeGoals}:${m.awayGoals}`, mine: true })) : [];
  return {
    options,
    selected: { key: competition.key, name: competition.name, type: competition.type, status: entry.status, winner: entry.winnerClubId ? clubTag(sim, entry.winnerClubId) : null },
    stages: shownStages, fixtures,
    coefficients: competition.countryId === null ? coefficientLines(sim) : [],
    zones: league ? { promotion: league.directPromotion, playoffPlaces: league.playoff ? league.playoff.places : [], relegation: league.directRelegation } : null,
  };
}

// ─────────── Vereinsprofil ───────────

export interface ClubScreen {
  readonly club: ClubTag & { readonly country: string; readonly region: string; readonly league: string; readonly foundedYear: number; readonly reputation: number; readonly stadium: { readonly name: string; readonly capacity: number } };
  readonly own: boolean;
  readonly position: ReturnType<typeof leaguePosition>;
  readonly form: readonly FormEntry[];
  readonly strength: number | null;
  readonly honours: readonly { readonly year: number; readonly type: string; readonly description: string }[];
  readonly rivals: readonly { readonly name: string; readonly intensity: number }[];
  readonly squad: readonly { readonly playerId: number; readonly name: string; readonly position: Position; readonly age: number; readonly overall: number }[];
  readonly results: readonly ResultView[];
}

export function clubScreen(sim: SimulationContext, clubId: number): ClubScreen | null {
  const club = sim.store.club.get(clubId);
  if (!club) return null;
  const { world } = sim.store;
  const squad = sim.store.squad.get(clubId) ?? [];
  const states = squad.map((c) => sim.store.state.get(c.playerId)!.overall).sort((a, b) => b - a).slice(0, 14);
  return {
    club: {
      ...clubTag(sim, clubId), country: world.country.find((c) => c.countryId === club.countryId)!.name, region: world.region.find((r) => r.regionId === club.regionId)!.name,
      league: world.league.find((l) => l.leagueId === club.leagueId)?.name ?? 'Reservepool', foundedYear: club.foundedYear, reputation: club.reputation,
      stadium: (({ name, capacity }) => ({ name, capacity }))(world.stadium.find((s) => s.clubId === clubId)!),
    },
    own: clubId === sim.userClubId, position: leaguePosition(sim, clubId), form: recentForm(sim, clubId),
    strength: states.length === 0 ? null : round1(states.reduce((a, b) => a + b, 0) / states.length),
    honours: world.club_honour.filter((h) => h.clubId === clubId).sort((a, b) => b.seasonYear - a.seasonYear || a.honourId - b.honourId).map((h) => ({ year: h.seasonYear, type: h.type, description: h.description })),
    rivals: world.club_rivalry.filter((r) => r.clubAId === clubId || r.clubBId === clubId).sort((a, b) => b.intensity - a.intensity).map((r) => ({ name: sim.store.club.get(r.clubAId === clubId ? r.clubBId : r.clubAId)!.name, intensity: r.intensity })),
    squad: squad.map((c) => ({ playerId: c.playerId, name: playerName(sim, c.playerId), position: sim.store.player.get(c.playerId)!.primaryPosition, age: ageOn(sim.store.player.get(c.playerId)!.dateOfBirth, sim.date), overall: sim.store.state.get(c.playerId)!.overall }))
      .sort((a, b) => POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position) || b.overall - a.overall || a.playerId - b.playerId),
    results: recentResults(sim, clubId, 6),
  };
}

// ─────────── Kalender ───────────

export interface CalendarEntry { readonly date: string; readonly kind: 'match' | 'season'; readonly title: string; readonly detail: string; readonly matchId: number | null; readonly played: boolean; readonly result: string | null; readonly mine: 'S' | 'U' | 'N' | null }

export function calendarView(sim: SimulationContext): { readonly today: string; readonly entries: readonly CalendarEntry[] } {
  const entries: CalendarEntry[] = sim.store.world.match.filter((m) => m.homeClubId === sim.userClubId || m.awayClubId === sim.userClubId)
    .sort((a, b) => (a.matchDate < b.matchDate ? -1 : a.matchDate > b.matchDate ? 1 : a.matchId - b.matchId))
    .map((m) => {
      const home = m.homeClubId === sim.userClubId;
      const r = resultView(sim, m, sim.userClubId);
      return {
        date: m.matchDate, kind: 'match' as const, title: `${home ? 'gegen' : 'bei'} ${sim.store.club.get(home ? m.awayClubId : m.homeClubId)!.name}`, detail: `${competitionOf(sim, m.competitionSeasonId).name}, ${sim.stages.get(m.stageId)!.name}`,
        matchId: m.matchId, played: m.status === 'played', result: m.status === 'played' ? r.score : null, mine: r.mine,
      };
    });
  const year = sim.seasonId;
  entries.push({ date: `${year}-07-01`, kind: 'season', title: 'Saisonstart', detail: `Saison ${year}/${String(year + 1).slice(2)}`, matchId: null, played: sim.date > `${year}-07-01`, result: null, mine: null });
  entries.push({ date: `${year + 1}-06-30`, kind: 'season', title: 'Saisonende', detail: 'Danach beginnt die neue Saison', matchId: null, played: false, result: null, mine: null });
  return { today: sim.date, entries: entries.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)) };
}

