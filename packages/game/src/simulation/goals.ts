import { goalConfig as cfg, LEAGUES } from '@fm/config';
import { chooseGoal } from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import type { SimulationContext } from './context.ts';
import { standingOf } from './competitions.ts';
import { demandFor } from './transfers.ts';

export type GoalState = 'met' | 'unmet' | 'neutral';

interface ClubSituation { readonly tier: number; readonly international: boolean; readonly place: number; readonly clubs: number; readonly matches: number; readonly champion: boolean }

type GoalRow = SimulationContext['store']['world']['player_career_goal'][number];
const cache = new WeakMap<SimulationContext, { date: string; clubs: Map<number, ClubSituation>; tables: Map<number, { place: number; clubs: number; matches: number }> | null; goals: Map<number, GoalRow[]> | null }>();

/** Aktive Ziele eines Spielers, aus einem Verzeichnis, das einmal pro Tag entsteht. */
function activeGoals(sim: SimulationContext, playerId: number): readonly GoalRow[] {
  situationOf(sim, -1);
  const c = cache.get(sim)!;
  if (!c.goals) {
    c.goals = new Map();
    for (const g of sim.store.world.player_career_goal) if (g.status === 'active') { const list = c.goals.get(g.playerId); if (list) list.push(g); else c.goals.set(g.playerId, [g]); }
  }
  return c.goals.get(playerId) ?? [];
}

function situationOf(sim: SimulationContext, clubId: number): ClubSituation {
  let c = cache.get(sim);
  if (!c || c.date !== sim.date) { c = { date: sim.date, clubs: new Map(), tables: null, goals: null }; cache.set(sim, c); }
  const hit = c.clubs.get(clubId);
  if (hit) return hit;
  if (clubId < 0) return { tier: 9, international: false, place: 0, clubs: 0, matches: 0, champion: false };
  const { store } = sim;
  if (!c.tables) {
    c.tables = new Map();
    for (const league of LEAGUES) {
      if (!store.world.league.some((l) => l.key === league.key)) continue;
      if (sim.stages.size === 0) continue;
      for (const row of standingOf(sim, league)) c.tables.set(row.clubId, { place: row.position, clubs: league.clubs, matches: row.matchesPlayed });
    }
  }
  const intl = new Set(store.world.competition.filter((x) => x.type === 'diamond_league' || x.type === 'gold_league').map((x) => x.competitionId));
  const seasons = new Set(store.world.competition_season.filter((s) => s.seasonId === sim.seasonId && intl.has(s.competitionId)).map((s) => s.competitionSeasonId));
  const table = c.tables.get(clubId);
  const result: ClubSituation = {
    tier: sim.leagueOf(clubId)?.tier ?? 9,
    international: store.world.competition_entry.some((e) => e.clubId === clubId && seasons.has(e.competitionSeasonId)),
    place: table?.place ?? 0, clubs: table?.clubs ?? 0, matches: table?.matches ?? 0,
    champion: store.world.club_honour.some((h) => h.clubId === clubId && h.type === 'league_title' && h.seasonYear === sim.seasonId - 1),
  };
  c.clubs.set(clubId, result);
  return result;
}

/** Erfüllt der Verein das Ziel des Spielers, verfehlt er es, oder ist es offen? */
export function goalState(sim: SimulationContext, playerId: number, type: string, clubId: number): GoalState {
  const { store } = sim;
  const s = situationOf(sim, clubId);
  switch (type) {
    case 'regular_starter': {
      const matches = sim.clubMatches.get(clubId) ?? 0;
      if (matches < cfg.starter.minMatches || store.contractOf.get(playerId)?.clubId !== clubId) return 'neutral';
      const share = (sim.minutes.get(playerId) ?? 0) / (90 * matches);
      return share >= cfg.starter.metShare ? 'met' : share < cfg.starter.unmetShare ? 'unmet' : 'neutral';
    }
    case 'higher_league': return s.tier <= 1 ? 'met' : 'unmet';
    case 'international': return s.international ? 'met' : 'unmet';
    case 'win_title':
      if (s.champion || (s.matches >= cfg.title.minMatches && s.place > 0 && s.place <= cfg.title.metPlace)) return 'met';
      return s.matches >= cfg.title.minMatches && s.place > s.clubs * cfg.title.farShare ? 'unmet' : 'neutral';
    case 'home_club': return store.player.get(playerId)?.youthClubId === clubId ? 'met' : 'unmet';
    case 'more_salary': {
      const contract = store.contractOf.get(playerId);
      if (!contract || contract.clubId !== clubId) return 'neutral';
      return contract.weeklySalary >= demandFor(sim, playerId, clubId) * cfg.salaryShare ? 'met' : 'unmet';
    }
    default: return 'neutral';
  }
}

