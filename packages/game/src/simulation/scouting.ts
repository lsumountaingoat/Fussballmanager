import { SCOUTING_REGIONS, scoutingConfig as cfg } from '@fm/config';
import { discoveryCount, estimateRange, round, scoutingAccuracy, spreadOf, talentTagOf, type ScoutingAssignmentRow, type ScoutingReportRow } from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import { addDays, type SimulationContext } from './context.ts';
import { post } from './finance.ts';
import { postMessage } from './messages.ts';
import { demandFor } from './transfers.ts';

export class ScoutingError extends Error {}

export interface ScoutingCriteria {
  readonly region?: string;
  readonly position?: string;
  readonly maxAge?: number;
  readonly minOverall?: number;
  readonly maxWage?: number;
  readonly contract?: 'free' | 'any';
}

const regionOfCountry = (sim: SimulationContext, countryId: number): string => sim.store.world.country.find((c) => c.countryId === countryId)?.scoutingRegion ?? 'west_europe';

export const scoutsOf = (sim: SimulationContext, clubId: number) =>
  sim.store.world.staff.filter((s) => s.clubId === clubId && (s.role === 'scout' || s.role === 'head_scout')).sort((a, b) => a.staffId - b.staffId);

/** Stufe des Managers im Scouting: aus seinem Startprofil. */
export function scoutManagerLevel(sim: SimulationContext): number {
  const manager = sim.store.world.manager.find((m) => m.isUser === 1);
  return (manager?.startProfile && cfg.startLevel[manager.startProfile]) || 0;
}

const abilityOf = (sim: SimulationContext, staffId: number, region: string) => {
  const profile = sim.store.world.scout_profile.find((p) => p.staffId === staffId)!;
  const knowledge = (JSON.parse(profile.regionKnowledge) as Record<string, number>)[region] ?? 20;
  return { talentJudgement: profile.talentJudgement, abilityJudgement: profile.abilityJudgement, regionKnowledge: knowledge };
};

/** Kosten eines Auftrags in CHF. */
export function assignmentCost(region: string, weeks: number, search: boolean): number {
  const factor = SCOUTING_REGIONS.find((r) => r.key === region)?.costFactor ?? 1;
  return Math.round(((search ? cfg.weeklyCost.search : cfg.weeklyCost.player) * factor * weeks) / 100) * 100;
}

export const criteriaOf = (row: ScoutingAssignmentRow): ScoutingCriteria => JSON.parse(row.criteria) as ScoutingCriteria;

/** Schickt einen Scout los: entweder zur Beobachtung eines Spielers oder auf Suche in einer Region. */
export function assignScout(sim: SimulationContext, input: { staffId: number; weeks: number; playerId?: number; criteria?: ScoutingCriteria }): ScoutingAssignmentRow {
  const { store } = sim;
  const scout = scoutsOf(sim, sim.userClubId).find((s) => s.staffId === input.staffId);
  if (!scout) throw new ScoutingError('Diesen Scout hast du nicht.');
  if (store.world.scouting_assignment.some((a) => a.staffId === scout.staffId && a.status === 'active')) throw new ScoutingError('Dieser Scout ist schon unterwegs.');
  if (!cfg.durations.some((d) => d.weeks === input.weeks)) throw new ScoutingError(`Ein Auftrag dauert ${cfg.durations.map((d) => d.weeks).join(', ')} Wochen.`);
  let region = input.criteria?.region ?? '';
  if (input.playerId !== undefined) {
    const player = store.player.get(input.playerId);
    if (!player) throw new ScoutingError('Diesen Spieler gibt es nicht.');
    if (store.contractOf.get(input.playerId)?.clubId === sim.userClubId) throw new ScoutingError('Den eigenen Spielern musst du nicht nachspüren.');
    if (store.world.scouting_assignment.some((a) => a.status === 'active' && a.targetPlayerId === input.playerId)) throw new ScoutingError('Dieser Spieler wird schon beobachtet.');
    region = regionOfCountry(sim, player.nationalityId);
  } else if (!SCOUTING_REGIONS.some((r) => r.key === region)) throw new ScoutingError('Wähle eine Region.');
  const cost = assignmentCost(region, input.weeks, input.playerId === undefined);
  const finance = sim.store.world.club_finance.find((f) => f.clubId === sim.userClubId)!;
  if (cost > finance.balance + finance.creditLimit) throw new ScoutingError('Das Geld reicht nicht für diesen Auftrag.');
  const row: ScoutingAssignmentRow = {
    assignmentId: store.nextId('scouting_assignment'), clubId: sim.userClubId, staffId: scout.staffId, targetPlayerId: input.playerId ?? null,
    criteria: JSON.stringify({ ...input.criteria, region }), startDate: sim.date, endDate: addDays(sim.date, Math.max(1, Math.round(input.weeks * 7 * (1 - sim.effects.scoutSpeed)))), cost, status: 'active',
  };
  store.insert('scouting_assignment', row);
  post(sim, sim.userClubId, sim.date, [['scouting', -cost]], `scout-${row.assignmentId}`, true);
  return row;
}

