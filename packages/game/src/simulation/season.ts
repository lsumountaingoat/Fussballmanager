import { COUNTRIES, COUNTRY_START, competitionConfig, developmentConfig, injuryConfig, LEAGUES, playerConfig, reputationTarget, SQUAD_GROUPS, squadPlanningConfig, worldConfig, type CountryKey } from '@fm/config';
import {
  clamp, createAbroadYear, createAcademyYear, createMissingMarketYouth, createStopgap, leaguesOf, marketValue, NameFactory, planSquads, PlayerFactory, retirementProbability, round, roundMoney, seasonMovements, seasonObjectives, selectMarketYouth,
  type LeagueOutcome, type SquadContext, type TableRow,
} from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import { competitionSeasonId, playoffWinners, standingOf } from './competitions.ts';
import { KEY, runsOf, type ClubRun } from './international.ts';
import { addDays, monthsBetween, type SimulationContext } from './context.ts';
import { activatePreContracts, trimSquad } from './transfers.ts';
import { endLoans } from './loans.ts';
import { reviewManagerSeason } from './manager.ts';
import { closeBoardSeason, openBoardSeason } from './board.ts';
import { closeSeasonFinance, openSeasonFinance } from './finance.ts';
import { postMessage } from './messages.ts';
import { planningClub, poolPlayer, refreshRoles, signPlayer } from './squads.ts';
import { PLAYER_DETAIL_TABLES, attributesJson, type TableName } from './store.ts';

const label = (year: number): string => `${year}/${String((year + 1) % 100).padStart(2, '0')}`;

/**
 * Saisonabschluss am Abend des 30. Juni, in der festen Reihenfolge aus docs/02-architektur.md, Abschnitt 4.
 * Danach ist die Welt bereit für den 1. Juli.
 */
import { aiFacilities } from './facilities.ts';
import { reviewGoals } from './goals.ts';
import { evolveRivalries } from './rivalries.ts';

export function closeSeason(sim: SimulationContext): void {
  const outcomes = finishCompetitions(sim);
  const runs = runsOf(sim);
  sim.step('coefficients', () => closeCoefficients(sim, runs));
  sim.step('rivalries', () => evolveRivalries(sim, [...outcomes.values()].map(({ table }) => table), cupFinals(sim)));
  sim.step('loans', () => endLoans(sim));
  sim.step('finance', () => closeSeasonFinance(sim, new Map([...outcomes.values()].flatMap(({ table }) => table.map((r) => [r.clubId, { place: r.position, clubs: table.length }] as const))), runs));
  sim.step('facilities', () => aiFacilities(sim));
  sim.step('objectives', () => evaluateObjectives(sim, outcomes));
  sim.step('movement', () => moveClubs(sim, outcomes));
  sim.step('reputation', () => updateReputation(sim, outcomes, runs));
  sim.step('manager', () => reviewManagerSeason(sim, outcomes));
  sim.step('board', () => closeBoardSeason(sim));
  sim.step('development', () => storeDevelopment(sim));
  sim.step('goals', () => reviewGoals(sim));
  sim.step('retirement', () => retirePlayers(sim));
}

/** Die Paarungen der Pokalfinals dieser Saison. */
function cupFinals(sim: SimulationContext): [number, number][] {
  const out: [number, number][] = [];
  for (const cs of sim.store.world.competition_season) {
    if (cs.seasonId !== sim.seasonId || sim.store.world.competition.find((c) => c.competitionId === cs.competitionId)?.type !== 'domestic_cup') continue;
    const last = [...sim.stages.values()].filter((s) => s.competitionSeasonId === cs.competitionSeasonId && s.type === 'knockout').sort((a, b) => b.stageOrder - a.stageOrder)[0];
    if (!last) continue;
    for (const t of sim.tiesByStage.get(last.stageId) ?? []) if (t.winnerClubId !== null) out.push([t.clubAId, t.clubBId]);
  }
  return out;
}

type Outcomes = Map<string, { table: TableRow[]; outcome: LeagueOutcome }>;

function addHonour(sim: SimulationContext, clubId: number, type: string, competitionKey: string, description: string): void {
  const { store } = sim;
  store.insert('club_honour', { honourId: store.nextId('club_honour'), clubId, seasonYear: sim.seasonId, type, competitionId: store.world.competition.find((c) => c.key === competitionKey)!.competitionId, description });
}

