import { COUNTRY_START, SQUAD_GROUPS, squadPlanningConfig as cfg, playerConfig, type CountryKey, type Position, type SquadGroup } from '@fm/config';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';

export const GROUPS = Object.keys(SQUAD_GROUPS) as SquadGroup[];
const GROUP_OF = new Map(GROUPS.flatMap((group) => SQUAD_GROUPS[group].map((position): [Position, SquadGroup] => [position, group])));
export const squadGroupOf = (position: Position): SquadGroup => GROUP_OF.get(position)!;

/** Niveau, das ein Verein anstrebt: Stärke seiner Liga, verschoben durch den eigenen Ruf. `tier` null = Reservepool. */
export function clubLevel(country: CountryKey, tier: number | null, reputation: number): number {
  const start = COUNTRY_START[country];
  const league = tier === null ? start.reserve : start.leagues[tier - 1]!;
  return league.overall + (reputation - league.reputation) / cfg.reputationPerPoint;
}

export interface PlanningClub {
  readonly clubId: number;
  readonly countryId: number;
  readonly level: number;
  readonly scoutingLevel: number;
  /** Spieler, die schon einen Vertrag für die neue Saison haben. */
  readonly counts: Record<SquadGroup, number>;
}

export interface PoolPlayer {
  readonly playerId: number;
  readonly position: Position;
  readonly overall: number;
  /** Verborgen. Vereine sehen nur eine fehlerhafte Schätzung davon, nie den Wert selbst. */
  readonly potential: number;
  readonly age: number;
  readonly loyalty: number;
  readonly nationalityId: number;
  readonly formerClubId: number | null;
  /** Nur Vereine mit gutem Scouting kennen ihn. */
  readonly needsScouting: boolean;
}

export interface Signing { readonly playerId: number; readonly clubId: number }
export interface SquadPlan {
  readonly signings: readonly Signing[];
  /** Plätze, für die es niemanden mehr gibt. Die World Generation muss einspringen. */
  readonly unfilled: readonly { readonly clubId: number; readonly group: SquadGroup }[];
}

/** Lehnt der Spieler ab, weil der Verein unter seinem Niveau ist? */
export const refuses = (overall: number, level: number): boolean => overall < cfg.refusal.belowOverall && overall > level + cfg.refusal.pointsAboveLevel;

/** Was ein Spieler einem Verein wert ist. Bei jungen Spielern zählt die Schätzung der Zukunft mit. */
export function perceivedValue(player: Pick<PoolPlayer, 'overall' | 'potential' | 'age'>, scoutingLevel: number, rng: Rng): number {
  const years = Math.max(0, cfg.youthValue.maxAge - player.age);
  if (years === 0) return player.overall;
  const error = Math.max(1.5, cfg.judgementError.base - cfg.judgementError.perScoutingLevel * scoutingLevel);
  const estimate = clamp(player.potential + rng.normal() * error, player.overall, playerConfig.potentialMax);
  return player.overall + (estimate - player.overall) * Math.min(1, years * cfg.youthValue.perYear);
}

/**
 * Sommermarkt ohne Ablösen: Spieler ohne gültigen Vertrag und Vereine mit offenen Plätzen finden zueinander.
 * Die Besten wählen zuerst. Drei Durchgänge: passend, genügend, Hauptsache der Kader ist vollständig.
 */
