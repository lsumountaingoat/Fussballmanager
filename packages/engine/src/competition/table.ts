import { competitionConfig } from '@fm/config';

export interface PlayedMatch { readonly homeClubId: number; readonly awayClubId: number; readonly homeGoals: number; readonly awayGoals: number }

export interface TableRow {
  readonly clubId: number;
  position: number;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

/** Tabelle aus Resultaten. Reihenfolge: Punkte, Tordifferenz, Tore, Siege. Zuletzt die Vereinsnummer, damit es nie zwei gleiche Ränge gibt. */
export function computeTable(clubIds: readonly number[], matches: Iterable<PlayedMatch>): TableRow[] {
  const rows = new Map(clubIds.map((clubId): [number, TableRow] => [clubId, { clubId, position: 0, matchesPlayed: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }]));
  const add = (row: TableRow | undefined, scored: number, conceded: number): void => {
    if (!row) return;
    row.matchesPlayed += 1;
    row.goalsFor += scored;
    row.goalsAgainst += conceded;
    if (scored > conceded) row.wins += 1; else if (scored === conceded) row.draws += 1; else row.losses += 1;
  };
  for (const m of matches) {
    add(rows.get(m.homeClubId), m.homeGoals, m.awayGoals);
    add(rows.get(m.awayClubId), m.awayGoals, m.homeGoals);
  }
  const { win, draw, loss } = competitionConfig.points;
  const table = [...rows.values()];
  for (const r of table) r.points = r.wins * win + r.draws * draw + r.losses * loss;
  table.sort((a, b) => b.points - a.points || b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor || b.wins - a.wins || a.clubId - b.clubId);
  table.forEach((r, i) => (r.position = i + 1));
  return table;
}
