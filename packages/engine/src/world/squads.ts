import { COUNTRIES, developmentConfig, NATIONS, nationConfig, playerConfig, worldConfig, type CountryKey, type LeagueConfig, type NationConfig, type Position, type PotentialClass } from '@fm/config';
import { createRng, type Rng } from '../core/rng.ts';
import { roundMoney, typicalWage } from '../market/valuation.ts';
import { squadRoles } from '../squad/planning.ts';
import { countryIdOf, type ClubDraft } from './clubs.ts';
import { selectMarketYouth, type MarketYouthCandidate } from './market-youth.ts';
import type { WorldTables } from './model.ts';
import type { NameFactory } from './names.ts';
import { areaOf, drawPotential, expectedOverall, plausiblePotential, potentialClassOf, type PlayerFactory } from './player-factory.ts';
import { abroadNationalities, academyNationalities, pickWeighted, talentGroups, type TalentOrigin } from './talent-origin.ts';

const nationByKey = new Map(NATIONS.map((n) => [n.key, n]));
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const POSITION_MIX: ReadonlyMap<Position, number> = new Map([['TW', 9], ['IV', 17], ['LV', 6], ['RV', 6], ['LAV', 3], ['RAV', 3], ['ZDM', 9], ['ZM', 12], ['ZOM', 8], ['LM', 3], ['RM', 3], ['LF', 6], ['RF', 6], ['ST', 13]]);

function squadPositions(formation: string, size: number, rng: Rng): Position[] {
  const wingBacks = formation.startsWith('3') || formation.startsWith('5');
  const [left, right]: [Position, Position] = wingBacks ? ['LAV', 'RAV'] : ['LV', 'RV'];
  const wide: Position[] = formation === '4-4-2' ? ['LM', 'RM', 'LF', 'RF'] : ['LF', 'RF', 'LM', 'RM'];
  const base: Position[] = ['TW', 'TW', 'IV', 'IV', 'IV', 'IV', left, left, right, right, 'ZDM', 'ZDM', 'ZM', 'ZM', 'ZM', 'ZOM', wide[0]!, wide[0]!, wide[1]!, wide[1]!, 'ST', 'ST'];
  const extra: Position[] = rng.shuffle<Position>(['TW', 'ST', wide[2]!, wide[3]!, 'ZOM', 'ZM', 'IV']);
  return [...base, ...extra.slice(0, size - base.length)];
}

const drawAge = (rng: Rng): number => {
  const band = pickWeighted(new Map(playerConfig.ageDistribution.map((b) => [b, b.share])), rng);
  return Math.min(38, Math.min(rng.int(Math.max(17, band.min), band.max), rng.int(Math.max(17, band.min), band.max) + 2));
};
const ageOffset = (age: number): number => worldConfig.ageOffset.find((o) => age <= o.maxAge)!.offset;

/** Nationalität passend zum Potenzial: unter Ausländern sind Toptalente häufiger aus starken Fussballnationen. */
function drawNation(home: CountryKey, domesticShare: number, potentialClass: PotentialClass, rng: Rng): NationConfig {
  // Auch Einheimische: in starken Nationen sind Toptalente häufiger, in kleinen seltener.
  const strength = homeStrength(home, potentialClass);
  if (rng.chance((domesticShare * strength) / (domesticShare * strength + 1 - domesticShare))) return nationByKey.get(home)!;
  return pickWeighted(foreignWeights(home, potentialClass), rng);
}
const strengthCache = new Map<string, number>();
/** Anteil eines Landes an einer Potenzialklasse im Vergleich zum Weltschnitt. */
function homeStrength(home: CountryKey, potentialClass: PotentialClass): number {
  const key = `${home}:${potentialClass}`;
  const cached = strengthCache.get(key);
  if (cached !== undefined) return cached;
  const group = talentGroups().find((g) => g.origin === 'academy' && g.nation.key === home)!;
  const strength = group.shares[potentialClass] / playerConfig.youthPotentialShare[potentialClass];
  strengthCache.set(key, strength);
  return strength;
}
const foreignCache = new Map<string, Map<NationConfig, number>>();
function foreignWeights(home: CountryKey, potentialClass: PotentialClass): Map<NationConfig, number> {
  const key = `${home}:${potentialClass}`;
  const cached = foreignCache.get(key);
  if (cached) return cached;
  const total = new Map<NationConfig, number>();
  for (const group of talentGroups()) {
    if (group.nation.key === home) continue;
    total.set(group.nation, (total.get(group.nation) ?? 0) + group.players * group.shares[potentialClass]);
  }
  foreignCache.set(key, total);
  return total;
}

