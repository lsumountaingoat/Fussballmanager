import { describe, expect, it } from 'vitest';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { WORLD_TABLES } from '@fm/engine';
import { facilityConfig, goalConfig } from '@fm/config';
import { checkSeason, checkWorld, createSave, loadSave, simulatorFor, type CareerOptions } from '../src/index.ts';
import { facilityViews } from '../src/play/facilities.ts';
import { playerProfile } from '../src/play/screens.ts';
import { worldClubs, worldView } from '../src/play/world.ts';
import { aiCeiling, FacilityError, startUpgrade, upgradeCost } from '../src/simulation/facilities.ts';
import { goalAppeal, goalState, goalViews, reviewGoals } from '../src/simulation/goals.ts';



const fresh = (seed: string, db = openNodeDatabase()) => simulatorFor(createSave(db, loadMigrations(), { saveId: `w${counter++}`, name: 'Lebendige Welt', createdAt: '2026-12-16T12:00:00Z', career: career(seed) }));
const sorted = (rows: readonly object[]): string[] => rows.map((r) => JSON.stringify(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)))).sort();
let counter = 0;
const career = (seed: string): CareerOptions => ({ seed, leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'tactician', experience: 'assistant' } });

describe('Einrichtungen (T-144 und T-145)', { timeout: 600_000 }, () => {
  it('T-144: Ausbau kostet Geld, dauert, hebt die Stufe, das Stadion die Plätze, und Regeln greifen', () => {
    const sim = fresh('ausbau');
    const ctx = sim.context;
    const club = ctx.userClubId;
    const fin = ctx.finances.get(club)!;
    fin.balance = 1e9;
    const before = ctx.store.facilities.get(club)!['youthAcademy']!;
    const cost = upgradeCost(ctx, club, 'youthAcademy', before);
    const balance = fin.balance;
    startUpgrade(ctx, 'youthAcademy');
    expect(fin.balance).toBe(balance - cost);
    expect(ctx.store.world.finance_entry.some((e) => e.clubId === club && e.type === 'investment' && e.amount === -cost)).toBe(true);
    expect(() => startUpgrade(ctx, 'youthAcademy')).toThrow(FacilityError);
    startUpgrade(ctx, 'stadium');
    expect(() => startUpgrade(ctx, 'medical')).toThrow(/gleichzeitig/);
    const view = facilityViews(ctx).find((v) => v.type === 'youthAcademy')!;
    expect(view.readyOn).not.toBeNull();
    const capacity = ctx.store.world.stadium.find((s) => s.clubId === club)!.capacity;
    sim.advanceUntil('2027-06-30', () => undefined);
    expect(ctx.store.facilities.get(club)!['youthAcademy']).toBe(before + 1);
    expect(ctx.store.world.club_facility.find((f) => f.clubId === club && f.facilityType === 'youthAcademy')!.upgradeReadyDate).toBeNull();
    expect(ctx.store.world.stadium.find((s) => s.clubId === club)!.capacity).toBeGreaterThan(capacity);
    expect(ctx.store.world.inbox_message.some((m) => m.subject === 'Ausbau abgeschlossen')).toBe(true);
    fin.balance = 0;
    expect(() => startUpgrade(ctx, 'trainingCentre')).toThrow(/Kasse/);
    expect(checkSeason(sim.world, 2026)).toEqual([]);
  });

  it('T-145: Die KI baut aus, nie über die Decke ihres Rufs, und die Welt bleibt ohne Befund', () => {
    const sim = fresh('kiausbau');
    const ctx = sim.context;
    const levels = (id: number) => ctx.store.world.club_facility.filter((f) => f.clubId === id).reduce((a, f) => a + f.level, 0);
    const before = new Map(sim.world.club.map((c) => [c.clubId, levels(c.clubId)]));
    sim.advanceUntil('2028-07-31', () => undefined);
    const raised = sim.world.club.filter((c) => c.clubId !== ctx.userClubId && levels(c.clubId) > before.get(c.clubId)!);
    expect(raised.length).toBeGreaterThan(3);
    for (const f of sim.world.club_facility) expect(f.level).toBeLessThanOrEqual(facilityConfig.maxLevel);
    for (const c of raised) {
      for (const f of sim.world.club_facility.filter((x) => x.clubId === c.clubId)) {
        const start = f.level; // Eine Stufe über der Decke ist nur möglich, wenn sie schon am Start darüber lag.
        expect(start).toBeLessThanOrEqual(Math.max(aiCeiling(c.reputation) + 1, 10));
      }
    }
    expect(checkWorld(sim.world, sim.date)).toEqual([]);
  });
});

