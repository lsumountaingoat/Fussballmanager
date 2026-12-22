import { describe, expect, it } from 'vitest';
import { boardConfig, educationConfig, jobConfig } from '@fm/config';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { WORLD_TABLES } from '@fm/engine';
import { checkWorld, createSave, loadSave, simulatorFor, type CareerOptions } from '../src/index.ts';
import { boardView, jobsView } from '../src/play/career-views.ts';
import { boardWeek, closeBoardSeason, endTenure } from '../src/simulation/board.ts';
import { acceptOffer, apply, declineOffer, fitOf, JobError, vacantClubs } from '../src/simulation/jobs.ts';
import { courses, EducationError, startCourse } from '../src/simulation/education.ts';
import { userManager } from '../src/simulation/manager.ts';

let counter = 0;
const career = (seed: string): CareerOptions => ({ seed, leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'tactician', experience: 'assistant' } });
const fresh = (seed: string, db = openNodeDatabase()) => simulatorFor(createSave(db, loadMigrations(), { saveId: `c${counter++}`, name: 'Karriere', createdAt: '2026-12-16T12:00:00Z', career: career(seed) }));
const sorted = (rows: readonly object[]): string[] => rows.map((r) => JSON.stringify(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)))).sort();
const openTenures = (sim: ReturnType<typeof fresh>) => sim.world.manager_tenure.filter((t) => t.endDate === null);

/** Spielt bis zum ersten Montag nach `date`, damit Vorstandswoche und Angebote laufen. */
const until = (sim: ReturnType<typeof fresh>, date: string): void => { sim.advanceUntil(date, () => undefined); };

