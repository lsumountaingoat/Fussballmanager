import type { Attribute, Position } from './player.ts';

/** MatchConfig und ChemistryConfig. Quelle: Balancing Bible 7 und 14, Korrektur B-05. */

export const chemistryConfig = {
  /** Prozent, Summe 100 (Bible 7.2). */
  weights: { relationships: 25, sharedMinutes: 20, hierarchy: 15, morale: 15, tacticalFamiliarity: 15, integration: 10 },
  relationship: { min: -100, max: 100, startShare: { positive: 15, neutral: 70, negative: 15 } },
  /** Stützpunkte = Mitte der Bänder aus Bible 7.7, dazwischen linear. Kein Sprung an Bandgrenzen. */
  performanceModifier: [
    { chemistry: 10, percent: -5 },
    { chemistry: 30, percent: -3 },
    { chemistry: 48, percent: -1 },
    { chemistry: 63, percent: 0 },
    { chemistry: 78, percent: 2 },
    { chemistry: 93, percent: 4 },
  ],
  /** Einfache Moral (Etappe 3). Beziehungen, Hierarchie und Massnahmen folgen in Etappe 6. */
  morale: {
    win: 2.2, draw: 0, loss: -2, played: 0.6, benched: -0.5,
    /** Anteil, um den die Moral pro Spiel zur Mitte zurückkehrt. Verhindert Dauerhochs und Abwärtsspiralen. */
    reversion: 0.05, neutral: 58,
    roleExpectation: { team_leader: 1, leader: 1, regular: 1, rotation: 0.4, backup: 0.1, talent: 0.1 },
  },
  familiarityPerMatch: 1.2,
  familiarityMax: 92,
  otherFormationLoss: 0.4,
  /** Neue Spieler starten mit diesem Integrationswert und gewinnen pro Spiel dazu. */
  integrationStart: 35,
  integrationPerMatch: 3,
  /** Höchste Änderung der Teamchemie pro Spiel. */
  maxChangePerMatch: 0.8,
} as const;

export const FORMATIONS = ['4-4-2', '4-3-3', '4-2-3-1', '4-1-4-1', '3-5-2', '3-4-3', '5-3-2'] as const;
export type Formation = (typeof FORMATIONS)[number];
export const MENTALITIES = ['veryDefensive', 'defensive', 'balanced', 'positive', 'attacking', 'veryAttacking'] as const;
export type Mentality = (typeof MENTALITIES)[number];
export const STYLES = ['possession', 'gegenpressing', 'direct', 'counter', 'wingPlay', 'balanced'] as const;
export type PlayingStyle = (typeof STYLES)[number];

/** Elf Plätze je Formation, der Torwart zuerst. */
export const FORMATION_SLOTS: Record<Formation, readonly Position[]> = {
  '4-4-2': ['TW', 'LV', 'IV', 'IV', 'RV', 'LM', 'ZM', 'ZM', 'RM', 'ST', 'ST'],
  '4-3-3': ['TW', 'LV', 'IV', 'IV', 'RV', 'ZDM', 'ZM', 'ZM', 'LF', 'ST', 'RF'],
  '4-2-3-1': ['TW', 'LV', 'IV', 'IV', 'RV', 'ZDM', 'ZDM', 'LF', 'ZOM', 'RF', 'ST'],
  '4-1-4-1': ['TW', 'LV', 'IV', 'IV', 'RV', 'ZDM', 'LM', 'ZM', 'ZM', 'RM', 'ST'],
  '3-5-2': ['TW', 'IV', 'IV', 'IV', 'LAV', 'ZDM', 'ZM', 'ZOM', 'RAV', 'ST', 'ST'],
  '3-4-3': ['TW', 'IV', 'IV', 'IV', 'LAV', 'ZM', 'ZM', 'RAV', 'LF', 'ST', 'RF'],
  '5-3-2': ['TW', 'LAV', 'IV', 'IV', 'IV', 'RAV', 'ZDM', 'ZM', 'ZM', 'ST', 'ST'],
};

