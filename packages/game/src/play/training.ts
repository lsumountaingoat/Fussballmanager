import { chemistryConfig, FOCUS_ATTRIBUTES, INTENSITIES, TRAINING_FOCUSES, trainingConfig as cfg, type Intensity, type Position, type TrainingFocus } from '@fm/config';
import { chemistryParts, chemistryPercent } from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import type { SimulationContext } from '../simulation/context.ts';
import { chemistryInput } from '../simulation/match-day.ts';
import { campCost, conflictsOf, dilution, individualCount, individualFocusOf, MEASURE_KINDS, measureReadyOn, newcomers, planEffects, planOf, whyNoCamp, whyNoMeasure, type MeasureKind } from '../simulation/training.ts';
import { playerName } from './matchday.ts';

export interface TrainingView {
  readonly plan: readonly { readonly weekday: number; readonly focus: TrainingFocus; readonly intensity: Intensity }[];
  /** Wirkung des Plans gegenüber dem Standardplan, in Prozent. */
  readonly effect: { readonly quality: number; readonly injuryRisk: number; readonly areas: readonly { readonly focus: TrainingFocus; readonly boost: number }[] };
  readonly individual: { readonly count: number; readonly max: number; readonly diluteFrom: number; readonly diluted: boolean; readonly strength: number };
  readonly squad: readonly { readonly playerId: number; readonly name: string; readonly position: Position; readonly age: number; readonly focus: TrainingFocus | null; readonly injured: boolean }[];
  readonly camps: {
    readonly days: number;
    readonly costs: Readonly<Record<Intensity, number>>;
    readonly list: readonly { readonly activityId: number; readonly start: string; readonly end: string; readonly status: string; readonly cancellable: boolean; readonly intensity: string; readonly cost: number; readonly result: { readonly chemistry: number; readonly fitness: number; readonly familiarity: number; readonly injured: number } | null }[];
  };
  readonly focuses: readonly TrainingFocus[];
  readonly intensities: readonly Intensity[];
}

export function trainingView(sim: SimulationContext): TrainingView {
  const plan = planOf(sim);
  const fx = planEffects(plan);
  const squad = [...(sim.store.squad.get(sim.userClubId) ?? [])].map((c) => {
    const p = sim.store.player.get(c.playerId)!;
    return { playerId: c.playerId, name: playerName(sim, c.playerId), position: p.primaryPosition as Position, age: ageOn(p.dateOfBirth, sim.date), focus: individualFocusOf(sim, c.playerId), injured: sim.injuries.has(c.playerId) };
  }).sort((a, b) => (a.position < b.position ? -1 : a.position > b.position ? 1 : a.playerId - b.playerId));
  const count = individualCount(sim);
  const costs = Object.fromEntries(INTENSITIES.map((i) => [i, campCost(sim, i)])) as Record<Intensity, number>;
  return {
    plan,
    effect: {
      quality: Math.round((fx.qualityFactor - 1) * 100), injuryRisk: Math.round((fx.injuryFactor - 1) * 100),
      areas: TRAINING_FOCUSES.filter((f) => FOCUS_ATTRIBUTES[f].length > 0).map((focus) => {
        const list = FOCUS_ATTRIBUTES[focus].map((a) => fx.boosts.get(a) ?? 0);
        return { focus, boost: Math.round((list.reduce((s, v) => s + v, 0) / list.length) * 100) };
      }),
    },
    individual: { count, max: cfg.individual.maxPlayers, diluteFrom: cfg.individual.diluteFrom, diluted: count >= cfg.individual.diluteFrom, strength: Math.round(dilution(count) * 100) },
    squad,
    camps: {
      days: cfg.camp.days, costs,
      list: sim.store.world.team_activity.filter((a) => a.clubId === sim.userClubId && a.type === 'training_camp').sort((a, b) => (a.startDate < b.startDate ? 1 : -1)).slice(0, cfg.view.recentActivities).map((a) => {
        const e = JSON.parse(a.effects ?? '{}') as { intensity?: string; chemistry?: number; fitness?: number; familiarity?: number; injured?: number };
        return { activityId: a.activityId, start: a.startDate, end: a.endDate, status: a.status, cancellable: a.status === 'planned' && a.startDate > sim.date, intensity: e.intensity ?? 'normal', cost: a.cost, result: a.status === 'completed' ? { chemistry: e.chemistry ?? 0, fitness: e.fitness ?? 0, familiarity: e.familiarity ?? 0, injured: e.injured ?? 0 } : null };
      }),
    },
    focuses: TRAINING_FOCUSES, intensities: INTENSITIES,
  };
}

