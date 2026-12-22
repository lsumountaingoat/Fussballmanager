/** CompetitionConfig: Ligen, Landespokale, internationale Wettbewerbe. Vorbild-Formate 2026/27, siehe docs/01-entscheidungen.md. */

/** Länder mit Ligabetrieb. Namen und Stärke stehen in nations.ts. Liganamen im Spiel sind immer erfunden. */
export const COUNTRIES = ['england', 'germany', 'switzerland', 'spain'] as const;
export type CountryKey = (typeof COUNTRIES)[number];

export interface PlayoffConfig {
  /** Tabellenplätze der unteren Liga, die um den letzten Aufstiegsplatz spielen. */
  readonly places: readonly number[];
  /**
   * knockout: `winners` Vereine steigen auf (gleich viele fixe Absteiger mehr in der oberen Liga).
   * interTier: Duell gegen einen Verein der oberen Liga; nur bei Sieg des Unterklassigen wird getauscht.
   */
  readonly mode: 'knockout' | 'interTier';
  /** Aufsteiger aus dem Playoff, Standard 1. Bei 2 entfällt der Final, beide Halbfinalsieger steigen auf. */
  readonly winners?: 1 | 2;
}

export interface LeagueConfig {
  readonly key: string;
  readonly country: CountryKey;
  readonly tier: number;
  readonly clubs: number;
  /** Wie oft jeder gegen jeden spielt, bevor ein allfälliger Split folgt. */
  readonly roundRobins: number;
  /** Teilt die Tabelle und spielt in jeder Gruppe nochmals einfach jeder gegen jeden. */
  readonly split?: { readonly groupSizes: readonly number[] };
  readonly directPromotion: number;
  readonly playoff?: PlayoffConfig;
  readonly directRelegation: number;
  /** Platz in dieser Liga, der das interTier-Duell nach unten bestreitet. */
  readonly relegationPlayoffPlace?: number;
  readonly selectableAtStart: boolean;
  /** Erstes Wochenende: Anzahl Wochen nach dem ersten Samstag der Saison (siehe calendar). */
  readonly startWeek: number;
  readonly winterBreakWeeks: number;
}

export const LEAGUES: readonly LeagueConfig[] = [
  { key: 'england-1', country: 'england', tier: 1, clubs: 20, roundRobins: 2, directPromotion: 0, directRelegation: 3, selectableAtStart: false, startWeek: 3, winterBreakWeeks: 0 },
  { key: 'england-2', country: 'england', tier: 2, clubs: 24, roundRobins: 2, directPromotion: 2, playoff: { places: [3, 4, 5, 6, 7, 8], mode: 'knockout' }, directRelegation: 3, selectableAtStart: true, startWeek: 2, winterBreakWeeks: 0 },
  { key: 'england-3', country: 'england', tier: 3, clubs: 24, roundRobins: 2, directPromotion: 2, playoff: { places: [3, 4, 5, 6], mode: 'knockout' }, directRelegation: 4, selectableAtStart: true, startWeek: 2, winterBreakWeeks: 0 },
  { key: 'england-4', country: 'england', tier: 4, clubs: 24, roundRobins: 2, directPromotion: 3, playoff: { places: [4, 5, 6, 7], mode: 'knockout' }, directRelegation: 2, selectableAtStart: true, startWeek: 2, winterBreakWeeks: 0 },

  { key: 'germany-1', country: 'germany', tier: 1, clubs: 18, roundRobins: 2, directPromotion: 0, directRelegation: 2, relegationPlayoffPlace: 16, selectableAtStart: false, startWeek: 4, winterBreakWeeks: 2 },
  { key: 'germany-2', country: 'germany', tier: 2, clubs: 18, roundRobins: 2, directPromotion: 2, playoff: { places: [3], mode: 'interTier' }, directRelegation: 2, relegationPlayoffPlace: 16, selectableAtStart: true, startWeek: 2, winterBreakWeeks: 3 },
  { key: 'germany-3', country: 'germany', tier: 3, clubs: 20, roundRobins: 2, directPromotion: 2, playoff: { places: [3], mode: 'interTier' }, directRelegation: 4, selectableAtStart: true, startWeek: 2, winterBreakWeeks: 3 },

  { key: 'switzerland-1', country: 'switzerland', tier: 1, clubs: 12, roundRobins: 3, split: { groupSizes: [6, 6] }, directPromotion: 0, directRelegation: 1, relegationPlayoffPlace: 11, selectableAtStart: false, startWeek: 0, winterBreakWeeks: 3 },
  { key: 'switzerland-2', country: 'switzerland', tier: 2, clubs: 10, roundRobins: 4, directPromotion: 1, playoff: { places: [2], mode: 'interTier' }, directRelegation: 1, selectableAtStart: true, startWeek: 0, winterBreakWeeks: 4 },

  { key: 'spain-1', country: 'spain', tier: 1, clubs: 20, roundRobins: 2, directPromotion: 0, directRelegation: 3, selectableAtStart: false, startWeek: 3, winterBreakWeeks: 1 },
  { key: 'spain-2', country: 'spain', tier: 2, clubs: 22, roundRobins: 2, directPromotion: 2, playoff: { places: [3, 4, 5, 6], mode: 'knockout' }, directRelegation: 4, selectableAtStart: true, startWeek: 3, winterBreakWeeks: 1 },
  // Vorbild sind zwei Gruppen zu 20. Im Spiel ist es eine Liga in der Grösse einer Gruppe (E-17).
  { key: 'spain-3', country: 'spain', tier: 3, clubs: 20, roundRobins: 2, directPromotion: 2, playoff: { places: [3, 4, 5, 6], mode: 'knockout', winners: 2 }, directRelegation: 4, selectableAtStart: true, startWeek: 5, winterBreakWeeks: 1 },
];

