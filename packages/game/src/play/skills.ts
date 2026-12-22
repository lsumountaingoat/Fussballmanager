import { ABILITIES, SKILL_CATEGORIES, SKILL_TREE, type AbilityKey, type SkillCategory } from '@fm/config';
import { abilitiesOf, levelForXp, pointsAvailable, stageCost, whyLocked, xpForNextLevel } from '@fm/engine';
import type { SimulationContext } from '../simulation/context.ts';
import { abilityActive, abilityReadyOn, userManager } from '../simulation/manager.ts';

export interface SkillStageView {
  readonly stage: number;
  readonly minLevel: number;
  readonly cost: number;
  readonly unlocked: boolean;
  /** Warum die Stufe jetzt nicht freigeschaltet werden kann, sonst null. */
  readonly locked: string | null;
  readonly ability: AbilityKey | null;
  /** Wirkung der Stufe: Hebel und Wert, für die Anzeige. */
  readonly effect: Readonly<Record<string, number>>;
}

export interface AbilityView {
  readonly key: AbilityKey;
  readonly cooldownDays: number;
  readonly windowDays: number;
  /** Datum, ab dem die Fähigkeit wieder bereit ist, sonst null. */
  readonly readyOn: string | null;
  readonly active: boolean;
}

export interface SkillView {
  readonly level: number;
  readonly xp: number;
  readonly xpIntoLevel: number;
  readonly xpForNext: number;
  readonly points: number;
  readonly reputation: number;
  readonly hasClub: boolean;
  readonly categories: readonly { readonly category: SkillCategory; readonly unlockedStage: number; readonly stages: readonly SkillStageView[] }[];
  readonly abilities: readonly AbilityView[];
  readonly recentXp: readonly { readonly date: string; readonly amount: number; readonly key: string }[];
}

/** Ansicht des Skilltrees. Zeigt nur Werte, die der Spieler kennen darf. */
export function skillView(sim: SimulationContext): SkillView {
  const manager = userManager(sim)!;
  const level = levelForXp(manager.totalXp);
  const stages = sim.skillStages;
  let spent = 0;
  for (let l = 1; l < level; l++) spent += xpForNextLevel(l);
  return {
    level, xp: manager.totalXp, xpIntoLevel: manager.totalXp - spent, xpForNext: xpForNextLevel(level), points: pointsAvailable(manager.totalXp, stages),
    reputation: manager.reputation, hasClub: sim.userClubId !== 0,
    categories: SKILL_CATEGORIES.map((category) => ({
      category, unlockedStage: stages[category],
      stages: SKILL_TREE[category].map((s) => ({
        stage: s.stage, minLevel: s.minLevel, cost: stageCost(s.stage), unlocked: stages[category] >= s.stage,
        locked: stages[category] >= s.stage ? null : whyLocked(manager.totalXp, stages, category, s.stage), ability: (s.ability as AbilityKey | undefined) ?? null, effect: s.effect,
      })),
    })),
    abilities: abilitiesOf(stages).map((key) => ({
      key, cooldownDays: ABILITIES[key].cooldownDays, windowDays: 'windowDays' in ABILITIES[key] ? (ABILITIES[key] as { windowDays: number }).windowDays : 0,
      readyOn: abilityReadyOn(sim, key), active: key === 'intensiveAnalysis' || key === 'transferPersuasion' ? abilityActive(sim, key) : false,
    })),
    recentXp: sim.store.world.manager_xp_entry.filter((e) => e.managerId === manager.managerId).slice(-8).reverse().map((e) => ({ date: e.gameDate, amount: e.amount, key: e.sourceKey })),
  };
}
