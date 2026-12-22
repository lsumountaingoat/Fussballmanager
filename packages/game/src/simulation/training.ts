import { ATTRIBUTES, chemistryConfig, FOCUS_ATTRIBUTES, GOALKEEPER_FOCUS_ATTRIBUTES, INTENSITIES, TRAINING_FOCUSES, trainingConfig as cfg, type Attribute, type Intensity, type TrainingFocus } from '@fm/config';
import { drawInjury, round, type TeamActivityRow } from '@fm/engine';
import { addDays, type SimulationContext } from './context.ts';
import { post } from './finance.ts';
import { injure } from './match-day.ts';
import { postMessage } from './messages.ts';
import { financeOf } from './finance.ts';
import { awardXp } from './manager.ts';

export class TrainingError extends Error {}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const isFocus = (v: string): v is TrainingFocus => (TRAINING_FOCUSES as readonly string[]).includes(v);
const isIntensity = (v: string): v is Intensity => (INTENSITIES as readonly string[]).includes(v);

export interface PlanSession { readonly weekday: number; readonly focus: TrainingFocus; readonly intensity: Intensity }

/** Trainingswoche des Spieler-Vereins. Fehlende Tage entsprechen dem Standardplan. */
export function planOf(sim: SimulationContext): PlanSession[] {
  const saved = sim.store.world.training_session.filter((s) => s.clubId === sim.userClubId);
  return cfg.sessionDays.map((weekday, i) => {
    const row = saved.find((s) => s.weekday === weekday);
    const fallback = cfg.defaultPlan[i]!;
    return { weekday, focus: row && isFocus(row.focus) ? row.focus : fallback.focus, intensity: row && isIntensity(row.intensity) ? row.intensity : fallback.intensity };
  });
}

export function setSession(sim: SimulationContext, weekday: number, focus: string, intensity: string): PlanSession[] {
  if (sim.userClubId === 0) throw new TrainingError('Ohne Verein gibt es kein Training.');
  if (!cfg.sessionDays.includes(weekday as never)) throw new TrainingError('An diesem Tag wird nicht trainiert.');
  if (!isFocus(focus)) throw new TrainingError('Diesen Schwerpunkt gibt es nicht.');
  if (!isIntensity(intensity)) throw new TrainingError('Diese Intensität gibt es nicht.');
  const { store } = sim;
  const row = store.world.training_session.find((s) => s.clubId === sim.userClubId && s.weekday === weekday);
  if (row) { row.focus = focus; row.intensity = intensity; store.touch('training_session', row); } else store.insert('training_session', { clubId: sim.userClubId, weekday, focus, intensity });
  return planOf(sim);
}

const progressOf = (i: Intensity): number => cfg.intensity[i].progress;

/** Anteil der Einheiten am Attribut, gewichtet mit dem Fortschritt der Intensität. */
function shares(plan: readonly { focus: TrainingFocus; intensity: Intensity }[]): Map<Attribute, number> {
  const out = new Map<Attribute, number>();
  for (const s of plan) for (const a of FOCUS_ATTRIBUTES[s.focus]) out.set(a, (out.get(a) ?? 0) + progressOf(s.intensity));
  return out;
}

export interface PlanEffects {
  /** Zuschlag je Attribut gegenüber dem Standardplan. */
  readonly boosts: ReadonlyMap<Attribute, number>;
  /** Faktor auf die Trainingsqualität aus der durchschnittlichen Intensität. */
  readonly qualityFactor: number;
  readonly injuryFactor: number;
  readonly goalkeeperBoost: number;
}

export function planEffects(plan: readonly { focus: TrainingFocus; intensity: Intensity }[]): PlanEffects {
  const mine = shares(plan);
  const base = shares(cfg.defaultPlan);
  const boosts = new Map<Attribute, number>();
  for (const a of ATTRIBUTES) {
    const diff = (mine.get(a) ?? 0) - (base.get(a) ?? 0);
    if (diff !== 0) boosts.set(a, clamp(cfg.planBoostPerSession * diff, cfg.planBoostMin, cfg.planBoostMax));
  }
  const mean = (f: (i: Intensity) => number, list: readonly { intensity: Intensity }[]): number => list.reduce((s, x) => s + f(x.intensity), 0) / list.length;
  const values = [...boosts.values()];
  return {
    boosts,
    qualityFactor: clamp(mean(progressOf, plan) / mean(progressOf, cfg.defaultPlan), 0.7, 1.3),
    injuryFactor: mean((i) => cfg.intensity[i].injury, plan) / mean((i) => cfg.intensity[i].injury, cfg.defaultPlan),
    goalkeeperBoost: values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / ATTRIBUTES.length,
  };
}

