/** PlayerConfig: Attribute, Positionen, Overall-Gewichte, Verteilungen. Quelle: Balancing Bible 1-4. */

export const TECHNICAL = ['passing', 'shooting', 'ballControl', 'dribbling', 'crossing', 'heading', 'tackling', 'defensiveAwareness'] as const;
export const MENTAL = ['vision', 'decisions', 'positioning', 'concentration', 'aggression', 'leadership', 'teamwork', 'workRate'] as const;
export const PHYSICAL = ['pace', 'acceleration', 'stamina', 'strength', 'jumping', 'agility'] as const;
export const GOALKEEPING = ['gkReflexes', 'gkPositioning', 'gkHandling', 'gkOneOnOne', 'gkDistribution', 'gkAerialAbility'] as const;

export const ATTRIBUTES = [...TECHNICAL, ...MENTAL, ...PHYSICAL, ...GOALKEEPING] as const;
export type Attribute = (typeof ATTRIBUTES)[number];
export type AttributeGroup = 'technical' | 'mental' | 'physical' | 'goalkeeping';

export const POSITIONS = ['TW', 'IV', 'LV', 'RV', 'LAV', 'RAV', 'ZDM', 'ZM', 'ZOM', 'LM', 'RM', 'LF', 'RF', 'ST'] as const;
export type Position = (typeof POSITIONS)[number];

type Weights = Partial<Record<Attribute, number>>;

const FULLBACK: Weights = { pace: 15, stamina: 15, tackling: 15, crossing: 15, defensiveAwareness: 10, passing: 10, acceleration: 10, dribbling: 10 };
const WINGER: Weights = { pace: 15, acceleration: 15, dribbling: 20, crossing: 10, shooting: 10, ballControl: 10, agility: 10, decisions: 5, stamina: 5 };

/** Prozentwerte, Summe je Position = 100 (Bible 2.2). LM/RM nutzen die Flügelgewichte (Entscheidung E-07). */
export const OVERALL_WEIGHTS: Record<Position, Weights> = {
  TW: { gkReflexes: 25, gkPositioning: 20, gkHandling: 20, gkOneOnOne: 15, gkAerialAbility: 10, gkDistribution: 10 },
  IV: { tackling: 20, defensiveAwareness: 20, heading: 15, strength: 15, positioning: 15, pace: 10, passing: 5 },
  LV: FULLBACK,
  RV: FULLBACK,
  LAV: FULLBACK,
  RAV: FULLBACK,
  ZDM: { passing: 15, tackling: 20, positioning: 15, vision: 10, decisions: 10, stamina: 10, defensiveAwareness: 10, ballControl: 10 },
  ZM: { passing: 20, vision: 15, decisions: 15, ballControl: 15, stamina: 10, workRate: 10, positioning: 5, tackling: 5, dribbling: 5 },
  ZOM: { vision: 20, passing: 15, ballControl: 15, dribbling: 15, decisions: 10, shooting: 10, agility: 5, positioning: 5, acceleration: 5 },
  LM: WINGER,
  RM: WINGER,
  LF: WINGER,
  RF: WINGER,
  ST: { shooting: 25, positioning: 15, pace: 15, acceleration: 10, ballControl: 10, heading: 10, strength: 5, decisions: 5, agility: 5 },
};

export type Compatibility = 'main' | 'similar' | 'neighbour' | 'partial' | 'unsuitable';

/** Overall-Malus je Kompatibilität (Bible 2.4). */
export const POSITION_MALUS: Record<Compatibility, number> = { main: 0, similar: 2, neighbour: 5, partial: 10, unsuitable: 18 };

