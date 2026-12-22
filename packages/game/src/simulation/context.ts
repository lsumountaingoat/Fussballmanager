import { LEAGUES, SKILL_CATEGORIES, type CountryKey, type LeagueConfig } from '@fm/config';
import { createRng, effectsFor, NO_EFFECTS, NO_SKILLS, type ManagerEffects, type SkillStages, type ClubEconomy, type FinanceRow, type InjuryRow, type MatchResult, type MatchRow, type Rng, type SeasonStatsRow, type StageRow, type SuspensionRow, type TieRow } from '@fm/engine';
import type { WorldStore } from './store.ts';

/** Laufender Zustand einer Simulation: Weltspeicher, Datum und Nachschlagewerke der aktuellen Saison. */
export class SimulationContext {
  readonly store: WorldStore;
  readonly seed: string;
  /** Verein, dessen Spiele mit allen Details gespeichert werden. 0 = keiner. */
  #userClubId: number;
  /** Verein des Spielers, 0 = ohne Verein. Wechselt nur über `assignUserClub`. */
  get userClubId(): number { return this.#userClubId; }
  assignUserClub(clubId: number): void { this.#userClubId = clubId; }
  /** Dieser Tag ist noch nicht gespielt. */
  date: string;

  readonly matchesByDate = new Map<string, MatchRow[]>();
  readonly matchesByStage = new Map<number, MatchRow[]>();
  readonly ties = new Map<number, TieRow>();
  readonly tiesByStage = new Map<number, TieRow[]>();
  readonly stages = new Map<number, StageRow>();
  readonly stats = new Map<string, SeasonStatsRow>();
  readonly minutes = new Map<number, number>();
  readonly clubMatches = new Map<number, number>();
  readonly injuries = new Map<number, InjuryRow>();
  readonly suspensions = new Map<number, SuspensionRow[]>();
  /** Summe der gespeicherten Beziehungen im Kader. */
  readonly relationshipSum = new Map<number, number>();
  /** Resultate von Spielen, die der Spieler selbst geführt hat. `playMatch` übernimmt sie statt zu rechnen. */
  readonly userResults = new Map<number, MatchResult>();
  /** Wirtschaftsdaten je Verein, gültig bis zum nächsten Saisonwechsel. */
  readonly economies = new Map<number, ClubEconomy>();
  readonly finances = new Map<number, FinanceRow>();

  constructor(store: WorldStore, seed: string, date: string, userClubId: number) {
    this.store = store;
    this.seed = seed;
    this.date = date;
    this.#userClubId = userClubId;
    this.reindex();
  }

  #skills: { readonly count: number; readonly stages: SkillStages; readonly effects: ManagerEffects } | null = null;

  /** Freigeschaltete Skillstufen des Spieler-Managers. */
  get skillStages(): SkillStages { return this.#skillCache().stages; }

  /** Wirkung der Skills des Spieler-Managers. Ohne Verein wirken sie nirgends. */
  get effects(): ManagerEffects { return this.userClubId === 0 ? NO_EFFECTS : this.#skillCache().effects; }

  #skillCache(): { readonly stages: SkillStages; readonly effects: ManagerEffects } {
    const rows = this.store.world.manager_skill;
    if (this.#skills?.count === rows.length) return this.#skills;
    const user = this.store.world.manager.find((m) => m.isUser === 1);
    const stages: Record<string, number> = { ...NO_SKILLS };
    for (const r of rows) if (r.managerId === user?.managerId) stages[r.category] = Math.max(stages[r.category] ?? 0, r.stage);
    for (const c of SKILL_CATEGORIES) stages[c] ??= 0;
    this.#skills = { count: rows.length, stages: stages as SkillStages, effects: effectsFor(stages as SkillStages) };
    return this.#skills;
  }

  get seasonId(): number { return this.date.slice(5) >= '07-01' ? Number(this.date.slice(0, 4)) : Number(this.date.slice(0, 4)) - 1; }

  rng(...key: (string | number)[]): Rng { return createRng(this.seed, ...key); }

  /** Jeder Schritt des Saisonabschlusses läuft genau einmal. */
  step(name: string, work: () => void): void {
    const stepKey = `season:${this.seasonId}:${name}`;
    if (this.store.world.processed_step.some((s) => s.stepKey === stepKey)) throw new Error(`Schritt ${stepKey} ist schon gelaufen.`);
    work();
    this.store.insert('processed_step', { stepKey, gameDate: this.date });
  }

  addMatch(match: MatchRow): void {
    this.store.insert('match', match);
    this.#indexMatch(match);
  }

  addStage(stage: StageRow): void {
    this.store.insert('competition_stage', stage);
    this.stages.set(stage.stageId, stage);
  }

  addTie(tie: TieRow): void {
    this.store.insert('knockout_tie', tie);
    this.#indexTie(tie);
  }

  statsFor(playerId: number, clubId: number, competitionId: number): SeasonStatsRow {
    const key = `${playerId}:${clubId}:${competitionId}`;
    let row = this.stats.get(key);
    if (!row) {
      row = { playerId, seasonId: this.seasonId, clubId, competitionId, appearances: 0, starts: 0, minutesPlayed: 0, goals: 0, assists: 0, yellowCards: 0, redCards: 0, ratingSum: 0 };
      this.store.insert('player_season_stats', row);
      this.stats.set(key, row);
    } else this.store.touch('player_season_stats', row);
    return row;
  }

  leagueOf(clubId: number): LeagueConfig | null {
    const { leagueId } = this.store.club.get(clubId)!;
    return leagueId === null ? null : LEAGUES[leagueId - 1]!;
  }

  countryOf(clubId: number): CountryKey {
    const id = this.store.club.get(clubId)!.countryId;
    return this.store.world.country.find((c) => c.countryId === id)!.key as CountryKey;
  }

  /** Baut die Nachschlagewerke neu auf. Das Ergebnis hängt nur vom Weltzustand ab, nie vom bisherigen Verlauf. */
  reindex(): void {
    for (const map of [this.matchesByDate, this.matchesByStage, this.ties, this.tiesByStage, this.stages, this.stats, this.minutes, this.clubMatches, this.injuries, this.suspensions]) map.clear();
    const { world } = this.store;
    for (const m of world.match) {
      this.#indexMatch(m);
      if (m.status === 'played') this.countMatch(m);
    }
    for (const t of world.knockout_tie) this.#indexTie(t);
    for (const s of world.competition_stage) this.stages.set(s.stageId, s);
    for (const s of world.player_season_stats) {
      this.stats.set(`${s.playerId}:${s.clubId}:${s.competitionId}`, s);
      this.minutes.set(s.playerId, (this.minutes.get(s.playerId) ?? 0) + s.minutesPlayed);
    }
    this.economies.clear();
    this.finances.clear();
    for (const f of world.club_finance) this.finances.set(f.clubId, f);
    for (const i of world.player_injury) if (i.status === 'active') this.injuries.set(i.playerId, i);
    for (const s of world.player_suspension) this.addSuspension(s);
    this.refreshRelationships();
  }

  countMatch(m: MatchRow): void {
    for (const id of [m.homeClubId, m.awayClubId]) this.clubMatches.set(id, (this.clubMatches.get(id) ?? 0) + 1);
  }

  addSuspension(row: SuspensionRow): void { push(this.suspensions, row.playerId, row); }

  refreshRelationships(): void {
    this.relationshipSum.clear();
    const { contractOf } = this.store;
    for (const r of this.store.world.player_relationship) {
      const club = contractOf.get(r.playerAId)?.clubId;
      if (club !== undefined && contractOf.get(r.playerBId)?.clubId === club) this.relationshipSum.set(club, (this.relationshipSum.get(club) ?? 0) + r.value);
    }
  }

  #indexMatch(m: MatchRow): void {
    push(this.matchesByDate, m.matchDate, m);
    push(this.matchesByStage, m.stageId, m);
  }

  #indexTie(t: TieRow): void {
    this.ties.set(t.tieId, t);
    push(this.tiesByStage, t.stageId, t);
  }
}

export function push<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key);
  if (list) list.push(value); else map.set(key, [value]);
}

const DAY = 86_400_000;
export const addDays = (date: string, days: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
export const weekday = (date: string): number => new Date(`${date}T00:00:00Z`).getUTCDay();
export const monthsBetween = (from: string, to: string): number => Math.max(0, (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7)) + (to.slice(8) >= from.slice(8) ? 0 : -1));