/** Wirkung der Trainingswoche des Spieler-Vereins. Ohne Verein neutral. */
export function userPlanEffects(sim: SimulationContext): PlanEffects {
  return sim.userClubId === 0 ? planEffects(cfg.defaultPlan) : planEffects(planOf(sim));
}

export function individualFocusOf(sim: SimulationContext, playerId: number): TrainingFocus | null {
  const row = sim.store.world.player_training_focus.find((f) => f.playerId === playerId);
  return row && isFocus(row.focus) ? row.focus : null;
}

/** Spieler im Kader mit Einzeltraining. */
export function individualCount(sim: SimulationContext): number {
  const squad = new Set((sim.store.squad.get(sim.userClubId) ?? []).map((c) => c.playerId));
  return sim.store.world.player_training_focus.filter((f) => squad.has(f.playerId)).length;
}

export function setIndividualFocus(sim: SimulationContext, playerId: number, focus: string | null): void {
  const { store } = sim;
  if (!(store.squad.get(sim.userClubId) ?? []).some((c) => c.playerId === playerId)) throw new TrainingError('Dieser Spieler gehört nicht zu deinem Kader.');
  const row = store.world.player_training_focus.find((f) => f.playerId === playerId);
  if (focus === null) { if (row) store.deleteWhere('player_training_focus', (f) => f.playerId === playerId); return; }
  if (!isFocus(focus) || FOCUS_ATTRIBUTES[focus].length === 0) throw new TrainingError('Für das Einzeltraining brauchst du einen Schwerpunkt auf Attributen.');
  if (!row && individualCount(sim) >= cfg.individual.maxPlayers) throw new TrainingError(`Mehr als ${cfg.individual.maxPlayers} Spieler im Einzeltraining sind nicht möglich.`);
  if (row) { row.focus = focus; row.since = sim.date; row.progress = 0; store.touch('player_training_focus', row); } else store.insert('player_training_focus', { playerId, focus, since: sim.date, progress: 0 });
}

/** Wie stark der Zuschlag des Einzeltrainings bei dieser Zahl von Spielern noch wirkt. */
export const dilution = (count: number): number => (count < cfg.individual.diluteFrom ? 1 : (cfg.individual.diluteFrom - 1) / count);

/** Zuschläge für einen Spieler in der monatlichen Entwicklung: Trainingswoche plus Einzeltraining. Nur für den Spieler-Verein. */
export function boostsFor(sim: SimulationContext, effects: PlanEffects, playerId: number, isGoalkeeper: boolean): Partial<Record<Attribute, number>> {
  const out: Partial<Record<Attribute, number>> = {};
  if (isGoalkeeper) for (const a of GOALKEEPER_FOCUS_ATTRIBUTES) out[a] = effects.goalkeeperBoost;
  else for (const [a, v] of effects.boosts) out[a] = v;
  const focus = individualFocus(sim, playerId);
  if (focus) {
    const count = individualCount(sim);
    const factor = dilution(count);
    const own: readonly Attribute[] = isGoalkeeper ? GOALKEEPER_FOCUS_ATTRIBUTES : FOCUS_ATTRIBUTES[focus];
    for (const a of own) out[a] = (out[a] ?? 0) + cfg.individual.boost * factor * (1 + sim.effects.individualFocus);
    if (count >= cfg.individual.diluteFrom) for (const a of ATTRIBUTES) if (!own.includes(a)) out[a] = (out[a] ?? 0) - cfg.individual.otherPenalty;
  }
  return out;
}

const individualFocus = (sim: SimulationContext, playerId: number): TrainingFocus | null => individualFocusOf(sim, playerId);

// ─────────── Woche ───────────

function familiarityOf(sim: SimulationContext, clubId: number) {
  const formation = sim.store.world.club_tactic.find((t) => t.clubId === clubId)?.formation;
  if (!formation) return undefined;
  return sim.store.world.tactic_familiarity.find((f) => f.clubId === clubId && f.formation === formation) ?? sim.store.insert('tactic_familiarity', { clubId, formation, value: 20 });
}

