import { calendarConfig, type LeagueConfig } from '@fm/config';

/** Ein Duell. Verein A hat zuerst Heimrecht, der besser platzierte Verein B im entscheidenden Spiel. */
export interface PlayoffTie {
  readonly clubA: number;
  readonly clubB: number;
  readonly dates: readonly string[];
  readonly neutral: boolean;
}

export interface PlayoffRound { readonly name: string; readonly ties: readonly PlayoffTie[] }

const dates = calendarConfig.playoffDates;
const on = (year: number, days: readonly string[]): string[] => days.map((day) => `${year}-${day}`);

/** Erste Runde der Aufstiegsspiele. `standing` sind die Vereine nach Rang, `upperClub` der gefährdete Verein der oberen Liga. */
export function firstPlayoffRound(league: LeagueConfig, standing: readonly number[], upperClub: number | null, endYear: number): PlayoffRound | null {
  const { playoff } = league;
  if (!playoff) return null;
  const clubs = playoff.places.map((place) => standing[place - 1]!);
  if (playoff.mode === 'interTier') {
    if (upperClub === null) throw new Error(`${league.key}: Gegner aus der oberen Liga fehlt.`);
    return { name: 'Relegation', ties: [{ clubA: upperClub, clubB: clubs[0]!, dates: on(endYear, dates.interTier), neutral: false }] };
  }
  if (clubs.length === 6) {
    const [, , third, fourth, fifth, sixth] = clubs;
    // Ein einziges Spiel beim besser Platzierten. Die ersten beiden haben frei.
    return { name: 'Aufstiegsspiele 1. Runde', ties: [[third!, sixth!], [fourth!, fifth!]].map(([better, worse]) => ({ clubA: better!, clubB: worse!, dates: on(endYear, [dates.preliminary]), neutral: false })) };
  }
  return semifinals(clubs, endYear);
}

function semifinals(clubs: readonly number[], endYear: number): PlayoffRound {
  const [first, second, third, fourth] = clubs;
  return { name: 'Aufstiegsspiele Halbfinal', ties: [[fourth!, first!], [third!, second!]].map(([a, b]) => ({ clubA: a!, clubB: b!, dates: on(endYear, dates.semifinal), neutral: false })) };
}

/** Nächste Runde, sobald alle Duelle entschieden sind. null = die Aufstiegsspiele sind zu Ende. */
export function nextPlayoffRound(league: LeagueConfig, standing: readonly number[], previous: string, winners: readonly number[], endYear: number): PlayoffRound | null {
  const { playoff } = league;
  if (!playoff || playoff.mode === 'interTier' || previous === 'Aufstiegsspiele Final') return null;
  const rank = (club: number): number => standing.indexOf(club);
  if (previous === 'Aufstiegsspiele 1. Runde') {
    const waiting = playoff.places.slice(0, 2).map((place) => standing[place - 1]!);
    return semifinals([...waiting, ...[...winners].sort((a, b) => rank(a) - rank(b))], endYear);
  }
  if (playoff.winners === 2) return null;
  return { name: 'Aufstiegsspiele Final', ties: [{ clubA: winners[0]!, clubB: winners[1]!, dates: on(endYear, [dates.final]), neutral: true }] };
}
