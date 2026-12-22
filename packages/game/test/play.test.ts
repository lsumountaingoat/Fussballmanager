import { describe, expect, it } from 'vitest';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { checkSeason, checkWorld, createSave, GameSession, loadSave, PlayError, type CareerOptions, type NewSave } from '../src/index.ts';

const career: CareerOptions = { seed: 'spielen', leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'tactician', experience: 'assistant' } };
const newSave: NewSave = { saveId: 'p1', name: 'Spielen', createdAt: '2026-12-16T12:00:00Z', career };
const migrations = loadMigrations();

const open = (seed = 'spielen') => {
  const db = openNodeDatabase(':memory:');
  const saved = createSave(db, migrations, { ...newSave, career: { ...career, seed } });
  return { db, session: new GameSession(saved, db) };
};

/** Spielt bis zum nächsten Spieltag des Spielers. */
const toMatch = (session: GameSession): void => {
  for (let i = 0; i < 60; i++) {
    const { stop } = session.advance(7);
    if (stop?.type === 'match') return;
  }
  throw new Error('Kein Spieltag gefunden');
};

describe('Zeit weiterlaufen lassen (T-60 bis T-62)', () => {
  it('hält vor dem Spieltag des Spielers an und spielt ihn erst nach dem Befehl', () => {
    const { session } = open();
    const first = session.preview()!;
    let result = session.advance(60);
    // Eine Verletzung kann vorher anhalten, dann geht es mit demselben Befehl weiter.
    while (result.stop?.type === 'injury') result = session.advance(60);
    const { stop, date } = result;
    expect(stop).toEqual({ type: 'match', matchId: first.header.matchId });
    expect(date).toBe(first.header.date);
    // Ohne Befehl bleibt es dabei: Das Spiel wird nicht nebenbei gespielt.
    expect(session.advance(3)).toMatchObject({ days: 0, date, stop: { type: 'match' } });
    const report = session.quickMatch();
    expect(report.header.matchId).toBe(first.header.matchId);
    expect(session.sim.store.world.match.find((m) => m.matchId === report.header.matchId)!.status).toBe('played');
    expect(session.date > date).toBe(true);
    expect(session.dashboard().results[0]!.matchId).toBe(report.header.matchId);
  });

  it('eine Verletzung eines Stammspielers hält an und landet in der Inbox', { timeout: 60_000 }, () => {
    const { session } = open('verletzung');
    let matches = 0;
    const injuries: number[] = [];
    for (let i = 0; i < 80 && matches < 8; i++) {
      const result = session.advance(7);
      if (result.stop?.type === 'injury') injuries.push(result.stop.playerId);
      if (result.stop?.type === 'match') { session.quickMatch(); matches += 1; }
    }
    expect(matches).toBe(8);
    expect(injuries.length).toBeGreaterThan(0);
    for (const id of injuries) expect(session.inbox().some((m) => m.category === 'players' && m.playerId === id)).toBe(true);
  });

  it('eine ganze Saison lässt sich nur mit Weiter und Spieltagen durchspielen', { timeout: 240_000 }, () => {
    const { db, session } = open('ganzesaison');
    let matches = 0;
    let seasonStops = 0;
    for (let guard = 0; guard < 400 && session.sim.seasonId === 2026; guard++) {
      const { stop } = session.advance(14);
      if (stop?.type === 'match') { session.quickMatch(); matches += 1; }
      if (stop?.type === 'season') seasonStops += 1;
    }
    expect(session.sim.seasonId).toBe(2027);
    expect(seasonStops).toBe(1);
    // Zweite Liga der Schweiz: 36 Ligaspiele, dazu Pokal und allfällige Aufstiegsspiele.
    expect(matches).toBeGreaterThanOrEqual(36);
    expect(checkWorld(session.sim.store.world, session.date)).toEqual([]);
    expect(checkSeason(session.sim.store.world, 2026)).toEqual([]);
    // Alles ist gespeichert: Wieder öffnen ergibt dieselbe Welt.
    const again = loadSave(db, migrations);
    expect(again.info.gameDate).toBe(session.date);
    expect(again.world.inbox_message.length).toBe(session.sim.store.world.inbox_message.length);
    // Der Vorstand meldet sich zum Saisonende, oder der Trainer hat den Verein verloren und die Karrierenachricht sagt warum.
    if (session.hasClub) expect(session.inbox().some((m) => m.subject.startsWith('Saison 2026/27'))).toBe(true);
    else {
      expect(session.sim.store.world.manager_tenure.some((t) => t.managerId === session.sim.store.world.manager.find((m) => m.isUser === 1)!.managerId && (t.endReason === 'sacked' || t.endReason === 'relegated_out'))).toBe(true);
      expect(session.inbox().some((m) => m.category === 'career')).toBe(true);
    }
  });
});