/** Wie stark eine Position zu Angriff, Mittelfeld und Abwehr beiträgt. Der Torwart zählt separat. */
export const SECTOR_WEIGHTS: Record<Position, readonly [attack: number, midfield: number, defence: number]> = {
  TW: [0, 0, 0],
  IV: [0.05, 0.15, 1],
  LV: [0.2, 0.3, 0.8], RV: [0.2, 0.3, 0.8],
  LAV: [0.35, 0.45, 0.65], RAV: [0.35, 0.45, 0.65],
  ZDM: [0.15, 0.9, 0.6],
  ZM: [0.4, 1, 0.3],
  ZOM: [0.8, 0.8, 0.1],
  LM: [0.6, 0.7, 0.25], RM: [0.6, 0.7, 0.25],
  LF: [0.9, 0.35, 0.1], RF: [0.9, 0.35, 0.1],
  ST: [1, 0.15, 0.05],
};

type Interaction = {
  /** Stil, der den Vorteil sucht. */
  readonly style: PlayingStyle;
  /** Gegner, gegen den er wirkt: nach Stil oder nach Höhe der Abwehrlinie. */
  readonly against: { readonly style?: PlayingStyle; readonly lineAtLeast?: number; readonly lineAtMost?: number };
  readonly own: readonly Attribute[];
  readonly ownArea: 'attack' | 'midfield' | 'defence' | 'all';
  readonly opposing: readonly Attribute[];
  readonly opposingArea: 'attack' | 'midfield' | 'defence' | 'all';
  /** Wirkt auf die Anzahl oder die Güte der Chancen. */
  readonly effect: 'volume' | 'quality';
};

/**
 * Taktiken wirken gegeneinander, nie als fester Bonus (Bible 14.5). Entscheidend ist der Vergleich der genannten
 * Attribute: Wer Pressing spielt, aber müde Spieler gegen Passkünstler stellt, schadet sich selbst.
 */
export const TACTICAL_INTERACTIONS: readonly Interaction[] = [
  { style: 'gegenpressing', against: { style: 'possession' }, own: ['stamina', 'workRate', 'aggression'], ownArea: 'all', opposing: ['passing', 'ballControl', 'decisions'], opposingArea: 'all', effect: 'volume' },
  { style: 'counter', against: { lineAtLeast: 60 }, own: ['pace', 'acceleration'], ownArea: 'attack', opposing: ['pace', 'positioning'], opposingArea: 'defence', effect: 'quality' },
  { style: 'counter', against: { style: 'gegenpressing' }, own: ['pace', 'decisions'], ownArea: 'attack', opposing: ['pace', 'concentration'], opposingArea: 'defence', effect: 'quality' },
  { style: 'possession', against: { lineAtMost: 40 }, own: ['passing', 'vision', 'ballControl'], ownArea: 'midfield', opposing: ['concentration', 'defensiveAwareness'], opposingArea: 'defence', effect: 'volume' },
  { style: 'direct', against: { style: 'gegenpressing' }, own: ['strength', 'heading'], ownArea: 'attack', opposing: ['jumping', 'positioning'], opposingArea: 'defence', effect: 'quality' },
  { style: 'direct', against: { lineAtLeast: 60 }, own: ['pace', 'heading'], ownArea: 'attack', opposing: ['pace', 'heading'], opposingArea: 'defence', effect: 'quality' },
  { style: 'wingPlay', against: { style: 'possession' }, own: ['crossing', 'pace'], ownArea: 'all', opposing: ['tackling', 'pace'], opposingArea: 'defence', effect: 'volume' },
];

