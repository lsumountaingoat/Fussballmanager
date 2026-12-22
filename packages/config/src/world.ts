/** WorldConfig: Ausgangslage der Spielwelt im Sommer 2026. Ligastärke nach Land abgestuft (Entscheidung E-19). */
import type { CountryKey } from './competition.ts';

export interface LeagueStart {
  /** Erfundener Liganame. */
  readonly name: string;
  /** Mittlerer Overall der Profikader zum Start. */
  readonly overall: number;
  readonly reputation: number;
  readonly financialLevel: number;
  readonly capacity: readonly [min: number, max: number];
  readonly wageFactor: number;
  /** Anteil einheimischer Profis in den Kadern. */
  readonly domesticShare: number;
}

export interface CountryStart {
  readonly cupName: string;
  readonly internationalReputation: number;
  readonly youthDevelopment: number;
  readonly financialStrength: number;
  /** Punkte je Saison im Länderkoeffizienten der letzten fünf Jahre. */
  readonly coefficient: number;
  readonly reserve: Omit<LeagueStart, 'name'>;
  readonly leagues: readonly LeagueStart[];
}

export const COUNTRY_START: Record<CountryKey, CountryStart> = {
  england: {
    cupName: 'Crown Shield', internationalReputation: 95, youthDevelopment: 88, financialStrength: 98, coefficient: 22,
    reserve: { overall: 47, reputation: 18, financialLevel: 18, capacity: [1800, 6000], wageFactor: 0.9, domesticShare: 0.85 },
    leagues: [
      { name: 'Crown League', overall: 71, reputation: 92, financialLevel: 98, capacity: [16000, 72000], wageFactor: 1.7, domesticShare: 0.38 },
      { name: 'Castle League', overall: 63, reputation: 70, financialLevel: 66, capacity: [11000, 40000], wageFactor: 1.3, domesticShare: 0.58 },
      { name: 'Anchor League', overall: 57, reputation: 50, financialLevel: 42, capacity: [6000, 26000], wageFactor: 1.1, domesticShare: 0.7 },
      { name: 'Lantern League', overall: 52, reputation: 36, financialLevel: 30, capacity: [4000, 16000], wageFactor: 1, domesticShare: 0.76 },
    ],
  },
  germany: {
    cupName: 'Goldener Kranz', internationalReputation: 88, youthDevelopment: 86, financialStrength: 85, coefficient: 17,
    reserve: { overall: 50, reputation: 24, financialLevel: 22, capacity: [2500, 12000], wageFactor: 0.9, domesticShare: 0.85 },
    leagues: [
      { name: 'Eichenliga', overall: 69, reputation: 86, financialLevel: 82, capacity: [15000, 74000], wageFactor: 1.3, domesticShare: 0.5 },
      { name: 'Buchenliga', overall: 62, reputation: 64, financialLevel: 54, capacity: [11000, 52000], wageFactor: 1.1, domesticShare: 0.65 },
      { name: 'Lindenliga', overall: 56, reputation: 46, financialLevel: 36, capacity: [6000, 30000], wageFactor: 1, domesticShare: 0.76 },
    ],
  },
  switzerland: {
    cupName: 'Gipfelcup', internationalReputation: 62, youthDevelopment: 74, financialStrength: 58, coefficient: 7,
    reserve: { overall: 48, reputation: 18, financialLevel: 16, capacity: [1200, 5000], wageFactor: 0.85, domesticShare: 0.82 },
    leagues: [
      { name: 'Gipfelliga', overall: 62, reputation: 60, financialLevel: 48, capacity: [6000, 34000], wageFactor: 1.1, domesticShare: 0.52 },
      { name: 'Talliga', overall: 55, reputation: 42, financialLevel: 30, capacity: [3000, 14000], wageFactor: 0.95, domesticShare: 0.66 },
    ],
  },
  spain: {
    cupName: 'Copa de las Torres', internationalReputation: 94, youthDevelopment: 92, financialStrength: 80, coefficient: 20,
    reserve: { overall: 49, reputation: 22, financialLevel: 18, capacity: [2000, 10000], wageFactor: 0.85, domesticShare: 0.88 },
    leagues: [
      { name: 'Liga Sol', overall: 70, reputation: 90, financialLevel: 80, capacity: [13000, 80000], wageFactor: 1.35, domesticShare: 0.6 },
      { name: 'Liga Luna', overall: 61, reputation: 62, financialLevel: 48, capacity: [7000, 34000], wageFactor: 1, domesticShare: 0.75 },
      { name: 'Liga Estrella', overall: 55, reputation: 44, financialLevel: 30, capacity: [4000, 22000], wageFactor: 0.9, domesticShare: 0.84 },
    ],
  },
};

