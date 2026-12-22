import { abilityActive, matchXp } from './manager.ts';
import { ABILITIES, chemistryConfig, injuryConfig, matchConfig, suspensionConfig, type Attribute, type Formation, type Mentality, type PlayingStyle } from '@fm/config';
import { FORMATION_SLOTS } from '@fm/config';
import {
  chemistryTarget, type ChemistryInput, fitnessFactor, nextChemistry, nextForm, nextMorale, overallAt, round, selectLineup, shiftMentality, simulateMatch,
  type Instructions, type MatchPlayer, type MatchResult, type MatchRow, type MatchTeam, type PlayerLine, type Tactic,
} from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import { deciderOf, PLAYOFF_ORDER } from './competitions.ts';
import { matchAttendance, userBonuses } from './finance.ts';
import { addDays, type SimulationContext } from './context.ts';

/** Spielt alle Spiele eines Tages, in der Reihenfolge ihrer Nummer. */
export function playMatches(sim: SimulationContext): MatchRow[] {
  const matches = [...(sim.matchesByDate.get(sim.date) ?? [])].filter((m) => m.status === 'scheduled').sort((a, b) => a.matchId - b.matchId);
  for (const match of matches) playMatch(sim, match);
  return matches;
}

function playMatch(sim: SimulationContext, match: MatchRow): void {
  const entry = sim.store.world.competition_season.find((s) => s.competitionSeasonId === match.competitionSeasonId)!;
  const { competitionId } = entry;
  const detailed = match.homeClubId === sim.userClubId || match.awayClubId === sim.userClubId;
  const home = buildTeam(sim, match, match.homeClubId, match.awayClubId, competitionId);
  const away = buildTeam(sim, match, match.awayClubId, match.homeClubId, competitionId);
  const decider = deciderOf(sim, match);
  const played = sim.userResults.get(match.matchId);
  sim.userResults.delete(match.matchId);
  const result = played ?? simulateMatch({ home, away, neutral: match.neutralVenue === 1, rng: sim.rng('match', match.matchId), detailed, ...(decider ? { decider } : {}) });
  record(sim, match, result, competitionId, detailed);
}

/** Grober Kadervergleich für die Grundhaltung: Aussenseiter vorsichtiger, Favoriten offensiver. */
function strengthOf(sim: SimulationContext, clubId: number): number {
  const top = sim.store.squad.get(clubId)!.map((c) => sim.store.state.get(c.playerId)!.overall).sort((a, b) => b - a).slice(0, 14);
  return top.reduce((a, b) => a + b, 0) / Math.max(1, top.length);
}

const CACHE = new WeakMap<object, Map<number, Tactic>>();

/** Gespeicherte Taktik eines Vereins. */
function tacticOf(sim: SimulationContext, clubId: number): { tactic: Tactic; row: (typeof sim.store.world.club_tactic)[number] } {
  const row = sim.store.world.club_tactic.find((t) => t.clubId === clubId)!;
  let cache = CACHE.get(sim);
  if (!cache) CACHE.set(sim, (cache = new Map()));
  let tactic = cache.get(clubId);
  if (!tactic) {
    tactic = { formation: row.formation as Formation, style: row.style as PlayingStyle, mentality: row.mentality as Mentality, instructions: JSON.parse(row.instructions) as Instructions };
    cache.set(clubId, tactic);
  }
  return { tactic, row };
}

/** Nach einer Änderung der Taktik des Spielers muss die gemerkte Fassung weg. */
export function forgetTactic(sim: SimulationContext, clubId: number): void { CACHE.get(sim)?.delete(clubId); }

export function matchPlayer(sim: SimulationContext, playerId: number): MatchPlayer {
  const { store } = sim;
  const p = store.player.get(playerId)!;
  const s = store.state.get(playerId)!;
  return {
    playerId, primary: p.primaryPosition, secondary: store.secondary.get(playerId) ?? [], attributes: store.attributes.get(playerId)! as Record<Attribute, number>, overall: s.overall, fitness: s.fitness, morale: s.morale, form: s.form,
    age: ageOn(p.dateOfBirth, sim.date), injuryProneness: p.injuryProneness,
  };
}

