import { COUNTRIES, LEAGUES, type CountryKey, type LeagueConfig } from '@fm/config';
import {
  computeTable, cupDates, cupRoundCount, drawCupRound, firstPlayoffRound, leagueMatchDates, leaguesOf, matchdayCount, nextPlayoffRound, roundRobin, splitRound,
  type CupClub, type Fixture, type MatchRow, type PlayoffRound, type StageRow, type TableRow, type TieRow,
} from '@fm/engine';
import type { SimulationContext } from './context.ts';
import { advanceInternational, prepareInternational } from './international.ts';

const REGULAR = 'Meisterschaft';
const CHAMPIONSHIP = 'Meisterrunde';
const RELEGATION_GROUP = 'Abstiegsrunde';
/** Ab dieser Phasennummer einer Liga laufen Aufstiegsspiele und Relegation. */
export const PLAYOFF_ORDER = 10;

const competitionId = (sim: SimulationContext, key: string): number => sim.store.world.competition.find((c) => c.key === key)!.competitionId;

export function competitionSeasonId(sim: SimulationContext, key: string): number {
  const id = competitionId(sim, key);
  return sim.store.world.competition_season.find((s) => s.competitionId === id && s.seasonId === sim.seasonId)!.competitionSeasonId;
}
const stagesOf = (sim: SimulationContext, seasonEntry: number): StageRow[] => [...sim.stages.values()].filter((s) => s.competitionSeasonId === seasonEntry).sort((a, b) => a.stageOrder - b.stageOrder || a.stageId - b.stageId);
const clubsIn = (sim: SimulationContext, leagueKey: string): number[] => {
  const leagueId = LEAGUES.findIndex((l) => l.key === leagueKey) + 1;
  return sim.store.world.club.filter((c) => c.leagueId === leagueId).map((c) => c.clubId);
};

export function createStage(sim: SimulationContext, entry: number, order: number, type: StageRow['type'], name: string, clubs: readonly { id: number; bye?: boolean }[], carriesPointsFrom: number | null = null): number {
  const stageId = sim.store.nextId('competition_stage');
  sim.addStage({ stageId, competitionSeasonId: entry, stageOrder: order, type, name, carriesPointsFrom });
  for (const club of clubs) sim.store.insert('stage_club', { stageId, clubId: club.id, hasBye: club.bye ? 1 : 0 });
  return stageId;
}

function createMatch(sim: SimulationContext, match: Pick<MatchRow, 'competitionSeasonId' | 'stageId' | 'matchday' | 'matchDate' | 'homeClubId' | 'awayClubId'> & Partial<MatchRow>): void {
  sim.addMatch({
    tieId: null, leg: 1, neutralVenue: 0, status: 'scheduled', homeGoals: null, awayGoals: null, homePenalties: null, awayPenalties: null, wentToExtraTime: 0, attendance: null, weather: null, ...match, matchId: sim.store.nextId('match'),
  });
}

export function scheduleRounds(sim: SimulationContext, entry: number, stageId: number, rounds: readonly (readonly Fixture[])[], dates: readonly string[], firstMatchday: number): void {
  rounds.forEach((pairs, i) => {
    for (const { home, away } of pairs) createMatch(sim, { competitionSeasonId: entry, stageId, matchday: firstMatchday + i, matchDate: dates[i]!, homeClubId: home, awayClubId: away });
  });
}

/** Ligaspielpläne und erste Pokalrunde. Läuft einmal pro Saison, vor dem ersten Tag. */
export function prepareCompetitions(sim: SimulationContext): void {
  const { store, seasonId } = sim;
  for (const league of LEAGUES) {
    const entry = competitionSeasonId(sim, league.key);
    const clubs = clubsIn(sim, league.key);
    const stageId = createStage(sim, entry, 1, 'table', REGULAR, clubs.map((id) => ({ id })));
    scheduleRounds(sim, entry, stageId, roundRobin(clubs, league.roundRobins, sim.rng('schedule', league.key, seasonId)), leagueMatchDates(league, seasonId), 1);
    activate(sim, entry);
  }
  for (const country of COUNTRIES) {
    const entry = competitionSeasonId(sim, `${country}-cup`);
    drawCup(sim, country, entry, nationalRanking(sim, country), 1);
    activate(sim, entry);
  }
  prepareInternational(sim);
  for (const season of store.world.season) if (season.seasonId === seasonId && season.status !== 'active') { season.status = 'active'; store.touch('season', season); }
}

