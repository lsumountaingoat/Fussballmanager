import { describe, expect, it } from 'vitest';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { WORLD_TABLES } from '@fm/engine';
import { EVENT_DEFS, eventRules, rivalryConfig } from '@fm/config';
import { checkSeason, checkWorld, createSave, loadSave, simulatorFor, type CareerOptions } from '../src/index.ts';
import { inboxMessages } from '../src/play/screens.ts';
import { eventView, resolveEvent, EventError, defKeyOf } from '../src/simulation/events.ts';
import { addDays } from '../src/simulation/context.ts';
import { matchAttendance } from '../src/simulation/finance.ts';
import { derbyAfter, derbyEve, derbyIntensity, evolveRivalries, isDerby } from '../src/simulation/rivalries.ts';


let counter = 0;
const career = (seed: string): CareerOptions => ({ seed, leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'tactician', experience: 'assistant' } });
const fresh = (seed: string, db = openNodeDatabase()) => simulatorFor(createSave(db, loadMigrations(), { saveId: `e${counter++}`, name: 'Ereignisse', createdAt: '2026-12-16T12:00:00Z', career: career(seed) }));
const sorted = (rows: readonly object[]): string[] => rows.map((r) => JSON.stringify(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)))).sort();

const userEvents = (sim: ReturnType<typeof fresh>) => sim.world.event.filter((e) => e.clubId === sim.context.userClubId);