/** Titel und Schlusstabellen. */
function finishCompetitions(sim: SimulationContext): Outcomes {
  const { store, seasonId } = sim;
  const open = store.world.match.filter((m) => m.status === 'scheduled');
  if (open.length > 0) throw new Error(`Saison ${seasonId}: ${open.length} Spiele sind noch nicht gespielt.`);
  const outcomes: Outcomes = new Map();
  for (const league of LEAGUES) {
    const table = standingOf(sim, league);
    outcomes.set(league.key, { table, outcome: { league, standing: table.map((r) => r.clubId), playoffWinners: playoffWinners(sim, league) } });
  }
  sim.step('titles', () => {
    for (const league of LEAGUES) {
      const entry = store.world.competition_season.find((s) => s.competitionSeasonId === competitionSeasonId(sim, league.key))!;
      const { table } = outcomes.get(league.key)!;
      entry.winnerClubId = table[0]!.clubId;
      for (const row of table) store.insert('final_standing', { competitionSeasonId: entry.competitionSeasonId, ...row, outcome: row.position === 1 ? 'champion' : 'stayed' });
      const { name } = store.world.league.find((l) => l.key === league.key)!;
      addHonour(sim, table[0]!.clubId, 'league_title', league.key, `Meister der ${name} ${label(seasonId)}`);
    }
    for (const country of COUNTRIES) {
      const key = `${country}-cup`;
      const entry = store.world.competition_season.find((s) => s.competitionSeasonId === competitionSeasonId(sim, key))!;
      if (entry.winnerClubId === null) throw new Error(`${key}: Der Pokal hat keinen Sieger.`);
      addHonour(sim, entry.winnerClubId, 'cup', key, `Sieger ${COUNTRY_START[country].cupName} ${label(seasonId)}`);
    }
    for (const kind of ['diamond', 'gold'] as const) {
      const entry = store.world.competition_season.find((s) => s.competitionSeasonId === competitionSeasonId(sim, KEY[kind]))!;
      if (entry.winnerClubId === null) throw new Error(`${KEY[kind]}: Der Wettbewerb hat keinen Sieger.`);
      addHonour(sim, entry.winnerClubId, `${kind}_league`, KEY[kind], `Sieger ${kind === 'diamond' ? 'Diamond' : 'Gold'} League ${label(seasonId)}`);
    }
    for (const entry of store.world.competition_season) {
      if (entry.seasonId !== seasonId) continue;
      entry.status = 'completed';
      store.touch('competition_season', entry);
    }
  });
  return outcomes;
}

function evaluateObjectives(sim: SimulationContext, outcomes: Outcomes): void {
  const { store } = sim;
  const position = new Map([...outcomes.values()].flatMap(({ table }) => table.map((r) => [r.clubId, r.position] as const)));
  const cupEntries = new Set(COUNTRIES.map((c) => competitionSeasonId(sim, `${c}-cup`)));
  const cupRound = new Map<number, number>();
  for (const s of store.world.stage_club) {
    const stage = sim.stages.get(s.stageId)!;
    if (cupEntries.has(stage.competitionSeasonId)) cupRound.set(s.clubId, Math.max(cupRound.get(s.clubId) ?? 0, stage.stageOrder));
  }
  const promoted = new Set([...outcomes.values()].flatMap(({ outcome }) => [...outcome.standing.slice(0, outcome.league.directPromotion), ...outcome.playoffWinners.filter((w) => outcome.standing.includes(w))]));
  for (const o of store.world.club_objective) {
    if (o.seasonId !== sim.seasonId || o.status !== 'open') continue;
    const place = position.get(o.clubId) ?? 99;
    const wages = store.squad.get(o.clubId)!.reduce((sum, c) => sum + c.weeklySalary, 0);
    const reached = o.type === 'cup_round' ? (cupRound.get(o.clubId) ?? 0) >= o.targetValue! : o.type === 'wage_budget' ? wages <= o.targetValue! : o.type === 'promotion' ? promoted.has(o.clubId) : place <= o.targetValue!;
    o.status = reached ? 'reached' : 'missed';
    store.touch('club_objective', o);
  }
}