export function activate(sim: SimulationContext, entry: number): void {
  const row = sim.store.world.competition_season.find((s) => s.competitionSeasonId === entry)!;
  row.status = 'active';
  sim.store.touch('competition_season', row);
}

/** Rangliste des Landes über alle Ligen: heutige Liga, dann Vorjahresliga, dann Vorjahresplatz. */
export function nationalRanking(sim: SimulationContext, country: CountryKey): CupClub[] {
  const { world, club } = sim.store;
  const seasonByEntry = new Map(world.competition_season.filter((s) => s.seasonId === sim.seasonId - 1).map((s) => [s.competitionSeasonId, s.competitionId]));
  const tierOf = new Map(world.competition.filter((c) => c.leagueId !== null).map((c) => [c.competitionId, LEAGUES[c.leagueId! - 1]!.tier]));
  const previous = new Map(world.final_standing.filter((f) => seasonByEntry.has(f.competitionSeasonId)).map((f) => [f.clubId, (tierOf.get(seasonByEntry.get(f.competitionSeasonId)!) ?? 9) * 100 + f.position]));
  const countryId = world.country.find((c) => c.key === country)!.countryId;
  return [...club.values()]
    .filter((c) => c.countryId === countryId && c.leagueId !== null)
    .map((c) => ({ clubId: c.clubId, tier: LEAGUES[c.leagueId! - 1]!.tier, previous: previous.get(c.clubId) ?? 999 }))
    .sort((a, b) => a.tier - b.tier || a.previous - b.previous || a.clubId - b.clubId)
    .map((c, i) => ({ clubId: c.clubId, tier: c.tier, nationalRank: i + 1 }));
}

const CUP_NAMES: Record<number, string> = { 2: 'Final', 4: 'Halbfinal', 8: 'Viertelfinal', 16: 'Achtelfinal' };

function drawCup(sim: SimulationContext, country: CountryKey, entry: number, clubs: readonly CupClub[], round: number): void {
  const total = cupRoundCount(leaguesOf(country).reduce((sum, l) => sum + l.clubs, 0));
  const date = cupDates(total, sim.seasonId)[round - 1]!;
  const { pairings, byes } = drawCupRound(clubs, sim.rng('cup', country, sim.seasonId, round));
  const resting = new Set(byes.map((b) => b.clubId));
  const stageId = createStage(sim, entry, round, 'knockout', CUP_NAMES[clubs.length] ?? `${round}. Runde`, clubs.map((c) => ({ id: c.clubId, bye: resting.has(c.clubId) })));
  for (const pairing of pairings) {
    createTie(sim, entry, stageId, round, pairing.home.clubId, pairing.away.clubId, [date], pairing.neutral);
  }
}

/** Verein A hat im ersten Spiel Heimrecht, im Rückspiel Verein B. */
export function createTie(sim: SimulationContext, entry: number, stageId: number, matchday: number, clubA: number, clubB: number, dates: readonly string[], neutral: boolean): void {
  const tieId = sim.store.nextId('knockout_tie');
  sim.addTie({ tieId, stageId, clubAId: clubA, clubBId: clubB, legs: dates.length === 2 ? 2 : 1, winnerClubId: null, decidedBy: null });
  dates.forEach((matchDate, i) => createMatch(sim, {
    competitionSeasonId: entry, stageId, tieId, leg: i === 0 ? 1 : 2, matchday: matchday + i, matchDate, homeClubId: i === 0 ? clubA : clubB, awayClubId: i === 0 ? clubB : clubA, neutralVenue: neutral ? 1 : 0,
  }));
}

/** Stand vor dem Anpfiff eines entscheidenden Spiels, oder undefined, wenn ein Unentschieden genügt. */
export function deciderOf(sim: SimulationContext, match: MatchRow): { homeBefore: number; awayBefore: number } | undefined {
  if (match.tieId === null) return undefined;
  const tie = sim.ties.get(match.tieId)!;
  if (tie.legs === 1) return { homeBefore: 0, awayBefore: 0 };
  if (match.leg === 1) return undefined;
  const first = sim.matchesByStage.get(match.stageId)!.find((m) => m.tieId === match.tieId && m.leg === 1)!;
  return { homeBefore: first.awayGoals!, awayBefore: first.homeGoals! };
}

