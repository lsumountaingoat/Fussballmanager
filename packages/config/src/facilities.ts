/** Einrichtungen ausbauen (Master 19, 28). Kosten sind Anteile am Ligajahresumsatz, damit kleine und grosse Vereine gleich spüren, was ein Ausbau kostet. */
export const facilityConfig = {
  maxLevel: 10,
  /** Kosten der Stufe n auf n+1: costPerLevel × n × Ligaumsatz. Das Stadion kostet mehr. */
  costPerLevel: 0.02,
  typeFactor: { youthAcademy: 1, scoutingNetwork: 0.8, trainingCentre: 1.2, medical: 1, coachingStaff: 1, stadium: 1.8 } as Record<string, number>,
  /** Bauzeit in Tagen: base + perLevel × n. */
  duration: { base: 45, perLevel: 25 },
  /** Gleichzeitig laufende Ausbauten des Spielers. */
  maxParallel: 2,
  /** Stadion: Zuwachs der Plätze je Stufe. */
  stadiumCapacityPerLevel: 0.05,
  /** KI: Chance pro Verein und Saisonende auf einen Ausbau; die Decke ist die Stufe, die zum Ruf passt (wie bei der Erzeugung der Welt). Vereine in Geldnot sparen und bauen eine Stufe zurück. */
  ai: { chance: 0.35, ambitionWeight: 0.5, levelBase: 1, reputationPerLevel: 13, minBalanceFactor: 2, downgradeChance: 0.3, downgradeFrom: 4 },
  /** Erklärung der Wirkung, wie sie in der Oberfläche steht. */
  effects: {
    youthAcademy: 'Bessere Nachwuchstalente und bessere Jugendentwicklung',
    scoutingNetwork: 'Genauere und schnellere Talentsuche',
    trainingCentre: 'Höhere Trainingsqualität der Profis',
    medical: 'Bessere Erholung und weniger Verletzungen',
    coachingStaff: 'Bessere Entwicklung und Taktikarbeit',
    stadium: 'Mehr Plätze, mehr Zuschauer und Einnahmen',
  } as Record<string, string>,
} as const;
