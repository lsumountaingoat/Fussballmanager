import { FORMATION_SLOTS, SQUAD_GROUPS, injuryConfig, matchConfig, type Formation, type Mentality, type Position, type PlayingStyle } from '@fm/config';
import { squadGroupOf, LiveMatch, type Instructions, type LiveSnapshot, type MatchEvent, type MatchResult, type MatchRow, type MatchTeam, type Side, type Tactic } from '@fm/engine';

import { derbyIntensity } from '../simulation/rivalries.ts';
import { deciderOf, standingOf } from '../simulation/competitions.ts';
import type { SimulationContext } from '../simulation/context.ts';
import { buildMatchTeam, forgetTactic } from '../simulation/match-day.ts';
import { PlayError, savedSlots } from './commands.ts';

export const playerName = (sim: SimulationContext, playerId: number): string => {
  const p = sim.store.player.get(playerId);
  return p ? `${p.firstName} ${p.lastName}` : 'Unbekannt';
};

/** Das nächste Spiel des Spielers, auch wenn es erst in Wochen stattfindet. */
export function nextUserMatch(sim: SimulationContext): MatchRow | null {
  let best: MatchRow | null = null;
  for (const m of sim.store.world.match) {
    if (m.status !== 'scheduled' || (m.homeClubId !== sim.userClubId && m.awayClubId !== sim.userClubId)) continue;
    if (!best || m.matchDate < best.matchDate || (m.matchDate === best.matchDate && m.matchId < best.matchId)) best = m;
  }
  return best;
}

export const userMatchToday = (sim: SimulationContext): MatchRow | null => {
  const m = nextUserMatch(sim);
  return m && m.matchDate === sim.date ? m : null;
};

export interface ClubTag { readonly clubId: number; readonly name: string; readonly shortName: string; readonly primaryColor: string; readonly secondaryColor: string; readonly crestSeed: string }
export const clubTag = (sim: SimulationContext, clubId: number): ClubTag => {
  const c = sim.store.club.get(clubId)!;
  return { clubId, name: c.name, shortName: c.shortName, primaryColor: c.primaryColor, secondaryColor: c.secondaryColor, crestSeed: c.crestSeed };
};

export interface MatchHeader {
  readonly matchId: number;
  readonly date: string;
  readonly competition: string;
  readonly stage: string;
  readonly matchday: number;
  readonly home: ClubTag;
  readonly away: ClubTag;
  readonly neutral: boolean;
  readonly knockout: boolean;
  readonly stadium: string;
}

export function matchHeader(sim: SimulationContext, match: MatchRow): MatchHeader {
  const entry = sim.store.world.competition_season.find((s) => s.competitionSeasonId === match.competitionSeasonId)!;
  const stage = sim.stages.get(match.stageId)!;
  return {
    matchId: match.matchId, date: match.matchDate, competition: sim.store.world.competition.find((c) => c.competitionId === entry.competitionId)!.name, stage: stage.name, matchday: match.matchday,
    home: clubTag(sim, match.homeClubId), away: clubTag(sim, match.awayClubId), neutral: match.neutralVenue === 1, knockout: match.tieId !== null,
    stadium: match.neutralVenue === 1 ? 'Neutraler Platz' : sim.store.world.stadium.find((s) => s.clubId === match.homeClubId)!.name,
  };
}

export type Availability = 'ok' | 'injured' | 'suspended' | 'tired';
export interface LineupPlayer { readonly playerId: number; readonly name: string; readonly position: Position; readonly natural: Position; readonly overall: number; readonly fitness: number; readonly morale: number; readonly form: number; readonly status: Availability; readonly note: string | null }
export interface LineupView { readonly formation: Formation; readonly starters: readonly LineupPlayer[]; readonly bench: readonly LineupPlayer[]; readonly automatic: boolean }

/** Warum ein Spieler nicht spielen sollte. Verletzt und gesperrt sind harte Gründe, Müdigkeit ein Hinweis. */
export function availability(sim: SimulationContext, playerId: number, competitionId: number | null): { status: Availability; note: string | null } {
  const injury = sim.injuries.get(playerId);
  if (injury) return { status: 'injured', note: `verletzt bis ${injury.returnDate}` };
  const ban = (sim.suspensions.get(playerId) ?? []).find((s) => s.matchesRemaining > 0 && (competitionId === null || s.competitionId === competitionId));
  if (ban) return { status: 'suspended', note: `gesperrt, noch ${ban.matchesRemaining} Spiel${ban.matchesRemaining === 1 ? '' : 'e'}` };
  const state = sim.store.state.get(playerId)!;
  if (state.fitness < injuryConfig.minFitnessToPlay) return { status: 'tired', note: `Fitness nur ${Math.round(state.fitness)}` };
  return { status: 'ok', note: null };
}