/** Rahmen eines Spiels für den Spieler: Mannschaftsteile werden wie für die KI gebaut, die Aufstellung kommt aus `lineup_slot`. */
export function buildMatchTeam(sim: SimulationContext, match: MatchRow, clubId: number, opponentId: number, competitionId: number, coach: boolean | null = true): MatchTeam {
  return buildTeam(sim, match, clubId, opponentId, competitionId, coach);
}

function buildTeam(sim: SimulationContext, match: MatchRow, clubId: number, opponentId: number, competitionId: number, humanCoach: boolean | null = null): MatchTeam {
  const { store } = sim;
  const { tactic, row } = tacticOf(sim, clubId);
  const profile = store.world.club_ai_profile.find((p) => p.clubId === clubId)!;
  const isAvailable = (playerId: number): boolean =>
    !sim.injuries.has(playerId) && !(sim.suspensions.get(playerId) ?? []).some((s) => s.competitionId === competitionId && s.matchesRemaining > 0);
  const players = store.squad.get(clubId)!.filter((c) => isAvailable(c.playerId)).map((c) => matchPlayer(sim, c.playerId));
  const fit = players.filter((p) => p.fitness >= injuryConfig.minFitnessToPlay);
  const pool = fit.length >= 14 ? fit : players;
  // Bei vielen Ausfällen helfen die Besten aus der eigenen Akademie aus.
  const needsKeeper = !pool.some((p) => p.primary === 'TW');
  if (pool.length < 14 || needsKeeper) {
    const youth = store.world.player.filter((p) => p.youthClubId === clubId && p.careerStatus === 'youth' && isAvailable(p.playerId)).map((p) => matchPlayer(sim, p.playerId)).sort((a, b) => b.overall - a.overall || a.playerId - b.playerId);
    if (needsKeeper) pool.push(...youth.filter((p) => p.primary === 'TW').slice(0, 1));
    pool.push(...youth.filter((p) => !pool.includes(p) && p.primary !== 'TW').slice(0, Math.max(0, 14 - pool.length)));
  }

  const own = strengthOf(sim, clubId);
  const other = strengthOf(sim, opponentId);
  const gap = own - other;
  const weights = matchConfig.lineup.importance;
  const isPlayoff = sim.stages.get(match.stageId)!.stageOrder >= PLAYOFF_ORDER;
  const importance = match.tieId === null ? weights.league : isPlayoff ? weights.playoff : gap >= weights.cupGap ? weights.cupAgainstWeaker : weights.cup;
  const automatic = (): ReturnType<typeof selectLineup> => selectLineup({ players: pool, formation: tactic.formation, rotation: profile.squadRotation, importance, rng: sim.rng('lineup', match.matchId, clubId) });
  const chosen = humanCoach === null ? null : humanLineup(sim, clubId, tactic.formation, pool, automatic);
  const { lineup, bench } = chosen ?? automatic();
  const { adaptFromGap } = matchConfig.coaching;
  // Die KI passt die Grundhaltung dem Kräfteverhältnis an. Wer selbst führt, bestimmt sie.
  const mentality = humanCoach === null ? shiftMentality(tactic.mentality, gap > adaptFromGap ? 1 : gap < -adaptFromGap ? -1 : 0) : tactic.mentality;
  return {
    clubId, tactic: { ...tactic, mentality }, chemistry: clubId === sim.userClubId ? Math.min(100, row.chemistry * (1 + sim.effects.chemistryBoost + (abilityActive(sim, 'intensiveAnalysis') ? ABILITIES.intensiveAnalysis.chemistryBoost : 0))) : row.chemistry,
    ...(clubId === sim.userClubId && sim.effects.halftimeRecovery > 0 ? { halftimeRecovery: sim.effects.halftimeRecovery } : {}), familiarity: store.world.tactic_familiarity.find((f) => f.clubId === clubId && f.formation === tactic.formation)?.value ?? 20,
    medicalLevel: store.facilities.get(clubId)!['medical']!, tacticalRisk: profile.tacticalRisk, lineup, bench, aiCoach: humanCoach ?? true,
  };
}

/**
 * Aufstellung aus `lineup_slot`. Fehlt jemand (verletzt, gesperrt, nicht mehr im Kader), springt der beste verfügbare Spieler ein.
 * Ohne gespeicherte Aufstellung gibt es null: dann stellt der Assistent auf (Automatik).
 */
