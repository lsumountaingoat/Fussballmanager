/** TransferConfig und EconomyConfig. Quelle: Balancing Bible 12-13. Fehlende Werte folgen in Etappe 5. */

export const transferConfig = {
  currency: 'CHF',
  baseValueByOverall: [
    [40, 25_000], [45, 50_000], [50, 100_000], [55, 200_000], [60, 400_000], [65, 750_000], [70, 1_500_000],
    [75, 3_000_000], [80, 7_000_000], [85, 15_000_000], [90, 30_000_000], [95, 60_000_000], [100, 100_000_000],
  ],
  ageMultipliers: [
    { maxAge: 18, factor: 1.3 },
    { maxAge: 21, factor: 1.4 },
    { maxAge: 24, factor: 1.3 },
    { maxAge: 27, factor: 1.1 },
    { maxAge: 30, factor: 0.9 },
    { maxAge: 33, factor: 0.65 },
    { maxAge: 99, factor: 0.4 },
  ],
  /** Restlaufzeit in Monaten, dazwischen linear. */
  contractMultipliers: [
    { months: 0, factor: 0 },
    { months: 6, factor: 0.45 },
    { months: 12, factor: 0.7 },
    { months: 24, factor: 0.9 },
    { months: 36, factor: 1 },
  ],
  windows: [
    { key: 'summer', from: '07-01', to: '08-31' },
    { key: 'winter', from: '01-01', to: '01-31' },
  ],
} as const;

export const economyConfig = {
  financialStatus: ['veryStable', 'stable', 'strained', 'critical', 'insolvent'],
  incomeTypes: ['tickets', 'sponsoring', 'tv', 'transfers', 'prizeMoney', 'merchandising', 'international'],
  expenseTypes: ['playerWages', 'staffWages', 'transfers', 'bonuses', 'scouting', 'training', 'trainingCamp', 'stadium', 'facilities', 'youthAcademy'],
  facilityTypes: ['youthAcademy', 'scoutingNetwork', 'trainingCentre', 'medical', 'coachingStaff', 'stadium'],
  facilityMaxLevel: 10,
} as const;