export function cancelAssignment(sim: SimulationContext, assignmentId: number): void {
  const row = sim.store.world.scouting_assignment.find((a) => a.assignmentId === assignmentId && a.clubId === sim.userClubId);
  if (!row || row.status !== 'active') throw new ScoutingError('Diesen Auftrag gibt es nicht mehr.');
  row.status = 'cancelled';
  sim.store.touch('scouting_assignment', row);
}

/** Wer als Kandidat für einen Suchauftrag in Frage kommt: Spieler der Region, die zu den Kriterien passen und nicht dem Menschen gehören. */
function candidates(sim: SimulationContext, criteria: ScoutingCriteria): number[] {
  const { store } = sim;
  const out: number[] = [];
  for (const p of store.world.player) {
    if (regionOfCountry(sim, p.nationalityId) !== criteria.region) continue;
    const contract = store.contractOf.get(p.playerId);
    if (contract?.clubId === sim.userClubId) continue;
    if (!contract && p.careerStatus !== 'abroad' && p.careerStatus !== 'free_agent') continue;
    if (contract && criteria.contract === 'free') continue;
    if (criteria.position && p.primaryPosition !== criteria.position) continue;
    const state = store.state.get(p.playerId);
    if (!state) continue;
    if (criteria.maxAge !== undefined && ageOn(p.dateOfBirth, sim.date) > criteria.maxAge) continue;
    if (criteria.minOverall !== undefined && state.overall < criteria.minOverall) continue;
    out.push(p.playerId);
  }
  return out.sort((a, b) => a - b);
}

/** Zusätzliche Talentindikatoren (Scouting Stufe 5): Spielraum nach oben (aus den geschätzten Spannen) und verbleibende Entwicklungszeit (aus dem Alter). */
function indicatorsOf(sim: SimulationContext, playerId: number, overall: { low: number; high: number }, potential: { low: number; high: number }): Record<string, string> {
  const gap = (potential.low + potential.high) / 2 - (overall.low + overall.high) / 2;
  const age = ageOn(sim.store.player.get(playerId)!.dateOfBirth, sim.date);
  return { headroom: gap >= 14 ? 'gross' : gap >= 6 ? 'mittel' : 'klein', time: age <= 20 ? 'lang' : age <= 24 ? 'mittel' : 'kurz' };
}

/** Schreibt oder verbessert den Bericht. Ein genauerer Bericht ersetzt den alten, ein ungenauerer ändert ihn nicht. */
export function writeReport(sim: SimulationContext, playerId: number, accuracy: number, weeks: number, key: string, potentialInsight = 0, indicators = false): ScoutingReportRow {
  const { store } = sim;
  const state = store.state.get(playerId)!;
  const hidden = store.potential.get(playerId)!.hiddenPotential;
  const rng = sim.rng('scout-report', key, playerId);
  const overall = estimateRange(state.overall, accuracy, cfg.overallSpread, rng.next() * 2 - 1, [1, 100]);
  const potential = estimateRange(Math.max(hidden, state.overall), Math.min(100, accuracy * (1 + potentialInsight)), cfg.potentialSpread, rng.next() * 2 - 1, [40, 100]);
  const wage = demandFor(sim, playerId, sim.userClubId);
  const wageHalf = spreadOf(accuracy, { worst: 0.2, best: 0.05 });
  const row: ScoutingReportRow = {
    clubId: sim.userClubId, playerId, updatedOn: sim.date, weeksObserved: weeks, accuracy,
    overallLow: overall.low, overallHigh: overall.high, potentialLow: potential.low, potentialHigh: potential.high, talentTag: talentTagOf(potential),
    wageLow: Math.round(wage * (1 - wageHalf)), wageHigh: Math.round(wage * (1 + wageHalf)), findings: JSON.stringify(indicators ? indicatorsOf(sim, playerId, overall, potential) : {}),
  };
  const old = store.world.scouting_report.find((r) => r.clubId === sim.userClubId && r.playerId === playerId);
  if (!old) { store.insert('scouting_report', row); return row; }
  if (accuracy >= old.accuracy) { Object.assign(old, row); store.touch('scouting_report', old); }
  return old;
}

