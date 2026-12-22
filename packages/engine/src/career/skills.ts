import { ABILITIES, managerConfig, SKILL_CATEGORIES, SKILL_TREE, type AbilityKey, type SkillCategory } from '@fm/config';
import { levelForXp, skillPointsForLevel } from './experience.ts';

/** Freigeschaltete Stufe je Kategorie (0 = keine). */
export type SkillStages = Readonly<Record<SkillCategory, number>>;

export const NO_SKILLS: SkillStages = Object.fromEntries(SKILL_CATEGORIES.map((c) => [c, 0])) as SkillStages;

/** Alle Hebel. 0 heisst: keine Wirkung. Anteile sind Brüche (0.03 = 3 %), Schalter sind 0 oder 1. */
export interface ManagerEffects {
  readonly familiarityGain: number; readonly chemistryBoost: number; readonly newFormationStart: number; readonly halftimeRecovery: number; readonly deepAnalysis: number;
  readonly scoutAccuracy: number; readonly scoutSpeed: number; readonly potentialInsight: number; readonly scoutReach: number; readonly talentIndicators: number;
  readonly feeDiscount: number; readonly wageDiscount: number; readonly counterTolerance: number; readonly persuasion: number; readonly valueInsight: number;
  readonly moraleGain: number; readonly chemistryRate: number; readonly conflictRelief: number; readonly integrationSpeed: number; readonly hardDecisions: number;
  readonly devSpeed: number; readonly individualFocus: number; readonly injuryReduction: number; readonly recovery: number; readonly youthBoost: number;
  readonly budgetHeadroom: number; readonly contractSavings: number; readonly sponsorBoost: number; readonly financeForecast: number; readonly crisisCredit: number;
  readonly reputationGain: number; readonly pressureRelief: number; readonly fanBoost: number; readonly boardPatience: number; readonly boardTrust: number;
}

const LEVERS = SKILL_CATEGORIES.flatMap((c) => SKILL_TREE[c].flatMap((s) => Object.keys(s.effect)));
export const NO_EFFECTS = Object.fromEntries(LEVERS.map((l) => [l, 0])) as unknown as ManagerEffects;

/** Summe der Wirkungen aller freigeschalteten Stufen. */
export function effectsFor(stages: SkillStages): ManagerEffects {
  const sum: Record<string, number> = { ...NO_EFFECTS };
  for (const category of SKILL_CATEGORIES) {
    for (const stage of SKILL_TREE[category]) {
      if (stage.stage > stages[category]) continue;
      for (const [lever, value] of Object.entries(stage.effect)) sum[lever] = (sum[lever] ?? 0) + value;
    }
  }
  return sum as unknown as ManagerEffects;
}

export const stageCost = (stage: number): number => managerConfig.skillCosts[stage - 1] ?? 0;

/** Ausgegebene Skillpunkte: Stufe n kostet n Punkte, alle Stufen bis dahin zählen. */
export const pointsSpent = (stages: SkillStages): number => SKILL_CATEGORIES.reduce((sum, c) => { let total = 0; for (let s = 1; s <= stages[c]; s++) total += stageCost(s); return sum + total; }, 0);

export const pointsAvailable = (totalXp: number, stages: SkillStages): number => skillPointsForLevel(levelForXp(totalXp)) - pointsSpent(stages);

/** Warum eine Stufe nicht freigeschaltet werden kann, sonst null. */
export function whyLocked(totalXp: number, stages: SkillStages, category: SkillCategory, stage: number): string | null {
  const def = SKILL_TREE[category][stage - 1];
  if (!def) return 'Diese Stufe gibt es nicht.';
  if (stages[category] >= stage) return 'Diese Stufe ist schon freigeschaltet.';
  if (stages[category] < stage - 1) return 'Zuerst muss die vorherige Stufe freigeschaltet werden.';
  const level = levelForXp(totalXp);
  if (level < def.minLevel) return `Dafür brauchst du Level ${def.minLevel}.`;
  if (pointsAvailable(totalXp, stages) < stageCost(stage)) return `Dafür brauchst du ${stageCost(stage)} Skillpunkte.`;
  return null;
}

/** Aktive Fähigkeiten, die der Manager mit seinen Stufen besitzt. */
export function abilitiesOf(stages: SkillStages): AbilityKey[] {
  const keys: AbilityKey[] = [];
  for (const category of SKILL_CATEGORIES) for (const s of SKILL_TREE[category]) if (s.ability && s.stage <= stages[category]) keys.push(s.ability as AbilityKey);
  return keys;
}

export const abilityDefinition = (key: AbilityKey) => ABILITIES[key];
