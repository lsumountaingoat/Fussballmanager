import type { SimulationContext } from '../simulation/context.ts';
import { financeOf } from '../simulation/finance.ts';
import { clubTag, type ClubTag } from './matchday.ts';

export interface WorldView {
  readonly countries: readonly { readonly key: string; readonly name: string; readonly reputation: number; readonly quality: number; readonly leagues: number; readonly clubs: number; readonly internationalTitles: number; readonly coefficient: number | null }[];
  readonly leagues: readonly { readonly key: string; readonly name: string; readonly country: string; readonly division: number; readonly clubs: number; readonly reputation: number; readonly champion: ClubTag | null; readonly championYear: number | null }[];
  readonly history: readonly { readonly year: number; readonly titles: readonly { readonly kind: 'league_title' | 'cup' | 'diamond_league' | 'gold_league'; readonly description: string; readonly club: ClubTag }[] }[];
}

const KINDS = new Set(['league_title', 'cup', 'diamond_league', 'gold_league']);

export function worldView(sim: SimulationContext): WorldView {
  const w = sim.store.world;
  const countryOf = new Map(w.country.map((c) => [c.countryId, c]));
  const titlesBy = new Map<number, number>();
  for (const h of w.club_honour) if (h.type === 'diamond_league' || h.type === 'gold_league') { const c = sim.store.club.get(h.clubId)?.countryId; if (c !== undefined) titlesBy.set(c, (titlesBy.get(c) ?? 0) + 1); }
  const lastSeason = sim.seasonId - 1;
  const countries = w.country.filter((c) => c.hasLeagues === 1).map((c) => {
    const rows = w.country_coefficient.filter((r) => r.countryId === c.countryId && r.seasonId < sim.seasonId && r.seasonId >= sim.seasonId - 5);
    return {
      key: c.key, name: c.name, reputation: c.reputation, quality: c.footballQuality, leagues: w.league.filter((l) => l.countryId === c.countryId).length, clubs: w.club.filter((x) => x.countryId === c.countryId && x.leagueId !== null).length,
      internationalTitles: titlesBy.get(c.countryId) ?? 0, coefficient: rows.length === 0 ? null : Math.round(rows.reduce((a, r) => a + r.points, 0) * 10) / 10,
    };
  });
  const leagues = [...w.league].sort((a, b) => a.countryId - b.countryId || a.divisionLevel - b.divisionLevel).map((l) => {
    const honour = w.club_honour.filter((h) => h.type === 'league_title' && h.competitionId !== null && w.competition.find((c) => c.competitionId === h.competitionId)?.leagueId === l.leagueId).sort((a, b) => b.seasonYear - a.seasonYear)[0];
    return {
      key: l.key, name: l.name, country: countryOf.get(l.countryId)?.name ?? '', division: l.divisionLevel, clubs: w.club.filter((c) => c.leagueId === l.leagueId).length, reputation: l.reputation,
      champion: honour ? clubTag(sim, honour.clubId) : null, championYear: honour?.seasonYear ?? null,
    };
  });
  const byYear = new Map<number, WorldView['history'][number]['titles'][number][]>();
  for (const h of w.club_honour) {
    if (!KINDS.has(h.type) || h.seasonYear > lastSeason) continue;
    const list = byYear.get(h.seasonYear) ?? []; list.push({ kind: h.type as 'league_title', description: h.description, club: clubTag(sim, h.clubId) }); byYear.set(h.seasonYear, list);
  }
  const order = { diamond_league: 0, gold_league: 1, league_title: 2, cup: 3 };
  const history = [...byYear].sort((a, b) => b[0] - a[0]).map(([year, titles]) => ({ year, titles: titles.sort((a, b) => order[a.kind] - order[b.kind] || (a.description < b.description ? -1 : 1)) }));
  return { countries, leagues, history };
}

export interface WorldClubFilter {
  readonly name?: string;
  readonly country?: string;
  readonly league?: string;
  readonly minReputation?: number;
  readonly finance?: string;
  readonly minCapacity?: number;
  readonly offset?: number;
}
export interface WorldClubRow { readonly club: ClubTag; readonly country: string; readonly league: string; readonly reputation: number; readonly finance: string; readonly capacity: number }

const PAGE = 40;

/** Suchbare Vereinsdatenbank. Finanzen in Stufen, nicht in Zahlen: Von fremden Vereinen sehen wir nur den Status. */
export function worldClubs(sim: SimulationContext, f: WorldClubFilter): { readonly rows: readonly WorldClubRow[]; readonly total: number } {
  const w = sim.store.world;
  const countryOf = new Map(w.country.map((c) => [c.countryId, c.key]));
  const leagueOf = new Map(w.league.map((l) => [l.leagueId, l]));
  const stadium = new Map(w.stadium.map((s) => [s.clubId, s.capacity]));
  const query = f.name?.trim().toLowerCase();
  const all = w.club.filter((c) => c.leagueId !== null).filter((c) => {
    const league = leagueOf.get(c.leagueId!)!;
    return (!query || c.name.toLowerCase().includes(query)) && (!f.country || countryOf.get(c.countryId) === f.country) && (!f.league || league.key === f.league)
      && (f.minReputation === undefined || c.reputation >= f.minReputation) && (!f.finance || sim.finances.get(c.clubId)?.status === f.finance) && (f.minCapacity === undefined || (stadium.get(c.clubId) ?? 0) >= f.minCapacity);
  }).sort((a, b) => b.reputation - a.reputation || a.clubId - b.clubId);
  const rows = all.slice(f.offset ?? 0, (f.offset ?? 0) + PAGE).map((c) => ({
    club: clubTag(sim, c.clubId), country: countryOf.get(c.countryId)!, league: leagueOf.get(c.leagueId!)!.name, reputation: c.reputation, finance: sim.finances.get(c.clubId) ? financeOf(sim, c.clubId).status : 'stable', capacity: stadium.get(c.clubId) ?? 0,
  }));
  return { rows, total: all.length };
}