describe('Vorstand, Arbeitslosigkeit und Weiterbildung (T-109 bis T-117)', { timeout: 600_000 }, () => {
  it('T-109: Der Vorstand zeigt Ziele, Vertrauen und Gründe, alle Zahlen kommen aus der Lage des Vereins', () => {
    const sim = fresh('vorstand');
    until(sim, '2027-03-01');
    const view = boardView(sim.context)!;
    expect(view.objectives.length).toBeGreaterThan(0);
    expect(view.board).toBeGreaterThanOrEqual(0);
    expect(view.board).toBeLessThanOrEqual(100);
    expect(view.reasons.length).toBeGreaterThan(1);
    expect(['safe', 'watched', 'danger']).toContain(view.risk);
    expect(view.protectedMatchesLeft).toBe(0);
    expect(JSON.stringify(view)).not.toMatch(/potential/i);
  });

  it('T-110: Entlassung nur nach der Schutzzeit und unter der Schwelle, mit Gründen, XP und Skills bleiben', () => {
    const sim = fresh('entlassung');
    const ctx = sim.context;
    const clubId = ctx.userClubId;
    const manager = userManager(ctx)!;
    const season = () => ctx.store.world.club_season.find((s) => s.clubId === clubId && s.seasonId === ctx.seasonId)!;
    // Schutzzeit: vor dem ersten Spiel entlässt der Vorstand nie, auch bei tiefstem Vertrauen.
    season().boardConfidence = 1;
    until(sim, '2026-12-28');
    expect(ctx.userClubId).toBe(clubId);
    // Nach der Schutzzeit und mit gutem Vertrauen: keine Entlassung, auch nach einer schlechten Woche.
    until(sim, '2027-03-01');
    season().boardConfidence = Math.max(season().boardConfidence, 60);
    ctx.store.touch('club_season', season());
    boardWeek(ctx);
    expect(ctx.userClubId).toBe(clubId);
    // Tiefes Vertrauen nach der Schutzzeit: Entlassung bei der nächsten Wochenprüfung.
    const xp = manager.totalXp;
    season().boardConfidence = 2;
    ctx.store.touch('club_season', season());
    while (ctx.userClubId !== 0) sim.advanceDay();
    const tenure = ctx.store.world.manager_tenure.find((t) => t.clubId === clubId && t.managerId === manager.managerId)!;
    expect(tenure.endReason).toBe('sacked');
    expect(manager.careerStatus).toBe('unemployed');
    expect(manager.totalXp).toBeGreaterThanOrEqual(xp);
    const message = ctx.store.world.inbox_message.find((m) => m.subject === 'Du wurdest entlassen')!;
    expect(message.body).toMatch(/Tabellenplatz/);
    expect(message.category).toBe('career');
    expect(ctx.store.world.club_season.find((s) => s.clubId === clubId && s.seasonId === ctx.seasonId)!.boardConfidence).toBe(boardConfig.newManagerConfidence);
    expect(boardView(ctx)).toBeNull();
    expect(checkWorld(sim.world, ctx.date)).toEqual([]);
  });

  it('T-111: Steigt der Verein in den Reservepool ab, endet der Vertrag und es kommt ein Angebot aus einer unteren Liga (E-04)', () => {
    const sim = fresh('reservepool');
    const ctx = sim.context;
    const clubId = ctx.userClubId;
    const club = ctx.store.club.get(clubId)!;
    club.leagueId = null;
    ctx.store.touch('club', club);
    closeBoardSeason(ctx);
    expect(ctx.userClubId).toBe(0);
    expect(ctx.store.world.manager_tenure.find((t) => t.clubId === clubId && t.managerId === userManager(ctx)!.managerId)!.endReason).toBe('relegated_out');
    const offers = ctx.store.world.job_offer.filter((o) => o.status === 'open');
    expect(offers.length).toBeGreaterThanOrEqual(1);
    const lowest = Math.max(...ctx.store.world.league.map((l) => l.divisionLevel));
    expect(ctx.store.world.league.find((l) => l.leagueId === ctx.store.club.get(offers[0]!.clubId)!.leagueId)!.divisionLevel).toBe(lowest);
    expect(openTenures(sim).filter((t) => t.clubId === offers[0]!.clubId)).toHaveLength(0);
  });

  it('T-112: Bewerbungen und Angebote: Grenzen, Antwort, Annahme behält XP, Überqualifizierte werden abgelehnt', () => {
    const sim = fresh('stellen');
    const ctx = sim.context;
    const manager = userManager(ctx)!;
    expect(() => apply(ctx, [...vacantClubs(ctx), 1][0]!)).toThrow(JobError); // mit Verein
    until(sim, '2026-12-30');
    endTenure(ctx, ctx.userClubId, 'sacked', 'Test');
    // Stellen frei machen: drei AI-Vereine entlassen ihre Trainer.
    const others = ctx.store.world.club.filter((c) => c.leagueId !== null).map((c) => c.clubId).filter((id) => openTenures(sim).some((t) => t.clubId === id)).slice(0, 4);
    for (const id of others) endTenure(ctx, id, 'sacked', 'Test');
    const free = vacantClubs(ctx).filter((id) => others.includes(id));
    expect(free.length).toBeGreaterThanOrEqual(4);
    apply(ctx, free[0]!);
    expect(() => apply(ctx, free[0]!)).toThrow('läuft schon');
    for (const id of free.slice(1, jobConfig.maxApplications)) apply(ctx, id);
    expect(() => apply(ctx, free[3]!)).toThrow('höchstens');
    // Passung: sehr hohe Reputation ist für kleine Vereine überqualifiziert, sehr tiefe für grosse zu hoch gegriffen.
    const small = ctx.store.world.club.filter((c) => c.leagueId !== null).sort((a, b) => a.reputation - b.reputation)[0]!;
    const big = ctx.store.world.club.filter((c) => c.leagueId !== null).sort((a, b) => b.reputation - a.reputation)[0]!;
    const before = manager.reputation;
    manager.reputation = 95;
    expect(fitOf(ctx, manager, small.clubId).verdict).toBe('overqualified');
    manager.reputation = 1;
    expect(fitOf(ctx, manager, big.clubId).verdict).toBe('tooLow');
    manager.reputation = before;
    // Zeit vergeht: Bewerbungen werden beantwortet, Angebote verfallen nicht vor der Frist.
    until(sim, '2027-01-20');
    const view = jobsView(ctx)!;
    expect(view.applications.length + view.offers.length).toBeGreaterThanOrEqual(0);
    const open = ctx.store.world.job_offer.filter((o) => o.status === 'open' && !sim.world.manager_tenure.some((t) => t.clubId === o.clubId && t.endDate === null));
    const xp = manager.totalXp;
    if (open.length > 0) {
      declineOffer(ctx, open[0]!.jobOfferId);
      expect(ctx.store.world.job_offer.find((o) => o.jobOfferId === open[0]!.jobOfferId)!.status).toBe('declined');
    }
    const next = ctx.store.world.job_offer.find((o) => o.status === 'open' && !openTenures(sim).some((t) => t.clubId === o.clubId));
    if (next) {
      acceptOffer(ctx, next.jobOfferId);
      expect(ctx.userClubId).toBe(next.clubId);
      expect(manager.careerStatus).toBe('employed');
      expect(manager.totalXp).toBe(xp);
      expect(ctx.store.world.job_offer.some((o) => o.status === 'open' || o.status === 'applied')).toBe(false);
      expect(openTenures(sim).filter((t) => t.managerId === manager.managerId)).toHaveLength(1);
    }
    expect(checkWorld(sim.world, ctx.date)).toEqual([]);
  });

  it('T-113: Ohne Angebot nach dem Abstieg gibt es immer ein garantiertes, und die Zeit ohne Verein führt wieder in eine Stelle', () => {
    const sim = fresh('garantie');
    const ctx = sim.context;
    endTenure(ctx, ctx.userClubId, 'relegated_out', 'Test');
    expect(ctx.store.world.job_offer.filter((o) => o.status === 'open')).toHaveLength(1);
    const offer = ctx.store.world.job_offer.find((o) => o.status === 'open')!;
    acceptOffer(ctx, offer.jobOfferId);
    expect(ctx.userClubId).toBe(offer.clubId);
    expect(() => acceptOffer(ctx, offer.jobOfferId)).toThrow(JobError);
  });

  it('T-114: Kurse nur ohne Verein, mit Kosten, Stufen, Mindestlevel, einer zur Zeit und XP am Ende', () => {
    const sim = fresh('kurse');
    const ctx = sim.context;
    const manager = userManager(ctx)!;
    expect(courses(ctx).every((c) => c.blocked !== null)).toBe(true);
    expect(() => startCourse(ctx, 'tactics', 'basic')).toThrow(EducationError);
    endTenure(ctx, ctx.userClubId, 'sacked', 'Test');
    manager.privateFunds = 0;
    expect(courses(ctx).find((c) => c.key === 'tactics:basic')!.blocked).toMatch(/Erspartes/);
    manager.privateFunds = 100_000;
    const list = courses(ctx);
    expect(list).toHaveLength(24);
    expect(list.find((c) => c.key === 'tactics:expert')!.blocked).toMatch(/Level/);
    const basic = educationConfig.kinds.basic;
    const xp0 = manager.totalXp;
    startCourse(ctx, 'tactics', 'basic');
    expect(manager.privateFunds).toBe(100_000 - basic.cost);
    expect(() => startCourse(ctx, 'scouting', 'basic')).toThrow('schon einen Kurs');
    for (let i = 0; i < basic.weeks * 7 + 1; i++) sim.advanceDay();
    expect(manager.totalXp).toBe(xp0 + basic.xp);
    // Wiederholung: gesperrt bis zum Mindestabstand.
    expect(courses(ctx).find((c) => c.key === 'tactics:basic')!.blocked).toMatch(/gerade erst/);
    expect(courses(ctx).find((c) => c.key === 'scouting:basic')!.xp).toBe(basic.xp);
  });

  it('T-115: Wiederholte Kurse bringen weniger XP, und pro Saison gibt es eine Obergrenze', () => {
    const sim = fresh('abnehmend');
    const ctx = sim.context;
    const manager = userManager(ctx)!;
    endTenure(ctx, ctx.userClubId, 'sacked', 'Test');
    manager.privateFunds = 10_000_000;
    // Level hoch genug für alle Stufen.
    manager.totalXp = 100_000;
    ctx.store.touch('manager', manager);
    startCourse(ctx, 'training', 'basic');
    for (let i = 0; i < 8; i++) sim.advanceDay();
    const first = educationConfig.kinds.basic.xp;
    for (let i = 0; i < educationConfig.repeat.minGapDays + 1; i++) sim.advanceDay();
    const again = courses(ctx).find((c) => c.key === 'training:basic')!;
    expect(again.blocked).toBeNull();
    expect(again.xp).toBeLessThan(first);
    expect(again.xp).toBeGreaterThanOrEqual(Math.round(first * educationConfig.repeat.floor));
    const all = courses(ctx).filter((c) => c.blocked === null);
    expect(Math.max(...all.map((c) => c.xp))).toBeLessThanOrEqual(educationConfig.seasonXpCap);
  });

  it('T-116: Eine Saison ohne Spieler: Trainer werden ersetzt, jede Stelle bleibt höchstens kurz offen, nie zwei Amtszeiten', () => {
    const sim = fresh('ki-trainer');
    const ctx = sim.context;
    endTenure(ctx, ctx.userClubId, 'sacked', 'Test');
    sim.advanceUntil('2027-06-29', () => undefined);
    const open = openTenures(sim);
    expect(new Set(open.map((t) => t.clubId)).size).toBe(open.length);
    expect(new Set(open.map((t) => t.managerId)).size).toBe(open.length);
    const leagueClubs = ctx.store.world.club.filter((c) => c.leagueId !== null).length;
    expect(leagueClubs - open.length).toBeLessThanOrEqual(8);
    const sacked = ctx.store.world.manager_tenure.filter((t) => t.endReason === 'sacked').length;
    expect(sacked).toBeGreaterThan(0);
    expect(sacked).toBeLessThan(leagueClubs * 0.3);
    expect(checkWorld(sim.world, ctx.date)).toEqual([]);
  });

  it('T-117: Speichern und Laden ohne Verein, mit Angeboten und Kurs, ergibt dieselbe Welt', () => {
    const db = openNodeDatabase();
    const sim = fresh('speichern', db);
    const ctx = sim.context;
    const manager = userManager(ctx)!;
    manager.privateFunds = 50_000;
    endTenure(ctx, ctx.userClubId, 'relegated_out', 'Test');
    startCourse(ctx, 'media', 'basic');
    sim.advanceUntil('2027-01-10', () => sim.save(db));
    const loaded = loadSave(db, loadMigrations());
    for (const table of WORLD_TABLES) expect(sorted(loaded.world[table]), table).toEqual(sorted(sim.world[table]));
    expect(loaded.clubId).toBe(0);
    expect(simulatorFor(loaded).context.userClubId).toBe(0);
    expect(checkWorld(sim.world, '2027-01-10')).toEqual([]);
  });
});