export function lineupPlayer(sim: SimulationContext, playerId: number, position: Position, competitionId: number | null): LineupPlayer {
  const p = sim.store.player.get(playerId)!;
  const s = sim.store.state.get(playerId)!;
  const a = availability(sim, playerId, competitionId);
  const fits = p.primaryPosition === position || (sim.store.secondary.get(playerId) ?? []).includes(position);
  return {
    playerId, name: playerName(sim, playerId), position, natural: p.primaryPosition, overall: s.overall, fitness: Math.round(s.fitness), morale: Math.round(s.morale), form: Math.round(s.form), status: a.status,
    note: a.note ?? (fits ? null : `spielt sonst ${p.primaryPosition}`),
  };
}

/** Die Aufstellung, wie sie im nächsten Spiel gebraucht wird. Ohne Eingabe stellt der Assistent auf. */
export function lineupView(sim: SimulationContext, competitionId: number | null, team?: Pick<MatchTeam, 'lineup' | 'bench'>): LineupView {
  const row = sim.store.world.club_tactic.find((t) => t.clubId === sim.userClubId)!;
  const formation = row.formation as Formation;
  const slots = savedSlots(sim);
  if (team) {
    return {
      formation, automatic: slots.length === 0,
      starters: team.lineup.map((l) => lineupPlayer(sim, l.player.playerId, l.position, competitionId)),
      bench: team.bench.map((p) => lineupPlayer(sim, p.playerId, p.primary, competitionId)),
    };
  }
  const positions = FORMATION_SLOTS[formation];
  return {
    formation, automatic: slots.length === 0,
    starters: slots.filter((l) => l.slot <= 11).map((l) => lineupPlayer(sim, l.playerId, positions[l.slot - 1]!, competitionId)),
    bench: slots.filter((l) => l.slot > 11).map((l) => { const pos = sim.store.player.get(l.playerId)!.primaryPosition; return lineupPlayer(sim, l.playerId, pos, competitionId); }),
  };
}

export interface FormEntry { readonly result: 'S' | 'U' | 'N'; readonly opponent: string; readonly score: string; readonly home: boolean }
export function recentForm(sim: SimulationContext, clubId: number, count = 5): FormEntry[] {
  return sim.store.world.match.filter((m) => m.status === 'played' && (m.homeClubId === clubId || m.awayClubId === clubId))
    .sort((a, b) => (a.matchDate < b.matchDate ? 1 : a.matchDate > b.matchDate ? -1 : b.matchId - a.matchId)).slice(0, count)
    .map((m) => {
      const home = m.homeClubId === clubId;
      const own = (home ? m.homeGoals : m.awayGoals)!;
      const against = (home ? m.awayGoals : m.homeGoals)!;
      const won = own > against || (own === against && (home ? m.homePenalties : m.awayPenalties)! > (home ? m.awayPenalties : m.homePenalties)!);
      return { result: own === against && !won ? 'U' : won ? 'S' : 'N', opponent: sim.store.club.get(home ? m.awayClubId : m.homeClubId)!.shortName, score: `${m.homeGoals}:${m.awayGoals}`, home };
    });
}

export function leaguePosition(sim: SimulationContext, clubId: number): { position: number; of: number; points: number; league: string } | null {
  const league = sim.leagueOf(clubId);
  if (!league) return null;
  const row = standingOf(sim, league).find((r) => r.clubId === clubId);
  const name = sim.store.world.league.find((l) => l.leagueId === sim.store.club.get(clubId)!.leagueId)?.name ?? '';
  return row ? { position: row.position, of: league.clubs, points: row.points, league: name } : null;
}

export interface TacticView { readonly formation: Formation; readonly style: PlayingStyle; readonly mentality: Mentality; readonly instructions: Instructions }
export const tacticView = (sim: SimulationContext, clubId: number): TacticView => {
  const row = sim.store.world.club_tactic.find((t) => t.clubId === clubId)!;
  return { formation: row.formation as Formation, style: row.style as PlayingStyle, mentality: row.mentality as Mentality, instructions: JSON.parse(row.instructions) as Instructions };
};

