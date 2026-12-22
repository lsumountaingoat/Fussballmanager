import { gameBalanceConfig, LEAGUES, worldConfig, type managerConfig } from '@fm/config';
import { createRng, generateWorld, levelForXp, skillPointsForLevel, type WorldTables } from '@fm/engine';

export type StartProfile = (typeof managerConfig.startProfiles)[number];
export type StartExperience = keyof typeof worldConfig.managerExperience;

export interface CareerOptions {
  readonly seed: string;
  readonly leagueKey: string;
  readonly manager: {
    readonly firstName: string;
    readonly lastName: string;
    readonly age: number;
    readonly nationality: string;
    readonly profile: StartProfile;
    readonly experience: StartExperience;
  };
}

export interface Career {
  readonly world: WorldTables;
  readonly managerId: number;
  readonly clubId: number;
}

/** Meldung, die der Spieler im Formular sieht. */
export class CareerInputError extends Error {}

export function validateCareerOptions(options: CareerOptions): void {
  const { firstName, lastName, age } = options.manager;
  for (const [value, label] of [[firstName, 'Vorname'], [lastName, 'Nachname']] as const) {
    if (!value.trim()) throw new CareerInputError(`${label} fehlt.`);
    if (value.trim().length > 30) throw new CareerInputError(`${label} darf höchstens 30 Zeichen haben.`);
  }
  if (!Number.isInteger(age) || age < 25 || age > 70) throw new CareerInputError('Das Alter muss zwischen 25 und 70 liegen.');
  if (!options.seed.trim()) throw new CareerInputError('Der Welt-Seed fehlt.');
  if (!LEAGUES.some((l) => l.key === options.leagueKey && l.selectableAtStart)) throw new CareerInputError('Diese Liga steht beim Start nicht zur Auswahl.');
}

/** Vereine, aus denen gelost wird: das schwächste Drittel der Liga nach mittlerem Overall (E-05). */
export function startClubCandidates(world: WorldTables, leagueKey: string): number[] {
  const league = world.league.find((l) => l.key === leagueKey)!;
  const overall = new Map(world.player_state.map((s) => [s.playerId, s.overall]));
  const average = new Map<number, { sum: number; count: number }>();
  for (const c of world.contract) {
    const entry = average.get(c.clubId) ?? { sum: 0, count: 0 };
    entry.sum += overall.get(c.playerId)!;
    entry.count += 1;
    average.set(c.clubId, entry);
  }
  const clubs = world.club.filter((c) => c.leagueId === league.leagueId).map((c) => ({ id: c.clubId, value: average.get(c.clubId)!.sum / average.get(c.clubId)!.count }));
  return clubs.sort((a, b) => a.value - b.value || a.id - b.id).slice(0, Math.max(1, Math.floor(clubs.length * worldConfig.startClubShare))).map((c) => c.id);
}

/** Erzeugt die Welt und setzt den Spieler als Trainer ein. */
export function createCareer(options: CareerOptions): Career {
  validateCareerOptions(options);
  const world = generateWorld(options.seed);
  const year = gameBalanceConfig.startingYear;
  const today = `${year}-07-01`;
  const clubId = createRng(options.seed, 'start-club', options.leagueKey).pick(startClubCandidates(world, options.leagueKey));

  // Der bisherige Trainer geht am Tag vor dem Start und steht dem Arbeitsmarkt zur Verfügung.
  const predecessor = world.manager_tenure.find((t) => t.clubId === clubId && t.endDate === null)!;
  if (predecessor.startDate >= today) predecessor.startDate = `${year - 1}-07-01`;
  predecessor.endDate = `${year}-06-30`;
  predecessor.endReason = 'contract_end';
  world.manager.find((m) => m.managerId === predecessor.managerId)!.careerStatus = 'unemployed';

  const { manager } = options;
  const experience = worldConfig.managerExperience[manager.experience];
  const managerId = world.manager.length + 1;
  world.manager.push({
    managerId, isUser: 1, firstName: manager.firstName.trim(), lastName: manager.lastName.trim(), dateOfBirth: `${year - manager.age}-03-15`, nationalityId: world.country.find((c) => c.key === manager.nationality)!.countryId,
    startProfile: manager.profile, reputation: experience.reputation, mediaReputation: 50, totalXp: experience.xp, privateFunds: 20_000, careerStatus: 'employed',
  });
  if (experience.xp > 0) world.manager_xp_entry.push({ sourceKey: 'start:experience', managerId, gameDate: today, category: null, amount: experience.xp });
  world.manager_tenure.push({ tenureId: world.manager_tenure.length + 1, managerId, clubId, startDate: today, endDate: null, weeklySalary: Math.round(predecessor.weeklySalary * 0.8), endReason: null });

  const plan = [[1, 'recovery', 'low'], [2, 'stamina', 'normal'], [3, 'technique', 'normal'], [4, 'tactics', 'normal'], [5, 'passing', 'normal'], [6, 'finishing', 'low']] as const;
  for (const [weekday, focus, intensity] of plan) world.training_session.push({ clubId, weekday, focus, intensity });
  return { world, managerId, clubId };
}

export const managerLevel = (totalXp: number): { level: number; skillPoints: number } => {
  const level = levelForXp(totalXp);
  return { level, skillPoints: skillPointsForLevel(level) };
};
