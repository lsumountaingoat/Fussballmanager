import {
  CLUB_STRATEGIES, competitionConfig, financeConfig, COUNTRIES, COUNTRY_START, matchConfig, NATIONS, worldConfig, type ClubStrategy, type CountryKey, type LeagueConfig,
} from '@fm/config';
import { leaguesOf } from '../competition/league-structure.ts';
import type { Rng } from '../core/rng.ts';
import { roundMoney } from '../market/valuation.ts';
import { agree, agreeFrench, CLUB_COLORS, CLUB_PATTERNS, PLACE_PARTS, REGIONS, STADIUM_PATTERNS, STADIUM_WORDS, type PlaceStyle } from './data/places.ts';
import { isReservedPlace, normalizeName } from './data/reserved-names.ts';
import type { ClubRow, StadiumRow, WorldTables } from './model.ts';
import { budgets, expectedRevenue, financeStatus, incomeKey, leagueReputationOf, weeklyUpkeep, type ClubEconomy, type Upkeep } from '../finance/finance.ts';
import { pickWeighted, talentIndex } from './talent-origin.ts';

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const score = (value: number): number => Math.round(clamp(value, 1, 100));

/** Interne Angaben zu einem Verein, die nur während der Erzeugung gebraucht werden. */
export interface ClubDraft {
  readonly clubId: number;
  readonly country: CountryKey;
  readonly regionId: number;
  readonly town: string;
  /** null = Reservepool */
  readonly league: LeagueConfig | null;
  /** Ziel für den mittleren Overall des Kaders. */
  readonly strength: number;
  readonly strategy: ClubStrategy;
  readonly wageFactor: number;
  readonly domesticShare: number;
  readonly youthLevel: number;
}

const CONTINENT: Record<string, string> = { west_europe: 'Europa', east_europe: 'Europa', scandinavia: 'Europa', south_america: 'Südamerika', north_america: 'Nordamerika', africa: 'Afrika', asia: 'Asien' };

/** Länder, Regionen, Saisons, Ligen und Wettbewerbe. */
export function createFrame(world: WorldTables, startYear: number): void {
  const withLeagues = new Set<string>(COUNTRIES);
  NATIONS.forEach((nation, i) => {
    const index = talentIndex(nation);
    const start = withLeagues.has(nation.key) ? COUNTRY_START[nation.key as CountryKey] : undefined;
    world.country.push({
      countryId: i + 1, key: nation.key, name: nation.name, code: nation.code, continent: CONTINENT[nation.region]!, hasLeagues: start ? 1 : 0, scoutingRegion: nation.region,
      reputation: start?.internationalReputation ?? score(index * 90 + 5), footballQuality: score(index * 100), youthDevelopmentQuality: start?.youthDevelopment ?? score(index * 80 + 10),
      financialStrength: start?.financialStrength ?? score(index * 50 + 15),
    });
  });
  for (let year = startYear - competitionConfig.international.coefficientSeasons; year <= startYear; year++) {
    world.season.push({ seasonId: year, startDate: `${year}-07-01`, endDate: `${year + 1}-06-30`, status: year === startYear ? 'active' : 'completed' });
  }
  let leagueId = 0;
  let competitionId = 0;
  for (const country of COUNTRIES) {
    const start = COUNTRY_START[country];
    const countryId = countryIdOf(world, country);
    for (const region of REGIONS[country]) {
      world.region.push({ regionId: world.region.length + 1, countryId, name: region.name, population: region.population * 1000, youthTalentFactor: region.talent, regionalReputation: score(region.talent * 60) });
    }
    leaguesOf(country).forEach((league, i) => {
      const s = start.leagues[i]!;
      leagueId += 1;
      world.league.push({ leagueId, key: league.key, countryId, name: s.name, divisionLevel: league.tier, reputation: s.reputation, financialLevel: s.financialLevel });
      world.competition.push({ competitionId: ++competitionId, key: league.key, name: s.name, type: 'league', countryId, leagueId, reputation: s.reputation });
    });
    world.competition.push({ competitionId: ++competitionId, key: `${country}-cup`, name: start.cupName, type: 'domestic_cup', countryId, leagueId: null, reputation: Math.round(start.internationalReputation * 0.8) });
  }
  world.competition.push({ competitionId: ++competitionId, key: 'diamond-league', name: 'Diamond League', type: 'diamond_league', countryId: null, leagueId: null, reputation: 100 });
  world.competition.push({ competitionId: ++competitionId, key: 'gold-league', name: 'Gold League', type: 'gold_league', countryId: null, leagueId: null, reputation: 82 });
  for (const season of [startYear - 1, startYear]) {
    for (const c of world.competition) {
      world.competition_season.push({ competitionSeasonId: world.competition_season.length + 1, competitionId: c.competitionId, seasonId: season, winnerClubId: null, status: season === startYear ? 'upcoming' : 'completed' });
    }
  }
}