export interface MatchPreview {
  readonly header: MatchHeader;
  /** Stärke der Rivalität (0 = kein Derby). */
  readonly derby: number;
  readonly isHome: boolean;
  readonly mine: ClubTag & { readonly position: ReturnType<typeof leaguePosition>; readonly form: readonly FormEntry[] };
  readonly theirs: ClubTag & { readonly position: ReturnType<typeof leaguePosition>; readonly form: readonly FormEntry[]; readonly tactic: TacticView; readonly keyPlayers: readonly { readonly playerId: number; readonly name: string; readonly position: Position; readonly overall: number }[]; readonly absent: readonly { readonly name: string; readonly note: string }[] };
  readonly tactic: TacticView;
  readonly lineup: LineupView;
  readonly absent: readonly { readonly name: string; readonly note: string }[];
  readonly warnings: readonly string[];
  readonly coach: boolean;
  /** Tiefenanalyse (Manager-Skill Taktik Stufe 5): Mannschaftsteile des Gegners im Vergleich, sonst null. */
  readonly analysis: readonly { readonly group: string; readonly mine: number; readonly theirs: number }[] | null;
}

/** Hinweise vor dem Anpfiff. Dieselben Regeln wie die Taktikseite. */
export function lineupWarnings(lineup: LineupView): string[] {
  const out: string[] = [];
  for (const p of lineup.starters) {
    if (p.status === 'injured') out.push(`${p.name} ist verletzt und steht in der Startelf.`);
    else if (p.status === 'suspended') out.push(`${p.name} ist gesperrt und steht in der Startelf.`);
    else if (p.status === 'tired') out.push(`${p.name} ist müde (${p.fitness}) und steht in der Startelf.`);
    else if (p.natural !== p.position && p.note) out.push(`${p.name} spielt auf ungewohnter Position (${p.position}).`);
  }
  if (lineup.bench.length < matchConfig.benchSize) out.push(`Die Bank hat nur ${lineup.bench.length} von ${matchConfig.benchSize} Spielern.`);
  if (!lineup.bench.some((p) => p.natural === 'TW')) out.push('Es sitzt kein Ersatztorwart auf der Bank.');
  return out;
}

/** Durchschnittliche Spielstärke der besten Spieler je Mannschaftsteil, eigener Verein gegen Gegner. */
function groupStrengths(sim: SimulationContext, mineId: number, theirsId: number): { group: string; mine: number; theirs: number }[] {
  const average = (clubId: number, group: string): number => {
    const list = (sim.store.squad.get(clubId) ?? []).map((c) => ({ g: squadGroupOf(sim.store.player.get(c.playerId)!.primaryPosition), o: sim.store.state.get(c.playerId)!.overall })).filter((x) => x.g === group).map((x) => x.o).sort((a, b) => b - a).slice(0, 2);
    return list.length === 0 ? 0 : Math.round(list.reduce((a, b) => a + b, 0) / list.length);
  };
  return (Object.keys(SQUAD_GROUPS) as string[]).map((group) => ({ group, mine: average(mineId, group), theirs: average(theirsId, group) }));
}

export function previewMatch(sim: SimulationContext, match: MatchRow, coach: boolean): MatchPreview {
  const entry = sim.store.world.competition_season.find((s) => s.competitionSeasonId === match.competitionSeasonId)!;
  const isHome = match.homeClubId === sim.userClubId;
  const opponentId = isHome ? match.awayClubId : match.homeClubId;
  const team = buildMatchTeam(sim, match, sim.userClubId, opponentId, entry.competitionId, coach);
  const lineup = lineupView(sim, entry.competitionId, team);
  const absence = (clubId: number): { name: string; note: string }[] => (sim.store.squad.get(clubId) ?? []).flatMap((c) => {
    const a = availability(sim, c.playerId, entry.competitionId);
    return a.status === 'injured' || a.status === 'suspended' ? [{ name: playerName(sim, c.playerId), note: a.note! }] : [];
  });
  const key = [...(sim.store.squad.get(opponentId) ?? [])].map((c) => ({ playerId: c.playerId, name: playerName(sim, c.playerId), position: sim.store.player.get(c.playerId)!.primaryPosition, overall: sim.store.state.get(c.playerId)!.overall }))
    .sort((a, b) => b.overall - a.overall || a.playerId - b.playerId).slice(0, 3);
  return {
    header: matchHeader(sim, match), derby: derbyIntensity(sim, match.homeClubId, match.awayClubId), isHome,
    mine: { ...clubTag(sim, sim.userClubId), position: leaguePosition(sim, sim.userClubId), form: recentForm(sim, sim.userClubId) },
    theirs: { ...clubTag(sim, opponentId), position: leaguePosition(sim, opponentId), form: recentForm(sim, opponentId), tactic: tacticView(sim, opponentId), keyPlayers: key, absent: absence(opponentId) },
    tactic: tacticView(sim, sim.userClubId), lineup, absent: absence(sim.userClubId), warnings: lineupWarnings(lineup), coach,
    analysis: sim.effects.deepAnalysis > 0 ? groupStrengths(sim, sim.userClubId, opponentId) : null,
  };
}

