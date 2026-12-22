import { developmentConfig, injuryConfig, squadPlanningConfig, trainingConfig, type Attribute } from '@fm/config';
import { drawInjury, injuryRiskFactor, lateSigning, marketValue, monthlyProgress, recover, round, seasonFactor, starBrake, trainingQuality, type PlayerRow } from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import { monthsBetween, weekday, type SimulationContext } from './context.ts';
import { injure } from './match-day.ts';
import { boostsFor, relationshipDrift, userPlanEffects } from './training.ts';
import { planningClub, poolPlayer, refreshRoles, signPlayer } from './squads.ts';

/** Verletzte kehren zurück, alle anderen erholen sich. */
export function recoverPlayers(sim: SimulationContext): void {
  const { store } = sim;
  for (const [playerId, injury] of [...sim.injuries]) {
    if (injury.returnDate > sim.date) continue;
    injury.status = 'healed';
    store.touch('player_injury', injury);
    sim.injuries.delete(playerId);
    const state = store.state.get(playerId);
    if (state) { state.fitness = injuryConfig.fitnessAfterReturn; store.touch('player_state', state); }
  }
  for (const state of store.world.player_state) {
    if (state.fitness >= 100 || sim.injuries.has(state.playerId)) continue;
    const contract = store.contractOf.get(state.playerId);
    const player = store.player.get(state.playerId)!;
    const recovered = recover(state.fitness, ageOn(player.dateOfBirth, sim.date), contract ? store.facilities.get(contract.clubId)!['medical']! : 3);
    state.fitness = contract?.clubId === sim.userClubId ? Math.min(100, state.fitness + (recovered - state.fitness) * (1 + sim.effects.recovery)) : recovered;
    store.touch('player_state', state);
  }
}

/** Einmal pro Woche: Verletzungen im Training. */
export function trainingInjuries(sim: SimulationContext): void {
  if (weekday(sim.date) !== 1) return;
  const { store } = sim;
  const plan = userPlanEffects(sim);
  for (const [clubId, squad] of store.squad) {
    const rng = sim.rng('training-injury', sim.date, clubId);
    const medical = store.facilities.get(clubId)!['medical']!;
    for (const { playerId } of squad) {
      if (sim.injuries.has(playerId)) continue;
      const player = store.player.get(playerId)!;
      const risk = injuryConfig.perTrainingWeek * injuryRiskFactor(ageOn(player.dateOfBirth, sim.date), player.injuryProneness, store.state.get(playerId)!.fitness, medical) * (clubId === sim.userClubId ? (1 - sim.effects.injuryReduction) * plan.injuryFactor : 1);
      if (rng.chance(round(risk, 8))) injure(sim, playerId, drawInjury(medical, rng), null);
    }
  }
}

function playingTimeShare(sim: SimulationContext, player: PlayerRow): number {
  const assumed = developmentConfig.assumedPlayingTime;
  const contract = sim.store.contractOf.get(player.playerId);
  if (!contract) return assumed[player.careerStatus] ?? 0.1;
  const matches = sim.clubMatches.get(contract.clubId) ?? 0;
  // Reservevereine spielen ausserhalb der Simulation, zu Saisonbeginn fehlen noch Minuten.
  if (matches < developmentConfig.realMinutesFromMatch) return assumed[contract.squadRole]!;
  return Math.min(1, (sim.minutes.get(player.playerId) ?? 0) / (90 * matches));
}

/** Trainingsqualität: Einrichtungen, dazu für den Spieler-Verein Skills und Trainingswoche. Bleibt in der Bandbreite aus Bible 8.3. */
function trainingOf(sim: SimulationContext, facilities: Record<string, number> | undefined, youth: boolean, clubId: number | null | undefined, age: number, planFactor: number): number {
  if (!facilities) return 1;
  const base = youth ? trainingQuality(facilities['youthAcademy']!, facilities['coachingStaff']!) : trainingQuality(facilities['trainingCentre']!, facilities['coachingStaff']!);
  if (clubId !== sim.userClubId || sim.userClubId === 0) return base;
  const q = trainingConfig.quality;
  return Math.min(q.max, Math.max(q.min, base * planFactor * (1 + sim.effects.devSpeed + (age <= 21 ? sim.effects.youthBoost : 0))));
}

