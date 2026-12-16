import { competitionConfig, COUNTRIES, worldConfig } from '@fm/config';
import { fixedMovement, leaguesOf } from '../competition/league-structure.ts';
import type { Rng } from '../core/rng.ts';
import type { ClubDraft } from './clubs.ts';
import type { WorldTables } from './model.ts';
import type { NameFactory } from './names.ts';
import { pickWeighted } from './talent-origin.ts';

interface Line { wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number }
const points = (l: Line): number => l.wins * competitionConfig.points.win + l.draws * competitionConfig.points.draw;

/** Simuliert eine Liga mit namenlosen Teams. Ergibt eine in sich stimmige Schlusstabelle, sortiert nach Rang. */
function simulateTable(strengths: readonly number[], roundRobins: number, rng: Rng): Line[] {
  const lines: Line[] = strengths.map(() => ({ wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 }));
  const goals = (expected: number): number => {
    let count = 0;
    for (let i = 0; i < 10; i++) if (rng.chance(expected / 10)) count += 1;
    return count;
  };
  const play = (home: number, away: number): void => {
    const diff = strengths[home]! - strengths[away]!;
    const hg = goals(Math.max(0.3, 1.5 + diff * 0.13));
    const ag = goals(Math.max(0.25, 1.2 - diff * 0.12));
    const h = lines[home]!;
    const a = lines[away]!;
    h.goalsFor += hg; h.goalsAgainst += ag; a.goalsFor += ag; a.goalsAgainst += hg;
    if (hg > ag) { h.wins += 1; a.losses += 1; } else if (hg < ag) { a.wins += 1; h.losses += 1; } else { h.draws += 1; a.draws += 1; }
  };
  for (let round = 0; round < roundRobins; round++) {
    for (let i = 0; i < strengths.length; i++) for (let j = i + 1; j < strengths.length; j++) if ((i + j + round) % 2 === 0) play(i, j); else play(j, i);
  }
  return lines.sort((a, b) => points(b) - points(a) || b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor);
}

const power = (value: number, exponent: number): number => {
  let result = 1;
  for (let i = 0; i < exponent; i++) result *= value;
  return result;
};

/**
 * Vorgeschichte: Schlusstabellen 2025/26, die zu den heutigen Ligen passen, dazu Titel seit 1996 nach Reputation,
 * Auf- und Abstiege, Legenden und Länderkoeffizienten.
 */
