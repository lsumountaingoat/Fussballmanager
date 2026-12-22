/**
 * Zeilen der erzeugten Welt. Feldnamen entsprechen den Datenbankspalten in camelCase,
 * dadurch braucht die Datenbankschicht keine Übersetzung von Hand. Ja/Nein steht als 0/1.
 */
import type { Attribute, Position } from '@fm/config';

export interface CountryRow { countryId: number; key: string; name: string; code: string; continent: string; hasLeagues: 0 | 1; scoutingRegion: string; reputation: number; footballQuality: number; youthDevelopmentQuality: number; financialStrength: number }
export interface RegionRow { regionId: number; countryId: number; name: string; population: number; youthTalentFactor: number; regionalReputation: number }
export interface SeasonRow { seasonId: number; startDate: string; endDate: string; status: 'upcoming' | 'active' | 'completed' }
export interface CoefficientRow { countryId: number; seasonId: number; points: number }
export interface LeagueRow { leagueId: number; key: string; countryId: number; name: string; divisionLevel: number; reputation: number; financialLevel: number }
export interface ClubRow { clubId: number; name: string; shortName: string; countryId: number; regionId: number; leagueId: number | null; foundedYear: number; primaryColor: string; secondaryColor: string; crestSeed: string; clubType: string; philosophy: string; reputation: number; fanbaseSize: number; financialStrength: number; ambition: number; preferredFormation: string; playingStyle: string; captainId: number | null }
export interface StadiumRow { stadiumId: number; clubId: number; name: string; capacity: number; condition: number; atmosphere: number; ticketPrice: number }
export interface FacilityRow { clubId: number; facilityType: string; level: number; upgradeReadyDate: string | null }
export interface AiProfileRow { clubId: number; strategy: string; transferAggressiveness: number; wageDiscipline: number; youthFocus: number; shortTermAmbition: number; tacticalRisk: number; financialRisk: number; squadRotation: number; preferredAge: number }
export interface RivalryRow { clubAId: number; clubBId: number; origin: string; intensity: number }
export interface ClubSeasonRow { clubId: number; seasonId: number; leagueId: number | null; boardConfidence: number; fanConfidence: number }
export interface ObjectiveRow { objectiveId: number; clubId: number; seasonId: number; type: string; targetValue: number | null; importance: number; status: string }
export interface HonourRow { honourId: number; clubId: number; seasonYear: number; type: string; competitionId: number | null; description: string }
export interface FinanceRow { clubId: number; balance: number; debt: number; creditLimit: number; transferBudget: number; wageBudget: number; status: string }
export interface PlayerRow { playerId: number; firstName: string; lastName: string; dateOfBirth: string; nationalityId: number; secondNationalityId: number | null; birthplaceRegionId: number | null; heightCm: number; preferredFoot: string; primaryPosition: Position; ambition: number; professionalism: number; loyalty: number; adaptability: number; injuryProneness: number; reputation: number; careerStatus: string; youthClubId: number | null; appearsOn: string; generationKey: string }
export interface SecondaryPositionRow { playerId: number; position: Position }
export interface MarketYouthRow { playerId: number; seasonId: number }
export type AttributeRow = { playerId: number } & Record<Attribute, number>;
export interface PotentialRow { playerId: number; hiddenPotential: number; developmentRate: number; declineRate: number; peakAge: number; attributeLimits: string }
export interface PlayerStateRow { playerId: number; overall: number; fitness: number; morale: number; form: number; marketValue: number; integration: number }
export interface TraitRow { playerId: number; trait: string; strength: number }
export interface GoalRow { goalId: number; playerId: number; type: string; priority: number; status: string; createdOn: string }
export interface RelationshipRow { playerAId: number; playerBId: number; value: number }
export interface CareerEventRow { careerEventId: number; playerId: number; eventDate: string; type: string; clubId: number | null; competitionId: number | null; description: string }
export interface ContractRow { contractId: number; playerId: number; clubId: number; startDate: string; endDate: string; weeklySalary: number; squadRole: string; releaseClause: number | null; signingBonus: number; appearanceBonus: number; goalBonus: number; promotionBonus: number; status: string }
export interface StaffRow { staffId: number; firstName: string; lastName: string; nationalityId: number; dateOfBirth: string; role: string; skillLevel: number; reputation: number; clubId: number | null; weeklySalary: number; contractEndDate: string | null }
export interface ScoutRow { staffId: number; talentJudgement: number; abilityJudgement: number; experience: number; regionKnowledge: string }
export interface ManagerRow { managerId: number; isUser: 0 | 1; firstName: string; lastName: string; dateOfBirth: string; nationalityId: number; startProfile: string | null; reputation: number; mediaReputation: number; totalXp: number; privateFunds: number; careerStatus: string }
export interface TenureRow { tenureId: number; managerId: number; clubId: number; startDate: string; endDate: string | null; weeklySalary: number; endReason: string | null }
export interface TacticRow { clubId: number; formation: string; style: string; mentality: string; instructions: string; chemistry: number }
export interface FamiliarityRow { clubId: number; formation: string; value: number }
export interface CompetitionRow { competitionId: number; key: string; name: string; type: string; countryId: number | null; leagueId: number | null; reputation: number }
export interface CompetitionSeasonRow { competitionSeasonId: number; competitionId: number; seasonId: number; winnerClubId: number | null; status: string }
export interface CompetitionEntryRow { competitionSeasonId: number; clubId: number; qualifiedVia: string }
export interface FinalStandingRow { competitionSeasonId: number; clubId: number; position: number; matchesPlayed: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number; points: number; outcome: string | null }
export interface ManagerSkillRow { managerId: number; category: string; stage: number; unlockedOn: string }
export interface TrainingSessionRow { clubId: number; weekday: number; focus: string; intensity: string }
export interface PlayerTrainingFocusRow { playerId: number; focus: string; since: string; progress: number }
export interface ManagerEducationRow { educationId: number; managerId: number; courseKey: string; category: string; startDate: string; endDate: string; cost: number; xpGained: number; status: string }
export interface JobOfferRow { jobOfferId: number; managerId: number; clubId: number; origin: string; weeklySalary: number; createdOn: string; expiresOn: string; status: string }
export interface TeamActivityRow { activityId: number; clubId: number; type: string; startDate: string; endDate: string; cost: number; effects: string | null; status: string }
export interface AbilityUseRow { managerId: number; ability: string; usedOn: string; matchId: number | null }
export interface XpEntryRow { sourceKey: string; managerId: number; gameDate: string; category: string | null; amount: number }
/** Aufstellung des Spielers: Plätze 1 bis 11 sind die Startelf in der Reihenfolge der Formation, ab 12 die Bank. */
export interface LineupSlotRow { clubId: number; slot: number; playerId: number; position: string | null; duties: string | null }
export interface InboxMessageRow {
  messageId: number; category: 'general' | 'transfers' | 'players' | 'media' | 'board' | 'scouting' | 'match_reports' | 'career'; sender: string; subject: string; body: string;
  sentOn: string; importance: 1 | 2 | 3; eventId: number | null; playerId: number | null; clubId: number | null; readOn: string | null;
}

