/** ManagerConfig: XP, Level, Skilltree, Weiterbildung. Quelle: Balancing Bible 9-10, Korrektur B-01. */

export const SKILL_CATEGORIES = ['tactics', 'scouting', 'transfers', 'leadership', 'training', 'economy', 'media'] as const;
export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const managerConfig = {
  xpRewards: {
    matchPlayed: 5,
    win: 10,
    draw: 5,
    loss: 2,
    seasonCompleted: 25,
    objectiveReached: { min: 30, max: 100 },
    playerDeveloped: { min: 10, max: 30 },
    successfulTransfer: { min: 5, max: 20 },
    promotion: 100,
    cupWin: 75,
    championship: 150,
    internationalTitle: 200,
  },
  /** XP bis zum nächsten Level = base * level^exponent. Die Bible nennt base 100, siehe B-01. */
  levelCurve: { base: 25, exponent: 1.35 },
  skillPointsPerLevel: 1,
  skillCosts: [1, 2, 3, 4, 5],
  startProfiles: ['tactician', 'talentScout', 'motivator', 'negotiator', 'allrounder'],
  education: {
    courses: [
      { key: 'basic', weeks: 1 },
      { key: 'seminar', weeks: 2 },
      { key: 'intensive', weeks: 4 },
      { key: 'expert', weeks: 8 },
    ],
    onlyWhileUnemployed: true,
    /** Kurse sind nie Pflicht für eine Skillstufe, sonst wäre Arbeitslosigkeit Voraussetzung (E-11). */
    requiredForSkillStages: false,
  },
  /** Reputation: Veränderung pro Saison (Bible 19.1). Gewinne wachsen mit dem Medien-Skill. */
  reputation: { champion: 4, promotion: 3, cupWin: 2, objectiveReached: 1.2, objectiveMissed: -1.2, relegation: -3, dismissal: -5, seasonDrift: -0.4, min: 1, max: 100 },
  /** Entwickelte Spieler: Wer in der Saison so viele Overall-Punkte zulegt, gibt XP. */
  developedMinGain: 3,
  developedMaxAwardsPerSeason: 3,
} as const;

export interface SkillStage {
  readonly stage: number;
  /** Mindestlevel des Managers. */
  readonly minLevel: number;
  /** Wirkung: Name des Hebels und Wert. Summe über alle freigeschalteten Stufen. */
  readonly effect: Readonly<Record<string, number>>;
  /** Aktive Fähigkeit, die diese Stufe freischaltet. */
  readonly ability?: string;
}

/** Fünf Stufen je Kategorie, 35 insgesamt. Wirkungen bleiben moderat (Bible 9.6). */
export const SKILL_TREE: Readonly<Record<SkillCategory, readonly SkillStage[]>> = {
  tactics: [
    { stage: 1, minLevel: 1, effect: { familiarityGain: 0.02 } },
    { stage: 2, minLevel: 2, effect: { chemistryBoost: 0.03 } },
    { stage: 3, minLevel: 3, effect: { newFormationStart: 6 } },
    { stage: 4, minLevel: 5, effect: { halftimeRecovery: 2 }, ability: 'intensiveAnalysis' },
    { stage: 5, minLevel: 8, effect: { deepAnalysis: 1 } },
  ],
  scouting: [
    { stage: 1, minLevel: 1, effect: { scoutAccuracy: 0.03 } },
    { stage: 2, minLevel: 2, effect: { scoutSpeed: 0.05 } },
    { stage: 3, minLevel: 3, effect: { potentialInsight: 0.05 } },
    { stage: 4, minLevel: 5, effect: { scoutReach: 0.1 } },
    { stage: 5, minLevel: 8, effect: { talentIndicators: 1 } },
  ],
  transfers: [
    { stage: 1, minLevel: 1, effect: { feeDiscount: 0.03 } },
    { stage: 2, minLevel: 2, effect: { wageDiscount: 0.03 } },
    { stage: 3, minLevel: 3, effect: { counterTolerance: 0.03 } },
    { stage: 4, minLevel: 5, effect: { persuasion: 4 }, ability: 'transferPersuasion' },
    { stage: 5, minLevel: 8, effect: { valueInsight: 1 } },
  ],
  leadership: [
    { stage: 1, minLevel: 1, effect: { moraleGain: 0.05 } },
    { stage: 2, minLevel: 2, effect: { chemistryRate: 0.1 }, ability: 'motivationSpeech' },
    { stage: 3, minLevel: 3, effect: { conflictRelief: 0.2 } },
    { stage: 4, minLevel: 5, effect: { integrationSpeed: 0.15 }, ability: 'conflictTalk' },
    { stage: 5, minLevel: 8, effect: { hardDecisions: 0.2 } },
  ],
  training: [
    { stage: 1, minLevel: 1, effect: { devSpeed: 0.02 } },
    { stage: 2, minLevel: 2, effect: { individualFocus: 0.03 } },
    { stage: 3, minLevel: 3, effect: { injuryReduction: 0.05 } },
    { stage: 4, minLevel: 5, effect: { recovery: 0.05 } },
    { stage: 5, minLevel: 8, effect: { youthBoost: 0.05 } },
  ],
  economy: [
    { stage: 1, minLevel: 1, effect: { budgetHeadroom: 0.05 } },
    { stage: 2, minLevel: 2, effect: { contractSavings: 0.1 } },
    { stage: 3, minLevel: 3, effect: { sponsorBoost: 0.03 } },
    { stage: 4, minLevel: 5, effect: { financeForecast: 1 } },
    { stage: 5, minLevel: 8, effect: { crisisCredit: 0.1 } },
  ],
  media: [
    { stage: 1, minLevel: 1, effect: { reputationGain: 0.05 } },
    { stage: 2, minLevel: 2, effect: { pressureRelief: 0.1 } },
    { stage: 3, minLevel: 3, effect: { fanBoost: 0.01 } },
    { stage: 4, minLevel: 5, effect: { boardPatience: 0.1 } },
    { stage: 5, minLevel: 8, effect: { boardTrust: 0.1 } },
  ],
};

/** Aktive Fähigkeiten: Abklingzeit in Tagen und Stärke. Sie garantieren nie einen Sieg oder Transfer (Bible 9.7). */
export const ABILITIES = {
  motivationSpeech: { category: 'leadership', cooldownDays: 7, moraleGain: 4 },
  intensiveAnalysis: { category: 'tactics', cooldownDays: 7, windowDays: 6, chemistryBoost: 0.04 },
  conflictTalk: { category: 'leadership', cooldownDays: 90, relationshipGain: 12 },
  transferPersuasion: { category: 'transfers', cooldownDays: 120, windowDays: 7, appealBonus: 10 },
} as const;
export type AbilityKey = keyof typeof ABILITIES;