export function createHistory(world: WorldTables, drafts: readonly ClubDraft[], startYear: number, names: NameFactory, rng: Rng): void {
  const previous = startYear - 1;
  const club = new Map(world.club.map((c) => [c.clubId, c]));
  const competition = new Map(world.competition.map((c) => [c.key, c.competitionId]));
  const seasonOf = (key: string): (typeof world.competition_season)[number] => world.competition_season.find((s) => s.competitionId === competition.get(key) && s.seasonId === previous)!;
  const honour = (clubId: number, seasonYear: number, type: string, competitionKey: string | null, description: string): void => {
    world.club_honour.push({ honourId: world.club_honour.length + 1, clubId, seasonYear, type, competitionId: competitionKey ? competition.get(competitionKey)! : null, description });
  };
  const label = (year: number): string => `${year}/${String((year + 1) % 100).padStart(2, '0')}`;
  const weighted = (pool: readonly ClubDraft[], exponent: number, year: number): ClubDraft =>
    pickWeighted(new Map(pool.filter((d) => club.get(d.clubId)!.foundedYear + 5 < year).map((d) => [d, power(club.get(d.clubId)!.reputation / 50, exponent)])), rng);

  for (const country of COUNTRIES) {
    const leagues = leaguesOf(country);
    const groups = [...leagues.map((l) => drafts.filter((d) => d.league?.key === l.key)), drafts.filter((d) => d.country === country && d.league === null)].map((g) => [...g].sort((a, b) => b.strength - a.strength));

    // Rückwärts: Wer ist diesen Sommer zwischen Liga i und i+1 gewechselt?
    const relegated: ClubDraft[][] = [];
    const promoted: ClubDraft[][] = [];
    leagues.forEach((league, i) => {
      const count = fixedMovement(league).down;
      const lowerHalf = groups[i]!.slice(Math.floor(groups[i]!.length / 2));
      const upperPart = groups[i + 1]!.filter((d) => !promoted[i - 1]?.includes(d) && !relegated[i - 1]?.includes(d));
      promoted[i] = rng.shuffle(lowerHalf.filter((d) => !relegated[i - 1]?.includes(d))).slice(0, count);
      relegated[i] = rng.shuffle(upperPart.slice(0, Math.max(count, Math.ceil(upperPart.length * 0.6)))).slice(0, count);
    });

    leagues.forEach((league, i) => {
      const cameUp = promoted[i]!;
      const wentDown = relegated[i]!;
      const wentUp = i > 0 ? promoted[i - 1]! : [];
      const cameDown = i > 0 ? relegated[i - 1]! : [];
      const stayed = groups[i]!.filter((d) => !cameUp.includes(d) && !cameDown.includes(d));
      const table = simulateTable(Array.from({ length: league.clubs }, () => rng.normal() * 2.4), league.roundRobins, rng);

      const order: (ClubDraft | undefined)[] = Array.from({ length: league.clubs });
      const up = rng.shuffle(wentUp);
      for (let p = 0; p < league.directPromotion; p++) order[p] = up.shift()!;
      for (const winner of up) {
        const free = league.playoff!.places.map((place) => place - 1).filter((p) => !order[p]);
        order[rng.pick(free)] = winner;
      }
      rng.shuffle(wentDown).forEach((d, p) => (order[league.clubs - 1 - p] = d));
      const rest = stayed.map((d) => ({ d, s: d.strength + rng.normal() * 1.6 })).sort((a, b) => b.s - a.s).map((x) => x.d);
      for (let p = 0; p < order.length; p++) order[p] ??= rest.shift()!;

      const season = seasonOf(league.key);
      season.winnerClubId = order[0]!.clubId;
      order.forEach((d, p) => {
        const line = table[p]!;
        const outcome = wentUp.includes(d!) ? 'promoted' : wentDown.includes(d!) ? 'relegated' : p === 0 ? 'champion' : 'stayed';
        world.final_standing.push({ competitionSeasonId: season.competitionSeasonId, clubId: d!.clubId, position: p + 1, matchesPlayed: line.wins + line.draws + line.losses, ...line, points: points(line), outcome });
        world.competition_entry.push({ competitionSeasonId: season.competitionSeasonId, clubId: d!.clubId, qualifiedVia: 'membership' });
      });
      const name = world.league.find((l) => l.key === league.key)!.name;
      honour(order[0]!.clubId, previous, 'league_title', league.key, `Meister der ${name} ${label(previous)}`);
      for (const d of wentUp) honour(d.clubId, previous, 'promotion', league.key, `Aufstieg aus der ${name} ${label(previous)}`);
      if (i === leagues.length - 1) for (const d of cameUp) honour(d.clubId, previous, 'promotion', league.key, `Aufstieg in die ${name} ${label(previous)}`);
      for (const d of wentDown) honour(d.clubId, previous, 'relegation', league.key, `Abstieg aus der ${name} ${label(previous)}`);
    });

    // Frühere Titel: stark an die Reputation gebunden, kleine Vereine fast nie.
    const topName = world.league.find((l) => l.key === leagues[0]!.key)!.name;
    const cupKey = `${country}-cup`;
    const cupName = world.competition.find((c) => c.key === cupKey)!.name;
    const contenders = [...groups[0]!, ...groups[1]!];
    for (let year = worldConfig.historyFromSeason; year < startYear; year++) {
      if (year < previous) honour(weighted(contenders, worldConfig.titleWeightExponent + 6, year).clubId, year, 'league_title', leagues[0]!.key, `Meister der ${topName} ${label(year)}`);
      const cupWinner = weighted(contenders, worldConfig.titleWeightExponent, year);
      honour(cupWinner.clubId, year, 'cup', cupKey, `Sieger ${cupName} ${label(year)}`);
      if (year === previous) seasonOf(cupKey).winnerClubId = cupWinner.clubId;
    }
    for (const d of groups.flat()) {
      if (!rng.chance(0.6)) continue;
      const legend = names.next(country);
      const from = rng.int(Math.max(club.get(d.clubId)!.foundedYear + 5, 1955), 2005);
      honour(d.clubId, from, 'legend', null, `Vereinslegende ${legend.first} ${legend.last}, ${rng.int(240, 520)} Spiele ab ${from}`);
    }
    for (const season of world.season.filter((s) => s.seasonId < startYear)) {
      world.country_coefficient.push({ countryId: world.country.find((c) => c.key === country)!.countryId, seasonId: season.seasonId, points: Math.round((worldConfig.countries[country].coefficient + rng.normal() * 1.5) * 10) / 10 });
    }
  }
  const elite = drafts.filter((d) => d.league?.tier === 1);
  for (let year = worldConfig.historyFromSeason; year < startYear; year++) {
    const diamond = weighted(elite, worldConfig.titleWeightExponent + 10, year);
    const gold = weighted(elite.filter((d) => d !== diamond), worldConfig.titleWeightExponent, year);
    honour(diamond.clubId, year, 'diamond_league', 'diamond-league', `Sieger Diamond League ${label(year)}`);
    honour(gold.clubId, year, 'gold_league', 'gold-league', `Sieger Gold League ${label(year)}`);
    if (year === previous) {
      seasonOf('diamond-league').winnerClubId = diamond.clubId;
      seasonOf('gold-league').winnerClubId = gold.clubId;
    }
  }
  // Teilnehmer der neuen Saison in Liga und Pokal.
  for (const season of world.competition_season.filter((s) => s.seasonId === startYear)) {
    const c = world.competition.find((x) => x.competitionId === season.competitionId)!;
    const members = world.club.filter((x) => (c.type === 'league' ? x.leagueId === c.leagueId : c.type === 'domestic_cup' && x.countryId === c.countryId && x.leagueId !== null));
    for (const m of members) world.competition_entry.push({ competitionSeasonId: season.competitionSeasonId, clubId: m.clubId, qualifiedVia: 'membership' });
  }
}