describe('Aufstellung und Taktik (T-63)', () => {
  it('eigene Aufstellung wird gespielt, Ausfälle werden ersetzt, Automatik stellt wieder selbst auf', () => {
    const { session } = open('aufstellung');
    const screen = session.tactics();
    const healthy = screen.squad.filter((p) => p.status === 'ok');
    const keeper = healthy.find((p) => p.natural === 'TW')!;
    const field = healthy.filter((p) => p.natural !== 'TW');
    // Die elf schwächsten Feldspieler dürfen nicht eingesetzt werden, wenn ich sie nicht wähle; hier wählen wir sie bewusst.
    const weakest = [...field].sort((a, b) => a.overall - b.overall).slice(0, 10);
    const bench = field.filter((p) => !weakest.includes(p)).slice(0, 8);
    const after = session.setLineup([keeper.playerId, ...weakest.map((p) => p.playerId)], bench.map((p) => p.playerId));
    expect(after.lineup.automatic).toBe(false);
    expect(after.lineup.starters.map((p) => p.playerId)).toEqual([keeper.playerId, ...weakest.map((p) => p.playerId)]);

    // Vor dem Anpfiff fällt ein gewählter Spieler aus: Die Aufstellung füllt die Lücke selbst.
    toMatch(session);
    const out = weakest[0]!.playerId;
    const injury = { injuryId: session.sim.store.nextId('player_injury'), playerId: out, type: 'Zerrung', startDate: session.date, returnDate: '2099-01-01', matchId: null, status: 'active' as const };
    session.sim.store.insert('player_injury', injury);
    session.sim.injuries.set(out, injury);
    const preview = session.preview()!;
    expect(preview.lineup.starters.map((p) => p.playerId)).not.toContain(out);
    expect(preview.lineup.starters).toHaveLength(11);
    session.quickMatch();
    const played = session.sim.store.world.player_match_stats.filter((s) => s.matchId === preview.header.matchId && s.clubId === session.sim.userClubId && s.started === 1).map((s) => s.playerId);
    expect(played).not.toContain(out);
    expect(played.filter((id) => weakest.some((w) => w.playerId === id)).length).toBeGreaterThanOrEqual(8);

    expect(session.automaticLineup().lineup.automatic).toBe(true);
  });

  it('weist ungültige Aufstellungen mit einer klaren Meldung ab', () => {
    const { session } = open('fehler');
    const ids = session.tactics().squad.map((p) => p.playerId);
    expect(() => session.setLineup(ids.slice(0, 10), [])).toThrow(PlayError);
    expect(() => session.setLineup([...ids.slice(0, 10), ids[0]!], [])).toThrow('nur einmal');
    expect(() => session.setLineup([...ids.slice(0, 10), 999_999], [])).toThrow('nicht zu deinem Kader');
    expect(() => session.setLineup(ids.slice(0, 11), ids.slice(11, 22))).toThrow('höchstens');
    expect(() => session.setTactic({ formation: '9-9-9' as never })).toThrow('Formation');
    expect(() => session.setTactic({ instructions: { pressing: 140 } })).toThrow('0 und 100');
  });

  it('ein Wechsel der Formation behält die Startelf und besetzt die neuen Plätze', () => {
    const { session } = open('formation');
    const squad = session.tactics().squad;
    const keeper = squad.find((p) => p.natural === 'TW')!;
    const field = squad.filter((p) => p.natural !== 'TW').sort((a, b) => b.overall - a.overall).slice(0, 10);
    session.setLineup([keeper.playerId, ...field.map((p) => p.playerId)], []);
    const next = session.setTactic({ formation: '3-5-2', style: 'counter', mentality: 'attacking', instructions: { pressing: 80 } });
    expect(next.tactic).toMatchObject({ formation: '3-5-2', style: 'counter', mentality: 'attacking', instructions: { pressing: 80 } });
    expect(next.lineup.starters.map((p) => p.playerId).sort()).toEqual([keeper.playerId, ...field.map((p) => p.playerId)].sort());
    expect(next.lineup.starters[0]!.position).toBe('TW');
    expect(next.formations.some((f) => f.formation === '3-5-2')).toBe(true);
  });
});