describe('Event Engine im Spiel (T-134 bis T-141)', { timeout: 600_000 }, () => {
  it('T-134: Eine Saison liefert 1 bis 3 Ereignisse pro Woche, Interviews, seltene Ereignisse und nichts widerspricht dem Spielzustand', () => {
    const sim = fresh('wochen');
    sim.advanceUntil('2027-06-30', () => undefined);
    const events = userEvents(sim);
    const weeks = new Map<string, number>();
    for (const e of events) if (e.type !== 'media' && e.type !== 'rare') weeks.set(e.createdOn, (weeks.get(e.createdOn) ?? 0) + 1);
    expect(weeks.size).toBeGreaterThan(30);
    for (const n of weeks.values()) expect(n).toBeLessThanOrEqual(eventRules.perWeek.max);
    const average = [...weeks.values()].reduce((a, b) => a + b, 0) / weeks.size;
    expect(average).toBeGreaterThan(1.2);
    const media = events.filter((e) => e.type === 'media');
    expect(media.length).toBeGreaterThanOrEqual(6);
    expect(media.length).toBeLessThanOrEqual(30);
    expect(new Set(events.map((e) => defKeyOf(e))).size).toBeGreaterThanOrEqual(15);
    for (const e of events) {
      const def = EVENT_DEFS.find((d) => d.key === defKeyOf(e));
      expect(def, e.dedupeKey).toBeDefined();
      expect(e.probability).toBeGreaterThanOrEqual(0); expect(e.probability).toBeLessThanOrEqual(1);
      if (e.status === 'open') expect(e.resolvedOn).toBeNull(); else expect(e.resolvedOn).not.toBeNull();
    }
    expect(sim.world.event.filter((e) => e.status === 'open').length).toBeLessThanOrEqual(eventRules.maxOpen);
    expect(checkSeason(sim.world, 2026)).toEqual([]);
  });

  it('T-135: Unbeantwortete Ereignisse verfallen nach der Frist mit der Standardantwort, beantwortete lassen sich nicht ein zweites Mal beantworten', () => {
    const sim = fresh('frist');
    sim.advanceUntil('2026-10-20', () => undefined);
    const open = userEvents(sim).find((e) => e.status === 'open' && e.type !== 'rare')!;
    expect(open).toBeDefined();
    const view = eventView(open);
    expect(view.options.length).toBeGreaterThanOrEqual(2);
    const ctx = sim.context;
    resolveEvent(ctx, open.eventId, view.options[0]!.key, false);
    expect(open.status).toBe('resolved');
    expect(open.chosenOption).toBe(view.options[0]!.key);
    expect(() => resolveEvent(ctx, open.eventId, view.options[1]!.key, false)).toThrow(EventError);
    sim.advanceUntil('2026-12-31', () => undefined);
    const old = userEvents(sim).filter((e) => e.createdOn <= '2026-12-10' && e.type !== 'rare');
    expect(old.length).toBeGreaterThan(0);
    for (const e of old) expect(e.status, e.dedupeKey).not.toBe('open');
    for (const e of old.filter((x) => x.status === 'expired')) expect(e.chosenOption).toBe(JSON.parse(e.options).fallback);
  });

  it('T-136: Antworten wirken auf echte Spielwerte: Moral, Fans, Vorstand, Kasse, Medienruf', () => {
    const sim = fresh('folgen');
    sim.advanceUntil('2026-09-01', () => undefined);
    const ctx = sim.context;
    const club = ctx.userClubId;
    const season = sim.world.club_season.find((s) => s.clubId === club && s.seasonId === 2026)!;
    const manager = sim.world.manager.find((m) => m.isUser === 1)!;
    const player = ctx.store.squad.get(club)![0]!.playerId;
    const state = ctx.store.state.get(player)!;
    const make = (key: string, effects: object) => {
      const row = ctx.store.insert('event', {
        eventId: ctx.store.nextId('event'), dedupeKey: `test:${key}:${ctx.date}`, type: 'club', triggerReason: 'test', probability: 0.5, severity: 1, title: 't', description: 'd', createdOn: ctx.date, expiresOn: null, clubId: club, managerId: manager.managerId,
        relatedOfferId: null, relatedMatchId: null, options: JSON.stringify({ fallback: 'a', subject: { playerIds: [player], rivalClubId: null }, options: [{ key: 'a', label: 'A', effects }] }), status: 'open', chosenOption: null, outcome: null, resolvedOn: null,
      });
      return row.eventId;
    };
    state.morale = 50; season.fanConfidence = 50; season.boardConfidence = 50; manager.mediaReputation = 40;
    const balance = ctx.finances.get(club)!.balance;
    const before = { fans: season.fanConfidence, board: season.boardConfidence, media: manager.mediaReputation };
    resolveEvent(ctx, make('x', { playerMorale: -10, fans: -4, board: 3, cash: -0.01, mediaRep: 2 }), 'a', false);
    expect(state.morale).toBeLessThanOrEqual(40);
    expect(season.fanConfidence).toBeLessThan(before.fans);
    expect(season.boardConfidence).toBeGreaterThan(before.board - 1);
    expect(manager.mediaReputation).toBeGreaterThan(before.media);
    expect(ctx.finances.get(club)!.balance).toBeLessThan(balance);
    expect(ctx.store.world.finance_entry.some((f) => f.clubId === club && f.type === 'events' && f.amount < 0)).toBe(true);
    // Grenzen halten
    state.morale = 98;
    resolveEvent(ctx, make('y', { playerMorale: 20 }), 'a', false);
    expect(state.morale).toBeLessThanOrEqual(100);
  });

  it('T-137: player_potential taucht in keiner Ereignisansicht, Nachricht oder Ergebnisbeschreibung auf', () => {
    const sim = fresh('potenzial');
    sim.advanceUntil('2027-01-31', () => undefined);
    const text = JSON.stringify([inboxMessages(sim.context), sim.world.event.map((e) => [e.title, e.description, e.outcome, e.options])]);
    expect(text).not.toMatch(/hiddenPotential|hidden_potential|player_potential|attributeLimits/);
  });

  it('T-138: Speichern und Laden mitten in der Saison ergibt dieselbe Welt, auch bei offenen Ereignissen', () => {
    const db = openNodeDatabase();
    const sim = fresh('speichern', db);
    sim.advanceUntil('2026-11-20', () => sim.save(db));
    expect(sim.world.event.length).toBeGreaterThan(0);
    const loaded = loadSave(db, loadMigrations());
    for (const table of WORLD_TABLES) expect(sorted(loaded.world[table]), table).toEqual(sorted(sim.world[table]));
    const again = simulatorFor(loaded);
    again.advanceUntil('2026-12-27', () => undefined);
    sim.advanceUntil('2026-12-27', () => undefined);
    expect(sorted(again.world.event)).toEqual(sorted(sim.world.event));
    expect(sorted(again.world.inbox_message)).toEqual(sorted(sim.world.inbox_message));
  });
});

