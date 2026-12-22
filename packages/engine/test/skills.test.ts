import { describe, expect, it } from 'vitest';
import { managerConfig, SKILL_CATEGORIES, SKILL_TREE } from '@fm/config';
import { abilitiesOf, effectsFor, levelForXp, NO_EFFECTS, NO_SKILLS, pointsAvailable, pointsSpent, whyLocked, xpForNextLevel, type SkillStages } from '../src/index.ts';

const xpFor = (level: number): number => { let xp = 0; for (let l = 1; l < level; l++) xp += xpForNextLevel(l); return xp; };
const stages = (o: Partial<SkillStages>): SkillStages => ({ ...NO_SKILLS, ...o });

describe('Skilltree (T-96 bis T-99)', () => {
  it('T-96: Level wächst mit XP, jede Stufe braucht mehr XP, Skillpunkte folgen dem Level', () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(xpFor(4))).toBe(4);
    expect(levelForXp(xpFor(4) - 1)).toBe(3);
    for (let l = 1; l < 20; l++) expect(xpForNextLevel(l + 1)).toBeGreaterThan(xpForNextLevel(l));
    expect(pointsAvailable(xpFor(5), NO_SKILLS)).toBe((5 - 1) * managerConfig.skillPointsPerLevel);
  });

  it('T-97: Stufen nur der Reihe nach, mit Mindestlevel und genug Punkten', () => {
    expect(whyLocked(xpFor(10), NO_SKILLS, 'tactics', 2)).toContain('vorherige');
    expect(whyLocked(0, NO_SKILLS, 'tactics', 1)).toContain('Skillpunkte');
    expect(whyLocked(xpFor(2), NO_SKILLS, 'tactics', 1)).toBeNull();
    const one = stages({ tactics: 1 });
    expect(whyLocked(xpFor(2), one, 'tactics', 1)).toContain('schon freigeschaltet');
    // Genug Punkte, aber Level zu tief für Stufe 4.
    const three = stages({ tactics: 3 });
    const need = SKILL_TREE.tactics[3]!.minLevel;
    expect(whyLocked(xpFor(need - 1), three, 'tactics', 4)).not.toBeNull();
    expect(whyLocked(xpFor(40), three, 'tactics', 4)).toBeNull();
    expect(pointsSpent(three)).toBeGreaterThan(pointsSpent(one));
  });

  it('T-98: Wirkungen summieren sich je Stufe, ohne Stufen gibt es keine Wirkung, alle 35 Stufen haben eine', () => {
    expect(Object.values(effectsFor(NO_SKILLS)).every((v) => v === 0)).toBe(true);
    expect(effectsFor(NO_SKILLS)).toEqual(NO_EFFECTS);
    let count = 0;
    for (const c of SKILL_CATEGORIES) for (const s of SKILL_TREE[c]) { count++; expect(Object.keys(s.effect).length, `${c} ${s.stage}`).toBeGreaterThan(0); }
    expect(count).toBe(35);
    const full = effectsFor(stages(Object.fromEntries(SKILL_CATEGORIES.map((c) => [c, 5])) as Partial<SkillStages>));
    expect(Object.values(full).every((v) => v > 0)).toBe(true);
    expect(effectsFor(stages({ tactics: 2 })).chemistryBoost).toBeGreaterThan(0);
    expect(effectsFor(stages({ tactics: 1 })).chemistryBoost).toBe(0);
  });

  it('T-99: Genau vier aktive Fähigkeiten, jede an einer Stufe', () => {
    expect(abilitiesOf(NO_SKILLS)).toEqual([]);
    expect(abilitiesOf(stages(Object.fromEntries(SKILL_CATEGORIES.map((c) => [c, 5])) as Partial<SkillStages>)).sort()).toEqual(['conflictTalk', 'intensiveAnalysis', 'motivationSpeech', 'transferPersuasion']);
  });
});