/** Auf- und Abstieg. Reservevereine spielen nicht, deshalb steigen die stärksten Kader auf, mit etwas Zufall. */
function moveClubs(sim: SimulationContext, outcomes: Outcomes): void {
  const { store, seasonId } = sim;
  for (const country of COUNTRIES) {
    const leagues = leaguesOf(country);
    const countryId = store.world.country.find((c) => c.key === country)!.countryId;
    const rng = sim.rng('reserve', country, seasonId);
    const reserve = store.world.club.filter((c) => c.countryId === countryId && c.leagueId === null).map((c) => {
      const squad = store.squad.get(c.clubId)!;
      return { clubId: c.clubId, strength: squad.reduce((sum, p) => sum + store.state.get(p.playerId)!.overall, 0) / squad.length + rng.normal() * worldConfig.reservePromotionNoise };
    }).sort((a, b) => b.strength - a.strength || a.clubId - b.clubId).map((c) => c.clubId);
    const movements = seasonMovements(leagues.map((l) => outcomes.get(l.key)!.outcome), reserve);
    movements.forEach(({ up, down }, i) => {
      const league = leagues[i]!;
      const below = leagues[i + 1];
      const idOf = (key: string): number => store.world.league.find((l) => l.key === key)!.leagueId;
      const name = (key: string): string => store.world.league.find((l) => l.key === key)!.name;
      for (const clubId of up) {
        store.club.get(clubId)!.leagueId = idOf(league.key);
        if (below) setOutcome(sim, below.key, clubId, 'promoted');
        addHonour(sim, clubId, 'promotion', below?.key ?? league.key, below ? `Aufstieg aus der ${name(below.key)} ${label(seasonId)}` : `Aufstieg in die ${name(league.key)} ${label(seasonId)}`);
      }
      for (const clubId of down) {
        store.club.get(clubId)!.leagueId = below ? idOf(below.key) : null;
        setOutcome(sim, league.key, clubId, 'relegated');
        addHonour(sim, clubId, 'relegation', league.key, `Abstieg aus der ${name(league.key)} ${label(seasonId)}`);
      }
      for (const clubId of [...up, ...down]) store.touch('club', store.club.get(clubId)!);
    });
  }
}

function setOutcome(sim: SimulationContext, leagueKey: string, clubId: number, outcome: string): void {
  const entry = competitionSeasonId(sim, leagueKey);
  const row = sim.store.world.final_standing.find((f) => f.competitionSeasonId === entry && f.clubId === clubId)!;
  row.outcome = outcome;
  sim.store.touch('final_standing', row);
}

/** Der Ruf folgt langsam der Liga der neuen Saison und dem erreichten Platz. */
function updateReputation(sim: SimulationContext, outcomes: Outcomes, runs: readonly ClubRun[]): void {
  const bonus = new Map<number, number>();
  for (const run of runs) if (run.reached !== 'qualifying') bonus.set(run.clubId, (bonus.get(run.clubId) ?? 0) + competitionConfig.international.reputationBonus[run.competition][run.reached]);
  const { store } = sim;
  const place = new Map([...outcomes.values()].flatMap(({ table, outcome }) => table.map((r) => [r.clubId, { league: outcome.league, share: (r.position - 1) / (table.length - 1) }] as const)));
  const cfg = squadPlanningConfig;
  for (const club of store.world.club) {
    const result = place.get(club.clubId);
    const start = COUNTRY_START[sim.countryOf(club.clubId)];
    const target = result ? reputationTarget(start.leagues[result.league.tier - 1]!.reputation, result.share) : start.reserve.reputation;
    const title = (result && result.share === 0 && result.league.tier === 1 ? cfg.titleReputation : 0) + (bonus.get(club.clubId) ?? 0);
    const next = Math.round(clamp(club.reputation + (target - club.reputation) * cfg.reputationDrift + title + sim.rng('reputation', sim.seasonId, club.clubId).normal() * cfg.reputationNoise, 1, 100));
    if (next !== club.reputation) { club.reputation = next; store.touch('club', club); }
  }
}

/** Stand jedes Profis am Saisonende, für die Entwicklungskurve im Profil. */
function storeDevelopment(sim: SimulationContext): void {
  const { store } = sim;
  for (const contract of [...store.contractOf.values()].sort((a, b) => a.playerId - b.playerId)) {
    const { playerId } = contract;
    store.insert('player_development', { playerId, seasonId: sim.seasonId, overall: store.state.get(playerId)!.overall, attributes: contract.clubId === sim.userClubId ? attributesJson(store.attributes.get(playerId)!) : null });
  }
}