/** Montags: Die Einheiten der letzten Woche wirken auf Fitness, Eingespieltheit und Teamchemie des Spieler-Vereins. */
export function trainingWeek(sim: SimulationContext): void {
  if (sim.userClubId === 0 || new Date(`${sim.date}T00:00:00Z`).getUTCDay() !== 1) return;
  const { store } = sim;
  const members = squadIds(sim);
  store.deleteWhere('player_training_focus', (f) => !members.has(f.playerId));
  const plan = planOf(sim);
  const fatigue = plan.reduce((s, x) => s + cfg.intensity[x.intensity].fatigue, 0);
  const recovery = plan.filter((x) => x.focus === 'recovery').length * cfg.recoveryFitnessPerSession;
  for (const c of store.squad.get(sim.userClubId) ?? []) {
    if (sim.injuries.has(c.playerId)) continue;
    const state = store.state.get(c.playerId)!;
    const fitness = round(clamp(state.fitness - fatigue + recovery * (1 + sim.effects.recovery), 0, 100), 1);
    if (fitness !== state.fitness) { state.fitness = fitness; store.touch('player_state', state); }
  }
  const tactics = plan.filter((x) => x.focus === 'tactics').reduce((s, x) => s + progressOf(x.intensity), 0);
  const fam = familiarityOf(sim, sim.userClubId);
  if (fam && tactics > 0) { fam.value = round(Math.min(chemistryConfig.familiarityMax, fam.value + cfg.tacticsFamiliarityPerSession * tactics * (1 + sim.effects.familiarityGain)), 1); store.touch('tactic_familiarity', fam); }
  const chem = plan.filter((x) => x.focus === 'chemistry').reduce((s, x) => s + progressOf(x.intensity), 0);
  if (chem > 0) shiftChemistry(sim, cfg.chemistryPerSession * chem * (1 + sim.effects.chemistryRate));
}

export function shiftChemistry(sim: SimulationContext, delta: number): number {
  const row = sim.store.world.club_tactic.find((t) => t.clubId === sim.userClubId);
  if (!row) return 0;
  const next = round(clamp(row.chemistry + delta, 0, 100), 1);
  const applied = round(next - row.chemistry, 1);
  row.chemistry = next;
  sim.store.touch('club_tactic', row);
  return applied;
}

// ─────────── Trainingslager ───────────

export function campCost(sim: SimulationContext, intensity: Intensity): number {
  return (sim.store.squad.get(sim.userClubId)?.length ?? 0) * cfg.camp.days * cfg.camp.costPerPlayerDay[intensity];
}

const campsOf = (sim: SimulationContext): TeamActivityRow[] => sim.store.world.team_activity.filter((a) => a.clubId === sim.userClubId && a.type === 'training_camp');
const seasonKeyOf = (date: string): number => (date.slice(5) >= '07-01' ? Number(date.slice(0, 4)) : Number(date.slice(0, 4)) - 1);

/** Warum an diesem Tag kein Lager beginnen kann, sonst null. */
export function whyNoCamp(sim: SimulationContext, startDate: string, intensity: string): string | null {
  if (sim.userClubId === 0) return 'Ohne Verein gibt es kein Trainingslager.';
  if (!isIntensity(intensity)) return 'Diese Intensität gibt es nicht.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || Number.isNaN(Date.parse(startDate))) return 'Das Datum ist ungültig.';
  if (startDate <= sim.date) return 'Das Lager muss in der Zukunft beginnen.';
  if (startDate > addDays(sim.date, 120)) return 'Plane höchstens 120 Tage voraus.';
  const end = addDays(startDate, cfg.camp.days - 1);
  const active = campsOf(sim).filter((a) => a.status !== 'cancelled');
  if (active.some((a) => a.startDate <= end && a.endDate >= startDate)) return 'In dieser Zeit ist schon ein Trainingslager geplant.';
  if (active.filter((a) => seasonKeyOf(a.startDate) === seasonKeyOf(startDate)).length >= cfg.camp.maxPerSeason) return `Pro Saison sind höchstens ${cfg.camp.maxPerSeason} Trainingslager möglich.`;
  const clash = sim.store.world.match.find((m) => m.status === 'scheduled' && (m.homeClubId === sim.userClubId || m.awayClubId === sim.userClubId) && m.matchDate >= startDate && m.matchDate <= end);
  if (clash) return `Am ${clash.matchDate.slice(8)}.${clash.matchDate.slice(5, 7)}. steht ein Pflichtspiel an.`;
  const finance = financeOf(sim, sim.userClubId);
  if (campCost(sim, intensity) > finance.balance + finance.creditLimit) return 'Das Geld reicht nicht für dieses Trainingslager.';
  return null;
}