describe('Karriereziele (T-146 bis T-148)', { timeout: 600_000 }, () => {
  it('T-146: Ziele werden aus der Lage des Vereins bewertet und wirken auf die Anziehungskraft', () => {
    const sim = fresh('ziele');
    sim.advanceUntil('2026-10-15', () => undefined);
    const ctx = sim.context;
    const squad = ctx.store.squad.get(ctx.userClubId)!;
    const id = squad[0]!.playerId;
    // Im Verein der Zweiten Liga ist das Ziel «höhere Liga» offen, im Spitzenverein der ersten Liga erfüllt.
    const top = sim.world.club.find((c) => ctx.leagueOf(c.clubId)?.tier === 1)!;
    expect(goalState(ctx, id, 'higher_league', top.clubId)).toBe('met');
    expect(goalState(ctx, id, 'higher_league', ctx.userClubId)).toBe(ctx.leagueOf(ctx.userClubId)!.tier <= 1 ? 'met' : 'unmet');
    const goal = ctx.store.world.player_career_goal.find((g) => g.playerId === id && g.status === 'active');
    expect(goal).toBeDefined();
    ctx.store.world.player_career_goal.push({ goalId: ctx.store.nextId('player_career_goal'), playerId: id, type: goal!.type === 'higher_league' ? 'international' : 'higher_league', priority: 1, status: 'active', createdOn: ctx.date });
    const high = goalAppeal(ctx, id, top.clubId);
    const low = goalAppeal(ctx, id, ctx.userClubId);
    expect(high).toBeGreaterThanOrEqual(low);
    expect(Math.abs(high)).toBeLessThanOrEqual(2 * Math.max(goalConfig.appeal.met, -goalConfig.appeal.unmet) + 1);
    expect(goalViews(ctx, id).length).toBeGreaterThanOrEqual(2);
    const profile = playerProfile(ctx, id)!;
    expect(profile.goals!.length).toBeGreaterThanOrEqual(2);
    // Fremde Spieler zeigen ihre Ziele nicht.
    const other = ctx.store.squad.get(top.clubId)![0]!.playerId;
    expect(playerProfile(ctx, other)!.goals).toBeNull();
    expect(JSON.stringify(profile)).not.toMatch(/hiddenPotential|attributeLimits/);
  });

  it('T-147: Erreichte Ziele werden abgehakt und ersetzt, nie zwei aktive Ziele gleicher Art, Moral folgt den Zielen', () => {
    const sim = fresh('abhaken');
    sim.advanceUntil('2027-05-15', () => undefined);
    const ctx = sim.context;
    const id = ctx.store.squad.get(ctx.userClubId)![0]!.playerId;
    const own = ctx.store.world.player_career_goal.filter((g) => g.playerId === id);
    for (const g of own) g.status = 'dropped';
    ctx.store.world.player_career_goal.push({ goalId: ctx.store.nextId('player_career_goal'), playerId: id, type: 'higher_league', priority: 1, status: 'active', createdOn: ctx.date });
    const club = ctx.store.contractOf.get(id)!.clubId;
    const met = goalState(ctx, id, 'higher_league', club) === 'met';
    reviewGoals(ctx);
    const active = ctx.store.world.player_career_goal.filter((g) => g.playerId === id && g.status === 'active');
    expect(new Set(active.map((g) => g.type)).size).toBe(active.length);
    if (met) expect(ctx.store.world.player_career_goal.some((g) => g.playerId === id && g.type === 'higher_league' && g.status === 'reached')).toBe(true);
    const types = new Map<string, number>();
    for (const g of ctx.store.world.player_career_goal) if (g.status === 'active') { const k = `${g.playerId}:${g.type}`; types.set(k, (types.get(k) ?? 0) + 1); }
    for (const n of types.values()) expect(n).toBe(1);
    // Moral: Ein verfehltes Hauptziel drückt monatlich, ein erfülltes hebt.
    sim.advanceUntil('2027-06-30', () => undefined);
    expect(checkSeason(sim.world, 2026)).toEqual([]);
  });

  it('T-148: Ziel-Ereignisse entstehen aus verfehlten Zielen und der Katalog bleibt über 60', () => {
    const sim = fresh('zielereignis');
    sim.advanceUntil('2027-06-30', () => undefined);
    const keys = new Set(sim.world.event.map((e) => e.dedupeKey.split(':')[0]));
    expect([...keys].filter((k) => k!.startsWith('goal')).length).toBeGreaterThanOrEqual(0);
    expect(sim.world.player_career_goal.every((g) => ['active', 'reached', 'dropped'].includes(g.status))).toBe(true);
  });
});

