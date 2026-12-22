import type {
  AdvanceResult, FacilityView, WorldClubFilter, WorldClubRow, WorldView, CareerOptions, CareerView, ClubScreen, CompetitionScreen, ContractTerms, DashboardView, FinanceView, LoanInfo, RenewalResult, RenewalView, LiveView, MarketFilter, MarketRow, MatchPreview, MessageView, OfferView, PlayerProfile, ReportView, ScoutingCriteria, ScoutingView, SquadRow, TacticChange, TacticsScreen, TermsCheck, TransferInfo, calendarView,
} from '@fm/game';
import type { BoardView, ClubTag, JobsView, ChemistryView, MeasureKind, SkillView, TrainingView } from '@fm/game';
import type { AbilityKey, SkillCategory } from '@fm/config';

/**
 * persistent: SQLite-Dateien direkt im privaten Dateispeicher des Browsers.
 * snapshot:   Ausweichlösung, Datenbank im Arbeitsspeicher mit Sicherung in IndexedDB.
 * memory:     nichts davon verfügbar, der Spielstand lebt nur bis zum Schliessen.
 */
export type StorageMode = 'persistent' | 'snapshot' | 'memory';

export interface SaveSummary {
  readonly id: string;
  readonly name: string;
  readonly managerName: string;
  readonly clubName: string;
  readonly leagueName: string;
  readonly gameDate: string;
  readonly createdAt: string;
  readonly sizeBytes: number;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly crestSeed: string;
  readonly shortName: string;
}

export interface StartInfo {
  readonly mode: StorageMode;
  readonly sqliteVersion: string;
  readonly saves: readonly SaveSummary[];
  /** Warum der bevorzugte Speicher nicht geht, falls er nicht geht. */
  readonly fallbackReason: string | null;
}

export interface StorageTestResult {
  readonly mode: StorageMode;
  readonly steps: readonly { readonly label: string; readonly ok: boolean; readonly ms: number; readonly detail: string }[];
}

export interface GameApi {
  start(): StartInfo;
  refreshSaves(): readonly SaveSummary[];
  createCareer(input: { name: string; createdAt: string; career: CareerOptions }): { id: string; view: CareerView };
  openSave(id: string): { id: string; view: CareerView };
  deleteSave(id: string): readonly SaveSummary[];
  exportSave(id: string): { fileName: string; bytes: Uint8Array };
  importSave(input: { bytes: Uint8Array }): readonly SaveSummary[];
  testStorage(): StorageTestResult;

  // Ansichten der laufenden Karriere
  overview(): CareerView;
  dashboard(): DashboardView;
  squad(): { players: readonly SquadRow[]; youth: number };
  player(id: number): PlayerProfile | null;
  club(id: number): ClubScreen | null;
  calendar(): ReturnType<typeof calendarView>;
  competitions(key: string | null): CompetitionScreen;
  inbox(): MessageView[];
  tactics(): TacticsScreen;
  preview(): MatchPreview | null;

  // Transfers, Scouting und Finanzen
  market(filter: MarketFilter): { readonly rows: readonly MarketRow[]; readonly total: number };
  transferInfo(playerId: number): TransferInfo | null;
  offers(): OfferView[];
  checkTerms(offerId: number, terms: ContractTerms): TermsCheck;
  loanInfo(playerId: number): LoanInfo | null;
  renewalInfo(playerId: number): RenewalView;
  checkRenewal(playerId: number, terms: ContractTerms): RenewalResult;
  borrow(playerId: number, sharePercent: number): LoanInfo;
  lend(playerId: number, clubId: number, sharePercent: number): LoanInfo;
  renew(playerId: number, terms: ContractTerms): RenewalResult;
  finance(): FinanceView;
  scouting(): ScoutingView;
  status(): { readonly hasClub: boolean; readonly date: string; readonly club: ClubTag | null; readonly manager: string; readonly unread: number; readonly matchToday: boolean };
  board(): BoardView | null;
  jobs(): JobsView | null;
  apply(clubId: number): JobsView;
  withdrawApplication(offerId: number): JobsView;
  declineJob(offerId: number): JobsView;
  acceptJob(offerId: number): JobsView;
  startCourse(category: string, kind: string): JobsView;
  cancelCourse(): JobsView;
  skills(): SkillView;
  training(): TrainingView;
  chemistry(): ChemistryView;
  setSession(weekday: number, focus: string, intensity: string): TrainingView;
  setIndividualFocus(playerId: number, focus: string | null): TrainingView;
  campCheck(start: string, intensity: string): string | null;
  scheduleCamp(start: string, intensity: string): TrainingView;
  cancelCamp(activityId: number): TrainingView;
  runMeasure(kind: MeasureKind, playerId?: number): { text: string; chemistry: number; view: ChemistryView };
  unlockSkill(category: SkillCategory, stage: number): SkillView;
  useAbility(ability: AbilityKey): { message: string; view: SkillView };
  makeOffer(playerId: number, fee: number, kind: 'permanent' | 'free' | 'pre_contract'): OfferView[];
  answerClub(offerId: number, fee: number): OfferView[];
  submitTerms(offerId: number, terms: ContractTerms): OfferView[];
  acceptCounter(offerId: number): OfferView[];
  withdrawOffer(offerId: number): OfferView[];
  answerIncoming(offerId: number, answer: 'accept' | 'reject' | { counter: number }): OfferView[];
  assignScout(input: { staffId: number; weeks: number; playerId?: number; criteria?: ScoutingCriteria }): ScoutingView;
  cancelScout(assignmentId: number): ScoutingView;
  shortlist(playerId: number, priority: number | null, note?: string): ScoutingView;

  // Befehle
  setTactic(change: TacticChange): TacticsScreen;
  setLineup(starters: readonly number[], bench: readonly number[]): TacticsScreen;
  automaticLineup(): TacticsScreen;
  captain(id: number): TacticsScreen;
  markRead(ids: readonly number[] | 'all'): MessageView[];
  world(): WorldView;
  worldClubs(filter: WorldClubFilter): { rows: readonly WorldClubRow[]; total: number };
  facilities(): FacilityView[];
  upgradeFacility(type: string): FacilityView[];
  answerEvent(eventId: number, optionKey: string): MessageView[];

  // Zeit und Spieltag
  advance(days: number): AdvanceResult;
  setCoach(on: boolean): void;
  startMatch(): LiveView;
  playMinutes(minutes: number, untilBreak: boolean): LiveView;
  substitute(outId: number, inId: number): LiveView;
  matchTactic(change: { mentality?: TacticChange['mentality']; style?: TacticChange['style']; instructions?: TacticChange['instructions'] }): LiveView;
  finishMatch(): ReportView;
  quickMatch(): ReportView;
}

export type Request = { [M in keyof GameApi]: { id: number; method: M; args: Parameters<GameApi[M]> } }[keyof GameApi];
export type Response = { id: number; ok: true; result: unknown } | { id: number; ok: false; message: string; expected: boolean } | { progress: string };

/** Fehler, deren Text direkt für den Spieler gedacht ist. */
export class UserFacingError extends Error {}