function retirePlayers(sim: SimulationContext): void {
  const { store } = sim;
  const wantsToRetire = new Set(store.world.player_career_goal.filter((g) => g.type === 'retire' && g.status === 'active').map((g) => g.playerId));
  const gone = new Set<number>();
  for (const player of store.world.player) {
    if (player.careerStatus !== 'active' && player.careerStatus !== 'free_agent') continue;
    const rng = sim.rng('retire', sim.seasonId, player.playerId);
    const contract = store.contractOf.get(player.playerId);
    const age = ageOn(player.dateOfBirth, `${sim.seasonId + 1}-07-01`);
    if (!rng.chance(retirementProbability(age, contract !== undefined, wantsToRetire.has(player.playerId)))) continue;
    if (contract) store.endContract(contract, contract.endDate === sim.date ? 'expired' : 'terminated');
    player.careerStatus = 'retired';
    store.insert('player_career_event', { careerEventId: store.nextId('player_career_event'), playerId: player.playerId, eventDate: sim.date, type: 'retirement', clubId: contract?.clubId ?? null, competitionId: null, description: `Karriereende mit ${age} Jahren` });
    gone.add(player.playerId);
  }
  removeFromGame(sim, gone, new Set());
}

/** Nimmt Spieler aus der laufenden Welt. `history` behält Name, Verträge und Statistiken, `erased` verschwindet ganz. */
function removeFromGame(sim: SimulationContext, history: ReadonlySet<number>, erased: ReadonlySet<number>): void {
  if (history.size + erased.size === 0) return;
  const { store } = sim;
  const gone = (id: number): boolean => history.has(id) || erased.has(id);
  for (const id of history) {
    const player = store.player.get(id)!;
    player.youthClubId = null;
    store.touch('player', player);
  }
  for (const table of PLAYER_DETAIL_TABLES) store.deleteWhere(table, (row) => gone(row.playerId));
  store.deleteWhere('player_relationship', (r) => gone(r.playerAId) || gone(r.playerBId));
  store.deleteWhere('lineup_slot', (l) => gone(l.playerId));
  for (const message of store.world.inbox_message) if (message.playerId !== null && erased.has(message.playerId)) { message.playerId = null; store.touch('inbox_message', message); }
  store.deleteWhere('player', (p) => erased.has(p.playerId));
  store.archiveWhere('player', (p) => history.has(p.playerId));
  store.archiveWhere('player_career_event', (e) => history.has(e.playerId));
  for (const id of [...history, ...erased]) for (const map of [store.player, store.state, store.attributes, store.potential, store.limits, store.secondary]) map.delete(id);
  store.archiveWhere('contract', (c) => c.status !== 'active' && c.status !== 'pre_contract');
}

