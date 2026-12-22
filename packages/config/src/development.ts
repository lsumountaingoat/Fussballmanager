/** DevelopmentConfig: Entwicklung und Alterung. Quelle: Balancing Bible 5 und 8, Korrektur B-02. */
import type { AttributeGroup } from './player.ts';

export const developmentConfig = {
  /** Bible 5.2 */
  ageFactors: [
    { maxAge: 18, factor: 1.35 },
    { maxAge: 21, factor: 1.25 },
    { maxAge: 24, factor: 1.1 },
    { maxAge: 27, factor: 0.85 },
    { maxAge: 30, factor: 0.55 },
    { maxAge: 33, factor: 0.25 },
    { maxAge: 36, factor: -0.3 },
    { maxAge: 99, factor: -0.65 },
  ],
  /** Verschiebt das wirksame Alter je Attributgruppe: Tempo geht früher, Übersicht später. */
  ageShift: { technical: 0, mental: -3, physical: 3, goalkeeping: -3 } satisfies Record<AttributeGroup, number>,
  /** Anteil der Lücke zum Attributlimit, der pro Saison bei allen Faktoren = 1 geschlossen wird. */
  growthRate: 0.14,
  /** Verlust in Attributpunkten pro Saison bei Altersfaktor -1 und Schutzfaktor 1. */
  declinePoints: 6,
  /** Gutes Training und Professionalität bremsen den Abbau, in diesen Grenzen. */
  declineProtection: { min: 0.7, max: 1.3 },
  /** Bible 5.5, Anteil der möglichen Spielminuten. */
  playingTimeFactors: [
    { maxShare: 0.05, factor: 0.5 },
    { maxShare: 0.2, factor: 0.75 },
    { maxShare: 0.4, factor: 0.9 },
    { maxShare: 0.65, factor: 1.0 },
    { maxShare: 0.85, factor: 1.08 },
    { maxShare: 1, factor: 1.1 },
  ],
  /** Entwicklung läuft monatlich, verteilt auf 28 Tage. Anteil einer Saison je Monat. */
  stepsPerSeason: 12,
  /**
   * Spitzenbremse (Bible 4.6, 21.4: Weltstars bleiben selten). Gibt es mehr Spieler mit Overall 90+ als `targetElite`,
   * wächst jeder Spieler ab `fromOverall` pro Stern darüber um `perExtra` langsamer, höchstens bis auf `min`. Abbau bleibt unberührt.
   * Grund: Jahrgänge laufen in Wellen durch die Welt, ohne Bremse stieg der Bestand in 100 Saisons von 4 auf 26.
   */
  starBrake: { fromOverall: 84, eliteFrom: 90, targetElite: 10, perExtra: 0.05, min: 0.3 },
  /** Zufällige Streuung der Saisonentwicklung je Spieler. */
  seasonNoise: 0.15,
  /** Trainingsqualität = base + perLevel * Mittel aus Trainingszentrum und Trainerstab. */
  trainingFromFacilities: { base: 0.86, perLevel: 0.033 },
  moraleFactor: { min: 0.92, max: 1.08 },
  professionalismFactor: { min: 0.85, max: 1.15 },
  /** Spielzeitanteil, wo nicht gespielt wird oder die Saison erst begonnen hat. */
  assumedPlayingTime: { youth: 0.35, abroad: 0.35, free_agent: 0.1, team_leader: 0.85, leader: 0.8, regular: 0.75, rotation: 0.4, backup: 0.12, talent: 0.15 } as Record<string, number>,
  /** Ab so vielen Spielen des Vereins zählen die echten Minuten. */
  realMinutesFromMatch: 6,
  trainingIntensity: {
    low: { progress: 0.65 },
    normal: { progress: 1.0 },
    high: { progress: 1.3 },
  },
  trainingQuality: { min: 0.5, max: 1.5 },
  /** Jugendspieler pro Saison nach Akademiestufe (DB-Spec 5.3). */
  youthIntake: [
    { maxLevel: 2, min: 2, max: 3 },
    { maxLevel: 4, min: 3, max: 5 },
    { maxLevel: 6, min: 4, max: 6 },
    { maxLevel: 8, min: 5, max: 8 },
    { maxLevel: 10, min: 6, max: 10 },
  ],
  youthIntakeAge: 16,
  /** Mit diesem Alter: Profivertrag, freier Markt oder Abschied vom Profifussball (B-04). */
  youthDecisionAge: 18,
  /** Rücktrittswahrscheinlichkeit pro Saison (Richtung DB-Spec 12.2). */
  retirement: [
    { maxAge: 29, probability: 0 },
    { maxAge: 32, probability: 0.02 },
    { maxAge: 35, probability: 0.15 },
    { maxAge: 38, probability: 0.4 },
    { maxAge: 41, probability: 0.7 },
    { maxAge: 99, probability: 1 },
  ],
  /** Zuschlag für Vereinslose ab 30 und für Spieler, deren Karriereziel das Ende ist. */
  retirementWithoutClub: 0.35,
  retirementGoal: 0.25,
  /** Wer ein Jahr ohne Verein war, hört oft auf oder geht ins Ausland. */
  leaveFootball: { probability: 0.6, belowOverall: 50, otherwise: 0.45 },
  /** Auslandstalente ohne Verein verschwinden nach diesem Alter. */
  abroadMaxAge: 20,
} as const;
