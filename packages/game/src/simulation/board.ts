import { boardConfig as cfg, LEAGUES } from '@fm/config';
import type { ObjectiveRow, TenureRow } from '@fm/engine';
import { weekday, type SimulationContext } from './context.ts';
import { standingOf } from './competitions.ts';
import { postMessage } from './messages.ts';
import { guaranteeOffer } from './jobs.ts';
import { closeOffersOf } from './transfers.ts';
import { managerConfig } from '@fm/config';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const round1 = (v: number): number => Math.round(v * 10) / 10;
const MAIN = new Set(['win_league', 'promotion', 'international', 'promotion_race', 'top_half', 'avoid_relegation']);

/** Was der Vorstand über einen Verein gerade weiss. Alle Zahlen sind die Gründe für Vertrauen und Entlassung. */
export interface Assessment {
  readonly clubId: number;
  readonly position: number | null;
  readonly clubs: number;
  readonly matches: number;
  readonly targetPlace: number | null;
  readonly objectiveType: string | null;
  readonly ppgRecent: number | null;
  readonly ppgExpected: number | null;
  readonly financeStatus: string;
  readonly fan: number;
  readonly board: number;
  readonly components: { readonly place: number; readonly form: number; readonly fan: number; readonly finance: number; readonly trust: number };
  readonly target: number;
  readonly fanTarget: number;
  readonly matchesInTenure: number;
}

interface LeagueFacts { readonly position: number; readonly clubs: number; readonly matches: number }
interface Recent { readonly points: number[]; inTenure: number }

/** Tabellenplätze und Ergebnisse aller Ligavereine, einmal je Aufruf berechnet. */
export function facts(sim: SimulationContext): { league: Map<number, LeagueFacts>; recent: Map<number, number[]>; dates: Map<number, string[]> } {
  const league = new Map<number, LeagueFacts>();
  for (const config of LEAGUES) {
    if (!sim.store.world.league.some((l) => l.key === config.key)) continue;
    for (const row of standingOf(sim, config)) league.set(row.clubId, { position: row.position, clubs: config.clubs, matches: row.matchesPlayed });
  }
  const recent = new Map<number, number[]>();
  const dates = new Map<number, string[]>();
  const played = sim.store.world.match.filter((m) => m.status === 'played' && m.homeGoals !== null && m.awayGoals !== null).sort((a, b) => (a.matchDate < b.matchDate ? -1 : a.matchDate > b.matchDate ? 1 : a.matchId - b.matchId));
  for (const m of played) {
    const home = m.homeGoals! > m.awayGoals! ? 3 : m.homeGoals === m.awayGoals ? 1 : 0;
    const away = m.homeGoals! < m.awayGoals! ? 3 : m.homeGoals === m.awayGoals ? 1 : 0;
    for (const [clubId, points] of [[m.homeClubId, home], [m.awayClubId, away]] as const) {
      if (!league.has(clubId)) continue;
      const list = recent.get(clubId) ?? []; list.push(points); recent.set(clubId, list);
      const d = dates.get(clubId) ?? []; d.push(m.matchDate); dates.set(clubId, d);
    }
  }
  return { league, recent, dates };
}

const tenureOf = (sim: SimulationContext, clubId: number): TenureRow | undefined => sim.store.world.manager_tenure.find((t) => t.clubId === clubId && t.endDate === null);

export function mainObjective(sim: SimulationContext, clubId: number): ObjectiveRow | undefined {
  return sim.store.world.club_objective.filter((o) => o.clubId === clubId && o.seasonId === sim.seasonId && MAIN.has(o.type)).sort((a, b) => b.importance - a.importance || a.objectiveId - b.objectiveId)[0];
}

