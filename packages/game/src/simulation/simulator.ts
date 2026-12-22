import { processCamps, trainingWeek } from './training.ts';
import { boardWeek } from './board.ts';
import { eventsDay } from './events.ts';
import { facilitiesDay } from './facilities.ts';
import { goalsMonth } from './goals.ts';
import { derbyAfter, derbyEve } from './rivalries.ts';
import { jobsDay } from './jobs.ts';
import { processCourses, savings } from './education.ts';
import type { SqlDriver } from '@fm/db';
import { deleteRows, insertRows, updateRows } from '@fm/db';
import { WORLD_TABLES, type MatchRow, type WorldTables } from '@fm/engine';
import { advanceCompetitions, prepareCompetitions } from './competitions.ts';
import { addDays, SimulationContext } from './context.ts';
import { lateSignings, monthlyDevelopment, recoverPlayers, trainingInjuries } from './daily.ts';
import { dailyFinance, matchDayFinance } from './finance.ts';
import { processScouting } from './scouting.ts';
import { aiLoans } from './loans.ts';
import { aiMarket, processOffers } from './transfers.ts';
import { playMatches } from './match-day.ts';
import { closeSeason, openSeason } from './season.ts';
import { WorldStore } from './store.ts';

export interface SimulationOptions {
  readonly world: WorldTables;
  readonly seed: string;
  readonly gameDate: string;
  /** Verein des Spielers, 0 = reine KI-Welt. */
  readonly clubId: number;
}

export interface DayReport { readonly date: string; readonly matches: readonly MatchRow[]; readonly seasonEnded: boolean }

/** Treibt die Welt Tag für Tag voran. Die Reihenfolge steht in docs/02-architektur.md, Abschnitt 4. */
export class Simulator {
  readonly context: SimulationContext;

  constructor({ world, seed, gameDate, clubId }: SimulationOptions) {
    this.context = new SimulationContext(new WorldStore(world), seed, gameDate, clubId);
  }

  get date(): string { return this.context.date; }
  get world(): WorldTables { return this.context.store.world; }

  /** Spielpläne und Pokalauslosung, falls die laufende Saison noch keine hat. */
  prepareSeason(): void {
    if (this.world.competition_stage.length === 0) this.context.step('fixtures', () => prepareCompetitions(this.context));
  }

  advanceDay(): DayReport {
    const sim = this.context;
    this.prepareSeason();
    const { date } = sim;
    recoverPlayers(sim);
    trainingInjuries(sim);
    trainingWeek(sim);
    processCamps(sim);
    const matches = playMatches(sim);
    if (matches.length > 0) { advanceCompetitions(sim, matches); derbyAfter(sim, matches); }
    matchDayFinance(sim, matches);
    boardWeek(sim);
    eventsDay(sim);
    jobsDay(sim);
    processCourses(sim);
    savings(sim);
    processOffers(sim);
    aiMarket(sim);
    aiLoans(sim);
    processScouting(sim);
    facilitiesDay(sim);
    goalsMonth(sim);
    dailyFinance(sim);
    monthlyDevelopment(sim);
    lateSignings(sim);
    derbyEve(sim);
    const seasonEnded = date.slice(5) === '06-30';
    if (seasonEnded) closeSeason(sim);
    sim.date = addDays(date, 1);
    if (seasonEnded) {
      openSeason(sim);
      this.prepareSeason();
    }
    return { date, matches, seasonEnded };
  }

  advanceUntil(date: string, onDay?: (report: DayReport) => void): void {
    while (this.date < date) { const report = this.advanceDay(); onDay?.(report); }
  }

  /** Verwirft die Liste der offenen Änderungen. Für Läufe ohne Datei. */
  discardChanges(): void { this.context.store.clearChanges(); }

  /** Schreibt alle Änderungen seit dem letzten Speichern, ganz oder gar nicht. */
  save(db: SqlDriver): void {
    const changes = this.context.store.pendingChanges();
    db.transaction(() => {
      // Verweise werden erst am Ende der Transaktion geprüft, dann aber alle.
      db.exec('PRAGMA defer_foreign_keys = ON');
      // Zuerst abhängige Zeilen löschen, dann ihre Besitzer.
      for (const table of [...WORLD_TABLES].reverse()) deleteRows(db, table, changes.get(table)?.deleted ?? []);
      for (const table of WORLD_TABLES) {
        const change = changes.get(table);
        if (!change) continue;
        updateRows(db, table, change.updated);
        insertRows(db, table, change.inserted);
      }
      db.run('UPDATE save_game SET game_date = ?, current_season_id = ?', [this.date, this.context.seasonId]);
    });
    this.context.store.clearChanges();
  }
}