export interface EventRow {
  eventId: number; dedupeKey: string; type: string; triggerReason: string; probability: number; severity: number; title: string; description: string; createdOn: string; expiresOn: string | null;
  clubId: number | null; managerId: number | null; relatedOfferId: number | null; relatedMatchId: number | null; options: string; status: 'open' | 'resolved' | 'expired'; chosenOption: string | null; outcome: string | null; resolvedOn: string | null;
}
export interface EventPlayerRow { eventId: number; playerId: number }

export interface StageRow { stageId: number; competitionSeasonId: number; stageOrder: number; type: 'table' | 'knockout'; name: string; carriesPointsFrom: number | null }
export interface StageClubRow { stageId: number; clubId: number; hasBye: 0 | 1 }
export interface TieRow { tieId: number; stageId: number; clubAId: number; clubBId: number; legs: 1 | 2; winnerClubId: number | null; decidedBy: 'regular' | 'extra_time' | 'penalties' | null }
export interface MatchRow { matchId: number; competitionSeasonId: number; stageId: number; tieId: number | null; leg: 1 | 2; matchday: number; matchDate: string; homeClubId: number; awayClubId: number; neutralVenue: 0 | 1; status: 'scheduled' | 'played'; homeGoals: number | null; awayGoals: number | null; homePenalties: number | null; awayPenalties: number | null; wentToExtraTime: 0 | 1; attendance: number | null; weather: string | null }
export interface MatchEventRow { matchId: number; seq: number; minute: number; type: string; clubId: number | null; playerId: number | null; otherPlayerId: number | null; xg: number | null }
export interface MatchStatsRow { matchId: number; clubId: number; possession: number; shots: number; shotsOnTarget: number; expectedGoals: number; corners: number; fouls: number; yellowCards: number; redCards: number }
export interface PlayerMatchStatsRow { matchId: number; playerId: number; clubId: number; started: 0 | 1; position: string; minutesPlayed: number; goals: number; assists: number; rating: number }
export interface InjuryRow { injuryId: number; playerId: number; type: string; startDate: string; returnDate: string; matchId: number | null; status: 'active' | 'healed' }
export interface SuspensionRow { suspensionId: number; playerId: number; competitionId: number; matchesRemaining: number; reason: string }
export interface SeasonStatsRow { playerId: number; seasonId: number; clubId: number; competitionId: number; appearances: number; starts: number; minutesPlayed: number; goals: number; assists: number; yellowCards: number; redCards: number; ratingSum: number }
export interface DevelopmentRow { playerId: number; seasonId: number; overall: number; attributes: string | null }
export interface TransferRow { transferId: number; playerId: number; fromClubId: number | null; toClubId: number | null; transferDate: string; seasonId: number; type: string; fee: number; weeklySalary: number | null }
export interface FinanceEntryRow { entryId: number; clubId: number; seasonId: number; entryDate: string; type: string; amount: number; sourceKey: string }
export interface LoanRow { loanId: number; playerId: number; parentClubId: number; loanClubId: number; startDate: string; endDate: string; wageSharePercent: number; purchasePrice: number | null; recallAllowed: number; status: string }
export interface TransferOfferRow {
  offerId: number; playerId: number; sellingClubId: number | null; buyingClubId: number; type: string; stage: string; status: string; fee: number; bonusTerms: string | null; contractTerms: string | null; rounds: number; createdOn: string; expiresOn: string;
}
export interface ScoutingAssignmentRow { assignmentId: number; clubId: number; staffId: number; targetPlayerId: number | null; criteria: string; startDate: string; endDate: string; cost: number; status: string }
export interface ScoutingReportRow {
  clubId: number; playerId: number; updatedOn: string; weeksObserved: number; accuracy: number; overallLow: number; overallHigh: number; potentialLow: number | null; potentialHigh: number | null; talentTag: string | null; wageLow: number | null; wageHigh: number | null; findings: string;
}
export interface ShortlistRow { managerId: number; playerId: number; priority: number; note: string }
export interface ProcessedStepRow { stepKey: string; gameDate: string }
export interface SequenceRow { tableName: string; nextId: number }