function decideTie(sim: SimulationContext, tie: TieRow): void {
  const games = sim.matchesByStage.get(tie.stageId)!.filter((m) => m.tieId === tie.tieId);
  if (tie.winnerClubId !== null || games.some((m) => m.status !== 'played')) return;
  const goals = (club: number): number => games.reduce((sum, m) => sum + (m.homeClubId === club ? m.homeGoals! : m.awayGoals!), 0);
  const last = games.reduce((a, b) => (b.leg > a.leg ? b : a));
  if (last.homePenalties !== null) {
    tie.winnerClubId = last.homePenalties > last.awayPenalties! ? last.homeClubId : last.awayClubId;
    tie.decidedBy = 'penalties';
  } else {
    tie.winnerClubId = goals(tie.clubAId) > goals(tie.clubBId) ? tie.clubAId : tie.clubBId;
    tie.decidedBy = last.wentToExtraTime === 1 ? 'extra_time' : 'regular';
  }
  sim.store.touch('knockout_tie', tie);
}

const isComplete = (sim: SimulationContext, stageId: number): boolean => sim.matchesByStage.get(stageId)!.every((m) => m.status === 'played');

/** Nach den Spielen eines Tages: Duelle entscheiden, nächste Runden auslosen, Liga teilen, Aufstiegsspiele ansetzen. */
export function advanceCompetitions(sim: SimulationContext, played: readonly MatchRow[]): void {
  for (const tieId of new Set(played.flatMap((m) => (m.tieId === null ? [] : [m.tieId])))) decideTie(sim, sim.ties.get(tieId)!);
  const stageIds = [...new Set(played.map((m) => m.stageId))].sort((a, b) => a - b).filter((id) => isComplete(sim, id));
  for (const stageId of stageIds) {
    const stage = sim.stages.get(stageId)!;
    const entry = sim.store.world.competition_season.find((s) => s.competitionSeasonId === stage.competitionSeasonId)!;
    const competition = sim.store.world.competition.find((c) => c.competitionId === entry.competitionId)!;
    if (competition.type === 'domestic_cup') {
      const country = competition.key.replace('-cup', '') as CountryKey;
      const through = new Set([
        ...sim.tiesByStage.get(stageId)!.map((t) => t.winnerClubId!),
        ...sim.store.world.stage_club.filter((s) => s.stageId === stageId && s.hasBye === 1).map((s) => s.clubId),
      ]);
      if (through.size === 1) {
        entry.winnerClubId = [...through][0]!;
        sim.store.touch('competition_season', entry);
      } else drawCup(sim, country, entry.competitionSeasonId, nationalRanking(sim, country).filter((c) => through.has(c.clubId)), stage.stageOrder + 1);
      continue;
    }
    if (competition.type === 'diamond_league' || competition.type === 'gold_league') { advanceInternational(sim, competition.key, stage); continue; }
    const league = LEAGUES.find((l) => l.key === competition.key)!;
    if (stage.name === REGULAR && league.split) splitLeague(sim, league, stage);
    if (stage.type === 'knockout') {
      const winners = sim.tiesByStage.get(stageId)!.map((t) => t.winnerClubId!);
      const next = nextPlayoffRound(league, standingOf(sim, league).map((r) => r.clubId), stage.name, winners, sim.seasonId + 1);
      if (next) createPlayoffRound(sim, entry.competitionSeasonId, next, stage.stageOrder + 1);
    }
  }
  if (stageIds.length > 0) startPlayoffs(sim);
}