describe('Rivalitäten und Derbys (T-139 bis T-141)', { timeout: 600_000 }, () => {
  it('T-139: Ein Derby füllt das Stadion stärker, hebt die Rivalität und bewegt die Fans', () => {
    const sim = fresh('derby');
    const ctx = sim.context;
    const rivalry = sim.world.club_rivalry.filter((r) => r.intensity >= rivalryConfig.derbyFrom)[0];
    expect(rivalry).toBeDefined();
    const before = rivalry!.intensity;
    expect(derbyIntensity(ctx, rivalry!.clubAId, rivalry!.clubBId)).toBe(before);
    expect(isDerby(ctx, { homeClubId: rivalry!.clubBId, awayClubId: rivalry!.clubAId })).toBe(true);
    // Zuschauer: mehr als bei gleichem Gegner ohne Rivalität.
    const match = { homeClubId: rivalry!.clubAId, awayClubId: rivalry!.clubBId, neutralVenue: 0 } as never;
    const derbyCrowd = matchAttendance(ctx, match);
    rivalry!.intensity = 1;
    const plainCrowd = matchAttendance(ctx, match);
    rivalry!.intensity = before;
    expect(derbyCrowd).toBeGreaterThanOrEqual(plainCrowd);
    // Nach einem Derby steigt die Rivalität, der Sieger gewinnt Fans, der Verlierer verliert welche.
    const season = (id: number) => sim.world.club_season.find((x) => x.clubId === id && x.seasonId === 2026)!;
    season(rivalry!.clubAId).fanConfidence = 50; season(rivalry!.clubBId).fanConfidence = 50;
    derbyAfter(ctx, [{ ...(match as object), status: 'played', homeGoals: 2, awayGoals: 0 } as never]);
    expect(rivalry!.intensity).toBeGreaterThan(before);
    expect(season(rivalry!.clubAId).fanConfidence).toBeGreaterThan(50);
    expect(season(rivalry!.clubBId).fanConfidence).toBeLessThan(50);
    // Am Vorabend steigt die Moral beider Kader gleich.
    sim.advanceUntil('2026-08-20', () => undefined);
    const day = ctx.date;
    const squads = [rivalry!.clubAId, rivalry!.clubBId].map((id) => ctx.store.squad.get(id)!.map((c) => ctx.store.state.get(c.playerId)!));
    for (const st of squads.flat()) st.morale = 50;
    const tomorrow = addDays(day, 1);
    ctx.addMatch({ matchId: 999_001, competitionSeasonId: ctx.store.world.competition_season[0]!.competitionSeasonId, stageId: [...ctx.stages.keys()][0]!, tieId: null, leg: 1, matchday: 99, matchDate: tomorrow, homeClubId: rivalry!.clubAId, awayClubId: rivalry!.clubBId, neutralVenue: 0, status: 'scheduled', homeGoals: null, awayGoals: null, homePenalties: null, awayPenalties: null, wentToExtraTime: 0, attendance: null, weather: null });
    derbyEve(ctx);
    for (const st of squads.flat()) expect(st.morale).toBeGreaterThan(50);
  });

  it('T-140: Jahresende: alte Rivalitäten verblassen bis zum Sockel, enge Titelrennen schaffen neue, höchstens drei pro Verein', () => {
    const sim = fresh('jahresende');
    const ctx = sim.context;
    const before = sim.world.club_rivalry.map((r) => ({ ...r }));
    const clubs = sim.world.club.filter((c) => c.leagueId !== null).slice(0, 2).map((c) => c.clubId).sort((a, b) => a - b);
    const row = (clubId: number, points: number) => ({ clubId, position: 0, matchesPlayed: 30, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points });
    evolveRivalries(ctx, [[{ ...row(clubs[0]!, 70), position: 1 }, { ...row(clubs[1]!, 69), position: 2 }]], []);
    for (const r of sim.world.club_rivalry) {
      const old = before.find((b) => b.clubAId === r.clubAId && b.clubBId === r.clubBId);
      if (old) expect(r.intensity).toBeLessThanOrEqual(Math.max(old.intensity, rivalryConfig.floor.regional));
      expect(r.clubAId).toBeLessThan(r.clubBId);
      expect(r.intensity).toBeGreaterThanOrEqual(rivalryConfig.removeBelow);
    }
    const fresh2 = sim.world.club_rivalry.find((r) => r.clubAId === clubs[0] && r.clubBId === clubs[1]);
    expect(fresh2).toBeDefined();
    for (const c of sim.world.club) expect(sim.world.club_rivalry.filter((r) => r.clubAId === c.clubId || r.clubBId === c.clubId).length).toBeLessThanOrEqual(Math.max(rivalryConfig.newSporting.maxPerClub, before.filter((r) => r.clubAId === c.clubId || r.clubBId === c.clubId).length));
  });

  it('T-141: Neue Welten bleiben nach Ereignissen und Rivalitäten ohne Befund', () => {
    const sim = fresh('welt');
    sim.advanceUntil('2027-07-31', () => undefined);
    expect(checkWorld(sim.world, sim.date)).toEqual([]);
  });
});
