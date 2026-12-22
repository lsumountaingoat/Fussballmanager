import { describe, expect, it } from 'vitest';
import { FORMATION_SLOTS, FORMATIONS, matchConfig } from '@fm/config';
import { assign, createRng, LiveMatch, selectLineup, simulateMatch, type MatchInput, type MatchResult, type MatchTeam } from '@fm/engine';
import { createPlayer, createTeam, NEUTRAL_TACTIC } from '../../../tools/lib/teams.ts';

const pool = (strength: number, tactic = {}, team: Partial<MatchTeam> = {}): MatchTeam[] => Array.from({ length: 10 }, (_, i) => createTeam(strength * 100 + i, strength, tactic, team));
const play = (home: readonly MatchTeam[], away: readonly MatchTeam[], count: number, neutral = false, key = 'test'): MatchResult[] =>
  Array.from({ length: count }, (_, i) => simulateMatch({ home: home[i % home.length]!, away: away[(i * 3 + 1) % away.length]!, neutral, rng: createRng(key, i), detailed: true }));
const share = (results: readonly MatchResult[], test: (difference: number) => boolean): number => (100 * results.filter((r) => test(r.homeGoals - r.awayGoals)).length) / results.length;

const even = play(pool(62), pool(62), 2000);

describe('Resultate (T-30 bis T-34, T-37)', () => {
  it('gleich starke Teams schiessen 2.4 bis 3.0 Tore pro Spiel', () => {
    const goals = even.reduce((sum, r) => sum + r.homeGoals + r.awayGoals, 0) / even.length;
    expect(goals).toBeGreaterThan(2.4);
    expect(goals).toBeLessThan(3);
  });
  it('Heimsieg, Remis und Auswärtssieg liegen bei etwa 42, 27 und 31 Prozent', () => {
    for (const [actual, target] of [[share(even, (d) => d > 0), 42], [share(even, (d) => d === 0), 27], [share(even, (d) => d < 0), 31]] as const) expect(Math.abs(actual - target)).toBeLessThan(4);
  });
  it('10 Overall mehr gewinnt meistens, aber nicht immer', () => {
    const results = play(pool(70), pool(60), 1500, true);
    const favourite = share(results, (d) => d > 0);
    const underdog = share(results, (d) => d < 0);
    expect(favourite).toBeGreaterThan(60);
    expect(favourite).toBeLessThan(75);
    expect(underdog).toBeGreaterThan(8);
    expect(underdog).toBeLessThan(18);
  });
  it('hohe Chemie bringt mindestens 6 Punkte pro Saison', () => {
    const points = (chemistry: number): number => play(pool(62, {}, { chemistry }), pool(62), 1500, true).reduce((sum, r) => sum + (r.homeGoals > r.awayGoals ? 3 : r.homeGoals === r.awayGoals ? 1 : 0), 0) / 1500;
    expect(38 * (points(90) - points(30))).toBeGreaterThan(6);
  });
  it('gute Taktik hilft einem schwächeren Kader deutlich, garantiert aber nichts', () => {
    const { instructions } = NEUTRAL_TACTIC;
    const clever = pool(60, { style: 'counter', mentality: 'defensive', instructions: { ...instructions, defensiveLine: 35, directness: 70 } }, { chemistry: 85, familiarity: 90 });
    const naive = pool(66, { style: 'gegenpressing', mentality: 'veryAttacking', instructions: { ...instructions, pressing: 90, defensiveLine: 85 } }, { chemistry: 30, familiarity: 20 });
    const withTactics = play(clever, naive, 1200, true);
    const without = play(pool(60), pool(66), 1200, true);
    expect(share(withTactics, (d) => d > 0)).toBeGreaterThan(share(without, (d) => d > 0) + 6);
    expect(share(withTactics, (d) => d < 0)).toBeGreaterThan(25);
  });
});