function splitLeague(sim: SimulationContext, league: LeagueConfig, stage: StageRow): void {
  const table = computeTable(clubsIn(sim, league.key), results(sim, stage.stageId));
  const homeGames = new Map<number, number>();
  for (const m of sim.matchesByStage.get(stage.stageId)!) homeGames.set(m.homeClubId, (homeGames.get(m.homeClubId) ?? 0) + 1);
  const already = matchdayCount({ ...league, split: { groupSizes: [1] } });
  const dates = leagueMatchDates(league, sim.seasonId).slice(already);
  let from = 0;
  league.split!.groupSizes.forEach((size, i) => {
    const clubs = table.slice(from, from + size).map((r) => r.clubId);
    from += size;
    const id = createStage(sim, stage.competitionSeasonId, 2, 'table', i === 0 ? CHAMPIONSHIP : RELEGATION_GROUP, clubs.map((c) => ({ id: c })), stage.stageId);
    scheduleRounds(sim, stage.competitionSeasonId, id, splitRound(clubs, homeGames, sim.rng('split', league.key, sim.seasonId, i)), dates, already + 1);
  });
}

const results = (sim: SimulationContext, ...stageIds: number[]) =>
  stageIds.flatMap((id) => sim.matchesByStage.get(id) ?? []).filter((m) => m.status === 'played').map((m) => ({ homeClubId: m.homeClubId, awayClubId: m.awayClubId, homeGoals: m.homeGoals!, awayGoals: m.awayGoals! }));

/** Aktuelle Rangliste einer Liga. Nach einem Split stehen die Vereine der Meisterrunde immer vor den anderen. */
export function standingOf(sim: SimulationContext, league: LeagueConfig): TableRow[] {
  const stages = stagesOf(sim, competitionSeasonId(sim, league.key)).filter((s) => s.type === 'table');
  const regular = stages[0]!;
  const groups = stages.filter((s) => s.carriesPointsFrom !== null);
  if (groups.length === 0) return computeTable(clubsIn(sim, league.key), results(sim, regular.stageId));
  const table = groups.flatMap((group) => {
    const clubs = sim.store.world.stage_club.filter((s) => s.stageId === group.stageId).map((s) => s.clubId);
    return computeTable(clubs, results(sim, regular.stageId, group.stageId));
  });
  table.forEach((row, i) => (row.position = i + 1));
  return table;
}

const tableDone = (sim: SimulationContext, league: LeagueConfig): boolean => {
  const tables = stagesOf(sim, competitionSeasonId(sim, league.key)).filter((s) => s.type === 'table');
  return tables.length === (league.split ? 1 + league.split.groupSizes.length : 1) && tables.every((s) => isComplete(sim, s.stageId));
};

/** Aufstiegsspiele beginnen, sobald beide beteiligten Ligen fertig sind. */
function startPlayoffs(sim: SimulationContext): void {
  for (const league of LEAGUES) {
    if (!league.playoff) continue;
    const entry = competitionSeasonId(sim, league.key);
    const upper = LEAGUES.find((l) => l.country === league.country && l.tier === league.tier - 1)!;
    if (stagesOf(sim, entry).some((s) => s.type === 'knockout') || !tableDone(sim, league) || !tableDone(sim, upper)) continue;
    const opponent = league.playoff.mode === 'interTier' ? standingOf(sim, upper)[upper.relegationPlayoffPlace! - 1]!.clubId : null;
    const round = firstPlayoffRound(league, standingOf(sim, league).map((r) => r.clubId), opponent, sim.seasonId + 1);
    if (round) createPlayoffRound(sim, entry, round, PLAYOFF_ORDER);
  }
}

function createPlayoffRound(sim: SimulationContext, entry: number, round: PlayoffRound, order: number): void {
  const stageId = createStage(sim, entry, order, 'knockout', round.name, round.ties.flatMap((t) => [{ id: t.clubA }, { id: t.clubB }]));
  for (const tie of round.ties) createTie(sim, entry, stageId, 100 + order, tie.clubA, tie.clubB, tie.dates, tie.neutral);
}

/** Sieger der letzten Runde der Aufstiegsspiele. */
export function playoffWinners(sim: SimulationContext, league: LeagueConfig): number[] {
  if (!league.playoff) return [];
  const last = stagesOf(sim, competitionSeasonId(sim, league.key)).filter((s) => s.type === 'knockout').at(-1);
  const winners = last ? sim.tiesByStage.get(last.stageId)!.map((t) => t.winnerClubId) : [];
  const expected = league.playoff.mode === 'interTier' ? 1 : (league.playoff.winners ?? 1);
  if (winners.length !== expected || winners.includes(null)) throw new Error(`${league.key}: Die Aufstiegsspiele sind nicht entschieden.`);
  return winners as number[];
}