// ─────────── Spiel im Ticker ───────────

export interface EventView {
  readonly minute: number;
  readonly type: MatchEvent['type'];
  readonly clubId: number | null;
  readonly mine: boolean | null;
  readonly player: string | null;
  readonly otherPlayer: string | null;
}

export interface LivePlayer { readonly playerId: number; readonly name: string; readonly position: Position; readonly natural: Position; readonly overall: number; readonly fitness: number; readonly goals: number; readonly yellow: number }
export interface LiveView {
  readonly header: MatchHeader;
  readonly minute: number;
  readonly phase: LiveSnapshot['phase'];
  readonly finished: boolean;
  readonly score: { readonly home: number; readonly away: number };
  readonly isHome: boolean;
  readonly mine: { readonly stats: LiveSnapshot['home']; readonly onPitch: readonly LivePlayer[]; readonly bench: readonly LivePlayer[] };
  readonly theirs: { readonly stats: LiveSnapshot['home'] };
  readonly tactic: TacticView;
  readonly newEvents: readonly EventView[];
}

/** Ein Spiel des Spielers, das Minute für Minute läuft. Zwischen den Minuten sind Wechsel und Taktikänderungen erlaubt. */
export class LiveGame {
  readonly #sim: SimulationContext;
  readonly match: MatchRow;
  readonly #live: LiveMatch;
  readonly #side: Side;
  #shown = 0;

  constructor(sim: SimulationContext, match: MatchRow, coach: boolean) {
    this.#sim = sim;
    this.match = match;
    const entry = sim.store.world.competition_season.find((s) => s.competitionSeasonId === match.competitionSeasonId)!;
    const mineHome = match.homeClubId === sim.userClubId;
    this.#side = mineHome ? 'home' : 'away';
    const mine = buildMatchTeam(sim, match, sim.userClubId, mineHome ? match.awayClubId : match.homeClubId, entry.competitionId, coach);
    const theirs = buildMatchTeam(sim, match, mineHome ? match.awayClubId : match.homeClubId, sim.userClubId, entry.competitionId, null);
    const decider = deciderOf(sim, match);
    this.#live = new LiveMatch({ home: mineHome ? mine : theirs, away: mineHome ? theirs : mine, neutral: match.neutralVenue === 1, rng: sim.rng('match', match.matchId), detailed: true, ...(decider ? { decider } : {}) });
  }