export const countryIdOf = (world: WorldTables, key: string): number => world.country.find((c) => c.key === key)!.countryId;

/** Erfundener Ort, der weder real bekannt noch in dieser Welt schon vergeben ist. */
function createTown(style: PlaceStyle, used: Set<string>, rng: Rng): string {
  const parts = PLACE_PARTS[style];
  for (;;) {
    const drawn = rng.pick(parts.start);
    const end = agree(drawn, rng.pick(parts.end));
    const start = style === 'chfr' ? agreeFrench(drawn, end) : drawn;
    const spaced = style === 'es' && rng.chance(0.5);
    const town = spaced ? `${start} ${end[0]!.toUpperCase()}${end.slice(1)}` : start + (start.at(-1) === end[0] ? end.slice(1) : end);
    if (isReservedPlace(town) || used.has(normalizeName(town))) continue;
    used.add(normalizeName(town));
    return town;
  }
}

function clubType(tier: number | null, strength: number, leagueMean: number): string {
  if (tier === null) return 'amateur';
  const above = strength - leagueMean;
  if (tier === 1) return above > 3.5 ? 'globalTop' : above > 2 ? 'nationalTop' : above > 0.8 ? 'internationalParticipant' : above > -1.5 ? 'ambitiousFirstDivision' : 'averageFirstDivision';
  if (tier === 2) return above > 2.5 ? 'climber' : 'secondDivision';
  return 'lowerTraditional';
}

function pickStrategy(tier: number | null, above: number, rng: Rng): ClubStrategy {
  const weights: Record<ClubStrategy, number> = { trainingClub: 22, thrifty: 24, ambitious: 18, traditional: 24, wealthy: 8, international: 4 };
  if (tier === 1 && above > 2) Object.assign(weights, { international: 45, wealthy: 35, thrifty: 2, trainingClub: 8 });
  else if (tier === 1) Object.assign(weights, { international: 8, wealthy: 10 });
  else if (above > 1.5) Object.assign(weights, { ambitious: 45 });
  if (tier === null || tier >= 3) Object.assign(weights, { international: 0, wealthy: tier === null ? 0 : 3 });
  return pickWeighted(new Map(CLUB_STRATEGIES.map((s) => [s, weights[s]])), rng);
}

const AI_PROFILE: Record<ClubStrategy, readonly [transfer: number, wages: number, youth: number, ambition: number, risk: number, finance: number, rotation: number, age: number]> = {
  trainingClub: [45, 70, 92, 35, 55, 20, 65, 22],
  thrifty: [25, 90, 55, 35, 35, 12, 45, 25],
  ambitious: [72, 50, 45, 85, 65, 60, 45, 26],
  traditional: [50, 60, 55, 55, 45, 45, 40, 27],
  wealthy: [90, 25, 30, 90, 60, 75, 55, 26],
  international: [80, 45, 55, 88, 60, 50, 70, 25],
};