const regionOf = (world: WorldTables, nationKey: string, rng: Rng): number | null => {
  if (!(COUNTRIES as readonly string[]).includes(nationKey)) return null;
  const id = countryIdOf(world, nationKey);
  return pickWeighted(new Map(world.region.filter((r) => r.countryId === id).map((r) => [r.regionId, r.population * r.youthTalentFactor])), rng);
};

export interface SquadContext { readonly world: WorldTables; readonly seed: string; readonly startYear: number; readonly players: PlayerFactory }

/** Profikader mit Verträgen, Rollen, Beziehungen und bisherigen Vereinen. */
export function createSquads(ctx: SquadContext, drafts: readonly ClubDraft[]): void {
  const { world, startYear } = ctx;
  const today = `${startYear}-07-01`;
  const clubName = new Map(world.club.map((c) => [c.clubId, c.name]));
  for (const draft of drafts) {
    const rng = createRng(ctx.seed, 'squad', draft.clubId);
    const club = world.club[draft.clubId - 1]!;
    const size = rng.int(playerConfig.squad.min + 1, playerConfig.squad.max);
    const slots = squadPositions(club.preferredFormation, size, rng).map((position) => {
      const age = position === 'TW' ? Math.min(38, drawAge(rng) + rng.int(0, 3)) : drawAge(rng);
      return { position, age, value: ageOffset(age) + clamp(rng.normal(), -2.2, 2.6) * worldConfig.squadSpread };
    });
    const shift = draft.strength - slots.reduce((sum, s) => sum + s.value, 0) / size;
    const members: { playerId: number; overall: number; age: number; position: Position }[] = [];

    for (const slot of slots) {
      const { star, hiddenGem } = worldConfig;
      const isStar = draft.league?.tier === 1 && slot.age >= star.minAge && slot.age <= star.maxAge && rng.chance(star.chance);
      const target = clamp(slot.value + shift + (isStar ? rng.int(star.bonus[0], star.bonus[1]) : 0), 20, 93);
      const isGem = slot.age <= hiddenGem.maxAge && rng.chance(hiddenGem.chance);
      const potential = Math.max(plausiblePotential(target, slot.age, rng), isGem ? rng.int(hiddenGem.potential[0], hiddenGem.potential[1]) : 0);
      const nation = drawNation(draft.country, draft.domesticShare, potentialClassOf(potential), rng);
      const years = pickWeighted(new Map(worldConfig.contractYears.map((c) => [c.years, c.share])), rng);
      const playerId = ctx.players.create({
        nation, nationId: countryIdOf(world, nation.key), regionId: regionOf(world, nation.key, rng), age: slot.age, position: slot.position, overall: target, potential,
        careerStatus: 'active', youthClubId: null, appearsOn: today, ageOn: today, generationKey: `start:${draft.clubId}:${members.length}`, contractMonths: years * 12,
      }, rng);
      const overall = world.player_state.at(-1)!.overall;
      members.push({ playerId, overall, age: slot.age, position: slot.position });

      const since = startYear - Math.min(slot.age - 16, rng.int(0, 2) + (rng.chance(0.2) ? rng.int(1, 5) : 0));
      const wage = Math.max(100, roundMoney(typicalWage(overall, slot.age, draft.wageFactor) * (0.85 + rng.next() * 0.3)));
      world.contract.push({
        contractId: world.contract.length + 1, playerId, clubId: draft.clubId, startDate: `${since}-07-01`, endDate: `${startYear + years}-06-30`, weeklySalary: wage, squadRole: 'rotation',
        releaseClause: rng.chance(0.12) ? roundMoney(Math.max(50_000, world.player_state.at(-1)!.marketValue * (1.6 + rng.next()))) : null,
        signingBonus: 0, appearanceBonus: roundMoney(wage * 0.1), goalBonus: ['ST', 'WING'].includes(areaOf(slot.position)) ? roundMoney(wage * 0.1) : 0, promotionBonus: 0, status: 'active',
      });
      addCareer(world, playerId, slot.age, since, draft, drafts, clubName, startYear, rng);
    }
    assignRoles(world, members);
    club.captainId = world.contract.find((c) => c.clubId === draft.clubId && c.squadRole === 'team_leader')!.playerId;
    createRelationships(world, members, rng);
  }
}

