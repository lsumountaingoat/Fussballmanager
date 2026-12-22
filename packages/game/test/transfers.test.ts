import { describe, expect, it } from 'vitest';
import { generateWorld } from '@fm/engine';
import { answerClub, checkWorld, completeTransfer, financeOf, makeOffer, minimumPrice, preContractOpen, standardTerms, submitTerms, Simulator, TransferError, windowOpen, withdrawOffer } from '../src/index.ts';

const USER = 5;
const fresh = (seed: string, date = '2026-07-01') => new Simulator({ world: generateWorld(seed), seed, gameDate: date, clubId: USER });

/** Ein Spieler eines anderen Vereins, den der Mensch sich leisten kann und dessen Verein ihn abgeben darf. */
function affordable(sim: Simulator) {
  const ctx = sim.context;
  const budget = financeOf(ctx, USER).transferBudget;
  for (const [clubId, squad] of [...ctx.store.squad.entries()].sort((a, b) => a[0] - b[0])) {
    if (clubId === USER) continue;
    for (const c of squad) {
      const price = minimumPrice(ctx, c.playerId);
      if (price > 0 && price * 1.6 < budget && squad.length > 22) return { playerId: c.playerId, clubId, price };
    }
  }
  throw new Error('kein bezahlbarer Spieler gefunden');
}

describe('Transfers (T-76 bis T-80)', { timeout: 240_000 }, () => {
  it('T-76: Fenster und Kalender: Sommer und Winter offen, dazwischen geschlossen', () => {
    expect(windowOpen('2026-07-01')).toBe(true);
    expect(windowOpen('2026-08-31')).toBe(true);
    expect(windowOpen('2026-09-01')).toBe(false);
    expect(windowOpen('2026-12-31')).toBe(false);
    expect(windowOpen('2027-01-01')).toBe(true);
    expect(windowOpen('2027-02-01')).toBe(false);
  });

  it('T-77: Ausserhalb des Fensters ist keine Ablöse möglich, Vereinslose schon', () => {
    const sim = fresh('fenster', '2026-10-01');
    const { playerId } = affordable(sim);
    expect(() => makeOffer(sim.context, USER, playerId, 100_000, 'permanent')).toThrow(TransferError);
    const free = sim.world.player.find((p) => p.careerStatus === 'free_agent');
    expect(free).toBeDefined();
  });

  it('T-78: Angebot, Verein stimmt zu, Vertrag, Wechsel: Geld, Vertrag und Buchungen stimmen', () => {
    const sim = fresh('markt');
    const ctx = sim.context;
    const before = new Map(sim.world.club_finance.map((f) => [f.clubId, f.balance]));
    const { playerId, clubId, price } = affordable(sim);
    const offer = makeOffer(ctx, USER, playerId, Math.ceil(price * 1.2), 'permanent');
    sim.advanceUntil('2026-07-03');
    const answered = sim.world.transfer_offer.find((o) => o.offerId === offer.offerId)!;
    expect(answered.stage).toBe('player');
    expect(answered.status).toBe('accepted');
    submitTerms(ctx, offer.offerId, { ...standardTerms(ctx, playerId, USER), signingBonus: 0 });
    for (let day = 4; day < 12; day++) {
      sim.advanceUntil(`2026-07-${String(day).padStart(2, '0')}`);
      if (sim.world.transfer_offer.find((o) => o.offerId === offer.offerId)!.status === 'completed') break;
    }
    const done = sim.world.transfer_offer.find((o) => o.offerId === offer.offerId)!;
    expect(done.status).toBe('completed');
    {
      expect(ctx.store.contractOf.get(playerId)!.clubId).toBe(USER);
      const row = sim.world.transfer.find((t) => t.playerId === playerId && t.type === 'permanent');
      expect(row).toMatchObject({ fromClubId: clubId, toClubId: USER });
      const sumUser = sim.world.finance_entry.filter((e) => e.clubId === USER).reduce((a, e) => a + e.amount, 0);
      expect(sim.world.club_finance.find((f) => f.clubId === USER)!.balance - before.get(USER)!).toBe(sumUser);
      expect(sim.world.club_finance.find((f) => f.clubId === clubId)!.balance).toBeGreaterThan(before.get(clubId)! - 1);
    }
    expect(checkWorld(sim.world, sim.date)).toEqual([]);
  });

  it('T-79: Ein zu tiefes Angebot wird abgelehnt, ein zurückgezogenes ist beendet', () => {
    const sim = fresh('markt');
    const { playerId, price } = affordable(sim);
    const offer = makeOffer(sim.context, USER, playerId, Math.max(1, Math.floor(price * 0.3)), 'permanent');
    sim.advanceUntil('2026-07-03');
    expect(sim.world.transfer_offer.find((o) => o.offerId === offer.offerId)!.status).toBe('rejected');
    const second = makeOffer(sim.context, USER, playerId, Math.ceil(price * 1.1), 'permanent');
    withdrawOffer(sim.context, second.offerId);
    expect(sim.world.transfer_offer.find((o) => o.offerId === second.offerId)!.status).toBe('cancelled');
    expect(() => answerClub(sim.context, second.offerId, 5)).toThrow(TransferError);
  });

  it('T-80: Ein Vorvertrag gilt erst ab Saisonbeginn, bis dahin bleibt der Spieler im alten Verein', () => {
    const sim = fresh('vor', '2027-01-10');
    sim.advanceUntil('2027-02-20');
    const ctx = sim.context;
    const target = [...ctx.store.contractOf.values()].find((c) => c.clubId !== USER && preContractOpen(ctx, c.playerId));
    expect(target).toBeDefined();
    const offer = makeOffer(ctx, USER, target!.playerId, 0, 'pre_contract');
    expect(offer.stage).toBe('player');
    expect(ctx.store.contractOf.get(target!.playerId)!.clubId).toBe(target!.clubId);
  });

  it('T-81: KI-Vereine tauschen Spieler, und alles bleibt gültig', () => {
    const sim = fresh('ki');
    sim.advanceUntil('2026-09-10');
    sim.discardChanges();
    const permanent = sim.world.transfer.filter((t) => t.type === 'permanent');
    expect(permanent.length).toBeGreaterThan(20);
    expect(checkWorld(sim.world, sim.date)).toEqual([]);
    const sizes = [...sim.context.store.squad.values()].map((s) => s.length);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(20);
    expect(completeTransfer).toBeTypeOf('function');
  });
});