function humanLineup(sim: SimulationContext, clubId: number, formation: Tactic['formation'], pool: readonly MatchPlayer[], automatic: () => ReturnType<typeof selectLineup>): ReturnType<typeof selectLineup> | null {
  const slots = sim.store.world.lineup_slot.filter((l) => l.clubId === clubId).sort((a, b) => a.slot - b.slot);
  if (slots.length === 0) return null;
  const available = new Map(pool.map((p) => [p.playerId, p]));
  const used = new Set<number>();
  const take = (id: number | undefined): MatchPlayer | null => {
    const player = id === undefined ? undefined : available.get(id);
    if (!player || used.has(player.playerId)) return null;
    used.add(player.playerId);
    return player;
  };
  const positions = FORMATION_SLOTS[formation];
  const picks = positions.map((_, i) => take(slots.find((l) => l.slot === i + 1)?.playerId));
  const lineup = positions.map((position, i) => {
    if (picks[i]) return { player: picks[i]!, position };
    // Ersatz für einen Ausfall: der Stärkste, der noch frei ist. Der Torwart nur im Tor.
    const rest = [...available.values()].filter((p) => !used.has(p.playerId) && (position === 'TW') === (p.primary === 'TW'));
    const best = rest.sort((a, b) => overallAt(b, position) * fitnessFactor(b.fitness) - overallAt(a, position) * fitnessFactor(a.fitness) || a.playerId - b.playerId)[0];
    if (!best) return null;
    used.add(best.playerId);
    return { player: best, position };
  }).filter((x): x is { player: MatchPlayer; position: (typeof positions)[number] } => x !== null);
  if (lineup.length < positions.length) return automatic();
  const bench = slots.filter((l) => l.slot > 11).map((l) => take(l.playerId)).filter((p): p is MatchPlayer => p !== null);
  const fill = [...available.values()].filter((p) => !used.has(p.playerId)).sort((a, b) => b.overall * fitnessFactor(b.fitness) - a.overall * fitnessFactor(a.fitness) || a.playerId - b.playerId);
  if (!bench.some((p) => p.primary === 'TW')) { const keeper = fill.find((p) => p.primary === 'TW'); if (keeper) { bench.push(keeper); used.add(keeper.playerId); } }
  for (const p of fill) { if (bench.length >= matchConfig.benchSize) break; if (!used.has(p.playerId)) { bench.push(p); used.add(p.playerId); } }
  return { lineup, bench: bench.slice(0, matchConfig.benchSize) };
}

function record(sim: SimulationContext, match: MatchRow, result: MatchResult, competitionId: number, detailed: boolean): void {
  const { store } = sim;
  match.homeGoals = result.homeGoals;
  match.awayGoals = result.awayGoals;
  match.homePenalties = result.penalties?.home ?? null;
  match.awayPenalties = result.penalties?.away ?? null;
  match.wentToExtraTime = result.extraTime ? 1 : 0;
  match.status = 'played';
  match.attendance = matchAttendance(sim, match);
  store.touch('match', match);
  sim.countMatch(match);
  if (detailed) recordDetails(sim, match, result);

  const lines = new Map(result.players.map((p) => [p.playerId, p]));
  for (const clubId of [match.homeClubId, match.awayClubId]) {
    const own = clubId === match.homeClubId ? result.homeGoals : result.awayGoals;
    const against = clubId === match.homeClubId ? result.awayGoals : result.homeGoals;
    serveSuspensions(sim, clubId, competitionId);
    afterMatch(sim, clubId, own > against ? 'win' : own < against ? 'loss' : 'draw', lines);
    if (clubId === sim.userClubId) {
      const pens = clubId === match.homeClubId ? (match.homePenalties ?? 0) - (match.awayPenalties ?? 0) : (match.awayPenalties ?? 0) - (match.homePenalties ?? 0);
      matchXp(sim, match.matchId, own > against || (own === against && pens > 0) ? 'win' : own < against || (own === against && pens < 0) ? 'loss' : 'draw');
    }
  }
  for (const line of result.players) recordPlayer(sim, match, line, competitionId);
  if (sim.userClubId !== 0 && (match.homeClubId === sim.userClubId || match.awayClubId === sim.userClubId)) userBonuses(sim, match, result.players);
}