function addCareer(world: WorldTables, playerId: number, age: number, since: number, draft: ClubDraft, drafts: readonly ClubDraft[], clubName: ReadonlyMap<number, string>, startYear: number, rng: Rng): void {
  const add = (year: number, clubId: number, type: string): void => {
    world.player_career_event.push({ careerEventId: world.player_career_event.length + 1, playerId, eventDate: `${year}-07-01`, type, clubId, competitionId: null, description: `${type === 'youth_graduate' ? 'Profi geworden bei' : 'Wechsel zu'} ${clubName.get(clubId)!}` });
  };
  const debut = startYear - (age - 18);
  if (since <= debut || age <= 18) { add(since, draft.clubId, 'youth_graduate'); return; }
  const pool = drafts.filter((d) => d.country === draft.country && d.clubId !== draft.clubId && Math.abs(d.strength - draft.strength) < 9);
  const stations = Math.min(since - debut, age < 23 ? 1 : rng.int(1, 3));
  const used = new Set<number>();
  for (let i = 0; i < stations; i++) {
    const club = rng.pick(pool);
    if (used.has(club.clubId)) continue;
    used.add(club.clubId);
    add(debut + Math.floor(((since - debut) * i) / stations), club.clubId, i === 0 ? 'youth_graduate' : 'transfer');
  }
  add(since, draft.clubId, 'transfer');
}

function assignRoles(world: WorldTables, members: readonly { playerId: number; overall: number; age: number }[]): void {
  const leadership = new Map(world.player_attributes.slice(-members.length).map((a) => [a.playerId, a.leadership]));
  const roles = squadRoles(members.map((m) => ({ ...m, leadership: leadership.get(m.playerId)! })));
  for (const contract of world.contract.slice(-members.length)) contract.squadRole = roles.get(contract.playerId)!;
}

/** Nur Paare derselben Positionsgruppe und einige zufällige, gespeichert wird nur, was nicht neutral ist (Bible 7.3-7.4). */
function createRelationships(world: WorldTables, members: readonly { playerId: number; position: Position }[], rng: Rng): void {
  const nation = new Map(world.player.slice(-members.length).map((p) => [p.playerId, p.nationalityId]));
  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      const a = members[i]!;
      const b = members[j]!;
      const sameArea = areaOf(a.position) === areaOf(b.position);
      if (!sameArea && !rng.chance(0.2)) continue;
      const sameNation = nation.get(a.playerId) === nation.get(b.playerId);
      const roll = rng.next() * 100;
      const positive = 15 + (sameNation ? 6 : 0);
      const negative = 15 + (sameArea ? 2 : -3) - (sameNation ? 4 : 0);
      if (roll < positive) world.player_relationship.push({ playerAId: a.playerId, playerBId: b.playerId, value: rng.int(25, 80) });
      else if (roll >= 100 - negative) world.player_relationship.push({ playerAId: a.playerId, playerBId: b.playerId, value: -rng.int(25, 65) });
    }
  }
}

export type AcademyClub = Pick<ClubDraft, 'clubId' | 'country' | 'regionId' | 'youthLevel'>;