/** Alles, was vor dem 1. Juli der neuen Saison bereitstehen muss. `sim.date` ist schon der 1. Juli. */
export function openSeason(sim: SimulationContext): void {
  const { store, seasonId, date } = sim;
  sim.step('calendar', () => startCalendar(sim));

  // Spieler ohne Anschlussvertrag, 18-jährige Akademiespieler und Auslandstalente bilden den Sommermarkt.
  const former = new Map<number, number>();
  sim.step('contracts', () => {
    for (const contract of [...store.contractOf.values()].sort((a, b) => a.playerId - b.playerId)) {
      if (contract.endDate >= date) continue;
      former.set(contract.playerId, contract.clubId);
      store.endContract(contract, 'expired');
      const player = store.player.get(contract.playerId)!;
      player.careerStatus = 'free_agent';
      store.touch('player', player);
    }
    activatePreContracts(sim, former);
    store.archiveWhere('contract', (c) => c.status !== 'active' && c.status !== 'pre_contract');
  });
  const decisionAge = developmentConfig.youthDecisionAge;
  const adults = store.world.player.filter((p) => (p.careerStatus === 'youth' || p.careerStatus === 'abroad') && ageOn(p.dateOfBirth, date) >= decisionAge);
  for (const p of adults) if (p.youthClubId !== null) former.set(p.playerId, p.youthClubId);
  const earlierFree = new Set(store.world.player.filter((p) => p.careerStatus === 'free_agent' && !former.has(p.playerId)).map((p) => p.playerId));

  const ctx = generationContext(sim);
  sim.step('squads', () => {
    const pool = store.world.player.filter((p) => p.careerStatus === 'free_agent' || adults.includes(p)).map((p) => poolPlayer(sim, p, former.get(p.playerId) ?? null));
    const plan = planSquads([...store.squad.keys()].map((id) => planningClub(sim, id)), pool, sim.rng('squads', seasonId));
    for (const { playerId, clubId } of plan.signings) signPlayer(sim, playerId, clubId, date, sim.rng('contract', seasonId, playerId), former.get(playerId) ?? null);
    plan.unfilled.forEach(({ clubId, group }, i) => {
      const playerId = ctx.generate(() => createStopgap(ctx.world, seasonId, sim.countryOf(clubId), SQUAD_GROUPS[group][0], planningClub(sim, clubId).level, i));
      signPlayer(sim, playerId, clubId, date, sim.rng('contract', seasonId, playerId));
    });
    for (const clubId of [...store.squad.keys()].sort((a, b) => a - b)) if (clubId !== sim.userClubId) trimSquad(sim, clubId);
    for (const clubId of store.squad.keys()) refreshRoles(sim, clubId);
    for (const [playerId, clubId] of former) {
      if (store.contractOf.get(playerId)?.clubId === clubId || store.player.get(playerId)!.careerStatus !== 'free_agent') continue;
      store.insert('transfer', { transferId: store.nextId('transfer'), playerId, fromClubId: clubId, toClubId: null, transferDate: date, seasonId, type: 'contract_expiry', fee: 0, weeklySalary: null });
    }
  });

  sim.step('youth', () => {
    for (const country of COUNTRIES) {
      const countryId = store.world.country.find((c) => c.key === country)!.countryId;
      const clubs = store.world.club.filter((c) => c.countryId === countryId).map((c) => ({ clubId: c.clubId, country, regionId: c.regionId, youthLevel: store.facilities.get(c.clubId)!['youthAcademy']! }));
      ctx.generate(() => createAcademyYear(ctx.world, clubs, country as CountryKey, seasonId, developmentConfig.youthIntakeAge));
    }
    ctx.generate(() => createAbroadYear(ctx.world, seasonId));
    for (const p of store.world.player) if (p.careerStatus === 'future' && p.appearsOn <= date) { p.careerStatus = 'free_agent'; store.touch('player', p); }
  });
  sim.step('market-youth', () => openMarketForYouth(sim, ctx));
  sim.step('departures', () => clearFreeAgents(sim, earlierFree));
  sim.step('staff', () => renewStaff(sim, ctx.names));
  sim.step('values', () => updateValues(sim));
  sim.step('finance-open', () => openSeasonFinance(sim));
  sim.step('new-objectives', () => setObjectives(sim));
  sim.step('board-open', () => openBoardSeason(sim));
  store.reindex();
  sim.reindex();
}