/** Wie stark ein Verein dem Spieler gefällt, nur aus seinen Zielen: Punkte auf die Anziehungskraft eines Vertrags. */
export function goalAppeal(sim: SimulationContext, playerId: number, clubId: number): number {
  let points = 0;
  for (const g of activeGoals(sim, playerId)) {
    if (g.type === 'more_salary') continue; // Das Gehalt steckt schon im Angebot selbst: Es hier nochmals zu zählen, hiesse doppelt strafen.
    const state = goalState(sim, playerId, g.type, clubId);
    if (state === 'neutral') continue;
    points += (state === 'met' ? cfg.appeal.met : cfg.appeal.unmet) * (cfg.priorityWeight[g.priority] ?? 0.3);
  }
  return Math.round(points * 10) / 10;
}

/** Ansicht der Ziele eines Spielers im Verein, in dem er spielt. */
export function goalViews(sim: SimulationContext, playerId: number): { type: string; priority: number; state: GoalState }[] {
  const clubId = sim.store.contractOf.get(playerId)?.clubId;
  return [...activeGoals(sim, playerId)].sort((a, b) => a.priority - b.priority)
    .map((g) => ({ type: g.type, priority: g.priority, state: clubId === undefined ? 'neutral' : goalState(sim, playerId, g.type, clubId) }));
}

/** Erste Tage des Monats: Die Stimmung im Kader des Spielers folgt seinen Zielen. */
export function goalsMonth(sim: SimulationContext): void {
  if (sim.userClubId === 0 || sim.date.slice(8) !== '01') return;
  for (const c of sim.store.squad.get(sim.userClubId) ?? []) {
    const state = sim.store.state.get(c.playerId);
    if (!state) continue;
    let delta = 0;
    for (const g of activeGoals(sim, c.playerId)) {
      const s = goalState(sim, c.playerId, g.type, sim.userClubId);
      if (s !== 'neutral') delta += cfg_morale(s) * (cfg.priorityWeight[g.priority] ?? 0.3);
    }
    if (delta === 0) continue;
    state.morale = Math.min(100, Math.max(0, Math.round((state.morale + delta) * 10) / 10));
    sim.store.touch('player_state', state);
  }
}
const cfg_morale = (s: GoalState): number => (s === 'met' ? cfg.monthlyMorale.met : cfg.monthlyMorale.unmet);

/** Saisonende: Erreichte Ziele werden abgehakt und durch neue ersetzt, überholte fallen weg. */
export function reviewGoals(sim: SimulationContext): void {
  const { store } = sim;
  const goals = store.world.player_career_goal.filter((g) => g.status === 'active');
  for (const g of goals) {
    const player = store.player.get(g.playerId);
    const contract = store.contractOf.get(g.playerId);
    if (!player || !contract || g.type === 'retire') continue;
    const age = ageOn(player.dateOfBirth, `${sim.seasonId + 1}-07-01`);
    const overall = store.state.get(g.playerId)!.overall;
    const met = goalState(sim, g.playerId, g.type, contract.clubId) === 'met';
    const outdated = (g.type === 'regular_starter' && age > 24) || (g.type === 'more_salary' && age < 22) || ((g.type === 'higher_league' || g.type === 'international') && age >= 33);
    if (!met && !outdated) continue;
    g.status = met ? 'reached' : 'dropped';
    store.touch('player_career_goal', g);
    const rng = sim.rng('goal-next', sim.seasonId, g.playerId);
    let type = chooseGoal(age, overall, player, rng);
    if (type === g.type || store.world.player_career_goal.some((x) => x.playerId === g.playerId && x.status === 'active' && x.type === type)) type = cfg.followUp[g.type] ?? 'win_title';
    if (store.world.player_career_goal.some((x) => x.playerId === g.playerId && x.status === 'active' && x.type === type)) continue;
    store.insert('player_career_goal', { goalId: store.nextId('player_career_goal'), playerId: g.playerId, type, priority: player.ambition > 60 ? 1 : 2, status: 'active', createdOn: sim.date });
  }
}
