import { describe, expect, it } from 'vitest';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { generateWorld, WORLD_TABLES, type WorldTables } from '@fm/engine';
import { addDays, borrowPlayer, checkRenewal, checkWorld, createSave, lendPlayer, loadSave, renewContract, renewalView, Simulator, simulatorFor, TransferError, whyNotLoan, type CareerOptions } from '../src/index.ts';
import { wagesPerWeek } from '../src/simulation/finance.ts';

const USER = 5;
const fresh = (seed: string, date = '2026-07-01') => new Simulator({ world: generateWorld(seed), seed, gameDate: date, clubId: USER });
const sorted = (rows: readonly object[]): string[] => rows.map((r) => JSON.stringify(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)))).sort();

/** Ein Ersatzspieler eines Ligavereins, den ein anderer Ligaverein leihen darf. */
function lendable(sim: Simulator) {
  const ctx = sim.context;
  for (const [parentId, squad] of [...ctx.store.squad.entries()].sort((a, b) => a[0] - b[0])) {
    if (parentId === USER || ctx.leagueOf(parentId) === null || squad.length < 24) continue;
    for (const c of squad) {
      if (whyNotLoan(ctx, c.playerId, USER, 100, true) === null) return { playerId: c.playerId, parentId, salary: c.weeklySalary };
    }
  }
  throw new Error('kein ausleihbarer Spieler gefunden');
}

describe('Leihe (T-89 bis T-92)', { timeout: 300_000 }, () => {
  it('T-89: Der Leihspieler spielt beim Leihverein, der Stammvertrag bleibt, die Lohnsumme bleibt gleich', () => {
    const sim = fresh('leihe');
    const ctx = sim.context;
    const { playerId, parentId, salary } = lendable(sim);
    const wagesBefore = wagesPerWeek(ctx, USER) + wagesPerWeek(ctx, parentId);
    const sizeBefore = [ctx.store.squad.get(USER)!.length, ctx.store.squad.get(parentId)!.length];
    borrowPlayer(ctx, playerId, 75);
    expect(ctx.store.contractOf.get(playerId)!.clubId).toBe(USER);
    expect(ctx.store.squad.get(USER)!.length).toBe(sizeBefore[0]! + 1);
    expect(ctx.store.squad.get(parentId)!.length).toBe(sizeBefore[1]! - 1);
    expect(sim.world.contract.find((c) => c.playerId === playerId && c.status === 'active')!.clubId).toBe(parentId);
    expect(ctx.store.contractOf.get(playerId)!.weeklySalary).toBe(Math.round(salary * 0.75));
    expect(wagesPerWeek(ctx, USER) + wagesPerWeek(ctx, parentId)).toBe(wagesBefore);
    expect(sim.world.loan).toHaveLength(1);
    expect(sim.world.transfer.some((t) => t.type === 'loan' && t.playerId === playerId)).toBe(true);
    expect(checkWorld(sim.world, '2026-07-01')).toEqual([]);
    expect(() => borrowPlayer(ctx, playerId, 75)).toThrow('schon verliehen');
  });

  it('T-90: Regeln: nur im Fenster, nur Ersatz und Talente, der Verleiher behält genug Spieler', () => {
    const late = fresh('leihe', '2026-10-01');
    const ctx = late.context;
    const star = [...ctx.store.squad.get(2)!].sort((a, b) => ctx.store.state.get(b.playerId)!.overall - ctx.store.state.get(a.playerId)!.overall)[0]!;
    expect(whyNotLoan(ctx, star.playerId, USER, 100, true)).toContain('Transferfenster');
    const sim = fresh('leihe');
    const top = [...sim.context.store.squad.get(2)!].find((c) => c.squadRole === 'team_leader' || c.squadRole === 'leader')!;
    expect(whyNotLoan(sim.context, top.playerId, USER, 100, true)).toBeTruthy();
    expect(() => lendPlayer(sim.context, top.playerId, 3, 100)).toThrow();
    expect(whyNotLoan(sim.context, lendable(sim).playerId, USER, 40, true)).toContain('Lohnanteil');
  });

  it('T-91: Die Leihe endet am 30. Juni, der Spieler ist zurück, die Welt bleibt gültig', () => {
    const sim = fresh('leihe');
    const ctx = sim.context;
    const { playerId, parentId } = lendable(sim);
    borrowPlayer(ctx, playerId, 100);
    const problems: string[] = [];
    sim.advanceUntil('2027-06-30', ({ date }) => {
      sim.discardChanges();
      if (date.endsWith('-15') && sim.world.loan.some((l) => l.status === 'active') && ctx.store.contractOf.get(playerId)!.clubId !== USER) problems.push(`${date}: Leihe verloren`);
    });
    expect(problems).toEqual([]);
    sim.advanceUntil('2027-07-01');
    expect(ctx.store.contractOf.get(playerId)?.clubId).toBe(parentId);
    expect(sim.world.loan.filter((l) => l.status === 'active')).toHaveLength(0);
    expect(checkWorld(sim.world, '2027-07-01')).toEqual([]);
  });

  it('T-92: Speichern und Laden mit laufender Leihe ergibt dieselbe Welt', () => {
    const career: CareerOptions = { seed: 'leihe', leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'talentScout', experience: 'assistant' } };
    const db = openNodeDatabase();
    const sim = simulatorFor(createSave(db, loadMigrations(), { saveId: 's', name: 'Leihe', createdAt: '2026-12-16T12:00:00Z', career }));
    const ctx = sim.context;
    const club = ctx.userClubId;
    const pick = [...ctx.store.squad.entries()].find(([id, squad]) => id !== club && ctx.leagueOf(id) !== null && squad.some((c) => whyNotLoan(ctx, c.playerId, club, 100, true) === null))!;
    const playerId = pick[1].find((c) => whyNotLoan(ctx, c.playerId, club, 100, true) === null)!.playerId;
    borrowPlayer(ctx, playerId, 100);
    sim.advanceUntil('2026-07-20', () => sim.save(db));
    const loaded = loadSave(db, loadMigrations());
    for (const table of WORLD_TABLES) expect(sorted(loaded.world[table]), table).toEqual(sorted(sim.world[table]));
    const again = simulatorFor(loaded);
    expect(again.context.store.contractOf.get(playerId)!.clubId).toBe(club);
    expect(again.context.store.loanOf.has(playerId)).toBe(true);
    expect(checkWorld(again.world, addDays('2026-07-20', 0))).toEqual([]);
  });
});