/** Ungeordnete Paare; alles nicht Genannte ist `unsuitable`. */
export const POSITION_PAIRS: Record<'similar' | 'neighbour' | 'partial', ReadonlyArray<readonly [Position, Position]>> = {
  similar: [['LV', 'LAV'], ['RV', 'RAV'], ['LM', 'LF'], ['RM', 'RF'], ['ZDM', 'ZM'], ['ZM', 'ZOM']],
  neighbour: [
    ['LV', 'RV'], ['LAV', 'RAV'], ['LAV', 'LM'], ['RAV', 'RM'], ['LM', 'RM'], ['LF', 'RF'], ['LF', 'ST'], ['RF', 'ST'],
    ['ZOM', 'ST'], ['ZOM', 'LF'], ['ZOM', 'RF'], ['IV', 'ZDM'], ['ZM', 'LM'], ['ZM', 'RM'],
  ],
  partial: [
    ['IV', 'LV'], ['IV', 'RV'], ['ZDM', 'ZOM'], ['ZDM', 'LV'], ['ZDM', 'RV'], ['ZDM', 'LAV'], ['ZDM', 'RAV'], ['LV', 'LM'], ['RV', 'RM'],
    ['LAV', 'LF'], ['RAV', 'RF'], ['LM', 'ST'], ['RM', 'ST'], ['ZOM', 'LM'], ['ZOM', 'RM'],
  ],
};

export const POTENTIAL_CLASSES = [
  { key: 'average', label: 'Durchschnitt', min: 40, max: 60 },
  { key: 'solid', label: 'Solide', min: 61, max: 70 },
  { key: 'aboveAverage', label: 'Überdurchschnittlich', min: 71, max: 80 },
  { key: 'veryTalented', label: 'Sehr talentiert', min: 81, max: 89 },
  { key: 'exceptional', label: 'Aussergewöhnlich', min: 90, max: 94 },
  { key: 'generational', label: 'Generationstalent', min: 95, max: 100 },
] as const;
export type PotentialClass = (typeof POTENTIAL_CLASSES)[number]['key'];

export const playerConfig = {
  attributeMin: 1,
  attributeMax: 100,
  potentialMin: 40,
  potentialMax: 100,
  overallWeights: OVERALL_WEIGHTS,
  positionMalus: POSITION_MALUS,
  positionPairs: POSITION_PAIRS,
  maxSecondaryPositions: 3,
  /** Wer auf einer eigenen Nebenposition spielt, verliert höchstens so viel Overall. */
  secondaryPositionMaxMalus: 2,
  potentialClasses: POTENTIAL_CLASSES,
  /** Weltweite Anteile in Prozent je Jugendjahrgang (B-03). Pro Land verschoben durch nationConfig, der Weltschnitt bleibt. */
  youthPotentialShare: { average: 78.4, solid: 15.3, aboveAverage: 4.85, veryTalented: 1.15, exceptional: 0.27, generational: 0.03 },
  /** Ziel-Overall je Ligastufe (Bible 3.1). Stufe 5 = Reservepool. */
  tierAverageOverall: { 1: 68, 2: 62, 3: 56, 4: 51, 5: 46 } as Record<number, number>,
  /** Alter der Profikader in Prozent (Bible 3.3). */
  ageDistribution: [
    { min: 16, max: 19, share: 12 },
    { min: 20, max: 23, share: 20 },
    { min: 24, max: 27, share: 30 },
    { min: 28, max: 31, share: 23 },
    { min: 32, max: 35, share: 12 },
    { min: 36, max: 42, share: 3 },
  ],
  squad: { min: 22, max: 26, minGoalkeepers: 2 },
  /**
   * Vor jeder Saison, auch vor der ersten, kommen so viele neue 18-Jährige ohne Verein auf den Markt (E-18).
   * `abroadShare` sind zufällige Auslandstalente, der Rest die sichtbar stärksten Abgänge der Akademien.
   * Nur Abgänge wären fast wertlos, weil die Vereine ihre besten Jugendlichen selbst behalten.
   */
  marketYouth: { age: 18, minPerSeason: 20, maxPerSeason: 35, abroadShare: 0.65, availableOn: '07-01' },
  extraPool: { freeAgentsAtStart: 100, futurePlayers: 50, futureFromSeason: 2028, futureUntilSeason: 2029 },
} as const;
