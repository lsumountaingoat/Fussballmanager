import { COUNTRIES, competitionConfig, LEAGUES, type CountryKey } from '@fm/config';
import {
  allocateInternationalSlots, computeTable, drawGroups, internationalDates, pairUp, participantsOf, qualifyingPairs, quarterPairs, rankCountries, roundRobin,
  type CountryList, type InternationalRun, type Participants, type Seeded, type StageRow,
} from '@fm/engine';
import type { SimulationContext } from './context.ts';
import { activate, competitionSeasonId, createStage, createTie, scheduleRounds } from './competitions.ts';

const cfg = competitionConfig.international;
export type International = 'diamond' | 'gold';
export const KEY: Record<International, string> = { diamond: 'diamond-league', gold: 'gold-league' };
const QUALIFYING = 'Qualifikation';
const GROUP = 'Gruppe ';
const QUARTER = 'Viertelfinal';
const SEMI = 'Halbfinal';
const FINAL = 'Final';
const GROUP_NAMES = ['A', 'B', 'C', 'D'] as const;

/** Rangliste der Länder: Summe der Punkte der letzten Saisons. */
export function countryRanking(sim: SimulationContext): CountryKey[] {
  const { world } = sim.store;
  const from = sim.seasonId - cfg.coefficientSeasons;
  const points = new Map<CountryKey, number[]>();
  for (const country of COUNTRIES) {
    const countryId = world.country.find((c) => c.key === country)!.countryId;
    points.set(country, world.country_coefficient.filter((r) => r.countryId === countryId && r.seasonId >= from && r.seasonId < sim.seasonId).map((r) => r.points));
  }
  return rankCountries(points);
}

/** Wer sich aus der letzten Saison für die neue qualifiziert hat. */
export function qualifiedClubs(sim: SimulationContext): Participants {
  const { world } = sim.store;
  const slots = allocateInternationalSlots(countryRanking(sim));
  const result: Participants = { diamondDirect: [], diamondQualifying: [], goldDirect: [], goldQualifying: [] };
  for (const country of COUNTRIES) {
    const top = LEAGUES.find((l) => l.country === country && l.tier === 1)!;
    const entry = world.competition_season.find((s) => s.seasonId === sim.seasonId - 1 && s.competitionId === world.competition.find((c) => c.key === top.key)!.competitionId)!;
    const table = world.final_standing.filter((f) => f.competitionSeasonId === entry.competitionSeasonId).sort((a, b) => a.position - b.position).map((f) => f.clubId);
    const cup = world.competition_season.find((s) => s.seasonId === sim.seasonId - 1 && s.competitionId === world.competition.find((c) => c.key === `${country}-cup`)!.competitionId)!;
    const list: CountryList = { table, cupWinner: cup.winnerClubId };
    const p = participantsOf(slots.get(country)!, list);
    result.diamondDirect.push(...p.diamondDirect); result.diamondQualifying.push(...p.diamondQualifying);
    result.goldDirect.push(...p.goldDirect); result.goldQualifying.push(...p.goldQualifying);
  }
  return result;
}

const rating = (sim: SimulationContext, clubId: number): Seeded => ({ clubId, rating: sim.store.club.get(clubId)!.reputation });
const dates = (sim: SimulationContext): string[] => internationalDates(sim.seasonId);
const slice = (sim: SimulationContext, from: number, count: number): string[] => dates(sim).slice(from, from + count);
const startOf = { qualifying: 0, group: cfg.rounds.qualifying, quarter: cfg.rounds.qualifying + cfg.rounds.group, semi: cfg.rounds.qualifying + cfg.rounds.group + cfg.rounds.quarter, final: cfg.rounds.qualifying + cfg.rounds.group + cfg.rounds.quarter + cfg.rounds.semi };

function enter(sim: SimulationContext, entry: number, clubId: number, via: string): void {
  sim.store.insert('competition_entry', { competitionSeasonId: entry, clubId, qualifiedVia: via });
}

