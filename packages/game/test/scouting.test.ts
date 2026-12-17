import { describe, expect, it } from 'vitest';
import { generateWorld } from '@fm/engine';
import { assignScout, checkWorld, GameSession, makeOffer, marketSearch, scoutingView, scoutsOf, ScoutingError, Simulator, TransferError, transferInfo } from '../src/index.ts';

const USER = 5;

describe('Scouting und Märkte (T-83 bis T-85)', { timeout: 240_000 }, () => {
  const sim = new Simulator({ world: generateWorld('scout'), seed: 'scout', gameDate: '2026-07-01', clubId: USER });
  const ctx = sim.context;
  const scouts = scoutsOf(ctx, USER);
  const manager = sim.world.manager.find((m) => m.isUser === 1)?.managerId ?? 1;

  it('T-83: Ein Suchauftrag liefert nach der Dauer Berichte mit Spannen, nie den echten Wert', () => {
    expect(scouts.length).toBeGreaterThanOrEqual(2);
    const before = ctx.store.world.scouting_report.length;
    assignScout(ctx, { staffId: scouts[0]!.staffId, weeks: 2, criteria: { region: 'south_america', maxAge: 23 } });
    expect(() => assignScout(ctx, { staffId: scouts[0]!.staffId, weeks: 2, criteria: { region: 'africa' } })).toThrow(ScoutingError);
    assignScout(ctx, { staffId: scouts[1]!.staffId, weeks: 8, criteria: { region: 'africa', maxAge: 23 } });
    sim.advanceUntil('2026-07-10');
    expect(ctx.store.world.scouting_report.length).toBe(before);
    sim.advanceUntil('2026-09-05');
    sim.discardChanges();
    const reports = ctx.store.world.scouting_report;
    expect(reports.length).toBeGreaterThan(before);
    for (const r of reports) {
      const hidden = ctx.store.potential.get(r.playerId)!.hiddenPotential;
      expect(r.potentialLow).not.toBeNull();
      expect(r.potentialHigh! - r.potentialLow!).toBeGreaterThanOrEqual(1);
      expect(r.overallHigh).toBeGreaterThan(r.overallLow);
      expect(typeof hidden).toBe('number');
    }
    const eight = reports.filter((r) => r.weeksObserved === 8);
    const two = reports.filter((r) => r.weeksObserved === 2);
    if (eight.length > 0 && two.length > 0) {
      const mean = (list: typeof reports) => list.reduce((s, r) => s + (r.potentialHigh! - r.potentialLow!), 0) / list.length;
      expect(mean(eight)).toBeLessThan(mean(two));
    }
    expect(ctx.store.world.inbox_message.some((m) => m.category === 'scouting')).toBe(true);
    expect(checkWorld(sim.world, sim.date)).toEqual([]);
  });

  it('T-84: Auslandstalente sind erst nach einem Bericht sichtbar und verpflichtbar', () => {
    const known = new Set(ctx.store.world.scouting_report.map((r) => r.playerId));
    const hidden = ctx.store.world.player.find((p) => p.careerStatus === 'abroad' && !known.has(p.playerId));
    expect(hidden).toBeDefined();
    const all = marketSearch(ctx, manager, { limit: 200 }).rows;
    expect(all.some((r) => r.playerId === hidden!.playerId)).toBe(false);
    expect(transferInfo(ctx, hidden!.playerId)!.blocked).toMatch(/unbekannt/);
    expect(() => makeOffer(ctx, USER, hidden!.playerId, 0, 'free')).toThrow(TransferError);
    const abroad = ctx.store.world.scouting_report.map((r) => r.playerId).find((id) => ctx.store.player.get(id)?.careerStatus === 'abroad');
    if (abroad !== undefined) {
      const row = marketSearch(ctx, manager, { scoutedOnly: true, limit: 200 }).rows.find((r) => r.playerId === abroad)!;
      expect(row.overall).toBeNull();
      expect(row.overallRange).not.toBeNull();
    }
  });

  it('T-85: Ansichten verraten nie das echte Potenzial, der Filter für neue 18-Jährige geht', () => {
    const text = JSON.stringify([scoutingView(ctx, manager), marketSearch(ctx, manager, { limit: 200 }), marketSearch(ctx, manager, { scoutedOnly: true })]);
    expect(text).not.toMatch(/hiddenPotential|"potential"/);
    expect(GameSession).toBeTypeOf('function');
    sim.advanceUntil('2027-07-02');
    sim.discardChanges();
    const youth = marketSearch(ctx, manager, { newYouth: true, limit: 200 });
    expect(youth.total).toBeGreaterThanOrEqual(20);
    expect(youth.rows.every((r) => r.availability === 'free' && r.age === 18)).toBe(true);
    expect(ctx.store.world.inbox_message.some((m) => m.subject.includes('neue 18-Jährige'))).toBe(true);
  });
});
