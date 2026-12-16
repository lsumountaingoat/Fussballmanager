/** InjuryConfig, FitnessConfig und EventConfig. Quelle: Balancing Bible 6, 15 und 16. Eventwahrscheinlichkeiten folgen in Etappe 7. */

export const injuryConfig = {
  types: [
    { key: 'minorMuscle', weight: 38, label: 'Leichte Muskelverletzung', minDays: 3, maxDays: 7 },
    { key: 'strain', weight: 34, label: 'Zerrung', minDays: 7, maxDays: 21 },
    { key: 'ligament', weight: 15, label: 'Bänderverletzung', minDays: 21, maxDays: 56 },
    { key: 'bone', weight: 9, label: 'Knochenverletzung', minDays: 28, maxDays: 84 },
    { key: 'longTerm', weight: 4, label: 'Schwere Langzeitverletzung', minDays: 90, maxDays: 270 },
  ],
  minFitnessToPlay: 40,
  /** Pro Spieler und 90 Minuten bei mittleren Werten. */
  perMatch: 0.031,
  /** Pro Profi und Trainingswoche. */
  perTrainingWeek: 0.0075,
  /** Multiplikatoren, jeweils begrenzt. */
  pronenessPerPoint: 0.012,
  agePerYearOver28: 0.05,
  fatiguePerPointUnder80: 0.03,
  medicalPerLevel: 0.03,
  factorRange: [0.4, 2.8],
  /** Verkürzt die Ausfallzeit je Stufe der medizinischen Abteilung. */
  recoveryPerLevel: 0.02,
  fitnessAfterReturn: 72,
  /** Kürzere Verletzungen fremder Spieler werden nach Saisonende gelöscht, damit der Spielstand klein bleibt. */
  keepHistoryFromDays: 28,
} as const;

export const fitnessConfig = {
  /** Verlust über 90 Minuten = base - staminaRelief * Ausdauer, mal Pressing. */
  lossBase: 25,
  staminaRelief: 0.14,
  pressingPercentPerPoint: 0.4,
  /** Erholung pro Tag, dazu Aufschlag der medizinischen Abteilung je Stufe. */
  recoveryPerDay: 3.6,
  recoveryPerMedicalLevel: 0.08,
  recoveryLossPerYearOver30: 0.08,
  max: 100,
} as const;

export const suspensionConfig = {
  yellowsPerBan: 5,
  secondYellow: 1,
  straightRed: [1, 3],
} as const;

export const eventConfig = {
  relevantPerWeek: { min: 1, max: 3 },
  mediaPerMonth: { min: 1, max: 2 },
} as const;