/** Täglich: Aufträge, die heute enden, liefern ihre Berichte. */
export function processScouting(sim: SimulationContext): void {
  const { store } = sim;
  for (const a of [...store.world.scouting_assignment].sort((x, y) => x.assignmentId - y.assignmentId)) {
    if (a.status !== 'active' || a.endDate > sim.date) continue;
    const criteria = criteriaOf(a);
    const nominal = (Date.parse(a.endDate) - Date.parse(a.startDate)) / (7 * 86_400_000) / (1 - sim.effects.scoutSpeed);
    const weeks = cfg.durations.map((d) => d.weeks).reduce((best, w) => (Math.abs(w - nominal) < Math.abs(best - nominal) ? w : best));
    const fx = sim.effects;
    const accuracy = Math.min(100, round(scoutingAccuracy(abilityOf(sim, a.staffId, criteria.region ?? 'west_europe'), scoutManagerLevel(sim), weeks) * (1 + fx.scoutAccuracy), 1));
    const scout = store.world.staff.find((s) => s.staffId === a.staffId);
    const sender = scout ? `${scout.firstName} ${scout.lastName}` : 'Scouting';
    let found: number[];
    if (a.targetPlayerId !== null) found = [a.targetPlayerId];
    else {
      const rng = sim.rng('scout-search', a.assignmentId);
      const pool = candidates(sim, criteria);
      found = rng.shuffle(pool).slice(0, Math.round(discoveryCount(accuracy, rng) * (1 + fx.scoutReach)));
    }
    for (const id of found) writeReport(sim, id, accuracy, weeks, String(a.assignmentId), fx.potentialInsight, fx.talentIndicators > 0);
    a.status = 'completed';
    store.touch('scouting_assignment', a);
    const region = SCOUTING_REGIONS.find((r) => r.key === criteria.region)?.name ?? '';
    postMessage(sim, {
      category: 'scouting', sender, importance: found.length > 0 ? 2 : 1,
      subject: a.targetPlayerId !== null ? 'Beobachtungsbericht' : `Suche in ${region} abgeschlossen`,
      body: found.length === 0 ? `In ${region} hat niemand zu den Kriterien gepasst.` : a.targetPlayerId !== null ? 'Der Bericht liegt vor.' : `${found.length} Spieler gefunden. Die Berichte liegen im Scouting.`,
      ...(a.targetPlayerId !== null ? { playerId: a.targetPlayerId } : {}),
    });
  }
}

// ─────────── Beobachtungsliste ───────────

export function setShortlist(sim: SimulationContext, managerId: number, playerId: number, priority: number | null, note = ''): void {
  const { store } = sim;
  const row = store.world.shortlist_entry.find((e) => e.managerId === managerId && e.playerId === playerId);
  if (priority === null) {
    if (row) store.deleteWhere('shortlist_entry', (e) => e === row);
    return;
  }
  if (!Number.isInteger(priority) || priority < 1 || priority > 3) throw new ScoutingError('Die Priorität liegt zwischen 1 und 3.');
  if (!store.player.get(playerId)) throw new ScoutingError('Diesen Spieler gibt es nicht.');
  if (row) { row.priority = priority; row.note = note.slice(0, 200); store.touch('shortlist_entry', row); return; }
  if (store.world.shortlist_entry.filter((e) => e.managerId === managerId).length >= cfg.shortlistMax) throw new ScoutingError(`Die Beobachtungsliste fasst höchstens ${cfg.shortlistMax} Spieler.`);
  store.insert('shortlist_entry', { managerId, playerId, priority, note: note.slice(0, 200) });
}