export function assess(sim: SimulationContext, clubId: number, f: ReturnType<typeof facts>): Assessment | null {
  const season = sim.store.world.club_season.find((s) => s.clubId === clubId && s.seasonId === sim.seasonId);
  const tenure = tenureOf(sim, clubId);
  if (!season || !tenure) return null;
  const lf = f.league.get(clubId);
  const objective = mainObjective(sim, clubId);
  const own = sim.userClubId === clubId;
  const ramp = lf ? clamp(lf.matches / cfg.weekly.rampMatches, 0, 1) : 0;
  const targetPlace = objective?.targetValue ?? null;
  const gap = lf && targetPlace !== null ? targetPlace - lf.position : 0;
  const [lo, hi] = cfg.target.placeLimit;
  const place = lf && targetPlace !== null ? clamp(gap >= 0 ? gap * cfg.target.perPlaceAhead : gap * cfg.target.perPlaceBehind, lo, hi) * ramp : 0;
  const points = f.recent.get(clubId) ?? [];
  const last = points.slice(-cfg.target.formMatches);
  const ppg = last.length >= cfg.weekly.minMatches ? last.reduce((s, p) => s + p, 0) / last.length : null;
  const share = lf && targetPlace !== null ? (targetPlace - 1) / Math.max(1, lf.clubs - 1) : 0.5;
  const expected = cfg.target.expectedPoints.best - (cfg.target.expectedPoints.best - cfg.target.expectedPoints.worst) * share;
  const form = ppg === null ? 0 : clamp((ppg - expected) * cfg.target.perPointOfForm, -cfg.target.formLimit, cfg.target.formLimit) * ramp;
  const fan = (season.fanConfidence - 50) * cfg.target.fanShare;
  const status = sim.store.world.club_finance.find((x) => x.clubId === clubId)?.status ?? 'stable';
  const finance = cfg.target.finance[status] ?? 0;
  const trust = own ? sim.effects.boardTrust * cfg.trustSkillPoints : 0;
  const target = clamp(cfg.target.base + place + form + fan + finance + trust, 0, 100);
  const years = (Date.parse(sim.date) - Date.parse(tenure.startDate)) / (365.25 * 86_400_000);
  const loyalty = Math.min(cfg.fan.loyaltyMax, Math.max(0, years) * cfg.fan.loyaltyPerYear);
  const fanTarget = clamp(cfg.fan.base + (gap >= 0 ? gap * cfg.fan.perPlaceAhead : gap * cfg.fan.perPlaceBehind) * ramp + (ppg === null ? 0 : (ppg - expected) * cfg.fan.perPointOfForm * ramp) + loyalty, 0, 100);
  const dates = f.dates.get(clubId) ?? [];
  const inTenure = dates.filter((d) => d >= tenure.startDate).length;
  return {
    clubId, position: lf?.position ?? null, clubs: lf?.clubs ?? 0, matches: lf?.matches ?? 0, targetPlace, objectiveType: objective?.type ?? null, ppgRecent: ppg === null ? null : round1(ppg), ppgExpected: round1(expected),
    financeStatus: status, fan: season.fanConfidence, board: season.boardConfidence, components: { place: round1(place), form: round1(form), fan: round1(fan), finance, trust: round1(trust) }, target: round1(target), fanTarget: round1(fanTarget), matchesInTenure: inTenure,
  };
}

/** Schwelle der Entlassung. Der Skill «Geduld des Vorstands» senkt sie nur für den Verein des Spielers. */
export const sackThreshold = (sim: SimulationContext, clubId: number): number => cfg.sackBelow * (1 - (clubId === sim.userClubId ? sim.effects.boardPatience : 0));

/** Gründe in Worten, für die Entlassungsnachricht und die Vorstandsansicht. */
export function reasonsOf(a: Assessment): string[] {
  const out: string[] = [];
  if (a.position !== null && a.targetPlace !== null) out.push(a.position <= a.targetPlace ? `Tabellenplatz ${a.position}, das Ziel (Platz ${a.targetPlace} oder besser) ist im Rahmen.` : `Tabellenplatz ${a.position} statt mindestens ${a.targetPlace}.`);
  if (a.ppgRecent !== null && a.ppgExpected !== null) out.push(`Letzte Spiele: ${a.ppgRecent.toFixed(1)} Punkte pro Spiel, erwartet waren ${a.ppgExpected.toFixed(1)}.`);
  out.push(`Vertrauen der Fans: ${Math.round(a.fan)} von 100.`);
  if (a.components.finance < 0) out.push(`Finanzlage angespannt (${a.financeStatus === 'critical' ? 'kritisch' : a.financeStatus === 'insolvent' ? 'zahlungsunfähig' : 'angespannt'}).`);
  return out;
}

/** Entlässt den Trainer des Vereins. Der Spieler wird arbeitslos, ein KI-Trainer kommt in den Stellenmarkt. */
export function endTenure(sim: SimulationContext, clubId: number, reason: 'sacked' | 'relegated_out', text: string): void {
  const { store } = sim;
  const tenure = tenureOf(sim, clubId);
  if (!tenure) return;
  const manager = store.world.manager.find((m) => m.managerId === tenure.managerId)!;
  tenure.endDate = sim.date; tenure.endReason = reason;
  store.touch('manager_tenure', tenure);
  manager.careerStatus = 'unemployed';
  store.touch('manager', manager);
  const season = store.world.club_season.find((s) => s.clubId === clubId && s.seasonId === sim.seasonId);
  if (season) { season.boardConfidence = cfg.newManagerConfidence; store.touch('club_season', season); }
  if (manager.isUser === 1) {
    const rep = managerConfig.reputation;
    manager.reputation = clamp(round1(manager.reputation + (reason === 'sacked' ? rep.dismissal : rep.relegation)), rep.min, rep.max);
    store.touch('manager', manager);
    leaveClub(sim, clubId);
    sim.assignUserClub(0);
    if (reason === 'relegated_out') guaranteeOffer(sim);
    postMessage(sim, { category: 'career', sender: 'Vorstand', subject: reason === 'sacked' ? 'Du wurdest entlassen' : 'Dein Vertrag endet', body: text, importance: 3 });
  }
}