/** Wechselt auf die neue Saison und nimmt die alte aus dem Speicher. */
function startCalendar(sim: SimulationContext): void {
  const { store, seasonId } = sim;
  const { world } = store;
  const previous = world.season.find((s) => s.seasonId === seasonId - 1)!;
  previous.status = 'completed';
  store.touch('season', previous);
  store.insert('season', { seasonId, startDate: `${seasonId}-07-01`, endDate: `${seasonId + 1}-06-30`, status: 'active' });

  store.archiveWhere('competition_season', (s) => s.seasonId < seasonId - 1);
  const kept = new Set(world.competition_season.map((s) => s.competitionSeasonId));
  store.archiveWhere('competition_entry', (e) => !kept.has(e.competitionSeasonId));
  store.archiveWhere('final_standing', (f) => !kept.has(f.competitionSeasonId));
  for (const table of ['match', 'match_event', 'match_stats', 'player_match_stats', 'knockout_tie', 'stage_club', 'competition_stage', 'transfer', 'player_season_stats', 'player_development', 'market_youth', 'club_objective'] as const) store.archiveWhere(table as TableName, () => true);
  store.archiveWhere('processed_step', (s) => s.gameDate < `${seasonId}-07-01`);
  // Von der KI bleiben nur zwei Saisonen an Buchungen, vom Spieler alle in der Datei.
  store.deleteWhere('finance_entry', (e) => e.seasonId < seasonId - 1 && e.clubId !== sim.userClubId);
  store.archiveWhere('finance_entry', (e) => e.seasonId < seasonId - 1);
  store.archiveWhere('transfer_offer', (o) => !['pending', 'negotiation', 'accepted'].includes(o.status) && o.createdOn < `${seasonId}-07-01`);
  store.archiveWhere('inbox_message', (m) => m.sentOn < `${seasonId - 1}-07-01`);
  store.archiveWhere('player_career_goal', (g) => g.status !== 'active');
  store.archiveWhere('event', (e) => e.status !== 'open' && e.createdOn < `${seasonId - 1}-07-01`);
  const keptEvents = new Set(world.event.map((e) => e.eventId));
  store.archiveWhere('event_player', (e) => !keptEvents.has(e.eventId));
  store.deleteWhere('player_injury', (i) => i.status === 'healed' && i.returnDate < addDays(i.startDate, injuryConfig.keepHistoryFromDays) && store.contractOf.get(i.playerId)?.clubId !== sim.userClubId);
  store.archiveWhere('player_injury', (i) => i.status === 'healed');
  // Offene Sperren verfallen mit dem Saisonende.
  store.deleteWhere('player_suspension', () => true);

  for (const competition of world.competition) {
    const competitionSeason = store.nextId('competition_season');
    store.insert('competition_season', { competitionSeasonId: competitionSeason, competitionId: competition.competitionId, seasonId, winnerClubId: null, status: 'upcoming' });
    for (const club of world.club) {
      const isMember = competition.type === 'league' ? club.leagueId === competition.leagueId : competition.type === 'domestic_cup' && club.countryId === competition.countryId && club.leagueId !== null;
      if (isMember) store.insert('competition_entry', { competitionSeasonId: competitionSeason, clubId: club.clubId, qualifiedVia: 'membership' });
    }
  }
  for (const row of [...world.club_season.filter((s) => s.seasonId === seasonId - 1)]) store.insert('club_season', { ...row, seasonId, leagueId: store.club.get(row.clubId)!.leagueId });
  store.archiveWhere('club_season', (s) => s.seasonId < seasonId);
}

interface Generation { readonly world: SquadContext; readonly names: NameFactory; generate<T>(work: () => T): T }

const GENERATED_TABLES = ['player', 'player_attributes', 'player_potential', 'player_state', 'player_secondary_position', 'player_trait', 'player_career_goal'] as const;

/** Verbindet die World Generation mit dem Weltspeicher: neue Zeilen werden gemeldet und sofort auffindbar. */
function generationContext(sim: SimulationContext): Generation {
  const { store, seasonId, seed } = sim;
  const { world } = store;
  const used = [...world.player, ...world.staff, ...world.manager].map((p) => `${p.firstName} ${p.lastName}`);
  const names = new NameFactory(sim.rng('names', seasonId), used);
  const players = new PlayerFactory(world, names, { playerId: store.peekId('player'), goalId: store.peekId('player_career_goal') });
  return {
    names, world: { world, seed, startYear: seasonId, players },
    generate: (work) => {
      const before = new Map<TableName, number>(GENERATED_TABLES.map((t) => [t, world[t].length]));
      const result = work();
      store.adoptNewRows(GENERATED_TABLES, before);
      for (const p of world.player.slice(before.get('player'))) store.player.set(p.playerId, p);
      for (const s of world.player_state.slice(before.get('player_state'))) store.state.set(s.playerId, s);
      for (const a of world.player_attributes.slice(before.get('player_attributes'))) store.attributes.set(a.playerId, a);
      for (const p of world.player_potential.slice(before.get('player_potential'))) {
        store.potential.set(p.playerId, p);
        store.limits.set(p.playerId, JSON.parse(p.attributeLimits) as number[]);
      }
      return result;
    },
  };
}