export const competitionConfig = {
  points: { win: 3, draw: 1, loss: 0 },
  leagues: LEAGUES,
  /** Reservevereine unter der letzten Liga: volle Kader, aber keine simulierten Spiele. */
  reserveClubsPerCountry: 8,

  /** Ein Pokal pro Land: alle Ligen gemischt, nur K.-o.-Spiele, ein Sieger. */
  domesticCup: {
    scope: 'country',
    includesReserveClubs: false,
    /** Freilose in Runde 1 gehen an die am höchsten eingestuften Vereine (Ligastufe, dann Vorjahresplatz). */
    byes: 'highestRanked',
    /** Jede Runde wird komplett frei gelost, ohne Setzliste. */
    draw: 'random',
    legs: 1,
    lowerTierHasHomeAdvantage: true,
    extraTime: true,
    penalties: true,
    neutralFinal: true,
    winnerQualifiesFor: 'goldLeague',
  },

  international: {
    diamondLeague: { groupStageClubs: 16, groups: 4, groupRoundRobins: 2, qualifiersPerGroup: 2, knockoutLegs: 2, finalLegs: 1 },
    goldLeague: { groupStageClubs: 16, groups: 4, groupRoundRobins: 2, qualifiersPerGroup: 2, knockoutLegs: 2, finalLegs: 1 },
    /** Plätze nach Rang im Länderkoeffizienten. `goldCup` ist der Platz des Pokalsiegers. */
    slotsByRank: [
      { diamondDirect: 5, diamondQualifying: 0, goldCup: 1, goldDirect: 3, goldQualifying: 1 },
      { diamondDirect: 4, diamondQualifying: 1, goldCup: 1, goldDirect: 3, goldQualifying: 1 },
      { diamondDirect: 4, diamondQualifying: 1, goldCup: 1, goldDirect: 2, goldQualifying: 1 },
      { diamondDirect: 1, diamondQualifying: 2, goldCup: 1, goldDirect: 0, goldQualifying: 1 },
    ],
    /** Höchstens dieser Anteil der ersten Liga spielt international; Überschuss geht an die anderen Länder. */
    maxShareOfTopLeague: 0.5,
    coefficientSeasons: 5,
    /** Termine am Mittwoch in dieser Reihenfolge: Qualifikation, Gruppe, Viertelfinal, Halbfinal, Final. */
    rounds: { qualifying: 2, group: 6, quarter: 2, semi: 2, final: 1 },
    /** Reihenfolge der Plätze: Sieger der Qualifikation brauchen 2 von 4, die Gruppe hat 4 Gruppen zu 4 Vereinen. */
    qualifyingClubs: 4,
    qualifyingWinners: 2,
    /** Punkte für den Länderkoeffizienten. Ein Land erhält die Summe seiner Vereinspunkte geteilt durch die Zahl seiner Teilnehmer, mal `scale`. */
    points: { win: 2, draw: 1, groupReached: 1, quarter: 1, semi: 1, final: 1, title: 1, goldWeight: 0.6, scale: 2.2 },
    /** Ruf der Vereine: Zuschlag auf die Reputation am Saisonende für die erreichte Runde. */
    reputationBonus: { diamond: { group: 0.4, quarter: 0.8, semi: 1.2, final: 1.8, title: 2.6 }, gold: { group: 0.2, quarter: 0.4, semi: 0.6, final: 0.9, title: 1.3 } },
    /** Startrangliste, danach zählen nur noch Resultate. */
    initialRanking: ['england', 'spain', 'germany', 'switzerland'],
  },
} as const;

/** Wochen zählen ab dem Samstag zwischen 22. und 28. Juli. Mittwoch gehört zur Woche des Samstags davor. */
export const calendarConfig = {
  seasonStart: '07-01',
  seasonEnd: '06-30',
  weeks: 45,
  /** Pause endet vor dieser Woche; Länge je Liga. */
  winterBreakEndsAtWeek: 25,
  /** Wochen mit internationalem Spiel am Mittwoch: 2 Qualifikation, 6 Gruppe, 2 Viertel-, 2 Halbfinal, 1 Final. */
  internationalMidweeks: [3, 4, 7, 9, 12, 14, 17, 19, 30, 32, 36, 38, 42],
  /** Pokal am Mittwoch; Länder mit weniger Runden lassen die ersten Termine aus. */
  cupMidweeks: [5, 8, 13, 18, 27, 34, 40],
  /** Englische Wochen für Ligen, die mehr Spieltage als Wochenenden haben. */
  leagueMidweeks: [6, 10, 11, 15, 16, 20, 26, 28, 29, 31, 33, 35],
  playoffWindow: { from: '06-03', to: '06-20' },
  /** Aufstiegsspiele und Relegation, alle im Juni. */
  playoffDates: { preliminary: '06-04', interTier: ['06-05', '06-09'], semifinal: ['06-07', '06-11'], final: '06-15' },
} as const;
