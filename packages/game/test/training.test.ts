import { describe, expect, it } from 'vitest';
import { trainingConfig } from '@fm/config';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { WORLD_TABLES } from '@fm/engine';
import { checkWorld, createSave, loadSave, setCaptain, simulatorFor, type CareerOptions } from '../src/index.ts';
import { chemistryView, trainingView } from '../src/play/training.ts';
import { financeOf } from '../src/simulation/finance.ts';
import { dilution, planEffects, planOf, runMeasure, scheduleCamp, setIndividualFocus, setSession, TrainingError, whyNoCamp, whyNoMeasure } from '../src/simulation/training.ts';
import { userManager } from '../src/simulation/manager.ts';

let counter = 0;
const career = (seed: string): CareerOptions => ({ seed, leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'tactician', experience: 'assistant' } });
const fresh = (seed: string, db = openNodeDatabase()) => simulatorFor(createSave(db, loadMigrations(), { saveId: `t${counter++}`, name: 'Training', createdAt: '2026-12-16T12:00:00Z', career: career(seed) }));
const sorted = (rows: readonly object[]): string[] => rows.map((r) => JSON.stringify(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)))).sort();
const ALL = (focus: string, intensity = 'normal') => [1, 2, 3, 4, 5].map((d) => ({ weekday: d, focus, intensity }));