/** Jedes Spiel in diesem Wettbewerb zählt für alle Gesperrten des Vereins. Neue Sperren kommen erst danach dazu. */
function serveSuspensions(sim: SimulationContext, clubId: number, competitionId: number): void {
  for (const contract of sim.store.squad.get(clubId)!) {
    const list = sim.suspensions.get(contract.playerId);
    if (!list) continue;
    for (const s of list) {
      if (s.competitionId !== competitionId || s.matchesRemaining === 0) continue;
      s.matchesRemaining -= 1;
      sim.store.touch('player_suspension', s);
    }
  }
}

function recordPlayer(sim: SimulationContext, match: MatchRow, line: PlayerLine, competitionId: number): void {
  const { store } = sim;
  const isYouth = store.player.get(line.playerId)!.careerStatus === 'youth';
  if (isYouth && !store.world.player_career_event.some((e) => e.playerId === line.playerId)) {
    store.insert('player_career_event', {
      careerEventId: store.nextId('player_career_event'), playerId: line.playerId, eventDate: sim.date, type: 'debut', clubId: line.clubId, competitionId, description: `Erster Einsatz für ${store.club.get(line.clubId)!.name}, noch als Jugendspieler`,
    });
  }
  const stats = sim.statsFor(line.playerId, line.clubId, competitionId);
  const before = stats.yellowCards;
  stats.appearances += 1;
  stats.starts += line.started ? 1 : 0;
  stats.minutesPlayed += line.minutes;
  stats.goals += line.goals;
  stats.assists += line.assists;
  // Gelb-Rot zählt als Platzverweis, nicht als zwei Verwarnungen.
  stats.yellowCards += line.sentOff === 'secondYellow' ? 0 : line.yellow;
  stats.redCards += line.sentOff === 'no' ? 0 : 1;
  stats.ratingSum = round(stats.ratingSum + line.rating, 1);
  sim.minutes.set(line.playerId, (sim.minutes.get(line.playerId) ?? 0) + line.minutes);

  const rules = suspensionConfig;
  const ban =
    line.sentOff === 'straightRed' ? sim.rng('ban', match.matchId, line.playerId).int(rules.straightRed[0], rules.straightRed[1])
    : line.sentOff === 'secondYellow' ? rules.secondYellow
    : Math.floor(stats.yellowCards / rules.yellowsPerBan) > Math.floor(before / rules.yellowsPerBan) ? 1 : 0;
  if (ban > 0) {
    const row = { suspensionId: store.nextId('player_suspension'), playerId: line.playerId, competitionId, matchesRemaining: ban, reason: line.sentOff === 'straightRed' ? 'Rote Karte' : line.sentOff === 'secondYellow' ? 'Gelb-Rote Karte' : `${stats.yellowCards}. Verwarnung` };
    store.insert('player_suspension', row);
    sim.addSuspension(row);
  }
  if (line.injury) injure(sim, line.playerId, line.injury, match.matchId);
}

export function injure(sim: SimulationContext, playerId: number, injury: { type: string; days: number }, matchId: number | null): void {
  if (sim.injuries.has(playerId)) return;
  const row = { injuryId: sim.store.nextId('player_injury'), playerId, type: injury.type, startDate: sim.date, returnDate: addDays(sim.date, injury.days), matchId, status: 'active' as const };
  sim.store.insert('player_injury', row);
  sim.injuries.set(playerId, row);
}

