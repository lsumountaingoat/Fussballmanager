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
  for (const entry of entries.values()) {
    const c = competition.get(entry.competitionId)!;
    if (c.type !== 'diamond_league' && c.type !== 'gold_league') continue;
    const stages = world.competition_stage.filter((x) => x.competitionSeasonId === entry.competitionSeasonId);
    const groups = stages.filter((x) => x.name.startsWith('Gruppe '));
    if (groups.length > 0) {
      expect(groups.length === 4, `${c.name}: ${groups.length} Gruppen`);
      for (const g of groups) {
        const clubs = world.stage_club.filter((x) => x.stageId === g.stageId);
        expect(clubs.length === 4, `${c.name} ${g.name}: ${clubs.length} Vereine`);
        expect(world.match.filter((m) => m.stageId === g.stageId).length === 12, `${c.name} ${g.name}: falsche Zahl Spiele`);
      }
      const inGroups = groups.flatMap((g) => world.stage_club.filter((x) => x.stageId === g.stageId).map((x) => x.clubId));
      expect(new Set(inGroups).size === 16, `${c.name}: Gruppen enthalten nicht 16 verschiedene Vereine`);
    }
    if (entry.status === 'completed') {
      expect(entry.winnerClubId !== null, `${c.name}: kein Sieger`);
      if (stages.length > 0) expect(groups.length === 4 && stages.some((x) => x.name === 'Final'), `${c.name}: Runden fehlen`);
    }
  }
  const diamond = world.competition.find((c) => c.type === 'diamond_league')!;
  const gold = world.competition.find((c) => c.type === 'gold_league')!;
  const both = [diamond, gold].map((c) => entries.size > 0 ? [...entries.values()].find((e) => e.competitionId === c.competitionId) : undefined);
  if (both[0] && both[1]) {
    const inEntry = (id: number) => world.competition_entry.filter((e) => e.competitionSeasonId === id && e.qualifiedVia !== 'qualifying_loser').map((e) => e.clubId);
    const a = new Set(inEntry(both[0].competitionSeasonId));
    expect(inEntry(both[1].competitionSeasonId).every((id) => !a.has(id)), 'Ein Verein ist für Diamond und Gold League gesetzt');
    expect(a.size === 18, `Diamond League: ${a.size} Teilnehmer statt 18`);
  }
  expect(new Set(world.player_injury.filter((i) => i.status === 'active').map((i) => i.playerId)).size === world.player_injury.filter((i) => i.status === 'active').length, 'Doppelte Verletzung');
  // Ereignisse: gespeicherte Antworten sind lesbar, abgeschlossene haben eine gültige Wahl, offene keinen Ausgang.
  for (const e of world.event) {
    let stored: { options?: { key: string }[]; fallback?: string } | null = null;
    try { stored = JSON.parse(e.options) as { options?: { key: string }[]; fallback?: string }; } catch { stored = null; }
    expect(stored !== null && Array.isArray(stored.options) && stored.options.some((o) => o.key === stored!.fallback), `Ereignis ${e.dedupeKey}: Antworten unlesbar`);
    if (e.status === 'open') expect(e.chosenOption === null && e.outcome === null, `Ereignis ${e.dedupeKey}: offen, aber mit Ausgang`);
    else expect(e.chosenOption !== null && (stored?.options ?? []).some((o) => o.key === e.chosenOption), `Ereignis ${e.dedupeKey}: Wahl ungültig`);
  }
  expect(world.club_rivalry.every((r) => r.clubAId < r.clubBId && r.intensity >= 1 && r.intensity <= 100), 'Rivalität ausserhalb der Grenzen');
  return problems;
}