/** Neue 18-Jährige auf dem freien Markt (E-18). Wer weder Verein noch Platz auf dem Markt hat, verlässt den Profifussball. */
function openMarketForYouth(sim: SimulationContext, ctx: Generation): void {
  const { store, seasonId, date } = sim;
  const cfg = playerConfig.marketYouth;
  const rest = store.world.player.filter((p) => (p.careerStatus === 'youth' || p.careerStatus === 'abroad') && ageOn(p.dateOfBirth, date) >= cfg.age);
  const candidates = rest.filter((p) => ageOn(p.dateOfBirth, date) === cfg.age)
    .map((p) => ({ playerId: p.playerId, origin: p.careerStatus === 'youth' ? ('academy' as const) : ('abroad' as const), overall: store.state.get(p.playerId)!.overall }));
  const selection = selectMarketYouth(candidates, sim.rng('market', seasonId));
  const created = selection.missing > 0 ? ctx.generate(() => createMissingMarketYouth(ctx.world, seasonId, selection.missing)) : [];
  for (const playerId of [...selection.playerIds, ...created]) {
    const player = store.player.get(playerId)!;
    player.careerStatus = 'free_agent';
    player.youthClubId = null;
    store.touch('player', player);
    store.insert('market_youth', { playerId, seasonId });
  }
  const total = selection.playerIds.length + created.length;
  postMessage(sim, { category: 'transfers', sender: 'Scouting', subject: `${total} neue 18-Jährige auf dem Markt`, body: `${total} 18-jährige Spieler ohne Verein stehen zur Verfügung. Du findest sie im Transfermarkt unter «Neue 18-Jährige».`, importance: 2 });
  const known = new Set(store.world.player_career_event.map((e) => e.playerId));
  const leaving = rest.filter((p) => p.careerStatus === 'youth' || (p.careerStatus === 'abroad' && ageOn(p.dateOfBirth, date) > developmentConfig.abroadMaxAge));
  leaveFootball(sim, leaving.map((p) => p.playerId), known);
}

/** Wer schon letzte Saison ohne Verein war, gibt irgendwann auf. */
function clearFreeAgents(sim: SimulationContext, earlierFree: ReadonlySet<number>): void {
  const { leaveFootball: rule } = developmentConfig;
  const leaving = sim.store.world.player.filter((p) => p.careerStatus === 'free_agent' && earlierFree.has(p.playerId)
    && sim.rng('leave', sim.seasonId, p.playerId).chance(sim.store.state.get(p.playerId)!.overall < rule.belowOverall ? rule.probability : rule.otherwise)).map((p) => p.playerId);
  leaveFootball(sim, leaving, new Set(leaving));
}

function leaveFootball(sim: SimulationContext, playerIds: readonly number[], withHistory: ReadonlySet<number>): void {
  const history = new Set(playerIds.filter((id) => withHistory.has(id)));
  for (const id of history) sim.store.player.get(id)!.careerStatus = 'left_football';
  removeFromGame(sim, history, new Set(playerIds.filter((id) => !history.has(id))));
}

/** Verträge des Trainerstabs laufen weiter, Ältere hören auf und werden ersetzt. */
function renewStaff(sim: SimulationContext, names: NameFactory): void {
  const { store, seasonId, date } = sim;
  const { world } = store;
  const limit = squadPlanningConfig.staffRetirementAge;
  const countryKey = new Map(world.country.map((c) => [c.countryId, c.key]));
  const rng = sim.rng('staff', seasonId);
  const birthday = (age: number): string => `${seasonId - age}-${String(rng.int(1, 6)).padStart(2, '0')}-${String(rng.int(1, 28)).padStart(2, '0')}`;
  // Nachfolger übernehmen die Stelle in derselben Zeile, so bleibt jeder Platz im Stab besetzt.
  for (const s of world.staff) {
    if (ageOn(s.dateOfBirth, date) >= limit) {
      const name = names.next(countryKey.get(s.nationalityId)!);
      Object.assign(s, { firstName: name.first, lastName: name.last, dateOfBirth: birthday(rng.int(34, 45)), contractEndDate: s.clubId === null ? null : `${seasonId + 3}-06-30` });
      store.touch('staff', s);
    } else if (s.contractEndDate !== null && s.contractEndDate < date) {
      s.contractEndDate = `${seasonId + rng.int(1, 3)}-06-30`;
      store.touch('staff', s);
    }
  }
  for (const manager of [...world.manager]) {
    if (manager.isUser === 1 || manager.careerStatus === 'retired' || ageOn(manager.dateOfBirth, date) < limit) continue;
    const tenure = world.manager_tenure.find((t) => t.managerId === manager.managerId && t.endDate === null);
    const name = names.next(countryKey.get(manager.nationalityId)!);
    const managerId = store.nextId('manager');
    store.insert('manager', { ...manager, managerId, firstName: name.first, lastName: name.last, dateOfBirth: birthday(rng.int(36, 46)), reputation: round(clamp(manager.reputation * 0.8 + 5, 1, 100), 1), careerStatus: tenure ? 'employed' : 'unemployed' });
    manager.careerStatus = 'retired';
    store.touch('manager', manager);
    if (!tenure) continue;
    tenure.endDate = `${seasonId}-06-30`;
    tenure.endReason = 'contract_end';
    store.touch('manager_tenure', tenure);
    store.insert('manager_tenure', { tenureId: store.nextId('manager_tenure'), managerId, clubId: tenure.clubId, startDate: date, endDate: null, weeklySalary: tenure.weeklySalary, endReason: null });
  }
  store.archiveWhere('manager_tenure', (t) => t.endDate !== null && t.endDate < `${seasonId}-06-30`);
  store.archiveWhere('manager', (m) => m.careerStatus === 'retired');
}