export function planSquads(clubs: readonly PlanningClub[], pool: readonly PoolPlayer[], rng: Rng): SquadPlan {
  const signings: Signing[] = [];
  const counts = new Map(clubs.map((c) => [c.clubId, { ...c.counts }]));
  const ordered = [...clubs].sort((a, b) => a.clubId - b.clubId);
  const value = new Map<number, number>();
  /** Wie weit unter sein Niveau ein Spieler zu gehen bereit ist. */
  const patience = new Map<number, number>();
  for (const p of [...pool].sort((a, b) => a.playerId - b.playerId)) {
    value.set(p.playerId, perceivedValue(p, 5, rng));
    patience.set(p.playerId, rng.normal() * cfg.refusal.noise);
  }
  let open = [...pool].sort((a, b) => value.get(b.playerId)! - value.get(a.playerId)! || a.playerId - b.playerId);
  const knows = new Map<string, boolean>();
  /** Freie Plätze gehen nicht alle weg, solange noch Torhüter oder ganze Mannschaftsteile fehlen. */
  const hasRoom = (clubId: number, group: SquadGroup): boolean => {
    const have = counts.get(clubId)!;
    if (have[group] >= cfg.targets[group]) return false;
    const isCritical = (g: SquadGroup): boolean => have[g] < (g === 'goalkeeper' ? playerConfig.squad.minGoalkeepers : 1);
    const reserved = isCritical(group) ? 0 : GROUPS.filter(isCritical).length + (have.goalkeeper === 0 ? 1 : 0);
    return GROUPS.reduce((sum, g) => sum + have[g], 0) < playerConfig.squad.max - reserved;
  };
  const sign = (playerId: number, clubId: number, group: SquadGroup): void => {
    signings.push({ playerId, clubId });
    counts.get(clubId)![group] += 1;
  };

  for (const tolerance of [cfg.tolerance.normal, cfg.tolerance.relaxed]) {
    open = open.filter((player) => {
      const group = squadGroupOf(player.position);
      let best: PlanningClub | null = null;
      let bestScore = -Infinity;
      for (const club of ordered) {
        if (!hasRoom(club.clubId, group)) continue;
        if (refuses(player.overall, club.level + patience.get(player.playerId)!)) continue;
        // Grobe Vorauswahl, damit nicht jeder Verein jeden Spieler schätzen muss.
        if (value.get(player.playerId)! < club.level - tolerance - 8) continue;
        if (player.needsScouting) {
          const key = `${club.clubId}:${player.playerId}`;
          if (!knows.has(key)) knows.set(key, rng.chance(club.scoutingLevel * cfg.abroadKnownPerLevel));
          if (!knows.get(key)) continue;
        }
        if (perceivedValue(player, club.scoutingLevel, rng) < club.level - tolerance) continue;
        const a = cfg.attraction;
        const score = club.level + rng.normal() * a.noise + (club.clubId === player.formerClubId ? a.ownClub + (player.loyalty - 50) * a.loyaltyPerPoint : 0) + (club.countryId === player.nationalityId ? a.homeCountry : 0);
        if (score > bestScore) { best = club; bestScore = score; }
      }
      if (!best) return true;
      sign(player.playerId, best.clubId, group);
      return false;
    });
  }

  // Notlage: kein Kader darf unter die Mindestgrösse fallen. Starke Vereine greifen zuerst zu.
  const unfilled: { clubId: number; group: SquadGroup }[] = [];
  const byLevel = [...ordered].sort((a, b) => b.level - a.level || a.clubId - b.clubId);
  open = open.filter((p) => !p.needsScouting);
  for (const club of byLevel) {
    const have = counts.get(club.clubId)!;
    for (;;) {
      const size = GROUPS.reduce((sum, g) => sum + have[g], 0);
      const group = have.goalkeeper < playerConfig.squad.minGoalkeepers ? 'goalkeeper'
        : size < playerConfig.squad.min ? GROUPS.reduce((worst, g) => (cfg.targets[g] - have[g] > cfg.targets[worst] - have[worst] ? g : worst), GROUPS[0]!)
        : GROUPS.find((g) => have[g] === 0);
      if (!group) break;
      // In der Not kommt, wer dem Niveau am nächsten liegt.
      let index = -1;
      open.forEach((p, i) => {
        if (squadGroupOf(p.position) === group && (index < 0 || Math.abs(p.overall - club.level) < Math.abs(open[index]!.overall - club.level))) index = i;
      });
      if (index < 0) { unfilled.push({ clubId: club.clubId, group }); have[group] += 1; continue; }
      sign(open[index]!.playerId, club.clubId, group);
      open.splice(index, 1);
    }
  }
  return { signings, unfilled };
}

export function contractYears(age: number, rng: Rng): number {
  const [min, max] = cfg.contractYears.find((band) => age <= band.maxAge)!.years;
  return rng.int(min!, max!);
}

/** Wer noch einen Platz frei hat, schaut sich im Sommer unter den Vereinslosen um, auch bei den neuen 18-Jährigen. */
export function lateSigning(club: PlanningClub, freeAgents: readonly PoolPlayer[], rng: Rng): number | null {
  if (GROUPS.reduce((sum, g) => sum + club.counts[g], 0) >= playerConfig.squad.max || !rng.chance(cfg.lateSigningChance)) return null;
  let best: { playerId: number; value: number } | null = null;
  for (const p of [...freeAgents].sort((a, b) => a.playerId - b.playerId)) {
    const group = squadGroupOf(p.position);
    if (club.counts[group] > cfg.targets[group] || refuses(p.overall, club.level)) continue;
    const value = perceivedValue(p, club.scoutingLevel, rng);
    if (value >= club.level - cfg.tolerance.normal && (!best || value > best.value)) best = { playerId: p.playerId, value };
  }
  return best?.playerId ?? null;
}

export interface SquadMember { readonly playerId: number; readonly overall: number; readonly age: number; readonly leadership: number }

/** Rollen im Kader nach Stärke, Alter und Führungsqualität. Genau ein `team_leader`, das ist der Kapitän. */
export function squadRoles(members: readonly SquadMember[]): Map<number, string> {
  const ranked = [...members].sort((a, b) => b.overall - a.overall || a.playerId - b.playerId);
  const roles = new Map<number, string>(ranked.map((m, i) => [m.playerId, m.age <= 20 && i >= 11 ? 'talent' : i < 11 ? 'regular' : i < 17 ? 'rotation' : 'backup']));
  const leaders = ranked.slice(0, 15).filter((m) => m.age >= 24).sort((a, b) => b.leadership + b.age - (a.leadership + a.age) || a.playerId - b.playerId);
  for (const m of leaders.slice(1, 4)) roles.set(m.playerId, 'leader');
  const captain = leaders[0] ?? ranked[0];
  if (captain) roles.set(captain.playerId, 'team_leader');
  return roles;
}
