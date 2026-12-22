import { rivalryConfig as cfg } from '@fm/config';
import type { MatchRow, RivalryRow, TableRow } from '@fm/engine';
import { addDays, type SimulationContext } from './context.ts';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function rivalryOf(sim: SimulationContext, a: number, b: number): RivalryRow | undefined {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  return sim.store.world.club_rivalry.find((r) => r.clubAId === lo && r.clubBId === hi);
}

/** Stärke der Rivalität, wenn das Spiel ein Derby ist, sonst 0. */
export function derbyIntensity(sim: SimulationContext, a: number, b: number): number {
  const r = rivalryOf(sim, a, b);
  return r && r.intensity >= cfg.derbyFrom ? r.intensity : 0;
}

export const isDerby = (sim: SimulationContext, match: Pick<MatchRow, 'homeClubId' | 'awayClubId'>): boolean => derbyIntensity(sim, match.homeClubId, match.awayClubId) > 0;

const days = (from: string, to: string): number => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Das nächste Derby eines Vereins unter den angesetzten Spielen. */
export function nextDerby(sim: SimulationContext, clubId: number): { rivalId: number; days: number; intensity: number; matchId: number } | null {
  let best: { rivalId: number; days: number; intensity: number; matchId: number } | null = null;
  for (const m of sim.store.world.match) {
    if (m.status !== 'scheduled' || m.matchDate < sim.date || (m.homeClubId !== clubId && m.awayClubId !== clubId)) continue;
    const rivalId = m.homeClubId === clubId ? m.awayClubId : m.homeClubId;
    const intensity = derbyIntensity(sim, clubId, rivalId);
    const d = days(sim.date, m.matchDate);
    if (intensity > 0 && (best === null || d < best.days)) best = { rivalId, days: d, intensity, matchId: m.matchId };
  }
  return best;
}

/** Das letzte gespielte Derby: Ergebnis aus Sicht des Vereins (+1 Sieg, 0 Remis, -1 Niederlage) und Tage seither. */
export function lastDerby(sim: SimulationContext, clubId: number): { rivalId: number; result: number; ago: number } | null {
  let best: MatchRow | null = null;
  for (const m of sim.store.world.match) {
    if (m.status !== 'played' || (m.homeClubId !== clubId && m.awayClubId !== clubId) || m.homeGoals === null) continue;
    const rivalId = m.homeClubId === clubId ? m.awayClubId : m.homeClubId;
    if (derbyIntensity(sim, clubId, rivalId) === 0) continue;
    if (best === null || m.matchDate > best.matchDate || (m.matchDate === best.matchDate && m.matchId > best.matchId)) best = m;
  }
  if (!best) return null;
  const home = best.homeClubId === clubId;
  const diff = (best.homeGoals! - best.awayGoals!) * (home ? 1 : -1);
  return { rivalId: home ? best.awayClubId : best.homeClubId, result: Math.sign(diff), ago: days(best.matchDate, sim.date) };
}

/** Am Vorabend: beide Kader gehen mit Derbygeist ins Spiel, die Moral steigt gleich stark. */
export function derbyEve(sim: SimulationContext): void {
  for (const m of sim.matchesByDate.get(addDays(sim.date, 1)) ?? []) {
    const intensity = derbyIntensity(sim, m.homeClubId, m.awayClubId);
    if (intensity === 0 || m.status !== 'scheduled') continue;
    for (const clubId of [m.homeClubId, m.awayClubId]) {
      for (const c of sim.store.squad.get(clubId) ?? []) {
        const state = sim.store.state.get(c.playerId);
        if (!state) continue;
        state.morale = clamp(Math.round((state.morale + cfg.moraleBonus * intensity / 100) * 10) / 10, 0, 100);
        sim.store.touch('player_state', state);
      }
    }
  }
}

/** Nach dem Spieltag: Derbys machen die Rivalität stärker und bewegen die Fans. */
export function derbyAfter(sim: SimulationContext, matches: readonly MatchRow[]): void {
  for (const m of matches) {
    if (m.status !== 'played' || m.homeGoals === null || m.awayGoals === null) continue;
    const rivalry = rivalryOf(sim, m.homeClubId, m.awayClubId);
    if (!rivalry || rivalry.intensity < cfg.derbyFrom) continue;
    const intensity = rivalry.intensity;
    const home = sim.store.club.get(m.homeClubId)!;
    const away = sim.store.club.get(m.awayClubId)!;
    const winner = m.homeGoals > m.awayGoals ? home : m.homeGoals < m.awayGoals ? away : null;
    const upset = winner !== null && winner.reputation < (winner === home ? away : home).reputation;
    rivalry.intensity = clamp(rivalry.intensity + cfg.perDerby + (upset ? cfg.upsetBonus : 0), 1, 100);
    sim.store.touch('club_rivalry', rivalry);
    if (winner) {
      const loser = winner === home ? away : home;
      for (const [club, delta] of [[winner, cfg.fansWin], [loser, cfg.fansLoss]] as const) {
        const season = sim.store.world.club_season.find((s) => s.clubId === club.clubId && s.seasonId === sim.seasonId);
        if (!season) continue;
        season.fanConfidence = clamp(Math.round(season.fanConfidence + delta * intensity / 100), 0, 100);
        sim.store.touch('club_season', season);
      }
    }
  }
}

const rivalCount = (sim: SimulationContext, clubId: number): number => sim.store.world.club_rivalry.filter((r) => r.clubAId === clubId || r.clubBId === clubId).length;

/** Saisonende: alte Rivalitäten verblassen bis zu ihrem Sockel, enge Titelrennen und Pokalfinals schaffen neue. */
export function evolveRivalries(sim: SimulationContext, tables: readonly (readonly TableRow[])[], cupFinals: readonly (readonly [number, number])[]): void {
  const { store } = sim;
  const leagueOf = (clubId: number): number | null => store.club.get(clubId)?.leagueId ?? null;
  for (const r of [...store.world.club_rivalry]) {
    const floor = cfg.floor[r.origin as keyof typeof cfg.floor] ?? 0;
    const apart = leagueOf(r.clubAId) !== leagueOf(r.clubBId) ? cfg.differentLeaguePenalty : 0;
    const next = Math.max(floor, Math.round(r.intensity * (1 - cfg.yearlyDecay) - apart));
    if (next !== r.intensity) { r.intensity = next; store.touch('club_rivalry', r); }
  }
  const meet = (a: number, b: number, raise: number): void => {
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const existing = rivalryOf(sim, lo, hi);
    if (existing) { existing.intensity = clamp(existing.intensity + raise, 1, 100); store.touch('club_rivalry', existing); return; }
    if (rivalCount(sim, lo) >= cfg.newSporting.maxPerClub || rivalCount(sim, hi) >= cfg.newSporting.maxPerClub) return;
    store.insert('club_rivalry', { clubAId: lo, clubBId: hi, origin: 'sporting', intensity: cfg.newSporting.startStrength });
  };
  for (const table of tables) {
    const [first, second] = table;
    if (first && second && first.points - second.points <= cfg.newSporting.titleRaceGap) meet(first.clubId, second.clubId, cfg.newSporting.raise);
  }
  for (const [a, b] of cupFinals) meet(a, b, cfg.newSporting.raise);
  store.deleteWhere('club_rivalry', (r) => r.intensity < cfg.removeBelow);
}