describe('Spiel im Ticker (T-64)', () => {
  it('Wechsel und Taktik während des Spiels wirken, der Bericht stimmt mit der Tabelle überein', () => {
    const { session } = open('ticker');
    toMatch(session);
    session.setCoach(false);
    const start = session.startMatch();
    expect(start.minute).toBe(0);
    expect(start.mine.onPitch).toHaveLength(11);
    expect(() => session.advance(1)).toThrow('Das Spiel läuft noch');
    session.playMinutes(30);
    let view = session.playMinutes(1);
    expect(view.minute).toBe(31);
    const out = view.mine.onPitch.find((p) => p.natural !== 'TW')!;
    const inn = view.mine.bench.find((p) => p.natural !== 'TW')!;
    view = session.substitute(out.playerId, inn.playerId);
    expect(view.mine.onPitch.some((p) => p.playerId === inn.playerId)).toBe(true);
    expect(view.mine.stats.substitutionsLeft).toBe(4);
    expect(view.newEvents.some((e) => e.type === 'substitution')).toBe(true);
    view = session.matchTactic({ mentality: 'veryAttacking', instructions: { tempo: 90 } });
    expect(view.tactic.mentality).toBe('veryAttacking');
    expect(view.tactic.instructions.tempo).toBe(90);
    expect(() => session.substitute(out.playerId, inn.playerId)).toThrow(PlayError);
    const half = session.playMinutes(200, true);
    expect(half.minute).toBeLessThanOrEqual(90);
    const report = session.finishMatch();
    expect(report.stats.home.possession + report.stats.away.possession).toBe(100);
    expect(report.ratings.length).toBeGreaterThanOrEqual(12);
    expect(report.ratings.every((r) => r.rating >= 1 && r.rating <= 10)).toBe(true);
    const row = session.sim.store.world.match.find((m) => m.matchId === report.header.matchId)!;
    expect(`${row.homeGoals}:${row.awayGoals}`).toBe(`${report.score.home}:${report.score.away}`);
    expect(() => session.playMinutes(1)).toThrow('kein Spiel');
  });

  it('der Ticker und die schnelle Simulation sind dasselbe Spiel', () => {
    const quick = open('gleich');
    toMatch(quick.session);
    const a = quick.session.quickMatch();
    const live = open('gleich');
    toMatch(live.session);
    live.session.startMatch();
    for (let i = 0; i < 100; i++) live.session.playMinutes(1);
    const b = live.session.finishMatch();
    expect(b.score).toEqual(a.score);
    expect(b.events).toEqual(a.events);
  });
});

describe('Speichern und Wiederöffnen (T-65)', () => {
  it('nach dem Laden geht das Spiel genau gleich weiter', { timeout: 120_000 }, () => {
    const prefix = (session: GameSession): void => {
      toMatch(session);
      session.setTactic({ style: 'wingPlay', mentality: 'positive' });
      session.quickMatch();
      session.advance(10);
    };
    const results = (s: GameSession): string[] => { const out: string[] = []; for (let i = 0; i < 6; i++) { const r = s.advance(7); out.push(`${r.date}${r.stop?.type ?? ''}`); if (r.stop?.type === 'match') out.push(JSON.stringify(s.quickMatch().score)); } return out; };
    const first = open('weiter');
    prefix(first.session);
    const reopened = new GameSession(loadSave(first.db, migrations), first.db);
    expect(reopened.date).toBe(first.session.date);
    expect(reopened.tactics().tactic).toEqual(first.session.tactics().tactic);
    expect(reopened.inbox().map((m) => m.subject)).toEqual(first.session.inbox().map((m) => m.subject));
    // Zweite Welt ohne Unterbrechung: dasselbe Ergebnis wie das neu geladene Spiel.
    const straight = open('weiter');
    prefix(straight.session);
    expect(results(reopened)).toEqual(results(straight.session));
  });
});

describe('Verborgenes Potenzial (T-66)', () => {
  it('kommt in keiner Ansicht vor', () => {
    const { session } = open('geheim');
    toMatch(session);
    session.quickMatch();
    const own = session.squad().players;
    const foreign = session.sim.store.world.club.find((c) => c.clubId !== session.sim.userClubId)!.clubId;
    const views = (): string => JSON.stringify([
      session.dashboard(), session.squad(), session.tactics(), session.competitions(null), session.competitions('switzerland-cup'), session.calendar(), session.inbox(), session.club(foreign), session.preview(),
      own.slice(0, 5).map((p) => session.player(p.playerId)), session.sim.store.world.player.slice(0, 20).map((p) => session.player(p.playerId)),
    ]);
    const before = views();
    expect(before.toLowerCase()).not.toContain('potential');
    expect(before.toLowerCase()).not.toContain('hidden');
    for (const p of session.sim.store.world.player_potential) p.hiddenPotential = 100;
    expect(views()).toBe(before);
  });
});