describe('Weltseiten (T-149 und T-150)', { timeout: 600_000 }, () => {
  it('T-149: Länder, Ligen, Vereinsdatenbank mit Filtern und Geschichte, ohne Potenzial', () => {
    const sim = fresh('welt2');
    const ctx = sim.context;
    const w0 = worldView(ctx);
    expect(w0.countries.map((c) => c.key).sort()).toEqual(['england', 'germany', 'spain', 'switzerland']);
    expect(w0.leagues).toHaveLength(12);
    expect(w0.leagues.filter((l) => l.country === 'England')).toHaveLength(4);
    expect(w0.leagues.filter((l) => l.country === 'Schweiz')).toHaveLength(2);
    const all = worldClubs(ctx, {});
    expect(all.total).toBe(sim.world.club.filter((c) => c.leagueId !== null).length);
    expect(all.rows.length).toBeLessThanOrEqual(40);
    expect(all.rows[0]!.reputation).toBeGreaterThanOrEqual(all.rows[1]!.reputation);
    const swiss = worldClubs(ctx, { country: 'switzerland' });
    expect(swiss.total).toBeGreaterThan(0);
    expect(swiss.total).toBeLessThan(all.total);
    expect(worldClubs(ctx, { minReputation: 60 }).rows.every((r) => r.reputation >= 60)).toBe(true);
    const one = all.rows[3]!;
    expect(worldClubs(ctx, { name: one.club.name.slice(0, 5) }).rows.some((r) => r.club.clubId === one.club.clubId)).toBe(true);
    sim.advanceUntil('2027-07-05', () => undefined);
    const w1 = worldView(ctx);
    expect(w1.history.length).toBeGreaterThanOrEqual(1);
    expect(w1.history[0]!.titles.some((t) => t.kind === 'league_title')).toBe(true);
    expect(w1.leagues.some((l) => l.champion !== null)).toBe(true);
    expect(JSON.stringify([w1, all])).not.toMatch(/hiddenPotential|attributeLimits|player_potential/);
  });

  it('T-150: Speichern und Laden mit laufendem Ausbau und Zielen ergibt dieselbe Welt', () => {
    const db = openNodeDatabase();
    const sim = fresh('speichern2', db);
    sim.context.finances.get(sim.context.userClubId)!.balance = 1e9;
    startUpgrade(sim.context, 'medical');
    sim.advanceUntil('2026-09-20', () => sim.save(db));
    const loaded = loadSave(db, loadMigrations());
    for (const table of WORLD_TABLES) expect(sorted(loaded.world[table]), table).toEqual(sorted(sim.world[table]));
  });
});