export const matchConfig = {
  /** Verhältnis 80:10 aus Bible 14.2, auf 100 gebracht. Chemie und Moral wirken nur noch an je einer Stelle. */
  teamStrengthWeights: { startingEleven: 89, bench: 11 },
  /** Eingespieltheit 0-100 wirkt linear in diesem Bereich (ersetzt das Gewicht von 3 %). */
  familiarityPercent: { min: -1.5, max: 1.5 },
  homeAdvantagePercent: 3,
  ratingFactors: {
    /** Stützpunkte, dazwischen linear. Ab 80 fast kein Nachteil (Bible 6.1). */
    fitness: [[0, 0.75], [40, 0.78], [60, 0.88], [70, 0.94], [80, 0.985], [90, 1], [100, 1.02]],
    morale: [[0, 0.95], [50, 1], [100, 1.05]],
    form: [[0, 0.95], [50, 1], [100, 1.05]],
    tactical: { min: 0.9, max: 1.1 },
    position: { min: 0.75, max: 1.0 },
  },
  /** Wie gut ein Spieler zum Stil passt: Abstand dieser Attribute zu seinem Overall, mal `fitStrength` Prozent je Punkt. */
  styleAttributes: {
    possession: ['passing', 'ballControl', 'decisions'],
    gegenpressing: ['stamina', 'workRate', 'acceleration'],
    direct: ['strength', 'passing', 'jumping'],
    counter: ['pace', 'acceleration', 'decisions'],
    wingPlay: ['pace', 'crossing', 'stamina'],
    balanced: [],
  } satisfies Record<PlayingStyle, readonly Attribute[]>,
  fitStrength: 0.35,
  /** Üblicher Abstand dieser Attribute zum Overall. Ohne ihn wäre «ausgewogen» immer die beste Wahl. */
  styleBaseline: { possession: -2.5, gegenpressing: -4.5, direct: -4.7, counter: -3, wingPlay: -4.3, balanced: 0 } satisfies Record<PlayingStyle, number>,
  /** Wie stark die Anzahl Spieler in einem Bereich zählt, zum Beispiel nach einem Platzverweis. */
  presence: 0.3,
  /** Wirkung der Anweisungen je Punkt Abweichung von 50. */
  instructions: {
    /** Pressing stärkt das Mittelfeld in Overall-Punkten, kostet aber Kraft (fitnessConfig). */
    pressingMidfield: 0.03,
    /** Hohe Linie: mehr eigene Chancen, aber bessere für den Gegner. Prozent. */
    lineVolume: 0.12,
    lineOpponentQuality: 0.14,
    /** Verschiebt die Art der Chancen. Prozent. */
    directnessCounter: 1.2,
    widthHeader: 1,
  },
  /** So oft werden die Stärken während des Spiels neu berechnet, in Minuten. */
  refreshMinutes: 5,
  /** Vorteil in Prozent je Attributpunkt Unterschied, gedeckelt. */
  interaction: { percentPerPoint: 0.9, basePercent: 3, maxPercent: 12 },
  /** Prozent auf Angriff und Abwehr. */
  mentality: {
    veryDefensive: { attack: -7, defence: 4.5 },
    defensive: { attack: -3.5, defence: 2.5 },
    balanced: { attack: 0, defence: 0 },
    positive: { attack: 2, defence: -2 },
    attacking: { attack: 4, defence: -4.5 },
    veryAttacking: { attack: 6.5, defence: -8 },
  } satisfies Record<Mentality, { attack: number; defence: number }>,
  chances: {
    /** Torchancen pro Minute und Team bei gleicher Stärke. */
    perMinute: 0.13,
    /** Prozent mehr Chancen je Punkt Vorsprung Angriff gegen Abwehr und im Mittelfeld. */
    volumePerAttackPoint: 1.9,
    volumePerMidfieldPoint: 1.2,
    /** Prozent bessere Chancen je Punkt Vorsprung Angriff gegen Abwehr. */
    qualityPerPoint: 1.35,
    volumeRange: [0.3, 2.6],
    qualityRange: [0.55, 1.6],
    tempoEffect: 0.003,
    /** Art der Chance: Häufigkeit, mittlerer xG-Wert, Streuung, entscheidende Attribute. */
    types: {
      openPlay: { weight: 46, xg: 0.115, spread: 0.7, skill: ['shooting', 'positioning'] },
      longShot: { weight: 24, xg: 0.04, spread: 0.5, skill: ['shooting', 'decisions'] },
      header: { weight: 14, xg: 0.1, spread: 0.6, skill: ['heading', 'jumping'] },
      counter: { weight: 7, xg: 0.2, spread: 0.5, skill: ['shooting', 'pace'] },
      setPiece: { weight: 7.9, xg: 0.085, spread: 0.6, skill: ['heading', 'shooting'] },
      penalty: { weight: 1.1, xg: 0.77, spread: 0, skill: ['shooting', 'concentration'] },
    },
    maxXg: 0.95,
    /** Je höher, desto stärker laufen die Chancen über die besten Abschlussspieler. */
    shooterFocus: 0.25,
    /** Prozent Torwahrscheinlichkeit je Punkt, den Schütze oder Torwart über dem Niveau des Spiels liegt. */
    finishingPerPoint: 0.9,
    keeperPerPoint: 1.1,
    conversionRange: [0.6, 1.5],
    onTargetShare: 0.28,
    assistShare: 0.74,
    cornerShare: 0.42,
  },
  fouls: { perMinute: 0.125, yellowShare: 0.16, redShare: 0.0018, aggressionPercentPerPoint: 0.6, bookedCaution: 0.3 },
  stoppage: { firstHalf: [1, 3], secondHalf: [2, 6] },
  extraTimeMinutes: 30,
  shootout: { base: 0.76, perPoint: 0.003, kicks: 5 },
  playerRating: {
    min: 1, max: 10, base: 6, noise: 0.45, goal: 1, assist: 0.6, chance: 0.08, save: 0.12, conceded: 0.22, cleanSheet: 0.5, win: 0.25, loss: 0.25, yellow: 0.3, red: 1.5, perStrengthPoint: 0.035,
    /** Wer weniger Minuten spielt, bekommt keine Bewertung und kein Formupdate. */
    minMinutes: 15,
  },
  /** Form 0-100 folgt den Noten. `weight` ist der Anteil des letzten Spiels, Spieler ohne Einsatz kehren langsam zur Mitte zurück. */
  form: { weight: 0.22, perRatingPoint: 20, neutral: 50, idleReversion: 0.04 },
  formations: FORMATIONS,
  mentalities: MENTALITIES,
  styles: STYLES,
  benchSize: 9,
  maxSubstitutions: 5,
  /** KI während des Spiels. */
  coaching: {
    /** Ab diesem Kaderunterschied spielt die KI eine Stufe offensiver oder vorsichtiger. */
    adaptFromGap: 5,
    substitutionMinutes: [60, 70, 80],
    /** Ausgewechselt wird, wer unter diese Fitness fällt. */
    tiredBelow: 74,
    chaseFromMinute: 68,
    protectFromMinute: 78,
  },
  /** KI-Aufstellung: nicht einfach die elf Besten (Bible 18.4). */
  lineup: {
    restBelowFitness: 78,
    restPenaltyPerPoint: 0.3,
    /** In unwichtigen Spielen bekommen die elf Stärksten eher eine Pause. Abzug in Overall-Punkten bei Wichtigkeit 0. */
    restStarters: 7,
    formPerPoint: 0.04,
    moralePerPoint: 0.02,
    youthBonus: 1.2,
    youthMaxAge: 21,
    /** Wie wichtig ein Spiel genommen wird. `cupAgainstWeaker` gilt ab diesem Kadervorsprung in Overall-Punkten. */
    importance: { league: 0.8, cup: 0.7, cupAgainstWeaker: 0.25, cupGap: 4, playoff: 1 },
    /** Zufällige Vorlieben des Trainers in Overall-Punkten. */
    noise: 0.8,
  },
} as const;
