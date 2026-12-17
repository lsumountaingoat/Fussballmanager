import type { ScoutingRegion } from './nations.ts';

/** Scouting (Bible 11): Dauer, Genauigkeit, Fehlerspannen und Kosten. */
export const SCOUTING_REGIONS: readonly { readonly key: ScoutingRegion; readonly name: string; readonly costFactor: number }[] = [
  { key: 'west_europe', name: 'Westeuropa', costFactor: 1.2 },
  { key: 'east_europe', name: 'Osteuropa', costFactor: 0.9 },
  { key: 'scandinavia', name: 'Skandinavien', costFactor: 1.1 },
  { key: 'south_america', name: 'Südamerika', costFactor: 1.15 },
  { key: 'north_america', name: 'Nordamerika', costFactor: 1.2 },
  { key: 'africa', name: 'Afrika', costFactor: 1.0 },
  { key: 'asia', name: 'Asien', costFactor: 1.1 },
];

export const scoutingConfig = {
  /** Dauer in Wochen und der Anteil der möglichen Genauigkeit, der damit erreicht wird. */
  durations: [{ weeks: 1, time: 0.35 }, { weeks: 2, time: 0.55 }, { weeks: 4, time: 0.8 }, { weeks: 8, time: 1 }],
  /** Kosten je Woche des Auftrags in CHF, mal Regionsfaktor. Ein Auftrag für eine einzelne Beobachtung ist günstiger. */
  weeklyCost: { search: 4_000, player: 2_500 },
  /** Fähigkeit des Managers im Scouting: Faktor auf die Genauigkeit. */
  managerSkill: { base: 0.9, perLevel: 0.03, maxLevel: 5 },
  /** Stufe im Scouting-Baum je Startprofil des Managers. Der Baum selbst folgt mit den Fähigkeiten des Managers. */
  startLevel: { talentScout: 3, allrounder: 1, negotiator: 1, tactician: 0, motivator: 0 } as Record<string, number>,
  /** Wie stark die Kenntnis der Region die Qualität des Scouts hebt oder senkt. */
  regionWeight: 0.35,
  /** Fehlerspanne (halbe Breite) bei Genauigkeit 0 und bei 100. */
  overallSpread: { worst: 9, best: 1 },
  potentialSpread: { worst: 18, best: 3 },
  /** Wie weit die Mitte der Schätzung vom wahren Wert abweichen darf, als Anteil der halben Spanne. */
  centreError: 0.6,
  /** Ein Suchauftrag liefert höchstens so viele Spieler, die den Kriterien entsprechen. */
  discoveries: { min: 2, max: 8, perAccuracy: 0.08 },
  /** Pro Verein höchstens so viele Spieler auf der Beobachtungsliste mit Priorität. */
  shortlistMax: 60,
  /** Ab dieser Potenzialmitte gibt es einen Talentindikator. */
  tags: [
    { key: 'talent', min: 71 }, { key: 'interesting', min: 75 }, { key: 'great', min: 81 },
    { key: 'super', min: 85 }, { key: 'exceptional', min: 90 }, { key: 'generational', min: 95 },
  ],
  /** Ausländische Talente sind erst nach einer Beobachtung durch Scouts bekannt. */
  foreignKnownShare: 0,
} as const;
export type TalentTag = (typeof scoutingConfig.tags)[number]['key'];