export function scheduleCamp(sim: SimulationContext, startDate: string, intensity: string): TeamActivityRow {
  const problem = whyNoCamp(sim, startDate, intensity);
  if (problem) throw new TrainingError(problem);
  return sim.store.insert('team_activity', {
    activityId: sim.store.nextId('team_activity'), clubId: sim.userClubId, type: 'training_camp', startDate, endDate: addDays(startDate, cfg.camp.days - 1),
    cost: campCost(sim, intensity as Intensity), effects: JSON.stringify({ intensity }), status: 'planned',
  });
}

export function cancelCamp(sim: SimulationContext, activityId: number): void {
  const row = sim.store.world.team_activity.find((a) => a.activityId === activityId && a.clubId === sim.userClubId && a.type === 'training_camp');
  if (!row || row.status !== 'planned') throw new TrainingError('Dieses Lager lässt sich nicht absagen.');
  if (row.startDate <= sim.date) throw new TrainingError('Das Lager hat schon begonnen.');
  row.status = 'cancelled';
  sim.store.touch('team_activity', row);
}

/** Täglich: Lager beginnen (Kosten) und enden (Wirkung). */
export function processCamps(sim: SimulationContext): void {
  if (sim.userClubId === 0) return;
  const { store } = sim;
  for (const a of campsOf(sim)) {
    if (a.status !== 'planned') continue;
    const intensity = (JSON.parse(a.effects ?? '{}') as { intensity?: Intensity }).intensity ?? 'normal';
    if (a.startDate === sim.date) post(sim, sim.userClubId, sim.date, [['trainingCamp', -a.cost]], `camp${a.activityId}`, true);
    if (a.endDate > sim.date) continue;
    const rng = sim.rng('camp', a.endDate, a.activityId);
    const [lo, hi] = cfg.camp.chemistry[intensity];
    const chemistry = shiftChemistry(sim, (lo + rng.next() * (hi - lo)) * (1 + sim.effects.chemistryRate));
    let injured = 0;
    for (const c of store.squad.get(sim.userClubId) ?? []) {
      if (sim.injuries.has(c.playerId)) continue;
      const state = store.state.get(c.playerId)!;
      state.fitness = round(clamp(state.fitness + cfg.camp.fitness[intensity], 0, 100), 1);
      state.morale = round(clamp(state.morale + cfg.camp.morale[intensity], 0, 100), 1);
      store.touch('player_state', state);
      if (rng.chance(cfg.camp.injuryChance[intensity] * (1 - sim.effects.injuryReduction))) { injure(sim, c.playerId, drawInjury(store.facilities.get(sim.userClubId)!['medical']!, rng), null); injured += 1; }
    }
    const fam = familiarityOf(sim, sim.userClubId);
    if (fam) { fam.value = round(Math.min(chemistryConfig.familiarityMax, fam.value + cfg.camp.familiarity[intensity]), 1); store.touch('tactic_familiarity', fam); }
    a.status = 'completed';
    a.effects = JSON.stringify({ intensity, chemistry, fitness: cfg.camp.fitness[intensity], familiarity: cfg.camp.familiarity[intensity], morale: cfg.camp.morale[intensity], injured });
    store.touch('team_activity', a);
    awardXp(sim, `camp:${a.activityId}`, 6);
    postMessage(sim, { category: 'board', sender: 'Trainerstab', subject: 'Trainingslager beendet', body: `Teamchemie ${chemistry >= 0 ? '+' : ''}${chemistry}, Fitness +${cfg.camp.fitness[intensity]}, Eingespieltheit +${cfg.camp.familiarity[intensity]}${injured > 0 ? `. ${injured} Spieler haben sich verletzt.` : '.'}`, importance: 2 });
  }
}

// ─────────── Teammassnahmen und Beziehungen ───────────

export type MeasureKind = 'jointTraining' | 'teamEvent' | 'conflictTalk' | 'integration';
export const MEASURE_KINDS: readonly MeasureKind[] = ['jointTraining', 'teamEvent', 'conflictTalk', 'integration'];
const TYPE_OF: Record<MeasureKind, string> = { jointTraining: 'joint_training', teamEvent: 'team_event', conflictTalk: 'conflict_talk', integration: 'integration' };

export function lastActivity(sim: SimulationContext, type: string): TeamActivityRow | undefined {
  return sim.store.world.team_activity.filter((a) => a.clubId === sim.userClubId && a.type === type && a.status === 'completed').sort((a, b) => (a.startDate < b.startDate ? 1 : -1))[0];
}