export const CLUB_STRATEGIES = ['trainingClub', 'thrifty', 'ambitious', 'traditional', 'wealthy', 'international'] as const;
export type ClubStrategy = (typeof CLUB_STRATEGIES)[number];

export const worldConfig = {
  /** 2: Jugendjahrgänge hängen auch von der Region ab. */
  generationVersion: 2,
  countries: COUNTRY_START,
  /** Streuung der Vereinsstärke innerhalb einer Liga in Overall-Punkten. */
  clubStrengthSpread: 2.4,
  /** Streuung der Spieler innerhalb eines Kaders. */
  squadSpread: 3.6,
  /** Abweichung vom Kaderschnitt nach Alter. Junge Profis sind noch schwächer. */
  ageOffset: [
    { maxAge: 17, offset: -18.5 }, { maxAge: 18, offset: -15.5 }, { maxAge: 19, offset: -12.5 }, { maxAge: 20, offset: -9.5 }, { maxAge: 21, offset: -6.8 },
    { maxAge: 23, offset: -3.6 }, { maxAge: 26, offset: 0 }, { maxAge: 31, offset: 2.8 }, { maxAge: 34, offset: 2.2 }, { maxAge: 99, offset: 0 },
  ],
  /** Overall mit 16 = base + perPotential * Potenzial, plus Streuung. Gleich wie im Populationsmodell. */
  youthStart: { base: 26, perPotential: 0.26, spread: 4 },
  /** Mittlere Entwicklungsbedingungen, um Potenzial und Stärke zum Start stimmig zu machen. */
  assumedPlayingTimeFactor: 0.9,
  /** Wie stark die Region zählt, gemessen in Akademiestufen je Punkt Talentfaktor. */
  academyRegionWeight: 6,
  potentialRegression: 0.7,
  /** Unentdeckte Juwelen: so oft hat ein junger Profi in irgendeiner Liga weit mehr Potenzial, als man ihm ansieht. */
  hiddenGem: { maxAge: 23, chance: 0.04, potential: [82, 94] },
  /** Stars der ersten Ligen, die klar über ihrem Kader stehen. */
  star: { chance: 0.035, bonus: [5, 11], minAge: 22, maxAge: 33 },
  /** Wer zum Start von weiter unten kommt: nur dieses Drittel der Liga steht zur Auslosung (E-05). */
  startClubShare: 1 / 3,
  /** Streuung in Overall-Punkten, wenn aus dem Reservepool die Aufsteiger bestimmt werden. */
  reservePromotionNoise: 1.5,
  /** Wochenlohn in CHF nach Overall, dazwischen linear. Mal Lohnfaktor der Liga. */
  weeklyWageByOverall: [
    [30, 150], [40, 300], [45, 450], [50, 700], [55, 1200], [60, 2000], [65, 3500], [70, 6000], [75, 11000], [80, 20000], [85, 38000], [90, 70000], [95, 120000], [100, 180000],
  ],
  /** Startfinanzen als Anteil der erwarteten Jahreseinnahmen (Bible 13). */
  startFinance: {
    balance: { trainingClub: 0.2, thrifty: 0.3, ambitious: 0.12, traditional: 0.12, wealthy: 0.45, international: 0.4 } satisfies Record<ClubStrategy, number>,
    debt: { trainingClub: 0.03, thrifty: 0, ambitious: 0.1, traditional: 0.12, wealthy: 0.03, international: 0.06 } satisfies Record<ClubStrategy, number>,
    /** Das Lohnbudget liegt zum Start mindestens so viel über der Lohnsumme, damit niemand schon überzogen beginnt. */
    wageBudgetHeadroom: 1.08,
  },
  contractYears: [{ years: 1, share: 27 }, { years: 2, share: 33 }, { years: 3, share: 25 }, { years: 4, share: 15 }],
  staffPerClub: { assistant: 1, head_scout: 1, scout: 2, fitness_coach: 1, goalkeeping_coach: 1, youth_coach: 1, medical: 1 },
  unemployedManagers: 40,
  historyFromSeason: 1996,
  /** Wie stark Vergangenes von der Reputation abhängt. */
  titleWeightExponent: 6,
  managerExperience: {
    none: { reputation: 5, xp: 0 },
    assistant: { reputation: 10, xp: 60 },
    formerPro: { reputation: 18, xp: 25 },
  },
} as const;