/** Einmal pro Saison, vor dem ersten Tag: Teilnehmer festlegen und die Qualifikation ansetzen. */
export function prepareInternational(sim: SimulationContext): void {
  const q = qualifiedClubs(sim);
  const cupWinners = new Set(sim.store.world.competition_season.filter((c) => c.seasonId === sim.seasonId - 1 && sim.store.world.competition.find((x) => x.competitionId === c.competitionId)?.type === 'domestic_cup').map((c) => c.winnerClubId));
  for (const kind of ['diamond', 'gold'] as const) {
    const entry = competitionSeasonId(sim, KEY[kind]);
    const direct = kind === 'diamond' ? q.diamondDirect : q.goldDirect;
    const quali = kind === 'diamond' ? q.diamondQualifying : q.goldQualifying;
    for (const clubId of direct) enter(sim, entry, clubId, cupWinners.has(clubId) ? 'cup_winner' : 'league_position');
    for (const clubId of quali) enter(sim, entry, clubId, 'league_position');
    const stageId = createStage(sim, entry, 1, 'knockout', QUALIFYING, quali.map((id) => ({ id })));
    for (const [weak, strong] of qualifyingPairs(quali.map((id) => rating(sim, id)))) createTie(sim, entry, stageId, 1, weak, strong, slice(sim, startOf.qualifying, cfg.rounds.qualifying), false);
    activate(sim, entry);
  }
}

const stagesOf = (sim: SimulationContext, entry: number): StageRow[] => [...sim.stages.values()].filter((s) => s.competitionSeasonId === entry).sort((a, b) => a.stageOrder - b.stageOrder || a.stageId - b.stageId);
const done = (sim: SimulationContext, stage: StageRow): boolean => (sim.matchesByStage.get(stage.stageId) ?? []).every((m) => m.status === 'played');
const resultsOf = (sim: SimulationContext, stageId: number) => (sim.matchesByStage.get(stageId) ?? []).filter((m) => m.status === 'played').map((m) => ({ homeClubId: m.homeClubId, awayClubId: m.awayClubId, homeGoals: m.homeGoals!, awayGoals: m.awayGoals! }));

export function groupTable(sim: SimulationContext, stageId: number) {
  const clubs = sim.store.world.stage_club.filter((s) => s.stageId === stageId).map((s) => s.clubId);
  return computeTable(clubs, resultsOf(sim, stageId));
}

/** Gewinner einer fertigen K.-o.-Runde. */
const winnersOf = (sim: SimulationContext, stage: StageRow): number[] => (sim.tiesByStage.get(stage.stageId) ?? []).map((t) => t.winnerClubId!);
/** Verlierer der Qualifikation. */
const losersOf = (sim: SimulationContext, stage: StageRow): number[] => (sim.tiesByStage.get(stage.stageId) ?? []).map((t) => (t.winnerClubId === t.clubAId ? t.clubBId : t.clubAId));

/** Nach jedem Spieltag: fertige Runden abschliessen und die nächste auslosen. */
export function advanceInternational(sim: SimulationContext, kindKey: string, stage: StageRow): void {
  const kind: International = kindKey === KEY.diamond ? 'diamond' : 'gold';
  const entry = stage.competitionSeasonId;
  const stages = stagesOf(sim, entry);
  if (stage.name === QUALIFYING) { createGroups(sim); return; }
  if (stage.name.startsWith(GROUP)) {
    const groups = stages.filter((s) => s.name.startsWith(GROUP));
    if (groups.length === GROUP_NAMES.length && groups.every((g) => done(sim, g)) && !stages.some((s) => s.name === QUARTER)) {
      const tables = groups.map((g) => groupTable(sim, g.stageId));
      const winners = tables.map((t) => t[0]!.clubId);
      const second = tables.map((t) => t[1]!.clubId);
      const id = createStage(sim, entry, 3, 'knockout', QUARTER, [...winners, ...second].map((c) => ({ id: c })));
      for (const [a, b] of quarterPairs(winners, second)) createTie(sim, entry, id, 100, a, b, slice(sim, startOf.quarter, cfg.rounds.quarter), false);
    }
    return;
  }
  if (stage.name === QUARTER) {
    const winners = winnersOf(sim, stage);
    const id = createStage(sim, entry, 4, 'knockout', SEMI, winners.map((c) => ({ id: c })));
    for (const [a, b] of pairUp(winners, sim.rng('intl-semi', kind, sim.seasonId))) createTie(sim, entry, id, 110, a, b, slice(sim, startOf.semi, cfg.rounds.semi), false);
    return;
  }
  if (stage.name === SEMI) {
    const winners = winnersOf(sim, stage);
    const id = createStage(sim, entry, 5, 'knockout', FINAL, winners.map((c) => ({ id: c })));
    createTie(sim, entry, id, 120, winners[0]!, winners[1]!, slice(sim, startOf.final, cfg.rounds.final), true);
    return;
  }
  if (stage.name === FINAL) {
    const row = sim.store.world.competition_season.find((s) => s.competitionSeasonId === entry)!;
    row.winnerClubId = winnersOf(sim, stage)[0]!;
    sim.store.touch('competition_season', row);
  }
}

