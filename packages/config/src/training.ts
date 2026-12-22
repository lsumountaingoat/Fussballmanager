import type { Attribute } from './player.ts';

/** TrainingConfig: Trainingswoche, Einzeltraining, Trainingslager und Teammassnahmen. Quelle: Balancing Bible 7.6 und 8. */

export const TRAINING_FOCUSES = ['stamina', 'strength', 'speed', 'technique', 'passing', 'finishing', 'defence', 'setPieces', 'tactics', 'chemistry', 'recovery'] as const;
export type TrainingFocus = (typeof TRAINING_FOCUSES)[number];
export const INTENSITIES = ['low', 'normal', 'high'] as const;
export type Intensity = (typeof INTENSITIES)[number];

/** Attribute, die ein Schwerpunkt fördert. Taktik, Teamchemie und Regeneration wirken nicht auf Attribute. */
export const FOCUS_ATTRIBUTES: Record<TrainingFocus, readonly Attribute[]> = {
  stamina: ['stamina', 'workRate'],
  strength: ['strength', 'jumping', 'aggression'],
  speed: ['pace', 'acceleration', 'agility'],
  technique: ['ballControl', 'dribbling', 'crossing'],
  passing: ['passing', 'vision'],
  finishing: ['shooting', 'heading'],
  defence: ['tackling', 'defensiveAwareness', 'positioning'],
  setPieces: ['crossing', 'shooting', 'concentration'],
  tactics: [], chemistry: [], recovery: [],
};
/** Torhüter trainieren statt dessen ihre eigenen Attribute, egal welcher Schwerpunkt gewählt ist. */
export const GOALKEEPER_FOCUS_ATTRIBUTES: readonly Attribute[] = ['gkReflexes', 'gkPositioning', 'gkHandling', 'gkOneOnOne', 'gkDistribution', 'gkAerialAbility'];

export const trainingConfig = {
  /** Wochentage 1 (Montag) bis 7. Trainiert wird an den ersten fünf. */
  sessionDays: [1, 2, 3, 4, 5],
  defaultPlan: [
    { focus: 'stamina', intensity: 'normal' }, { focus: 'technique', intensity: 'normal' }, { focus: 'passing', intensity: 'normal' },
    { focus: 'tactics', intensity: 'normal' }, { focus: 'recovery', intensity: 'normal' },
  ] as readonly { focus: TrainingFocus; intensity: Intensity }[],
  /** Trainingsfortschritt, Ermüdung (Fitnesspunkte pro Einheit) und Verletzungsrisiko je Intensität (Bible 8.2). */
  intensity: {
    low: { progress: 0.65, fatigue: 0, injury: 0.6 },
    normal: { progress: 1, fatigue: 0.4, injury: 1 },
    high: { progress: 1.3, fatigue: 1.2, injury: 1.6 },
  },
  /** Zuschlag auf den Fortschritt der geförderten Attribute je Einheit, gegenüber dem Standardplan. */
  planBoostPerSession: 0.12,
  planBoostMin: -0.25,
  planBoostMax: 0.5,
  /** Auswirkung der Einheiten ausser Attributen. */
  tacticsFamiliarityPerSession: 0.5,
  chemistryPerSession: 0.15,
  recoveryFitnessPerSession: 1.5,
  /** Bandbreite der Gesamt-Trainingsqualität (Bible 8.3). */
  quality: { min: 0.5, max: 1.5 },
  /** Einzeltraining: Zuschlag auf die Attribute des Fokus. Ab `diluteFrom` Spielern verteilt sich der Zuschlag, ihre anderen Attribute leiden. */
  individual: { boost: 0.3, otherPenalty: 0.08, diluteFrom: 4, maxPlayers: 8 },
  camp: {
    days: 7,
    maxPerSeason: 2,
    /** Kosten je Spieler und Tag nach Intensität. */
    costPerPlayerDay: { low: 150, normal: 250, high: 350 },
    fitness: { low: 3, normal: 6, high: 9 },
    chemistry: { low: [1, 3], normal: [2, 4], high: [2, 5] } as Record<Intensity, readonly [number, number]>,
    familiarity: { low: 1, normal: 3, high: 5 },
    morale: { low: 3, normal: 2, high: -1 },
    injuryChance: { low: 0, normal: 0.01, high: 0.05 },
  },
  /** Teammassnahmen (Bible 7.6): Chemiewirkung als Spanne, Kosten, Abklingzeit in Tagen. Alles sind mögliche Effekte, keine Garantien. */
  measures: {
    jointTraining: { cost: 3000, cooldownDays: 14, chemistry: [1, 3], morale: 1, relationship: [0.5, 1.5] },
    teamEvent: { cost: 15000, cooldownDays: 45, chemistry: [1, 4], morale: 3, relationship: [1, 3] },
    conflictTalk: { cost: 0, cooldownDays: 30, chemistry: [-3, 5], relationship: [4, 14], backfireChance: 0.25 },
    integration: { cost: 2000, cooldownDays: 14, chemistry: [-2, 3], integration: 18 },
    captainChange: { cost: 0, cooldownDays: 60, chemistryMin: -3, chemistryMax: 4 },
  },
  /** Beziehungen (ganze Zahlen) im eigenen Kader driften langsam: gemeinsam zufriedene Spieler nähern sich an, unzufriedene entfernen sich, jeweils um 1 mit dieser Wahrscheinlichkeit pro Monat. */
  relationshipDrift: { chancePerMonth: 0.4, happyMorale: 62, unhappyMorale: 45 },
  /** Wie viele schlechteste Beziehungen und wie viele Führungsspieler die Ansicht zeigt. */
  view: { conflicts: 6, leaders: 6, recentActivities: 8 },
} as const;