/** Schlüssel = Tabellenname. Spiele, Statistiken und Verletzungen sind zum Start leer. Im Speicher steht von ihnen nur die laufende Saison. */
export interface WorldTables {
  country: CountryRow[];
  region: RegionRow[];
  season: SeasonRow[];
  country_coefficient: CoefficientRow[];
  league: LeagueRow[];
  club: ClubRow[];
  stadium: StadiumRow[];
  club_facility: FacilityRow[];
  club_ai_profile: AiProfileRow[];
  club_rivalry: RivalryRow[];
  event: EventRow[];
  event_player: EventPlayerRow[];
  club_season: ClubSeasonRow[];
  club_objective: ObjectiveRow[];
  club_honour: HonourRow[];
  club_finance: FinanceRow[];
  finance_entry: FinanceEntryRow[];
  player: PlayerRow[];
  player_secondary_position: SecondaryPositionRow[];
  market_youth: MarketYouthRow[];
  player_attributes: AttributeRow[];
  player_potential: PotentialRow[];
  player_state: PlayerStateRow[];
  player_trait: TraitRow[];
  player_career_goal: GoalRow[];
  player_relationship: RelationshipRow[];
  player_career_event: CareerEventRow[];
  contract: ContractRow[];
  loan: LoanRow[];
  transfer_offer: TransferOfferRow[];
  staff: StaffRow[];
  scout_profile: ScoutRow[];
  scouting_assignment: ScoutingAssignmentRow[];
  scouting_report: ScoutingReportRow[];
  manager: ManagerRow[];
  shortlist_entry: ShortlistRow[];
  manager_tenure: TenureRow[];
  manager_xp_entry: XpEntryRow[];
  manager_skill: ManagerSkillRow[];
  manager_ability_use: AbilityUseRow[];
  player_training_focus: PlayerTrainingFocusRow[];
  team_activity: TeamActivityRow[];
  manager_education: ManagerEducationRow[];
  job_offer: JobOfferRow[];
  club_tactic: TacticRow[];
  tactic_familiarity: FamiliarityRow[];
  training_session: TrainingSessionRow[];
  lineup_slot: LineupSlotRow[];
  inbox_message: InboxMessageRow[];
  competition: CompetitionRow[];
  competition_season: CompetitionSeasonRow[];
  competition_entry: CompetitionEntryRow[];
  final_standing: FinalStandingRow[];
  competition_stage: StageRow[];
  stage_club: StageClubRow[];
  knockout_tie: TieRow[];
  match: MatchRow[];
  match_event: MatchEventRow[];
  match_stats: MatchStatsRow[];
  player_match_stats: PlayerMatchStatsRow[];
  player_injury: InjuryRow[];
  player_suspension: SuspensionRow[];
  player_season_stats: SeasonStatsRow[];
  player_development: DevelopmentRow[];
  transfer: TransferRow[];
  processed_step: ProcessedStepRow[];
  id_sequence: SequenceRow[];
}