  get finished(): boolean { return this.#live.finished; }

  /** Spielt bis zu `minutes` Minuten. Mit `untilBreak` hält es zur Halbzeit an. */
  play(minutes: number, untilBreak = false): LiveView {
    for (let i = 0; i < minutes && !this.#live.finished; i++) {
      const phase = this.#live.snapshot().phase;
      this.#live.playMinute();
      if (untilBreak && this.#live.snapshot().phase !== phase) break;
    }
    return this.view();
  }

  playToEnd(): void { while (!this.#live.finished) this.#live.playMinute(); }

  view(): LiveView {
    const snap = this.#live.snapshot();
    const mine = this.#side === 'home' ? snap.home : snap.away;
    const theirs = this.#side === 'home' ? snap.away : snap.home;
    const events = this.#live.events;
    const newEvents = events.slice(this.#shown).filter((e) => e.type !== 'chance' || e.xg === null || e.xg >= 0.12).map((e) => this.#eventView(e));
    this.#shown = events.length;
    const player = (p: { playerId: number; position: Position; fitness: number; goals?: number; yellow?: number }): LivePlayer => {
      const row = this.#sim.store.player.get(p.playerId)!;
      return { playerId: p.playerId, name: playerName(this.#sim, p.playerId), position: p.position, natural: row.primaryPosition, overall: this.#sim.store.state.get(p.playerId)!.overall, fitness: p.fitness, goals: p.goals ?? 0, yellow: p.yellow ?? 0 };
    };
    return {
      header: matchHeader(this.#sim, this.match), minute: snap.minute, phase: snap.phase, finished: this.#live.finished, score: snap.score, isHome: this.#side === 'home',
      mine: { stats: mine, onPitch: mine.onPitch.map(player), bench: mine.bench.map(player) }, theirs: { stats: theirs }, tactic: { formation: mine.tactic.formation, style: mine.tactic.style, mentality: mine.tactic.mentality, instructions: mine.tactic.instructions }, newEvents,
    };
  }

  #eventView(e: MatchEvent): EventView {
    return {
      minute: e.minute, type: e.type, clubId: e.clubId, mine: e.clubId === null ? null : e.clubId === this.#sim.userClubId,
      player: e.playerId === null ? null : playerName(this.#sim, e.playerId), otherPlayer: e.otherPlayerId === null ? null : playerName(this.#sim, e.otherPlayerId),
    };
  }

  substitute(outId: number, inId: number): void {
    if (this.#live.finished) throw new PlayError('Das Spiel ist vorbei.');
    const snap = this.#live.snapshot();
    const mine = this.#side === 'home' ? snap.home : snap.away;
    if (mine.substitutionsLeft <= 0) throw new PlayError(`Du hast schon alle ${matchConfig.maxSubstitutions} Wechsel gebraucht.`);
    if (!this.#live.substitute(this.#side, outId, inId)) throw new PlayError('Dieser Wechsel ist nicht möglich.');
  }

  changeTactic(change: Partial<Pick<Tactic, 'mentality' | 'style' | 'instructions'>>): void {
    if (this.#live.finished) throw new PlayError('Das Spiel ist vorbei.');
    this.#live.changeTactic(this.#side, change);
  }

  setCoach(on: boolean): void { this.#live.setAiCoach(this.#side, on); }

  result(): MatchResult { return this.#live.result(); }
}

export { forgetTactic };

// ─────────── Spielbericht ───────────

export interface ReportView {
  readonly header: MatchHeader;
  readonly score: { readonly home: number; readonly away: number };
  readonly penalties: { readonly home: number; readonly away: number } | null;
  readonly extraTime: boolean;
  readonly isHome: boolean;
  readonly outcome: 'win' | 'draw' | 'loss';
  readonly stats: MatchResult['stats'];
  readonly events: readonly EventView[];
  readonly ratings: readonly { readonly playerId: number; readonly name: string; readonly position: Position; readonly minutes: number; readonly goals: number; readonly assists: number; readonly rating: number }[];
  readonly injuries: readonly { readonly name: string; readonly type: string; readonly days: number }[];
  readonly table: { readonly before: ReturnType<typeof leaguePosition>; readonly after: ReturnType<typeof leaguePosition> };
  readonly morale: { readonly before: number; readonly after: number };
}

export function reportOf(sim: SimulationContext, match: MatchRow, result: MatchResult, before: { table: ReturnType<typeof leaguePosition>; morale: number }): ReportView {
  const mine = sim.userClubId;
  const isHome = match.homeClubId === mine;
  const own = isHome ? result.homeGoals : result.awayGoals;
  const against = isHome ? result.awayGoals : result.homeGoals;
  const shootout = result.penalties ? (isHome ? result.penalties.home - result.penalties.away : result.penalties.away - result.penalties.home) : 0;
  const squad = sim.store.squad.get(mine) ?? [];
  const average = squad.length === 0 ? 0 : Math.round(squad.reduce((sum, c) => sum + sim.store.state.get(c.playerId)!.morale, 0) / squad.length);
  const view = (e: MatchEvent): EventView => ({
    minute: e.minute, type: e.type, clubId: e.clubId, mine: e.clubId === null ? null : e.clubId === mine,
    player: e.playerId === null ? null : playerName(sim, e.playerId), otherPlayer: e.otherPlayerId === null ? null : playerName(sim, e.otherPlayerId),
  });
  return {
    header: matchHeader(sim, match), score: { home: result.homeGoals, away: result.awayGoals }, penalties: result.penalties, extraTime: result.extraTime, isHome,
    outcome: own > against || (own === against && shootout > 0) ? 'win' : own < against || (own === against && shootout < 0) ? 'loss' : 'draw',
    stats: result.stats, events: result.events.filter((e) => e.type !== 'chance' && e.type !== 'tactical_change').map(view),
    ratings: result.players.filter((p) => p.clubId === mine && p.minutes > 0).map((p) => ({ playerId: p.playerId, name: playerName(sim, p.playerId), position: p.position, minutes: p.minutes, goals: p.goals, assists: p.assists, rating: p.rating })).sort((a, b) => b.rating - a.rating || a.playerId - b.playerId),
    injuries: result.players.filter((p) => p.clubId === mine && p.injury).map((p) => ({ name: playerName(sim, p.playerId), type: p.injury!.type, days: p.injury!.days })),
    table: { before: before.table, after: leaguePosition(sim, mine) }, morale: { before: before.morale, after: average },
  };
}

export const averageMorale = (sim: SimulationContext): number => {
  const squad = sim.store.squad.get(sim.userClubId) ?? [];
  return squad.length === 0 ? 0 : Math.round(squad.reduce((sum, c) => sum + sim.store.state.get(c.playerId)!.morale, 0) / squad.length);
};