describe('Spielablauf', () => {
  it('Tore, Karten und Minuten der Spieler passen zum Resultat', () => {
    for (const r of even.slice(0, 600)) {
      const clubs = [...new Set(r.players.map((p) => p.clubId))];
      const goals = (club: number): number => r.players.filter((p) => p.clubId === club).reduce((sum, p) => sum + p.goals, 0);
      expect(goals(clubs[0]!)).toBe(r.homeGoals);
      expect(goals(clubs[1]!)).toBe(r.awayGoals);
      expect(r.events.filter((e) => e.type === 'goal' || e.type === 'penalty_goal')).toHaveLength(r.homeGoals + r.awayGoals);
      for (const club of clubs) {
        const lines = r.players.filter((p) => p.clubId === club);
        expect(lines.filter((p) => p.started)).toHaveLength(11);
        expect(lines.length).toBeLessThanOrEqual(11 + matchConfig.maxSubstitutions);
        expect(lines.reduce((sum, p) => sum + p.minutes, 0)).toBeLessThanOrEqual(11 * 90);
        for (const p of lines) {
          expect(p.rating).toBeGreaterThanOrEqual(1);
          expect(p.rating).toBeLessThanOrEqual(10);
          expect(p.assists + p.goals).toBeLessThan(10);
          if (p.sentOff !== 'no') expect(p.minutes).toBeLessThanOrEqual(90);
        }
      }
      expect(r.stats.home.possession + r.stats.away.possession).toBe(100);
      expect(r.stats.home.shotsOnTarget).toBeGreaterThanOrEqual(r.homeGoals);
      expect(r.stats.home.shots).toBeGreaterThanOrEqual(r.stats.home.shotsOnTarget);
    }
  });
  it('gleicher Zufall ergibt exakt dasselbe Spiel', () => {
    const teams = [pool(62)[0]!, pool(62)[1]!] as const;
    const run = (): MatchResult => simulateMatch({ home: teams[0], away: teams[1], neutral: false, rng: createRng('gleich', 1), detailed: true });
    expect(run()).toEqual(run());
  });
  it('K.-o.-Spiele haben immer einen Sieger, wenn nötig im Elfmeterschiessen', () => {
    const teams = pool(62);
    let extraTime = 0;
    let shootouts = 0;
    for (let i = 0; i < 500; i++) {
      const r = simulateMatch({ home: teams[i % 10]!, away: teams[(i + 1) % 10]!, neutral: true, rng: createRng('ko', i), detailed: false, decider: { homeBefore: 0, awayBefore: 0 } });
      if (r.extraTime) extraTime += 1;
      if (r.homeGoals !== r.awayGoals) { expect(r.penalties).toBeNull(); continue; }
      expect(r.extraTime).toBe(true);
      shootouts += 1;
      expect(r.penalties!.home).not.toBe(r.penalties!.away);
    }
    expect(extraTime).toBeGreaterThan(80);
    expect(shootouts).toBeGreaterThan(30);
    expect(shootouts).toBeLessThan(extraTime);
  });
  it('im Rückspiel zählt das Hinspiel', () => {
    const teams = pool(62);
    for (let i = 0; i < 300; i++) {
      const r = simulateMatch({ home: teams[0]!, away: teams[1]!, neutral: false, rng: createRng('rueck', i), detailed: false, decider: { homeBefore: 0, awayBefore: 1 } });
      if (r.penalties) expect(r.homeGoals).toBe(r.awayGoals + 1);
      else expect(r.homeGoals).not.toBe(r.awayGoals + 1);
    }
  });
  it('Eingriffe während des Spiels halten sich an die Regeln', () => {
    const home = createTeam(1, 62, {}, { aiCoach: false });
    const input: MatchInput = { home, away: createTeam(2, 62), neutral: false, rng: createRng('eingriff'), detailed: true };
    const match = new LiveMatch(input);
    for (let i = 0; i < 20; i++) match.playMinute();
    expect(match.minute).toBe(20);
    const on = (i: number): number => home.lineup[i]!.player.playerId;
    for (let i = 0; i < 5; i++) expect(match.substitute('home', on(i + 1), home.bench[i + 1]!.playerId)).toBe(true);
    expect(match.substitute('home', on(7), home.bench[7]!.playerId), 'sechster Wechsel').toBe(false);
    expect(match.substitute('home', on(1), home.bench[8]!.playerId), 'schon draussen').toBe(false);
    match.changeTactic('home', { mentality: 'veryAttacking' });
    while (!match.finished) match.playMinute();
    const line = match.result().players.find((p) => p.playerId === on(1))!;
    expect(line.minutes).toBe(20);
    expect(match.events.filter((e) => e.type === 'substitution' && e.clubId === 1)).toHaveLength(5);
  });
  it('ein Platzverweis schwächt das Team', () => {
    const ten = pool(62).map((t) => ({ ...t, lineup: t.lineup.filter((_, i) => i !== 6) }));
    expect(share(play(ten, pool(62), 800, true), (d) => d > 0)).toBeLessThan(share(play(pool(62), pool(62), 800, true), (d) => d > 0) - 5);
  });
});

