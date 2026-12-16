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
} as const;
