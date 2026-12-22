import { describe, expect, it } from 'vitest';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { WORLD_TABLES, xpForNextLevel } from '@fm/engine';
import { checkWorld, createSave, loadSave, simulatorFor, type CareerOptions } from '../src/index.ts';
import { clubAnswer } from '@fm/engine';
import { awardXp, ManagerError, unlockSkill, useAbility, abilityReadyOn, userManager } from '../src/simulation/manager.ts';
import { skillView } from '../src/play/skills.ts';

let counter = 0;
const fresh = (seed: string) => {
  const career: CareerOptions = { seed, leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'tactician', experience: 'assistant' } };
  return simulatorFor(createSave(openNodeDatabase(), loadMigrations(), { saveId: `s${counter++}`, name: 'Karriere', createdAt: '2026-12-16T12:00:00Z', career }));
};
const sorted = (rows: readonly object[]): string[] => rows.map((r) => JSON.stringify(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)))).sort();

describe('Karriere: XP, Skills, Fähigkeiten (T-96 bis T-100)', { timeout: 300_000 }, () => {
  it('T-96: XP werden pro Ereignis nur einmal vergeben und erhöhen das Level', () => {
    const ctx = fresh('xp').context;
    const m = userManager(ctx)!;
    const before = m.totalXp;
    expect(awardXp(ctx, 'test:a', 40)).toBe(true);
    expect(awardXp(ctx, 'test:a', 40)).toBe(false);
    expect(m.totalXp).toBe(before + 40);
    expect(skillView(ctx).level).toBeGreaterThanOrEqual(1);
    awardXp(ctx, 'test:b', xpForNextLevel(1) + xpForNextLevel(2));
    expect(skillView(ctx).points).toBeGreaterThan(0);
  });

  it('T-97: Freischalten braucht Punkte, wirkt sofort und lässt sich nicht doppelt kaufen', () => {
    const ctx = fresh('skill').context;
    awardXp(ctx, 'test:xp', 500);
    const before = skillView(ctx).points;
    expect(ctx.effects.feeDiscount).toBe(0);
    unlockSkill(ctx, 'transfers', 1);
    expect(ctx.effects.feeDiscount).toBeGreaterThan(0);
    expect(skillView(ctx).points).toBeLessThan(before);
    expect(() => unlockSkill(ctx, 'transfers', 1)).toThrow('schon freigeschaltet');
    expect(() => unlockSkill(ctx, 'transfers', 3)).toThrow('vorherige');
    // Ohne Punkte geht nichts mehr.
    for (const c of ['tactics', 'scouting', 'leadership', 'training', 'economy', 'media'] as const) { try { unlockSkill(ctx, c, 1); } catch { /* keine Punkte mehr */ } }
    const poor = skillView(ctx);
    expect(poor.points).toBeGreaterThanOrEqual(0);
    expect(() => { for (let i = 0; i < 40; i++) for (const c of ['tactics', 'scouting', 'leadership'] as const) unlockSkill(ctx, c, ctx.skillStages[c] + 1); }).toThrow(ManagerError);
  });

  it('T-98: Verhandlungs-Skills wirken: Rabatt, Toleranz bei Gegenangeboten, Lohnabschlag', () => {
    const ctx = fresh('rabatt').context;
    expect(ctx.effects.feeDiscount).toBe(0);
    awardXp(ctx, 'test:xp', 5000);
    for (const stage of [1, 2, 3]) unlockSkill(ctx, 'transfers', stage);
    expect(ctx.effects.feeDiscount).toBeGreaterThan(0);
    expect(ctx.effects.wageDiscount).toBeGreaterThan(0);
    const minimum = 1_000_000;
    const lowOffer = Math.round(minimum * 0.72);
    expect(clubAnswer(lowOffer, minimum, 0, 0).kind).not.toBe('counter');
    expect(clubAnswer(lowOffer, minimum, 0, ctx.effects.counterTolerance + 0.1).kind).toBe('counter');
  });

  it('T-99: Aktive Fähigkeit nur mit Stufe, danach Abklingzeit', () => {
    const sim = fresh('faehigkeit');
    const ctx = sim.context;
    expect(() => useAbility(ctx, 'motivationSpeech')).toThrow('noch nicht freigeschaltet');
    awardXp(ctx, 'test:xp', 5000);
    unlockSkill(ctx, 'leadership', 1);
    unlockSkill(ctx, 'leadership', 2);
    const squad = ctx.store.squad.get(ctx.userClubId)!;
    for (const c of squad) { const s = ctx.store.state.get(c.playerId)!; s.morale = 40; }
    useAbility(ctx, 'motivationSpeech');
    expect(squad.every((c) => ctx.store.state.get(c.playerId)!.morale >= 40)).toBe(true);
    expect(squad.some((c) => ctx.store.state.get(c.playerId)!.morale > 40)).toBe(true);
    expect(abilityReadyOn(ctx, 'motivationSpeech')).not.toBeNull();
    expect(() => useAbility(ctx, 'motivationSpeech')).toThrow('wieder bereit');
  });

  it('T-100: Eine Saison bringt XP und eine Reputationsänderung, Speichern und Laden ändert nichts', () => {
    const career: CareerOptions = { seed: 'saison', leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'tactician', experience: 'assistant' } };
    const db = openNodeDatabase();
    const sim = simulatorFor(createSave(db, loadMigrations(), { saveId: 's', name: 'Karriere', createdAt: '2026-12-16T12:00:00Z', career }));
    const ctx = sim.context;
    awardXp(ctx, 'test:xp', 300);
    unlockSkill(ctx, 'tactics', 1);
    const start = userManager(ctx)!;
    const xp0 = start.totalXp;
    sim.advanceUntil('2027-07-02', () => sim.save(db));
    const m = userManager(ctx)!;
    expect(m.totalXp).toBeGreaterThan(xp0 + 50);
    expect(m.reputation).toBeGreaterThanOrEqual(1);
    expect(m.reputation).toBeLessThanOrEqual(100);
    const loaded = loadSave(db, loadMigrations());
    for (const table of WORLD_TABLES) expect(sorted(loaded.world[table]), table).toEqual(sorted(sim.world[table]));
    expect(simulatorFor(loaded).context.skillStages.tactics).toBe(1);
    expect(checkWorld(sim.world, '2027-07-02')).toEqual([]);
  });
});