/** Akademien zum Start (16 und 17 Jahre). */
export function createAcademies(ctx: SquadContext, clubs: readonly AcademyClub[]): void {
  for (const country of COUNTRIES) for (const age of [16, 17]) createAcademyYear(ctx, clubs.filter((c) => c.country === country), country, ctx.startYear, age);
}

/**
 * Ein Jugendjahrgang eines Landes. Bessere Akademien und talentreiche Regionen bekommen eher die besseren Talente,
 * der Landesschnitt bleibt gleich. `year` ist das Jahr, in dem der Jahrgang das Alter `age` hat.
 */
export function createAcademyYear(ctx: SquadContext, clubs: readonly AcademyClub[], country: CountryKey, year: number, age: number): void {
  const { world } = ctx;
  const today = `${year}-07-01`;
  const cohort = year - (age - developmentConfig.youthIntakeAge);
  const rng = createRng(ctx.seed, 'academy', country, cohort);
  const shares = new Map(talentGroups().map((g) => [`${g.origin}:${g.nation.key}`, g.shares]));
  const nationalities = academyNationalities(country);
  const regional = new Map(world.region.map((r) => [r.regionId, (r.youthTalentFactor - 1) * worldConfig.academyRegionWeight]));
  const places = [...clubs].sort((a, b) => a.clubId - b.clubId).flatMap((club) => {
    const band = developmentConfig.youthIntake.find((b) => club.youthLevel <= b.maxLevel)!;
    return Array.from({ length: rng.int(band.min, band.max) }, () => ({ club, rank: club.youthLevel + regional.get(club.regionId)! + rng.normal() * 3 }));
  }).sort((a, b) => b.rank - a.rank);
  const talents = places.map(() => {
    const nation = nationByKey.get(pickWeighted(nationalities, rng))!;
    const potential = drawPotential(shares.get(`academy:${nation.key}`)!, rng);
    return { nation, potential, rank: potential + rng.normal() * 10 };
  }).sort((a, b) => b.rank - a.rank);
  talents.forEach((talent, i) => {
    const { club } = places[i]!;
    ctx.players.create({
      nation: talent.nation, nationId: countryIdOf(world, talent.nation.key), regionId: talent.nation.key === country ? club.regionId : regionOf(world, talent.nation.key, rng), age, position: pickWeighted(POSITION_MIX, rng),
      overall: expectedOverall(talent.potential, age, rng), potential: talent.potential, careerStatus: 'youth', youthClubId: club.clubId, appearsOn: today, ageOn: today,
      generationKey: `youth:${cohort}:${country}:${i}`, contractMonths: 0,
    }, rng);
  });
}

/** Neue Auslandstalente eines Jahres, alle 16 Jahre alt. */
export function createAbroadYear(ctx: SquadContext, year: number): void {
  const rng = createRng(ctx.seed, 'abroad', year);
  const create = outsiderFactory(ctx, year, rng);
  const nations = abroadNationalities();
  for (let i = 0; i < nationConfig.abroad.playersPerSeason; i++) create('abroad', pickWeighted(nations, rng), developmentConfig.youthIntakeAge, 'abroad', `abroad:${year}:${i}`);
}

/** Füllt den Markt auf, falls weniger als 20 neue 18-Jährige da sind (E-18). Gibt die neuen IDs zurück. */
export function createMissingMarketYouth(ctx: SquadContext, year: number, count: number): number[] {
  const rng = createRng(ctx.seed, 'market-missing', year);
  const create = outsiderFactory(ctx, year, rng);
  const nations = abroadNationalities();
  return Array.from({ length: count }, (_, i) => create('abroad', pickWeighted(nations, rng), playerConfig.marketYouth.age, 'free_agent', `market:${year}:${i}`));
}