/** Alle Vereine mit Stadion, Einrichtungen, Charakter und Rivalen. */
export function createClubs(world: WorldTables, worldSeed: string, rng: Rng): ClubDraft[] {
  const drafts: ClubDraft[] = [];
  /** Weltweit eindeutig, sonst gäbe es «FC Eichberg» in Deutschland und der Schweiz. */
  const towns = new Set<string>();
  for (const country of COUNTRIES) {
    const start = COUNTRY_START[country];
    const countryId = countryIdOf(world, country);
    const regions = world.region.filter((r) => r.countryId === countryId);
    const regionWeights = new Map(regions.map((r) => [r, Math.sqrt(r.population)]));
    const leagues: (LeagueConfig | null)[] = [...leaguesOf(country), null];

    for (const league of leagues) {
      const settings = league ? start.leagues[league.tier - 1]! : start.reserve;
      const count = league?.clubs ?? competitionConfig.reserveClubsPerCountry;
      const raw = Array.from({ length: count }, () => clamp(rng.normal(), -2, 2.4));
      const mean = raw.reduce((a, b) => a + b, 0) / count;
      const leagueId = league ? world.league.find((l) => l.key === league.key)!.leagueId : null;

      for (const value of raw.sort((a, b) => b - a)) {
        const clubId = world.club.length + 1;
        const above = (value - mean) * worldConfig.clubStrengthSpread;
        const strength = settings.overall + above;
        const region = pickWeighted(regionWeights, rng);
        const style = REGIONS[country].find((r) => r.name === region.name)!.style ?? (country === 'england' ? 'en' : country === 'germany' ? 'de' : country === 'spain' ? 'es' : 'chde');
        const town = createTown(style, towns, rng);
        const strategy = pickStrategy(league?.tier ?? null, above, rng);
        const profile = AI_PROFILE[strategy];
        const reputation = score(settings.reputation + above * 3.2 + (strategy === 'traditional' ? 4 : 0));
        const [minCapacity, maxCapacity] = settings.capacity;
        const size = clamp((value + 2) / 4.4 + rng.normal() * 0.12 + (strategy === 'traditional' ? 0.12 : 0), 0, 1);
        const capacity = Math.round((minCapacity + (maxCapacity - minCapacity) * size * size) / 100) * 100;
        const [primary, secondary] = rng.pick(CLUB_COLORS);
        const formation = rng.pick(matchConfig.formations);
        const formatTown = (pattern: string): string => pattern.replace('{p}', town);
        const financialStrength = score(settings.financialLevel + above * 3 + (strategy === 'wealthy' ? 8 : strategy === 'thrifty' ? 3 : 0));
        const facility = (focus: number): number => Math.round(clamp(1 + reputation / 13 + focus + rng.normal() * 0.8, 1, 10));
        const youthLevel = facility(strategy === 'trainingClub' ? 2 : 0);
        const word = rng.pick(STADIUM_WORDS[style]);

        world.club.push({
          clubId, name: formatTown(rng.pickFront(CLUB_PATTERNS[style])), shortName: normalizeName(town).replaceAll(' ', '').slice(0, 3).toUpperCase(), countryId, regionId: region.regionId, leagueId,
          foundedYear: rng.int(1878, league && league.tier <= 2 ? 1935 : 1962), primaryColor: primary, secondaryColor: secondary, crestSeed: `${worldSeed}:${clubId}`,
          clubType: clubType(league?.tier ?? null, strength, settings.overall), philosophy: strategy, reputation, fanbaseSize: Math.round((capacity * (1.5 + rng.next() * 3)) / 100) * 100,
          financialStrength, ambition: score(profile[3] + rng.normal() * 8), preferredFormation: formation, playingStyle: rng.pick(matchConfig.styles), captainId: null,
        });
        world.stadium.push({
          stadiumId: clubId, clubId, name: formatTown(rng.pick(STADIUM_PATTERNS[style])).replace('{w}', word), capacity, condition: score(40 + reputation * 0.5 + rng.normal() * 10),
          atmosphere: score(45 + reputation * 0.3 + (strategy === 'traditional' ? 12 : 0) + rng.normal() * 8), ticketPrice: Math.round(8 + reputation * 0.55),
        });
        const levels = { youthAcademy: youthLevel, scoutingNetwork: facility(strategy === 'trainingClub' ? 1 : 0), trainingCentre: facility(0), medical: facility(-0.5), coachingStaff: facility(0), stadium: facility(0) };
        for (const [facilityType, level] of Object.entries(levels)) world.club_facility.push({ clubId, facilityType, level, upgradeReadyDate: null });
        const jitter = (i: number): number => Math.round(clamp(profile[i]! + rng.normal() * 7, 0, 100));
        world.club_ai_profile.push({
          clubId, strategy, transferAggressiveness: jitter(0), wageDiscipline: jitter(1), youthFocus: jitter(2), shortTermAmbition: jitter(3), tacticalRisk: jitter(4), financialRisk: jitter(5), squadRotation: jitter(6), preferredAge: profile[7],
        });
        drafts.push({ clubId, country, regionId: region.regionId, town, league, strength, strategy, wageFactor: settings.wageFactor, domesticShare: settings.domesticShare, youthLevel });
      }
    }
  }
  makeShortNamesUnique(world);
  createRivalries(world, drafts, rng);
  return drafts;
}

function makeShortNamesUnique(world: WorldTables): void {
  const used = new Map<number, Set<string>>();
  for (const club of world.club) {
    const taken = used.get(club.countryId) ?? used.set(club.countryId, new Set()).get(club.countryId)!;
    const letters = normalizeName(club.name).replaceAll(' ', '').toUpperCase();
    let code = club.shortName;
    for (let i = 0; taken.has(code); i++) code = club.shortName.slice(0, 2) + (letters[3 + i] ?? String(i % 10));
    club.shortName = code;
    taken.add(code);
  }
}