/** Datum, ab dem die Massnahme wieder möglich ist, sonst null. */
export function measureReadyOn(sim: SimulationContext, type: string, cooldownDays: number): string | null {
  const last = lastActivity(sim, type);
  if (!last) return null;
  const ready = addDays(last.startDate, cooldownDays);
  return ready > sim.date ? ready : null;
}

const squadIds = (sim: SimulationContext): Set<number> => new Set((sim.store.squad.get(sim.userClubId) ?? []).map((c) => c.playerId));

/** Schlechteste Beziehungen im Kader, zuerst die schlechteste. */
export function conflictsOf(sim: SimulationContext, limit: number): { playerAId: number; playerBId: number; value: number }[] {
  const ids = squadIds(sim);
  return sim.store.world.player_relationship.filter((r) => r.value < 0 && ids.has(r.playerAId) && ids.has(r.playerBId)).sort((a, b) => a.value - b.value || a.playerAId - b.playerAId).slice(0, limit);
}

/** Neue Spieler mit tiefer Integration. */
export function newcomers(sim: SimulationContext): number[] {
  return (sim.store.squad.get(sim.userClubId) ?? []).map((c) => ({ id: c.playerId, v: sim.store.state.get(c.playerId)!.integration })).filter((x) => x.v < 70).sort((a, b) => a.v - b.v || a.id - b.id).map((x) => x.id);
}

export function whyNoMeasure(sim: SimulationContext, kind: MeasureKind, playerId?: number): string | null {
  if (sim.userClubId === 0) return 'Ohne Verein gibt es keine Massnahmen.';
  const m = cfg.measures[kind];
  const ready = measureReadyOn(sim, TYPE_OF[kind], m.cooldownDays);
  if (ready) return `Wieder möglich am ${ready.slice(8)}.${ready.slice(5, 7)}.${ready.slice(0, 4)}.`;
  const finance = financeOf(sim, sim.userClubId);
  if (m.cost > finance.balance + finance.creditLimit) return 'Das Geld reicht nicht.';
  const matchTomorrow = sim.store.world.match.some((x) => x.status === 'scheduled' && x.matchDate === sim.date && (x.homeClubId === sim.userClubId || x.awayClubId === sim.userClubId));
  if (matchTomorrow && kind === 'teamEvent') return 'Am Spieltag gibt es kein Teamevent.';
  if (kind === 'conflictTalk' && conflictsOf(sim, 1).length === 0) return 'Im Kader gibt es keinen Konflikt.';
  if (kind === 'integration') {
    if (playerId === undefined) { if (newcomers(sim).length === 0) return 'Alle Spieler sind gut integriert.'; }
    else if (!squadIds(sim).has(playerId)) return 'Dieser Spieler gehört nicht zu deinem Kader.';
    else if (sim.store.state.get(playerId)!.integration >= 70) return 'Dieser Spieler ist schon gut integriert.';
  }
  return null;
}