/** Nachrücker, wenn ein Verein sonst keinen vollständigen Kader hätte. */
export function createStopgap(ctx: SquadContext, year: number, country: CountryKey, position: Position, level: number, index: number): number {
  const rng = createRng(ctx.seed, 'stopgap', year, index);
  const today = `${year}-07-01`;
  const overall = clamp(level - 8 + rng.normal() * 2, 25, 70);
  const age = rng.int(20, 27);
  return ctx.players.create({
    nation: nationByKey.get(country)!, nationId: countryIdOf(ctx.world, country), regionId: regionOf(ctx.world, country, rng), age, position, overall, potential: plausiblePotential(overall, age, rng), careerStatus: 'free_agent', youthClubId: null,
    appearsOn: today, ageOn: today, generationKey: `stopgap:${year}:${index}`, contractMonths: 0,
  }, rng);
}

type CreateOutsider = (origin: TalentOrigin, nationKey: string, age: number, status: 'abroad' | 'free_agent' | 'future', key: string, date?: string, potential?: number, overall?: number) => number;

function outsiderFactory(ctx: SquadContext, year: number, rng: Rng): CreateOutsider {
  const shares = new Map(talentGroups().map((g) => [`${g.origin}:${g.nation.key}`, g.shares]));
  return (origin, nationKey, age, status, key, date = `${year}-07-01`, potential = drawPotential(shares.get(`${origin}:${nationKey}`)!, rng), overall = expectedOverall(potential, age, rng)) => {
    const nation = nationByKey.get(nationKey)!;
    return ctx.players.create({
      nation, nationId: countryIdOf(ctx.world, nationKey), regionId: regionOf(ctx.world, nationKey, rng), age, position: pickWeighted(POSITION_MIX, rng), overall, potential, careerStatus: status, youthClubId: null,
      appearsOn: date, ageOn: date, generationKey: key, contractMonths: 0,
    }, rng);
  };
}

/** Auslandstalente, Vereinslose inklusive der neuen 18-Jährigen (E-18) und die 50 künftigen Spieler (E-14). */
export function createOutsidePlayers(ctx: SquadContext): void {
  const { world, startYear } = ctx;
  const today = `${startYear}-07-01`;
  const shares = new Map(talentGroups().map((g) => [`${g.origin}:${g.nation.key}`, g.shares]));
  const rng = createRng(ctx.seed, 'outside', startYear);
  const abroad = abroadNationalities();
  const create = outsiderFactory(ctx, startYear, rng);

  for (const age of [16, 17]) {
    for (let i = 0; i < nationConfig.abroad.playersPerSeason; i++) create('abroad', pickWeighted(abroad, rng), age, 'abroad', `abroad:${startYear - (age - 16)}:${i}`);
  }

  // Markt-Jahrgang: erst Kandidaten ziehen, dann nur die Ausgewählten wirklich anlegen.
  const market = createRng(ctx.seed, 'market', startYear);
  const { age: marketAge } = playerConfig.marketYouth;
  const candidates = [
    ...Array.from({ length: nationConfig.abroad.playersPerSeason }, () => ({ origin: 'abroad' as const, nation: pickWeighted(abroad, market) })),
    ...Array.from({ length: 80 }, () => ({ origin: 'academy' as const, nation: pickWeighted(academyNationalities(market.pick(COUNTRIES)), market) })),
  ].map((c, playerId) => {
    // Abgänge haben kein Profiangebot bekommen, deshalb nur die unteren Klassen.
    const potential = c.origin === 'abroad' ? drawPotential(shares.get(`abroad:${c.nation}`)!, market) : market.int(44, 66);
    return { ...c, playerId, potential, overall: expectedOverall(potential, marketAge, market) };
  });
  const selection = selectMarketYouth(candidates satisfies MarketYouthCandidate[], market);
  selection.playerIds.forEach((id, i) => {
    const c = candidates[id]!;
    const playerId = create(c.origin, c.nation, marketAge, 'free_agent', `market:${startYear}:${i}`, today, c.potential, c.overall);
    world.market_youth.push({ playerId, seasonId: startYear });
  });

  // Übrige Vereinslose: vom Amateur bis zum erfahrenen Profi.
  for (let i = selection.playerIds.length; i < playerConfig.extraPool.freeAgentsAtStart; i++) {
    const age = rng.chance(0.35) ? rng.int(31, 37) : rng.int(19, 30);
    const home = rng.chance(0.7) ? rng.pick(COUNTRIES) : null;
    const overall = clamp(49 + rng.normal() * 7 + (age >= 31 ? 3 : 0) + (age <= 21 ? -5 : 0), 30, 70);
    const potential = plausiblePotential(overall, age, rng);
    create('academy', home ?? pickWeighted(foreignWeights('switzerland', potentialClassOf(potential)), rng).key, age, 'free_agent', `free:${startYear}:${i}`, today, potential, overall);
  }

  // Künftige Spieler: Identität und Potenzial stehen jetzt schon fest, sichtbar erst ab ihrem Datum.
  const { futurePlayers, futureFromSeason, futureUntilSeason } = playerConfig.extraPool;
  const groups = new Map(talentGroups().map((g) => [g, g.players]));
  for (let i = 0; i < futurePlayers; i++) {
    const group = pickWeighted(groups, rng);
    const year = rng.int(futureFromSeason, futureUntilSeason);
    create(group.origin, group.nation.key, rng.int(17, 21), 'future', `future:${i}`, `${year}-07-01`);
  }
}

