import type { SqlDriver } from '@fm/db';
import type { MatchResult } from '@fm/engine';
import { careerView, type CareerView } from '../views.ts';
import type { LoadedSave } from '../save.ts';
import { simulatorFor } from '../save.ts';
import { eventRules, type Formation } from '@fm/config';
import { selectLineup } from '@fm/engine';
import type { ContractTerms } from '@fm/engine';
import { buildMatchTeam, matchPlayer } from '../simulation/match-day.ts';
import { assignScout, cancelAssignment, setShortlist, type ScoutingCriteria } from '../simulation/scouting.ts';
import { acceptCounterTerms, answerClub, answerIncoming, makeOffer, submitTerms, withdrawOffer } from '../simulation/transfers.ts';
import { loanInfo, type LoanInfo } from './loans.ts';
import { borrowPlayer, lendPlayer } from '../simulation/loans.ts';
import { unlockSkill, useAbility } from '../simulation/manager.ts';
import { FacilityError, startUpgrade } from '../simulation/facilities.ts';
import { worldClubs, worldView, type WorldClubFilter, type WorldClubRow, type WorldView } from './world.ts';
import { facilityViews, type FacilityView } from './facilities.ts';
import { EventError, resolveEvent } from '../simulation/events.ts';
import { skillView, type SkillView } from './skills.ts';
import { boardView, jobsView, type BoardView, type JobsView } from './career-views.ts';
import { acceptOffer, apply, declineOffer, withdrawApplication } from '../simulation/jobs.ts';
import { cancelCourse, startCourse } from '../simulation/education.ts';
import { cancelCamp, runMeasure, scheduleCamp, setIndividualFocus, setSession, type MeasureKind } from '../simulation/training.ts';
import { campProblem, chemistryView, trainingView, type ChemistryView, type TrainingView } from './training.ts';
import type { AbilityKey, SkillCategory } from '@fm/config';
import { checkRenewal, renewContract, renewalView, type RenewalResult, type RenewalView } from '../simulation/renewal.ts';
import { checkTerms, financeView, marketSearch, offerViews, scoutingView, transferInfo, type FinanceView, type MarketFilter, type MarketRow, type OfferView, type ScoutingView, type TermsCheck, type TransferInfo } from './market.ts';
import type { Simulator } from '../simulation/simulator.ts';
import { changeTactic, PlayError, setCaptain, setLineup, useAutomaticLineup, type TacticChange } from './commands.ts';
import { clubTag, type ClubTag, averageMorale, leaguePosition, lineupView, LiveGame, nextUserMatch, playerName, previewMatch, reportOf, userMatchToday, type LiveView, type MatchPreview, type ReportView } from './matchday.ts';
import {
  calendarView, clubScreen, competitionScreen, dashboardView, inboxMessages, playerProfile, postMessage, squadView, tacticsScreen,
  type CompetitionScreen, type DashboardView, type MessageView, type PlayerProfile, type SquadRow, type TacticsScreen,
} from './screens.ts';

/** Warum die Zeit angehalten hat. */
export type Stop =
  | { readonly type: 'match'; readonly matchId: number }
  | { readonly type: 'injury'; readonly playerId: number; readonly name: string; readonly days: number }
  | { readonly type: 'season'; readonly season: number }
  | { readonly type: 'offer'; readonly offerId: number; readonly playerName: string; readonly needs: string }
  | { readonly type: 'job'; readonly offerId: number; readonly clubName: string }
  | { readonly type: 'event'; readonly eventId: number; readonly title: string }
  | { readonly type: 'sacked' };

export interface AdvanceResult {
  readonly date: string;
  readonly days: number;
  readonly stop: Stop | null;
  /** Ungelesene Meldungen in der Inbox. */
  readonly unread: number;
}

/**
 * Eine laufende Karriere. Verbindet Simulator, Spielstand und die Befehle und Ansichten der Oberfläche.
 * Die Oberfläche ruft nur diese Klasse, rechnet aber selbst nichts.
 */