describe('Training und Teamchemie (T-101 bis T-108)', { timeout: 400_000 }, () => {
  it('T-101: Der Standardplan ist neutral, Spezialisierung fördert einen Bereich und kostet andere, Intensität wirkt auf Qualität und Risiko', () => {
    const base = planEffects(trainingConfig.defaultPlan);
    expect([...base.boosts.values()].every((v) => v === 0)).toBe(true);
    expect(base.qualityFactor).toBe(1);
    expect(base.injuryFactor).toBe(1);
    const finishing = planEffects(ALL('finishing') as never);
    expect(finishing.boosts.get('shooting')!).toBeGreaterThan(0);
    expect(finishing.boosts.get('passing')!).toBeLessThan(0);
    const high = planEffects(ALL('stamina', 'high') as never);
    const low = planEffects(ALL('stamina', 'low') as never);
    expect(high.qualityFactor).toBeGreaterThan(1);
    expect(high.injuryFactor).toBeGreaterThan(1);
    expect(low.qualityFactor).toBeLessThan(1);
    expect(low.injuryFactor).toBeLessThan(1);
  });

  it('T-102: Wochenplan und Einzeltraining prüfen ihre Eingaben, viele Einzelfoki verwässern', () => {
    const ctx = fresh('einzel').context;
    expect(() => setSession(ctx, 6, 'stamina', 'normal')).toThrow(TrainingError);
    expect(() => setSession(ctx, 1, 'nix', 'normal')).toThrow('Schwerpunkt');
    expect(() => setSession(ctx, 1, 'stamina', 'extrem')).toThrow('Intensität');
    expect(setSession(ctx, 1, 'finishing', 'high')[0]).toMatchObject({ focus: 'finishing', intensity: 'high' });
    expect(planOf(ctx)).toHaveLength(5);
    const squad = ctx.store.squad.get(ctx.userClubId)!;
    expect(() => setIndividualFocus(ctx, squad[0]!.playerId, 'recovery')).toThrow('Attributen');
    expect(() => setIndividualFocus(ctx, 999999, 'stamina')).toThrow('Kader');
    for (let i = 0; i < trainingConfig.individual.maxPlayers; i++) setIndividualFocus(ctx, squad[i]!.playerId, 'finishing');
    expect(() => setIndividualFocus(ctx, squad[trainingConfig.individual.maxPlayers]!.playerId, 'finishing')).toThrow('Mehr als');
    const view = trainingView(ctx);
    expect(view.individual.diluted).toBe(true);
    expect(view.individual.strength).toBeLessThan(100);
    expect(dilution(1)).toBe(1);
    expect(dilution(8)).toBeLessThan(dilution(4));
    setIndividualFocus(ctx, squad[0]!.playerId, null);
    expect(trainingView(ctx).individual.count).toBe(trainingConfig.individual.maxPlayers - 1);
  });

  it('T-103: Ein Plan mit Schwerpunkt Abschluss steigert den Abschluss des Kaders stärker als der Standardplan', () => {
    const run = (focused: boolean): number => {
      const sim = fresh('plan');
      if (focused) for (const d of [1, 2, 3, 4, 5]) setSession(sim.context, d, 'finishing', 'normal');
      sim.advanceUntil('2026-12-01');
      const ctx = sim.context;
      return ctx.store.squad.get(ctx.userClubId)!.reduce((sum, c) => sum + ctx.store.attributes.get(c.playerId)!.shooting, 0);
    };
    expect(run(true)).toBeGreaterThan(run(false));
  });

  it('T-104: Trainingslager: Regeln, Kosten, Wirkung auf Chemie und Fitness, keine Garantie', () => {
    const sim = fresh('lager');
    const ctx = sim.context;
    expect(whyNoCamp(ctx, '2026-06-01', 'normal')).toContain('Zukunft');
    expect(whyNoCamp(ctx, '2026-07-05', 'wild')).toContain('Intensität');
    const balance = financeOf(ctx, ctx.userClubId).balance;
    const camp = scheduleCamp(ctx, '2026-07-05', 'normal');
    expect(camp.cost).toBeGreaterThan(0);
    expect(whyNoCamp(ctx, '2026-07-08', 'normal')).toContain('schon');
    const chemistryBefore = ctx.store.world.club_tactic.find((t) => t.clubId === ctx.userClubId)!.chemistry;
    const xp = userManager(ctx)!.totalXp;
    sim.advanceUntil('2026-07-13');
    const done = ctx.store.world.team_activity.find((a) => a.activityId === camp.activityId)!;
    expect(done.status).toBe('completed');
    expect(financeOf(ctx, ctx.userClubId).balance).toBeLessThan(balance);
    expect(ctx.store.world.finance_entry.some((e) => e.clubId === ctx.userClubId && e.type === 'trainingCamp' && e.amount === -camp.cost)).toBe(true);
    const effects = JSON.parse(done.effects!) as { chemistry: number };
    expect(effects.chemistry).toBeGreaterThanOrEqual(0);
    expect(ctx.store.world.club_tactic.find((t) => t.clubId === ctx.userClubId)!.chemistry).toBeGreaterThanOrEqual(Math.min(chemistryBefore, 100) - 1);
    expect(userManager(ctx)!.totalXp).toBeGreaterThan(xp);
    expect(checkWorld(sim.world, ctx.date)).toEqual([]);
  });

  it('T-105: Teammassnahmen kosten Geld, haben Abklingzeit und wirken als Spanne', () => {
    const sim = fresh('massnahmen');
    const ctx = sim.context;
    const balance = financeOf(ctx, ctx.userClubId).balance;
    const result = runMeasure(ctx, 'teamEvent');
    expect(result.chemistry).toBeGreaterThanOrEqual(0);
    expect(result.chemistry).toBeLessThanOrEqual(trainingConfig.measures.teamEvent.chemistry[1] * 1.5);
    expect(financeOf(ctx, ctx.userClubId).balance).toBe(balance - trainingConfig.measures.teamEvent.cost);
    expect(whyNoMeasure(ctx, 'teamEvent')).toContain('Wieder möglich');
    expect(() => runMeasure(ctx, 'teamEvent')).toThrow(TrainingError);
    runMeasure(ctx, 'jointTraining');
    // Konfliktgespräch: nur mit Konflikt. Wir erzeugen einen.
    const [a, b] = ctx.store.squad.get(ctx.userClubId)!.slice(0, 2).map((c) => c.playerId) as [number, number];
    if (whyNoMeasure(ctx, 'conflictTalk')) ctx.store.insert('player_relationship', { playerAId: a, playerBId: b, value: -50 });
    ctx.refreshRelationships();
    const own = new Set(ctx.store.squad.get(ctx.userClubId)!.map((c) => c.playerId));
    const worst = ctx.store.world.player_relationship.filter((r) => r.value < 0 && own.has(r.playerAId) && own.has(r.playerBId)).sort((x, y) => x.value - y.value)[0]!;
    const before = worst.value;
    runMeasure(ctx, 'conflictTalk');
    expect(worst.value).not.toBe(before);
    expect(chemistryView(ctx).recent.length).toBeGreaterThanOrEqual(3);
  });

  it('T-106: Ein Kapitänswechsel wirkt auf die Teamchemie und wird festgehalten', () => {
    const ctx = fresh('kapitaen').context;
    const club = ctx.store.club.get(ctx.userClubId)!;
    const squad = ctx.store.squad.get(ctx.userClubId)!;
    const best = [...squad].sort((x, y) => ctx.store.attributes.get(y.playerId)!.leadership - ctx.store.attributes.get(x.playerId)!.leadership);
    setCaptain(ctx, best.at(-1)!.playerId);
    const log = ctx.store.world.team_activity.filter((a) => a.type === 'captain_change');
    expect(log).toHaveLength(1);
    const same = ctx.store.world.team_activity.length;
    setCaptain(ctx, best.at(-1)!.playerId);
    expect(ctx.store.world.team_activity.length).toBe(same);
    expect(club.captainId).toBe(best.at(-1)!.playerId);
    const effect = (JSON.parse(log[0]!.effects!) as { to: number }).to;
    expect(effect).toBe(best.at(-1)!.playerId);
  });

  it('T-107: Die Chemie-Ansicht zeigt alle Bestandteile mit Gewichten und einen Einfluss zwischen -5 und +4 Prozent', () => {
    const ctx = fresh('ansicht').context;
    const v = chemistryView(ctx);
    expect(v.parts.map((p) => p.key).sort()).toEqual(['familiarity', 'hierarchy', 'integration', 'morale', 'relationships']);
    expect(v.parts.reduce((s, p) => s + p.weight, 0)).toBe(100);
    expect(v.modifierPercent).toBeGreaterThanOrEqual(-5);
    expect(v.modifierPercent).toBeLessThanOrEqual(4);
    expect(v.leaders.length).toBeGreaterThan(0);
    expect(v.measures).toHaveLength(4);
  });

  it('T-108: Speichern und Laden mit Plan, Einzeltraining und Lager ergibt dieselbe Welt', () => {
    const db = openNodeDatabase();
    const sim = fresh('speichern', db);
    const ctx = sim.context;
    setSession(ctx, 2, 'speed', 'high');
    setIndividualFocus(ctx, ctx.store.squad.get(ctx.userClubId)![0]!.playerId, 'stamina');
    scheduleCamp(ctx, '2026-07-05', 'high');
    runMeasure(ctx, 'jointTraining');
    sim.advanceUntil('2026-07-20', () => sim.save(db));
    const loaded = loadSave(db, loadMigrations());
    for (const table of WORLD_TABLES) expect(sorted(loaded.world[table]), table).toEqual(sorted(sim.world[table]));
    expect(planOf(simulatorFor(loaded).context)[1]).toMatchObject({ focus: 'speed', intensity: 'high' });
    expect(checkWorld(sim.world, '2026-07-20')).toEqual([]);
  });
});