/** Marktwerte und vorläufige Lohnbudgets. Ein echtes Wirtschaftsmodell folgt in Etappe 5. */
function updateValues(sim: SimulationContext): void {
  const { store, date } = sim;
  for (const state of store.world.player_state) {
    const contract = store.contractOf.get(state.playerId);
    const value = contract ? marketValue(state.overall, ageOn(store.player.get(state.playerId)!.dateOfBirth, date), monthsBetween(date, contract.endDate)) : 0;
    if (value !== state.marketValue) { state.marketValue = value; store.touch('player_state', state); }
  }
  const staffWages = new Map<number, number>();
  for (const s of store.world.staff) if (s.clubId !== null) staffWages.set(s.clubId, (staffWages.get(s.clubId) ?? 0) + s.weeklySalary);
  for (const finance of store.world.club_finance) {
    const weekly = store.squad.get(finance.clubId)!.reduce((sum, c) => sum + c.weeklySalary, 0) + (staffWages.get(finance.clubId) ?? 0);
    finance.wageBudget = roundMoney(weekly * worldConfig.startFinance.wageBudgetHeadroom);
    store.touch('club_finance', finance);
  }
}

function setObjectives(sim: SimulationContext): void {
  const { store, seasonId } = sim;
  const strength = new Map([...store.squad].map(([clubId, squad]) => [clubId, squad.reduce((sum, c) => sum + store.state.get(c.playerId)!.overall, 0) / squad.length]));
  for (const league of LEAGUES) {
    const { leagueId } = store.world.league.find((l) => l.key === league.key)!;
    const clubs = store.world.club.filter((c) => c.leagueId === leagueId).sort((a, b) => strength.get(b.clubId)! - strength.get(a.clubId)! || a.clubId - b.clubId);
    clubs.forEach((club, i) => {
      for (const objective of seasonObjectives(league, i + 1, store.world.club_finance.find((f) => f.clubId === club.clubId)!.wageBudget)) {
        store.insert('club_objective', { objectiveId: store.nextId('club_objective'), clubId: club.clubId, seasonId, ...objective, status: 'open' });
      }
    });
  }
}

/** Länderkoeffizient: Punkte aller Teilnehmer eines Landes geteilt durch ihre Zahl, mal Massstab. */
function closeCoefficients(sim: SimulationContext, runs: readonly ClubRun[]): void {
  const { store } = sim;
  const scale = competitionConfig.international.points.scale;
  for (const country of store.world.country.filter((c) => c.hasLeagues === 1)) {
    const mine = runs.filter((r) => store.club.get(r.clubId)!.countryId === country.countryId);
    const clubs = new Set(mine.map((r) => r.clubId));
    const total = mine.reduce((sum, r) => sum + r.points, 0);
    const points = clubs.size === 0 ? 0 : Math.round((total / clubs.size) * scale * 10) / 10;
    store.insert('country_coefficient', { countryId: country.countryId, seasonId: sim.seasonId, points });
  }
}