/** Führt eine Massnahme aus. Die Wirkung ist eine Spanne, keine Garantie. */
export function runMeasure(sim: SimulationContext, kind: MeasureKind, playerId?: number): { chemistry: number; text: string } {
  const problem = whyNoMeasure(sim, kind, playerId);
  if (problem) throw new TrainingError(problem);
  const { store } = sim;
  const m = cfg.measures[kind];
  const id = store.nextId('team_activity');
  const rng = sim.rng('measure', sim.date, kind, id);
  const span = (r: readonly [number, number]): number => r[0] + rng.next() * (r[1] - r[0]);
  const ids = squadIds(sim);
  let text = '';
  let chemistry = 0;
  const cost = m.cost;
  if (cost > 0) post(sim, sim.userClubId, sim.date, [['teamEvent', -cost]], `measure${id}`, true);
  const bondPairs = (amount: number, only?: (a: number, b: number) => boolean): number => {
    let n = 0;
    for (const r of store.world.player_relationship) {
      if (!ids.has(r.playerAId) || !ids.has(r.playerBId) || (only && !only(r.playerAId, r.playerBId))) continue;
      r.value = clamp(Math.round(r.value + amount), -100, 100); store.touch('player_relationship', r); n += 1;
    }
    return n;
  };
  if (kind === 'jointTraining' || kind === 'teamEvent') {
    const k = cfg.measures[kind];
    chemistry = shiftChemistry(sim, span(k.chemistry as readonly [number, number]) * (1 + sim.effects.chemistryRate));
    bondPairs(span(k.relationship as readonly [number, number]));
    for (const c of store.squad.get(sim.userClubId) ?? []) { const s = store.state.get(c.playerId)!; s.morale = round(clamp(s.morale + k.morale, 0, 100), 1); store.touch('player_state', s); }
    text = kind === 'jointTraining' ? 'Das gemeinsame Training hat die Gruppe zusammengebracht.' : 'Das Teamevent hat die Stimmung gehoben.';
  } else if (kind === 'conflictTalk') {
    const k = cfg.measures.conflictTalk;
    const worst = conflictsOf(sim, 1)[0]!;
    const backfire = rng.chance(k.backfireChance * (1 - Math.min(0.8, sim.effects.conflictRelief)));
    const gain = span(k.relationship as readonly [number, number]) * (1 + sim.effects.conflictRelief);
    worst.value = clamp(Math.round(worst.value + (backfire ? -gain / 3 : gain)), -100, 100);
    store.touch('player_relationship', worst);
    chemistry = shiftChemistry(sim, backfire ? k.chemistry[0] * rng.next() : span([0, k.chemistry[1]]));
    text = backfire ? 'Das Gespräch ist schiefgegangen, der Streit ist etwas schärfer geworden.' : 'Das Gespräch hat den Streit entschärft.';
  } else {
    const k = cfg.measures.integration;
    const targets = playerId === undefined ? newcomers(sim).slice(0, 3) : [playerId];
    for (const t of targets) { const s = store.state.get(t)!; s.integration = clamp(s.integration + k.integration, 0, 100); store.touch('player_state', s); }
    chemistry = shiftChemistry(sim, span(k.chemistry as readonly [number, number]));
    text = `${targets.length === 1 ? 'Ein Spieler' : `${targets.length} Spieler`} leben sich schneller ein.`;
  }
  sim.refreshRelationships();
  store.insert('team_activity', { activityId: id, clubId: sim.userClubId, type: TYPE_OF[kind], startDate: sim.date, endDate: sim.date, cost, effects: JSON.stringify({ chemistry, playerId: playerId ?? null }), status: 'completed' });
  awardXp(sim, `measure:${id}`, 2);
  return { chemistry, text };
}

/** Kapitänswechsel: Wirkung hängt davon ab, wie gut der neue Kapitän führt und wie beliebt er ist. */
export function captainChangeEffect(sim: SimulationContext, oldId: number | null, newId: number): number {
  const k = cfg.measures.captainChange;
  const lead = (id: number | null): number => (id === null ? 40 : sim.store.attributes.get(id)?.leadership ?? 40);
  const rel = (id: number): number => {
    let sum = 0; let n = 0;
    const ids = squadIds(sim);
    for (const r of sim.store.world.player_relationship) if ((r.playerAId === id || r.playerBId === id) && ids.has(r.playerAId) && ids.has(r.playerBId)) { sum += r.value; n += 1; }
    return n === 0 ? 0 : sum / n;
  };
  const delta = clamp((lead(newId) - lead(oldId)) / 8 + (rel(newId) - (oldId === null ? 0 : rel(oldId))) / 25, k.chemistryMin, k.chemistryMax);
  sim.store.insert('team_activity', { activityId: sim.store.nextId('team_activity'), clubId: sim.userClubId, type: 'captain_change', startDate: sim.date, endDate: sim.date, cost: 0, effects: JSON.stringify({ from: oldId, to: newId }), status: 'completed' });
  return shiftChemistry(sim, round(delta, 1));
}

/** Monatlich: Beziehungen im eigenen Kader driften langsam. Zufriedene nähern sich an, unzufriedene entfernen sich. */
export function relationshipDrift(sim: SimulationContext): void {
  if (sim.userClubId === 0) return;
  const ids = squadIds(sim);
  const d = cfg.relationshipDrift;
  const rng = sim.rng('relationship-drift', sim.date);
  for (const r of sim.store.world.player_relationship) {
    if (!ids.has(r.playerAId) || !ids.has(r.playerBId)) continue;
    const a = sim.store.state.get(r.playerAId)!.morale;
    const b = sim.store.state.get(r.playerBId)!.morale;
    const direction = a >= d.happyMorale && b >= d.happyMorale ? 1 : a <= d.unhappyMorale && b <= d.unhappyMorale ? -1 : 0;
    if (direction === 0 || !rng.chance(d.chancePerMonth)) continue;
    r.value = clamp(r.value + direction, -100, 100);
    sim.store.touch('player_relationship', r);
  }
  sim.refreshRelationships();
}
