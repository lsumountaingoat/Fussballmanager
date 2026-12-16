import { LEAGUES } from '@fm/config';
import { matchCount, matchdayCount, type WorldTables } from '@fm/engine';

/** Prüft die laufende Saison im Speicher: Tore, Spielpläne, Pokal, Sperren (T-24). Leere Liste = alles in Ordnung. */
export function checkSeason(world: WorldTables, seasonId: number): string[] {
  const problems: string[] = [];
  const expect = (ok: boolean, message: string): void => void (ok || problems.push(message));
  const entries = new Map(world.competition_season.filter((s) => s.seasonId === seasonId).map((s) => [s.competitionSeasonId, s]));
  const competition = new Map(world.competition.map((c) => [c.competitionId, c]));
  const played = world.match.filter((m) => m.status === 'played');

  // Tore der Spieler = Tore der Spiele, je Verein und Wettbewerb.
  const balance = new Map<string, number>();
  const add = (club: number, comp: number, goals: number): void => void balance.set(`${club}:${comp}`, (balance.get(`${club}:${comp}`) ?? 0) + goals);
  for (const m of played) {
    const comp = entries.get(m.competitionSeasonId)!.competitionId;
    add(m.homeClubId, comp, m.homeGoals!);
    add(m.awayClubId, comp, m.awayGoals!);
  }
  for (const s of world.player_season_stats) {
    add(s.clubId, s.competitionId, -s.goals);
    expect(s.starts <= s.appearances, `Spieler ${s.playerId}: mehr Startelfeinsätze als Spiele`);
  }
  for (const [key, difference] of balance) expect(difference === 0, `Tore von Verein:Wettbewerb ${key} weichen um ${difference} ab`);

  const day = new Set<string>();
  for (const m of world.match) {
    for (const club of [m.homeClubId, m.awayClubId]) {
      expect(!day.has(`${club}:${m.matchDate}`), `Verein ${club} spielt am ${m.matchDate} zweimal`);
      day.add(`${club}:${m.matchDate}`);
    }
  }

  const stage = new Map(world.competition_stage.map((s) => [s.stageId, s]));
  for (const league of LEAGUES) {
    const id = world.competition.find((c) => c.key === league.key)!.competitionId;
    const games = world.match.filter((m) => entries.get(m.competitionSeasonId)?.competitionId === id && stage.get(m.stageId)!.type === 'table');
    if (games.length === 0) continue;
    const perClub = new Map<number, { home: number; all: number }>();
    for (const m of games) {
      for (const [club, home] of [[m.homeClubId, 1], [m.awayClubId, 0]] as const) {
        const c = perClub.get(club) ?? { home: 0, all: 0 };
        perClub.set(club, { home: c.home + home, all: c.all + 1 });
      }
    }
    const complete = !league.split || games.length === matchCount(league);
    expect(perClub.size === league.clubs, `${league.key}: ${perClub.size} Vereine im Spielplan`);
    if (complete) {
      expect(games.length === matchCount(league), `${league.key}: ${games.length} statt ${matchCount(league)} Spiele`);
      for (const [club, c] of perClub) {
        expect(c.all === matchdayCount(league), `${league.key}: Verein ${club} hat ${c.all} Spiele`);
        expect(Math.abs(c.home * 2 - c.all) <= 2, `${league.key}: Verein ${club} hat ${c.home} Heimspiele bei ${c.all} Spielen`);
      }
    }
  }
  for (const t of world.knockout_tie) {
    const games = world.match.filter((m) => m.tieId === t.tieId);
    expect(games.length === t.legs, `Duell ${t.tieId}: ${games.length} statt ${t.legs} Spiele`);
    expect((t.winnerClubId !== null) === games.every((m) => m.status === 'played'), `Duell ${t.tieId}: Sieger passt nicht zum Spielstand`);
  }
  for (const entry of entries.values()) {
    const c = competition.get(entry.competitionId)!;
    if (c.type === 'domestic_cup' && entry.status === 'completed') expect(entry.winnerClubId !== null, `${c.name}: kein Sieger`);
  }
  expect(new Set(world.player_injury.filter((i) => i.status === 'active').map((i) => i.playerId)).size === world.player_injury.filter((i) => i.status === 'active').length, 'Doppelte Verletzung');
  return problems;
}