describe('KI-Aufstellung', () => {
  it('findet die beste Verteilung', () => {
    expect(assign([[1, 2, 3], [2, 4, 6], [3, 6, 9]])).toEqual([2, 1, 0]);
    expect(assign([[5, 1, 9, 9], [1, 5, 9, 2]])).toEqual([1, 0]);
  });
  it('besetzt jede Formation vollständig und mit einem Torwart', () => {
    const squad = [...createTeam(1, 60).lineup.map((l) => l.player), ...createTeam(2, 58).lineup.map((l) => l.player)];
    for (const formation of FORMATIONS) {
      const { lineup, bench } = selectLineup({ players: squad, formation, rotation: 50, importance: 1, rng: createRng('aufstellung', formation) });
      expect(lineup.map((l) => l.position)).toEqual([...FORMATION_SLOTS[formation]]);
      expect(new Set([...lineup.map((l) => l.player.playerId), ...bench.map((p) => p.playerId)]).size).toBe(lineup.length + bench.length);
      expect(lineup[0]!.player.primary).toBe('TW');
      expect(bench.length).toBeLessThanOrEqual(matchConfig.benchSize);
    }
  });
  it('schont müde Stammspieler eher gegen schwache Gegner', () => {
    const tired = createTeam(1, 64).lineup.map((l) => ({ ...l.player, fitness: 70 }));
    const fresh = createTeam(2, 58).lineup.map((l) => l.player);
    const rested = (importance: number): number => {
      let count = 0;
      for (let i = 0; i < 40; i++) count += selectLineup({ players: [...tired, ...fresh], formation: '4-4-2', rotation: 70, importance, rng: createRng('rotation', i) }).lineup.filter((l) => fresh.includes(l.player)).length;
      return count;
    };
    expect(rested(0.3)).toBeGreaterThan(rested(1));
  });
  it('stellt nie einen Feldspieler ins Tor, solange ein Torwart da ist', () => {
    const keeper = createPlayer('TW', 40);
    const squad = [keeper, ...createTeam(1, 75).lineup.map((l) => l.player).filter((p) => p.primary !== 'TW'), createPlayer('ST', 80)];
    expect(selectLineup({ players: squad, formation: '4-4-2', rotation: 50, importance: 1, rng: createRng('tor') }).lineup[0]!.player).toBe(keeper);
  });
});

describe('Live-Ansicht (T-60)', () => {
  it('die Momentaufnahme zeigt Spielfeld, Bank, Wechsel und Zwischenstand', () => {
    const home = createTeam(1, 62, {}, { aiCoach: false });
    const match = new LiveMatch({ home, away: createTeam(2, 62), neutral: false, rng: createRng('ansicht'), detailed: true });
    const start = match.snapshot();
    expect(start.home.onPitch).toHaveLength(11);
    expect(start.home.bench.length).toBe(home.bench.length);
    expect(start.home.substitutionsLeft).toBe(matchConfig.maxSubstitutions);
    for (let i = 0; i < 30; i++) match.playMinute();
    const out = home.lineup[3]!.player.playerId;
    expect(match.substitute('home', out, home.bench[2]!.playerId)).toBe(true);
    const after = match.snapshot();
    expect(after.minute).toBe(30);
    expect(after.home.substitutionsLeft).toBe(matchConfig.maxSubstitutions - 1);
    expect(after.home.onPitch.some((p) => p.playerId === out)).toBe(false);
    expect(after.home.onPitch.some((p) => p.playerId === home.bench[2]!.playerId)).toBe(true);
    expect(after.home.bench.some((p) => p.playerId === home.bench[2]!.playerId)).toBe(false);
    expect(after.home.onPitch.every((p) => p.fitness <= 100 && p.fitness >= 0)).toBe(true);
    expect(after.score).toEqual(match.score);
  });
  it('der Co-Trainer lässt sich ein- und ausschalten', () => {
    const run = (coach: boolean): number => {
      let count = 0;
      for (let i = 0; i < 20; i++) {
        const match = new LiveMatch({ home: createTeam(1, 62, {}, { aiCoach: !coach }), away: createTeam(2, 62, {}, { aiCoach: false }), neutral: false, rng: createRng('coach', i), detailed: true });
        match.setAiCoach('home', coach);
        while (!match.finished) match.playMinute();
        count += match.events.filter((e) => e.type === 'substitution' && e.clubId === 1).length;
      }
      return count;
    };
    // Verletzte werden auch ohne Co-Trainer ersetzt, aber er wechselt deutlich mehr.
    expect(run(true)).toBeGreaterThan(run(false) + 20);
  });
});
