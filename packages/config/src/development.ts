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
} as const;