/** Am 28. jedes Monats: ein Zwölftel der Saisonentwicklung für alle aktiven und künftigen Profis, dazu neue Marktwerte. */
export function monthlyDevelopment(sim: SimulationContext): void {
  if (!sim.date.endsWith('-28')) return;
  const { store } = sim;
  const plan = userPlanEffects(sim);
  relationshipDrift(sim);
  const brakeCfg = developmentConfig.starBrake;
  let elites = 0;
  for (const p of store.world.player) if (p.careerStatus !== 'future' && p.careerStatus !== 'retired' && store.state.get(p.playerId)!.overall >= brakeCfg.eliteFrom) elites += 1;
  const brake = starBrake(elites);
  for (const player of store.world.player) {
    if (player.careerStatus === 'future') continue;
    const { playerId } = player;
    const state = store.state.get(playerId)!;
    const row = store.attributes.get(playerId)!;
    const hidden = store.potential.get(playerId)!;
    const contract = store.contractOf.get(playerId);
    const facilities = store.facilities.get(contract?.clubId ?? player.youthClubId ?? 0);
    const age = ageOn(player.dateOfBirth, sim.date);
    const progress = monthlyProgress({
      position: player.primaryPosition, attributes: row as Record<Attribute, number>, limits: store.limits.get(playerId)!, hiddenPotential: hidden.hiddenPotential, developmentRate: hidden.developmentRate, declineRate: hidden.declineRate, peakAge: hidden.peakAge, age,
      eliteBrake: state.overall >= brakeCfg.fromOverall ? brake : 1,
      training: trainingOf(sim, facilities, player.careerStatus === 'youth', contract?.clubId ?? player.youthClubId, age, plan.qualityFactor),
      playingTimeShare: playingTimeShare(sim, player), ...((contract?.clubId ?? player.youthClubId) === sim.userClubId && sim.userClubId !== 0 ? { boosts: boostsFor(sim, plan, playerId, player.primaryPosition === 'TW') } : {}), morale: state.morale, professionalism: player.professionalism, seasonFactor: seasonFactor(sim.rng('development', sim.seasonId, playerId)),
    });
    if (progress) {
      Object.assign(row, progress.attributes);
      store.touch('player_attributes', row);
    }
    const overall = progress?.overall ?? state.overall;
    const value = contract ? marketValue(overall, age, monthsBetween(sim.date, contract.endDate)) : 0;
    if (overall !== state.overall || value !== state.marketValue) {
      state.overall = overall;
      state.marketValue = value;
      store.touch('player_state', state);
    }
  }
}

/** Vereine mit freien Plätzen verpflichten an wenigen Tagen im Sommer Vereinslose, auch neue 18-Jährige. */
export function lateSignings(sim: SimulationContext): void {
  if (!(squadPlanningConfig.lateSigningDates as readonly string[]).includes(sim.date.slice(5))) return;
  const { store } = sim;
  const free = new Map(store.world.player.filter((p) => p.careerStatus === 'free_agent').map((p) => [p.playerId, poolPlayer(sim, p)]));
  let changed = false;
  for (const clubId of sim.rng('late-order', sim.date).shuffle([...store.squad.keys()].sort((a, b) => a - b))) {
    const rng = sim.rng('late-signing', sim.date, clubId);
    const playerId = lateSigning(planningClub(sim, clubId), [...free.values()], rng);
    if (playerId === null) continue;
    free.delete(playerId);
    signPlayer(sim, playerId, clubId, sim.date, rng);
    refreshRoles(sim, clubId);
    changed = true;
  }
  if (changed) sim.refreshRelationships();
}