/** Fitness, Form, Moral, Integration und Teamchemie nach dem Spiel. */
function afterMatch(sim: SimulationContext, clubId: number, outcome: 'win' | 'draw' | 'loss', lines: ReadonlyMap<number, PlayerLine>): void {
  const { store } = sim;
  const squad = store.squad.get(clubId)!;
  for (const contract of squad) {
    const state = store.state.get(contract.playerId)!;
    const line = lines.get(contract.playerId);
    if (line) state.fitness = line.fitnessAfter;
    state.form = nextForm(state.form, line && line.minutes >= matchConfig.playerRating.minMinutes ? line.rating : null);
    if (!sim.injuries.has(contract.playerId)) {
      const next = nextMorale(state.morale, outcome, line?.minutes ?? 0, contract.squadRole);
      state.morale = clubId === sim.userClubId ? round(Math.min(100, Math.max(0, state.morale + moraleDelta(sim, next - state.morale, outcome, line?.minutes ?? 0))), 1) : next;
    }
    state.integration = Math.min(100, state.integration + (line ? chemistryConfig.integrationPerMatch : 1) * (clubId === sim.userClubId ? 1 + sim.effects.integrationSpeed : 1));
    store.touch('player_state', state);
  }
  for (const line of lines.values()) {
    if (line.clubId !== clubId || store.contractOf.has(line.playerId)) continue;
    const state = store.state.get(line.playerId)!;
    state.fitness = line.fitnessAfter;
    store.touch('player_state', state);
  }

  const { row, tactic } = tacticOf(sim, clubId);
  let familiarity = 0;
  for (const f of store.world.tactic_familiarity) {
    if (f.clubId !== clubId) continue;
    const played = f.formation === tactic.formation;
    f.value = round(played ? Math.min(chemistryConfig.familiarityMax, f.value + chemistryConfig.familiarityPerMatch * (clubId === sim.userClubId ? 1 + sim.effects.familiarityGain : 1)) : Math.max(0, f.value - chemistryConfig.otherFormationLoss), 1);
    if (played) familiarity = f.value;
    store.touch('tactic_familiarity', f);
  }
  const previous = row.chemistry;
  row.chemistry = nextChemistry(row.chemistry, chemistryTarget(chemistryInput(sim, clubId, familiarity)));
  if (clubId === sim.userClubId && sim.effects.chemistryRate > 0) row.chemistry = round(Math.min(100, Math.max(0, previous + (row.chemistry - previous) * (1 + sim.effects.chemistryRate))), 1);
  store.touch('club_tactic', row);
}

/** Eingabe der Teamchemie. Führungsspieler und Kapitän bilden die Hierarchie. */
export function chemistryInput(sim: SimulationContext, clubId: number, familiarity: number): ChemistryInput {
  const { store } = sim;
  const squad = store.squad.get(clubId)!;
  const captainId = store.club.get(clubId)!.captainId;
  const leaders = squad.filter((c) => c.squadRole === 'team_leader' || c.squadRole === 'leader' || c.playerId === captainId);
  return {
    relationshipSum: sim.relationshipSum.get(clubId) ?? 0, squadSize: squad.length, integration: squad.map((c) => store.state.get(c.playerId)!.integration), morale: squad.map((c) => store.state.get(c.playerId)!.morale), familiarity,
    leadership: leaders.map((c) => store.attributes.get(c.playerId)!.leadership),
  };
}

/**
 * Moralveränderung des Spieler-Vereins nach einem Spiel: Gewinne wachsen mit Führung, Rückschläge nach Niederlagen
 * werden durch Medienarbeit gedämpft, harte Entscheidungen (Bank) durch Führung.
 */
function moraleDelta(sim: SimulationContext, delta: number, outcome: 'win' | 'draw' | 'loss', minutes: number): number {
  const fx = sim.effects;
  if (delta >= 0) return delta * (1 + fx.moraleGain);
  let relief = 0;
  if (outcome === 'loss') relief += fx.pressureRelief;
  if (minutes === 0) relief += fx.hardDecisions;
  return delta * (1 - Math.min(0.6, relief));
}

/** Ereignisse und Einzelwerte, nur für Spiele des eigenen Vereins (E-22). */
function recordDetails(sim: SimulationContext, match: MatchRow, result: MatchResult): void {
  const { store } = sim;
  const { matchId } = match;
  result.events.forEach((e, seq) => store.insert('match_event', { matchId, seq, ...e }));
  store.insert('match_stats', { matchId, clubId: match.homeClubId, ...result.stats.home });
  store.insert('match_stats', { matchId, clubId: match.awayClubId, ...result.stats.away });
  for (const p of result.players) store.insert('player_match_stats', { matchId, playerId: p.playerId, clubId: p.clubId, started: p.started ? 1 : 0, position: p.position, minutesPlayed: p.minutes, goals: p.goals, assists: p.assists, rating: p.rating });
}