describe('Vertragsverlängerung (T-93)', { timeout: 120_000 }, () => {
  it('T-93: Zusage bei passendem Lohn, Gegenforderung bei zu wenig, neue Laufzeit zählt ab dem alten Ende', () => {
    const sim = fresh('verlaengern');
    const ctx = sim.context;
    const player = ctx.store.squad.get(USER)![0]!;
    const view = renewalView(ctx, player.playerId);
    expect(view.suggested.weeklySalary).toBeGreaterThan(0);
    expect(checkRenewal(ctx, player.playerId, view.suggested).kind).toBe('accepted');

    const low = { ...view.suggested, weeklySalary: Math.round(view.suggested.weeklySalary * 0.5) };
    const answer = checkRenewal(ctx, player.playerId, low);
    expect(answer.kind).not.toBe('accepted');
    expect(ctx.store.contractOf.get(player.playerId)!.contractId).toBe(player.contractId);

    const good = { ...view.suggested, weeklySalary: Math.round(view.suggested.weeklySalary * 1.4), years: 3 };
    const oldEnd = player.endDate;
    const result = renewContract(ctx, player.playerId, good);
    expect(result.kind).toBe('accepted');
    const next = ctx.store.contractOf.get(player.playerId)!;
    expect(next.contractId).not.toBe(player.contractId);
    expect(next.weeklySalary).toBe(good.weeklySalary);
    expect(next.endDate).toBe(`${Number(oldEnd.slice(0, 4)) + 3}-06-30`);
    expect(ctx.store.squad.get(USER)!.filter((c) => c.playerId === player.playerId)).toHaveLength(1);
    expect(sim.world.contract.filter((c) => c.playerId === player.playerId && c.status === 'active')).toHaveLength(1);
    expect(checkWorld(sim.world, '2026-07-01')).toEqual([]);
    expect(() => renewContract(ctx, ctx.store.squad.get(2)![0]!.playerId, good)).toThrow(TransferError);
  });
});