export class GameSession {
  readonly simulator: Simulator;
  readonly #db: SqlDriver;
  readonly #managerId: number;
  #live: LiveGame | null = null;
  #coach = true;
  /** Angebote, bei denen der Mensch schon darauf hingewiesen wurde, dass er am Zug ist. */
  readonly #notified = new Set<string>();
  readonly #notifiedEvents = new Set<number>();
  readonly #notifiedJobs = new Set<number>();
  #hadClub: boolean;
  #before: { table: ReturnType<typeof leaguePosition>; morale: number } | null = null;

  constructor(save: LoadedSave, db: SqlDriver) {
    this.simulator = simulatorFor(save);
    this.#hadClub = this.simulator.context.userClubId !== 0;
    this.#db = db;
    this.#managerId = save.managerId;
    // Spielpläne und Auslosung gibt es erst ab dem ersten Tag. Die Vorschau braucht sie vorher.
    this.simulator.prepareSeason();
    this.#persist();
  }

  get sim() { return this.simulator.context; }
  get date(): string { return this.simulator.date; }
  get hasClub(): boolean { return this.sim.userClubId !== 0; }

  #persist(): void { this.simulator.save(this.#db); }

  // ─────────── Ansichten ───────────

  /** Die Ansicht des Vereins wie beim Start, aber mit dem heutigen Stand. */
  overview(): CareerView { return careerView({ world: this.sim.store.world, managerId: this.#managerId, clubId: this.sim.userClubId }, this.date); }
  dashboard(): DashboardView { return dashboardView(this.sim, this.#managerId); }
  squad(): { players: readonly SquadRow[]; youth: number } { return squadView(this.sim); }
  player(playerId: number): PlayerProfile | null { return playerProfile(this.sim, playerId); }
  club(clubId: number) { return clubScreen(this.sim, clubId); }
  calendar() { return calendarView(this.sim); }
  competitions(key: string | null): CompetitionScreen { return competitionScreen(this.sim, key); }
  inbox(): MessageView[] { return inboxMessages(this.sim); }

  market(filter: MarketFilter): { readonly rows: readonly MarketRow[]; readonly total: number } { return marketSearch(this.sim, this.#managerId, filter); }
  transferInfo(playerId: number): TransferInfo | null { return transferInfo(this.sim, playerId); }
  offers(): OfferView[] { return offerViews(this.sim); }
  checkTerms(offerId: number, terms: ContractTerms): TermsCheck { return checkTerms(this.sim, offerId, terms); }
  loanInfo(playerId: number): LoanInfo | null { return loanInfo(this.sim, playerId); }
  renewalInfo(playerId: number): RenewalView { return renewalView(this.sim, playerId); }
  checkRenewal(playerId: number, terms: ContractTerms): RenewalResult { return checkRenewal(this.sim, playerId, terms); }
  finance(): FinanceView { return financeView(this.sim); }
  scouting(): ScoutingView { return scoutingView(this.sim, this.#managerId); }

  tactics(): TacticsScreen {
    return tacticsScreen(this.sim, lineupView(this.sim, null, this.#automaticTeam()));
  }

  /** Für die Taktikseite: was der Assistent aufstellen würde, solange keine eigene Aufstellung gespeichert ist. */
  #automaticTeam() {
    const sim = this.sim;
    const match = nextUserMatch(sim);
    if (savedCount(sim) > 0) return undefined;
    if (!match) {
      // Zwischen den Saisons ist kein Spiel angesetzt: Dann zeigt die Seite die beste Elf.
      const row = sim.store.world.club_tactic.find((t) => t.clubId === sim.userClubId)!;
      const players = (sim.store.squad.get(sim.userClubId) ?? []).filter((c) => !sim.injuries.has(c.playerId)).map((c) => matchPlayer(sim, c.playerId));
      return players.length < 11 ? undefined : selectLineup({ players, formation: row.formation as Formation, rotation: 0, importance: 1, rng: sim.rng('lineup', 0, sim.userClubId) });
    }
    const entry = sim.store.world.competition_season.find((s) => s.competitionSeasonId === match.competitionSeasonId)!;
    return buildMatchTeam(sim, match, sim.userClubId, match.homeClubId === sim.userClubId ? match.awayClubId : match.homeClubId, entry.competitionId, this.#coach);
  }

  // ─────────── Befehle ───────────

  setTactic(change: TacticChange): TacticsScreen {
    this.#requireNoLiveMatch();
    changeTactic(this.sim, change);
    this.#persist();
    return this.tactics();
  }

  setLineup(starters: readonly number[], bench: readonly number[]): TacticsScreen {
    this.#requireNoLiveMatch();
    setLineup(this.sim, starters, bench);
    this.#persist();
    return this.tactics();
  }

  automaticLineup(): TacticsScreen {
    this.#requireNoLiveMatch();
    useAutomaticLineup(this.sim);
    this.#persist();
    return this.tactics();
  }

  captain(playerId: number): TacticsScreen {
    setCaptain(this.sim, playerId);
    this.#persist();
    return this.tactics();
  }

  // Transfers: jede Änderung wird gespeichert, damit nichts verloren geht, wenn die Seite schliesst.
  makeOffer(playerId: number, fee: number, kind: 'permanent' | 'free' | 'pre_contract'): OfferView[] {
    this.#requireNoLiveMatch();
    makeOffer(this.sim, this.sim.userClubId, playerId, fee, kind);
    return this.#saved(this.offers());
  }
  answerClub(offerId: number, fee: number): OfferView[] { answerClub(this.sim, offerId, fee); return this.#saved(this.offers()); }
  submitTerms(offerId: number, terms: ContractTerms): OfferView[] { submitTerms(this.sim, offerId, terms); return this.#saved(this.offers()); }
  acceptCounter(offerId: number): OfferView[] { acceptCounterTerms(this.sim, offerId); return this.#saved(this.offers()); }
  withdrawOffer(offerId: number): OfferView[] { withdrawOffer(this.sim, offerId); return this.#saved(this.offers()); }
  answerIncoming(offerId: number, answer: 'accept' | 'reject' | { counter: number }): OfferView[] { answerIncoming(this.sim, offerId, answer); return this.#saved(this.offers()); }

  borrow(playerId: number, sharePercent: number): LoanInfo { this.#requireNoLiveMatch(); borrowPlayer(this.sim, playerId, sharePercent); return this.#saved(loanInfo(this.sim, playerId)!); }
  lend(playerId: number, clubId: number, sharePercent: number): LoanInfo { this.#requireNoLiveMatch(); lendPlayer(this.sim, playerId, clubId, sharePercent); return this.#saved(loanInfo(this.sim, playerId)!); }
  renew(playerId: number, terms: ContractTerms): RenewalResult { this.#requireNoLiveMatch(); const result = renewContract(this.sim, playerId, terms); return this.#saved(result); }

  training(): TrainingView { return trainingView(this.sim); }
  chemistry(): ChemistryView { return chemistryView(this.sim); }
  setSession(weekday: number, focus: string, intensity: string): TrainingView { setSession(this.sim, weekday, focus, intensity); return this.#saved(this.training()); }
  setIndividualFocus(playerId: number, focus: string | null): TrainingView { setIndividualFocus(this.sim, playerId, focus); return this.#saved(this.training()); }
  campCheck(start: string, intensity: string): string | null { return campProblem(this.sim, start, intensity); }
  scheduleCamp(start: string, intensity: string): TrainingView { scheduleCamp(this.sim, start, intensity); return this.#saved(this.training()); }
  cancelCamp(activityId: number): TrainingView { cancelCamp(this.sim, activityId); return this.#saved(this.training()); }
  runMeasure(kind: MeasureKind, playerId?: number): { text: string; chemistry: number; view: ChemistryView } { this.#requireNoLiveMatch(); const r = runMeasure(this.sim, kind, playerId); return this.#saved({ ...r, view: this.chemistry() }); }

  skills(): SkillView { return skillView(this.sim); }
  unlockSkill(category: SkillCategory, stage: number): SkillView { unlockSkill(this.sim, category, stage); return this.#saved(this.skills()); }
  useAbility(ability: AbilityKey): { message: string; view: SkillView } { const message = useAbility(this.sim, ability); return this.#saved({ message, view: this.skills() }); }

  assignScout(input: { staffId: number; weeks: number; playerId?: number; criteria?: ScoutingCriteria }): ScoutingView { assignScout(this.sim, input); return this.#saved(this.scouting()); }
  cancelScout(assignmentId: number): ScoutingView { cancelAssignment(this.sim, assignmentId); return this.#saved(this.scouting()); }
  shortlist(playerId: number, priority: number | null, note = ''): ScoutingView { setShortlist(this.sim, this.#managerId, playerId, priority, note); return this.#saved(this.scouting()); }

  /** Kopfzeile der Oberfläche: funktioniert mit und ohne Verein. */
  status(): { readonly hasClub: boolean; readonly date: string; readonly club: ClubTag | null; readonly manager: string; readonly unread: number; readonly matchToday: boolean } {
    const manager = this.sim.store.world.manager.find((m) => m.managerId === this.#managerId)!;
    return {
      hasClub: this.hasClub, date: this.date, club: this.hasClub ? clubTag(this.sim, this.sim.userClubId) : null, manager: `${manager.firstName} ${manager.lastName}`,
      unread: this.sim.store.world.inbox_message.filter((m) => m.readOn === null).length, matchToday: this.hasClub && userMatchToday(this.sim) !== null,
    };
  }
  board(): BoardView | null { return boardView(this.sim); }
  jobs(): JobsView | null { return jobsView(this.sim); }
  apply(clubId: number): JobsView { this.#requireNoLiveMatch(); apply(this.sim, clubId); return this.#saved(this.jobs()!); }
  withdrawApplication(offerId: number): JobsView { withdrawApplication(this.sim, offerId); return this.#saved(this.jobs()!); }
  declineJob(offerId: number): JobsView { declineOffer(this.sim, offerId); return this.#saved(this.jobs()!); }
  acceptJob(offerId: number): JobsView { acceptOffer(this.sim, offerId); this.#hadClub = true; return this.#saved(this.jobs()!); }
  startCourse(category: string, kind: string): JobsView { startCourse(this.sim, category, kind); return this.#saved(this.jobs()!); }
  cancelCourse(): JobsView { cancelCourse(this.sim); return this.#saved(this.jobs()!); }

  #saved<T>(view: T): T { this.#persist(); return view; }

  /** Antwortet auf ein offenes Ereignis. Die Folgen gelten sofort. */
  answerEvent(eventId: number, optionKey: string): MessageView[] {
    try { resolveEvent(this.sim, eventId, optionKey, false); } catch (error) { if (error instanceof EventError) throw new PlayError(error.message); throw error; }
    return this.#saved(this.inbox());
  }

  world(): WorldView { return worldView(this.sim); }
  worldClubs(filter: WorldClubFilter): { rows: readonly WorldClubRow[]; total: number } { return worldClubs(this.sim, filter); }
  facilities(): FacilityView[] { return facilityViews(this.sim); }
  upgradeFacility(type: string): FacilityView[] {
    try { startUpgrade(this.sim, type); } catch (error) { if (error instanceof FacilityError) throw new PlayError(error.message); throw error; }
    return this.#saved(this.facilities());
  }

  markRead(ids: readonly number[] | 'all'): MessageView[] {
    for (const m of this.sim.store.world.inbox_message) {
      if (m.readOn !== null || (ids !== 'all' && !ids.includes(m.messageId))) continue;
      m.readOn = this.date;
      this.sim.store.touch('inbox_message', m);
    }
    this.#persist();
    return this.inbox();
  }

  // ─────────── Zeit ───────────

  /** Spielt bis zu `days` Tage. Hält vor dem Spieltag des Spielers an, bei einem Ausfall und am Saisonende. */
  advance(days: number): AdvanceResult {
    this.#requireNoLiveMatch();
    if (!Number.isInteger(days) || days < 1 || days > 400) throw new PlayError('Die Anzahl Tage muss zwischen 1 und 400 liegen.');
    let done = 0;
    let stop: Stop | null = null;
    while (done < days) {
      const match = userMatchToday(this.sim);
      if (match) { stop = { type: 'match', matchId: match.matchId }; break; }
      const day = this.date;
      const report = this.simulator.advanceDay();
      done += 1;
      stop = this.#afterDay(day, report.seasonEnded);
      if (stop) break;
    }
    // Ein Spieltag folgt direkt auf den Tag davor: auch dann anhalten, damit man die Aufstellung noch prüfen kann.
    if (!stop) { const today = userMatchToday(this.sim); if (today) stop = { type: 'match', matchId: today.matchId }; }
    this.#persist();
    return { date: this.date, days: done, stop, unread: this.sim.store.world.inbox_message.filter((m) => m.readOn === null).length };
  }

  #afterDay(day: string, seasonEnded: boolean): Stop | null {
    const sim = this.sim;
    if (!this.hasClub) {
      if (seasonEnded) { this.#hadClub = false; return { type: 'season', season: sim.seasonId }; }
      if (this.#hadClub) { this.#hadClub = false; return { type: 'sacked' }; }
      for (const o of sim.store.world.job_offer) {
        if (o.status !== 'open' || this.#notifiedJobs.has(o.jobOfferId)) continue;
        this.#notifiedJobs.add(o.jobOfferId);
        return { type: 'job', offerId: o.jobOfferId, clubName: sim.store.club.get(o.clubId)!.name };
      }
      return null;
    }
    this.#hadClub = true;
    let stop: Stop | null = null;
    const squad = sim.store.squad.get(sim.userClubId) ?? [];
    const key = new Set([...squad].sort((a, b) => sim.store.state.get(b.playerId)!.overall - sim.store.state.get(a.playerId)!.overall || a.playerId - b.playerId).slice(0, 14).map((c) => c.playerId));
    for (const c of squad) {
      const injury = sim.injuries.get(c.playerId);
      if (!injury || injury.startDate !== day) continue;
      const name = playerName(sim, c.playerId);
      const days = Math.round((Date.parse(injury.returnDate) - Date.parse(injury.startDate)) / 86_400_000);
      postMessage(sim, { category: 'players', sender: 'Medizinische Abteilung', subject: `${name} verletzt`, body: `${name} hat sich verletzt (${injury.type}) und fällt rund ${days} Tage aus.`, importance: key.has(c.playerId) ? 2 : 1, playerId: c.playerId });
      if (key.has(c.playerId)) stop ??= { type: 'injury', playerId: c.playerId, name, days };
    }
    for (const offer of offerViews(sim)) {
      if (offer.needs === null) continue;
      const key = `${offer.offerId}:${offer.stage}:${offer.status}:${offer.rounds}`;
      if (this.#notified.has(key)) continue;
      this.#notified.add(key);
      stop ??= { type: 'offer', offerId: offer.offerId, playerName: offer.player.name, needs: offer.needs };
    }
    for (const e of sim.store.world.event) {
      if (e.status !== 'open' || e.createdOn !== day || e.severity < eventRules.stopFromSeverity || this.#notifiedEvents.has(e.eventId)) continue;
      this.#notifiedEvents.add(e.eventId);
      stop ??= { type: 'event', eventId: e.eventId, title: e.title };
    }
    if (seasonEnded) {
      const pos = leaguePosition(sim, sim.userClubId);
      postMessage(sim, { category: 'board', sender: 'Vorstand', subject: `Saison ${sim.seasonId - 1}/${String(sim.seasonId).slice(2)} abgeschlossen`, body: pos ? `Ihr Verein spielt nun in der ${pos.league}.` : 'Die neue Saison beginnt.', importance: 2 });
      stop = { type: 'season', season: sim.seasonId };
    }
    return stop;
  }

  // ─────────── Spieltag ───────────

  /** Vorschau auf das Spiel von heute, oder auf das nächste. */
  preview(): MatchPreview | null {
    const match = nextUserMatch(this.sim);
    return match ? previewMatch(this.sim, match, this.#coach) : null;
  }

  setCoach(on: boolean): void {
    this.#coach = on;
    this.#live?.setCoach(on);
  }

  /** Stellt das Spiel auf und spielt die erste Minute noch nicht. */
  startMatch(): LiveView {
    this.#requireNoLiveMatch();
    const match = userMatchToday(this.sim);
    if (!match) throw new PlayError('Heute hast du kein Spiel.');
    this.#before = { table: leaguePosition(this.sim, this.sim.userClubId), morale: averageMorale(this.sim) };
    this.#live = new LiveGame(this.sim, match, this.#coach);
    return this.#live.view();
  }

  playMinutes(minutes: number, untilBreak = false): LiveView {
    return this.#running().play(Math.max(1, Math.min(200, Math.round(minutes))), untilBreak);
  }

  substitute(outId: number, inId: number): LiveView {
    const live = this.#running();
    live.substitute(outId, inId);
    return live.play(0);
  }

  matchTactic(change: { mentality?: TacticChange['mentality']; style?: TacticChange['style']; instructions?: TacticChange['instructions'] }): LiveView {
    const live = this.#running();
    const current = live.view().tactic;
    live.changeTactic({
      ...(change.mentality ? { mentality: change.mentality } : {}), ...(change.style ? { style: change.style } : {}),
      ...(change.instructions ? { instructions: { ...current.instructions, ...change.instructions } } : {}),
    });
    return live.play(0);
  }

  /** Spielt zu Ende, verbucht das Resultat und lässt den Tag zu Ende laufen. */
  finishMatch(): ReportView {
    const live = this.#running();
    live.playToEnd();
    return this.#complete(live);
  }

  /** Sofort simulieren, ohne den Ticker zu öffnen. */
  quickMatch(): ReportView {
    this.#requireNoLiveMatch();
    this.startMatch();
    return this.finishMatch();
  }

  #complete(live: LiveGame): ReportView {
    const sim = this.sim;
    const result: MatchResult = live.result();
    const match = live.match;
    const before = this.#before!;
    sim.userResults.set(match.matchId, result);
    this.#live = null;
    const day = this.date;
    const report = this.simulator.advanceDay();
    const view = reportOf(sim, match, result, before);
    const own = view.isHome ? view.score.home : view.score.away;
    const against = view.isHome ? view.score.away : view.score.home;
    const opponent = view.isHome ? view.header.away.name : view.header.home.name;
    postMessage(sim, {
      category: 'match_reports', sender: 'Spielbericht', subject: `${view.header.competition}: ${view.header.home.shortName} ${view.score.home}:${view.score.away} ${view.header.away.shortName}`,
      body: `${view.outcome === 'win' ? 'Sieg' : view.outcome === 'loss' ? 'Niederlage' : 'Unentschieden'} gegen ${opponent} (${own}:${against}).`, importance: 1,
    });
    this.#afterDay(day, report.seasonEnded);
    this.#before = null;
    this.#persist();
    return view;
  }

  #running(): LiveGame {
    if (!this.#live) throw new PlayError('Es läuft gerade kein Spiel.');
    return this.#live;
  }

  #requireNoLiveMatch(): void {
    if (this.#live) throw new PlayError('Das Spiel läuft noch. Beende es zuerst.');
  }

  get matchRunning(): boolean { return this.#live !== null; }
}

const savedCount = (sim: GameSession['sim']): number => sim.store.world.lineup_slot.filter((l) => l.clubId === sim.userClubId).length;