export const campProblem = (sim: SimulationContext, start: string, intensity: string): string | null => whyNoCamp(sim, start, intensity);

export interface ChemistryView {
  readonly chemistry: number;
  /** Einfluss auf die Mannschaftsleistung in Prozent (Bible 7.7). */
  readonly modifierPercent: number;
  readonly familiarity: number;
  readonly parts: readonly { readonly key: 'relationships' | 'integration' | 'hierarchy' | 'morale' | 'familiarity'; readonly value: number; readonly weight: number }[];
  readonly captain: { readonly playerId: number; readonly name: string; readonly leadership: number } | null;
  readonly leaders: readonly { readonly playerId: number; readonly name: string; readonly role: string; readonly leadership: number; readonly isCaptain: boolean }[];
  readonly conflicts: readonly { readonly playerAId: number; readonly playerBId: number; readonly a: string; readonly b: string; readonly value: number }[];
  readonly newcomers: readonly { readonly playerId: number; readonly name: string; readonly integration: number }[];
  readonly measures: readonly { readonly kind: MeasureKind; readonly cost: number; readonly cooldownDays: number; readonly readyOn: string | null; readonly blocked: string | null; readonly range: readonly [number, number] }[];
  readonly recent: readonly { readonly date: string; readonly type: string; readonly chemistry: number | null }[];
}

export function chemistryView(sim: SimulationContext): ChemistryView {
  const { store } = sim;
  const row = store.world.club_tactic.find((t) => t.clubId === sim.userClubId)!;
  const familiarity = store.world.tactic_familiarity.find((f) => f.clubId === sim.userClubId && f.formation === row.formation)?.value ?? 20;
  const input = chemistryInput(sim, sim.userClubId, familiarity);
  const parts = chemistryParts(input);
  const w = chemistryConfig.weights;
  const weight = { relationships: w.relationships, integration: w.integration + w.sharedMinutes, hierarchy: w.hierarchy, morale: w.morale, familiarity: w.tacticalFamiliarity } as const;
  const c = row.chemistry;
  const modifier = chemistryPercent(c);
  const club = store.club.get(sim.userClubId)!;
  const squad = store.squad.get(sim.userClubId)!;
  const lead = (id: number): number => store.attributes.get(id)!.leadership;
  const leaders = squad.filter((s) => s.squadRole === 'team_leader' || s.squadRole === 'leader' || s.playerId === club.captainId)
    .map((s) => ({ playerId: s.playerId, name: playerName(sim, s.playerId), role: s.squadRole, leadership: Math.round(lead(s.playerId)), isCaptain: s.playerId === club.captainId }))
    .sort((a, b) => Number(b.isCaptain) - Number(a.isCaptain) || b.leadership - a.leadership || a.playerId - b.playerId).slice(0, cfg.view.leaders);
  return {
    chemistry: Math.round(c * 10) / 10, modifierPercent: Math.round(modifier * 10) / 10, familiarity: Math.round(familiarity),
    parts: (Object.keys(parts) as (keyof typeof parts)[]).map((key) => ({ key, value: Math.round(parts[key]), weight: weight[key] })),
    captain: club.captainId === null ? null : { playerId: club.captainId, name: playerName(sim, club.captainId), leadership: Math.round(lead(club.captainId)) },
    leaders,
    conflicts: conflictsOf(sim, cfg.view.conflicts).map((r) => ({ ...r, a: playerName(sim, r.playerAId), b: playerName(sim, r.playerBId), value: Math.round(r.value) })),
    newcomers: newcomers(sim).slice(0, 6).map((id) => ({ playerId: id, name: playerName(sim, id), integration: Math.round(store.state.get(id)!.integration) })),
    measures: MEASURE_KINDS.map((kind) => {
      const m = cfg.measures[kind];
      return { kind, cost: m.cost, cooldownDays: m.cooldownDays, readyOn: measureReadyOn(sim, kind === 'jointTraining' ? 'joint_training' : kind === 'teamEvent' ? 'team_event' : kind === 'conflictTalk' ? 'conflict_talk' : 'integration', m.cooldownDays), blocked: whyNoMeasure(sim, kind), range: m.chemistry as readonly [number, number] };
    }),
    recent: store.world.team_activity.filter((a) => a.clubId === sim.userClubId && a.status === 'completed').sort((a, b) => (a.startDate < b.startDate ? 1 : a.startDate > b.startDate ? -1 : b.activityId - a.activityId)).slice(0, cfg.view.recentActivities)
      .map((a) => ({ date: a.startDate, type: a.type, chemistry: (JSON.parse(a.effects ?? '{}') as { chemistry?: number }).chemistry ?? null })),
  };
}