const REGION_KEYS = [...new Set(NATIONS.map((n) => n.region))].sort();

/** Trainerstab, Scouts und Cheftrainer der KI-Vereine, dazu arbeitslose Trainer. */
export function createStaff(world: WorldTables, drafts: readonly ClubDraft[], names: NameFactory, startYear: number, rng: Rng): void {
  const birthday = (age: number): string => `${startYear - age}-${String(rng.int(1, 6)).padStart(2, '0')}-${String(rng.int(1, 28)).padStart(2, '0')}`;
  const nationFor = (country: CountryKey, domestic: number): NationConfig => (rng.chance(domestic) ? nationByKey.get(country)! : pickWeighted(foreignWeights(country, 'solid'), rng));
  const addManager = (country: CountryKey, reputation: number, employed: boolean): number => {
    const nation = nationFor(country, 0.72);
    const name = names.next(nation.key);
    const managerId = world.manager.length + 1;
    world.manager.push({
      managerId, isUser: 0, firstName: name.first, lastName: name.last, dateOfBirth: birthday(rng.int(36, 64)), nationalityId: countryIdOf(world, nation.key), startProfile: null,
      reputation: Math.round(clamp(reputation, 3, 99)), mediaReputation: rng.int(35, 65), totalXp: Math.round(clamp(reputation, 3, 99) * 60), privateFunds: 0, careerStatus: employed ? 'employed' : 'unemployed',
    });
    return managerId;
  };
  for (const draft of drafts) {
    const club = world.club[draft.clubId - 1]!;
    for (const [role, count] of Object.entries(worldConfig.staffPerClub)) {
      for (let i = 0; i < count; i++) {
        const nation = nationFor(draft.country, 0.8);
        const name = names.next(nation.key);
        const skill = Math.round(clamp(25 + club.reputation * 0.6 + rng.normal() * 9, 5, 98));
        const staffId = world.staff.length + 1;
        world.staff.push({
          staffId, firstName: name.first, lastName: name.last, nationalityId: countryIdOf(world, nation.key), dateOfBirth: birthday(rng.int(30, 62)), role, skillLevel: skill, reputation: Math.round(clamp(skill - 10 + rng.normal() * 8, 1, 100)),
          clubId: draft.clubId, weeklySalary: roundMoney(250 + skill * skill * 0.45 * draft.wageFactor), contractEndDate: `${startYear + rng.int(1, 3)}-06-30`,
        });
        if (role === 'scout' || role === 'head_scout') {
          const around = (): number => Math.round(clamp(skill + rng.normal() * 8, 1, 100));
          const home = nationByKey.get(draft.country)!.region;
          world.scout_profile.push({
            staffId, talentJudgement: around(), abilityJudgement: around(), experience: around(),
            regionKnowledge: JSON.stringify(Object.fromEntries(REGION_KEYS.map((region) => [region, region === home ? rng.int(60, 95) : rng.chance(0.25) ? rng.int(45, 85) : rng.int(5, 35)]))),
          });
        }
      }
    }
    const managerId = addManager(draft.country, club.reputation + rng.normal() * 7, true);
    world.manager_tenure.push({ tenureId: world.manager_tenure.length + 1, managerId, clubId: draft.clubId, startDate: `${startYear - (rng.chance(0.4) ? 0 : rng.int(1, 5))}-07-01`, endDate: null, weeklySalary: roundMoney(600 + club.reputation * club.reputation * 1.6 * draft.wageFactor), endReason: null });
  }
  for (let i = 0; i < worldConfig.unemployedManagers; i++) addManager(rng.pick(COUNTRIES), 18 + rng.next() * 55, false);
}