/** Beide Qualifikationen sind fertig: Gruppen von Diamond und Gold League. Die Verlierer der Diamond-Qualifikation spielen Gold. */
function createGroups(sim: SimulationContext): void {
  const entries = { diamond: competitionSeasonId(sim, KEY.diamond), gold: competitionSeasonId(sim, KEY.gold) };
  const quali = { diamond: stagesOf(sim, entries.diamond).find((s) => s.name === QUALIFYING)!, gold: stagesOf(sim, entries.gold).find((s) => s.name === QUALIFYING)! };
  if (!done(sim, quali.diamond) || !done(sim, quali.gold)) return;
  if (stagesOf(sim, entries.diamond).some((s) => s.name.startsWith(GROUP))) return;
  const world = sim.store.world;
  const inQuali = { diamond: new Set(world.stage_club.filter((c) => c.stageId === quali.diamond.stageId).map((c) => c.clubId)), gold: new Set(world.stage_club.filter((c) => c.stageId === quali.gold.stageId).map((c) => c.clubId)) };
  const fromDirect = (kind: International): number[] => world.competition_entry.filter((e) => e.competitionSeasonId === entries[kind] && !inQuali[kind].has(e.clubId)).map((e) => e.clubId);
  const lost = losersOf(sim, quali.diamond);
  const field: Record<International, number[]> = {
    diamond: [...fromDirect('diamond'), ...winnersOf(sim, quali.diamond)],
    gold: [...fromDirect('gold'), ...lost, ...winnersOf(sim, quali.gold)],
  };
  for (const clubId of lost) enter(sim, entries.gold, clubId, 'qualifying_loser');
  for (const kind of ['diamond', 'gold'] as const) {
    const groups = drawGroups(field[kind].map((id) => rating(sim, id)), sim.rng('intl-groups', kind, sim.seasonId));
    groups.forEach((clubs, i) => {
      const id = createStage(sim, entries[kind], 2, 'table', `${GROUP}${GROUP_NAMES[i]}`, clubs.map((c) => ({ id: c })));
      scheduleRounds(sim, entries[kind], id, roundRobin(clubs, 2, sim.rng('intl-schedule', kind, sim.seasonId, i)), slice(sim, startOf.group, cfg.rounds.group), 10);
    });
  }
}

export interface ClubRun extends InternationalRun { readonly clubId: number; readonly points: number }

const REACHED = ['qualifying', 'group', 'quarter', 'semi', 'final', 'title'] as const;

/** Bilanz jedes Teilnehmers der Saison: Siege, Unentschieden, erreichte Runde. */
export function runsOf(sim: SimulationContext): ClubRun[] {
  const { world } = sim.store;
  const runs: ClubRun[] = [];
  for (const kind of ['diamond', 'gold'] as const) {
    const entry = world.competition_season.find((s) => s.competitionSeasonId === competitionSeasonId(sim, KEY[kind]))!;
    const stages = stagesOf(sim, entry.competitionSeasonId);
    const stat = new Map<number, { wins: number; draws: number; reached: number }>();
    for (const e of world.competition_entry.filter((x) => x.competitionSeasonId === entry.competitionSeasonId)) stat.set(e.clubId, { wins: 0, draws: 0, reached: 0 });
    for (const s of stages) {
      const level = s.name === QUALIFYING ? 0 : s.name.startsWith(GROUP) ? 1 : s.name === QUARTER ? 2 : s.name === SEMI ? 3 : 4;
      for (const c of world.stage_club.filter((x) => x.stageId === s.stageId)) { const st = stat.get(c.clubId); if (st) st.reached = Math.max(st.reached, level); }
      for (const m of sim.matchesByStage.get(s.stageId) ?? []) {
        if (m.status !== 'played') continue;
        if (m.homeGoals === m.awayGoals) { stat.get(m.homeClubId)!.draws += 1; stat.get(m.awayClubId)!.draws += 1; }
        else stat.get(m.homeGoals! > m.awayGoals! ? m.homeClubId : m.awayClubId)!.wins += 1;
      }
    }
    for (const [clubId, st] of stat) {
      const reached = entry.winnerClubId === clubId ? 'title' : REACHED[st.reached]!;
      const p = cfg.points;
      const idx = REACHED.indexOf(reached);
      const bonus = [p.groupReached, p.quarter, p.semi, p.final, p.title].slice(0, Math.max(0, idx)).reduce((a, b) => a + b, 0);
      const weight = kind === 'gold' ? p.goldWeight : 1;
      runs.push({ clubId, competition: kind, wins: st.wins, draws: st.draws, reached, points: (st.wins * p.win + st.draws * p.draw + bonus) * weight });
    }
  }
  return runs;
}