export const WORLD_TABLES = [
  'country', 'region', 'season', 'country_coefficient', 'league', 'club', 'stadium', 'club_facility', 'club_ai_profile', 'club_rivalry', 'club_season', 'club_objective', 'club_honour', 'club_finance', 'finance_entry',
  'player', 'player_secondary_position', 'market_youth', 'player_attributes', 'player_potential', 'player_state', 'player_trait', 'player_career_goal', 'player_relationship', 'player_career_event', 'contract', 'loan', 'transfer_offer',
  'staff', 'scout_profile', 'scouting_assignment', 'scouting_report', 'manager', 'shortlist_entry', 'manager_tenure', 'manager_xp_entry', 'manager_skill', 'manager_ability_use', 'player_training_focus', 'team_activity', 'manager_education', 'job_offer', 'club_tactic', 'tactic_familiarity', 'training_session', 'lineup_slot', 'competition', 'competition_season', 'competition_entry', 'final_standing',
  'competition_stage', 'stage_club', 'knockout_tie', 'match', 'event', 'event_player', 'inbox_message', 'match_event', 'match_stats', 'player_match_stats', 'player_injury', 'player_suspension', 'player_season_stats', 'player_development', 'transfer', 'processed_step', 'id_sequence',
] as const satisfies readonly (keyof WorldTables)[];

export const emptyWorld = (): WorldTables => Object.fromEntries(WORLD_TABLES.map((table) => [table, []])) as unknown as WorldTables;