/** Saisonziele, Taktik und Eingespieltheit zum Start. */
export function createClubSeason(world: WorldTables, drafts: readonly ClubDraft[], startYear: number, rng: Rng): void {
  let objectiveId = 0;
  const byLeague = new Map<string, ClubDraft[]>();
  for (const d of drafts) if (d.league) byLeague.set(d.league.key, [...(byLeague.get(d.league.key) ?? []), d]);
  for (const draft of drafts) {
    const club = world.club[draft.clubId - 1]!;
    world.club_season.push({ clubId: draft.clubId, seasonId: startYear, leagueId: club.leagueId, boardConfidence: rng.int(50, 65), fanConfidence: rng.int(45, 65) });
    const style = club.playingStyle;
    world.club_tactic.push({
      clubId: draft.clubId, formation: club.preferredFormation, style, mentality: rng.pick(['defensive', 'balanced', 'balanced', 'positive']),
      instructions: JSON.stringify({ pressing: style === 'gegenpressing' ? 80 : 50, defensiveLine: style === 'counter' ? 35 : 50, directness: style === 'direct' ? 75 : style === 'possession' ? 25 : 50, tempo: 50, width: style === 'wingPlay' ? 75 : 50, buildUp: 50 }),
      chemistry: rng.int(48, 66),
    });
    world.tactic_familiarity.push({ clubId: draft.clubId, formation: club.preferredFormation, value: rng.int(45, 70) });
    if (!draft.league) continue;

    const peers = [...byLeague.get(draft.league.key)!].sort((a, b) => b.strength - a.strength);
    for (const objective of seasonObjectives(draft.league, peers.indexOf(draft) + 1, world.club_finance.find((f) => f.clubId === draft.clubId)!.wageBudget)) {
      world.club_objective.push({ objectiveId: ++objectiveId, clubId: draft.clubId, seasonId: startYear, ...objective, status: 'open' });
    }
  }
}


/** Was der Vorstand erwartet. `rank` ist der Platz des Kaders im Stärkevergleich der Liga. */
export function seasonObjectives(league: LeagueConfig, rank: number, wageBudget: number): { type: string; targetValue: number; importance: number }[] {
  const upPlaces = league.directPromotion + (league.playoff?.places.length ?? 0);
  const safe = league.clubs - league.directRelegation - (league.relegationPlayoffPlace ? 1 : 0);
  const first = league.tier === 1;
  const main =
    rank <= 2 ? { type: first ? 'win_league' : 'promotion', targetValue: first ? 1 : league.directPromotion, importance: 5 }
    : rank <= Math.max(upPlaces, Math.round(league.clubs * 0.3)) ? { type: first ? 'international' : 'promotion_race', targetValue: first ? Math.round(league.clubs * 0.35) : upPlaces, importance: 4 }
    : rank <= league.clubs * 0.65 ? { type: 'top_half', targetValue: Math.round(league.clubs / 2), importance: 3 }
    : { type: 'avoid_relegation', targetValue: safe, importance: 5 };
  return [main, { type: 'cup_round', targetValue: first ? 4 : league.tier === 2 ? 3 : 2, importance: 2 }, { type: 'wage_budget', targetValue: wageBudget, importance: 2 }];
}
