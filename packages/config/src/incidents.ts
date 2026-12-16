/** InjuryConfig und EventConfig. Quelle: Balancing Bible 15-16. Wahrscheinlichkeiten folgen in Etappe 3 und 7. */

export const injuryConfig = {
  types: [
    { key: 'minorMuscle', label: 'Leichte Muskelverletzung', minDays: 3, maxDays: 7 },
    { key: 'strain', label: 'Zerrung', minDays: 7, maxDays: 21 },
    { key: 'ligament', label: 'Bänderverletzung', minDays: 21, maxDays: 56 },
    { key: 'bone', label: 'Knochenverletzung', minDays: 28, maxDays: 84 },
    { key: 'longTerm', label: 'Schwere Langzeitverletzung', minDays: 90, maxDays: 270 },
  ],
  minFitnessToPlay: 40,
} as const;

export const eventConfig = {
  relevantPerWeek: { min: 1, max: 3 },
  mediaPerMonth: { min: 1, max: 2 },
} as const;