function createRivalries(world: WorldTables, drafts: readonly ClubDraft[], rng: Rng): void {
  const seen = new Set<string>();
  const add = (a: ClubDraft, b: ClubDraft, origin: string, intensity: number): void => {
    const [x, y] = a.clubId < b.clubId ? [a.clubId, b.clubId] : [b.clubId, a.clubId];
    if (x === y || seen.has(`${x}-${y}`)) return;
    seen.add(`${x}-${y}`);
    world.club_rivalry.push({ clubAId: x, clubBId: y, origin, intensity: score(intensity) });
  };
  for (const draft of drafts) {
    // Regional: ähnlich starker Verein aus derselben Region, sonst aus dem Land.
    const near = (pool: readonly ClubDraft[]): ClubDraft | undefined =>
      [...pool].filter((o) => o.clubId !== draft.clubId).sort((a, b) => Math.abs(a.strength - draft.strength) - Math.abs(b.strength - draft.strength) || a.clubId - b.clubId)[0];
    const neighbour = near(drafts.filter((o) => o.regionId === draft.regionId));
    if (neighbour) add(draft, neighbour, 'regional', 55 + rng.normal() * 15);
    else add(draft, near(drafts.filter((o) => o.country === draft.country))!, 'sporting', 40 + rng.normal() * 10);
  }
  for (const country of COUNTRIES) {
    const top = drafts.filter((d) => d.country === country && d.league?.tier === 1).sort((a, b) => b.strength - a.strength);
    add(top[0]!, top[1]!, 'historical', 88 + rng.normal() * 5);
    add(top[2]!, top[rng.int(3, 6)]!, 'historical', 72 + rng.normal() * 8);
  }
}

/** Wirtschaftsdaten eines Vereins aus den Tabellenzeilen. */
export function economyOfRows(club: ClubRow, stadium: StadiumRow, country: CountryKey, tier: number | null): ClubEconomy {
  return {
    leagueKey: incomeKey(country, tier), country, leagueReputation: leagueReputationOf(country, tier), reputation: club.reputation, fanbaseSize: club.fanbaseSize,
    capacity: stadium.capacity, ticketPrice: stadium.ticketPrice, atmosphere: stadium.atmosphere,
  };
}

/** Heimspiele einer Saison, soweit der Plan sie festlegt. Reservevereine spielen nicht in der Simulation, für sie zählt ein Durchschnitt. */
export function homeMatchesOf(league: LeagueConfig | null): number {
  return league ? Math.round(((league.clubs - 1) * league.roundRobins) / 2) : financeConfig.reserveHomeMatches;
}

/** Jahresausgaben ohne Transfers: Löhne, Personal, Prämien, Unterhalt. */
export function yearlyOutflow(wagesPerWeek: number, staffPerWeek: number, upkeep: Upkeep): number {
  const upkeepWeek = upkeep.stadium + upkeep.scouting + upkeep.training + upkeep.youthAcademy + upkeep.facilities;
  return (wagesPerWeek * (1 + financeConfig.aiBonusShare) + staffPerWeek + upkeepWeek) * financeConfig.weeksPerYear;
}

/** Konten und Budgets aus dem Wirtschaftsmodell (Bible 13, docs/01-entscheidungen.md). */
export function createFinances(world: WorldTables, drafts: readonly ClubDraft[]): void {
  const cfg = worldConfig.startFinance;
  const wages = new Map<number, number>();
  const staff = new Map<number, number>();
  for (const c of world.contract) wages.set(c.clubId, (wages.get(c.clubId) ?? 0) + c.weeklySalary);
  for (const s of world.staff) if (s.clubId) staff.set(s.clubId, (staff.get(s.clubId) ?? 0) + s.weeklySalary);
  const clubs = new Map(world.club.map((c) => [c.clubId, c]));
  const stadiums = new Map(world.stadium.map((s) => [s.clubId, s]));
  for (const draft of drafts) {
    const economy = economyOfRows(clubs.get(draft.clubId)!, stadiums.get(draft.clubId)!, draft.country, draft.league?.tier ?? null);
    const levels = Object.fromEntries(world.club_facility.filter((f) => f.clubId === draft.clubId).map((f) => [f.facilityType, f.level]));
    const outflow = yearlyOutflow(wages.get(draft.clubId) ?? 0, staff.get(draft.clubId) ?? 0, weeklyUpkeep(economy, levels));
    const revenue = expectedRevenue(economy, homeMatchesOf(draft.league), economy.leagueReputation);
    const balance = roundMoney(revenue * cfg.balance[draft.strategy]);
    const debt = roundMoney(revenue * cfg.debt[draft.strategy]);
    const status = financeStatus(balance, debt, outflow);
    const { wageBudget, transferBudget } = budgets(draft.strategy, status, revenue, balance, debt, outflow);
    world.club_finance.push({ clubId: draft.clubId, balance, debt, creditLimit: roundMoney(outflow * financeConfig.creditLimitShare), transferBudget, wageBudget: Math.max(wageBudget, roundMoney((wages.get(draft.clubId) ?? 0) * cfg.wageBudgetHeadroom)), status });
  }
}