/** Alles, was nur dem bisherigen Verein des Spielers gehört, wird beendet. */
function leaveClub(sim: SimulationContext, clubId: number): void {
  const { store } = sim;
  for (const a of store.world.scouting_assignment) if (a.status === 'active') { a.status = 'cancelled'; store.touch('scouting_assignment', a); }
  for (const t of store.world.team_activity) if (t.clubId === clubId && t.status === 'planned') { t.status = 'cancelled'; store.touch('team_activity', t); }
  store.deleteWhere('lineup_slot', (l) => l.clubId === clubId);
  store.deleteWhere('player_training_focus', () => true);
  closeOffersOf(sim, clubId, 'Der Trainer hat den Verein verlassen.');
}

/** Jede Woche: Vertrauen von Vorstand und Fans nachführen, warnen und gegebenenfalls entlassen. */
export function boardWeek(sim: SimulationContext): void {
  if (weekday(sim.date) !== 1) return;
  const f = facts(sim);
  const { store } = sim;
  for (const club of [...store.world.club].sort((a, b) => a.clubId - b.clubId)) {
    if (club.leagueId === null) continue;
    const a = assess(sim, club.clubId, f);
    if (!a || a.matches < cfg.weekly.minMatches) continue;
    const season = store.world.club_season.find((s) => s.clubId === club.clubId && s.seasonId === sim.seasonId)!;
    const before = season.boardConfidence;
    season.boardConfidence = Math.round(clamp(before + clamp((a.target - before) * cfg.weekly.share, -cfg.weekly.maxStep, cfg.weekly.maxStep), 0, 100));
    season.fanConfidence = Math.round(clamp(season.fanConfidence + clamp((a.fanTarget - season.fanConfidence) * cfg.fan.share, -cfg.fan.maxStep, cfg.fan.maxStep), 0, 100));
    store.touch('club_season', season);
    const own = club.clubId === sim.userClubId;
    const threshold = sackThreshold(sim, club.clubId);
    if (own && before >= cfg.warnBelow && season.boardConfidence < cfg.warnBelow) {
      postMessage(sim, { category: 'board', sender: 'Vorstand', subject: 'Der Vorstand ist besorgt', body: `Das Vertrauen ist auf ${season.boardConfidence} gefallen. ${reasonsOf({ ...a, board: season.boardConfidence }).join(' ')} Unter ${Math.round(threshold)} droht die Entlassung.`, importance: 3 });
    }
    if (season.boardConfidence < threshold && a.matchesInTenure >= cfg.protectedMatches) {
      const text = `Der Vorstand hat das Vertrauen verloren (${season.boardConfidence} von 100). ${reasonsOf({ ...a, board: season.boardConfidence }).join(' ')}`;
      endTenure(sim, club.clubId, 'sacked', text);
    }
  }
}

/** Saisonende: Ziele, Abstieg und Reservepool. */
export function closeBoardSeason(sim: SimulationContext): void {
  const { store } = sim;
  for (const season of store.world.club_season.filter((s) => s.seasonId === sim.seasonId)) {
    const tenure = tenureOf(sim, season.clubId);
    if (!tenure) continue;
    const club = store.club.get(season.clubId)!;
    let delta = 0;
    for (const o of store.world.club_objective) {
      if (o.clubId !== season.clubId || o.seasonId !== sim.seasonId) continue;
      if (o.status === 'reached') delta += cfg.objective.reachedPerImportance * o.importance;
      else if (o.status === 'missed') delta -= cfg.objective.missedPerImportance * o.importance;
    }
    const oldLeague = store.world.league.find((l) => l.leagueId === season.leagueId);
    const newLeague = store.world.league.find((l) => l.leagueId === club.leagueId);
    if (oldLeague && club.leagueId === null) {
      // E-04: Wer in den Reservepool absteigt, verliert sein Amt.
      endTenure(sim, season.clubId, 'relegated_out', 'Der Verein ist aus der untersten Liga abgestiegen und hat keinen Platz mehr im Spielbetrieb. Dein Vertrag endet. Beim Stellenmarkt findest du neue Angebote.');
      continue;
    }
    if (oldLeague && newLeague && newLeague.divisionLevel > oldLeague.divisionLevel) delta -= cfg.relegationPenalty;
    season.boardConfidence = Math.round(clamp(season.boardConfidence + delta, 0, 100));
    store.touch('club_season', season);
  }
}

/** Neues Jahr: Das Vertrauen kehrt zur Mitte zurück. */
export function openBoardSeason(sim: SimulationContext): void {
  for (const season of sim.store.world.club_season.filter((s) => s.seasonId === sim.seasonId)) {
    season.boardConfidence = Math.round(50 + (season.boardConfidence - 50) * cfg.seasonCarry);
    season.fanConfidence = Math.round(50 + (season.fanConfidence - 50) * cfg.seasonCarry);
    sim.store.touch('club_season', season);
  }
}

export const userAssessment = (sim: SimulationContext): Assessment | null => (sim.userClubId === 0 ? null : assess(sim, sim.userClubId, facts(sim)));
