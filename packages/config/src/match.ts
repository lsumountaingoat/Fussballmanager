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
} as const;

export const matchConfig = {
  /** Verhältnis 80:10 aus Bible 14.2, auf 100 gebracht. Chemie und Moral wirken nur noch an je einer Stelle. */
  teamStrengthWeights: { startingEleven: 89, bench: 11 },
  /** Eingespieltheit 0-100 wirkt linear in diesem Bereich (ersetzt das Gewicht von 3 %). */
  familiarityPercent: { min: -1.5, max: 1.5 },
  homeAdvantagePercent: 3,
  ratingFactors: {
    fitness: { min: 0.75, max: 1.05 },
    morale: { min: 0.95, max: 1.05 },
    form: { min: 0.95, max: 1.05 },
    tactical: { min: 0.9, max: 1.1 },
    position: { min: 0.75, max: 1.0 },
  },
  playerRating: { min: 1, max: 10, base: 6 },
  formations: ['4-4-2', '4-3-3', '4-2-3-1', '4-1-4-1', '3-5-2', '3-4-3', '5-3-2'],
  mentalities: ['veryDefensive', 'defensive', 'balanced', 'positive', 'attacking', 'veryAttacking'],
  styles: ['possession', 'gegenpressing', 'direct', 'counter', 'wingPlay', 'balanced'],
  benchSize: 9,
  maxSubstitutions: 5,
} as const;
